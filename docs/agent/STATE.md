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

## Next
1. Merge Phase 4 PR, tag `v0.1.0` on `main`, and verify the published GitHub Release download end-to-end.
