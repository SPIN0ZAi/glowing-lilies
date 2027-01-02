"""
NumPy reference kernels for Phase 2 ASCII 3D Studio.

Provides identical vectorized array contracts to the optional WSL2 Mojo kernels:
  1. `select_glyphs_with_hysteresis`: assigns quantized ASCII fill bins or Sobel
     directional outline characters (`/ \\ | - _`) with temporal hysteresis to
     eliminate frame-to-frame shimmer.
  2. `temporal_depth_smooth`: motion-aware, edge-preserving temporal depth filter.
"""
from __future__ import annotations

from dataclasses import dataclass
import numpy as np

TONE_RAMP = " .,:;~+*=#@"
# Outline glyph indices stored as negative codes -(slot + 1) or separate channel:
# slot 0='/', 1='\\', 2='|', 3='-', 4='_'
EDGE_GLYPHS = "/\\|-_"


@dataclass
class GlyphHysteresisState:
    luma_ema: np.ndarray
    tone_bin: np.ndarray
    edge_flag: np.ndarray
    edge_slot: np.ndarray


def select_glyphs_with_hysteresis(
    luma: np.ndarray,
    edge_mag: np.ndarray,
    edge_angle: np.ndarray,
    prev_state: GlyphHysteresisState | None = None,
    ramp_len: int = len(TONE_RAMP),
    hysteresis: float = 0.055,
    edge_enter: float = 0.16,
    edge_exit: float = 0.10,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, GlyphHysteresisState]:
    """
    Classify each cell into a tone glyph index (`0..ramp_len-1`) and an outline flag/slot.

    Args:
        luma: float32 (H, W) in [0, 1].
        edge_mag: float32 (H, W) normalized Sobel gradient magnitude [0, 1+].
        edge_angle: float32 (H, W) edge tangent/normal orientation in radians [-pi, pi].
        prev_state: previous frame state for temporal stability.

    Returns:
        (tone_idx [int32 HxW], is_edge [bool HxW], edge_slot [int32 HxW], next_state)
    """
    lum = np.clip(np.asarray(luma, dtype=np.float32), 0.0, 1.0)
    emag = np.asarray(edge_mag, dtype=np.float32)
    eang = np.asarray(edge_angle, dtype=np.float32)

    if prev_state is None or prev_state.luma_ema.shape != lum.shape:
        smooth_lum = lum.copy()
        tone_bin = np.clip(np.floor(smooth_lum * (ramp_len - 1e-4)), 0, ramp_len - 1).astype(np.int32)
        is_edge = emag >= edge_enter
    else:
        # Adapt faster when brightness changes abruptly (real motion), hold steady on sensor noise
        diff = np.abs(lum - prev_state.luma_ema)
        alpha = np.where(diff > 0.14, 0.82, 0.42).astype(np.float32)
        smooth_lum = prev_state.luma_ema * (1.0 - alpha) + lum * alpha

        raw_float = smooth_lum * (ramp_len - 1e-4)
        cand_bin = np.clip(np.floor(raw_float), 0, ramp_len - 1).astype(np.int32)
        prev_center = (prev_state.tone_bin.astype(np.float32) + 0.5) / ramp_len
        half_step = 0.5 / ramp_len
        keep_old = np.abs(smooth_lum - prev_center) < (half_step + hysteresis)
        tone_bin = np.where(keep_old, prev_state.tone_bin, cand_bin).astype(np.int32)

        # Dual-threshold hysteresis on outline activation
        is_edge = np.where(prev_state.edge_flag, emag >= edge_exit, emag >= edge_enter)

    # Edge contour angle is perpendicular to gradient vector; map to [0, pi)
    contour_ang = (eang + np.pi * 0.5) % np.pi
    deg = contour_ang * (180.0 / np.pi)

    # Quantize contour tangent angle into `/`, `\`, `|`, `-`, `_`
    # near 0 or 180 deg -> horizontal ('-' high luma or '_' low gradient floor)
    # ~45 deg -> '/', ~90 deg -> '|', ~135 deg -> '\'
    slot = np.full(lum.shape, 3, dtype=np.int32)  # '-'
    horiz = (deg < 22.5) | (deg >= 157.5)
    slot[horiz & (smooth_lum < 0.36)] = 4  # '_' along base/ground edges
    slot[(deg >= 22.5) & (deg < 67.5)] = 0   # '/'
    slot[(deg >= 67.5) & (deg < 112.5)] = 2  # '|'
    slot[(deg >= 112.5) & (deg < 157.5)] = 1 # '\'

    if prev_state is not None and prev_state.edge_slot.shape == slot.shape:
        # Hold previous edge glyph orientation when edge persists and orientation jitter < 14 deg
        both_edge = prev_state.edge_flag & is_edge
        same_diff = np.abs(lum - prev_state.luma_ema) < 0.08
        slot = np.where(both_edge & same_diff & (np.abs(slot - prev_state.edge_slot) <= 0), prev_state.edge_slot, slot)

    next_state = GlyphHysteresisState(
        luma_ema=smooth_lum,
        tone_bin=tone_bin,
        edge_flag=is_edge,
        edge_slot=slot,
    )
    return tone_bin, is_edge, slot, next_state


def temporal_depth_smooth(
    depth_curr: np.ndarray,
    depth_prev: np.ndarray | None,
    luma_curr: np.ndarray,
    luma_prev: np.ndarray | None,
    alpha_static: float = 0.32,
    motion_sigma: float = 0.09,
    depth_jump_sigma: float = 0.14,
) -> np.ndarray:
    """
    Motion-aware exponential depth smoother.

    Preserves crisp moving foreground subjects (e.g., walking person) by increasing
    weight on current depth where appearance or depth strongly moves, while suppressing
    flicker across static walls/ground.
    """
    curr = np.asarray(depth_curr, dtype=np.float32)
    if depth_prev is None or luma_prev is None or depth_prev.shape != curr.shape:
        return curr.copy()

    prev = np.asarray(depth_prev, dtype=np.float32)
    l_diff = np.abs(np.asarray(luma_curr, dtype=np.float32) - np.asarray(luma_prev, dtype=np.float32))
    d_diff = np.abs(curr - prev)

    motion_w = 1.0 - np.exp(-((l_diff / max(motion_sigma, 1e-4)) ** 2))
    depth_w = 1.0 - np.exp(-((d_diff / max(depth_jump_sigma, 1e-4)) ** 2))
    alpha = np.clip(alpha_static + (1.0 - alpha_static) * np.maximum(motion_w, depth_w * 0.85), alpha_static, 0.96)
    return (prev * (1.0 - alpha) + curr * alpha).astype(np.float32)
