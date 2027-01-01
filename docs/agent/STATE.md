# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 0 (License Cleanup & CI Guard) — **READY FOR REVIEW / PR**  
**Base Commit Examined:** `d1fbcd4` (`main`)

## Done (Phase 0)
1. Verified upstream licenses directly from source repositories & websites:
   - `koinoxlovesentropy/blue-lily` & `/two-worlds`: **PolyForm Noncommercial 1.0.0** with `Required Notice: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)`.
   - `koinox/assets/two-worlds/`: Documented derived NASA imagery (`Blue Marble`, `Black Marble`, `VIIRS`) and USGS `SRTM`/`3DEP` terrain tiles via AWS Terrain Tiles.
   - `koinoxlovesentropy/christmas-tree`, `flame-lily`, `higanbana`, `ice-flower`, `koi-pond`: **MIT** (`Copyright (c) 2026 koinoxlovesentropy`), no external image/elevation files.
   - **Critical Finding:** `halilcolak.com` (`isiyan-lilyum`, `isiktan-sakayiklar`, `kurdele-kalp`) carries `© 2027 Halil Çolak. All rights reserved.` with **no OSI license**. Marked `lilies-data.js`, `peonies-data.js`, `hearts-data.js`, and `lilies.js` as `pendingOwnerDecision` release blockers in `licenses-manifest.json` + drafted permission email.
   - `kailashsr38/ascii-magic-art@1.1.0`: **MIT** except `pieces/ocean-sunset.js` & `pieces/starry-ridge.js` (**Unsplash License** per upstream `NOTICE`; both slugs exist in `ascii-catalog.js`).
   - Verified Google Fonts (`Amiri`, `Cormorant Garamond`, `JetBrains Mono`, `Plus Jakarta Sans`) are **SIL OFL-1.1**.
   - Verified all 9 Section 3 reuse candidates (`tauri-plugin-wallpaper` MIT, `electron-as-wallpaper` MIT, `nup-extractor` MIT, `moderngl` MIT, `Depth-Anything-V2-Small` & `Video-Depth-Anything-Small` Apache-2.0 only, `depth-video-studio` MIT, `mediabunny` MPL-2.0 dependency-only, `video-to-ascii` MIT).
2. Added full PolyForm NC 1.0.0 `LICENSE` text + `Required Notice:` next to `koinox/blue-lily.js`, `koinox/two-worlds.js`, and `koinox/assets/two-worlds/`, plus `koinox/LICENSE-MIT-koinox.txt`, `koinox/assets/two-worlds/DATA_SOURCES.md`, and `koinox/README.md`.
3. Created `THIRD_PARTY_NOTICES.md`, `licenses-manifest.json`, `docs/licensing/PERMISSION_REQUESTS.md`, `scripts/check-licenses.mjs`, `scripts/build-release.mjs`, `docs/agent/MAP.md`, and `docs/agent/STATE.md`.
4. Updated `.github/workflows/ci.yml` to syntax-check `*.js`, `docs/*.js`, `koinox/*.js`, `api/*.js`, `scripts/*.mjs`, run `scripts/check-licenses.mjs`, and verify excluded-NC release staging (`scripts/build-release.mjs`).

## Decisions Made
- **Release Exclusions:** `koinox/blue-lily.js`, `koinox/two-worlds.js`, and `koinox/assets/two-worlds/` stay excluded from MIT release builds (`dist/release-web/`) by default via `scripts/build-release.mjs` until/unless `koinoxlovesentropy` grants permission.
- **Halil Çolak Blocker Guard:** CI currently freezes the 4 existing Halil Çolak ports as `pendingOwnerDecision: true` so CI passes for dev branches while blocking **any new unlicensed files/dependencies** and blocking `--strict-release` until the owner either obtains permission or clean-room replaces those 4 geometry files.
- **Web Build:** Kept zero build step for normal web serving (`index.html` at root).

## Next (Phase 1 — Wallpaper App)
1. Resolve open Phase 0 questions with owner (Halil Çolak permission vs clean-room geometry rewrite; whether to keep or omit the 2 Unsplash pieces `ocean-sunset` / `starry-ridge` when vendoring `ascii-magic-art@1.1.0`; confirming if `blue-lily` / `two-worlds` should stay on `main` for dev only or be removed from web deploys too).
2. Check Modular Mojo changelog and verify Windows/MSVC/Rust toolchain availability on machine.
3. Vendor `ascii-magic-art@1.1.0` (`MIT`) locally for offline desktop use.
4. Scaffold `apps/desktop/` using Tauri 2 (`meslzy/tauri-plugin-wallpaper`, `SPIN0ZAi/nup-extractor` UI/tray/backdrop patterns).
