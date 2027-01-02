"""
Dark footage enhancement (adaptive gamma + CLAHE local contrast) and
cell-resolution Sobel edge + luminance extraction.
"""
from __future__ import annotations

import cv2
import numpy as np


class AdaptivePreprocessState:
    def __init__(self) -> None:
        self.gamma_ema: float | None = None


def enhance_dark_frame(
    rgb_u8: np.ndarray,
    state: AdaptivePreprocessState | None = None,
) -> np.ndarray:
    """
    Adaptive dark-footage enhancement in CIELAB luminance space:
    boosts shadowy alley silhouettes cleanly while preserving natural skin/highlights.
    """
    lab = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)

    med_l = float(np.percentile(l_ch, 50)) / 255.0
    p15_l = float(np.percentile(l_ch, 15)) / 255.0

    # Target ~0.34 normalized midtone when scene is dark (< 0.28 median L*)
    if med_l < 0.30:
        raw_gamma = float(np.clip(0.54 + 1.55 * med_l, 0.50, 1.0))
    else:
        raw_gamma = 1.0
    if p15_l < 0.08:
        raw_gamma = min(raw_gamma, 0.68)

    if state is not None:
        if state.gamma_ema is None:
            state.gamma_ema = raw_gamma
        else:
            state.gamma_ema = 0.85 * state.gamma_ema + 0.15 * raw_gamma
        gamma = state.gamma_ema
    else:
        gamma = raw_gamma

    l_f = l_ch.astype(np.float32) / 255.0
    if gamma < 0.99:
        l_f = np.power(np.clip(l_f, 1e-5, 1.0), gamma)

    l_gamma_u8 = np.clip(l_f * 255.0, 0, 255).astype(np.uint8)
    clip_lim = 2.8 if gamma < 0.85 else 1.6
    clahe = cv2.createCLAHE(clipLimit=clip_lim, tileGridSize=(8, 8))
    l_enh = clahe.apply(l_gamma_u8)

    merged = cv2.merge([l_enh, a_ch, b_ch])
    return cv2.cvtColor(merged, cv2.COLOR_LAB2RGB)


def extract_cell_features(
    rgb_enhanced: np.ndarray,
    rgb_color_src: np.ndarray,
    grid_cols: int,
    grid_rows: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Downsample enhanced footage cleanly to ASCII cell resolution and compute:
      - `luma`: (grid_rows, grid_cols) float32 in [0, 1]
      - `edge_mag`: (grid_rows, grid_cols) float32 normalized Sobel edge strength
      - `edge_angle`: (grid_rows, grid_cols) float32 gradient angle in radians
      - `color_rgb`: (grid_rows, grid_cols, 3) float32 RGB in [0, 1]
    """
    small_enh = cv2.resize(rgb_enhanced, (grid_cols, grid_rows), interpolation=cv2.INTER_AREA)
    small_col = cv2.resize(rgb_color_src, (grid_cols, grid_rows), interpolation=cv2.INTER_AREA)

    color_f = small_col.astype(np.float32) / 255.0
    enh_f = small_enh.astype(np.float32) / 255.0
    raw_luma = (0.299 * enh_f[..., 0] + 0.587 * enh_f[..., 1] + 0.114 * enh_f[..., 2]).astype(np.float32)
    # Mild perceptual lift makes midtone ASCII fill ramps read richly in dark footage
    luma = np.power(np.clip(raw_luma, 0.0, 1.0), 0.78).astype(np.float32)

    smooth_luma = cv2.GaussianBlur(raw_luma, (3, 3), 0.65)
    gx = cv2.Sobel(smooth_luma, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(smooth_luma, cv2.CV_32F, 0, 1, ksize=3)
    edge_mag = np.hypot(gx, gy) * 0.44
    edge_angle = np.arctan2(gy, gx)
    return luma, edge_mag, edge_angle, color_f
