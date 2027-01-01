# Third-Party Notices & License Ledger

**Luminous Studio / Glowing Lilies & Bouquets** (`SPIN0ZAi/glowing-lilies`) is released under the [MIT License](LICENSE) (`Copyright (c) 2026 Soulaimane Ben Louaret`) for original repository code, except where explicit upstream third-party licenses or notices apply below.

Policy:
- **Allowed to copy / bundle:** `MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `ISC`, `Zlib`, `Unlicense`, `OFL-1.1`, `Public-Domain-US-Gov`.
- **Allowed only as an unmodified external dependency:** `MPL-2.0`.
- **Never shipped in MIT release builds:** `GPL`, `AGPL`, `Commons Clause`, `PolyForm-Noncommercial-1.0.0`, `CC-BY-NC-4.0`, or unlicensed / All-Rights-Reserved code.

---

## 1. Koinox Ports — PolyForm Noncommercial 1.0.0 (EXCLUDED FROM RELEASE BUILDS)

The following files and derived assets are ported from repositories by [`koinoxlovesentropy`](https://github.com/koinoxlovesentropy) that are licensed under **PolyForm Noncommercial License 1.0.0** (`<https://polyformproject.org/licenses/noncommercial/1.0.0>`), NOT MIT:

> **Required Notice:** Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)

- `koinox/blue-lily.js` — ported from [`koinoxlovesentropy/blue-lily`](https://github.com/koinoxlovesentropy/blue-lily)
- `koinox/two-worlds.js` — ported from [`koinoxlovesentropy/two-worlds`](https://github.com/koinoxlovesentropy/two-worlds)
- `koinox/assets/two-worlds/*` — imagery and elevation tiles derived from `koinoxlovesentropy/two-worlds/data/`
- License text on disk: [koinox/LICENSE-POLYFORM-NC-1.0.0.txt](koinox/LICENSE-POLYFORM-NC-1.0.0.txt) and [koinox/assets/two-worlds/LICENSE](koinox/assets/two-worlds/LICENSE)

**Default Release Action:** Excluded from release builds by `scripts/build-release.mjs`. Permission request drafted in [`docs/licensing/PERMISSION_REQUESTS.md`](docs/licensing/PERMISSION_REQUESTS.md).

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

## 3. ASCII Magic Art (`ascii-magic-art@1.1.0`) — MIT + Unsplash Exception

Used via metadata index (`ascii-catalog.js`) and on-demand CDN ESM loader (`ascii-library-gl.js` from `cdn.jsdelivr.net` / `unpkg.com`, to be vendored locally in Phase 1).

- **Upstream Repository:** [`kailashsr38/ascii-magic-art`](https://github.com/kailashsr38/ascii-magic-art) (`v1.1.0`)
- **Primary License:** MIT License (`Copyright (c) 2026 ASCII Magic (ascii-magic.com)`)
- **Upstream `NOTICE` Exception:**
  - `pieces/ocean-sunset.js` (photo by César Couto, `unsplash.com/photos/ZGx6vRlEySY`)
  - `pieces/starry-ridge.js` (photo by Vincentiu Solomon, `unsplash.com/photos/ln5drpv_ImI`)
  - Per upstream `NOTICE`: *"These two scenes are halftone renderings of photographs published on Unsplash under the Unsplash License (https://unsplash.com/license). The image data in these two files stays under that license, not MIT. You may use and modify them, but not sell them unaltered or use them to build a competing photo service."*
  - **Open Phase 0 Action:** Both slugs (`ocean-sunset`, `starry-ridge`) are present in `ascii-catalog.js`. Decide before offline desktop vendoring (Phase 1) whether to filter them out or retain them with the Unsplash License notice.

---

## 4. Halil Çolak (`halilcolak.com` / `@diamondart.dev`) — UNLICENSED / PENDING OWNER ACTION

- **Affected files:** `lilies-data.js`, `peonies-data.js`, `hearts-data.js`, `lilies.js` (and `lilies-gl.js` / `lilies-shaders.js` / `scenes-data.js` at runtime via `window.LiliesData`, `window.PeoniesModule`, `window.HeartsModule`).
- **Provenance:** Ported constants, Bezier curve control points, and CPU rendering algorithms from Python scripts (`glowing_lilies.py`, `luminous_peonies.py`, `ribbon_heart.py`) published at:
  - `https://halilcolak.com/en/kaynak-kodlar/isiyan-lilyum`
  - `https://halilcolak.com/en/kaynak-kodlar/isiktan-sakayiklar`
  - `https://halilcolak.com/en/kaynak-kodlar/kurdele-kalp`
- **Upstream License Finding (verified 2 Jan 2027):** All pages on `halilcolak.com` carry `© 2027 Halil Çolak. All rights reserved.` with **no OSI-approved open-source license** (and `github.com/Halil-Colak` publishes no open-source license for those scripts).
- **Phase 0 Status:** Flagged as `pending-permission` release blocker in `licenses-manifest.json` (`--strict-release` fails until resolved). Either obtain written MIT/permissive permission from Halil Çolak (`docs/licensing/PERMISSION_REQUESTS.md`) or replace these data constants with clean-room procedural geometry before cutting binary releases.
- **Note on `photo-engine-gl.js` and `love-rose.js`:** Original GLSL ES 3.00 / JavaScript renderers authored in this repository; shader comments mentioning `"Halil Colak"` describe visual aesthetic inspiration only, not copied code or data.

---

## 5. Fonts & Runtime Media Embeds

### Google Fonts (loaded cleanly in HTML via `fonts.googleapis.com` / `fonts.gstatic.com`)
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

## 6. Approved Reuse Registry (Phases 1–4 — Checked 2 Jan 2027, Re-Verify Before Adding)

These external repositories have not been added yet; their upstream `LICENSE` files were verified in Phase 0:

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

### Explicit Do-Not-Copy List
- **Lively Wallpaper** (`GPL-3.0`) — DO NOT COPY.
- **DepthFlow** (`AGPL-3.0`) — DO NOT COPY.
- **RobustVideoMatting** (`GPL-3.0`) — DO NOT COPY.
- **React Bits** (`MIT + Commons Clause`) — DO NOT COPY.
- **`emilwidlund/ASCII`** (no license) — DO NOT COPY.
- **Depth Anything V2 / Video Depth Anything `Base`, `Large`, `Giant`** (`CC-BY-NC-4.0`) — DO NOT USE.
- **GPL builds of FFmpeg** (e.g., `libx264` GPL static builds without LGPL separation) — DO NOT BUNDLE; use an LGPL FFmpeg build or user-installed FFmpeg in Phase 2/4.
