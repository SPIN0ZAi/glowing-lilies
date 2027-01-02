"""
Luminous Studio CLI (`studio render`, `studio env`, `studio presets`).
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import time
from typing import Any

import numpy as np
from PIL import Image

from kernels.mojo_bridge import probe_wsl_mojo
from kernels.numpy_kernels import GlyphHysteresisState, select_glyphs_with_hysteresis
from engine.luminous_studio.arabic_title import render_title_mask
from engine.luminous_studio.config import (
    CAMERA_PRESETS,
    PRESETS,
    STYLES,
    parse_resolution,
)
from engine.luminous_studio.depth_estimator import (
    StudioDepthEstimator,
    detect_compute_backend,
)
from engine.luminous_studio.ffmpeg_io import (
    ChunkVideoWriter,
    concat_and_mux_audio,
    detect_video_encoder,
    iter_video_chunks,
    probe_media,
)
from engine.luminous_studio.preprocess import (
    AdaptivePreprocessState,
    enhance_dark_frame,
    extract_cell_features,
)
from engine.luminous_studio.renderer_gl import Ascii3DRenderer


def _emit(json_mode: bool, payload: dict[str, Any], human_msg: str | None = None) -> None:
    if json_mode:
        print(json.dumps(payload, ensure_ascii=False), flush=True)
    elif human_msg:
        print(human_msg, flush=True)


def _atomic_save_image(rgb_u8: np.ndarray, dst_path: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(dst_path)), exist_ok=True)
    ext = os.path.splitext(dst_path)[1].lower() or ".jpg"
    tmp = f"{dst_path}.tmp{ext}"
    Image.fromarray(rgb_u8).save(tmp)
    os.replace(tmp, dst_path)


def cmd_env(args: argparse.Namespace) -> int:
    backend = detect_compute_backend(args.device)
    enc_name, _ = detect_video_encoder("auto")
    info = {
        "backend": backend.device,
        "torch_device": backend.torch_device,
        "gpu_name": backend.gpu_name,
        "ort_providers": backend.ort_providers,
        "encoder": enc_name,
        "mojo": probe_wsl_mojo(),
    }
    print(json.dumps(info, indent=2, ensure_ascii=False))
    return 0


def cmd_presets(_args: argparse.Namespace) -> int:
    data = {
        "presets": {k: vars(v) for k, v in PRESETS.items()},
        "styles": list(STYLES.keys()),
        "cameras": list(CAMERA_PRESETS),
    }
    print(json.dumps(data, indent=2))
    return 0


def cmd_render(args: argparse.Namespace) -> int:
    t_start = time.perf_counter()
    in_path = os.path.abspath(args.input)
    if not os.path.isfile(in_path):
        raise FileNotFoundError(f"Input file not found: {in_path}")

    preset = PRESETS[args.preset]
    style = STYLES[args.style]
    out_w, out_h = parse_resolution(args.res, preset)
    target_fps = float(args.fps) if args.fps and args.fps > 0 else float(preset.fps)
    supersample = int(args.supersample) if args.supersample else preset.supersample
    grid_cols = int(args.grid_cols) if args.grid_cols else preset.grid_cols
    grid_rows = max(16, int(round((grid_cols * out_h) / (out_w * 1.65))))

    if args.output:
        out_path = os.path.abspath(args.output)
    else:
        stem, _ = os.path.splitext(in_path)
        out_path = f"{stem}_ascii3d_{args.style}.mp4"

    info = probe_media(in_path)
    dur = float(args.duration) if (args.duration and args.duration > 0) else info.duration
    if info.is_image and not (args.duration and args.duration > 0):
        dur = 6.0
    total_frames = max(1, int(round(dur * target_fps)))

    backend = detect_compute_backend(args.device)
    enc_name, enc_args = detect_video_encoder(args.encoder)

    # Compact analysis dimensions preserve speed & low RAM even for 4K cinema output
    work_w = min(out_w, 960)
    work_w -= work_w % 2
    work_h = max(64, int(round(work_w * out_h / out_w)))
    work_h -= work_h % 2

    work_dir = out_path + ".work"
    meta_path = os.path.join(work_dir, "meta.json")
    loop_head_path = os.path.join(work_dir, "loop_head.npz")
    stat = os.stat(in_path)
    job_sig = {
        "input": in_path,
        "input_size": stat.st_size,
        "input_mtime": int(stat.st_mtime),
        "out_w": out_w,
        "out_h": out_h,
        "fps": target_fps,
        "style": args.style,
        "camera": args.camera,
        "grid_cols": grid_cols,
        "title": args.title or "",
        "loop": bool(args.loop),
        "chunk_size": args.chunk_size,
    }

    chunk_files: list[str] = []
    start_frame = 0
    resumed_chunks = 0
    if args.resume and os.path.isfile(meta_path):
        try:
            with open(meta_path, "r", encoding="utf-8") as mf:
                old_sig = json.load(mf)
            if old_sig == job_sig:
                idx = 0
                while True:
                    cpath = os.path.join(work_dir, f"chunk_{idx:05d}.mp4")
                    if os.path.isfile(cpath) and os.path.getsize(cpath) > 0:
                        chunk_files.append(cpath)
                        idx += 1
                    else:
                        break
                resumed_chunks = idx
                start_frame = idx * args.chunk_size
        except Exception:
            chunk_files.clear()
            resumed_chunks = 0
            start_frame = 0

    if resumed_chunks == 0:
        if os.path.isdir(work_dir):
            shutil.rmtree(work_dir, ignore_errors=True)
        os.makedirs(work_dir, exist_ok=True)
        with open(meta_path, "w", encoding="utf-8") as mf:
            json.dump(job_sig, mf, indent=2)

    _emit(
        args.json_progress,
        {
            "type": "init",
            "total_frames": total_frames,
            "resumed_frames": start_frame,
            "backend": backend.device,
            "gpu_name": backend.gpu_name,
            "encoder": enc_name,
            "message": (
                f"Studio ready: {out_w}x{out_h}@{target_fps:g}fps ({supersample}x SS), "
                f"grid={grid_cols}x{grid_rows}, backend={backend.device} ({backend.gpu_name or 'CPU'}), "
                f"encoder={enc_name}" + (f", resuming frame {start_frame}" if start_frame else "")
            ),
        },
        (
            f"[studio] {out_w}x{out_h} @ {target_fps:g}fps (SS={supersample}x) | "
            f"grid={grid_cols}x{grid_rows} | style={args.style} | camera={args.camera}\n"
            f"[studio] compute={backend.device} ({backend.gpu_name or 'CPU'}) | encoder={enc_name}"
            + (f" | resuming from frame {start_frame}/{total_frames}" if start_frame else "")
        ),
    )

    title_mask = render_title_mask(args.title or "", grid_cols, grid_rows) if args.title else None
    blend_n = min(10, total_frames // 5) if (args.loop and not info.is_image and total_frames >= 24) else 0
    loop_head_frames: list[np.ndarray] = []
    cached_loop_head: np.ndarray | None = None

    snap_indices: set[int] = set()
    if args.snap_dir:
        os.makedirs(args.snap_dir, exist_ok=True)
        snap_indices = {
            min(total_frames - 1, max(0, int(0.5 * target_fps))),
            total_frames // 2,
            max(0, total_frames - max(1, int(0.5 * target_fps))),
        }

    prep_state = AdaptivePreprocessState()
    glyph_state: GlyphHysteresisState | None = None
    depth_est = StudioDepthEstimator(backend=backend, is_image=info.is_image, verbose=not args.json_progress)
    renderer = Ascii3DRenderer(
        out_w=out_w,
        out_h=out_h,
        grid_cols=grid_cols,
        grid_rows=grid_rows,
        style=style,
        supersample=supersample,
    )

    done_frames = start_frame
    try:
        if start_frame < total_frames:
            rem_dur = max(1.0 / target_fps, dur - (start_frame / target_fps)) if (not info.is_image and (args.duration or start_frame > 0)) else dur
            for chunk_idx, rgb_chunk in iter_video_chunks(
                in_path,
                info,
                work_w,
                work_h,
                target_fps,
                chunk_size=args.chunk_size,
                duration_override=rem_dur if (info.is_image or args.duration or start_frame > 0) else None,
                start_frame=start_frame,
            ):
                if chunk_idx * args.chunk_size >= total_frames:
                    break
                take_frames = min(int(rgb_chunk.shape[0]), total_frames - chunk_idx * args.chunk_size)
                if take_frames <= 0:
                    break
                if take_frames < int(rgb_chunk.shape[0]):
                    rgb_chunk = rgb_chunk[:take_frames]
                n_cur = int(rgb_chunk.shape[0])
                enh_chunk = np.empty_like(rgb_chunk)
                lumas = np.empty((n_cur, grid_rows, grid_cols), dtype=np.float32)
                mags = np.empty((n_cur, grid_rows, grid_cols), dtype=np.float32)
                angs = np.empty((n_cur, grid_rows, grid_cols), dtype=np.float32)
                cols = np.empty((n_cur, grid_rows, grid_cols, 3), dtype=np.float32)

                for i in range(n_cur):
                    enh = enhance_dark_frame(rgb_chunk[i], state=prep_state)
                    enh_chunk[i] = enh
                    lum, mag, ang, col = extract_cell_features(enh, enh, grid_cols, grid_rows)
                    lumas[i], mags[i], angs[i], cols[i] = lum, mag, ang, col

                depths = depth_est.estimate_chunk(enh_chunk, lumas, fps=target_fps)

                chunk_final = os.path.join(work_dir, f"chunk_{chunk_idx:05d}.mp4")
                chunk_tmp = chunk_final + ".tmp.mp4"
                writer = ChunkVideoWriter(chunk_tmp, out_w, out_h, target_fps, enc_args)
                mid_frame_rgb: np.ndarray | None = None

                try:
                    for i in range(n_cur):
                        global_idx = chunk_idx * args.chunk_size + i
                        if global_idx >= total_frames:
                            break
                        tone_bin, is_edge, edge_slot, glyph_state = select_glyphs_with_hysteresis(
                            lumas[i], mags[i], angs[i], prev_state=glyph_state
                        )
                        denom = float(total_frames) if (args.loop and info.is_image) else float(max(total_frames - 1, 1))
                        tau = min(1.0, max(0.0, global_idx / denom))
                        t_sec = global_idx / target_fps

                        out_rgb = renderer.render_frame(
                            depth=depths[i],
                            luma=lumas[i],
                            tone_bin=tone_bin,
                            is_edge=is_edge,
                            edge_slot=edge_slot,
                            color_rgb=cols[i],
                            camera_preset=args.camera,
                            tau=tau,
                            time_sec=t_sec,
                            loop=bool(args.loop),
                            title_mask=title_mask,
                        )

                        if blend_n > 0:
                            if global_idx < blend_n:
                                loop_head_frames.append(out_rgb.copy())
                                if len(loop_head_frames) == blend_n:
                                    np.savez_compressed(loop_head_path, head=np.stack(loop_head_frames, axis=0))
                                    loop_head_frames.clear()
                            elif global_idx >= total_frames - blend_n:
                                if cached_loop_head is None and os.path.isfile(loop_head_path):
                                    cached_loop_head = np.load(loop_head_path)["head"]
                                if cached_loop_head is not None:
                                    off = global_idx - (total_frames - blend_n)
                                    alpha = float(off + 1) / float(blend_n + 1)
                                    out_rgb = np.clip(
                                        out_rgb.astype(np.float32) * (1.0 - alpha)
                                        + cached_loop_head[off].astype(np.float32) * alpha,
                                        0,
                                        255,
                                    ).astype(np.uint8)

                        if args.snap_dir and global_idx in snap_indices:
                            snap_file = os.path.join(args.snap_dir, f"still_f{global_idx:05d}.png")
                            _atomic_save_image(out_rgb, snap_file)

                        if i == n_cur // 2:
                            mid_frame_rgb = out_rgb.copy()

                        writer.write_frame(out_rgb)
                        done_frames = global_idx + 1
                finally:
                    writer.close()

                os.replace(chunk_tmp, chunk_final)
                chunk_files.append(chunk_final)

                preview_written = None
                if args.preview_file and mid_frame_rgb is not None:
                    _atomic_save_image(mid_frame_rgb, args.preview_file)
                    preview_written = args.preview_file

                elapsed = time.perf_counter() - t_start
                proc_frames = max(1, done_frames - start_frame)
                fps_rate = proc_frames / max(elapsed, 1e-4)
                rem_frames = max(0, total_frames - done_frames)
                eta = rem_frames / max(fps_rate, 1e-4)
                pct = min(99.0, (done_frames * 100.0) / max(total_frames, 1))
                _emit(
                    args.json_progress,
                    {
                        "type": "progress",
                        "done_frames": done_frames,
                        "total_frames": total_frames,
                        "percent": round(pct, 1),
                        "fps": round(fps_rate, 2),
                        "eta_sec": round(eta, 1),
                        "preview_path": preview_written,
                        "message": f"Chunk {chunk_idx + 1} done ({done_frames}/{total_frames} frames, {fps_rate:.1f} fps)",
                    },
                    f"[studio] {pct:5.1f}% ({done_frames}/{total_frames} frames) | {fps_rate:.1f} fps | ETA {eta:.1f}s",
                )

        if not chunk_files:
            raise RuntimeError("No video frames produced")

        _emit(
            args.json_progress,
            {
                "type": "mux",
                "percent": 99.5,
                "message": "Concatenating chunks & muxing audio track...",
            },
            "[studio] Concatenating chunks & muxing audio...",
        )
        concat_and_mux_audio(
            chunk_files=chunk_files,
            output_path=out_path,
            original_input=in_path,
            has_audio=info.has_audio and not info.is_image,
            seamless_loop=bool(args.loop),
        )
    finally:
        renderer.close()

    if not args.keep_work and os.path.isdir(work_dir):
        shutil.rmtree(work_dir, ignore_errors=True)

    elapsed_total = time.perf_counter() - t_start
    _emit(
        args.json_progress,
        {
            "type": "complete",
            "output_path": out_path,
            "elapsed_sec": round(elapsed_total, 2),
            "total_frames": done_frames,
            "encoder": enc_name,
            "backend": backend.device,
            "percent": 100.0,
            "message": f"Done in {elapsed_total:.2f}s -> {out_path}",
        },
        f"[studio] Complete in {elapsed_total:.2f}s -> {out_path}",
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="studio", description="Luminous Studio ASCII 3D Engine")
    sub = p.add_subparsers(dest="command", required=True)

    p_env = sub.add_parser("env", help="Report GPU/CUDA/DirectML, NVENC and Mojo availability")
    p_env.add_argument("--device", default="auto", choices=("auto", "cuda", "dml", "cpu"))
    p_env.set_defaults(func=cmd_env)

    p_pre = sub.add_parser("presets", help="List presets, visual styles, and camera motions")
    p_pre.set_defaults(func=cmd_presets)

    p_ren = sub.add_parser("render", help="Render photo or video to 3D ASCII video")
    p_ren.add_argument("--input", required=True, help="Input MP4/WebM/MOV/PNG/JPG path")
    p_ren.add_argument("--output", default=None, help="Output MP4 path")
    p_ren.add_argument("--preset", default="preview", choices=tuple(PRESETS.keys()))
    p_ren.add_argument("--style", default="alley", choices=tuple(STYLES.keys()))
    p_ren.add_argument("--camera", default="dolly", choices=CAMERA_PRESETS)
    p_ren.add_argument("--res", default=None, help="Output resolution WIDTHxHEIGHT (e.g. 3840x2160)")
    p_ren.add_argument("--fps", type=float, default=None, help="Target FPS")
    p_ren.add_argument("--supersample", type=int, default=None, help="Render supersample factor (1 or 2)")
    p_ren.add_argument("--grid-cols", type=int, default=None, help="ASCII grid columns override")
    p_ren.add_argument("--title", default="", help="Optional English / shaped RTL Arabic title")
    p_ren.add_argument("--duration", type=float, default=None, help="Optional duration seconds")
    p_ren.add_argument("--loop", action="store_true", help="Make loop seamless cleanly across seam")
    p_ren.add_argument("--chunk-size", type=int, default=32, help="Frames per chunk (limits RAM/VRAM)")
    p_ren.add_argument("--resume", action="store_true", help="Resume interrupted render from .work chunks")
    p_ren.add_argument("--device", default="auto", choices=("auto", "cuda", "dml", "cpu"))
    p_ren.add_argument("--encoder", default="auto", help="Encoder override (e.g. h264_nvenc, libx264)")
    p_ren.add_argument("--preview-file", default=None, help="Optional live preview image path updated per chunk")
    p_ren.add_argument("--snap-dir", default=None, help="Optional directory to dump keyframe PNG stills")
    p_ren.add_argument("--json-progress", action="store_true", help="Emit single-line JSON progress events")
    p_ren.add_argument("--keep-work", action="store_true", help="Keep intermediate .work chunks after render")
    p_ren.set_defaults(func=cmd_render)
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
