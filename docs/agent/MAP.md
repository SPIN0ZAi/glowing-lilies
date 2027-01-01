# Repository Map (`docs/agent/MAP.md`)

Updated: Phase 0 (`phase-0/license-cleanup`).  
Web stack: Vanilla JS + WebGL2 (`#version 300 es`), zero build step for browser serving.

## Core Web Entry & Routing
- `index.html`: Studio generator UI, themed question gate, WebGL2 canvas stage, music dock, creator footer. Loads Google Fonts (`Amiri`, `Cormorant Garamond`, `JetBrains Mono`, `Plus Jakarta Sans`).
- `style.css`: Responsive dark obsidian-velvet glass styling for Studio, Gate, Stage, HUD, Music Dock, Mobile safe areas.
- `app.js` (~2000 lines): URL router (`?name=`, `?v=`, `?rstyle=`, `?c=`, `?lib=`, `?style=`, `?look=`, `?sample=`, `?pk=`, `?mot=`, `?surf=`, `?w=`, `#p=`), Studio link generator, gate button physics, `createNameCanvas`, renderer dispatch, YouTube/Spotify embeds, PNG & MediaRecorder export (`RECORD_LOOP_MS = 8000`).

## Procedural Bouquet & Occasion Renderers
- `scenes-data.js`: `window.ScenesData` (`SCENE_CATALOG`, `getSceneMeta`, `registerCustomScene`, `computeFlowerCurves`, `buildSceneGeometry`, `buildSceneAura`) — 13 base scenes (`lilies`, `love-rose`, `grand-bouquet`, `roses`, `tulips`, `sunflowers`, `sakura`, `lotus`, `orchids`, `daisies`, `teddy`, `birthday`, `marriage`) plus registry hook for Koinox scenes.
- `lilies-gl.js`: `window.GlowingLiliesGL` (`createWebGLLiliesSimulation`) — primary WebGL2 GPU renderer for `lilies` & `ScenesData` variations.
- `lilies-shaders.js`: `window.LiliesShaders` — GLSL ES 3.00 shaders (`PETAL_*`, `SMOKE_FS`, `PEONY_*`, `HEART_*`, `AUX_MERGE_FS`, `FINAL_FS`, etc.).
- `lilies-data.js` *(Halil Çolak source — pending permission)*: `window.LiliesData` (`SEED`, `LILIES`, `buildLilyData`, `buildBudData`, `buildGreeneryData`, `buildAuraTextureData`, curve/math helpers).
- `peonies-data.js` *(Halil Çolak source — pending permission)*: `window.PeoniesModule` (`buildPeonyCornerScene`, `computePeonyCurves`).
- `hearts-data.js` *(Halil Çolak source — pending permission)*: `window.HeartsModule` (`buildCanonicalRibbonHeart`, `buildCanonicalRibbonShape`, `buildFloatingHeartInstances`).
- `lilies.js` *(Halil Çolak source — pending permission)*: `window.GlowingLilies` (`createLiliesSimulation`) — 2D Canvas CPU fallback.

## Specialized WebGL2 Engines
- `love-rose.js`: `window.LoveRoseGL` (`createLoveRoseSimulation`, `ROSE_STYLE_ORDER`, `ROSE_STYLE_LABELS`, `_shared`) — 143-language calligraphy rose (`stardust`, `smoke`, `velvet`) with Arabic + Latin weighted phrases and serrated leaf PBR atlas.
- `ascii-catalog.js`: `window.ASCII_MAGIC_CATALOG` — indexed catalog of 734 pieces from `ascii-magic-art@1.1.0` (MIT; contains 2 Unsplash-exception slugs: `ocean-sunset`, `starry-ridge`).
- `ascii-library-gl.js`: `window.AsciiLibraryGL` (`createAsciiLibrarySimulation`, `loadPiece`) — dynamic CDN ESM loader (`cdn.jsdelivr.net`, `unpkg.com`) + WebGL2 neon/halftone renderer. Needs vendoring in Phase 1 for offline desktop use.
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
- `docs/index.html`, `docs/script.js`, `docs/style.css`, `docs/assets/*.webp`: GitHub Pages showcase (`.github/workflows/pages.yml`).

## Licensing & Release Gate (`scripts/`, `.github/`)
- `THIRD_PARTY_NOTICES.md`: Full third-party license & data ledger.
- `licenses-manifest.json`: Machine-readable mapping of every file & dependency.
- `scripts/check-licenses.mjs`: CI check failing on unrecorded files/dependencies, forbidden licenses, or PolyForm NC leakage in release staging.
- `scripts/build-release.mjs`: Builds clean web release bundle (`dist/release-web/`) excluding PolyForm NC files and stripping their `<script>` tags from `index.html`.
- `.github/workflows/ci.yml`: Runs JS syntax checks (`node --check`), `check-licenses.mjs`, and `build-release.mjs` check.
- `docs/licensing/PERMISSION_REQUESTS.md`: Draft permission emails to `koinoxlovesentropy` and Halil Çolak.
