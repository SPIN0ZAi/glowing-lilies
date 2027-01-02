# Third-Party Notices & License Ledger

**Luminous Studio / Glowing Lilies & Bouquets** (`SPIN0ZAi/glowing-lilies`) is released under the [MIT License](LICENSE) (`Copyright (c) 2026 Soulaimane Ben Louaret`) for original repository code, except where explicit upstream third-party licenses or notices apply below.

Policy:
- **Allowed to copy / bundle:** `MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `ISC`, `Zlib`, `Unlicense`, `OFL-1.1`, `Public-Domain-US-Gov`.
- **Allowed only as an unmodified external dependency:** `MPL-2.0`.
- **Never shipped in MIT release builds:** `GPL`, `AGPL`, `Commons Clause`, `PolyForm-Noncommercial-1.0.0`, `CC-BY-NC-4.0`, `Unsplash`, or unlicensed / All-Rights-Reserved code.

---

## 1. Koinox Ports — PolyForm Noncommercial 1.0.0 (EXCLUDED FROM RELEASE BUILDS)

The following files and derived assets are ported from repositories by [`koinoxlovesentropy`](https://github.com/koinoxlovesentropy) licensed under **PolyForm Noncommercial License 1.0.0** (`<https://polyformproject.org/licenses/noncommercial/1.0.0>`), NOT MIT:

> **Required Notice:** Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)

- `koinox/blue-lily.js` — ported from [`koinoxlovesentropy/blue-lily`](https://github.com/koinoxlovesentropy/blue-lily)
- `koinox/two-worlds.js` — ported from [`koinoxlovesentropy/two-worlds`](https://github.com/koinoxlovesentropy/two-worlds)
- `koinox/assets/two-worlds/*` — imagery and elevation tiles derived from `koinoxlovesentropy/two-worlds/data/`
- License text on disk: [koinox/LICENSE-POLYFORM-NC-1.0.0.txt](koinox/LICENSE-POLYFORM-NC-1.0.0.txt) and [koinox/assets/two-worlds/LICENSE](koinox/assets/two-worlds/LICENSE)

**Release Action:** Always excluded from staged release bundles by `scripts/build-release.mjs` (kept in repository development tree only with full PolyForm Noncommercial notice).

### Underlying Data in `koinox/assets/two-worlds/`
- `day.jpg`, `night.jpg`, `clouds_a.jpg`, `clouds_b.jpg`: Reduced imagery originally sourced via `koinoxlovesentropy/two-worlds` from **NASA** (Blue Marble, Black Marble, VIIRS; cloud layers dated `2023-06-21` and `2023-08-28`). NASA Earth Observatory imagery is U.S. Government / Public Domain (attribution requested).
- `erciyes.png`, `rainier.png`, `dem_meta.json`: Elevation tiles derived from `erciyes.npz` (Mount Erciyes) and `rainier.npz` (Mount Rainier) originally sourced from **Terrain Tiles on AWS** (Mapzen/Tilezen Terrain Tiles — **SRTM and 3DEP terrain data courtesy of the U.S. Geological Survey**).

---

## 2. Koinox Ports — MIT License (Included)

Ported from [`koinoxlovesentropy`](https://github.com/koinoxlovesentropy) repositories explicitly published under the **MIT License**:

```text
MIT License
Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
```

- `koinox/christmas-tree.js` ← [`koinoxlovesentropy/christmas-tree`](https://github.com/koinoxlovesentropy/christmas-tree) (MIT; pure procedural & GLSL, no external image/elevation files)
- `koinox/flame-lily.js` ← [`koinoxlovesentropy/flame-lily`](https://github.com/koinoxlovesentropy/flame-lily) (MIT; pure procedural geometry & grains, no external image/elevation files)
- `koinox/higanbana.js` ← [`koinoxlovesentropy/higanbana`](https://github.com/koinoxlovesentropy/higanbana) (MIT; embeds 47-language phrase table, uses browser system fonts)
- `koinox/ice-flower.js` ← [`koinoxlovesentropy/ice-flower`](https://github.com/koinoxlovesentropy/ice-flower) (MIT; procedural crystal/lake math & noise terrain, no image/elevation files)
- `koinox/koi-pond.js` ← [`koinoxlovesentropy/koi-pond`](https://github.com/koinoxlovesentropy/koi-pond) (MIT; procedural raymarch + browser monospace canvas atlas)
- License text on disk: [koinox/LICENSE-MIT-koinox.txt](koinox/LICENSE-MIT-koinox.txt)

---

## 3. ASCII Magic Art (`ascii-magic-art@1.1.0`) — MIT (Unsplash Pieces Excluded in Releases)

Used via metadata index (`ascii-catalog.js`), vendored local MIT modules (`vendor/ascii-magic-art/`), and loader (`ascii-library-gl.js`, offline local first with CDN fallback).

- **Upstream Repository:** [`kailashsr38/ascii-magic-art`](https://github.com/kailashsr38/ascii-magic-art) (`v1.1.0`)
- **Primary License:** MIT License (`Copyright (c) 2026 ASCII Magic (ascii-magic.com)`)
- **Upstream `NOTICE` Exception:** `pieces/ocean-sunset.js` (César Couto) and `pieces/starry-ridge.js` (Vincentiu Solomon) retain the **Unsplash License**. To keep staged releases purely MIT, `scripts/build-release.mjs` strips `ocean-sunset` and `starry-ridge` from staged `ascii-catalog.js`, and offline desktop vendoring excludes those two files (retaining 732 MIT pieces).

---

## 4. Original Clean-Room Core Renderers (MIT)

- `lilies-data.js`, `peonies-data.js`, `hearts-data.js`, `lilies.js`, `lilies-gl.js`, `lilies-shaders.js`, `scenes-data.js`, `love-rose.js`, and `photo-engine-gl.js` are authored clean-room in this repository under the **MIT License** (`Copyright (c) 2026 Soulaimane Ben Louaret`) using analytical parametric floral splines, golden-angle phyllotaxis tiers, classical parametric curves, and GLSL ES 3.00 shaders.

---

## 5. Fonts & Runtime Media Embeds

### Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`)
| Family | License | Upstream Copyright |
| --- | --- | --- |
| `Amiri` | SIL Open Font License 1.1 (`OFL-1.1`) | Copyright 2010-2022 The Amiri Project Authors (`github.com/aliftype/amiri`) |
| `Cormorant Garamond` | SIL Open Font License 1.1 (`OFL-1.1`) | Copyright 2015 The Cormorant Project Authors (`github.com/CatharsisFonts/Cormorant`) |
| `JetBrains Mono` | SIL Open Font License 1.1 (`OFL-1.1`) | Copyright 2020 The JetBrains Mono Project Authors (`github.com/JetBrains/JetBrainsMono`) |
| `Plus Jakarta Sans` | SIL Open Font License 1.1 (`OFL-1.1`) | Copyright 2020 The Plus Jakarta Sans Project Authors (`github.com/tokotype/PlusJakartaSans`) |

### External Runtime Services (No code or assets bundled)
- **YouTube IFrame Player API / Embeds** (`youtube.com/embed/...`) — optional runtime iframe playback for user-provided URLs (`app.js`).
- **Spotify Embeds** (`open.spotify.com/embed/...`) — optional runtime iframe playback for user-provided URLs (`app.js`).

---

## 6. Desktop Shell & Dependencies (`apps/desktop/`)

`apps/desktop/` is built on Tauri 2 (MIT / Apache-2.0) and uses the following permissively licensed packages, reusing backdrop/tray UI patterns from [`SPIN0ZAi/nup-extractor`](https://github.com/SPIN0ZAi/nup-extractor) (MIT):

| Crate / Package | License | Upstream |
| --- | --- | --- |
| `tauri`, `tauri-build`, `@tauri-apps/api`, `@tauri-apps/cli` | `MIT OR Apache-2.0` | `tauri-apps/tauri` |
| `tauri-plugin-wallpaper` | `MIT` | `meslzy/tauri-plugin-wallpaper` |
| `serde`, `serde_json` | `MIT OR Apache-2.0` | `serde-rs/serde` |
| `rfd` | `MIT` | `PolyMeilex/rfd` |
| `windows` | `MIT OR Apache-2.0` | `microsoft/windows-rs` |

---

## 7. Approved Reuse Registry (Phases 2–4 — Checked Upstream, Re-Verify Before Adding)

| Component / Repo | Verified License | Integration Rule |
| --- | --- | --- |
| [`meslzy/tauri-plugin-wallpaper`](https://github.com/meslzy/tauri-plugin-wallpaper) | MIT (`Copyright (c) 2026 mbalawi`) | Allowed |
| [`meslzy/electron-as-wallpaper`](https://github.com/meslzy/electron-as-wallpaper) | MIT (`Copyright (c) 2026 mbalawi`) | Allowed fallback |
| [`SPIN0ZAi/nup-extractor`](https://github.com/SPIN0ZAi/nup-extractor) | MIT (`Copyright (c) 2026 ssola`) | Allowed (owner's repo) |
| [`moderngl/moderngl`](https://github.com/moderngl/moderngl) | MIT (`Copyright (c) 2017-2026 Szabolcs Dombi, Einar Forselv`) | Allowed |
| [`DepthAnything/Depth-Anything-V2`](https://github.com/DepthAnything/Depth-Anything-V2) | **Apache-2.0 (`Small` model ONLY)** | **NEVER** use `Base/Large/Giant` (`CC-BY-NC-4.0`) |
| [`DepthAnything/Video-Depth-Anything`](https://github.com/DepthAnything/Video-Depth-Anything) | **Apache-2.0 (`Small` model ONLY)** | **NEVER** use `Base/Large` (`CC-BY-NC-4.0`) |
| [`BeatAPI/depth-video-studio`](https://github.com/BeatAPI/depth-video-studio) | MIT (`Copyright (c) 2026 BeatAPI`) | Allowed reference/code |
| [`Vanilagy/mediabunny`](https://github.com/Vanilagy/mediabunny) | **MPL-2.0** | Allowed **ONLY** as an unmodified package dependency |
| [`joelibaceta/video-to-ascii`](https://github.com/joelibaceta/video-to-ascii) | MIT (`Copyright (c) 2018 Joel Ibaceta`) | Allowed |

## 8. Python ASCII 3D Studio Engine & Kernels (`engine/`, `kernels/`)
- **First-party MIT Engine & Kernels:** `engine/studio.py`, `engine/studio_cli.py`, `engine/requirements.txt`, `engine/luminous_studio/*.py`, `kernels/__init__.py`, `kernels/*.py`, and `kernels/mojo/glyph_kernels.mojo` are licensed under **MIT**.
- **Vendored Inference Modules (`engine/third_party/vda/**`):** Modified inference code from [`DepthAnything/Video-Depth-Anything`](https://github.com/DepthAnything/Video-Depth-Anything) (`Copyright (2025) Bytedance Ltd. and/or its affiliates`), licensed under **Apache-2.0** (full notice preserved at `engine/third_party/vda/LICENSE`; `easydict` removed in `dpt_temporal.py` in favor of standard Python `dict`). Paired strictly with `depth-anything/Video-Depth-Anything-Small` (**Apache-2.0**) and `onnx-community/depth-anything-v2-small` (**Apache-2.0**); noncommercial Base/Large/Giant checkpoints are never used.
- **Python Package Dependencies (`engine/requirements.txt`):**
  - `numpy` (**BSD-3-Clause**) — array math & reference kernels
  - `pillow` (**MIT-CMU**) — bitmap font glyph atlas & title rasterization
  - `opencv-python-headless` (**Apache-2.0**) — CLAHE dark-footage enhancement & Sobel gradients
  - `moderngl` (**MIT**) — headless OpenGL 3.3 instanced 3D quad & bloom rendering
  - `huggingface-hub` (**Apache-2.0**) — on-demand Apache-2.0 `Small` depth checkpoint fetching
  - `tqdm` (**MPL-2.0**, unmodified pip dependency; contains dual MIT-licensed portions upstream) — Video-Depth-Anything progress iteration
  - `einops` (**MIT**) — tensor reshaping for VDA temporal attention
  - `safetensors` (**Apache-2.0**) — safe tensor serialization
  - `arabic-reshaper` (**MIT**) — contextual Arabic shaping for bilingual names/titles
  - `uharfbuzz` (**Apache-2.0**) — HarfBuzz bindings for typography verification
  - `onnxruntime` (**MIT**) — ONNX Runtime (`Depth-Anything-V2-Small` CPU & DirectML/CUDA inference)
  - `torch` / `torchvision` (**BSD-3-Clause**) — GPU/CPU tensor runtime for `Video-Depth-Anything-Small`

## 9. Phase 3 WebCodecs & Browser Depth Modules (`studio-export.js`, `ascii-3d-web.js`, `vendor/mediabunny/`)
- **First-party MIT Web Modules:** `studio-export.js` and `ascii-3d-web.js` are licensed under **MIT**.
- **Mediabunny (`vendor/mediabunny/mediabunny.min.mjs`, `v1.66.8`):** Included strictly as an **unmodified** prebuilt dependency (`MPL-2.0`, Copyright (c) 2026-present Vanilagy and contributors; license preserved at `vendor/mediabunny/LICENSE`) for deterministic WebCodecs frame-by-frame MP4/WebM muxing.
- **Browser Depth Inference (`@huggingface/transformers@3.8.1`, CDN ESM):** Loaded dynamically on demand under **Apache-2.0** to evaluate `onnx-community/depth-anything-v2-small` (**Apache-2.0**) cleanly inside the user's browser via WebGPU/WASM (following `BeatAPI/depth-video-studio`, MIT).

## 10. Phase 4 Windows Release & Verified First-Use Runtime Dependencies
- **Rust Downloader & Archive Crates (`apps/desktop/src-tauri/Cargo.toml`):** `reqwest` (**MIT / Apache-2.0**, `rustls-tls`), `sha2` (**MIT / Apache-2.0**), and `zip` (**MIT**).
- **Standalone Python Provisioning (`astral-sh/uv` `0.14.0`):** Downloaded on first use with SHA-256 verification (`uv` dual **MIT / Apache-2.0**; Python **PSF-2.0**).
- **Non-GPL Video Processing (`FFmpeg-Builds` `win64-lgpl`):** Downloaded on first use ONLY if requested (user may instead point to an existing `ffmpeg.exe`); **LGPL-2.1** only — GPL builds of FFmpeg are never bundled or downloaded.
- **Depth Models on Hugging Face (`huggingface.co`):** First-use desktop setup fetches strictly `depth-anything/Video-Depth-Anything-Small` (**Apache-2.0**) and `onnx-community/depth-anything-v2-small` (**Apache-2.0**) with size display and SHA-256 verification.

### Explicit Do-Not-Copy List
- **Lively Wallpaper** (`GPL-3.0`) — DO NOT COPY.
- **DepthFlow** (`AGPL-3.0`) — DO NOT COPY.
- **RobustVideoMatting** (`GPL-3.0`) — DO NOT COPY.
- **React Bits** (`MIT + Commons Clause`) — DO NOT COPY.
- **`emilwidlund/ASCII`** (no license) — DO NOT COPY.
- **Depth Anything V2 / Video Depth Anything `Base`, `Large`, `Giant`** (`CC-BY-NC-4.0`) — DO NOT USE.
- **GPL builds of FFmpeg** — DO NOT BUNDLE; use an LGPL FFmpeg build or the user's system FFmpeg.
