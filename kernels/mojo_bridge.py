"""
Optional WSL2 Mojo status probe & kernel benchmark harness.
Modular Mojo 1.3+ has no native Windows toolchain yet, so NumPy remains the
default accelerator on Windows; Mojo inside WSL2 is only enabled if benchmarked
at least 1.5x faster end-to-end including IPC transfer overhead.
"""
from __future__ import annotations

import shutil
import subprocess
import time
import numpy as np

from kernels.numpy_kernels import select_glyphs_with_hysteresis, temporal_depth_smooth


def probe_wsl_mojo() -> dict[str, object]:
    wsl = shutil.which("wsl")
    if not wsl:
        return {"available": False, "reason": "wsl.exe missing"}
    try:
        out = subprocess.run(
            [wsl, "-l", "-q"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        distros = [line.replace("\x00", "").strip() for line in out.stdout.splitlines() if line.replace("\x00", "").strip()]
        linux_distros = [d for d in distros if "docker-desktop" not in d.lower()]
        if not linux_distros:
            return {"available": False, "reason": f"No interactive Linux WSL2 distro installed (found: {distros})"}
        chk = subprocess.run(
            [wsl, "-d", linux_distros[0], "--", "bash", "-lc", "command -v mojo"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        mojo_bin = chk.stdout.strip()
        if chk.returncode == 0 and mojo_bin:
            return {"available": True, "distro": linux_distros[0], "mojo_bin": mojo_bin}
        return {"available": False, "reason": f"mojo binary not found inside WSL2 ({linux_distros[0]})"}
    except Exception as exc:
        return {"available": False, "reason": str(exc)}


def benchmark_numpy_kernels(frames: int = 120, grid_hw: tuple[int, int] = (120, 214)) -> dict[str, float]:
    h, w = grid_hw
    rng = np.random.default_rng(42)
    lumas = rng.uniform(0.0, 1.0, size=(frames, h, w)).astype(np.float32)
    mags = rng.uniform(0.0, 0.35, size=(frames, h, w)).astype(np.float32)
    angs = rng.uniform(-np.pi, np.pi, size=(frames, h, w)).astype(np.float32)
    depths = rng.uniform(0.0, 1.0, size=(frames, h, w)).astype(np.float32)

    st = None
    d_prev = None
    l_prev = None
    t0 = time.perf_counter()
    for i in range(frames):
        d_prev = temporal_depth_smooth(depths[i], d_prev, lumas[i], l_prev)
        _, _, _, st = select_glyphs_with_hysteresis(lumas[i], mags[i], angs[i], prev_state=st)
        l_prev = lumas[i]
    dt_ms = (time.perf_counter() - t0) * 1000.0
    return {
        "frames": float(frames),
        "total_ms": round(dt_ms, 2),
        "per_frame_ms": round(dt_ms / frames, 4),
    }


if __name__ == "__main__":
    print("WSL2 Mojo status:", probe_wsl_mojo())
    print("NumPy kernel benchmark (120 frames @ 120x214):", benchmark_numpy_kernels())
