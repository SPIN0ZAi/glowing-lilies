/*
 * NOTICE (Phase 0 License Audit — Pending Author Permission / Clean-Room Replacement):
 * 2D Canvas CPU fallback ported from "Glowing Lilies" (glowing_lilies.py)
 * by Halil Çolak (@diamondart.dev): https://halilcolak.com/en/kaynak-kodlar/isiyan-lilyum
 * Upstream copyright notice: © 2027 Halil Çolak. All rights reserved. (No OSI open-source license published.)
 * See THIRD_PARTY_NOTICES.md and docs/licensing/PERMISSION_REQUESTS.md.
 */
(() => {
  "use strict";

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const motionScale = () => (reduceQuery && reduceQuery.matches ? 0.15 : 1.0);

  const BACKGROUND = [4, 2, 3];
  const SEED = 11;

  // x, y, z, axis, size, spin, nod(deg), shine, glow, antherIdx, stamenAxis
  const LILIES = [
    [0.53, 0.59, 0.00, [0.03, 0.62, 0.78], 0.52, 8.0, -0.373, 0.9943, 1.0465, 0, [0.03, 0.74, 0.67]],
    [0.29, 1.13, 0.06, [-0.50, 0.42, 0.75], 0.49, 22.0, -1.732, 0.9218, 0.9738, 1, [-0.40, 0.55, 0.73]],
  ];

  const PETAL_WIDTH = 0.31;
  const SEPAL_WIDTH = 0.23;
  const PETAL_STEPS = [64, 22];
  const CURVE_STEPS = 120;
  const CLOSED_PROFILE = [24.0, 14.0, 4.0, -4.0, -10.0, -15.0];
  const PETAL_PROFILE = [
    [24.0, 42.87, 61.74, 80.69, 101.64, 126.47],
    [27.85, 48.65, 67.52, 88.39, 111.26, 136.1],
  ];
  const PETAL_SPREAD = 0.983;
  const STAMEN_SCALE = 0.9756;
  const PETAL_CUP = 0.17;
  const PETAL_RUFFLE = 0.05;
  const FILAMENT_REACH = 0.70;
  const FILAMENT_SPREAD = 0.24;
  const PISTIL_REACH = 0.84;
  const ANTHER_LENGTH = 0.13;
  const ANTHER_RADIUS = 0.016;
  const ANTHER_BLEND = 0.9;
  const ANTHER_LIFT = 0.6;

  const BUD_BASE = [0.69, 1.31, 0.03];
  const BUD_AXIS = [0.36, 0.90, 0.25];
  const BUD_LENGTH = 0.56;
  const BUD_RADIUS = 0.098;
  const BUD_TWIST = 50.0;
  const BUD_NOD = -1.903;
  const BUD_GLOW = 0.9239;

  const STEMS = [
    [[[0.54, 0.66], [0.56, 0.98], [0.60, 1.38], [0.61, 1.84]], 0.010],
    [[[0.33, 1.17], [0.44, 1.36], [0.56, 1.58], [0.59, 1.84]], 0.009],
    [[[0.69, 1.31], [0.68, 1.47], [0.65, 1.64], [0.62, 1.84]], 0.008],
  ];
  const STEM_DEPTH = -0.04;

  const LEAVES = [
    [[[0.55, 0.84], [0.68, 0.76], [0.82, 0.71], [0.95, 0.62]], 0.034, 60.0, -0.02],
    [[[0.58, 1.34], [0.72, 1.24], [0.85, 1.16], [0.97, 1.03]], 0.030, -50.0, 0.02],
    [[[0.56, 1.50], [0.43, 1.43], [0.30, 1.37], [0.17, 1.24]], 0.030, 40.0, 0.03],
    [[[0.60, 1.64], [0.68, 1.50], [0.78, 1.42], [0.90, 1.36]], 0.024, -30.0, 0.04],
  ];
  const LEAF_FOLD = 0.25;
  const FIBERS = 75;
  const FIBER_ROOT = [0.60, 1.84];
  const FIBER_TARGETS = [
    [0.53, 0.64], [0.33, 1.17], [0.69, 1.31], [0.93, 0.63], [0.96, 1.04], [0.12, 1.30],
    [0.10, 0.92], [0.88, 0.90], [0.42, 0.82], [0.82, 1.38], [0.58, 0.75], [0.45, 1.05],
    [0.25, 1.42], [0.75, 1.02],
  ];
  const FIBER_WIDTH = 0.0055;

  const SWAY = 4.949;
  const ROLL = 0.6046;
  const CAUSTIC = 1.3;
  const CAUSTIC_SHARPNESS = 10;
  const CAUSTIC_ANGLE = 1.7136;
  const SPARKLES = 220;
  const GLITTER = 110;
  const GLITTER_SPREAD = 0.30;
  const SPARK_ARM = 0.7;

  const SMOKE_LIGHT = 390.0;
  const SMOKE_LINES = [4, 12];
  const SMOKE_SHARPNESS = 10;
  const SMOKE_ANGLE = 1.7136;
  const SMOKE_VEIL = 0.45;
  const SMOKE_EDGE = 0.9;
  const SMOKE_WISP = 0.8;
  const SMOKE_HAZE = 0.03;
  const SMOKE_COVER = [0.18, 0.58];
  const SMOKE_REACH = 0.14;
  const SMOKE_AURA = 1.7;
  const SMOKE_TOP = 0.36;

  const LINE_HEIGHT = 0.95;
  const CELL_FILL = 0.45;
  const SMOOTHING = 0.6;
  const BRIGHTNESS = 1.12;
  const CHAR_GAIN = 1.0;
  const EXPOSURE = 1.0;
  const WHITE_POINT = [520.0, 1800.0];
  const NEON_SHARE = 0.45;
  const GLOW_GAINS = [0.42, 0.38, 0.24];

  const PETAL_PINK = [242, 98, 162];
  const PETAL_DEEP = [208, 46, 124];
  const PETAL_RIM = [255, 228, 242];
  const PETAL_MIDRIB = [255, 196, 218];
  const PETAL_THROAT = [255, 232, 224];
  const PETAL_LIGHT = 0.53;
  const RIM_LIGHT = 1.0;
  const MIDRIB_LIGHT = 0.5;
  const THROAT_LIGHT = 0.30;
  const VEINS = 7;
  const VEIN_LIGHT = 0.45;

  const BUD_PINK = [238, 120, 164];
  const BUD_DEEP = [214, 74, 136];
  const BUD_LIGHT = 0.65;
  const SEAM_LIGHT = 1.4;
  const STEM_COLOR = [186, 228, 160];
  const STEM_LIGHT = 0.45;
  const LEAF_COLOR = [160, 214, 146];
  const LEAF_RIM = [236, 255, 224];
  const LEAF_LIGHT = 0.60;
  const FIBER_COLORS = [
    [214, 240, 180],
    [255, 238, 204],
    [255, 214, 168],
    [255, 192, 212],
  ];
  const FIBER_CHANCE = [0.35, 0.30, 0.20, 0.15];
  const FIBER_LIGHT = 1.1;

  const FILAMENT_COLOR = [255, 230, 222];
  const PISTIL_COLOR = [252, 238, 220];
  const FILAMENT_LIGHT = 2.4;
  const STIGMA_COLOR = [246, 214, 206];
  const ANTHER_COLORS = [
    [[104, 20, 50], [178, 52, 88]],
    [[150, 78, 34], [232, 150, 72]],
  ];

  const SMOKE_COPPER = [218, 110, 132];
  const SMOKE_ROSE = [240, 136, 182];
  const SMOKE_CREST = [255, 214, 232];
  const SPARK_COLOR = [255, 250, 255];
  const NEON_GLOW = [255, 105, 170];
  const KIND_GLOW = [0.22, 0.65, 0.50, 0.55, 0.45, 0.20, 2.2, 0.5];

  const SMOKE_M = 0, PETAL_M = 1, GREEN_M = 2, FILAMENT_M = 3, ANTHER_M = 4, STIGMA_M = 5, SPARK_M = 6, PISTIL_M = 7;
  const RAMPS = [" .,:;~", ".,:;+*#", ".,:;+*", ".:+*", ".:;+*", ".:+*", ".+*", "=+*"];
  const LUMA = [0.30, 0.59, 0.11];
  const TAU = Math.PI * 2;
  const ORIGIN_X = 0.52;
  const ORIGIN_Y = 0.96;

  const LIGHT_RAW = [-0.30, 0.60, 0.74];
  const LIGHT_NORM = Math.hypot(...LIGHT_RAW);
  const LIGHT_DIR = LIGHT_RAW.map((v) => v / LIGHT_NORM);

  function makeRng(seed) {
    let a = seed >>> 0;
    function random() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      random,
      uniform(lo, hi) {
        return lo + (hi - lo) * random();
      },
      normal(mean = 0, std = 1) {
        const u1 = Math.max(1e-7, random());
        const u2 = random();
        return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
      },
      choice(probs) {
        const r = random();
        let acc = 0;
        for (let i = 0; i < probs.length; i++) {
          acc += probs[i];
          if (r <= acc) return i;
        }
        return probs.length - 1;
      },
      int(lo, hi) {
        return lo + Math.floor(random() * (hi - lo));
      },
    };
  }

  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(x) {
    const t = clamp(x, 0, 1);
    const inv = 1 - t;
    return 1 - inv * inv * inv;
  }

  function spike(x, power) {
    let res = 1;
    let base = x;
    let p = power;
    while (p > 0) {
      if (p & 1) res *= base;
      p >>= 1;
      if (p > 0) base *= base;
    }
    return res;
  }

  function normalize3(x, y, z) {
    const len = Math.max(Math.hypot(x, y, z), 1e-9);
    return [x / len, y / len, z / len];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function world(x, y, z = 0) {
    return [x - ORIGIN_X, ORIGIN_Y - y, z];
  }

  function rotation(axis, angle) {
    const [x, y, z] = normalize3(axis[0], axis[1], axis[2]);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const k = 1 - c;
    return [
      c + x * x * k, x * y * k - z * s, x * z * k + y * s,
      y * x * k + z * s, c + y * y * k, y * z * k - x * s,
      z * x * k - y * s, z * y * k + x * s, c + z * z * k,
    ];
  }

  function mulMat3Flat(a, b, out) {
    for (let i = 0; i < 3; i++) {
      const i3 = i * 3;
      const a0 = a[i3], a1 = a[i3 + 1], a2 = a[i3 + 2];
      out[i3] = a0 * b[0] + a1 * b[3] + a2 * b[6];
      out[i3 + 1] = a0 * b[1] + a1 * b[4] + a2 * b[7];
      out[i3 + 2] = a0 * b[2] + a1 * b[5] + a2 * b[8];
    }
    return out;
  }

  function transpose3Flat(m) {
    return [
      m[0], m[3], m[6],
      m[1], m[4], m[7],
      m[2], m[5], m[8],
    ];
  }

  function vecMulMat(v, m) {
    return [
      v[0] * m[0] + v[1] * m[3] + v[2] * m[6],
      v[0] * m[1] + v[1] * m[4] + v[2] * m[7],
      v[0] * m[2] + v[1] * m[5] + v[2] * m[8],
    ];
  }

  function flowerFrame(axis, spin) {
    const ax = normalize3(axis[0], axis[1], axis[2]);
    const cr = cross3(ax, [0, 0, 1]);
    const side = normalize3(cr[0], cr[1], cr[2]);
    const front = cross3(side, ax);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    return [
      c * side[0] + s * front[0], c * side[1] + s * front[1], c * side[2] + s * front[2],
      ax[0], ax[1], ax[2],
      c * front[0] - s * side[0], c * front[1] - s * side[1], c * front[2] - s * side[2],
    ];
  }

  function valueNoise(x, y, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smoothstep(0, 1, x - xi);
    const fy = smoothstep(0, 1, y - yi);
    function corner(i, j) {
      const h = Math.sin((xi + i) * 127.1 + (yi + j) * 311.7 + seed * 74.7) * 43758.5453;
      return h - Math.floor(h);
    }
    const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * fx;
    const bot = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * fx;
    return top + (bot - top) * fy;
  }

  function fbm(x, y, octaves, seed) {
    let total = 0;
    let amp = 0.5;
    let norm = 0;
    let cx = x;
    let cy = y;
    for (let k = 0; k < octaves; k++) {
      total += amp * valueNoise(cx, cy, seed + k);
      norm += amp;
      cx = cx * 2.03 + 1.7;
      cy = cy * 2.03 + 9.2;
      amp *= 0.5;
    }
    return total / norm;
  }

  function bezier(points, n) {
    const out = new Float32Array(n * 3);
    const p0 = points[0], p1 = points[1], p2 = points[2], p3 = points[3];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      const u = 1 - t;
      const w0 = u * u * u;
      const w1 = 3 * u * u * t;
      const w2 = 3 * u * t * t;
      const w3 = t * t * t;
      out[i * 3] = w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0];
      out[i * 3 + 1] = w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1];
      out[i * 3 + 2] = w0 * p0[2] + w1 * p1[2] + w2 * p2[2] + w3 * p3[2];
    }
    return out;
  }

  function gradientPath(path, n) {
    const grad = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const i0 = i === 0 ? 0 : i - 1;
      const i1 = i === n - 1 ? n - 1 : i + 1;
      const scale = i === 0 || i === n - 1 ? 1.0 : 0.5;
      grad[i * 3] = (path[i1 * 3] - path[i0 * 3]) * scale;
      grad[i * 3 + 1] = (path[i1 * 3 + 1] - path[i0 * 3 + 1]) * scale;
      grad[i * 3 + 2] = (path[i1 * 3 + 2] - path[i0 * 3 + 2]) * scale;
    }
    return grad;
  }

  function sheetArea(grid, rows, cols) {
    const area = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const r0 = r === 0 ? 0 : r - 1;
      const r1 = r === rows - 1 ? rows - 1 : r + 1;
      const rs = r === 0 || r === rows - 1 ? 1.0 : 0.5;
      for (let c = 0; c < cols; c++) {
        const c0 = c === 0 ? 0 : c - 1;
        const c1 = c === cols - 1 ? cols - 1 : c + 1;
        const cs = c === 0 || c === cols - 1 ? 1.0 : 0.5;
        const idxR0 = (r0 * cols + c) * 3;
        const idxR1 = (r1 * cols + c) * 3;
        const idxC0 = (r * cols + c0) * 3;
        const idxC1 = (r * cols + c1) * 3;
        const dux = (grid[idxR1] - grid[idxR0]) * rs;
        const duy = (grid[idxR1 + 1] - grid[idxR0 + 1]) * rs;
        const duz = (grid[idxR1 + 2] - grid[idxR0 + 2]) * rs;
        const dvx = (grid[idxC1] - grid[idxC0]) * cs;
        const dvy = (grid[idxC1 + 1] - grid[idxC0 + 1]) * cs;
        const dvz = (grid[idxC1 + 2] - grid[idxC0 + 2]) * cs;
        const cx = duy * dvz - duz * dvy;
        const cy = duz * dvx - dux * dvz;
        const cz = dux * dvy - duy * dvx;
        area[r * cols + c] = Math.hypot(cx, cy, cz);
      }
    }
    return area;
  }

  function buildTube(path, n, radiusArr, around) {
    const grad = gradientPath(path, n);
    const total = n * around;
    const pos = new Float32Array(total * 3);
    const nrm = new Float32Array(total * 3);
    const area = new Float32Array(total);
    for (let i = 0; i < n; i++) {
      const [tx, ty, tz] = normalize3(grad[i * 3], grad[i * 3 + 1], grad[i * 3 + 2]);
      const ref = Math.abs(tz) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      const sc = cross3([tx, ty, tz], ref);
      const side = normalize3(sc[0], sc[1], sc[2]);
      const up = cross3([tx, ty, tz], side);
      const r = typeof radiusArr === "number" ? radiusArr : radiusArr[i];
      const seg = Math.hypot(grad[i * 3], grad[i * 3 + 1], grad[i * 3 + 2]);
      const aVal = (seg * r * TAU) / around;
      for (let j = 0; j < around; j++) {
        const ang = (TAU * j) / around;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const nx = ca * side[0] + sa * up[0];
        const ny = ca * side[1] + sa * up[1];
        const nz = ca * side[2] + sa * up[2];
        const idx = i * around + j;
        nrm[idx * 3] = nx;
        nrm[idx * 3 + 1] = ny;
        nrm[idx * 3 + 2] = nz;
        pos[idx * 3] = path[i * 3] + r * nx;
        pos[idx * 3 + 1] = path[i * 3 + 1] + r * ny;
        pos[idx * 3 + 2] = path[i * 3 + 2] + r * nz;
        area[idx] = aVal;
      }
    }
    return { pos, nrm, area };
  }

  function mixRgb(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }

  function petalColor(s, v) {
    const a = Math.abs(v);
    const deep = Math.exp(-(((a - 0.45) / 0.26) ** 2)) * smoothstep(0.12, 0.45, s) * smoothstep(1.0, 0.65, s);
    let c = mixRgb(PETAL_PINK, PETAL_DEEP, 0.75 * deep);
    const midrib = Math.exp(-((v / 0.07) ** 2)) * smoothstep(0.95, 0.30, s);
    const throat = smoothstep(0.30, 0.04, s);
    const rim = Math.max(smoothstep(0.93, 1.0, a), smoothstep(0.96, 1.0, s));
    const sgn = v > 0 ? 1 : v < 0 ? -1 : 0;
    const vein = spike(0.5 + 0.5 * Math.cos(Math.PI * VEINS * v + 2.5 * s * sgn), 12)
      * smoothstep(0.08, 0.30, s) * smoothstep(0.98, 0.70, s);
    c = mixRgb(c, PETAL_MIDRIB, Math.max(0.6 * midrib, 0.7 * vein));
    c = mixRgb(c, PETAL_THROAT, throat);
    c = mixRgb(c, PETAL_RIM, rim);
    const light = PETAL_LIGHT * (0.75 + 0.5 * smoothstep(0.2, 0.9, a))
      + RIM_LIGHT * rim + MIDRIB_LIGHT * midrib + THROAT_LIGHT * throat + VEIN_LIGHT * vein;
    return [c[0] * light, c[1] * light, c[2] * light];
  }

  function boxBlurInto(src, tmp, dst, rows, cols, channels, radius) {
    const denom = 2 * radius + 1;
    // Horizontal: src -> tmp
    for (let r = 0; r < rows; r++) {
      const rowOff = r * cols;
      for (let ch = 0; ch < channels; ch++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          if (k >= 0 && k < cols) sum += src[(rowOff + k) * channels + ch];
        }
        for (let c = 0; c < cols; c++) {
          tmp[(rowOff + c) * channels + ch] = sum / denom;
          const rem = c - radius;
          const add = c + radius + 1;
          if (rem >= 0) sum -= src[(rowOff + rem) * channels + ch];
          if (add < cols) sum += src[(rowOff + add) * channels + ch];
        }
      }
    }
    // Vertical: tmp -> dst
    for (let c = 0; c < cols; c++) {
      for (let ch = 0; ch < channels; ch++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          if (k >= 0 && k < rows) sum += tmp[(k * cols + c) * channels + ch];
        }
        for (let r = 0; r < rows; r++) {
          dst[(r * cols + c) * channels + ch] = sum / denom;
          const rem = r - radius;
          const add = r + radius + 1;
          if (rem >= 0) sum -= tmp[(rem * cols + c) * channels + ch];
          if (add < rows) sum += tmp[(add * cols + c) * channels + ch];
        }
      }
    }
  }

  function computeCurvesForBloom(bloom, outSin, outCos, outR, outH) {
    const knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const stepLen = 1.0 / CURVE_STEPS;
    for (let kind = 0; kind < 2; kind++) {
      const opened = PETAL_PROFILE[kind];
      let rAcc = 0.05;
      let hAcc = 0.0;
      for (let i = 0; i <= CURVE_STEPS; i++) {
        const s = i / CURVE_STEPS;
        let degClose = CLOSED_PROFILE[5];
        let degOpen = opened[5];
        for (let k = 0; k < 5; k++) {
          if (s <= knots[k + 1]) {
            const t = (s - knots[k]) / (knots[k + 1] - knots[k]);
            degClose = CLOSED_PROFILE[k] + (CLOSED_PROFILE[k + 1] - CLOSED_PROFILE[k]) * t;
            degOpen = opened[k] + (opened[k + 1] - opened[k]) * t;
            break;
          }
        }
        const th = ((degClose + (degOpen - degClose) * bloom) * Math.PI) / 180;
        const sn = Math.sin(th);
        const cs = Math.cos(th);
        rAcc += sn * stepLen;
        hAcc += cs * stepLen;
        const idx = kind * (CURVE_STEPS + 1) + i;
        outSin[idx] = sn;
        outCos[idx] = cs;
        outR[idx] = rAcc;
        outH[idx] = hAcc;
      }
    }
  }

  function buildLily(spec, rng) {
    const [x, y, z, axis, size, spin, nod, shine, glow, antherIdx, stamenAxis] = spec;
    const steps0 = PETAL_STEPS[0];
    const steps1 = PETAL_STEPS[1];
    const center = world(x, y, z);
    const frame = flowerFrame(axis, (spin * Math.PI) / 180);
    const antherDark = ANTHER_COLORS[antherIdx][0];
    const antherBright = ANTHER_COLORS[antherIdx][1];
    const lean = rng.uniform(0, TAU);
    const nodMat = rotation([Math.cos(lean), 0, Math.sin(lean)], (nod * Math.PI) / 180);

    // Reference open curves for computing base area
    const refSin = new Float32Array(2 * (CURVE_STEPS + 1));
    const refCos = new Float32Array(2 * (CURVE_STEPS + 1));
    const refR = new Float32Array(2 * (CURVE_STEPS + 1));
    const refH = new Float32Array(2 * (CURVE_STEPS + 1));
    computeCurvesForBloom(1.0, refSin, refCos, refR, refH);

    const perPetal = steps0 * steps1;
    const totalPts = 6 * perPetal;
    const pKind = new Uint8Array(totalPts);
    const pStep = new Uint16Array(totalPts);
    const pCosPhi = new Float32Array(totalPts);
    const pSinPhi = new Float32Array(totalPts);
    const pAcross = new Float32Array(totalPts);
    const pLift = new Float32Array(totalPts);
    const pShimmer = new Float32Array(totalPts);
    const pColor = new Float32Array(totalPts * 3);
    const pArea = new Float32Array(totalPts);

    for (let k = 0; k < 6; k++) {
      const kind = k % 2;
      const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
      const waveShift = rng.uniform(0, TAU);
      const phi = (TAU * k) / 6 + rng.uniform(-0.06, 0.06);
      const cPhi = Math.cos(phi);
      const sPhi = Math.sin(phi);
      const refGrid = new Float32Array(perPetal * 3);

      for (let i = 0; i < steps0; i++) {
        const s = steps0 > 1 ? i / (steps0 - 1) : 0;
        const stepIdx = Math.round(s * CURVE_STEPS);
        const key = kind * (CURVE_STEPS + 1) + stepIdx;
        const sn = refSin[key];
        const cs = refCos[key];
        const radBase = refR[key];
        const hBase = refH[key];
        const shape = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * s, 0.95)), 0), 0.80);

        for (let j = 0; j < steps1; j++) {
          const v = steps1 > 1 ? -1 + (2 * j) / (steps1 - 1) : 0;
          const sgn = v > 0 ? 1 : v < 0 ? -1 : 0;
          const wave = 17 * s + waveShift + 1.2 * sgn;
          let lift = (PETAL_CUP * v * v - 0.055 * Math.exp(-((v / 0.16) ** 2))) * shape * width / 0.29;
          lift += PETAL_RUFFLE * Math.sin(wave) * Math.pow(Math.abs(v), 2.5) * shape;
          const shimmer = fbm(s * 5.0 + 3.1 * k, v * 2.2 + 7.0 * k, 3, 50 + k);
          const pc = petalColor(s, v);

          const pIdx = i * steps1 + j;
          const gIdx = k * perPetal + pIdx;
          pKind[gIdx] = kind;
          pStep[gIdx] = stepIdx;
          pCosPhi[gIdx] = cPhi;
          pSinPhi[gIdx] = sPhi;
          const across = v * shape * width * PETAL_SPREAD;
          pAcross[gIdx] = across;
          pLift[gIdx] = lift;
          pShimmer[gIdx] = shimmer;

          pColor[gIdx * 3] = pc[0];
          pColor[gIdx * 3 + 1] = pc[1];
          pColor[gIdx * 3 + 2] = pc[2];

          const radial = radBase - lift * cs;
          const height = hBase + lift * sn;
          refGrid[pIdx * 3] = (radial * cPhi - across * sPhi) * size;
          refGrid[pIdx * 3 + 1] = height * size;
          refGrid[pIdx * 3 + 2] = (radial * sPhi + across * cPhi) * size;
        }
      }
      const areaSlice = sheetArea(refGrid, steps0, steps1);
      pArea.set(areaSlice, k * perPetal);
    }

    // Stamens (frame @ stamenAxis)
    const up = normalize3(
      frame[0] * stamenAxis[0] + frame[1] * stamenAxis[1] + frame[2] * stamenAxis[2],
      frame[3] * stamenAxis[0] + frame[4] * stamenAxis[1] + frame[5] * stamenAxis[2],
      frame[6] * stamenAxis[0] + frame[7] * stamenAxis[1] + frame[8] * stamenAxis[2]
    );
    const sideRaw = cross3(up, [0, 0, 1]);
    const side = normalize3(sideRaw[0], sideRaw[1], sideRaw[2]);
    const ahead = cross3(up, side);

    const linePosList = [];
    const lineColorList = [];
    const antherPosList = [];
    const antherNrmList = [];
    const antherKindList = [];

    for (let k = 0; k < 7; k++) {
      const pistil = k === 6;
      const angle = (TAU * (k + 0.5)) / 6 + rng.uniform(-0.15, 0.15);
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const out = [ca * side[0] + sa * ahead[0], ca * side[1] + sa * ahead[1], ca * side[2] + sa * ahead[2]];
      const reach = pistil ? PISTIL_REACH : FILAMENT_REACH * rng.uniform(0.92, 1.05);
      const spread = pistil ? 0.10 : FILAMENT_SPREAD * rng.uniform(0.85, 1.1);

      const p0 = [up[0] * 0.05, up[1] * 0.05, up[2] * 0.05];
      const p1 = [up[0] * reach * 0.4 + out[0] * 0.17 * spread, up[1] * reach * 0.4 + out[1] * 0.17 * spread, up[2] * reach * 0.4 + out[2] * 0.17 * spread];
      const p2 = [up[0] * reach * 0.8 + out[0] * 0.38 * spread, up[1] * reach * 0.8 + out[1] * 0.38 * spread, up[2] * reach * 0.8 + out[2] * 0.38 * spread];
      const p3 = [up[0] * reach + out[0] * spread, up[1] * reach + out[1] * spread, up[2] * reach + out[2] * spread];

      const nPath = 32;
      const path = bezier([p0, p1, p2, p3], nPath);
      const radii = new Float32Array(nPath);
      for (let i = 0; i < nPath; i++) {
        const t = i / (nPath - 1);
        radii[i] = pistil ? 0.016 + 0.006 * t : 0.012 - 0.004 * t;
      }
      const tb = buildTube(path, nPath, radii, 7);
      const baseCol = pistil ? PISTIL_COLOR : FILAMENT_COLOR;
      const lCol = new Float32Array(tb.pos.length);
      for (let i = 0; i < tb.area.length; i++) {
        const w = FILAMENT_LIGHT * tb.area[i] * size * size;
        lCol[i * 3] = baseCol[0] * w;
        lCol[i * 3 + 1] = baseCol[1] * w;
        lCol[i * 3 + 2] = baseCol[2] * w;
      }
      linePosList.push(tb.pos);
      lineColorList.push(lCol);

      const subPath = path.slice(3 * 3);
      antherPosList.push(subPath);
      antherNrmList.push(new Float32Array(subPath.length));
      const ak = new Uint8Array(nPath - 3);
      ak.fill(pistil ? PISTIL_M : FILAMENT_M);
      antherKindList.push(ak);

      if (pistil) {
        const bCount = 260;
        const bPos = new Float32Array(bCount * 3);
        const bNrm = new Float32Array(bCount * 3);
        const tipX = path[(nPath - 1) * 3];
        const tipY = path[(nPath - 1) * 3 + 1];
        const tipZ = path[(nPath - 1) * 3 + 2];
        for (let i = 0; i < bCount; i++) {
          const [bx, by, bz] = normalize3(rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1));
          const lobes = 1.0 + 0.22 * Math.cos(3 * Math.atan2(bz, bx));
          bNrm[i * 3] = bx;
          bNrm[i * 3 + 1] = by;
          bNrm[i * 3 + 2] = bz;
          bPos[i * 3] = tipX + bx * 0.040 * lobes;
          bPos[i * 3 + 1] = tipY + by * 0.026 * lobes;
          bPos[i * 3 + 2] = tipZ + bz * 0.040 * lobes;
        }
        antherPosList.push(bPos);
        antherNrmList.push(bNrm);
        const sk = new Uint8Array(bCount);
        sk.fill(STIGMA_M);
        antherKindList.push(sk);
      } else {
        const nBar = 14;
        const bar = new Float32Array(nBar * 3);
        const barR = new Float32Array(nBar);
        const tIdx1 = nPath - 1;
        const tIdx0 = nPath - 5;
        const [tx, ty, tz] = normalize3(
          path[tIdx1 * 3] - path[tIdx0 * 3],
          path[tIdx1 * 3 + 1] - path[tIdx0 * 3 + 1],
          path[tIdx1 * 3 + 2] - path[tIdx0 * 3 + 2]
        );
        for (let i = 0; i < nBar; i++) {
          const along = -1 + (2 * i) / (nBar - 1);
          bar[i * 3] = path[tIdx1 * 3] + 0.5 * ANTHER_LENGTH * along * tx + 0.015 * along * along * out[0];
          bar[i * 3 + 1] = path[tIdx1 * 3 + 1] + 0.5 * ANTHER_LENGTH * along * ty + 0.015 * along * along * out[1];
          bar[i * 3 + 2] = path[tIdx1 * 3 + 2] + 0.5 * ANTHER_LENGTH * along * tz + 0.015 * along * along * out[2];
          barR[i] = ANTHER_RADIUS * Math.sqrt(Math.max(0, Math.min(1, 1.15 - along * along)));
        }
        const atb = buildTube(bar, nBar, barR, 9);
        antherPosList.push(atb.pos);
        antherNrmList.push(atb.nrm);
        const ak2 = new Uint8Array(atb.area.length);
        ak2.fill(ANTHER_M);
        antherKindList.push(ak2);
      }
    }

    function concatF32(list) {
      let len = 0;
      for (const a of list) len += a.length;
      const out = new Float32Array(len);
      let off = 0;
      for (const a of list) {
        out.set(a, off);
        off += a.length;
      }
      return out;
    }

    function concatU8(list) {
      let len = 0;
      for (const a of list) len += a.length;
      const out = new Uint8Array(len);
      let off = 0;
      for (const a of list) {
        out.set(a, off);
        off += a.length;
      }
      return out;
    }

    return {
      center,
      frame,
      nodMatT: transpose3Flat(nodMat),
      size,
      shine,
      glow,
      antherDark,
      antherBright,
      count: totalPts,
      pKind,
      pStep,
      pCosPhi,
      pSinPhi,
      pAcross,
      pLift,
      pShimmer,
      pColor,
      pArea,
      worldPos: new Float32Array(totalPts * 3),
      linePos: concatF32(linePosList),
      lineColor: concatF32(lineColorList),
      antherPos: concatF32(antherPosList),
      antherNrm: concatF32(antherNrmList),
      antherKind: concatU8(antherKindList),
    };
  }

  function buildBud(rng) {
    const base = world(...BUD_BASE);
    const frame = flowerFrame(BUD_AXIS, 0);
    const lean = rng.uniform(0, TAU);
    const nodMat = rotation([Math.cos(lean), 0, Math.sin(lean)], (BUD_NOD * Math.PI) / 180);
    const ns = 56;
    const na = 44;
    const total = ns * na;
    const pos = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);

    for (let i = 0; i < ns; i++) {
      const s = ns > 1 ? i / (ns - 1) : 0;
      for (let j = 0; j < na; j++) {
        const a = (TAU * j) / na;
        const twist = a + ((BUD_TWIST * Math.PI) / 180) * s;
        const lobes = 1 + 0.08 * Math.cos(3 * twist);
        const r = BUD_RADIUS * Math.max(
          Math.pow(Math.max(Math.sin(Math.PI * Math.pow(s, 1.6)), 0), 0.7) * lobes,
          0.14 * (1 - s)
        );
        const lx = r * Math.cos(a);
        const ly = s * BUD_LENGTH;
        const lz = r * Math.sin(a);
        const w = vecMulMat([lx, ly, lz], frame);
        const idx = i * na + j;
        pos[idx * 3] = w[0];
        pos[idx * 3 + 1] = w[1];
        pos[idx * 3 + 2] = w[2];

        const seam = Math.exp(-(1 + Math.cos(3 * twist)) / 0.05);
        let c = mixRgb(BUD_DEEP, BUD_PINK, smoothstep(0.25, 0.85, s));
        c = mixRgb(c, PETAL_RIM, Math.max(seam, smoothstep(0.88, 1.0, s)));
        c = mixRgb(c, STEM_COLOR, smoothstep(0.14, 0.03, s));
        const light = BUD_LIGHT * (1 + SEAM_LIGHT * seam + 0.8 * smoothstep(0.86, 1.0, s));
        color[idx * 3] = c[0] * light;
        color[idx * 3 + 1] = c[1] * light;
        color[idx * 3 + 2] = c[2] * light;
      }
    }
    const area = sheetArea(pos, ns, na);
    return { base, nodMatT: transpose3Flat(nodMat), pos, color, area };
  }

  function buildGreenery(rng) {
    const posList = [];
    const colList = [];
    const areaList = [];
    const swayList = [];

    for (const [pts, radius] of STEMS) {
      const n = 90;
      const around = 10;
      const path = bezier(pts.map(([x, y]) => world(x, y, STEM_DEPTH)), n);
      const tb = buildTube(path, n, radius, around);
      const count = tb.area.length;
      const col = new Float32Array(count * 3);
      const sw = new Float32Array(count);
      for (let i = 0; i < n; i++) {
        const u = 1 - i / (n - 1);
        for (let j = 0; j < around; j++) {
          const idx = i * around + j;
          col[idx * 3] = STEM_COLOR[0] * STEM_LIGHT;
          col[idx * 3 + 1] = STEM_COLOR[1] * STEM_LIGHT;
          col[idx * 3 + 2] = STEM_COLOR[2] * STEM_LIGHT;
          sw[idx] = 0.25 * u;
        }
      }
      posList.push(tb.pos);
      colList.push(col);
      areaList.push(tb.area);
      swayList.push(sw);
    }

    for (const [pts, width, twist, depth] of LEAVES) {
      const n = 64;
      const m = 9;
      const path = bezier(pts.map(([x, y]) => world(x, y, depth)), n);
      const grad = gradientPath(path, n);
      const grid = new Float32Array(n * m * 3);
      const col = new Float32Array(n * m * 3);
      const sw = new Float32Array(n * m);
      for (let i = 0; i < n; i++) {
        const s = n > 1 ? i / (n - 1) : 0;
        const [tx, ty, tz] = normalize3(grad[i * 3], grad[i * 3 + 1], grad[i * 3 + 2]);
        const s0c = cross3([tx, ty, tz], [0, 0, 1]);
        const side0 = normalize3(s0c[0], s0c[1], s0c[2]);
        const norm0 = cross3([tx, ty, tz], side0);
        const turn = ((twist * Math.PI) / 180) * s;
        const ct = Math.cos(turn);
        const st = Math.sin(turn);
        const side = [ct * side0[0] + st * norm0[0], ct * side0[1] + st * norm0[1], ct * side0[2] + st * norm0[2]];
        const normal = [ct * norm0[0] - st * side0[0], ct * norm0[1] - st * side0[1], ct * norm0[2] - st * side0[2]];
        const half = width * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(s, 0.8)), 0), 0.7);
        for (let j = 0; j < m; j++) {
          const v = m > 1 ? -1 + (2 * j) / (m - 1) : 0;
          const across = v * half;
          const fold = LEAF_FOLD * Math.abs(across);
          const idx = i * m + j;
          grid[idx * 3] = path[i * 3] + across * side[0] + fold * normal[0];
          grid[idx * 3 + 1] = path[i * 3 + 1] + across * side[1] + fold * normal[1];
          grid[idx * 3 + 2] = path[i * 3 + 2] + across * side[2] + fold * normal[2];
          const rim = smoothstep(0.70, 1.0, Math.abs(v));
          const mid = Math.exp(-((v / 0.12) ** 2));
          const lc = mixRgb(LEAF_COLOR, LEAF_RIM, rim);
          const ll = LEAF_LIGHT * (1 + 1.6 * rim + 0.6 * mid);
          col[idx * 3] = lc[0] * ll;
          col[idx * 3 + 1] = lc[1] * ll;
          col[idx * 3 + 2] = lc[2] * ll;
          sw[idx] = s * 0.6;
        }
      }
      posList.push(grid);
      colList.push(col);
      areaList.push(sheetArea(grid, n, m));
      swayList.push(sw);
    }

    for (let i = 0; i < FIBERS; i++) {
      const n = 75;
      const tgtBase = FIBER_TARGETS[i % FIBER_TARGETS.length];
      const target = [tgtBase[0] + rng.normal(0, 0.035), tgtBase[1] + rng.normal(0, 0.035)];
      const root = [FIBER_ROOT[0] + rng.normal(0, 0.018), FIBER_ROOT[1]];
      const lift = [rng.normal(0, 0.05), -rng.uniform(0.25, 0.5)];
      const bend = [rng.normal(0, 0.10), rng.uniform(0.08, 0.3)];
      const depth = rng.uniform(-0.06, 0.06);
      const path = bezier([
        world(root[0], root[1], depth),
        world(root[0] + lift[0], root[1] + lift[1], depth),
        world(target[0] + bend[0], target[1] + bend[1], depth),
        world(target[0], target[1], depth),
      ], n);
      const grad = gradientPath(path, n);
      const amp = rng.uniform(0.008, 0.035);
      const freq = rng.uniform(1.0, 2.6);
      const ph = rng.uniform(0, TAU);
      for (let j = 0; j < n; j++) {
        const u = n > 1 ? j / (n - 1) : 0;
        const [tx, ty] = normalize3(grad[j * 3], grad[j * 3 + 1], grad[j * 3 + 2]);
        const wave = amp * Math.sin(TAU * freq * u + ph) * Math.sin(Math.PI * u);
        path[j * 3] += -ty * wave;
        path[j * 3 + 1] += tx * wave;
      }
      const grad2 = gradientPath(path, n);
      const area = new Float32Array(n);
      const col = new Float32Array(n * 3);
      const sw = new Float32Array(n);
      const baseStrength = FIBER_LIGHT * Math.pow(rng.uniform(0.15, 1.0), 1.6);
      const fCol = FIBER_COLORS[rng.choice(FIBER_CHANCE)];
      rng.random();
      rng.random();
      for (let j = 0; j < n; j++) {
        const u = n > 1 ? j / (n - 1) : 0;
        const seg = Math.hypot(grad2[j * 3], grad2[j * 3 + 1], grad2[j * 3 + 2]);
        const str = baseStrength * smoothstep(1.0, 0.75, u) * smoothstep(0.0, 0.1, u);
        area[j] = seg * FIBER_WIDTH;
        col[j * 3] = fCol[0] * str;
        col[j * 3 + 1] = fCol[1] * str;
        col[j * 3 + 2] = fCol[2] * str;
        sw[j] = u * 0.85;
      }
      posList.push(path);
      colList.push(col);
      areaList.push(area);
      swayList.push(sw);
    }

    let total = 0;
    for (const a of areaList) total += a.length;
    const pos = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const area = new Float32Array(total);
    const swayWeight = new Float32Array(total);
    let off = 0;
    for (let k = 0; k < areaList.length; k++) {
      pos.set(posList[k], off * 3);
      color.set(colList[k], off * 3);
      area.set(areaList[k], off);
      swayWeight.set(swayList[k], off);
      off += areaList[k].length;
    }
    return { pos, color, area, swayWeight };
  }

  function createLiliesSimulation(viewportW, viewportH) {
    const aspect = Math.max(0.35, Math.min(2.6, viewportW / Math.max(1, viewportH)));
    const charSize = viewportW < 540 ? 8 : 10;
    const fontStr = `bold ${charSize}px "JetBrains Mono", Consolas, monospace`;

    // Measure font cell dimensions
    const probeCanvas = document.createElement("canvas");
    const probeCtx = probeCanvas.getContext("2d");
    probeCtx.font = fontStr;
    const cellW = Math.max(5, Math.ceil(probeCtx.measureText("0").width));
    const cellH = Math.max(7, Math.round(charSize * LINE_HEIGHT));
    const isLittleEndian = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;

    // Target ~18,500 cells across the viewport for smooth 30-60 FPS on any device
    const targetCells = 18500;
    const targetAreaPx = targetCells * cellW * cellH;
    const rawH = Math.sqrt(targetAreaPx / aspect);
    const rawW = rawH * aspect;
    const cols = Math.max(60, Math.floor(rawW / cellW));
    const rows = Math.max(50, Math.floor(rawH / cellH));
    const width = cols * cellW;
    const height = rows * cellH;
    const count = cols * rows;

    // Fit full bouquet height cleanly in both laptop (landscape) and phone (portrait)
    const scale = Math.min(width / 1.15, height / 1.82);
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const cellAreaWorld = (cellW / scale) * (cellH / scale);

    // Pre-render ASCII glyph atlas (only unique chars in RAMPS)
    const charList = Array.from(new Set((" " + RAMPS.join("")).split(""))).sort();
    const blankIdx = charList.indexOf(" ");
    const glyphMasks = charList.map((ch) => {
      const c = document.createElement("canvas");
      c.width = cellW;
      c.height = cellH;
      const g = c.getContext("2d");
      g.fillStyle = "#000";
      g.fillRect(0, 0, cellW, cellH);
      if (ch !== " ") {
        g.font = fontStr;
        g.fillStyle = "#fff";
        g.textBaseline = "middle";
        g.fillText(ch, 0, cellH * 0.54);
      }
      const img = g.getImageData(0, 0, cellW, cellH).data;
      const mask = new Float32Array(cellW * cellH);
      const fill = ch === " " ? 0 : CELL_FILL;
      for (let i = 0; i < mask.length; i++) {
        const ink = img[i * 4] / 255.0;
        mask[i] = fill + (1 - fill) * ink;
      }
      return mask;
    });

    const rampLens = RAMPS.map((r) => r.length);
    const rampMap = RAMPS.map((r) => r.split("").map((ch) => charList.indexOf(ch)));

    // Build 3D scene data deterministically
    const rng = makeRng(SEED);
    const lilies = LILIES.map((spec) => buildLily(spec, rng));
    const bud = buildBud(rng);
    const green = buildGreenery(rng);
    const pivot = world(...FIBER_ROOT);

    // Precompute Aura & Static Smoke Base
    const auraLight = new Float32Array(count);
    const tmpSin = new Float32Array(2 * (CURVE_STEPS + 1));
    const tmpCos = new Float32Array(2 * (CURVE_STEPS + 1));
    const tmpR = new Float32Array(2 * (CURVE_STEPS + 1));
    const tmpH = new Float32Array(2 * (CURVE_STEPS + 1));
    computeCurvesForBloom(1.0, tmpSin, tmpCos, tmpR, tmpH);

    for (const lily of lilies) {
      const f = lily.frame;
      for (let i = 0; i < lily.count; i++) {
        const key = lily.pKind[i] * (CURVE_STEPS + 1) + lily.pStep[i];
        const radial = tmpR[key] - lily.pLift[i] * tmpCos[key];
        const height = tmpH[key] + lily.pLift[i] * tmpSin[key];
        const across = lily.pAcross[i];
        const lx = (radial * lily.pCosPhi[i] - across * lily.pSinPhi[i]) * lily.size;
        const ly = height * lily.size;
        const lz = (radial * lily.pSinPhi[i] + across * lily.pCosPhi[i]) * lily.size;
        const wx = lx * f[0] + ly * f[3] + lz * f[6] + lily.center[0];
        const wy = lx * f[1] + ly * f[4] + lz * f[7] + lily.center[1];
        const col = Math.floor((halfW + wx * scale) / cellW);
        const row = Math.floor((halfH - wy * scale) / cellH);
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          auraLight[row * cols + col] += lily.pArea[i];
        }
      }
    }
    for (let i = 0; i < bud.area.length; i++) {
      const wx = bud.pos[i * 3] + bud.base[0];
      const wy = bud.pos[i * 3 + 1] + bud.base[1];
      const col = Math.floor((halfW + wx * scale) / cellW);
      const row = Math.floor((halfH - wy * scale) / cellH);
      if (col >= 0 && col < cols && row >= 0 && row < rows) {
        auraLight[row * cols + col] += bud.area[i];
      }
    }

    const auraTmp = new Float32Array(count);
    const auraBlur = new Float32Array(count);
    const reachCells = Math.max(2, Math.round((SMOKE_REACH * scale) / cellW));
    boxBlurInto(auraLight, auraTmp, auraBlur, rows, cols, 1, reachCells);
    boxBlurInto(auraBlur, auraTmp, auraLight, rows, cols, 1, reachCells);
    const sortedAura = Float32Array.from(auraLight).sort();
    const p995 = Math.max(1e-9, sortedAura[Math.floor(sortedAura.length * 0.995)]);

    const smokeBase = new Float32Array(count * 3);
    const smokePhase = new Float32Array(count);
    const cAng = Math.cos(SMOKE_ANGLE);
    const sAng = Math.sin(SMOKE_ANGLE);

    for (let r = 0; r < rows; r++) {
      const py = (r + 0.5) * cellH;
      const wy = (halfH - py) / scale;
      const y = ORIGIN_Y - wy;
      for (let c = 0; c < cols; c++) {
        const px = (c + 0.5) * cellW;
        const wx = (px - halfW) / scale;
        const x = ORIGIN_X + wx;
        const idx = r * cols + c;
        const auraVal = Math.sqrt(clamp(auraLight[idx] / p995, 0, 1));
        const w1 = fbm(x * 1.6, y * 1.6, 4, 21);
        const w2 = fbm(x * 1.6 + 5.2, y * 1.6 + 1.3, 4, 23);
        const n0 = fbm(x * 1.8 + 1.4 * w1, y * 0.7 + 1.2 * w2, 5, 25);
        const n1 = fbm(x * 2.4 + 1.6 * w2, y * 0.55 - 0.8 * w1, 4, 29);
        const q1 = fbm(x * 2.0, y * 2.0, 3, 31) - 0.5;
        const q2 = fbm(x * 2.0 + 3.3, y * 2.0, 3, 37) - 0.5;
        const r0 = fbm(x * 3.0 + 2.0 * w2, y * 2.4, 3, 45);
        const r1 = fbm(x * 3.6, y * 3.0 + 2.0 * w1, 3, 47);
        const density = smoothstep(SMOKE_COVER[0], SMOKE_COVER[1], fbm(x * 1.1 + 0.6 * w1, y * 0.8, 4, 41));
        const envelope = SMOKE_AURA * Math.pow(auraVal, 0.8) * smoothstep(1.95, 1.40, y) + SMOKE_TOP * smoothstep(0.55, 0.0, y);
        const tint = fbm(x * 2.0 + 9.0, y * 2.0, 3, 43);
        const col = mixRgb(SMOKE_COPPER, SMOKE_ROSE, smoothstep(0.35, 0.65, tint));
        const col0 = col[0] / 255, col1 = col[1] / 255, col2 = col[2] / 255;
        const cr0 = SMOKE_CREST[0] / 255 - col0;
        const cr1 = SMOKE_CREST[1] / 255 - col1;
        const cr2 = SMOKE_CREST[2] / 255 - col2;
        const a = TAU * SMOKE_LINES[0] * n0 + 1.2 * (q1 * cAng + q2 * sAng) - SMOKE_ANGLE;
        const b = TAU * SMOKE_LINES[1] * n1 + 0.8 * (q2 * cAng - q1 * sAng) - 2 * SMOKE_ANGLE;
        const gateA = smoothstep(0.25, 0.95, 0.5 + 0.5 * Math.cos(TAU * 2 * r0 + SMOKE_ANGLE));
        const gateB = smoothstep(0.25, 0.95, 0.5 + 0.5 * Math.cos(TAU * 2 * r1 - SMOKE_ANGLE));
        const wave = 0.5 + 0.5 * Math.cos(a);
        const veil = (0.5 + 0.5 * gateA) * smoothstep(0.50, 0.95, wave);
        const edge = (0.3 + 0.7 * gateA) * Math.exp(-(((wave - 0.55) / 0.07) ** 2));
        const wisp = (0.2 + 0.8 * veil) * gateB * spike(0.5 + 0.5 * Math.cos(b), SMOKE_SHARPNESS);
        const str = SMOKE_LIGHT * density * envelope * (SMOKE_VEIL * veil + SMOKE_EDGE * edge + SMOKE_WISP * wisp + SMOKE_HAZE);
        const wTotal = Math.min(0.8 * (edge + wisp), 0.6);
        smokeBase[idx * 3] = (col0 + cr0 * wTotal) * str;
        smokeBase[idx * 3 + 1] = (col1 + cr1 * wTotal) * str;
        smokeBase[idx * 3 + 2] = (col2 + cr2 * wTotal) * str;
        smokePhase[idx] = n0 * TAU + y * 2.4 - x * 1.5;
      }
    }

    // Sparkles tied to moving lily petal indices
    const sparkleItems = [];
    for (let s = 0; s < SPARKLES; s++) {
      const picks = lilies.map((l) => Math.floor(rng.random() * l.count));
      const basePhase = rng.uniform(0, TAU);
      const speed = rng.uniform(1.6, 4.2);
      for (let li = 0; li < lilies.length; li++) {
        if (rng.random() < 0.5 + 0.5 * (li === 0 ? 1 : 0)) {
          sparkleItems.push({ li, idx: picks[li], phase: basePhase, speed });
        }
      }
    }

    // Floating glitter particles around the bouquet + widescreen atmosphere
    const dustRng = makeRng(SEED + 7);
    const homes = lilies.map((l) => l.center).concat([bud.base]);
    const glitterItems = [];
    for (let i = 0; i < GLITTER; i++) {
      const h = homes[dustRng.int(0, homes.length)];
      glitterItems.push({
        x: h[0] + dustRng.normal(0, GLITTER_SPREAD * 1.4),
        y: h[1] + dustRng.normal(0, GLITTER_SPREAD * 1.1),
        z: h[2] + dustRng.normal(0, 0.08),
        phase: dustRng.uniform(0, TAU),
        speed: dustRng.uniform(0.9, 2.4),
        driftSpeed: dustRng.uniform(0.02, 0.06),
      });
    }
    // Subtle wide-ambient stardust for widescreen laptop framing
    for (let i = 0; i < 45; i++) {
      glitterItems.push({
        x: dustRng.uniform(-0.85, 0.85),
        y: dustRng.uniform(-0.75, 0.75),
        z: dustRng.uniform(-0.15, 0.15),
        phase: dustRng.uniform(0, TAU),
        speed: dustRng.uniform(0.7, 1.9),
        driftSpeed: dustRng.uniform(0.015, 0.045),
      });
    }

    // Reusable per-frame buffers (zero allocations during animation!)
    const lightBuf = new Float32Array(count * 3);
    const lightTmp = new Float32Array(count * 3);
    const lightBlur = new Float32Array(count * 3);
    const groupLuma = new Float32Array(count * 4);
    const colorGrid = new Float32Array(count * 3);
    const kindGrid = new Uint8Array(count);

    const antherBestZ = new Float32Array(count);
    const antherCellCount = new Uint16Array(count);
    const antherBestR = new Float32Array(count);
    const antherBestG = new Float32Array(count);
    const antherBestB = new Float32Array(count);
    const antherBestK = new Uint8Array(count);

    const emitGrid = new Float32Array(count * 3);
    const emitTmp = new Float32Array(count * 3);
    const glow0 = new Float32Array(count * 3);

    const hRows = Math.max(1, Math.floor(rows / 2));
    const hCols = Math.max(1, Math.floor(cols / 2));
    const hCount = hRows * hCols;
    const halfEmit = new Float32Array(hCount * 3);
    const halfTmp = new Float32Array(hCount * 3);
    const glow1 = new Float32Array(hCount * 3);
    const glow2 = new Float32Array(hCount * 3);

    // Offscreen canvases for glow + crisp ASCII characters
    const glowSmallCanvas = document.createElement("canvas");
    glowSmallCanvas.width = cols;
    glowSmallCanvas.height = rows;
    const glowSmallCtx = glowSmallCanvas.getContext("2d");
    const glowImgData = glowSmallCtx.createImageData(cols, rows);

    const charCanvas = document.createElement("canvas");
    charCanvas.width = width;
    charCanvas.height = height;
    const charCtx = charCanvas.getContext("2d");
    const charImgData = charCtx.createImageData(width, height);
    const charBuf32 = new Uint32Array(charImgData.data.buffer);

    const matTmp1 = new Float32Array(9);
    const matTmp2 = new Float32Array(9);
    const turnMat = new Float32Array(9);
    const budMat = new Float32Array(9);
    const lilyMat = new Float32Array(9);

    function stepFrame(t) {
      const mScale = motionScale();
      // Keep the opening bloom at normal pace, then calm ongoing motion.
      const mt = t < 5.3 ? t : 5.3 + (t - 5.3) * mScale;
      // 1. Blooming curve (starts closed at t=0, smoothly opens 0 -> 100%, then gently breathes forever)
      const b1Open = easeOutCubic(t / 4.8);
      const b2Open = easeOutCubic((t - 0.5) / 4.8);
      const b1 = t < 4.8 ? b1Open : 0.935 + 0.065 * mScale * (0.5 + 0.5 * Math.cos((mt - 4.8) * 1.15));
      const b2 = t < 5.3 ? b2Open : 0.935 + 0.065 * mScale * (0.5 + 0.5 * Math.cos((mt - 5.3) * 1.15 + 1.0));
      const blooms = [b1, b2];
      const avgBloom = 0.5 * (b1 + b2);

      // 2. Continuous 3D bouquet movement & rotation
      const yawDeg = SWAY + 24.0 * mScale * Math.sin(mt * 0.42);
      const pitchDeg = 5.5 * mScale * Math.sin(mt * 0.31 + 0.6);
      const rollDeg = ROLL + 3.2 * mScale * Math.cos(mt * 0.37);
      const rY = rotation([0, 1, 0], (yawDeg * Math.PI) / 180);
      const rX = rotation([1, 0, 0], (pitchDeg * Math.PI) / 180);
      const rZ = rotation([0, 0, 1], (rollDeg * Math.PI) / 180);
      mulMat3Flat(rZ, rX, matTmp1);
      mulMat3Flat(matTmp1, rY, matTmp2);
      const turnT = transpose3Flat(matTmp2);
      turnMat.set(turnT);

      const m0 = turnMat[0], m1 = turnMat[1], m2 = turnMat[2];
      const m3 = turnMat[3], m4 = turnMat[4], m5 = turnMat[5];
      const m6 = turnMat[6], m7 = turnMat[7], m8 = turnMat[8];

      // 3. Reset light & group accumulators with gently breathing smoke
      groupLuma.fill(0);
      for (let i = 0; i < count; i++) {
        const wave = 0.78 + 0.28 * mScale * Math.sin(mt * 0.95 + smokePhase[i]);
        const sr = smokeBase[i * 3] * wave;
        const sg = smokeBase[i * 3 + 1] * wave;
        const sb = smokeBase[i * 3 + 2] * wave;
        lightBuf[i * 3] = sr;
        lightBuf[i * 3 + 1] = sg;
        lightBuf[i * 3 + 2] = sb;
        groupLuma[i * 4 + SMOKE_M] = sr * LUMA[0] + sg * LUMA[1] + sb * LUMA[2];
      }

      const pivX = pivot[0], pivY = pivot[1], pivZ = pivot[2];

      // 4. Greenery (stems, leaves, glowing fibers) with continuous 3D turn + silk sway
      const gLen = green.area.length;
      const gPos = green.pos;
      const gCol = green.color;
      const gArea = green.area;
      const gSway = green.swayWeight;
      for (let i = 0; i < gLen; i++) {
        const px = gPos[i * 3] - pivX;
        const py = gPos[i * 3 + 1] - pivY;
        const pz = gPos[i * 3 + 2] - pivZ;
        const swayOffset = 0.016 * mScale * gSway[i] * Math.sin(mt * 1.45 + py * 3.5);
        const wx = px * m0 + py * m3 + pz * m6 + pivX + swayOffset;
        const wy = px * m1 + py * m4 + pz * m7 + pivY;
        const col = Math.floor((halfW + wx * scale) / cellW);
        const row = Math.floor((halfH - wy * scale) / cellH);
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          const c = row * cols + col;
          const sc = gArea[i] / cellAreaWorld;
          const pr = gCol[i * 3] * sc;
          const pg = gCol[i * 3 + 1] * sc;
          const pb = gCol[i * 3 + 2] * sc;
          lightBuf[c * 3] += pr;
          lightBuf[c * 3 + 1] += pg;
          lightBuf[c * 3 + 2] += pb;
          groupLuma[c * 4 + GREEN_M] += pr * LUMA[0] + pg * LUMA[1] + pb * LUMA[2];
        }
      }

      // 5. Bud
      mulMat3Flat(bud.nodMatT, turnMat, budMat);
      const bOx = (bud.base[0] - pivX) * m0 + (bud.base[1] - pivY) * m3 + (bud.base[2] - pivZ) * m6 + pivX;
      const bOy = (bud.base[0] - pivX) * m1 + (bud.base[1] - pivY) * m4 + (bud.base[2] - pivZ) * m7 + pivY;
      const bm0 = budMat[0], bm1 = budMat[1], bm3 = budMat[3], bm4 = budMat[4], bm6 = budMat[6], bm7 = budMat[7];
      const budScale = 0.96 + 0.06 * mScale * Math.sin(mt * 1.3);
      for (let i = 0; i < bud.area.length; i++) {
        const bx = bud.pos[i * 3] * budScale;
        const by = bud.pos[i * 3 + 1] * budScale;
        const bz = bud.pos[i * 3 + 2] * budScale;
        const wx = bx * bm0 + by * bm3 + bz * bm6 + bOx;
        const wy = bx * bm1 + by * bm4 + bz * bm7 + bOy;
        const col = Math.floor((halfW + wx * scale) / cellW);
        const row = Math.floor((halfH - wy * scale) / cellH);
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          const c = row * cols + col;
          const sc = (bud.area[i] / cellAreaWorld) * BUD_GLOW;
          const pr = bud.color[i * 3] * sc;
          const pg = bud.color[i * 3 + 1] * sc;
          const pb = bud.color[i * 3 + 2] * sc;
          lightBuf[c * 3] += pr;
          lightBuf[c * 3 + 1] += pg;
          lightBuf[c * 3 + 2] += pb;
          groupLuma[c * 4 + PETAL_M] += pr * LUMA[0] + pg * LUMA[1] + pb * LUMA[2];
        }
      }

      // 6. Lilies (Blooming petals + emerging stamens + flowing caustics)
      const lilyPlacements = [];
      for (let li = 0; li < lilies.length; li++) {
        const lily = lilies[li];
        const bloom = blooms[li];
        computeCurvesForBloom(bloom, tmpSin, tmpCos, tmpR, tmpH);

        mulMat3Flat(lily.frame, lily.nodMatT, matTmp1);
        mulMat3Flat(matTmp1, turnMat, lilyMat);
        const lm0 = lilyMat[0], lm1 = lilyMat[1], lm2 = lilyMat[2];
        const lm3 = lilyMat[3], lm4 = lilyMat[4], lm5 = lilyMat[5];
        const lm6 = lilyMat[6], lm7 = lilyMat[7], lm8 = lilyMat[8];

        const dcx = lily.center[0] - pivX;
        const dcy = lily.center[1] - pivY;
        const dcz = lily.center[2] - pivZ;
        const ox = dcx * m0 + dcy * m3 + dcz * m6 + pivX;
        const oy = dcx * m1 + dcy * m4 + dcz * m7 + pivY;
        const oz = dcx * m2 + dcy * m5 + dcz * m8 + pivZ;
        lilyPlacements.push({ lm: Float32Array.from(lilyMat), ox, oy, oz });

        const widthScale = 0.55 + 0.45 * bloom;
        const lSize = lily.size;
        const shine = lily.shine;
        const causticPhase = CAUSTIC_ANGLE - mt * 0.65;
        const pCount = lily.count;
        const worldPos = lily.worldPos;

        for (let i = 0; i < pCount; i++) {
          const key = lily.pKind[i] * (CURVE_STEPS + 1) + lily.pStep[i];
          const radial = tmpR[key] - lily.pLift[i] * tmpCos[key];
          const height = tmpH[key] + lily.pLift[i] * tmpSin[key];
          const across = lily.pAcross[i] * widthScale;
          const cp = lily.pCosPhi[i];
          const sp = lily.pSinPhi[i];
          const lx = (radial * cp - across * sp) * lSize;
          const ly = height * lSize;
          const lz = (radial * sp + across * cp) * lSize;

          const wx = lx * lm0 + ly * lm3 + lz * lm6 + ox;
          const wy = lx * lm1 + ly * lm4 + lz * lm7 + oy;
          const wz = lx * lm2 + ly * lm5 + lz * lm8 + oz;
          worldPos[i * 3] = wx;
          worldPos[i * 3 + 1] = wy;
          worldPos[i * 3 + 2] = wz;

          const col = Math.floor((halfW + wx * scale) / cellW);
          const row = Math.floor((halfH - wy * scale) / cellH);
          if (col >= 0 && col < cols && row >= 0 && row < rows) {
            const c = row * cols + col;
            const caustic = 1 + CAUSTIC * spike(0.5 + 0.5 * Math.cos(TAU * 4 * lily.pShimmer[i] - causticPhase), CAUSTIC_SHARPNESS);
            const sc = ((lily.pArea[i] * widthScale) / cellAreaWorld) * shine * caustic;
            const pr = lily.pColor[i * 3] * sc;
            const pg = lily.pColor[i * 3 + 1] * sc;
            const pb = lily.pColor[i * 3 + 2] * sc;
            lightBuf[c * 3] += pr;
            lightBuf[c * 3 + 1] += pg;
            lightBuf[c * 3 + 2] += pb;
            groupLuma[c * 4 + PETAL_M] += pr * LUMA[0] + pg * LUMA[1] + pb * LUMA[2];
          }
        }

        // Emerging glowing stamens
        const grow = 0.28 + 0.72 * bloom;
        const growXZ = grow * grow * STAMEN_SCALE * lSize;
        const growY = grow * STAMEN_SCALE * lSize;
        const lineCount = lily.linePos.length / 3;
        const lGlow = (lily.glow * (0.4 + 0.6 * bloom)) / cellAreaWorld;
        for (let i = 0; i < lineCount; i++) {
          const lx = lily.linePos[i * 3] * growXZ;
          const ly = lily.linePos[i * 3 + 1] * growY;
          const lz = lily.linePos[i * 3 + 2] * growXZ;
          const wx = lx * lm0 + ly * lm3 + lz * lm6 + ox;
          const wy = lx * lm1 + ly * lm4 + lz * lm7 + oy;
          const col = Math.floor((halfW + wx * scale) / cellW);
          const row = Math.floor((halfH - wy * scale) / cellH);
          if (col >= 0 && col < cols && row >= 0 && row < rows) {
            const c = row * cols + col;
            const pr = lily.lineColor[i * 3] * lGlow;
            const pg = lily.lineColor[i * 3 + 1] * lGlow;
            const pb = lily.lineColor[i * 3 + 2] * lGlow;
            lightBuf[c * 3] += pr;
            lightBuf[c * 3 + 1] += pg;
            lightBuf[c * 3 + 2] += pb;
            groupLuma[c * 4 + FILAMENT_M] += pr * LUMA[0] + pg * LUMA[1] + pb * LUMA[2];
          }
        }
      }

      // 7. Smoothing & Tone Mapping
      boxBlurInto(lightBuf, lightTmp, lightBlur, rows, cols, 3, 1);
      for (let i = 0; i < count; i++) {
        const r = lightBuf[i * 3] + SMOOTHING * (lightBlur[i * 3] - lightBuf[i * 3]);
        const g = lightBuf[i * 3 + 1] + SMOOTHING * (lightBlur[i * 3 + 1] - lightBuf[i * 3 + 1]);
        const b = lightBuf[i * 3 + 2] + SMOOTHING * (lightBlur[i * 3 + 2] - lightBuf[i * 3 + 2]);
        const luma = r * LUMA[0] + g * LUMA[1] + b * LUMA[2];
        const shown = 255.0 * (1.0 - Math.exp(-luma * (EXPOSURE / 255.0)));
        const ratio = shown / Math.max(luma, 1e-3);
        const wt = 0.85 * smoothstep(WHITE_POINT[0], WHITE_POINT[1], luma);
        colorGrid[i * 3] = clamp(r * ratio + (shown - r * ratio) * wt, 0, 255);
        colorGrid[i * 3 + 1] = clamp(g * ratio + (shown - g * ratio) * wt, 0, 255);
        colorGrid[i * 3 + 2] = clamp(b * ratio + (shown - b * ratio) * wt, 0, 255);

        let bestK = 0;
        let bestV = groupLuma[i * 4];
        for (let k = 1; k < 4; k++) {
          if (groupLuma[i * 4 + k] > bestV) {
            bestV = groupLuma[i * 4 + k];
            bestK = k;
          }
        }
        kindGrid[i] = bestK;
      }

      // 8. Opaque Anthers / Pistil / Stigma (zero-allocation z-buffer)
      for (let li = 0; li < lilies.length; li++) {
        const lily = lilies[li];
        const bloom = blooms[li];
        const grow = 0.28 + 0.72 * bloom;
        const growXZ = grow * grow * STAMEN_SCALE * lily.size;
        const growY = grow * STAMEN_SCALE * lily.size;
        const { lm, ox, oy, oz } = lilyPlacements[li];
        const lm0 = lm[0], lm1 = lm[1], lm2 = lm[2];
        const lm3 = lm[3], lm4 = lm[4], lm5 = lm[5];
        const lm6 = lm[6], lm7 = lm[7], lm8 = lm[8];

        antherBestZ.fill(-1e9);
        antherCellCount.fill(0);
        const aCount = lily.antherKind.length;

        for (let i = 0; i < aCount; i++) {
          const lx = lily.antherPos[i * 3] * growXZ;
          const ly = lily.antherPos[i * 3 + 1] * growY;
          const lz = lily.antherPos[i * 3 + 2] * growXZ;
          const wx = lx * lm0 + ly * lm3 + lz * lm6 + ox;
          const wy = lx * lm1 + ly * lm4 + lz * lm7 + oy;
          const col = Math.floor((halfW + wx * scale) / cellW);
          const row = Math.floor((halfH - wy * scale) / cellH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
          const c = row * cols + col;
          const wz = lx * lm2 + ly * lm5 + lz * lm8 + oz;
          antherCellCount[c]++;
          if (wz > antherBestZ[c]) {
            antherBestZ[c] = wz;
            const nx = lily.antherNrm[i * 3] * lm0 + lily.antherNrm[i * 3 + 1] * lm3 + lily.antherNrm[i * 3 + 2] * lm6;
            const ny = lily.antherNrm[i * 3] * lm1 + lily.antherNrm[i * 3 + 1] * lm4 + lily.antherNrm[i * 3 + 2] * lm7;
            const nz = lily.antherNrm[i * 3] * lm2 + lily.antherNrm[i * 3 + 1] * lm5 + lily.antherNrm[i * 3 + 2] * lm8;
            const shade = 0.25 + 0.75 * clamp(nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1] + nz * LIGHT_DIR[2], 0, 1);
            const k = lily.antherKind[i];
            antherBestK[c] = k;
            if (k === STIGMA_M) {
              const sMul = 0.55 + 0.45 * shade;
              antherBestR[c] = STIGMA_COLOR[0] * sMul;
              antherBestG[c] = STIGMA_COLOR[1] * sMul;
              antherBestB[c] = STIGMA_COLOR[2] * sMul;
            } else if (k === FILAMENT_M) {
              antherBestR[c] = FILAMENT_COLOR[0];
              antherBestG[c] = FILAMENT_COLOR[1];
              antherBestB[c] = FILAMENT_COLOR[2];
            } else if (k === PISTIL_M) {
              antherBestR[c] = PISTIL_COLOR[0];
              antherBestG[c] = PISTIL_COLOR[1];
              antherBestB[c] = PISTIL_COLOR[2];
            } else {
              antherBestR[c] = lily.antherDark[0] + (lily.antherBright[0] - lily.antherDark[0]) * shade;
              antherBestG[c] = lily.antherDark[1] + (lily.antherBright[1] - lily.antherDark[1]) * shade;
              antherBestB[c] = lily.antherDark[2] + (lily.antherBright[2] - lily.antherDark[2]) * shade;
            }
          }
        }

        const p70 = 4.0;
        for (let c = 0; c < count; c++) {
          const cnt = antherCellCount[c];
          if (cnt === 0) continue;
          const k = antherBestK[c];
          const cover = clamp(cnt / p70, 0.3, 1.0);
          const alpha = (k === ANTHER_M || k === STIGMA_M ? ANTHER_BLEND * cover : 1.0) * (0.35 + 0.65 * bloom);
          const cr = antherBestR[c];
          const cg = antherBestG[c];
          const cb = antherBestB[c];
          const under = colorGrid[c * 3] * LUMA[0] + colorGrid[c * 3 + 1] * LUMA[1] + colorGrid[c * 3 + 2] * LUMA[2];
          const shadeLuma = Math.max(1.0, cr * LUMA[0] + cg * LUMA[1] + cb * LUMA[2]);
          const lift = k === ANTHER_M ? clamp((ANTHER_LIFT * under) / shadeLuma, 1.0, 2.2) : 1.0;
          colorGrid[c * 3] += alpha * (Math.min(255, cr * lift) - colorGrid[c * 3]);
          colorGrid[c * 3 + 1] += alpha * (Math.min(255, cg * lift) - colorGrid[c * 3 + 1]);
          colorGrid[c * 3 + 2] += alpha * (Math.min(255, cb * lift) - colorGrid[c * 3 + 2]);
          if (alpha > 0.35) kindGrid[c] = k;
        }
      }

      // 9. Moving & Twinkling Sparkles + Floating Glitter
      function addStar(wx, wy, lightVal) {
        if (lightVal <= 0.08) return;
        const col = Math.floor((halfW + wx * scale) / cellW);
        const row = Math.floor((halfH - wy * scale) / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) return;
        const arms = [
          [0, 0, 1.0],
          [1, 0, SPARK_ARM], [-1, 0, SPARK_ARM], [0, 1, SPARK_ARM], [0, -1, SPARK_ARM],
          [2, 0, SPARK_ARM * SPARK_ARM], [-2, 0, SPARK_ARM * SPARK_ARM],
          [0, 2, SPARK_ARM * SPARK_ARM], [0, -2, SPARK_ARM * SPARK_ARM],
        ];
        for (let a = 0; a < arms.length; a++) {
          const nc = col + arms[a][0];
          const nr = row + arms[a][1];
          if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
            const target = nr * cols + nc;
            const w = arms[a][2] * lightVal;
            const sr = SPARK_COLOR[0] * w;
            const sg = SPARK_COLOR[1] * w;
            const sb = SPARK_COLOR[2] * w;
            const sLuma = sr * LUMA[0] + sg * LUMA[1] + sb * LUMA[2];
            const tLuma = colorGrid[target * 3] * LUMA[0] + colorGrid[target * 3 + 1] * LUMA[1] + colorGrid[target * 3 + 2] * LUMA[2];
            if (sLuma > tLuma) {
              colorGrid[target * 3] = Math.max(colorGrid[target * 3], sr);
              colorGrid[target * 3 + 1] = Math.max(colorGrid[target * 3 + 1], sg);
              colorGrid[target * 3 + 2] = Math.max(colorGrid[target * 3 + 2], sb);
              kindGrid[target] = SPARK_M;
            }
          }
        }
      }

      for (let i = 0; i < sparkleItems.length; i++) {
        const sp = sparkleItems[i];
        const wp = lilies[sp.li].worldPos;
        const lightVal = smoothstep(0.55, 1.0, 0.5 + 0.5 * Math.sin(mt * sp.speed + sp.phase));
        addStar(wp[sp.idx * 3], wp[sp.idx * 3 + 1], lightVal);
      }

      for (let i = 0; i < glitterItems.length; i++) {
        const gl = glitterItems[i];
        const driftCycle = ((mt * gl.driftSpeed + gl.phase) % 1.0);
        const px = gl.x - pivX + 0.04 * mScale * Math.sin(mt * 0.7 + gl.phase);
        const py = gl.y - pivY + driftCycle * 0.28;
        const pz = gl.z - pivZ;
        const wx = px * m0 + py * m3 + pz * m6 + pivX;
        const wy = px * m1 + py * m4 + pz * m7 + pivY;
        const fade = Math.sin(Math.PI * driftCycle);
        const lightVal = fade * smoothstep(0.45, 1.0, 0.5 + 0.5 * Math.sin(mt * gl.speed + gl.phase));
        addStar(wx, wy, lightVal);
      }

      // 10. Apply Brightness, Compute Emit & Multi-radius Glow
      for (let i = 0; i < count; i++) {
        const r = clamp(colorGrid[i * 3] * BRIGHTNESS, 0, 255);
        const g = clamp(colorGrid[i * 3 + 1] * BRIGHTNESS, 0, 255);
        const b = clamp(colorGrid[i * 3 + 2] * BRIGHTNESS, 0, 255);
        colorGrid[i * 3] = r;
        colorGrid[i * 3 + 1] = g;
        colorGrid[i * 3 + 2] = b;

        const lumaNorm = (r * LUMA[0] + g * LUMA[1] + b * LUMA[2]) / 255.0;
        const kg = KIND_GLOW[kindGrid[i]];
        emitGrid[i * 3] = (r + (NEON_GLOW[0] * lumaNorm - r) * NEON_SHARE) * kg;
        emitGrid[i * 3 + 1] = (g + (NEON_GLOW[1] * lumaNorm - g) * NEON_SHARE) * kg;
        emitGrid[i * 3 + 2] = (b + (NEON_GLOW[2] * lumaNorm - b) * NEON_SHARE) * kg;
      }

      for (let r = 0; r < hRows; r++) {
        for (let c = 0; c < hCols; c++) {
          const i00 = (r * 2 * cols + c * 2) * 3;
          const i01 = (r * 2 * cols + c * 2 + 1) * 3;
          const i10 = ((r * 2 + 1) * cols + c * 2) * 3;
          const i11 = ((r * 2 + 1) * cols + c * 2 + 1) * 3;
          const dst = (r * hCols + c) * 3;
          halfEmit[dst] = 0.25 * (emitGrid[i00] + emitGrid[i01] + emitGrid[i10] + emitGrid[i11]);
          halfEmit[dst + 1] = 0.25 * (emitGrid[i00 + 1] + emitGrid[i01 + 1] + emitGrid[i10 + 1] + emitGrid[i11 + 1]);
          halfEmit[dst + 2] = 0.25 * (emitGrid[i00 + 2] + emitGrid[i01 + 2] + emitGrid[i10 + 2] + emitGrid[i11 + 2]);
        }
      }

      boxBlurInto(emitGrid, emitTmp, glow0, rows, cols, 3, 2);
      boxBlurInto(halfEmit, halfTmp, glow1, hRows, hCols, 3, 3);
      boxBlurInto(halfEmit, halfTmp, glow2, hRows, hCols, 3, 10);

      const gData = glowImgData.data;
      for (let r = 0; r < rows; r++) {
        const hr = Math.min(hRows - 1, r >> 1);
        for (let c = 0; c < cols; c++) {
          const hc = Math.min(hCols - 1, c >> 1);
          const idx = r * cols + c;
          const hIdx = hr * hCols + hc;
          const vr = clamp(Math.round(GLOW_GAINS[0] * glow0[idx * 3] + GLOW_GAINS[1] * glow1[hIdx * 3] + GLOW_GAINS[2] * glow2[hIdx * 3]), 0, 255);
          const vg = clamp(Math.round(GLOW_GAINS[0] * glow0[idx * 3 + 1] + GLOW_GAINS[1] * glow1[hIdx * 3 + 1] + GLOW_GAINS[2] * glow2[hIdx * 3 + 1]), 0, 255);
          const vb = clamp(Math.round(GLOW_GAINS[0] * glow0[idx * 3 + 2] + GLOW_GAINS[1] * glow1[hIdx * 3 + 2] + GLOW_GAINS[2] * glow2[hIdx * 3 + 2]), 0, 255);
          gData[idx * 4] = vr;
          gData[idx * 4 + 1] = vg;
          gData[idx * 4 + 2] = vb;
          gData[idx * 4 + 3] = 255;
        }
      }
      glowSmallCtx.putImageData(glowImgData, 0, 0);

      // 11. Rasterize Crisp ASCII Characters into ImageData (Uint32Array)
      charBuf32.fill(0);
      let lettersCount = 0;

      for (let r = 0; r < rows; r++) {
        const pyStart = r * cellH;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const cr = colorGrid[idx * 3];
          const cg = colorGrid[idx * 3 + 1];
          const cb = colorGrid[idx * 3 + 2];
          const luma = cr * LUMA[0] + cg * LUMA[1] + cb * LUMA[2];
          if (luma < 7) continue;

          const k = kindGrid[idx];
          const rLen = rampLens[k];
          const level = clamp((luma / 255.0) * CHAR_GAIN, 0, 0.999);
          const chIdx = rampMap[k][Math.floor(level * rLen)];
          if (chIdx === blankIdx) continue;
          lettersCount++;

          const mask = glyphMasks[chIdx];
          const pxStart = c * cellW;
          // Dim smoke fades softly so "مريم" shines behind, while petals stay bold and opaque
          const alphaBase = luma < 45 ? clamp((luma - 7) / 38, 0.18, 1.0) : 1.0;

          for (let gy = 0; gy < cellH; gy++) {
            const rowOffset = (pyStart + gy) * width + pxStart;
            const maskOffset = gy * cellW;
            for (let gx = 0; gx < cellW; gx++) {
              const m = mask[maskOffset + gx];
              const pr = clamp(Math.round(cr * m), 0, 255);
              const pg = clamp(Math.round(cg * m), 0, 255);
              const pb = clamp(Math.round(cb * m), 0, 255);
              const pa = clamp(Math.round(alphaBase * (110 + 145 * ((m - CELL_FILL) / (1 - CELL_FILL + 1e-5)))), 0, 255);
              if (isLittleEndian) {
                charBuf32[rowOffset + gx] = (pa << 24) | (pb << 16) | (pg << 8) | pr;
              } else {
                const p4 = (rowOffset + gx) * 4;
                charImgData.data[p4] = pr;
                charImgData.data[p4 + 1] = pg;
                charImgData.data[p4 + 2] = pb;
                charImgData.data[p4 + 3] = pa;
              }
            }
          }
        }
      }
      charCtx.putImageData(charImgData, 0, 0);

      return {
        bloomPct: Math.round(avgBloom * 100),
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
