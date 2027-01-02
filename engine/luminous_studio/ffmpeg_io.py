"""
FFmpeg/FFprobe media decode, hardware NVENC + CPU encode detection,
original audio preservation, seamless loop support, and chunked streaming.
"""
from __future__ import annotations

from dataclasses import dataclass
import json
import os
import shutil
import subprocess
from typing import Iterator
import numpy as np
from PIL import Image


IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}


@dataclass
class MediaInfo:
    width: int
    height: int
    fps: float
    duration: float
    total_frames: int
    has_audio: bool
    is_image: bool


def _require_bin(name: str) -> str:
    p = shutil.which(name)
    if not p:
        raise RuntimeError(f"'{name}' executable not found on PATH.")
    return p


def _parse_rate(rate_str: str | None, default: float = 30.0) -> float:
    if not rate_str:
        return default
    if "/" in rate_str:
        num, den = rate_str.split("/", 1)
        try:
            d = float(den)
            return float(num) / d if d > 0 else default
        except ValueError:
            return default
    try:
        v = float(rate_str)
        return v if v > 0 else default
    except ValueError:
        return default


def probe_media(input_path: str) -> MediaInfo:
    if not os.path.isfile(input_path):
        raise FileNotFoundError(f"Input not found: {input_path}")

    ext = os.path.splitext(input_path)[1].lower()
    if ext in IMAGE_EXTS:
        with Image.open(input_path) as im:
            w, h = im.size
        return MediaInfo(width=w, height=h, fps=30.0, duration=4.0, total_frames=120, has_audio=False, is_image=True)

    ffprobe = _require_bin("ffprobe")
    out = subprocess.check_output(
        [ffprobe, "-v", "quiet", "-print_format", "json", "-show_streams", "-show_format", input_path],
        text=True,
    )
    meta = json.loads(out)
    vstream = next((s for s in meta.get("streams", []) if s.get("codec_type") == "video"), None)
    if not vstream:
        raise RuntimeError(f"No video stream found in {input_path}")
    has_audio = any(s.get("codec_type") == "audio" for s in meta.get("streams", []))

    w = int(vstream["width"])
    h = int(vstream["height"])
    fps = _parse_rate(vstream.get("avg_frame_rate") or vstream.get("r_frame_rate"), 30.0)
    duration = float(vstream.get("duration") or meta.get("format", {}).get("duration") or 0.0)
    nb_frames = int(vstream["nb_frames"]) if str(vstream.get("nb_frames", "")).isdigit() else int(round(duration * fps))
    if duration <= 0 and nb_frames > 0:
        duration = nb_frames / fps
    return MediaInfo(width=w, height=h, fps=fps, duration=duration, total_frames=max(1, nb_frames), has_audio=has_audio, is_image=False)


def load_image_rgb(input_path: str, work_w: int, work_h: int) -> np.ndarray:
    with Image.open(input_path) as im:
        rgb = im.convert("RGB").resize((work_w, work_h), Image.Resampling.LANCZOS)
        return np.asarray(rgb, dtype=np.uint8)


def iter_video_chunks(
    input_path: str,
    info: MediaInfo,
    work_w: int,
    work_h: int,
    target_fps: float,
    chunk_size: int = 32,
    duration_override: float | None = None,
    start_frame: int = 0,
) -> Iterator[tuple[int, np.ndarray]]:
    """
    Yield `(chunk_idx, uint8_frames[N, H, W, 3])` cleanly without loading full clips into RAM.
    """
    if info.is_image:
        img = load_image_rgb(input_path, work_w, work_h)
        dur = duration_override if duration_override and duration_override > 0 else info.duration
        n_frames = max(1, int(round(dur * target_fps)))
        cur = start_frame
        chunk_idx = cur // chunk_size
        while cur < n_frames:
            take = min(chunk_size, n_frames - cur)
            batch = np.broadcast_to(img[None, ...], (take, work_h, work_w, 3)).copy()
            yield chunk_idx, batch
            cur += take
            chunk_idx += 1
        return

    ffmpeg = _require_bin("ffmpeg")
    cmd = [ffmpeg, "-hide_banner", "-loglevel", "error"]
    if start_frame > 0:
        cmd += ["-ss", f"{start_frame / target_fps:.6f}"]
    cmd += ["-i", input_path]
    if duration_override and duration_override > 0:
        cmd += ["-t", f"{duration_override:.6f}"]
    vf = f"fps={target_fps:.6f},scale={work_w}:{work_h}:flags=lanczos"
    cmd += ["-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]

    frame_bytes = work_w * work_h * 3
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdout is not None
    chunk_idx = start_frame // chunk_size
    buf: list[np.ndarray] = []

    try:
        while True:
            raw = proc.stdout.read(frame_bytes)
            if not raw or len(raw) < frame_bytes:
                break
            arr = np.frombuffer(raw, dtype=np.uint8).reshape(work_h, work_w, 3).copy()
            buf.append(arr)
            if len(buf) >= chunk_size:
                yield chunk_idx, np.stack(buf, axis=0)
                buf.clear()
                chunk_idx += 1
        if buf:
            yield chunk_idx, np.stack(buf, axis=0)
    finally:
        proc.stdout.close()
        stderr = proc.stderr.read().decode("utf-8", errors="replace") if proc.stderr else ""
        rc = proc.wait()
        if rc != 0 and chunk_idx == start_frame // chunk_size and not buf:
            raise RuntimeError(f"FFmpeg decode failed ({rc}): {stderr}")


def _probe_encoder_works(ffmpeg: str, codec_args: list[str]) -> bool:
    cmd = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-f", "lavfi", "-i", "color=black:s=256x256:r=30:d=0.1",
        *codec_args, "-f", "null", "-",
    ]
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return res.returncode == 0


def detect_video_encoder(preferred: str = "auto") -> tuple[str, list[str]]:
    """
    Detect fastest working video encoder: probes NVENC H.264/HEVC/AV1 first,
    then falls back cleanly to software codecs (`libx264` -> `libopenh264` -> `libvpx-vp9` -> `mpeg4`).
    """
    ffmpeg = _require_bin("ffmpeg")
    pref = preferred.lower().strip()
    candidates: list[tuple[str, list[str]]] = [
        ("h264_nvenc", ["-c:v", "h264_nvenc", "-preset", "p5", "-cq", "19", "-pix_fmt", "yuv420p"]),
        ("hevc_nvenc", ["-c:v", "hevc_nvenc", "-preset", "p5", "-cq", "21", "-pix_fmt", "yuv420p"]),
        ("av1_nvenc", ["-c:v", "av1_nvenc", "-preset", "p5", "-cq", "24", "-pix_fmt", "yuv420p"]),
        ("libx264", ["-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p"]),
        ("libopenh264", ["-c:v", "libopenh264", "-pix_fmt", "yuv420p"]),
        ("libvpx-vp9", ["-c:v", "libvpx-vp9", "-crf", "24", "-b:v", "0", "-pix_fmt", "yuv420p"]),
        ("mpeg4", ["-c:v", "mpeg4", "-q:v", "3", "-pix_fmt", "yuv420p"]),
    ]

    if pref != "auto":
        for name, args in candidates:
            if name == pref and _probe_encoder_works(ffmpeg, args):
                return name, args

    for name, args in candidates:
        if _probe_encoder_works(ffmpeg, args):
            return name, args

    raise RuntimeError("No working FFmpeg video encoder found")


class ChunkVideoWriter:
    """Writes rendered RGB24 frames into an encoded segment file via FFmpeg pipe."""

    def __init__(self, output_path: str, width: int, height: int, fps: float, encoder_args: list[str]) -> None:
        self.output_path = output_path
        self.width = width
        self.height = height
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        ffmpeg = _require_bin("ffmpeg")
        cmd = [
            ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{width}x{height}", "-r", f"{fps:.6f}",
            "-i", "pipe:0",
            *encoder_args,
            "-movflags", "+faststart",
            output_path,
        ]
        self.proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    def write_frame(self, rgb_u8: np.ndarray) -> None:
        if self.proc.stdin is None:
            raise RuntimeError("Encoder stdin closed")
        self.proc.stdin.write(np.ascontiguousarray(rgb_u8, dtype=np.uint8).tobytes())

    def close(self) -> None:
        if self.proc.stdin:
            self.proc.stdin.close()
        stderr = self.proc.stderr.read().decode("utf-8", errors="replace") if self.proc.stderr else ""
        rc = self.proc.wait()
        if rc != 0:
            raise RuntimeError(f"FFmpeg encode failed ({rc}): {stderr}")


def concat_and_mux_audio(
    chunk_files: list[str],
    output_path: str,
    original_input: str | None,
    has_audio: bool,
    seamless_loop: bool = False,
) -> None:
    ffmpeg = _require_bin("ffmpeg")
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    concat_list = output_path + ".concat.txt"
    with open(concat_list, "w", encoding="utf-8") as f:
        for p in chunk_files:
            escaped = os.path.abspath(p).replace("'", "'\\''")
            f.write(f"file '{escaped}'\n")

    try:
        video_only = output_path + ".nomux.mp4" if (has_audio and original_input and not seamless_loop) else output_path
        subprocess.check_call([
            ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
            "-f", "concat", "-safe", "0", "-i", concat_list,
            "-c:v", "copy", "-movflags", "+faststart", video_only,
        ])

        if has_audio and original_input and not seamless_loop:
            subprocess.check_call([
                ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                "-i", video_only, "-i", original_input,
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-shortest", "-movflags", "+faststart",
                output_path,
            ])
            try:
                os.remove(video_only)
            except OSError:
                pass
    finally:
        try:
            os.remove(concat_list)
        except OSError:
            pass
