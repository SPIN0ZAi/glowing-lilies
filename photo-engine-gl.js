(() => {
  "use strict";

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const motionScale = () => (reduceQuery && reduceQuery.matches ? 0.15 : 1.0);

  const TONE_RAMP = " .,:;~+*=#@";
  // 13 directional contour slots matching LiliesShaders AUX_MERGE_FS:
  // 0:/  1:\  2:|  3:-  4:_  5:^  6:v  7:(  8:)  9:,  10:.  11:'  12::
  const EDGE_GLYPHS = "/\\|-_^v(),.':";

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Rich, high-contrast 640x480 procedural starter artworks so 1-click presets showcase the engine dramatically
  function generateSampleCanvas(kind) {
    const w = 640;
    const h = 480;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#030108");
    bg.addColorStop(0.58, "#0d061c");
    bg.addColorStop(1, "#020105");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const rng = createRng(kind === "nebula" ? 1771 : kind === "moon" ? 2913 : 3404);
    for (let i = 0; i < 85; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.72;
      const sr = 0.5 + rng() * 1.1;
      ctx.fillStyle = `rgba(255, 246, 252, ${0.18 + rng() * 0.38})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    if (kind === "aurora") {
      // Vivid rayed Aurora Borealis curtains + snow-lit alpine peaks + mirror fjord reflection
      const drawCurtain = (yBase, amp, freq, colTop, colMid, colEdge, rayBoost) => {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let x = 16; x < w - 16; x += 2) {
          const u = x / w;
          const env = Math.sin(u * Math.PI);
          const fold =
            Math.sin(x * freq + yBase * 0.04) * amp +
            Math.cos(x * freq * 2.3 - yBase * 0.02) * (amp * 0.45);
          const ray = 0.48 + 0.52 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(x * 0.03) * 3.0), 2.0);
          const curH = (95 + 65 * Math.sin(x * 0.014 + yBase)) * (0.45 + 0.65 * env);
          const yBot = yBase + fold;
          const g = ctx.createLinearGradient(0, yBot - curH, 0, yBot + 14);
          g.addColorStop(0.0, "rgba(0,0,0,0)");
          g.addColorStop(0.38, colTop);
          g.addColorStop(0.78, colMid);
          g.addColorStop(0.94, colEdge);
          g.addColorStop(1.0, "rgba(0,0,0,0)");
          ctx.globalAlpha = env * (0.55 + rayBoost * ray);
          ctx.fillStyle = g;
          ctx.fillRect(x, yBot - curH, 2.6, curH + 14);
        }
        ctx.restore();
      };

      drawCurtain(198, 30, 0.013, "rgba(175, 42, 235, 0.25)", "rgba(42, 235, 168, 0.62)", "rgba(210, 255, 236, 0.95)", 0.55);
      drawCurtain(226, 22, 0.017, "rgba(255, 72, 176, 0.26)", "rgba(68, 220, 255, 0.58)", "rgba(235, 252, 255, 0.92)", 0.50);

      // Fjord lake reflection
      const horizonY = Math.round(h * 0.69);
      ctx.save();
      ctx.translate(0, horizonY * 2);
      ctx.scale(1, -0.45);
      ctx.globalAlpha = 0.58;
      ctx.drawImage(cv, 0, 0);
      ctx.restore();

      // Alpine mountain silhouette with glowing snow-ridge highlights
      const ridgePts = [];
      for (let x = 0; x <= w; x += 8) {
        const env = Math.sin((x / w) * Math.PI);
        const peak =
          Math.abs(Math.sin(x * 0.014 - 0.4)) * 78 * env +
          Math.abs(Math.cos(x * 0.033 + 0.7)) * 34 * env +
          Math.abs(Math.sin(x * 0.075)) * 11;
        ridgePts.push([x, horizonY - peak]);
      }
      ctx.fillStyle = "#05030a";
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 4);
      for (const [rx, ry] of ridgePts) ctx.lineTo(rx, ry);
      ctx.lineTo(w, horizonY + 4);
      ctx.closePath();
      ctx.fill();

      // Crisp emerald-cyan rim light catching the mountain ridges & shoreline
      ctx.strokeStyle = "rgba(155, 255, 224, 0.78)";
      ctx.lineWidth = 2.0;
      ctx.shadowColor = "#3dffb8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < ridgePts.length; i++) {
        const [rx, ry] = ridgePts[i];
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(130, 238, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, horizonY + 2);
      ctx.lineTo(w - 24, horizonY + 2);
      ctx.stroke();
    } else if (kind === "moon") {
      // Radiant Crescent Moon + Cherry Blossom Branch Silhouette + Drifting Glowing Petals
      const cx = w * 0.54;
      const cy = h * 0.40;
      const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, 220);
      halo.addColorStop(0, "rgba(255, 210, 238, 0.62)");
      halo.addColorStop(0.38, "rgba(225, 105, 190, 0.28)");
      halo.addColorStop(0.72, "rgba(110, 68, 215, 0.12)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Clean offscreen crescent moon mask so the dark shadow side has zero phantom cutout ring!
      const moonCv = document.createElement("canvas");
      moonCv.width = w;
      moonCv.height = h;
      const mCtx = moonCv.getContext("2d");
      mCtx.fillStyle = "#fff7fc";
      mCtx.beginPath();
      mCtx.arc(cx, cy, 86, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.globalCompositeOperation = "destination-out";
      mCtx.beginPath();
      mCtx.arc(cx + 32, cy - 16, 75, 0, Math.PI * 2);
      mCtx.fill();

      ctx.save();
      ctx.shadowColor = "#ff82c8";
      ctx.shadowBlur = 28;
      ctx.drawImage(moonCv, 0, 0);
      ctx.restore();

      // Glowing sakura branch & blossoms arching from left across the crescent
      ctx.strokeStyle = "#2d1224";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.24, h * 0.54, w * 0.48, h * 0.52);
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, h * 0.58);
      ctx.quadraticCurveTo(w * 0.34, h * 0.38, w * 0.45, h * 0.34);
      ctx.stroke();

      const drawBlossom = (bx, by, br) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.shadowColor = "#ff66b5";
        ctx.shadowBlur = 14;
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.fillStyle = p % 2 === 0 ? "#ffd4ea" : "#ff8ec6";
          ctx.beginPath();
          ctx.ellipse(0, -br * 0.65, br * 0.42, br * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#fff8d6";
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawBlossom(w * 0.16, h * 0.61, 18);
      drawBlossom(w * 0.29, h * 0.47, 22);
      drawBlossom(w * 0.42, h * 0.35, 17);
      drawBlossom(w * 0.47, h * 0.52, 20);
      drawBlossom(w * 0.62, h * 0.60, 12);
      drawBlossom(w * 0.73, h * 0.49, 10);
    } else {
      // Sculpted Stargazer Cosmic Lotus with crisp luminous petal rims & water ripples
      const cx = w * 0.5;
      const cy = h * 0.52;
      const aura = ctx.createRadialGradient(cx, cy - 20, 12, cx, cy - 20, 220);
      aura.addColorStop(0, "rgba(255, 155, 210, 0.45)");
      aura.addColorStop(0.5, "rgba(170, 58, 165, 0.18)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      const layers = [
        { count: 9, rx: 38, ry: 132, spread: 1.25, yOff: 12, c0: "#4a0c2d", c1: "#ff66b2", rim: "#ffdbf0" },
        { count: 7, rx: 34, ry: 112, spread: 0.95, yOff: 4, c0: "#6e1242", c1: "#ff88c8", rim: "#fff0f8" },
        { count: 5, rx: 28, ry: 88, spread: 0.58, yOff: -4, c0: "#9c1e5c", c1: "#ffb8df", rim: "#ffffff" },
      ];
      for (const L of layers) {
        for (let i = 0; i < L.count; i++) {
          const frac = L.count === 1 ? 0 : (i / (L.count - 1)) * 2 - 1;
          const ang = frac * L.spread;
          ctx.save();
          ctx.translate(cx + frac * 24, cy + L.yOff);
          ctx.rotate(ang);
          const pg = ctx.createLinearGradient(0, 0, 0, -L.ry);
          pg.addColorStop(0, L.c0);
          pg.addColorStop(0.65, L.c1);
          pg.addColorStop(1, L.rim);
          ctx.fillStyle = pg;
          ctx.strokeStyle = L.rim;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = "#ff5ca8";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-L.rx, -L.ry * 0.35, -L.rx * 0.85, -L.ry * 0.82, 0, -L.ry);
          ctx.bezierCurveTo(L.rx * 0.85, -L.ry * 0.82, L.rx, -L.ry * 0.35, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Golden glowing stamen crown & shimmering pond rings
      ctx.save();
      ctx.fillStyle = "#ffe999";
      ctx.shadowColor = "#ffbe55";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (let r = 1; r <= 4; r++) {
        ctx.strokeStyle = `rgba(255, 175, 222, ${0.58 - r * 0.11})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 32 + r * 18, 75 + r * 46, 10 + r * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return cv;
  }

  function loadImageFromBlobOrUrl(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (!src.startsWith("data:") && !src.startsWith("blob:")) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = src;
    });
  }

  // Encode sharp compact WebP/JPEG into URL fragment (#p=...) — hash fragments are client-only (never sent to server headers),
  // allowing crisp 240-280px WebP (~5 KB) with 3.5x more detail and zero blocky artifacts!
  function encodeCompactShareDataUrl(sourceCanvas) {
    const sizes = [264, 224, 188, 152];
    const qualities = [0.76, 0.64, 0.52];
    const aspect = sourceCanvas.width / Math.max(1, sourceCanvas.height);

    for (const maxSide of sizes) {
      const w = aspect >= 1 ? maxSide : Math.max(48, Math.round(maxSide * aspect));
      const h = aspect >= 1 ? Math.max(48, Math.round(maxSide / aspect)) : maxSide;
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext("2d");
      ctx.drawImage(sourceCanvas, 0, 0, w, h);

      for (const q of qualities) {
        for (const mime of ["image/webp", "image/jpeg"]) {
          const url = tmp.toDataURL(mime, q);
          if (url && url.startsWith(`data:${mime}`) && url.length <= 7600) {
            return url;
          }
        }
      }
    }
    const fallback = document.createElement("canvas");
    fallback.width = 128;
    fallback.height = Math.max(48, Math.round(128 / aspect));
    fallback.getContext("2d").drawImage(sourceCanvas, 0, 0, fallback.width, fallback.height);
    return fallback.toDataURL("image/jpeg", 0.55);
  }

  // Fast separable 1D box blur helper for unsharp detail, depth field, and aura envelope
  function boxBlurFloat(src, w, h, radius) {
    const tmp = new Float32Array(w * h);
    const dst = new Float32Array(w * h);
    const inv = 1 / (2 * radius + 1);

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) {
        sum += src[rowOff + Math.min(w - 1, Math.max(0, i))];
      }
      for (let x = 0; x < w; x++) {
        tmp[rowOff + x] = sum * inv;
        const xSub = Math.max(0, x - radius);
        const xAdd = Math.min(w - 1, x + radius + 1);
        sum += src[rowOff + xAdd] - src[rowOff + xSub];
      }
    }

    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let i = -radius; i <= radius; i++) {
        sum += tmp[Math.min(h - 1, Math.max(0, i)) * w + x];
      }
      for (let y = 0; y < h; y++) {
        dst[y * w + x] = sum * inv;
        const ySub = Math.max(0, y - radius);
        const yAdd = Math.min(h - 1, y + radius + 1);
        sum += tmp[yAdd * w + x] - tmp[ySub * w + x];
      }
    }
    return dst;
  }

  // Intelligent photo analyzer:
  //   1. Auto-percentile contrast stretching (p04..p98) so dark/washed-out photos glow with full dynamic range
  //   2. Smart bright-paper inversion & uniform-backdrop isolation so Pinterest sketches & portraits float in obsidian space
  //   3. Unsharp local detail & chromatic vibrancy boost + incandescent highlight cores
  //   4. Sobel edge strength, oriented contour tangents (for traveling spike10 caustics!), smooth 3D depth map, & subject aura
  function analyzePhotoFeatures(imgOrCanvas) {
    const maxDim = 560;
    const sw = imgOrCanvas.naturalWidth || imgOrCanvas.width || 560;
    const sh = imgOrCanvas.naturalHeight || imgOrCanvas.height || 420;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.max(80, Math.round(sw * scale));
    const h = Math.max(80, Math.round(sh * scale));

    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(imgOrCanvas, 0, 0, w, h);

    const px = ctx.getImageData(0, 0, w, h).data;
    const nPix = w * h;

    // Analyze outer border to detect white-paper illustrations or uniform studio backdrops
    let bLumSum = 0;
    let bLumSq = 0;
    let bR = 0;
    let bG = 0;
    let bB = 0;
    let bCount = 0;
    const pad = Math.max(4, Math.floor(Math.min(w, h) * 0.055));

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (x < pad || x >= w - pad || y < pad || y >= h - pad) {
          const i = (y * w + x) * 4;
          const r = px[i] / 255;
          const g = px[i + 1] / 255;
          const b = px[i + 2] / 255;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          bLumSum += lum;
          bLumSq += lum * lum;
          bR += r;
          bG += g;
          bB += b;
          bCount++;
        }
      }
    }
    const avgBorderLum = bLumSum / Math.max(1, bCount);
    const borderVar = Math.max(0, bLumSq / Math.max(1, bCount) - avgBorderLum * avgBorderLum);
    const borderStd = Math.sqrt(borderVar);
    bR /= Math.max(1, bCount);
    bG /= Math.max(1, bCount);
    bB /= Math.max(1, bCount);

    const lightBackdrop = avgBorderLum > 0.68 && borderStd < 0.22;
    const uniformBackdrop = !lightBackdrop && avgBorderLum > 0.10 && borderStd < 0.095;

    // Raw working luminance + 256-bin histogram for auto-exposure
    const rawLuma = new Float32Array(nPix);
    const hist = new Uint32Array(256);
    for (let i = 0; i < nPix; i++) {
      const a = px[i * 4 + 3] / 255;
      const r = (px[i * 4] / 255) * a;
      const g = (px[i * 4 + 1] / 255) * a;
      const b = (px[i * 4 + 2] / 255) * a;
      let y = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lightBackdrop) {
        y = Math.pow(Math.max(0, 1.0 - y), 0.82) * a;
      }
      rawLuma[i] = y;
      hist[Math.min(255, Math.max(0, Math.round(y * 255)))]++;
    }

    let cum = 0;
    let p05 = 0.03;
    let p985 = 0.92;
    for (let b = 0; b < 256; b++) {
      cum += hist[b];
      if (cum <= nPix * 0.05) p05 = b / 255;
      if (cum <= nPix * 0.985) p985 = b / 255;
    }
    const floorY = Math.min(0.28, p05 * 0.82);
    const ceilY = Math.max(floorY + 0.22, p985);

    const normLuma = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) {
      const t = Math.min(1, Math.max(0, (rawLuma[i] - floorY) / (ceilY - floorY)));
      // Gentle S-curve with lifted midtones so delicate details stay luminous
      normLuma[i] = Math.pow(t, 0.86);
    }

    const blurFine = boxBlurFloat(normLuma, w, h, 4);

    // Compute Sobel gradient, unsharp detail luminance, and dominant neon accent
    const edgeArr = new Float32Array(nPix);
    const tanX = new Float32Array(nPix);
    const tanY = new Float32Array(nPix);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const gx =
          -normLuma[(y - 1) * w + (x - 1)] +
          normLuma[(y - 1) * w + (x + 1)] -
          2 * normLuma[y * w + (x - 1)] +
          2 * normLuma[y * w + (x + 1)] -
          normLuma[(y + 1) * w + (x - 1)] +
          normLuma[(y + 1) * w + (x + 1)];
        const gy =
          -normLuma[(y - 1) * w + (x - 1)] -
          2 * normLuma[(y - 1) * w + x] -
          normLuma[(y - 1) * w + (x + 1)] +
          normLuma[(y + 1) * w + (x - 1)] +
          2 * normLuma[(y + 1) * w + x] +
          normLuma[(y + 1) * w + (x + 1)];
        const gLen = Math.hypot(gx, gy);
        edgeArr[idx] = Math.min(1.0, gLen * 1.12);
        if (gLen > 1e-4) {
          // Unit tangent vector perpendicular to gradient (along contour!)
          tanX[idx] = -gy / gLen;
          tanY[idx] = gx / gLen;
        }
      }
    }

    const blurEdge = boxBlurFloat(edgeArr, w, h, 10);

    // Build smooth 3D pseudo-depth & aura maps
    const rawDepth = new Float32Array(nPix);
    const rawAura = new Float32Array(nPix);
    for (let y = 0; y < h; y++) {
      const ny = (y / h) * 2 - 1;
      for (let x = 0; x < w; x++) {
        const nx = (x / w) * 2 - 1;
        const idx = y * w + x;
        const centerBias = Math.max(0, 1.0 - 0.38 * (nx * nx + ny * ny));
        rawDepth[idx] = Math.min(1, 0.52 * normLuma[idx] + 0.42 * Math.min(1, blurEdge[idx] * 2.4) + 0.18 * centerBias);
        rawAura[idx] = Math.min(1, 0.65 * normLuma[idx] + 0.75 * edgeArr[idx]);
      }
    }
    const smoothDepth = boxBlurFloat(boxBlurFloat(rawDepth, w, h, 9), w, h, 9);
    const smoothAura = boxBlurFloat(rawAura, w, h, 16);

    // Normalize depth 0..1
    let dMin = 1;
    let dMax = 0;
    for (let i = 0; i < nPix; i++) {
      if (smoothDepth[i] < dMin) dMin = smoothDepth[i];
      if (smoothDepth[i] > dMax) dMax = smoothDepth[i];
    }
    const dSpan = Math.max(0.15, dMax - dMin);

    const featData = new Uint8Array(nPix * 4);
    const auxData = new Uint8Array(nPix * 4);
    let rAcc = 0;
    let gAcc = 0;
    let bAcc = 0;
    let satWeight = 0;

    // 8x6 spatial buckets for evenly distributed sparkles & rising embers
    const bCols = 8;
    const bRows = 6;
    const buckets = Array.from({ length: bCols * bRows }, () => []);

    for (let y = 0; y < h; y++) {
      const vNorm = y / h;
      for (let x = 0; x < w; x++) {
        const uNorm = x / w;
        const idx = y * w + x;
        const alphaIn = px[idx * 4 + 3] / 255;
        let r = px[idx * 4] / 255;
        let g = px[idx * 4 + 1] / 255;
        let b = px[idx * 4 + 2] / 255;
        const edge = edgeArr[idx];

        // Unsharp local detail boost
        let targetY = Math.min(1.0, Math.max(0.0, normLuma[idx] + 0.48 * (normLuma[idx] - blurFine[idx]) + edge * 0.22));
        targetY *= alphaIn;

        if (uniformBackdrop) {
          const colDist = Math.hypot(r - bR, g - bG, b - bB);
          const edgeShield = Math.min(1, blurEdge[idx] * 4.2 + edge * 2.5);
          const bgMask = Math.min(1, Math.max(0.08, colDist * 3.1 + edgeShield));
          targetY *= bgMask;
        }

        let outR;
        let outG;
        let outB;
        if (lightBackdrop) {
          const inkMask = Math.min(1, Math.max(0, targetY * 1.15 + edge * 0.55));
          const mx = Math.max(r, g, b, 0.02);
          const mn = Math.min(r, g, b);
          if (mx - mn < 0.08) {
            // Monochrome sketch/line-art on white paper -> imbue romantic rose-ivory neon silk palette!
            outR = inkMask * 1.0;
            outG = inkMask * (0.48 + 0.44 * inkMask);
            outB = inkMask * (0.76 + 0.22 * inkMask);
          } else {
            const lift = 1.0 / mx;
            outR = Math.min(1, (r * lift * 0.82 + 0.18) * inkMask);
            outG = Math.min(1, (g * lift * 0.82 + 0.12) * inkMask);
            outB = Math.min(1, (b * lift * 0.82 + 0.18) * inkMask);
          }
        } else {
          // Chromatic vibrancy lift + exposure scaling to targetY + hot pearlescent core on highlights
          const origY = Math.max(0.012, 0.299 * r + 0.587 * g + 0.114 * b);
          let cr = r / origY;
          let cg = g / origY;
          let cb = b / origY;
          // Boost saturation 1.36x around luminance neutral 1.0
          cr = 1.0 + (cr - 1.0) * 1.36;
          cg = 1.0 + (cg - 1.0) * 1.36;
          cb = 1.0 + (cb - 1.0) * 1.36;

          outR = Math.max(0, cr * targetY);
          outG = Math.max(0, cg * targetY);
          outB = Math.max(0, cb * targetY);

          // Softly prevent harsh single-channel clipping by warming extreme peaks into glowing pearlescent white
          const hot = Math.max(0, (targetY - 0.72) / 0.28);
          const hotMix = hot * hot * 0.52;
          outR = outR * (1 - hotMix) + hotMix;
          outG = outG * (1 - hotMix) + hotMix * 0.97;
          outB = outB * (1 - hotMix) + hotMix * 0.99;

          const peak = Math.max(outR, outG, outB, 1.0);
          outR /= peak;
          outG /= peak;
          outB /= peak;
        }

        featData[idx * 4] = Math.min(255, Math.round(outR * 255));
        featData[idx * 4 + 1] = Math.min(255, Math.round(outG * 255));
        featData[idx * 4 + 2] = Math.min(255, Math.round(outB * 255));
        featData[idx * 4 + 3] = Math.min(255, Math.round(edge * 255));

        const dVal = Math.min(1, Math.max(0, (smoothDepth[idx] - dMin) / dSpan));
        auxData[idx * 4] = Math.round(dVal * 255);
        auxData[idx * 4 + 1] = Math.round((0.5 + 0.5 * tanX[idx]) * 255);
        auxData[idx * 4 + 2] = Math.round((0.5 + 0.5 * tanY[idx]) * 255);
        auxData[idx * 4 + 3] = Math.min(255, Math.round(Math.min(1, smoothAura[idx] * 1.45) * 255));

        const mx = Math.max(outR, outG, outB);
        const mn = Math.min(outR, outG, outB);
        const sat = mx > 0.08 ? (mx - mn) / mx : 0;
        const wt = (0.15 + sat * 1.5) * targetY;
        rAcc += outR * wt;
        gAcc += outG * wt;
        bAcc += outB * wt;
        satWeight += wt;

        if (x % 3 === 0 && y % 3 === 0 && (edge > 0.28 || targetY > 0.68)) {
          const bx = Math.min(bCols - 1, Math.floor(uNorm * bCols));
          const by = Math.min(bRows - 1, Math.floor(vNorm * bRows));
          buckets[by * bCols + bx].push({
            u: uNorm,
            v: 1.0 - vNorm,
            score: edge * 1.5 + targetY,
          });
        }
      }
    }

    let domNeon = [1.0, 0.44, 0.72];
    if (satWeight > 4.0) {
      const mr = rAcc / satWeight;
      const mg = gAcc / satWeight;
      const mb = bAcc / satWeight;
      const boost = 1.0 / Math.max(mr, mg, mb, 0.02);
      domNeon = [
        Math.min(1.0, mr * boost * 0.9 + 0.1),
        Math.min(1.0, mg * boost * 0.9 + 0.1),
        Math.min(1.0, mb * boost * 0.9 + 0.1),
      ];
    }

    const anchors = [];
    for (const b of buckets) {
      b.sort((p, q) => q.score - p.score);
      for (let k = 0; k < Math.min(5, b.length); k++) {
        anchors.push(b[k]);
      }
    }
    anchors.sort((p, q) => q.score - p.score);

    return {
      width: w,
      height: h,
      data: featData,
      auxData,
      domNeon,
      anchors: anchors.slice(0, 200),
      lightBackdrop,
    };
  }

  function createPhotoSimulation(canvas, viewportW, viewportH, nameCanvas, photoFeat, options = {}) {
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

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    const aspect = outW / outH;
    const cellAspect = 5.0 / 8.0;

    const motionName = options.motion || "bloom";
    const motionId =
      motionName === "aurora" ? 1 : motionName === "ripple" ? 2 : motionName === "parallax" ? 3 : 0;

    const SURFACE_NAMES = ["glyphs", "stardust", "neon"];
    let surfaceMode = SURFACE_NAMES.indexOf(options.surface || "glyphs");
    if (surfaceMode < 0) surfaceMode = 0;

    function computeGridForSurface(modeIdx) {
      // Crisp jewel-sharp 148-row glyph cells on desktop (132 on mobile) so every ASCII & edge stroke is razor-legible;
      // higher 196-row pearl density in Stardust mode for ultra-smooth portraits!
      const baseRows = modeIdx === 1 ? 196 : 148;
      const r =
        aspect < 1
          ? Math.round(baseRows * Math.min(1.16, (0.9 / Math.max(0.42, aspect)) * 0.62))
          : baseRows;
      const c = Math.max(88, Math.round((r * aspect) / cellAspect));
      return [c, r];
    }

    const hueShift = options.hueShift || 0;
    const cleanWord =
      (options.word || "auralove")
        .replace(/[^\x21-\x7E]/g, "")
        .toLowerCase() || "auralove";

    // High-clarity 32x48 Glyph Atlas matching Glowing Lilies aesthetic
    const allChars = " " + TONE_RAMP + cleanWord + EDGE_GLYPHS;
    const charList = Array.from(new Set(allChars.split(""))).sort();
    const blankIdx = charList.indexOf(" ");
    const glyphW = 32;
    const glyphH = 48;
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = charList.length * glyphW;
    atlasCanvas.height = glyphH;
    const aCtx = atlasCanvas.getContext("2d");
    aCtx.fillStyle = "#000000";
    aCtx.fillRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    aCtx.font = 'bold 42px "JetBrains Mono", Consolas, monospace';
    aCtx.fillStyle = "#ffffff";
    aCtx.textAlign = "center";
    aCtx.textBaseline = "middle";
    for (let i = 0; i < charList.length; i++) {
      if (charList[i] !== " ") {
        aCtx.fillText(charList[i], i * glyphW + glyphW * 0.5, glyphH * 0.54);
      }
    }

    const atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const photoTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, photoTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      photoFeat.width,
      photoFeat.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      photoFeat.data
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const auxTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, auxTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      photoFeat.width,
      photoFeat.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      photoFeat.auxData
    );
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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const rampIdx = new Int32Array(TONE_RAMP.length);
    for (let i = 0; i < TONE_RAMP.length; i++) {
      rampIdx[i] = Math.max(0, charList.indexOf(TONE_RAMP[i]));
    }
    const wordIdx = new Int32Array(16);
    for (let i = 0; i < 16; i++) {
      wordIdx[i] = Math.max(0, charList.indexOf(cleanWord[i % cleanWord.length]));
    }
    const edgeIdx = new Int32Array(EDGE_GLYPHS.length);
    for (let i = 0; i < EDGE_GLYPHS.length; i++) {
      edgeIdx[i] = Math.max(0, charList.indexOf(EDGE_GLYPHS[i]));
    }

    // Subtle interactive pointer parallax on stage
    let targetPtrX = 0;
    let targetPtrY = 0;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    function onPointerMove(e) {
      targetPtrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      targetPtrY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    }
    window.addEventListener("pointermove", onPointerMove);

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(err + "\n" + src);
      }
      return s;
    }
    function link(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    function makeFBO(w, h) {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      return { fbo, tex, width: w, height: h };
    }

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

    // Pass 1: Living Physics, 6-Step 2.5D Depth Raymarch, Contour-Following Caustic Crests & Spiral Swirl Emergence
    const ANIMATE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPhotoTex;
uniform sampler2D uAuxTex;
uniform vec2 uOutSize;
uniform vec2 uPhotoSize;
uniform int uMotion;
uniform float uTime;
uniform float uHueShift;
uniform vec2 uPointer;
out vec4 outFrag; // rgb = animated HDR light, a = packed (edge in 0..1, aura in negative/separate tap)

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  return 0.57 * vnoise(p) + 0.29 * vnoise(p * 2.03 + 1.7) + 0.14 * vnoise(p * 4.12 + 3.4);
}
float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  float dstAspect = uOutSize.x / max(1.0, uOutSize.y);
  float srcAspect = uPhotoSize.x / max(1.0, uPhotoSize.y);
  // Desktop Option 2B framing leaves right sky open for recipient's glowing name; portrait centers cleanly below top sky
  vec2 box = dstAspect >= 1.15 ? vec2(0.68, 0.86) : vec2(0.90, 0.80);
  vec2 ctr = dstAspect >= 1.15 ? vec2(0.39, 0.50) : (dstAspect < 0.88 ? vec2(0.50, 0.46) : vec2(0.50, 0.50));

  vec2 rel = (vUv - ctr) / box;
  float corr = dstAspect / srcAspect;
  if (corr > 1.0) rel.x *= corr; else rel.y /= corr;

  vec2 uv = rel + 0.5;

  // Particle-swirl emergence intro (0..3.1s): image condenses from a gentle golden spiral vortex
  float intro = 1.0 - smoothstep(0.0, 2.9, uTime);
  if (intro > 0.001) {
    vec2 d = uv - 0.5;
    float ang = intro * intro * 1.15 * (0.5 + length(d));
    float ca = cos(ang), sa = sin(ang);
    uv = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca) * (1.0 + intro * 0.24) + 0.5;
  }

  // Subtle living breath + pointer tilt across all modes
  float breathe = 1.0 + 0.026 * sin(uTime * 0.52);
  uv = (uv - 0.5) / breathe + 0.5;

  float rippleRingGlow = 0.0;

  if (uMotion == 0) {
    // 0: Luminous Bloom (Halil Colak Living Silk): organic botanical sway & gentle harmonic silk flutter
    float sway = 0.015 * sin(uTime * 0.92 + uv.y * 4.2) * smoothstep(0.0, 0.75, uv.y);
    float flutter = 0.007 * sin(uTime * 1.85 + uv.x * 9.0 + uv.y * 6.0);
    uv.x += sway + flutter + uPointer.x * 0.008;
    uv.y += 0.008 * cos(uTime * 0.68 + uv.x * 4.6) + uPointer.y * 0.006;
  } else if (uMotion == 1) {
    // 1: Aurora Curtain Wave: billowing vertical ribbon curtains & solar drift
    float n = fbm(vec2(uv.x * 4.2 - uTime * 0.18, uv.y * 2.4 - uTime * 0.30));
    float upperMask = smoothstep(0.12, 0.65, uv.y);
    uv.x += (0.028 * sin(uv.y * 7.8 - uTime * 1.15 + n * 4.5) + uPointer.x * 0.010) * (0.35 + 0.65 * upperMask);
    uv.y += (0.015 * cos(uv.x * 6.4 + uTime * 0.85 + n * 3.0)) * (0.30 + 0.70 * upperMask);
  } else if (uMotion == 2) {
    // 2: Moonlit Water Mirror & Expanding Raindrop Rings
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float cyc = fract((uTime + fk * 1.85) / 5.55);
      vec2 dropCtr = vec2(
        0.28 + 0.44 * fract(sin((floor((uTime + fk * 1.85) / 5.55) + fk * 7.1) * 91.7) * 43758.5),
        0.28 + 0.44 * fract(cos((floor((uTime + fk * 1.85) / 5.55) + fk * 3.9) * 57.3) * 24631.9)
      );
      vec2 dv = (uv - dropCtr) * vec2(srcAspect, 1.0);
      float dist = length(dv);
      float radius = cyc * 0.92;
      float band = exp(-pow((dist - radius) / 0.055, 2.0)) * (1.0 - cyc);
      float wave = sin((dist - radius) * 68.0);
      vec2 dir = dist > 1e-4 ? dv / dist : vec2(0.0);
      uv += dir * wave * band * 0.022;
      rippleRingGlow += max(0.0, wave) * band * 0.65;
    }
    if (uv.y < 0.44) {
      float depth = 1.0 - uv.y / 0.44;
      uv.x += 0.018 * depth * sin(uv.y * 46.0 - uTime * 2.8 + uv.x * 9.0);
      uv.y += 0.008 * depth * cos(uv.x * 26.0 + uTime * 2.1);
    }
  } else {
    // 3: 2.5D Holographic Depth Relief (6-step heightfield raymarched parallax + orbital & mouse tilt!)
    vec2 camTilt = vec2(
      0.036 * sin(uTime * 0.72) + uPointer.x * 0.034,
      0.024 * cos(uTime * 0.54) + uPointer.y * 0.026
    );
    vec2 rayUv = uv - camTilt * 0.45;
    for (int s = 0; s < 6; s++) {
      float hMap = texture(uAuxTex, clamp(rayUv, 0.0, 1.0)).r;
      rayUv = uv + camTilt * (hMap - 0.45);
    }
    uv = rayUv;
  }

  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    outFrag = vec4(0.0);
    return;
  }

  vec4 samp = texture(uPhotoTex, uv);
  vec4 aux = texture(uAuxTex, uv);
  vec3 col = samp.rgb;
  float edge = samp.a;
  float depthVal = aux.r;
  vec2 tangent = aux.gb * 2.0 - 1.0;

  // Organic rounded vignette + shadow-background feathering so uploaded photos melt seamlessly into obsidian space with zero rectangular box edge!
  float rectFeather =
    smoothstep(0.0, 0.13, uv.x) * smoothstep(1.0, 0.87, uv.x) *
    smoothstep(0.0, 0.13, uv.y) * smoothstep(1.0, 0.87, uv.y);
  float ovalDist = length((uv - 0.5) * 1.52);
  float lumRaw = dot(col, vec3(0.299, 0.587, 0.114));
  float subjectShield = clamp(lumRaw * 1.6 + edge * 2.2, 0.0, 1.0);
  float bgFade = mix(1.0 - smoothstep(0.56, 1.02, ovalDist), 1.0, subjectShield * 0.78);
  float borderMask =
    smoothstep(0.0, 0.035, uv.x) * smoothstep(1.0, 0.965, uv.x) *
    smoothstep(0.0, 0.035, uv.y) * smoothstep(1.0, 0.965, uv.y) *
    mix(rectFeather, 1.0, subjectShield * 0.65) * bgFade;

  // Staggered radial + edge-first illumination during 0..3.1s intro
  float rad = length((uv - 0.5) * vec2(srcAspect, 1.0));
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float revealWave = smoothstep(0.0, 2.9, uTime) * 1.55 - rad * 0.58 + edge * 0.48 + lum * 0.32;
  float reveal = smoothstep(0.0, 0.58, revealWave);
  float introCrest = exp(-pow((revealWave - 0.36) / 0.14, 2.0)) * (1.0 - smoothstep(2.4, 3.4, uTime));

  // Halil Colak traveling contour caustic light pulses racing along the photo's oriented edges!
  float flowCoord = dot(uv, tangent) * 4.5 + atan(tangent.y, tangent.x) * 0.32;
  float causticCrest = spike10(0.5 + 0.5 * cos(flowCoord * 6.28318 - uTime * 1.65));

  float nWave = fbm(uv * 3.6 + vec2(uTime * 0.11, -uTime * 0.08));
  float modeBoost = 1.0;
  vec3 extraLight = vec3(0.0);

  if (uMotion == 1) {
    // Iridescent solar-ray curtain waves in Aurora mode
    float rayPillar = pow(0.5 + 0.5 * sin(uv.x * 26.0 + sin(uv.y * 5.0 - uTime) * 2.2 - uTime * 1.4), 3.0);
    modeBoost = 0.84 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 1.35 + nWave * 6.283 + uv.x * 4.2), 2.0);
    extraLight += mix(vec3(0.25, 1.0, 0.72), vec3(1.0, 0.45, 0.82), uv.x) * rayPillar * lum * 0.32 * smoothstep(0.2, 0.8, uv.y);
  } else {
    modeBoost = 0.90 + 0.24 * sin(uTime * 1.35 + nWave * 5.2 + depthVal * 3.0);
  }

  col = shiftHue(col, uHueShift);

  // Contour silk rim + traveling caustic gleam + raindrop ring glints + intro birth flash
  vec3 hotTint = mix(col, vec3(1.0, 0.96, 0.99), 0.55);
  col = col * modeBoost + col * edge * 0.72 + hotTint * edge * causticCrest * 0.85;
  col += extraLight + hotTint * (rippleRingGlow * (0.25 + 0.75 * lum) + introCrest * (0.25 + 0.75 * edge));

  if (uMotion == 3) {
    // 2.5D depth rim shimmer
    col *= 0.82 + 0.38 * depthVal;
  }

  col *= borderMask * reveal;
  outFrag = vec4(col, edge * borderMask * reveal);
}`;

    const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uThresh;
out vec4 outFrag;
void main() {
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float fi = float(i);
    float w = exp(-(fi * fi) / 6.0);
    vec3 s = texture(uTex, clamp(vUv + uStep * fi, 0.0, 1.0)).rgb;
    if (uThresh > 0.0) {
      float lum = dot(s, vec3(0.3, 0.59, 0.11));
      s *= smoothstep(uThresh, uThresh + 0.26, lum);
    }
    acc += s * w;
    wSum += w;
  }
  outFrag = vec4(acc / wSum, 1.0);
}`;

    // Dual Particle Shader:
    //   aStar.w > 0 -> Crisp 5x5 Halil-Colak cross sparkles twinkling along contours
    //   aStar.w < 0 -> Rising glowing firefly embers drifting gently upward off bright edges!
    const SPARK_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aStar; // u, v, phase, signedSpeed
uniform vec2 uOutSize;
uniform vec2 uPhotoSize;
uniform float uTime;
uniform float uDpr;
out float vLight;
out float vEmber;

void main() {
  float dstAspect = uOutSize.x / max(1.0, uOutSize.y);
  float srcAspect = uPhotoSize.x / max(1.0, uPhotoSize.y);
  vec2 box = dstAspect >= 1.15 ? vec2(0.68, 0.86) : vec2(0.90, 0.80);
  vec2 ctr = dstAspect >= 1.15 ? vec2(0.39, 0.50) : (dstAspect < 0.88 ? vec2(0.50, 0.46) : vec2(0.50, 0.50));

  vec2 rel = aStar.xy - 0.5;
  float corr = dstAspect / srcAspect;
  if (corr > 1.0) rel.x /= corr; else rel.y *= corr;
  vec2 pos = ctr + rel * box;

  float appear = smoothstep(0.35, 2.2, uTime);
  if (aStar.w >= 0.0) {
    vEmber = 0.0;
    pos.x += 0.008 * sin(uTime * 0.9 + aStar.z);
    pos.y += 0.010 * cos(uTime * 0.75 + aStar.z);
    vLight = appear * pow(0.5 + 0.5 * sin(uTime * aStar.w + aStar.z), 4.0);
    gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = (5.0 + 4.0 * step(0.72, fract(aStar.z))) * uDpr;
  } else {
    vEmber = 1.0;
    float spd = abs(aStar.w) * 0.16;
    float life = fract(uTime * spd + aStar.z / 6.28318);
    pos.y += life * 0.18;
    pos.x += 0.028 * sin(life * 7.0 + aStar.z) * life;
    vLight = appear * sin(life * 3.14159) * (1.0 - life * 0.45);
    gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = (3.5 + 3.5 * (1.0 - life)) * uDpr;
  }
}`;

    const SPARK_FS = `#version 300 es
precision highp float;
in float vLight;
in float vEmber;
uniform vec3 uNeonCol;
out vec4 outFrag;
void main() {
  if (vLight < 0.015) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (vEmber < 0.5) {
    float g = exp(-abs(q.x) * 6.5) * exp(-abs(q.y) * 1.35) + exp(-abs(q.y) * 6.5) * exp(-abs(q.x) * 1.35);
    if (g < 0.03) discard;
    outFrag = vec4(vec3(1.0, 0.96, 1.0) * g * vLight * 0.95, g);
  } else {
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    float g = exp(-r2 * 3.8);
    vec3 col = mix(uNeonCol, vec3(1.0, 0.94, 0.98), 0.55);
    outFrag = vec4(col * g * vLight * 0.88, g);
  }
}`;

    // Pass 4: Super-Resolution 2x2 Directional Edge Glyphs + 3 Surface Styles + Halil-Colak Warped FBM Silk Smoke + 3-Tier Bloom + Name
    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uAnimTex;
uniform sampler2D uAuxTex;
uniform sampler2D uGlowTight;
uniform sampler2D uGlowWide;
uniform sampler2D uSparkTex;
uniform sampler2D uAtlasTex;
uniform sampler2D uNameTex;
uniform vec2 uOutSize;
uniform vec2 uPhotoSize;
uniform ivec2 uGridSize;
uniform int uSurfaceMode; // 0 = Lilies Glyphs, 1 = Stardust Pearl Silk, 2 = Neon Contour Silk
uniform float uNumChars;
uniform int uBlankIdx;
uniform int uRampIdx[11];
uniform int uWordIdx[16];
uniform int uWordLen;
uniform int uEdgeIdx[13];
uniform float uTime;
uniform vec3 uNeonCol;
uniform float uHueShift;
out vec4 outFrag;

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  return 0.57 * vnoise(p) + 0.29 * vnoise(p * 2.03 + 1.7) + 0.14 * vnoise(p * 4.12 + 3.4);
}
float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  vec2 gridPos = vUv * vec2(uGridSize);
  ivec2 cell = clamp(ivec2(floor(gridPos)), ivec2(0), uGridSize - ivec2(1));
  vec2 cellSizeUv = 1.0 / vec2(uGridSize);
  vec2 cellBaseUv = vec2(cell) * cellSizeUv;
  vec2 subUv = fract(gridPos);

  // 2x2 super-sampled cell taps (exact LiliesShaders AUX_MERGE_FS directional contour fitting!)
  vec4 c00 = texture(uAnimTex, cellBaseUv + cellSizeUv * vec2(0.25, 0.25));
  vec4 c10 = texture(uAnimTex, cellBaseUv + cellSizeUv * vec2(0.75, 0.25));
  vec4 c01 = texture(uAnimTex, cellBaseUv + cellSizeUv * vec2(0.25, 0.75));
  vec4 c11 = texture(uAnimTex, cellBaseUv + cellSizeUv * vec2(0.75, 0.75));

  vec3 avgCol = 0.25 * (c00.rgb + c10.rgb + c01.rgb + c11.rgb);
  float avgEdge = 0.25 * (c00.a + c10.a + c01.a + c11.a);

  const vec3 LUMA = vec3(0.299, 0.587, 0.114);
  float l00 = dot(c00.rgb, LUMA);
  float l10 = dot(c10.rgb, LUMA);
  float l01 = dot(c01.rgb, LUMA);
  float l11 = dot(c11.rgb, LUMA);
  float hi = max(max(l00, l10), max(l01, l11));
  float lo = min(min(l00, l10), min(l01, l11));
  float diff = hi - lo;
  float luma = dot(avgCol, LUMA);

  // Hot incandescent white-tinted highlight core (the secret of Halil Colak's glowing silk!)
  vec3 hotCoreCol = mix(avgCol * 1.24, vec3(1.0, 0.97, 0.99), smoothstep(0.62, 0.98, luma) * 0.58);

  vec3 renderRGB = vec3(0.0);

  if (uSurfaceMode == 0) {
    // MODE 0: Glowing Lilies Super-Res Glyph & Directional Contour Engine
    if (hi >= 0.048) {
      int charIdx = uBlankIdx;
      vec3 foreCol = hotCoreCol * 1.16;
      vec3 backCol = avgCol * 0.20;

      if (diff > max(0.065, 0.24 * hi) || avgEdge > 0.20) {
        float denom = max(diff, 1e-4);
        float p00 = (l00 - lo) / denom;
        float p10 = (l10 - lo) / denom;
        float p01 = (l01 - lo) / denom;
        float p11 = (l11 - lo) / denom;
        float gx = (p10 + p11) - (p00 + p01);
        float gy = (p01 + p11) - (p00 + p10);
        float diag = (p11 + p00) - (p01 + p10);

        int eSlot = 12;
        if (abs(diag) > 0.68) {
          eSlot = diag > 0.0 ? 0 : 1;
        } else if (abs(gx) > 1.32 * abs(gy)) {
          eSlot = abs(gx) > 1.55 ? 2 : (gx > 0.0 ? 8 : 7);
        } else if (abs(gy) > 1.32 * abs(gx)) {
          eSlot = gy > 0.0 ? 5 : 4;
        } else if (abs(gx) > 0.42 && abs(gy) > 0.42) {
          eSlot = (gx * gy > 0.0) ? 0 : 1;
        } else {
          eSlot = gy >= 0.0 ? 11 : 9;
        }
        charIdx = uEdgeIdx[clamp(eSlot, 0, 12)];

        float w00 = p00 * p00, w10 = p10 * p10, w01 = p01 * p01, w11 = p11 * p11;
        vec3 frontPeak = (c00.rgb * w00 + c10.rgb * w10 + c01.rgb * w01 + c11.rgb * w11) / max(w00 + w10 + w01 + w11, 1e-4);
        foreCol = mix(frontPeak * 1.36, vec3(1.0, 0.97, 0.99), smoothstep(0.55, 0.95, hi) * 0.64);
        backCol = avgCol * 0.16;
      } else if (luma > 0.40) {
        int topDownRow = uGridSize.y - 1 - cell.y;
        int wCol = (cell.x + 5 * topDownRow) % max(uWordLen, 1);
        charIdx = uWordIdx[clamp(wCol, 0, 15)];
        backCol = avgCol * 0.22;
      } else {
        int sIdx = clamp(int(floor(pow(clamp(luma / 0.42, 0.0, 0.999), 0.85) * 11.0)), 0, 10);
        charIdx = uRampIdx[sIdx];
        backCol = avgCol * 0.16;
      }

      if (charIdx != uBlankIdx) {
        float u = (float(charIdx) + subUv.x) / uNumChars;
        float ink = smoothstep(0.16, 0.68, texture(uAtlasTex, vec2(u, subUv.y)).r);
        renderRGB = mix(backCol, foreCol, ink);
      } else {
        renderRGB = avgCol * 0.12;
      }
    }
  } else if (uSurfaceMode == 1) {
    // MODE 1: Stardust Pearl Silk (high-definition glowing pearls + continuous contour silk threads for portraits!)
    vec4 fineTap = texture(uAnimTex, vUv);
    float fineLuma = dot(fineTap.rgb, LUMA);
    if (hi >= 0.042 || fineLuma >= 0.042) {
      float d = length(subUv - 0.5);
      float rad = 0.18 + 0.40 * sqrt(clamp(luma, 0.0, 1.0));
      float pearl = smoothstep(rad + 0.08, rad - 0.12, d);
      float shadowClean = smoothstep(0.04, 0.22, luma);
      vec3 pearlRGB = mix(avgCol * 0.22 * shadowClean, hotCoreCol * 1.14, pearl * shadowClean);
      // Continuous glowing contour thread preserves fine eyes/petals/lips seamlessly!
      vec3 silkLine = mix(fineTap.rgb * 1.25, vec3(1.0, 0.96, 0.99), 0.45) * smoothstep(0.16, 0.62, fineTap.a);
      renderRGB = max(pearlRGB, silkLine);
    }
  } else {
    // MODE 2: Neon Contour Silk (electric holographic filament lines + delicate ASCII stardust shimmer!)
    vec4 fineTap = texture(uAnimTex, vUv);
    float fineEdge = fineTap.a;
    float fineLuma = dot(fineTap.rgb, LUMA);
    vec3 contourCol = mix(fineTap.rgb * 1.45, vec3(1.0, 0.96, 0.99), smoothstep(0.32, 0.88, fineEdge) * 0.68);
    vec3 filament = contourCol * pow(clamp(fineEdge * 1.35, 0.0, 1.0), 0.85);

    if (luma > 0.05) {
      int sIdx = clamp(int(floor(clamp(luma, 0.0, 0.999) * 9.0)), 0, 10);
      int charIdx = uRampIdx[sIdx];
      float u = (float(charIdx) + subUv.x) / uNumChars;
      float ink = smoothstep(0.18, 0.72, texture(uAtlasTex, vec2(u, subUv.y)).r);
      renderRGB = filament + avgCol * (0.14 + 0.52 * ink) * (1.0 - clamp(fineEdge, 0.0, 0.75));
    } else {
      renderRGB = filament + fineTap.rgb * fineLuma * 0.25;
    }
  }

  // Halil-Colak Warped Multi-Octave FBM Silk Smoke curling around the photo's aura envelope!
  float dstAspect = uOutSize.x / max(1.0, uOutSize.y);
  float srcAspect = uPhotoSize.x / max(1.0, uPhotoSize.y);
  vec2 box = dstAspect >= 1.15 ? vec2(0.68, 0.86) : vec2(0.90, 0.80);
  vec2 ctr = dstAspect >= 1.15 ? vec2(0.39, 0.50) : (dstAspect < 0.88 ? vec2(0.50, 0.46) : vec2(0.50, 0.50));
  vec2 rel = (vUv - ctr) / box;
  float corr = dstAspect / srcAspect;
  if (corr > 1.0) rel.x *= corr; else rel.y /= corr;
  vec2 auraUv = rel + 0.5;
  float inBox = smoothstep(-0.18, 0.08, auraUv.x) * smoothstep(1.18, 0.92, auraUv.x) *
                smoothstep(-0.18, 0.08, auraUv.y) * smoothstep(1.18, 0.92, auraUv.y);
  float auraEnv = texture(uAuxTex, clamp(auraUv, 0.0, 1.0)).a * inBox;

  float drift = uTime * 0.032;
  vec2 sp = vUv * vec2(dstAspect, 1.0) * 1.9;
  float w1 = fbm(sp + vec2(drift, -drift * 0.6));
  float w2 = fbm(sp + vec2(4.7 - drift * 0.5, 1.9 + drift));
  float n0 = fbm(sp * 1.25 + vec2(1.3 * w1, 1.1 * w2));
  float n1 = fbm(sp * 2.1 + vec2(1.4 * w2, -0.8 * w1));
  float wave = 0.5 + 0.5 * cos(n0 * 22.0 - 1.7);
  float veil = smoothstep(0.46, 0.96, wave);
  float wisp = (0.25 + 0.75 * veil) * spike10(0.5 + 0.5 * cos(n1 * 42.0));
  vec3 tint = shiftHue(uNeonCol, uHueShift);
  vec3 smoke = mix(tint * 0.75, vec3(1.0, 0.85, 0.95), min(0.55, wisp * 0.6)) *
               (0.11 * veil + 0.14 * wisp) * (0.18 + 1.15 * pow(auraEnv, 0.75));

  // Controlled multi-scale Neon Bloom: casts lush neon aura into obsidian void while preserving crisp character matrix inside highlights!
  vec3 glow = texture(uGlowTight, vUv).rgb * 0.25 + texture(uGlowWide, vUv).rgb * 0.32;
  vec3 spark = texture(uSparkTex, vUv).rgb;
  vec3 nameCol = texture(uNameTex, vUv).rgb;

  float fadeName = min(1.0, uTime / 1.5) * (0.86 + 0.14 * sin(uTime * 1.4));
  float occ = smoothstep(0.04, 0.26, max(luma, dot(renderRGB, LUMA)));

  vec3 bg = vec3(4.0, 2.0, 3.0) / 255.0 + smoke * (1.0 - occ * 0.55);
  vec3 bgAndGlow = bg + nameCol * fadeName * (1.0 - occ * 0.92) + glow;
  vec3 finalCol = max(bgAndGlow, renderRGB) + spark;
  finalCol = finalCol / (1.0 + finalCol * 0.14);
  outFrag = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}`;

    const animProg = link(QUAD_VS, ANIMATE_FS);
    const blurProg = link(QUAD_VS, BLUR_FS);
    const sparkProg = link(SPARK_VS, SPARK_FS);
    const finalProg = link(QUAD_VS, FINAL_FS);

    const animFBO = makeFBO(outW, outH);
    const gw = Math.max(140, Math.round(outW / 2));
    const gh = Math.max(140, Math.round(outH / 2));
    const glowTmp = makeFBO(gw, gh);
    const glowTight = makeFBO(gw, gh);
    const ww = Math.max(80, Math.round(outW / 4));
    const wh = Math.max(80, Math.round(outH / 4));
    const glowWideTmp = makeFBO(ww, wh);
    const glowWide = makeFBO(ww, wh);
    const sparkFBO = makeFBO(gw, gh);

    const quadVAO = gl.createVertexArray();
    const starVAO = gl.createVertexArray();
    gl.bindVertexArray(starVAO);
    const rng = createRng(75123);
    const anchors = photoFeat.anchors && photoFeat.anchors.length ? photoFeat.anchors : [];
    const starCount = Math.min(200, Math.max(64, anchors.length));
    const starArr = new Float32Array(starCount * 4);
    for (let i = 0; i < starCount; i++) {
      const a = anchors[i % Math.max(1, anchors.length)];
      starArr[i * 4] = a ? a.u : rng();
      starArr[i * 4 + 1] = a ? a.v : rng();
      starArr[i * 4 + 2] = rng() * Math.PI * 2;
      // Even indices = crisp 5x5 contour cross-sparkles (+speed); odd indices = rising firefly embers (-speed)!
      const spd = 1.5 + rng() * 2.2;
      starArr[i * 4 + 3] = i % 3 === 1 ? -(0.6 + rng() * 0.8) : spd;
    }
    const starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, starArr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const uA = {
      photo: gl.getUniformLocation(animProg, "uPhotoTex"),
      aux: gl.getUniformLocation(animProg, "uAuxTex"),
      outSz: gl.getUniformLocation(animProg, "uOutSize"),
      phSz: gl.getUniformLocation(animProg, "uPhotoSize"),
      motion: gl.getUniformLocation(animProg, "uMotion"),
      time: gl.getUniformLocation(animProg, "uTime"),
      hue: gl.getUniformLocation(animProg, "uHueShift"),
      ptr: gl.getUniformLocation(animProg, "uPointer"),
    };
    const uB = {
      tex: gl.getUniformLocation(blurProg, "uTex"),
      step: gl.getUniformLocation(blurProg, "uStep"),
      thresh: gl.getUniformLocation(blurProg, "uThresh"),
    };
    const uS = {
      outSz: gl.getUniformLocation(sparkProg, "uOutSize"),
      phSz: gl.getUniformLocation(sparkProg, "uPhotoSize"),
      time: gl.getUniformLocation(sparkProg, "uTime"),
      dpr: gl.getUniformLocation(sparkProg, "uDpr"),
      neon: gl.getUniformLocation(sparkProg, "uNeonCol"),
    };
    const uF = {
      anim: gl.getUniformLocation(finalProg, "uAnimTex"),
      aux: gl.getUniformLocation(finalProg, "uAuxTex"),
      glowTight: gl.getUniformLocation(finalProg, "uGlowTight"),
      glowWide: gl.getUniformLocation(finalProg, "uGlowWide"),
      spark: gl.getUniformLocation(finalProg, "uSparkTex"),
      atlas: gl.getUniformLocation(finalProg, "uAtlasTex"),
      name: gl.getUniformLocation(finalProg, "uNameTex"),
      outSz: gl.getUniformLocation(finalProg, "uOutSize"),
      phSz: gl.getUniformLocation(finalProg, "uPhotoSize"),
      grid: gl.getUniformLocation(finalProg, "uGridSize"),
      surf: gl.getUniformLocation(finalProg, "uSurfaceMode"),
      nChars: gl.getUniformLocation(finalProg, "uNumChars"),
      blank: gl.getUniformLocation(finalProg, "uBlankIdx"),
      ramp: gl.getUniformLocation(finalProg, "uRampIdx"),
      word: gl.getUniformLocation(finalProg, "uWordIdx"),
      wLen: gl.getUniformLocation(finalProg, "uWordLen"),
      edge: gl.getUniformLocation(finalProg, "uEdgeIdx"),
      time: gl.getUniformLocation(finalProg, "uTime"),
      neon: gl.getUniformLocation(finalProg, "uNeonCol"),
      hue: gl.getUniformLocation(finalProg, "uHueShift"),
    };

    function stepFrame(t) {
      const mScale = motionScale();
      // Keep the short reveal at normal pace, then calm ongoing motion.
      const mt = t < 3.4 ? t : 3.4 + (t - 3.4) * mScale;
      smoothPtrX += (targetPtrX - smoothPtrX) * 0.06;
      smoothPtrY += (targetPtrY - smoothPtrY) * 0.06;

      const [cols, rows] = computeGridForSurface(surfaceMode);

      // 1. Animate uploaded photo + caustics + parallax
      gl.bindFramebuffer(gl.FRAMEBUFFER, animFBO.fbo);
      gl.viewport(0, 0, outW, outH);
      gl.disable(gl.BLEND);
      gl.useProgram(animProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photoTex);
      gl.uniform1i(uA.photo, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, auxTex);
      gl.uniform1i(uA.aux, 1);
      gl.uniform2f(uA.outSz, outW, outH);
      gl.uniform2f(uA.phSz, photoFeat.width, photoFeat.height);
      gl.uniform1i(uA.motion, motionId);
      gl.uniform1f(uA.time, mt);
      gl.uniform1f(uA.hue, hueShift);
      gl.uniform2f(uA.ptr, smoothPtrX, smoothPtrY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. Two-tier Multi-Scale Neon Bloom Pyramid (glowTight + glowWide)
      gl.useProgram(blurProg);
      gl.activeTexture(gl.TEXTURE0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, glowTmp.fbo);
      gl.viewport(0, 0, gw, gh);
      gl.bindTexture(gl.TEXTURE_2D, animFBO.tex);
      gl.uniform1i(uB.tex, 0);
      gl.uniform2f(uB.step, 1.8 / gw, 0);
      gl.uniform1f(uB.thresh, 0.16);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, glowTight.fbo);
      gl.bindTexture(gl.TEXTURE_2D, glowTmp.tex);
      gl.uniform2f(uB.step, 0, 1.8 / gh);
      gl.uniform1f(uB.thresh, 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, glowWideTmp.fbo);
      gl.viewport(0, 0, ww, wh);
      gl.bindTexture(gl.TEXTURE_2D, glowTight.tex);
      gl.uniform2f(uB.step, 3.8 / ww, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, glowWide.fbo);
      gl.bindTexture(gl.TEXTURE_2D, glowWideTmp.tex);
      gl.uniform2f(uB.step, 0, 3.8 / wh);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 3. Crisp Contour Sparkles & Rising Firefly Embers
      gl.bindFramebuffer(gl.FRAMEBUFFER, sparkFBO.fbo);
      gl.viewport(0, 0, gw, gh);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(sparkProg);
      gl.bindVertexArray(starVAO);
      gl.uniform2f(uS.outSz, outW, outH);
      gl.uniform2f(uS.phSz, photoFeat.width, photoFeat.height);
      gl.uniform1f(uS.time, mt);
      gl.uniform1f(uS.dpr, dpr);
      gl.uniform3f(uS.neon, photoFeat.domNeon[0], photoFeat.domNeon[1], photoFeat.domNeon[2]);
      gl.drawArrays(gl.POINTS, 0, starCount);
      gl.disable(gl.BLEND);

      // 4. Final Super-Res Glyphs / Stardust / Neon Silk Composite
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, outW, outH);
      gl.useProgram(finalProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, animFBO.tex);
      gl.uniform1i(uF.anim, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, auxTex);
      gl.uniform1i(uF.aux, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, glowTight.tex);
      gl.uniform1i(uF.glowTight, 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, glowWide.tex);
      gl.uniform1i(uF.glowWide, 3);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, sparkFBO.tex);
      gl.uniform1i(uF.spark, 4);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(uF.atlas, 5);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(uF.name, 6);

      gl.uniform2f(uF.outSz, outW, outH);
      gl.uniform2f(uF.phSz, photoFeat.width, photoFeat.height);
      gl.uniform2i(uF.grid, cols, rows);
      gl.uniform1i(uF.surf, surfaceMode);
      gl.uniform1f(uF.nChars, charList.length);
      gl.uniform1i(uF.blank, blankIdx);
      gl.uniform1iv(uF.ramp, rampIdx);
      gl.uniform1iv(uF.word, wordIdx);
      gl.uniform1i(uF.wLen, Math.min(16, cleanWord.length));
      gl.uniform1iv(uF.edge, edgeIdx);
      gl.uniform1f(uF.time, mt);
      gl.uniform3f(uF.neon, photoFeat.domNeon[0], photoFeat.domNeon[1], photoFeat.domNeon[2]);
      gl.uniform1f(uF.hue, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const reveal = Math.min(1, t / 2.9);
      return {
        bloomPct: Math.round(reveal * 100),
        lettersCount: cols * rows,
      };
    }

    function toggleSurfaceStyle() {
      surfaceMode = (surfaceMode + 1) % SURFACE_NAMES.length;
      return SURFACE_NAMES[surfaceMode];
    }

    function destroy() {
      window.removeEventListener("pointermove", onPointerMove);
      for (const f of [animFBO, glowTmp, glowTight, glowWideTmp, glowWide, sparkFBO]) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
      }
      gl.deleteTexture(atlasTex);
      gl.deleteTexture(photoTex);
      gl.deleteTexture(auxTex);
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(quadVAO);
      gl.deleteVertexArray(starVAO);
      gl.deleteBuffer(starBuf);
    }

    return {
      mode: "webgl2-photo",
      width: outW,
      height: outH,
      stepFrame,
      toggleSurfaceStyle,
      getSurfaceStyle: () => SURFACE_NAMES[surfaceMode],
      destroy,
    };
  }

  window.PhotoEngineGL = {
    generateSampleCanvas,
    loadImageFromBlobOrUrl,
    encodeCompactShareDataUrl,
    analyzePhotoFeatures,
    createPhotoSimulation,
  };
})();
