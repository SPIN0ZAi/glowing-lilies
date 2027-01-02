# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 3 (`phase-3/web-webcodecs-studio`) — **IN VERIFICATION**  
**Base Commit:** `1091799` (`main`, Phase 2 merged)

## Done (Phases 0–3)
1. **Phases 0–2 merged (`#22`, `#23`, `#24`):** Clean-room MIT rewrites, Windows Tauri 2 wallpaper shell, Python RTX 4080 ASCII 3D Studio sidecar & CLI.
2. **Phase 3 Web Upgrades (`phase-3/web-webcodecs-studio`):**
   - Vendored unmodified `mediabunny@1.66.8` (`MPL-2.0`) into `vendor/mediabunny/` and replaced real-time `MediaRecorder` in `app.js` with deterministic `renderFrame(t)` WebCodecs export (`studio-export.js`, MP4/WebM zero dropped frames + `MediaRecorder` fallback).
   - Fixed `ascii-library-gl.js` monotonic seek guard (`t < lastDrawT`) so deterministic export starting at `t = 0` always renders frame 0 cleanly.
   - Added local-only Photo & WebGPU Short-Clip Video -> ASCII 3D Studio (`ascii-3d-web.js`, 4th Studio tab in `index.html`, `onnx-community/depth-anything-v2-small` Apache-2.0 + offline 2.5D fallback).
   - Preserved all existing share URLs (`?name=`, `?v=`, `?rstyle=`, `?lib=`, `?sample=`, `?pk=`, `#p=`, `api/`) while adding `?a3d=1`.
   - Configured `.github/workflows/pages.yml` and `docs/` so GitHub Pages serves both the showcase (`/`) and runnable MIT Studio (`/studio/`).

## Next
1. Verify all web renderers, legacy share links, ASCII 3D Photo/Video UI, and zero-drop deterministic WebCodecs export in headless Edge/Chrome, then open Phase 3 PR.
2. **Phase 4:** GitHub Actions Windows installer/zip release workflow with SHA-256 sums and SmartScreen documentation.
