/*
 * Clean-Room 2D Canvas CPU Fallback Simulation for Environments Without WebGL2
 * Copyright (c) 2026 Soulaimane Ben Louaret — MIT License
 * Reuses window.LiliesData math/RNG helpers and renders blooming ASCII lilies in 2D.
 */
(() => {
  "use strict";

  const BACKGROUND = "rgb(4, 2, 3)";

  function createLiliesSimulation(viewportW, viewportH) {
    const D = window.LiliesData;
    const aspect = Math.max(0.42, viewportW / Math.max(1, viewportH));
    const cellW = 7;
    const cellH = 11;
    const cols = Math.max(72, Math.min(180, Math.floor(viewportW / cellW)));
    const rows = Math.max(54, Math.min(120, Math.floor(viewportH / cellH)));
    const width = cols * cellW;
    const height = rows * cellH;

    const charCanvas = document.createElement("canvas");
    charCanvas.width = width;
    charCanvas.height = height;
    const charCtx = charCanvas.getContext("2d", { alpha: true });

    const glowSmallCanvas = document.createElement("canvas");
    glowSmallCanvas.width = cols;
    glowSmallCanvas.height = rows;
    const glowSmallCtx = glowSmallCanvas.getContext("2d", { alpha: false });

    const ramp = D ? D.RAMPS[0] : " .,:;~+*#";
    const clamp = D ? D.clamp : (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
    const easeOut = D ? D.easeOutCubic : (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
    const TAU = Math.PI * 2;
    const sparkles = Array.from({ length: 48 }, (_, i) => ({
      x: 0.15 + 0.70 * ((i * 73) % 97) / 97,
      y: 0.15 + 0.72 * ((i * 41) % 89) / 89,
      phase: i * 1.37,
      speed: 1.4 + (i % 5) * 0.4,
    }));

    function drawFlower(ctx, cx, cy, scale, bloom, swayX, phase) {
      ctx.save();
      ctx.translate(cx + swayX, cy);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * TAU - Math.PI * 0.5 + 0.08 * Math.sin(phase);
        const reach = scale * (0.28 + 0.72 * bloom) * (k % 2 === 0 ? 1.0 : 0.88);
        const w = scale * (0.14 + 0.14 * bloom);
        ctx.save();
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(0, 0, reach, 0);
        grad.addColorStop(0.0, "#fff0e8");
        grad.addColorStop(0.45, "#f262a2");
        grad.addColorStop(0.88, "#d02e7c");
        grad.addColorStop(1.0, "#ffe4f2");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(reach * 0.52, -w, reach, 0);
        ctx.quadraticCurveTo(reach * 0.52, w, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    const workCanvas = document.createElement("canvas");
    workCanvas.width = cols;
    workCanvas.height = rows;
    const wCtx = workCanvas.getContext("2d", { willReadFrequently: true });

    function stepFrame(t) {
      const b0 = t < 4.5 ? easeOut(t / 4.5) : 0.96 + 0.04 * Math.cos((t - 4.5) * 1.1);
      const b1 = t < 5.0 ? easeOut((t - 0.6) / 4.4) : 0.96 + 0.04 * Math.cos((t - 5.0) * 1.1 + 1.0);
      const sway = Math.sin(t * 0.85) * cols * 0.015;

      wCtx.fillStyle = "#000";
      wCtx.fillRect(0, 0, cols, rows);

      // Stems
      wCtx.strokeStyle = "#9ed688";
      wCtx.lineWidth = Math.max(1.2, cols * 0.01);
      wCtx.beginPath();
      wCtx.moveTo(cols * 0.52, rows * 0.98);
      wCtx.quadraticCurveTo(cols * 0.50 + sway * 0.4, rows * 0.68, cols * 0.50 + sway, rows * 0.34);
      wCtx.moveTo(cols * 0.52, rows * 0.98);
      wCtx.quadraticCurveTo(cols * 0.44 + sway * 0.4, rows * 0.78, cols * 0.38 + sway, rows * 0.58);
      wCtx.stroke();

      const flowerScale = Math.min(cols, rows * aspect) * 0.25;
      drawFlower(wCtx, cols * 0.50, rows * 0.34, flowerScale, b0, sway, t * 0.7);
      drawFlower(wCtx, cols * 0.38, rows * 0.58, flowerScale * 0.88, b1, sway * 0.8, t * 0.7 + 1.1);

      const pixels = wCtx.getImageData(0, 0, cols, rows).data;
      glowSmallCtx.drawImage(workCanvas, 0, 0);

      charCtx.clearRect(0, 0, width, height);
      charCtx.font = `bold ${cellH - 1}px "JetBrains Mono", monospace`;
      charCtx.textAlign = "center";
      charCtx.textBaseline = "middle";

      let lettersCount = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          const cr = pixels[i];
          const cg = pixels[i + 1];
          const cb = pixels[i + 2];
          const luma = cr * 0.3 + cg * 0.59 + cb * 0.11;
          if (luma < 14) continue;
          const ch = ramp[Math.min(ramp.length - 1, Math.floor((luma / 255) * ramp.length))];
          if (ch === " ") continue;
          lettersCount++;
          charCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
          charCtx.fillText(ch, c * cellW + cellW * 0.5, r * cellH + cellH * 0.54);
        }
      }

      for (const sp of sparkles) {
        const pulse = 0.5 + 0.5 * Math.sin(t * sp.speed + sp.phase);
        if (pulse < 0.78) continue;
        charCtx.fillStyle = `rgba(255,244,252,${((pulse - 0.78) * 4.2).toFixed(2)})`;
        charCtx.fillText("+", sp.x * width, sp.y * height);
        lettersCount++;
      }

      return {
        bloomPct: Math.round(((b0 + b1) * 0.5) * 100),
        lettersCount,
      };
    }

    return {
      width,
      height,
      background: BACKGROUND,
      glowSmallCanvas,
      charCanvas,
      stepFrame,
    };
  }

  window.GlowingLilies = {
    createLiliesSimulation,
  };
})();
