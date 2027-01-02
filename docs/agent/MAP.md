# Repository Map (`docs/agent/MAP.md`)

Updated: Phase 4 (`phase-4/windows-release-installer`).  
Web stack: Vanilla JS + WebGL2 (`#version 300 es`), zero build step for browser serving. Desktop: Tauri 2 + Python ASCII 3D Studio sidecar.

## Core Web Entry & Routing
- `index.html`: Studio generator UI, themed question gate, WebGL2 canvas stage, music dock, creator footer. Loads Google Fonts (`Amiri`, `Cormorant Garamond`, `JetBrains Mono`, `Plus Jakarta Sans`).
- `style.css`: Responsive dark obsidian-velvet glass styling for Studio, Gate, Stage, HUD, Music Dock, Mobile safe areas.
- `app.js` (~2200 lines): URL router (`?name=`, `?v=`, `?rstyle=`, `?c=`, `?lib=`, `?style=`, `?look=`, `?sample=`, `?pk=`, `?mot=`, `?surf=`, `?w=`, `?a3d=1`, `?cam=`, `?a3dstyle=`, `#p=`), 4-tab Studio link generator, gate button physics, `createNameCanvas`, renderer dispatch, deterministic `renderFrame(t)` & `window.__LUMINOUS_EXPORT__`, YouTube/Spotify embeds.
- `studio-export.js`: `window.StudioExport` — deterministic frame-by-frame WebCodecs export (`renderFrame(t)` -> `CanvasSource` via unmodified `vendor/mediabunny/mediabunny.min.mjs` `MPL-2.0`) with zero-drop MP4/WebM muxing and automatic `MediaRecorder` fallback.
- `ascii-3d-web.js`: `window.Ascii3DWeb` — local browser Photo -> ASCII 3D (`onnx-community/depth-anything-v2-small` Apache-2.0 via `@huggingface/transformers@3.8.1` WebGPU/WASM + offline 2.5D fallback) and short-clip Video -> ASCII 3D (WebGPU-only), instanced WebGL2 3D quad shader, 6 styles, and 4 cameras.

## Procedural Bouquet & Occasion Renderers
- `scenes-data.js`: `window.ScenesData` (`SCENE_CATALOG`, `getSceneMeta`, `registerCustomScene`, `computeFlowerCurves`, `buildSceneGeometry`, `buildSceneAura`) — 13 base scenes (`lilies`, `love-rose`, `grand-bouquet`, `roses`, `tulips`, `sunflowers`, `sakura`, `lotus`, `orchids`, `daisies`, `teddy`, `birthday`, `marriage`) plus registry hook for Koinox scenes.
- `lilies-gl.js`: `window.GlowingLiliesGL` (`createWebGLLiliesSimulation`) — primary WebGL2 GPU renderer for `lilies` & `ScenesData` variations.
- `lilies-shaders.js`: `window.LiliesShaders` — GLSL ES 3.00 shaders (`PETAL_*`, `SMOKE_FS`, `PEONY_*`, `HEART_*`, `AUX_MERGE_FS`, `FINAL_FS`, etc.).
- `lilies-data.js`: `window.LiliesData` (`SEED`, `LILIES`, `buildLilyData`, `buildBudData`, `buildGreeneryData`, `buildAuraTextureData`, curve/math helpers — clean-room MIT).
- `peonies-data.js`: `window.PeoniesModule` (`buildPeonyCornerScene`, `computePeonyCurves` — clean-room MIT).
- `hearts-data.js`: `window.HeartsModule` (`buildCanonicalRibbonHeart`, `buildCanonicalRibbonShape`, `buildFloatingHeartInstances` — clean-room MIT).
- `lilies.js`: `window.GlowingLilies` (`createLiliesSimulation` — clean-room MIT 2D Canvas CPU fallback).

## Specialized WebGL2 Engines
- `love-rose.js`: `window.LoveRoseGL` (`createLoveRoseSimulation`, `ROSE_STYLE_ORDER`, `ROSE_STYLE_LABELS`, `_shared`) — 143-language calligraphy rose (`stardust`, `smoke`, `velvet`) with Arabic + Latin weighted phrases and serrated leaf PBR atlas.
- `ascii-catalog.js`: `window.ASCII_MAGIC_CATALOG` — indexed catalog of 734 pieces from `ascii-magic-art@1.1.0` (MIT; contains 2 Unsplash-exception slugs: `ocean-sunset`, `starry-ridge`).
- `ascii-library-gl.js`: `window.AsciiLibraryGL` (`createAsciiLibrarySimulation`, `loadPiece`) — local-first vendored (`vendor/ascii-magic-art/`) + CDN fallback loader + WebGL2 neon/halftone renderer.
- `vendor/ascii-magic-art/`: Offline vendored MIT modules (`732` pieces, `runtime/*`, `LICENSE`, `NOTICE`; excludes Unsplash `ocean-sunset.js` & `starry-ridge.js`).

## Desktop Wallpaper Shell (`apps/desktop/`, Tauri 2 + `tauri-plugin-wallpaper`)
- `apps/desktop/src-tauri/src/lib.rs`: Tauri setup, system tray (`Pause / Resume`, `Next Scene`, `Open Gallery`, `Quit`), per-monitor & span attach, `occlusion`/`shell-restarted`/`lost` recovery, clean detach/reset on exit, `--smoke-test` telemetry hook.
- `apps/desktop/src-tauri/src/backdrop.rs`: Windows DWM Acrylic/Mica dark glass + Win10 `SetWindowCompositionAttribute` fallback + high-contrast & reduced-motion detection (adapted from `SPIN0ZAi/nup-extractor`).
- `apps/desktop/src-tauri/src/power_monitor.rs`: Battery saver (`GetSystemPowerStatus`), fullscreen app focus detector, lock-screen detection, HKCU Run autostart toggle (OFF by default).
- `apps/desktop/src-tauri/src/media_server.rs`: Local HTTP/1.1 `Range` media server for offline looping MP4/WebM & Studio renders.
- `apps/desktop/src-tauri/src/python_runner.rs`: Resolves `engine/` root (repo, bundled `_up_/resources/`, or `exe.parent()`), managed/system Python & custom/managed FFmpeg paths, runs `python-engine/run.py --video` and `run_studio_render` streaming `desktop://studio-progress`.
- `apps/desktop/src-tauri/src/runtime_setup.rs`: First-use verified downloader for pinned standalone `uv`/Python runtime, LGPL FFmpeg (`BtbN/FFmpeg-Builds` `win64-lgpl`) or user's existing `ffmpeg.exe`, and Apache-2.0 Depth Anything Small models with exact byte sizes and SHA-256 checksums (`desktop://setup-progress`).
- `apps/desktop/src/{index.html,styles.css,main.js,wallpaper.html}`: Dark glass sidebar shell (Gallery, Studio with progress/cancel/live-preview, Settings), live hover preview, offline desktop wallpaper bridge.

## Phase 2 Python Sidecar & Kernels (`engine/`, `kernels/`)
- `engine/studio.py`, `engine/studio_cli.py`: CLI entrypoints (`render`, `env`, `presets`).
- `engine/luminous_studio/config.py`: `PRESETS` (`preview` 720p, `high` 1440p, `cinema` 4K60 2x SSAA), `STYLES` (`alley`, `velvet`, `stardust`, `neon-silk`, `matrix`, `mono`), `CAMERA_PRESETS` (`dolly`, `orbit`, `parallax`, `fly-in`).
- `engine/luminous_studio/ffmpeg_io.py`: `probe_media`, chunked streaming decode `iter_video_chunks`, hardware probe `detect_video_encoder` (`h264_nvenc` / `hevc_nvenc` / `av1_nvenc` -> `libx264` CPU fallback), `ChunkVideoWriter`, audio-preserving `concat_and_mux_audio`.
- `engine/luminous_studio/preprocess.py`: CIELAB adaptive gamma + CLAHE dark-footage enhancement (`enhance_dark_frame`) and cell Sobel extraction (`extract_cell_features`).
- `engine/luminous_studio/depth_estimator.py`: Hardware-aware `detect_compute_backend` (`cuda`, DirectML `dml`, `cpu`) + `StudioDepthEstimator` using Apache-2.0 `Video-Depth-Anything-Small` (video) and `onnx-community/depth-anything-v2-small` ONNX (images/DirectML/CPU).
- `engine/third_party/vda/**`: Vendored Apache-2.0 `Video-Depth-Anything` inference modules (`easydict` replaced with `dict`).
- `engine/luminous_studio/arabic_title.py`: Contextual Arabic shaping (`arabic_reshaper`) + BiDi visual ordering + bitmap rasterization (`render_title_mask`).
- `engine/luminous_studio/renderer_gl.py`: `Ascii3DRenderer` — headless OpenGL 3.3 `moderngl` instanced 3D glyph quads, camera projection, mip-sampled DoF, dual-scale bloom, ACES tonemap, 2x SSAA, and 3D title particle assembly.
- `engine/luminous_studio/cli.py`: Chunked pipeline orchestrator supporting `--resume`, `--loop` crossfade, `--preview-file`, `--snap-dir`, and `--json-progress`.
- `kernels/numpy_kernels.py`, `kernels/test_kernels.py`, `kernels/mojo/glyph_kernels.mojo`, `kernels/mojo_bridge.py`: Vectorized glyph hysteresis & temporal depth smoothing kernels + optional WSL2 Mojo probe/benchmark.
- `scripts/build-desktop-web.mjs`: Stages release-compliant MIT web scenes + desktop shell into `apps/desktop/dist/` and stages `apps/desktop/resources/` (`engine/`, `kernels/`, `python-engine/`, `LICENSE`, `THIRD_PARTY_NOTICES.md`) for NSIS/portable bundling.
- `photo-engine-gl.js`: `window.PhotoEngineGL` (`generateSampleCanvas`, `loadImageFromBlobOrUrl`, `encodeCompactShareDataUrl`, `analyzePhotoFeatures`, `createPhotoSimulation`) — photo-to-ASCII/stardust WebGL2 visual reference (`bloom`, `aurora`, `ripple`, `parallax`).

## Koinox Ports (`koinox/`)
Registers scenes into `window.KoinoxScenes[SCENE_META.id]` + `window.ScenesData.registerCustomScene(SCENE_META)`:
- **MIT:** `christmas-tree.js`, `flame-lily.js`, `higanbana.js`, `ice-flower.js`, `koi-pond.js` (`koinox/LICENSE-MIT-koinox.txt`).
- **PolyForm Noncommercial 1.0.0 (EXCLUDED from release builds):**
  - `koinox/blue-lily.js`
  - `koinox/two-worlds.js` + `koinox/assets/two-worlds/` (`day.jpg`, `night.jpg`, `clouds_a.jpg`, `clouds_b.jpg`, `erciyes.png`, `rainier.png`, `dem_meta.json`, `LICENSE`, `DATA_SOURCES.md`)
  - `koinox/LICENSE-POLYFORM-NC-1.0.0.txt`, `koinox/README.md`

## Vercel API, Python & Showcase Docs
- `api/meta.js`, `api/og.js`, `vercel.json`: Edge runtime OpenGraph metadata injection + SVG card generator.
- `python-engine/run.py`: Thin subprocess launcher for local `.py` scripts (`--video`, `--snap`).
- `docs/index.html`, `docs/script.js`, `docs/style.css`, `docs/assets/*.webp`: GitHub Pages showcase + runnable Studio hosted under `/studio/` via `.github/workflows/pages.yml` (`build-release.mjs --strict-release` staged into `_site/studio/`).

## Licensing & Release Gate (`scripts/`, `.github/`)
- `THIRD_PARTY_NOTICES.md`: Full third-party license & data ledger.
- `licenses-manifest.json`: Machine-readable mapping of every file & dependency.
- `scripts/check-licenses.mjs`: CI check failing on unrecorded files/dependencies, forbidden licenses, or PolyForm NC leakage in release staging.
- `scripts/build-release.mjs`: Builds clean web release bundle (`dist/release-web/`) excluding PolyForm NC files + Unsplash catalog entries and stripping excluded `<script>` tags from `index.html`.
- `.github/workflows/ci.yml`: Runs JS syntax checks (`node --check`), `check-licenses.mjs`, `build-release.mjs --strict-release`, and `desktop-windows-check` (`cargo test`).
- `.github/workflows/release.yml`: Builds Windows NSIS installer, portable zip, `THIRD_PARTY_NOTICES.md`, `LICENSE`, and `SHA256SUMS.txt` on `v*` tags / manual dispatch and publishes GitHub Releases.
- `.github/workflows/ci.yml`: Runs JS syntax checks (`node --check`), `check-licenses.mjs`, and `build-release.mjs --strict-release` check.
