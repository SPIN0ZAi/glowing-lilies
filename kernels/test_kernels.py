"""Parity and anti-flicker verification tests for Phase 2 NumPy kernels."""
from __future__ import annotations

import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import numpy as np
from kernels.numpy_kernels import select_glyphs_with_hysteresis, temporal_depth_smooth


def test_hysteresis_suppresses_noise_flicker() -> None:
    rng = np.random.default_rng(7)
    base_luma = np.linspace(0.05, 0.95, 64 * 64, dtype=np.float32).reshape(64, 64)
    edge_mag = np.zeros_like(base_luma)
    edge_ang = np.zeros_like(base_luma)

    idx0, is_e0, slot0, st = select_glyphs_with_hysteresis(base_luma, edge_mag, edge_ang)
    noisy = np.clip(base_luma + rng.normal(0.0, 0.015, size=base_luma.shape).astype(np.float32), 0.0, 1.0)
    idx1, is_e1, _, _ = select_glyphs_with_hysteresis(noisy, edge_mag, edge_ang, prev_state=st)

    stability = float(np.mean(idx0 == idx1))
    assert stability > 0.95, f"Expected >95% stability under 1.5% sensor noise, got {stability:.3f}"
    assert not np.any(is_e0) and not np.any(is_e1)


def test_edge_directions_map_to_all_five_slots() -> None:
    angles = np.array([
        -np.pi * 0.5,  # contour = 0 deg -> '-' (slot 3) on bright
        -np.pi * 0.25, # contour = +45 deg -> '/' (slot 0)
        0.0,           # contour = +90 deg -> '|' (slot 2)
        np.pi * 0.25,  # contour = +135 deg -> '\' (slot 1)
        -np.pi * 0.5,  # contour = 0 deg -> '_' (slot 4) on dark floor
    ], dtype=np.float32).reshape(1, 5)
    luma = np.array([[0.8, 0.8, 0.8, 0.8, 0.20]], dtype=np.float32)
    emag = np.full((1, 5), 0.5, dtype=np.float32)

    _, is_edge, slot, _ = select_glyphs_with_hysteresis(luma, emag, angles)
    assert np.all(is_edge)
    assert slot.tolist()[0] == [3, 0, 2, 1, 4], f"Unexpected slots: {slot.tolist()}"


def test_temporal_depth_preserves_moving_foreground() -> None:
    h, w = 32, 32
    d_prev = np.full((h, w), 0.2, dtype=np.float32)
    l_prev = np.full((h, w), 0.1, dtype=np.float32)
    d_curr = d_prev.copy()
    l_curr = l_prev.copy()

    # Moving bright person in center at closer depth 0.9
    d_curr[10:22, 12:20] = 0.9
    l_curr[10:22, 12:20] = 0.75
    out = temporal_depth_smooth(d_curr, d_prev, l_curr, l_prev)

    # Background stays smooth (~0.2), moving subject jumps promptly toward 0.9
    assert abs(float(out[0, 0]) - 0.2) < 1e-4
    assert float(out[16, 16]) > 0.84, f"Moving foreground lagged too much: {out[16, 16]}"


if __name__ == "__main__":
    test_hysteresis_suppresses_noise_flicker()
    test_edge_directions_map_to_all_five_slots()
    test_temporal_depth_preserves_moving_foreground()
    print("[test_kernels] ALL PASSED")
