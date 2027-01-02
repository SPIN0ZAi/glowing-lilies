# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 2 (`phase-2/python-ascii-3d-studio`) — **COMPLETE / READY FOR PR**  
**Base Commit:** `ec6da7d` (`main`, Phase 1 merged)

## Done (Phases 0–2)
1. **Phase 0 (`#22`) & Phase 1 (`#23`) merged onto `main`:** License ledger, clean-room MIT rewrites, offline `ascii-magic-art` vendoring, Windows Tauri 2 wallpaper shell verified on Win11 Build 26300 (`cargo test` 4 passed, `--smoke-test` verified).
2. **Phase 2 Engine (`engine/`, `kernels/`):**
   - Chunked CLI (`engine/studio.py`, `engine/studio_cli.py`, `engine/luminous_studio/cli.py`) supporting `render`, `env`, `presets`, `--resume`, `--loop`, `--json-progress`, and audio muxing.
   - CIELAB adaptive gamma + CLAHE (`preprocess.py`) for dark footage; vectorized glyph hysteresis + temporal depth smoothing (`kernels/numpy_kernels.py`, `kernels/test_kernels.py` passing; WSL2 Mojo stays disabled when no Linux distro present).
   - Apache-2.0 depth estimation (`depth_estimator.py`) using `Video-Depth-Anything-Small` on CUDA + `onnx-community/depth-anything-v2-small` ONNX for images / DirectML / CPU.
   - Headless `moderngl` 3D instanced glyph renderer (`renderer_gl.py`): 4 cameras (`dolly`, `orbit`, `parallax`, `fly-in`), 6 styles (`alley`, `velvet`, `stardust`, `neon-silk`, `matrix`, `mono`), DoF bokeh, depth fog, dual-scale HDR bloom, `cinema` 4K60 2x SSAA, and 3D English + shaped RTL Arabic title assembly (`arabic_title.py`).
   - Wired live progress, chunk preview thumbnail, cancel, and 1-click "Set Result as Wallpaper" into Tauri Desktop Studio UI (`python_runner.rs`, `lib.rs`, `index.html`, `main.js`).
   - Verified on `NVIDIA GeForce RTX 4080 Laptop GPU` + `h264_nvenc`: 10s `dark_alley` (`38.79s`, 10.000s A/V sync), photo loop (`7.30s`), chunked `--resume`, and 1s `cinema` 4K60 (`17.58s`).

## Next
1. Merge Phase 2 PR (`phase-2/python-ascii-3d-studio`).
2. **Phase 3:** Web deterministic frame-by-frame WebCodecs export (`Vanilagy/mediabunny` MPL-2.0 unmodified) + MediaRecorder fallback, photo/clip WebGPU local ASCII 3D on GitHub Pages, and backwards-compatible share URLs.
3. **Phase 4:** GitHub Actions Windows installer/zip release workflow with SHA-256 sums and SmartScreen documentation.
