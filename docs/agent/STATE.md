# Project State (`docs/agent/STATE.md`)

**Current Milestone:** Mission: Luminous Studio  
**Current Phase:** Phase 4 (`phase-4/windows-release-installer`) — **COMPLETE (VERIFIED LOCALLY & IN CI)**  
**Base Commit:** `ff8960d` (`main`, Phase 3 merged)

## Done (Phases 0–4)
1. **Phases 0–3 merged (`#22`–`#25`):** License ledger, Windows wallpaper shell, Python RTX 4080 ASCII 3D Studio, deterministic WebCodecs export, WebGPU Studio, and GitHub Pages showcase + `/studio/` deployment (`runs/53230131723`).
2. **Phase 4 Release Packaging & Runtime Bootstrapping (`phase-4/windows-release-installer`):**
   - Configured Tauri resource bundling (`tauri.conf.json` + `scripts/build-desktop-web.mjs` -> `apps/desktop/resources/`), enabling installed and unzipped portable releases to resolve `engine/`, `kernels/`, `python-engine/`, `LICENSE`, and `THIRD_PARTY_NOTICES.md` with no repo checkout.
   - Built `apps/desktop/src-tauri/src/runtime_setup.rs` (`reqwest` + `sha2` + `zip`, `cargo test` verified): shows sizes and verifies SHA-256 checksums before installing `uv 0.14.0` (Python 3.12 + packages), optional `LGPL-2.1` FFmpeg (never GPL) or custom `ffmpeg.exe`, and `Apache-2.0` Depth Anything Small checkpoints. Also integrated `LUMINOUS_MODELS_DIR` + SHA-256 verification directly into `engine/luminous_studio/depth_estimator.py`.
   - Added `.github/workflows/release.yml` to build Windows NSIS setup installer + standalone portable zip + `SHA256SUMS.txt` + `THIRD_PARTY_NOTICES.md` on `v*` version tags.
   - Added Windows Desktop Release download + SmartScreen notice to `README.md`.
   - Verified NSIS + portable zip build locally, `SHA256SUMS.txt`, isolated clean-`PATH` portable `--smoke-test` (exit `0`), zero PolyForm-NC/GPL leakage, and `HTTP 200` on all 4 pinned runtime/model URLs.

3. **v0.1.1 Desktop Responsiveness & Zero-CMD Hotfix (`fix/desktop-ui-freeze-no-cmd`):**
   - Added `CREATE_NO_WINDOW` (`0x0800_0000`) to all Windows subprocesses (`silent_command`) and replaced `where`/`python`/`python3` CMD invocations with pure-Rust `PATH` scanning (`WindowsApps` Store aliases excluded).
   - Cached `EnvironmentStatus` asynchronously at startup (`desktop://env-updated`), moved `apply_wallpaper` / `save_settings` / `detach_wallpaper_cmd` / `get_runtime_setup_status` off the UI thread (`spawn_blocking`), deduplicated `EVENT_OCCLUSION` & WorkerW reattach calls, and stopped `"desktop://pause-changed"` from re-probing processes.
   - Removed redundant full-viewport CSS `backdrop-filter: blur()` on `.app-shell` (OS DWM Acrylic already blurs behind it) and fixed gallery hover/click iframe churn.

## Next
1. Merge hotfix PR, tag `v0.1.1`, and verify downloaded release on clean PATH with zero CMD popups.
