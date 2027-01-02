"""
English & shaped RTL Arabic name/title glyph synthesizer.

Uses `arabic_reshaper` (MIT) + clean-room Unicode Bidirectional reordering
(`unicodedata.bidirectional`) so Arabic names shape with full contextual
ligatures and flow properly right-to-left as whole connected words (never
detached isolated letters or reversed left-to-right).
"""
from __future__ import annotations

import os
import unicodedata
import arabic_reshaper
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ARABIC_FONTS = [
    r"C:\Windows\Fonts\tahoma.ttf",
    r"C:\Windows\Fonts\tahomabd.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\arial.ttf",
    r"C:\Windows\Fonts\seguisb.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]

LATIN_FONTS = [
    r"C:\Windows\Fonts\georgiab.ttf",
    r"C:\Windows\Fonts\timesbd.ttf",
    r"C:\Windows\Fonts\seguisb.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
]


def _has_rtl(text: str) -> bool:
    for ch in text:
        if unicodedata.bidirectional(ch) in ("AL", "R", "RLE", "RLO"):
            return True
    return False


def shape_bidi_text(text: str) -> str:
    """
    Shape Arabic ligatures and compute visual left-to-right glyph string for
    standard bitmap rasterizers (Pillow ImageDraw).
    """
    raw = text.strip()
    if not raw:
        return ""

    # 1. Contextual Arabic shaping (Presentation Forms B / A ligatures + lam-alef)
    reshaped = arabic_reshaper.reshape(raw)
    if not _has_rtl(raw):
        return reshaped

    # 2. Clean-room Unicode directional run segmentation (UAX #9 simplified for RTL/LTR titles):
    # Split into runs of strong RTL (plus neutral spaces inside RTL), strong LTR, or weak numbers.
    def char_dir(ch: str) -> str:
        bc = unicodedata.bidirectional(ch)
        if bc in ("AL", "R"):
            return "R"
        if bc == "L":
            return "L"
        if bc in ("EN", "AN"):
            return "N"
        return "NEUTRAL"

    runs: list[tuple[str, str]] = []
    cur_kind: str | None = None
    buf: list[str] = []

    for ch in reshaped:
        k = char_dir(ch)
        if k == "NEUTRAL":
            if cur_kind is not None and buf:
                runs.append((cur_kind, "".join(buf)))
                buf = []
                cur_kind = None
            runs.append(("NEUTRAL", ch))
            continue
        if k == "N":
            if cur_kind == "L":
                buf.append(ch)
                continue
            if cur_kind is not None and cur_kind != "N" and buf:
                runs.append((cur_kind, "".join(buf)))
                buf = []
            cur_kind = "N"
            buf.append(ch)
            continue
        if cur_kind is not None and k != cur_kind and buf:
            runs.append((cur_kind, "".join(buf)))
            buf = []
        cur_kind = k
        buf.append(ch)

    if buf and cur_kind:
        runs.append((cur_kind, "".join(buf)))

    # Determine paragraph base direction from first strong directional char
    is_rtl_base = True
    for ch in reshaped:
        k0 = char_dir(ch)
        if k0 == "L":
            is_rtl_base = False
            break
        if k0 == "R":
            is_rtl_base = True
            break

    ordered = reversed(runs) if is_rtl_base else runs
    visual_parts: list[str] = []
    for kind, seg in ordered:
        if kind == "R":
            visual_parts.append(seg[::-1])
        else:
            visual_parts.append(seg)
    return "".join(visual_parts)


def pick_font(is_arabic: bool, px_size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = ARABIC_FONTS if is_arabic else LATIN_FONTS
    for p in candidates:
        if os.path.isfile(p):
            try:
                return ImageFont.truetype(p, px_size)
            except OSError:
                continue
    return ImageFont.load_default()


def render_title_mask(text: str, grid_cols: int, grid_rows: int) -> np.ndarray:
    """
    Rasterize shaped title onto `(grid_rows, grid_cols)` float32 intensity map `[0, 1]`.
    """
    if not text.strip():
        return np.zeros((grid_rows, grid_cols), dtype=np.float32)

    is_ar = _has_rtl(text)
    visual = shape_bidi_text(text)

    # Render at 4x resolution for anti-aliased clean glyph masks
    up_w = max(256, grid_cols * 4)
    up_h = max(144, grid_rows * 4)
    img = Image.new("L", (up_w, up_h), 0)
    draw = ImageDraw.Draw(img)

    font_px = max(32, int(up_h * 0.19))
    font = pick_font(is_ar, font_px)
    while font_px > 18:
        bbox = draw.textbbox((0, 0), visual, font=font)
        tw = bbox[2] - bbox[0]
        if tw <= up_w * 0.72:
            break
        font_px = int(font_px * 0.86)
        font = pick_font(is_ar, font_px)

    bbox = draw.textbbox((0, 0), visual, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (up_w - tw) * 0.5 - bbox[0]
    y = max(8.0, (up_h * 0.06) - bbox[1])
    draw.text((x, y), visual, fill=255, font=font)

    bold = img.filter(ImageFilter.MaxFilter(3))
    resized = bold.resize((grid_cols, grid_rows), Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    return np.clip(arr * 1.15, 0.0, 1.0)
