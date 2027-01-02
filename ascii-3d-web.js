/*
 * Luminous ASCII 3D Studio (WebGL2 + Client-Side WebGPU Depth Anything V2 Small)
 * Copyright (c) 2026-2027 Soulaimane Ben Louaret — MIT License
 *
 * Reuses glyph-atlas / bloom-pyramid design from photo-engine-gl.js and the
 * client-side @huggingface/transformers Depth Anything V2 Small pattern
 * (Apache-2.0, BeatAPI/depth-video-studio MIT reference). Everything runs
 * locally in the browser; nothing is ever uploaded.
 */
(() => {
  "use strict";

  const TONE_RAMP = " .,:;~+*=#@";
  const EDGE_GLYPHS = "/\\|-_";
  const ALL_GLYPHS = TONE_RAMP + EDGE_GLYPHS;
  const DEPTH_MODEL_ID = "onnx-community/depth-anything-v2-small";
  const TRANSFORMERS_CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

  const STYLE_LIST = ["alley", "velvet", "stardust", "neon-silk", "matrix", "mono"];
  const CAMERA_LIST = ["orbit", "dolly", "parallax", "fly-in"];

  const STYLES = {
    alley: {
      bg: [0.012, 0.018, 0.036],
      fog: [0.024, 0.052, 0.105],
      shadow: [0.28, 0.56, 0.92],
      rim: [0.38, 0.94, 1.0],
      tint: 0.44,
      bloom: 0.72,
      edgeBoost: 1.42,
      fogDensity: 0.58,
    },
    velvet: {
      bg: [0.022, 0.008, 0.016],
      fog: [0.085, 0.022, 0.052],
      shadow: [0.94, 0.34, 0.62],
      rim: [1.0, 0.72, 0.86],
      tint: 0.52,
      bloom: 0.8,
      edgeBoost: 1.28,
      fogDensity: 0.52,
    },
    stardust: {
      bg: [0.016, 0.008, 0.024],
      fog: [0.065, 0.025, 0.095],
      shadow: [0.96, 0.44, 0.76],
      rim: [1.0, 0.92, 0.98],
      tint: 0.42,
      bloom: 0.88,
      edgeBoost: 1.35,
      fogDensity: 0.48,
    },
    "neon-silk": {
      bg: [0.01, 0.01, 0.024],
      fog: [0.03, 0.045, 0.11],
      shadow: [0.86, 0.38, 0.98],
      rim: [0.34, 0.98, 0.96],
      tint: 0.56,
      bloom: 0.92,
      edgeBoost: 1.65,
      fogDensity: 0.5,
    },
    matrix: {
      bg: [0.006, 0.016, 0.008],
      fog: [0.012, 0.055, 0.022],
      shadow: [0.24, 0.95, 0.46],
      rim: [0.68, 1.0, 0.76],
      tint: 0.88,
      bloom: 0.78,
      edgeBoost: 1.36,
      fogDensity: 0.55,
    },
    mono: {
      bg: [0.012, 0.012, 0.014],
      fog: [0.036, 0.038, 0.044],
      shadow: [0.86, 0.89, 0.94],
      rim: [1.0, 1.0, 1.0],
      tint: 0.94,
      bloom: 0.52,
      edgeBoost: 1.22,
      fogDensity: 0.45,
    },
  };

  let cachedGpuProbe = null;
  let cachedDepthPipe = null;
  let cachedDepthDevice = "local";

  async function checkWebGPU() {
    if (cachedGpuProbe) return cachedGpuProbe;
    if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== "function") {
      cachedGpuProbe = { available: false, name: "WebGPU unavailable" };
      return cachedGpuProbe;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        cachedGpuProbe = { available: false, name: "No WebGPU adapter" };
      } else {
        const info = adapter.info || {};
        const name = info.description || info.architecture || "WebGPU Adapter";
        cachedGpuProbe = { available: true, name };
      }
    } catch (_) {
      cachedGpuProbe = { available: false, name: "WebGPU blocked" };
    }
    return cachedGpuProbe;
  }

  async function loadDepthPipeline(preferWebGPU = true) {
    if (cachedDepthPipe) return { pipe: cachedDepthPipe, device: cachedDepthDevice };
    const gpu = await checkWebGPU();
    const tf = await import(TRANSFORMERS_CDN);
    if (tf.env && tf.env.backends && tf.env.backends.onnx) {
      tf.env.backends.onnx.logLevel = "error";
    }
    const dev = preferWebGPU && gpu.available ? "webgpu" : "wasm";
    const pipe = await tf.pipeline("depth-estimation", DEPTH_MODEL_ID, {
      device: dev,
      dtype: dev === "webgpu" ? "fp16" : "q8",
    });
    cachedDepthPipe = pipe;
    cachedDepthDevice = dev;
    return { pipe, device: dev, tf };
  }

  /**
   * Generate built-in sample alley scene so 1-click preview shows rich 2.5D perspective & figure edges.
   */
  function generateAlleySampleCanvas() {
    const w = 640;
    const h = 360;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#050a18");
    bg.addColorStop(0.55, "#0d1a33");
    bg.addColorStop(1, "#070c17");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Receding alley corridor perspective walls
    ctx.strokeStyle = "rgba(85, 165, 235, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.44, h * 0.36);
    ctx.lineTo(w * 0.56, h * 0.36);
    ctx.lineTo(w, 0);
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.44, h * 0.54);
    ctx.lineTo(w * 0.56, h * 0.54);
    ctx.lineTo(w, h);
    ctx.stroke();

    // Wet neon puddle highlights
    const glow = ctx.createRadialGradient(w * 0.48, h * 0.28, 4, w * 0.48, h * 0.28, 86);
    glow.addColorStop(0, "rgba(180, 245, 255, 0.95)");
    glow.addColorStop(0.45, "rgba(65, 180, 255, 0.42)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const puddle = ctx.createLinearGradient(0, h * 0.58, 0, h);
    puddle.addColorStop(0, "rgba(40, 120, 185, 0.05)");
    puddle.addColorStop(0.55, "rgba(75, 210, 245, 0.28)");
    puddle.addColorStop(1, "rgba(35, 95, 155, 0.14)");
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.58);
    ctx.lineTo(w * 0.62, h * 0.58);
    ctx.lineTo(w * 0.85, h);
    ctx.lineTo(w * 0.15, h);
    ctx.closePath();
    ctx.fill();

    // Foreground dark silhouette figure with rim highlight
    ctx.fillStyle = "#182436";
    ctx.strokeStyle = "#8fe8ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.49, h * 0.46, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(w * 0.49, h * 0.64, 30, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.45, h * 0.72);
    ctx.lineTo(w * 0.42, h * 0.92);
    ctx.moveTo(w * 0.53, h * 0.72);
    ctx.lineTo(w * 0.57, h * 0.92);
    ctx.stroke();

    return cv;
  }

  /**
   * Zero-network deterministic 2.5D depth approximation (radial subject pop + vertical perspective).
   */
  function computeLocal25DDepth(rgba, w, h) {
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const ny = y / Math.max(1, h - 1);
      const bottomBias = Math.pow(ny, 1.35) * 0.48;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = rgba[i] / 255;
        const g = rgba[i + 1] / 255;
        const b = rgba[i + 2] / 255;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const gx = x + 1 < w ? Math.abs(rgba[i + 4] - rgba[i]) / 255 : 0;
        const gy = y + 1 < h ? Math.abs(rgba[i + w * 4] - rgba[i]) / 255 : 0;
        const edge = Math.min(1, Math.hypot(gx, gy) * 1.8);
        const cx = (x / Math.max(1, w - 1)) - 0.5;
        const cy = ny - 0.52;
        const centerPop = Math.max(0, 1 - Math.hypot(cx * 1.3, cy * 1.15)) * 0.42;
        const d = Math.min(1, Math.max(0.05, bottomBias + centerPop * 0.7 + luma * 0.26 + edge * 0.24));
        out[y * w + x] = Math.round(d * 255);
      }
    }
    return out;
  }

  function extractResizedImageData(sourceEl, targetW, targetH) {
    const cv = document.createElement("canvas");
    cv.width = targetW;
    cv.height = targetH;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(sourceEl, 0, 0, targetW, targetH);
    return {
      canvas: cv,
      rgba: new Uint8Array(ctx.getImageData(0, 0, targetW, targetH).data),
    };
  }

  function normalizeDepthPrediction(predTensor, dstW, dstH) {
    // transformers.js returns RawImage `predicted_depth` or { depth, predicted_depth }
    const tensor = predTensor.predicted_depth || predTensor.depth || predTensor;
    const data = tensor.data || tensor;
    const sw = tensor.width || (tensor.dims && tensor.dims[tensor.dims.length - 1]) || dstW;
    const sh = tensor.height || (tensor.dims && tensor.dims[tensor.dims.length - 2]) || dstH;

    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const span = Math.max(1e-4, maxV - minV);
    const out = new Uint8Array(dstW * dstH);
    for (let y = 0; y < dstH; y++) {
      const sy = Math.min(sh - 1, Math.floor((y / dstH) * sh));
      for (let x = 0; x < dstW; x++) {
        const sx = Math.min(sw - 1, Math.floor((x / dstW) * sw));
        const val = data[sy * sw + sx];
        out[y * dstW + x] = Math.round(((val - minV) / span) * 255);
      }
    }
    return out;
  }

  async function analyzePhotoToAscii3D(sourceEl, options = {}) {
    const sw = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width || 640;
    const sh = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height || 360;
    const scale = Math.min(1, 512 / Math.max(sw, sh));
    const w = Math.max(96, Math.round((sw * scale) / 2) * 2);
    const h = Math.max(96, Math.round((sh * scale) / 2) * 2);

    const { canvas: workCv, rgba } = extractResizedImageData(sourceEl, w, h);
    let depthData = null;
    let depthSource = "local-2.5d";

    if (options.useAiDepth !== false) {
      try {
        if (options.onProgress) options.onProgress("Loading Depth Anything V2 Small (Apache-2.0)...");
        const { pipe, device } = await loadDepthPipeline(true);
        const result = await pipe(workCv);
        depthData = normalizeDepthPrediction(result, w, h);
        depthSource = `dav2-small-${device}`;
      } catch (_) {
        depthData = computeLocal25DDepth(rgba, w, h);
        depthSource = "local-2.5d-fallback";
      }
    } else {
      depthData = computeLocal25DDepth(rgba, w, h);
    }

    return {
      isVideo: false,
      width: w,
      height: h,
      fps: 30,
      duration: 6,
      depthSource,
      frames: [{ colorData: rgba, depthData }],
    };
  }

  /**
   * Local WebGPU short-clip Video -> ASCII 3D depth analyzer.
   * Requires WebGPU per specification; nothing leaves the browser.
   */
  async function analyzeVideoToAscii3D(videoFile, options = {}) {
    const gpu = await checkWebGPU();
    if (!gpu.available) {
      throw new Error("Short-clip video to ASCII 3D requires a WebGPU-enabled browser. Photo mode works without WebGPU.");
    }

    const maxDuration = options.maxDurationSec || 10;
    const sampleFps = options.sampleFps || 12;
    const url = URL.createObjectURL(videoFile);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;

    try {
      await new Promise((resolve, reject) => {
        video.onloadeddata = resolve;
        video.onerror = () => reject(new Error("Could not decode the selected local video file."));
      });

      const dur = Math.min(maxDuration, Math.max(0.5, video.duration || 4));
      const total = Math.max(2, Math.round(dur * sampleFps));
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 360;
      const scale = Math.min(1, 384 / Math.max(vw, vh));
      const w = Math.max(96, Math.round((vw * scale) / 2) * 2);
      const h = Math.max(96, Math.round((vh * scale) / 2) * 2);

      const { pipe, device } = await loadDepthPipeline(true);
      const workCv = document.createElement("canvas");
      workCv.width = w;
      workCv.height = h;
      const wCtx = workCv.getContext("2d", { willReadFrequently: true });

      const frames = [];
      let prevDepth = null;

      for (let i = 0; i < total; i++) {
        if (options.isCancelled && options.isCancelled()) {
          throw new Error("Video analysis cancelled.");
        }
        const tTarget = (i / sampleFps);
        await new Promise((resolve) => {
          const onSeeked = () => {
            video.removeEventListener("seeked", onSeeked);
            resolve();
          };
          video.addEventListener("seeked", onSeeked);
          video.currentTime = Math.min(dur - 0.01, tTarget);
        });

        wCtx.drawImage(video, 0, 0, w, h);
        const rgba = new Uint8Array(wCtx.getImageData(0, 0, w, h).data);
        let rawDepth;
        try {
          const res = await pipe(workCv);
          rawDepth = normalizeDepthPrediction(res, w, h);
        } catch (_) {
          rawDepth = computeLocal25DDepth(rgba, w, h);
        }

        // Temporal EMA depth stabilization eliminates frame-to-frame depth noise
        const smoothDepth = new Uint8Array(rawDepth.length);
        if (!prevDepth) {
          smoothDepth.set(rawDepth);
        } else {
          for (let k = 0; k < rawDepth.length; k++) {
            smoothDepth[k] = Math.round(0.72 * prevDepth[k] + 0.28 * rawDepth[k]);
          }
        }
        prevDepth = smoothDepth;
        frames.push({ colorData: rgba, depthData: smoothDepth });

        if (options.onProgress) {
          options.onProgress(`Analyzing video frame ${i + 1}/${total} (WebGPU)...`, (i + 1) / total);
        }
      }

      return {
        isVideo: true,
        width: w,
        height: h,
        fps: sampleFps,
        duration: dur,
        depthSource: `dav2-small-${device}-video`,
        frames,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || "Shader compile failed");
      }
      return sh;
    };
    const p = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || "Program link failed");
    }
    return p;
  }

  function createFbo(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  function mulMat4(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad * 0.5);
    const nf = 1 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function mat4LookAt(eye, target, up) {
    let fx = target[0] - eye[0];
    let fy = target[1] - eye[1];
    let fz = target[2] - eye[2];
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen; fy /= fLen; fz /= fLen;

    let sx = fy * up[2] - fz * up[1];
    let sy = fz * up[0] - fx * up[2];
    let sz = fx * up[1] - fy * up[0];
    const sLen = Math.hypot(sx, sy, sz) || 1;
    sx /= sLen; sy /= sLen; sz /= sLen;

    const ux = sy * fz - sz * fy;
    const uy = sz * fx - sx * fz;
    const uz = sx * fy - sy * fx;

    const m = new Float32Array(16);
    m[0] = sx; m[4] = sy; m[8] = sz; m[12] = -(sx * eye[0] + sy * eye[1] + sz * eye[2]);
    m[1] = ux; m[5] = uy; m[9] = uz; m[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]);
    m[2] = -fx; m[6] = -fy; m[10] = -fz; m[14] = fx * eye[0] + fy * eye[1] + fz * eye[2];
    m[15] = 1;
    return m;
  }

  function computeCameraMvp(preset, tau, aspect, mScale) {
    const fov = (46 * Math.PI) / 180;
    const target = [0, 0, -1.62];
    const phase = tau * Math.PI * 2;
    let eye = [0, 0, 0];

    if (preset === "dolly") {
      const zShift = 0.22 - 0.42 * (0.5 - 0.5 * Math.cos(phase));
      eye = [0.03 * mScale * Math.sin(phase), 0.014 * mScale * Math.sin(phase), zShift * mScale];
    } else if (preset === "orbit") {
      const theta = ((4.6 * Math.PI) / 180) * mScale * Math.sin(phase);
      const phi = ((1.5 * Math.PI) / 180) * mScale * Math.sin(phase * 2);
      const r = 1.62;
      eye = [
        target[0] + r * Math.sin(theta),
        target[1] + r * Math.sin(phi),
        target[2] + r * Math.cos(theta) * Math.cos(phi),
      ];
    } else if (preset === "parallax") {
      eye = [0.11 * mScale * Math.sin(phase), 0.045 * mScale * Math.cos(phase), 0.02 * Math.sin(phase)];
    } else if (preset === "fly-in") {
      const s = 0.5 - 0.5 * Math.cos(phase);
      eye = [
        (-0.15 * (1 - s) + 0.02 * s) * mScale,
        (0.09 * (1 - s) - 0.01 * s) * mScale,
        (0.42 * (1 - s) - 0.14 * s) * mScale,
      ];
    }

    return mulMat4(mat4Perspective(fov, aspect, 0.1, 20), mat4LookAt(eye, target, [0, 1, 0]));
  }

  function buildGlyphAtlasCanvas() {
    const cell = 64;
    const cols = 8;
    const rows = 4;
    const cv = document.createElement("canvas");
    cv.width = cols * cell;
    cv.height = rows * cell;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = 'bold 46px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < ALL_GLYPHS.length; i++) {
      const ch = ALL_GLYPHS[i];
      if (ch === " ") continue;
      const gx = (i % cols) * cell + cell * 0.5;
      const gy = Math.floor(i / cols) * cell + cell * 0.54;
      // Soft ambient halo baked cleanly into blue/green via layered glow shadow
      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.fillText(ch, gx, gy);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(ch, gx, gy);
      ctx.restore();
    }
    return cv;
  }

  /**
   * Build back-to-front O(N) counting-sorted cell coordinates `(col, row)` so near
   * glyphs paint cleanly over distant DoF glyphs with zero CPU sort spikes.
   */
  function sortCellsByDepth(depthData, srcW, srcH, gridCols, gridRows) {
    const n = gridCols * gridRows;
    const cellDepth = new Uint8Array(n);
    const counts = new Int32Array(256);

    for (let r = 0; r < gridRows; r++) {
      const sy = Math.min(srcH - 1, Math.floor(((r + 0.5) / gridRows) * srcH));
      for (let c = 0; c < gridCols; c++) {
        const sx = Math.min(srcW - 1, Math.floor(((c + 0.5) / gridCols) * srcW));
        const d = depthData[sy * srcW + sx];
        cellDepth[r * gridCols + c] = d;
        counts[d]++;
      }
    }

    const offsets = new Int32Array(256);
    let acc = 0;
    for (let i = 0; i < 256; i++) {
      offsets[i] = acc;
      acc += counts[i];
    }

    const packed = new Float32Array(n * 2);
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const idx = r * gridCols + c;
        const pos = offsets[cellDepth[idx]]++;
        packed[pos * 2] = c;
        packed[pos * 2 + 1] = r;
      }
    }
    return packed;
  }

  function createAscii3DSimulation(canvas, viewportW, viewportH, nameCanvas, seqData, options = {}) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");

    const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const motionScale = () => (reduceQuery && reduceQuery.matches ? 0.15 : 1.0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(240, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    const aspect = outW / outH;
    const gridCols = aspect < 1 ? 86 : 148;
    const gridRows = Math.max(24, Math.round((gridCols * outH) / (outW * 1.65)));
    const totalCells = gridCols * gridRows;

    let styleKey = STYLES[options.style] ? options.style : "alley";
    let cameraPreset = CAMERA_LIST.includes(options.camera) ? options.camera : "orbit";
    const hueShift = options.hueShift || 0;

    const sceneFbo = createFbo(gl, outW, outH);
    const bw = Math.max(128, outW >> 1);
    const bh = Math.max(72, outH >> 1);
    const bloomA = createFbo(gl, bw, bh);
    const bloomB = createFbo(gl, bw, bh);

    const FS_VS = `#version 300 es
      const vec2 P[4] = vec2[](vec2(-1.0,-1.0), vec2(1.0,-1.0), vec2(-1.0,1.0), vec2(1.0,1.0));
      out vec2 vUv;
      void main() {
        vUv = P[gl_VertexID] * 0.5 + 0.5;
        gl_Position = vec4(P[gl_VertexID], 0.0, 1.0);
      }`;

    const BG_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      uniform vec3 uBg;
      uniform vec3 uFog;
      void main() {
        float rad = length((vUv - vec2(0.5, 0.45)) * vec2(1.25, 1.0));
        vec3 col = mix(uFog * 0.65, uBg, clamp(rad * 1.15, 0.0, 1.0));
        fragColor = vec4(col, 1.0);
      }`;

    const GLYPH_VS = `#version 300 es
      in vec2 aCellCoord;
      uniform vec2 uGrid;
      uniform vec2 uSrcTexel;
      uniform sampler2D uColorTex;
      uniform sampler2D uDepthTex;
      uniform mat4 uMvp;
      uniform float uAspect;
      uniform float uTanHalfFov;

      out vec2 vAtlasUv;
      out vec3 vColor;
      out float vAlpha;
      out float vCoc;
      out float vGlow;
      out float vDepth;

      const vec2 CORNERS[4] = vec2[](vec2(-0.5,-0.5), vec2(0.5,-0.5), vec2(-0.5,0.5), vec2(0.5,0.5));

      float lumaAt(vec2 uv) {
        vec3 c = texture(uColorTex, uv).rgb;
        float y = dot(c, vec3(0.299, 0.587, 0.114));
        return pow(clamp(y * 1.18 + 0.04, 0.0, 1.0), 0.78);
      }

      void main() {
        vec2 corner = CORNERS[gl_VertexID];
        vec2 uv = (aCellCoord + 0.5) / uGrid;
        vec2 uvTex = vec2(uv.x, 1.0 - uv.y);

        vec3 rgb = texture(uColorTex, uvTex).rgb;
        float d = texture(uDepthTex, uvTex).r;
        float lum = lumaAt(uvTex);

        // GPU 3x3 Sobel directional gradient for / \\ | - _ outline glyphs
        vec2 dx = vec2(uSrcTexel.x, 0.0);
        vec2 dy = vec2(0.0, uSrcTexel.y);
        float gx = lumaAt(uvTex + dx) - lumaAt(uvTex - dx);
        float gy = lumaAt(uvTex - dy) - lumaAt(uvTex + dy);
        float emag = length(vec2(gx, gy)) * 1.45;
        float isEdge = step(0.19, emag);

        float gid = floor(clamp(lum * 11.99, 0.0, 11.0));
        if (isEdge > 0.5) {
          float ang = mod(atan(gy, gx) + 1.5707963, 3.14159265) * 57.29578;
          if (ang < 22.5 || ang >= 157.5) gid = lum < 0.34 ? 16.0 : 15.0; // '_' or '-'
          else if (ang < 67.5) gid = 12.0;  // '/'
          else if (ang < 112.5) gid = 14.0; // '|'
          else gid = 13.0;                  // '\\'
        }

        float zWorld = -mix(2.45, 1.25, d);
        float halfH = abs(zWorld) * uTanHalfFov;
        float halfW = halfH * uAspect;
        float cover = 1.15;

        vec2 ndc = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
        vec3 center = vec3(ndc.x * halfW * cover, ndc.y * halfH * cover, zWorld);

        float coc = clamp((abs(d - 0.68) - 0.14) * 1.55, 0.0, 1.0);
        float dofScale = 1.0 + coc * 0.52;
        float qw = (2.52 / uGrid.x) * halfW * cover * dofScale;
        float qh = (2.52 / uGrid.y) * halfH * cover * dofScale;

        gl_Position = uMvp * vec4(center + vec3(corner.x * qw, corner.y * qh, 0.0), 1.0);

        float col = mod(gid, 8.0);
        float row = floor(gid / 8.0);
        vec2 qUv = corner + 0.5;
        // UNPACK_FLIP_Y_WEBGL = true -> atlas bottom row in Pillow sits at v in [0..0.25]
        float u0 = col / 8.0;
        float u1 = (col + 1.0) / 8.0;
        float vTop = 1.0 - row / 4.0;
        float vBot = 1.0 - (row + 1.0) / 4.0;
        vAtlasUv = vec2(mix(u0, u1, qUv.x), mix(vBot, vTop, qUv.y));

        vColor = rgb;
        vAlpha = max(lum, isEdge * 0.85);
        vCoc = coc;
        vGlow = isEdge * 0.92 + smoothstep(0.52, 1.0, lum) * 0.55;
        vDepth = d;
      }`;

    const GLYPH_FS = `#version 300 es
      precision highp float;
      in vec2 vAtlasUv;
      in vec3 vColor;
      in float vAlpha;
      in float vCoc;
      in float vGlow;
      in float vDepth;
      out vec4 fragColor;

      uniform sampler2D uAtlas;
      uniform vec3 uFog;
      uniform vec3 uShadow;
      uniform vec3 uRim;
      uniform float uTint;
      uniform float uEdgeBoost;
      uniform float uFogDensity;

      void main() {
        float gVal = textureLod(uAtlas, vAtlasUv, vCoc * 1.9).r;
        if (gVal < 0.015) discard;
        vec3 base = mix(vColor, uShadow * (0.42 + 0.85 * vAlpha), uTint);
        vec3 rimmed = mix(base, uRim, clamp(vGlow * 0.52 * uEdgeBoost, 0.0, 0.88));
        vec3 fogged = mix(rimmed, uFog, clamp((1.0 - vDepth) * 0.42 * uFogDensity, 0.0, 0.72));
        float pop = mix(0.84, 1.32, vDepth);
        float energy = (0.30 + 1.35 * pow(vAlpha, 0.78)) * pop * (1.0 + vGlow * 0.30);
        fragColor = vec4(fogged * energy * gVal, clamp(gVal * (0.50 + 0.50 * vAlpha), 0.0, 1.0));
      }`;

    const BLUR_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      uniform sampler2D uTex;
      uniform vec2 uStep;
      uniform float uThresh;
      vec3 pick(vec2 u) {
        vec3 c = texture(uTex, u).rgb;
        if (uThresh > 0.0) {
          float l = max(c.r, max(c.g, c.b));
          c *= smoothstep(uThresh, uThresh + 0.55, l);
        }
        return c;
      }
      void main() {
        vec3 sum = pick(vUv) * 0.227027;
        sum += pick(vUv + uStep * 1.3846) * 0.316216;
        sum += pick(vUv - uStep * 1.3846) * 0.316216;
        sum += pick(vUv + uStep * 3.2307) * 0.070270;
        sum += pick(vUv - uStep * 3.2307) * 0.070270;
        fragColor = vec4(sum, 1.0);
      }`;

    const COMP_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      uniform sampler2D uScene;
      uniform sampler2D uBloom;
      uniform sampler2D uName;
      uniform float uBloomGain;
      uniform float uNameFade;
      uniform float uHue;

      vec3 rotateHue(vec3 col, float angle) {
        if (abs(angle) < 0.001) return col;
        float c = cos(angle), s = sin(angle);
        mat3 m = mat3(
          0.213 + 0.787*c - 0.213*s, 0.213 - 0.213*c + 0.143*s, 0.213 - 0.213*c - 0.787*s,
          0.715 - 0.715*c - 0.715*s, 0.715 + 0.285*c + 0.140*s, 0.715 - 0.715*c + 0.715*s,
          0.072 - 0.072*c + 0.928*s, 0.072 - 0.072*c - 0.283*s, 0.072 + 0.928*c + 0.072*s
        );
        return clamp(m * col, 0.0, 2.0);
      }

      void main() {
        vec3 sc = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomGain;
        sc = rotateHue(sc, uHue);
        vec2 q = vUv * 2.0 - 1.0;
        float vig = clamp(1.0 - dot(q * vec2(0.42, 0.48), q * vec2(0.42, 0.48)) * 0.34, 0.65, 1.0);
        vec3 x = sc * vig * 1.12;
        vec3 mapped = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
        vec4 nm = texture(uName, vUv);
        srgb = clamp(srgb + nm.rgb * (uNameFade * nm.a), 0.0, 1.0);
        fragColor = vec4(srgb, 1.0);
      }`;

    const bgProg = createProgram(gl, FS_VS, BG_FS);
    const glyphProg = createProgram(gl, GLYPH_VS, GLYPH_FS);
    const blurProg = createProgram(gl, FS_VS, BLUR_FS);
    const compProg = createProgram(gl, FS_VS, COMP_FS);

    const atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildGlyphAtlasCanvas());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const colorTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, colorTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, seqData.width, seqData.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, seqData.frames[0].colorData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const depthTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, seqData.width, seqData.height, 0, gl.RED, gl.UNSIGNED_BYTE, seqData.frames[0].depthData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const emptyVao = gl.createVertexArray();
    const glyphVao = gl.createVertexArray();
    gl.bindVertexArray(glyphVao);
    const cellBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      sortCellsByDepth(seqData.frames[0].depthData, seqData.width, seqData.height, gridCols, gridRows),
      gl.DYNAMIC_DRAW
    );
    const locCoord = gl.getAttribLocation(glyphProg, "aCellCoord");
    gl.enableVertexAttribArray(locCoord);
    gl.vertexAttribPointer(locCoord, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(locCoord, 1);
    gl.bindVertexArray(null);

    let lastUploadedIdx = 0;

    function stepFrame(t) {
      const st = STYLES[styleKey] || STYLES.alley;
      const mScale = motionScale();
      const dur = Math.max(2, seqData.duration || 6);
      const tau = (t % dur) / dur;

      if (seqData.isVideo && seqData.frames.length > 1) {
        const idx = Math.floor(tau * seqData.frames.length) % seqData.frames.length;
        if (idx !== lastUploadedIdx) {
          lastUploadedIdx = idx;
          const fr = seqData.frames[idx];
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.bindTexture(gl.TEXTURE_2D, colorTex);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, seqData.width, seqData.height, gl.RGBA, gl.UNSIGNED_BYTE, fr.colorData);
          gl.bindTexture(gl.TEXTURE_2D, depthTex);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, seqData.width, seqData.height, gl.RED, gl.UNSIGNED_BYTE, fr.depthData);
          gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, sortCellsByDepth(fr.depthData, seqData.width, seqData.height, gridCols, gridRows));
        }
      }

      // 1. Backdrop
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
      gl.viewport(0, 0, outW, outH);
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      gl.bindVertexArray(emptyVao);
      gl.uniform3fv(gl.getUniformLocation(bgProg, "uBg"), st.bg);
      gl.uniform3fv(gl.getUniformLocation(bgProg, "uFog"), st.fog);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. Instanced Depth-Sorted 3D ASCII Quads
      const mvp = computeCameraMvp(cameraPreset, tau, aspect, mScale);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glyphProg);
      gl.bindVertexArray(glyphVao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, colorTex);
      gl.uniform1i(gl.getUniformLocation(glyphProg, "uColorTex"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depthTex);
      gl.uniform1i(gl.getUniformLocation(glyphProg, "uDepthTex"), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(gl.getUniformLocation(glyphProg, "uAtlas"), 2);

      gl.uniform2f(gl.getUniformLocation(glyphProg, "uGrid"), gridCols, gridRows);
      gl.uniform2f(gl.getUniformLocation(glyphProg, "uSrcTexel"), 1 / seqData.width, 1 / seqData.height);
      gl.uniformMatrix4fv(gl.getUniformLocation(glyphProg, "uMvp"), false, mvp);
      gl.uniform1f(gl.getUniformLocation(glyphProg, "uAspect"), aspect);
      gl.uniform1f(gl.getUniformLocation(glyphProg, "uTanHalfFov"), Math.tan((23 * Math.PI) / 180));
      gl.uniform3fv(gl.getUniformLocation(glyphProg, "uFog"), st.fog);
      gl.uniform3fv(gl.getUniformLocation(glyphProg, "uShadow"), st.shadow);
      gl.uniform3fv(gl.getUniformLocation(glyphProg, "uRim"), st.rim);
      gl.uniform1f(gl.getUniformLocation(glyphProg, "uTint"), st.tint);
      gl.uniform1f(gl.getUniformLocation(glyphProg, "uEdgeBoost"), st.edgeBoost);
      gl.uniform1f(gl.getUniformLocation(glyphProg, "uFogDensity"), st.fogDensity);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, totalCells);
      gl.disable(gl.BLEND);

      // 3. Separable HDR Bloom Pyramid
      gl.useProgram(blurProg);
      gl.bindVertexArray(emptyVao);
      gl.activeTexture(gl.TEXTURE0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo);
      gl.viewport(0, 0, bw, bh);
      gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
      gl.uniform1i(gl.getUniformLocation(blurProg, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(blurProg, "uStep"), 2.0 / bw, 0);
      gl.uniform1f(gl.getUniformLocation(blurProg, "uThresh"), 0.35);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomB.fbo);
      gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
      gl.uniform2f(gl.getUniformLocation(blurProg, "uStep"), 0, 2.0 / bh);
      gl.uniform1f(gl.getUniformLocation(blurProg, "uThresh"), 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 4. Composite + Name Overlay + ACES Tonemap
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, outW, outH);
      gl.useProgram(compProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
      gl.uniform1i(gl.getUniformLocation(compProg, "uScene"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bloomB.tex);
      gl.uniform1i(gl.getUniformLocation(compProg, "uBloom"), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(gl.getUniformLocation(compProg, "uName"), 2);
      gl.uniform1f(gl.getUniformLocation(compProg, "uBloomGain"), st.bloom);
      gl.uniform1f(gl.getUniformLocation(compProg, "uNameFade"), Math.min(1, t / 1.4));
      gl.uniform1f(gl.getUniformLocation(compProg, "uHue"), hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.min(100, Math.round((t / 1.6) * 100)),
        lettersCount: totalCells,
      };
    }

    return {
      mode: "webgl2-ascii3d",
      width: outW,
      height: outH,
      stepFrame,
      renderFrame: stepFrame,
      toggleA3DStyle() {
        const nextIdx = (STYLE_LIST.indexOf(styleKey) + 1) % STYLE_LIST.length;
        styleKey = STYLE_LIST[nextIdx];
        return styleKey;
      },
      toggleA3DCamera() {
        const nextIdx = (CAMERA_LIST.indexOf(cameraPreset) + 1) % CAMERA_LIST.length;
        cameraPreset = CAMERA_LIST[nextIdx];
        return cameraPreset;
      },
      getA3DStyle: () => styleKey,
      getA3DCamera: () => cameraPreset,
      destroy() {
        for (const f of [sceneFbo, bloomA, bloomB]) {
          gl.deleteFramebuffer(f.fbo);
          gl.deleteTexture(f.tex);
        }
        gl.deleteTexture(atlasTex);
        gl.deleteTexture(colorTex);
        gl.deleteTexture(depthTex);
        gl.deleteTexture(nameTex);
        gl.deleteBuffer(cellBuf);
        gl.deleteVertexArray(emptyVao);
        gl.deleteVertexArray(glyphVao);
      },
    };
  }

  window.Ascii3DWeb = {
    STYLES: STYLE_LIST,
    CAMERAS: CAMERA_LIST,
    checkWebGPU,
    generateAlleySampleCanvas,
    analyzePhotoToAscii3D,
    analyzeVideoToAscii3D,
    createAscii3DSimulation,
  };
})();
