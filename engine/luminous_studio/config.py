"""Presets, visual styles, and camera motion configs for Luminous Studio CLI."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class QualityPreset:
    name: str
    width: int
    height: int
    fps: int
    supersample: int
    grid_cols: int


PRESETS: dict[str, QualityPreset] = {
    "preview": QualityPreset("preview", 1280, 720, 30, 1, 152),
    "high": QualityPreset("high", 2560, 1440, 60, 1, 210),
    "cinema": QualityPreset("cinema", 3840, 2160, 60, 2, 248),
}


@dataclass(frozen=True)
class StyleProfile:
    name: str
    bg_rgb: tuple[float, float, float]
    fog_rgb: tuple[float, float, float]
    shadow_tint: tuple[float, float, float]
    rim_rgb: tuple[float, float, float]
    tint_strength: float
    bloom_gain: float
    edge_boost: float
    fog_density: float


STYLES: dict[str, StyleProfile] = {
    "alley": StyleProfile(
        name="alley",
        bg_rgb=(0.012, 0.018, 0.036),
        fog_rgb=(0.024, 0.052, 0.105),
        shadow_tint=(0.28, 0.56, 0.92),
        rim_rgb=(0.38, 0.94, 1.00),
        tint_strength=0.44,
        bloom_gain=0.72,
        edge_boost=1.42,
        fog_density=0.58,
    ),
    "velvet": StyleProfile(
        name="velvet",
        bg_rgb=(0.022, 0.008, 0.016),
        fog_rgb=(0.085, 0.022, 0.052),
        shadow_tint=(0.94, 0.34, 0.62),
        rim_rgb=(1.00, 0.72, 0.86),
        tint_strength=0.52,
        bloom_gain=0.80,
        edge_boost=1.28,
        fog_density=0.52,
    ),
    "stardust": StyleProfile(
        name="stardust",
        bg_rgb=(0.016, 0.008, 0.024),
        fog_rgb=(0.065, 0.025, 0.095),
        shadow_tint=(0.96, 0.44, 0.76),
        rim_rgb=(1.00, 0.92, 0.98),
        tint_strength=0.42,
        bloom_gain=0.88,
        edge_boost=1.35,
        fog_density=0.48,
    ),
    "neon-silk": StyleProfile(
        name="neon-silk",
        bg_rgb=(0.010, 0.010, 0.024),
        fog_rgb=(0.030, 0.045, 0.110),
        shadow_tint=(0.86, 0.38, 0.98),
        rim_rgb=(0.34, 0.98, 0.96),
        tint_strength=0.56,
        bloom_gain=0.92,
        edge_boost=1.65,
        fog_density=0.50,
    ),
    "matrix": StyleProfile(
        name="matrix",
        bg_rgb=(0.006, 0.016, 0.008),
        fog_rgb=(0.012, 0.055, 0.022),
        shadow_tint=(0.24, 0.95, 0.46),
        rim_rgb=(0.68, 1.00, 0.76),
        tint_strength=0.88,
        bloom_gain=0.78,
        edge_boost=1.36,
        fog_density=0.55,
    ),
    "mono": StyleProfile(
        name="mono",
        bg_rgb=(0.012, 0.012, 0.014),
        fog_rgb=(0.036, 0.038, 0.044),
        shadow_tint=(0.86, 0.89, 0.94),
        rim_rgb=(1.00, 1.00, 1.00),
        tint_strength=0.94,
        bloom_gain=0.52,
        edge_boost=1.22,
        fog_density=0.45,
    ),
}

CAMERA_PRESETS = ("dolly", "orbit", "parallax", "fly-in")


def parse_resolution(spec: str | None, preset: QualityPreset) -> tuple[int, int]:
    if not spec:
        return preset.width, preset.height
    raw = spec.lower().strip()
    if "x" not in raw:
        raise ValueError(f"Invalid --res '{spec}', expected WIDTHxHEIGHT (e.g. 3840x2160)")
    w_s, h_s = raw.split("x", 1)
    w, h = int(w_s), int(h_s)
    if w < 128 or h < 128:
        raise ValueError(f"Resolution {w}x{h} too small")
    # Force even dimensions for YUV420p H.264/HEVC compatibility
    return w - (w % 2), h - (h % 2)
