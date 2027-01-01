# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 0 (Clean-Room Rewrites & Strict License Gate) — **READY FOR MERGE -> PHASE 1**  
**Base Commit Examined:** `d1fbcd4` (`main`)

## Done (Phase 0)
1. Clean-room MIT rewrites authored in pure analytical parametric math & splines for:
   - `lilies-data.js` (recurved lily tepal integrator, procedural stamens/pistil, helical bud, branching greenery)
   - `peonies-data.js` (Fibonacci phyllotaxis peony whorls, procedural branching foliage, polar rose-spiral silk threads)
   - `hearts-data.js` (classical cardioid/parametric heart contours + Archimedean filigree swirls + 5 side variants)
   - `lilies.js` (clean-room 2D Canvas CPU fallback reusing `LiliesData`)
2. Enforced zero permission-request policy: removed `docs/licensing/PERMISSION_REQUESTS.md`, cleared all pending permission blockers, and verified `--strict-release` passes with exit code `0`.
3. Excluded PolyForm Noncommercial 1.0.0 ports (`koinox/blue-lily.js`, `koinox/two-worlds.js`, `koinox/assets/two-worlds/**`) and Unsplash-exception pieces (`ocean-sunset`, `starry-ridge`) from staged release bundles (`scripts/build-release.mjs` -> `dist/release-web/`).
4. Updated `THIRD_PARTY_NOTICES.md`, `licenses-manifest.json`, `scripts/check-licenses.mjs`, `.github/workflows/ci.yml`, `docs/agent/MAP.md`, and `docs/agent/STATE.md`.

## Decisions Made
- **Release Exclusions:** `koinox/blue-lily.js`, `koinox/two-worlds.js`, and `koinox/assets/two-worlds/` remain excluded from staged release bundles by default (`scripts/build-release.mjs`) with full PolyForm Noncommercial 1.0.0 `Required Notice` next to source files.
- **No Third-Party Permission Requests:** Per owner direction, zero permission emails are sent; noncommercial upstream remains excluded from releases and core geometry is 100% clean-room MIT.
- **Unsplash Exclusion:** `ocean-sunset` and `starry-ridge` are stripped cleanly from staged `ascii-catalog.js` and omitted during offline desktop vendoring so release artifacts carry 732 pure MIT pieces.

## Next
1. Merge Phase 0 (`phase-0/license-cleanup`, PR #22) into `main`.
2. **Phase 1 (`phase-1/desktop-wallpaper-app`):** Vendor `ascii-magic-art@1.1.0` (`MIT`) locally + scaffold Tauri 2 desktop wallpaper app (`apps/desktop/` using `meslzy/tauri-plugin-wallpaper` & `SPIN0ZAi/nup-extractor` UI/tray/backdrop patterns).
3. **Phase 2 (`phase-2/python-ascii-3d-studio`):** Implement full Python desktop ASCII 3D Studio sidecar & CLI (`engine/`, `kernels/`, Depth Anything V2 Small / Video Depth Anything Small, `moderngl` 3D instanced glyph renderer, FFmpeg decode/encode with NVENC/CPU, English & Arabic RTL titles, Studio UI wiring).
