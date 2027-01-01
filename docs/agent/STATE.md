# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 1 (Desktop Wallpaper Shell & Offline Asset Vendoring) — **IN VERIFICATION / PR**  
**Base Commit:** `9530668` (`main`, Phase 0 merged)

## Done (Phase 0 + Phase 1)
1. **Phase 0 merged (`#22`):** Clean-room MIT geometry rewrites, zero pending blockers, PolyForm-NC & Unsplash exclusions verified (`--strict-release` exit `0`).
2. **Offline Vendoring:** Vendored MIT `ascii-magic-art@1.1.0` (`732` pieces + runtime, omitting Unsplash `ocean-sunset.js` & `starry-ridge.js`) into `vendor/ascii-magic-art/` and updated `ascii-library-gl.js` to load locally first.
3. **Desktop Hooks (`app.js`, `style.css`):** Added `?wallpaper=1`, `?preview=1`, `?fps=30|60|0`, `?q=`, chromeless overlay hiding, and `window.__LUMINOUS_WALLPAPER__` pause/resume API.
4. **Tauri 2 Desktop App (`apps/desktop/`):**
   - `tauri-plugin-wallpaper` behind-icons attachment (per-monitor / span), occlusion monitor, Explorer `shell-restarted` & `lost` recovery, clean detach+reset on exit.
   - Glass UI reusing `SPIN0ZAi/nup-extractor` design tokens + Win11 Acrylic / Win10 WCA fallback + reduced-motion/high-contrast awareness (`backdrop.rs`).
   - Tray (`Pause/Resume`, `Next Scene`, `Open Gallery`, `Quit`), HKCU autostart toggle (OFF by default), Battery Saver / Fullscreen / Lock pause (`power_monitor.rs`), Range HTTP video loop server (`media_server.rs`), Python `.py --video` loop runner (`python_runner.rs` with code-execution warning), and Studio host view ready for Phase 2 CLI.
5. **Mojo Changelog Check (2 Jan 2027):** Verified Modular Mojo (1.3+) still has no native Windows toolchain (Linux/WSL2 Ubuntu + macOS only); desktop app runs 100% natively on plain Windows without WSL/Mojo.

## Next
1. Open & verify Phase 1 PR (`phase-1/desktop-wallpaper-app`), then merge once green.
2. **Phase 2 (`phase-2/python-ascii-3d-studio`):** Build Python ASCII 3D Studio sidecar & CLI (`engine/`, `kernels/`, Depth Anything V2 Small / Video Depth Anything Small, `moderngl` 3D instanced glyph renderer, NVENC/CPU FFmpeg pipeline, English & Arabic RTL titles, Studio UI wiring) + verify RTX 4080 renders.
