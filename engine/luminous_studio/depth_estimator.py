"""
Hardware-aware Depth Anything Small estimator (Apache-2.0 ONLY):
  - Video: DepthAnything/Video-Depth-Anything-Small (PyTorch CUDA/CPU via vendored Apache-2.0 VDA)
  - Image / Fallback: DepthAnything/Depth-Anything-V2-Small-hf or onnx-community/depth-anything-v2-small
NEVER loads Base, Large, or Giant models (which carry CC-BY-NC-4.0).
"""
from __future__ import annotations

from dataclasses import dataclass
import hashlib
import os
import sys
import numpy as np

from kernels.numpy_kernels import temporal_depth_smooth


VDA_REPO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "third_party", "vda"))
VDA_SMALL_HF_ID = "depth-anything/Video-Depth-Anything-Small"
VDA_SMALL_FILENAME = "video_depth_anything_vits.pth"
VDA_SMALL_SHA256 = "13379300b739e659f076a59d52e9801bd8d38c541a7e71f73bbca4dcfb013609"
DAV2_ONNX_HF_ID = "onnx-community/depth-anything-v2-small"
DAV2_ONNX_FILENAME = "onnx/model.onnx"
DAV2_ONNX_SHA256 = "afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c"


def _verify_sha256_file(path: str, expected_hex: str) -> None:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(65536)
            if not chunk:
                break
            h.update(chunk)
    digest = h.hexdigest().lower()
    if digest != expected_hex.lower():
        raise RuntimeError(f"Checksum mismatch for {os.path.basename(path)}: expected {expected_hex}, got {digest}")


@dataclass
class ComputeBackend:
    device: str          # "cuda" | "dml" | "cpu"
    torch_device: str
    ort_providers: list[str]
    gpu_name: str | None


def detect_compute_backend(requested: str = "auto") -> ComputeBackend:
    req = requested.lower().strip()
    torch_avail = False
    cuda_ok = False
    gpu_name = None
    try:
        import torch
        torch_avail = True
        cuda_ok = torch.cuda.is_available()
        if cuda_ok:
            gpu_name = torch.cuda.get_device_name(0)
    except Exception:
        pass

    ort_providers: list[str] = ["CPUExecutionProvider"]
    try:
        import onnxruntime as ort
        ort_providers = ort.get_available_providers()
    except Exception:
        pass

    if req == "cuda" or (req == "auto" and cuda_ok):
        if cuda_ok:
            return ComputeBackend("cuda", "cuda", ort_providers, gpu_name)
    if req == "dml" or (req == "auto" and "DmlExecutionProvider" in ort_providers):
        if "DmlExecutionProvider" in ort_providers:
            return ComputeBackend("dml", "cpu", ort_providers, "DirectML GPU")

    return ComputeBackend("cpu", "cpu", ort_providers, gpu_name)


class StudioDepthEstimator:
    """Downloads, caches, and runs Apache-2.0 Depth Anything V2 Small / Video Depth Anything Small."""

    def __init__(self, backend: ComputeBackend, is_image: bool, verbose: bool = True) -> None:
        self.backend = backend
        self.is_image = is_image
        self.verbose = verbose
        self._vda_model = None
        self._dav2_pipe = None
        self._prev_depth: np.ndarray | None = None
        self._prev_luma: np.ndarray | None = None
        self._ema_lo: float | None = None
        self._ema_hi: float | None = None

    def _ensure_vda_small(self) -> None:
        if self._vda_model is not None:
            return
        import torch
        from huggingface_hub import hf_hub_download

        if VDA_REPO_DIR not in sys.path:
            sys.path.insert(0, VDA_REPO_DIR)
        from video_depth_anything.video_depth import VideoDepthAnything  # type: ignore

        models_dir = os.environ.get("LUMINOUS_MODELS_DIR", "")
        local_ckpt = os.path.join(models_dir, "video_depth_anything_vits.pth") if models_dir else ""
        if local_ckpt and os.path.isfile(local_ckpt):
            ckpt_path = local_ckpt
        else:
            if self.verbose:
                print(f"[depth] Fetching {VDA_SMALL_HF_ID}/{VDA_SMALL_FILENAME} (111.0 MB, Apache-2.0)...", flush=True)
            ckpt_path = hf_hub_download(repo_id=VDA_SMALL_HF_ID, filename=VDA_SMALL_FILENAME)
        _verify_sha256_file(ckpt_path, VDA_SMALL_SHA256)
        model = VideoDepthAnything(encoder="vits", features=64, out_channels=[48, 96, 192, 384], metric=False)
        state = torch.load(ckpt_path, map_location="cpu")
        model.load_state_dict(state, strict=True)
        self._vda_model = model.to(self.backend.torch_device).eval()

    def _ensure_dav2_small(self) -> None:
        if self._dav2_pipe is not None:
            return
        from huggingface_hub import hf_hub_download
        import onnxruntime as ort

        models_dir = os.environ.get("LUMINOUS_MODELS_DIR", "")
        local_onnx = os.path.join(models_dir, "depth_anything_v2_vits.onnx") if models_dir else ""
        if local_onnx and os.path.isfile(local_onnx):
            onnx_path = local_onnx
        else:
            if self.verbose:
                print(f"[depth] Fetching {DAV2_ONNX_HF_ID}/{DAV2_ONNX_FILENAME} (94.5 MB, Apache-2.0)...", flush=True)
            onnx_path = hf_hub_download(repo_id=DAV2_ONNX_HF_ID, filename=DAV2_ONNX_FILENAME)
        _verify_sha256_file(onnx_path, DAV2_ONNX_SHA256)

        avail = ort.get_available_providers()
        providers: list[str] = []
        if self.backend.device == "dml" and "DmlExecutionProvider" in avail:
            providers.append("DmlExecutionProvider")
        elif self.backend.device == "cuda" and "CUDAExecutionProvider" in avail:
            providers.append("CUDAExecutionProvider")
        providers.append("CPUExecutionProvider")

        sess = ort.InferenceSession(onnx_path, providers=providers)
        input_name = sess.get_inputs()[0].name
        self._dav2_pipe = (sess, input_name)

    def _run_dav2_onnx_batch(self, rgb_list: list[np.ndarray], input_size: int = 392) -> np.ndarray:
        """Preprocess RGB uint8 frames and evaluate Apache-2.0 Depth Anything V2 Small ONNX."""
        import cv2

        sess, input_name = self._dav2_pipe
        h0, w0 = rgb_list[0].shape[:2]
        # Snap target size cleanly to multiple of 14 while keeping aspect ratio
        if w0 >= h0:
            tw = max(140, (input_size // 14) * 14)
            th = max(140, (int(round(tw * h0 / w0)) // 14) * 14)
        else:
            th = max(140, (input_size // 14) * 14)
            tw = max(140, (int(round(th * w0 / h0)) // 14) * 14)

        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(1, 3, 1, 1)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(1, 3, 1, 1)
        tensors = []
        for rgb in rgb_list:
            rs = cv2.resize(rgb, (tw, th), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
            chw = np.transpose(rs, (2, 0, 1))[None, ...]
            tensors.append((chw - mean) / std)
        batch = np.concatenate(tensors, axis=0).astype(np.float32)
        pred = sess.run(None, {input_name: batch})[0]
        return np.asarray(pred, dtype=np.float32)

    def _normalize_temporal(self, raw_depths: np.ndarray, lumas: np.ndarray) -> np.ndarray:
        """
        Normalize raw disparity `[N, H, W]` cleanly into `[0, 1]` (`1.0` = near, `0.0` = far),
        applying temporal percentile EMA and motion-aware smoothing.
        """
        out = np.empty_like(raw_depths, dtype=np.float32)
        for i in range(raw_depths.shape[0]):
            d = raw_depths[i].astype(np.float32)
            lo = float(np.percentile(d, 2.0))
            hi = float(np.percentile(d, 98.5))
            if hi - lo < 1e-4:
                hi = lo + 1.0
            if self._ema_lo is None:
                self._ema_lo, self._ema_hi = lo, hi
            else:
                self._ema_lo = 0.85 * self._ema_lo + 0.15 * lo
                self._ema_hi = 0.85 * self._ema_hi + 0.15 * hi

            norm = np.clip((d - self._ema_lo) / max(self._ema_hi - self._ema_lo, 1e-4), 0.0, 1.0)
            sm = temporal_depth_smooth(norm, self._prev_depth, lumas[i], self._prev_luma)
            self._prev_depth = sm
            self._prev_luma = lumas[i]
            out[i] = sm
        return out

    def estimate_chunk(
        self,
        rgb_enhanced_chunk: np.ndarray,
        grid_lumas: np.ndarray,
        fps: float,
        input_size: int = 392,
    ) -> np.ndarray:
        """
        Estimate `(N, grid_h, grid_w)` normalized depth `[0, 1]` (`1` = close foreground).
        Uses Video-Depth-Anything-Small for multi-frame video chunks when CUDA/PyTorch is available,
        and Depth-Anything-V2-Small otherwise.
        """
        import cv2
        import torch

        n, gh, gw = grid_lumas.shape
        if not self.is_image and n >= 8:
            try:
                self._ensure_vda_small()
                with torch.no_grad():
                    depths, _ = self._vda_model.infer_video_depth(
                        rgb_enhanced_chunk,
                        fps,
                        input_size=input_size,
                        device=self.backend.torch_device,
                        fp32=(self.backend.torch_device == "cpu"),
                    )
                resized = np.stack(
                    [cv2.resize(depths[i].astype(np.float32), (gw, gh), interpolation=cv2.INTER_AREA) for i in range(n)],
                    axis=0,
                )
                return self._normalize_temporal(resized, grid_lumas)
            except Exception as exc:
                if self.verbose:
                    print(f"[depth] Video-Depth-Anything-Small fallback to DAV2-Small: {exc}", flush=True)

        # Single-image, DirectML, or CPU fallback: Depth Anything V2 Small ONNX (Apache-2.0)
        self._ensure_dav2_small()

        if self.is_image and n > 1:
            # Static image: run depth inference ONCE, then reuse across camera trajectory
            pred = self._run_dav2_onnx_batch([rgb_enhanced_chunk[0]], input_size=input_size)[0]
            d_small = cv2.resize(pred, (gw, gh), interpolation=cv2.INTER_AREA)
            raw_depths = np.broadcast_to(d_small[None, ...], (n, gh, gw)).copy()
            return self._normalize_temporal(raw_depths, grid_lumas)

        preds = []
        batch_sz = 8
        for start in range(0, n, batch_sz):
            sub = [rgb_enhanced_chunk[k] for k in range(start, min(n, start + batch_sz))]
            out_d = self._run_dav2_onnx_batch(sub, input_size=input_size)
            for k in range(out_d.shape[0]):
                preds.append(cv2.resize(out_d[k], (gw, gh), interpolation=cv2.INTER_AREA))
        raw_depths = np.stack(preds, axis=0)
        return self._normalize_temporal(raw_depths, grid_lumas)
