/*
 * NOTICE (Phase 0 License Audit — Pending Author Permission / Clean-Room Replacement):
 * Contains flower geometry constants, curve control points, and helper math ported from
 * "Glowing Lilies" (glowing_lilies.py) by Halil Çolak (@diamondart.dev).
 * Upstream page: https://halilcolak.com/en/kaynak-kodlar/isiyan-lilyum
 * Upstream copyright notice: © 2027 Halil Çolak. All rights reserved. (No OSI open-source license published.)
 * See THIRD_PARTY_NOTICES.md and docs/licensing/PERMISSION_REQUESTS.md.
 */
(() => {
  "use strict";

  const SEED = 11;

  // x, y, z, axis, size, spin, nod(deg), shine, glow, antherIdx, stamenAxis
  const LILIES = [
    [0.53, 0.59, 0.00, [0.03, 0.62, 0.78], 0.52, 8.0, -0.373, 0.9943, 1.0465, 0, [0.03, 0.74, 0.67]],
    [0.29, 1.13, 0.06, [-0.50, 0.42, 0.75], 0.49, 22.0, -1.732, 0.9218, 0.9738, 1, [-0.40, 0.55, 0.73]],
  ];

  const PETAL_WIDTH = 0.31;
  const SEPAL_WIDTH = 0.23;
  const PETAL_STEPS = [148, 44];
  const CURVE_STEPS = 240;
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
  const FIBERS = 120;
  const FIBER_ROOT = [0.60, 1.84];
  const FIBER_TARGETS = [
    [0.53, 0.64], [0.33, 1.17], [0.69, 1.31], [0.93, 0.63], [0.96, 1.04], [0.12, 1.30],
    [0.10, 0.92], [0.88, 0.90], [0.42, 0.82], [0.82, 1.38], [0.58, 0.75], [0.45, 1.05],
    [0.25, 1.42], [0.75, 1.02],
  ];
  const FIBER_WIDTH = 0.0045;

  const SWAY = 4.949;
  const ROLL = 0.6046;
  const CAUSTIC_ANGLE = 1.7136;
  const SPARKLES = 300;
  const GLITTER = 140;
  const GLITTER_SPREAD = 0.22;
  const SMOKE_REACH = 0.13;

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
  const ANTHER_COLORS = [
    [[104, 20, 50], [178, 52, 88]],
    [[150, 78, 34], [232, 150, 72]],
  ];

  const FILAMENT_M = 3, ANTHER_M = 4, STIGMA_M = 5, PISTIL_M = 7;
  const RAMPS = [" .,:;~", ".,:;+*#", ".,:;+*", ".:+*", ".:;+*", ".:+*", ".+*", "=+*"];
  const WORD_LIST = [
    "mist",
    "stem",
    "peonylightsilk",
    "light",
    "smoke",
    "love",
    "*+\u00b7",
  ];
  const EDGE_GLYPHS = "/\\|-_^v().,':";
  const TAU = Math.PI * 2;
  const ORIGIN_X = 0.52;
  const ORIGIN_Y = 0.96;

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
      uniform(lo, hi) { return lo + (hi - lo) * random(); },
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
      int(lo, hi) { return lo + Math.floor(random() * (hi - lo)); },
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

  function mulMat3(a, b) {
    const out = new Float32Array(9);
    for (let i = 0; i < 3; i++) {
      const i3 = i * 3;
      const a0 = a[i3], a1 = a[i3 + 1], a2 = a[i3 + 2];
      out[i3] = a0 * b[0] + a1 * b[3] + a2 * b[6];
      out[i3 + 1] = a0 * b[1] + a1 * b[4] + a2 * b[7];
      out[i3 + 2] = a0 * b[2] + a1 * b[5] + a2 * b[8];
    }
    return out;
  }

  function transpose3(m) {
    return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  }

  function rowVecMulMat(v, m) {
    return [
      v[0] * m[0] + v[1] * m[3] + v[2] * m[6],
      v[0] * m[1] + v[1] * m[4] + v[2] * m[7],
      v[0] * m[2] + v[1] * m[5] + v[2] * m[8],
    ];
  }

  function matMulColVec(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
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

  function computeCurvesForBloom(bloom, outArr, offsetFloats) {
    const knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const stepLen = 1.0 / CURVE_STEPS;
    const stride = CURVE_STEPS + 1;
    for (let kind = 0; kind < 2; kind++) {
      const opened = PETAL_PROFILE[kind];
      let rAcc = 0.05;
      let hAcc = -0.10 * (1.0 - bloom);
      const rowBase = offsetFloats + kind * stride * 4;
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
        const p = rowBase + i * 4;
        outArr[p] = sn;
        outArr[p + 1] = cs;
        outArr[p + 2] = rAcc;
        outArr[p + 3] = hAcc;
      }
    }
  }

  function buildLilyData(spec, lilyIndex, rng) {
    const [x, y, z, axis, size, spin, nod, shine, glow, antherIdx, stamenAxis] = spec;
    const steps0 = PETAL_STEPS[0];
    const steps1 = PETAL_STEPS[1];
    const center = world(x, y, z);
    const frame = flowerFrame(axis, (spin * Math.PI) / 180);
    const antherDark = ANTHER_COLORS[antherIdx][0];
    const antherBright = ANTHER_COLORS[antherIdx][1];
    const lean = rng.uniform(0, TAU);
    const nodMat = rotation([Math.cos(lean), 0, Math.sin(lean)], (nod * Math.PI) / 180);

    const refCurves = new Float32Array(2 * (CURVE_STEPS + 1) * 4);
    computeCurvesForBloom(1.0, refCurves, 0);

    const perPetal = steps0 * steps1;
    const totalPts = 6 * perPetal;
    const stride = CURVE_STEPS + 1;

    const pAttr0 = new Float32Array(totalPts * 4);
    const pAttr1 = new Float32Array(totalPts * 4);
    const pColor = new Float32Array(totalPts * 3);

    const pKind = new Uint8Array(totalPts);
    const pStep = new Uint16Array(totalPts);
    const pCosPhi = new Float32Array(totalPts);
    const pSinPhi = new Float32Array(totalPts);
    const pAcross = new Float32Array(totalPts);
    const pLift = new Float32Array(totalPts);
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
        const key = (kind * stride + stepIdx) * 4;
        const sn = refCurves[key];
        const cs = refCurves[key + 1];
        const radBase = refCurves[key + 2];
        const hBase = refCurves[key + 3];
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

          pAttr0[gIdx * 4] = kind;
          pAttr0[gIdx * 4 + 1] = stepIdx;
          pAttr0[gIdx * 4 + 2] = cPhi;
          pAttr0[gIdx * 4 + 3] = sPhi;

          pAttr1[gIdx * 4] = across;
          pAttr1[gIdx * 4 + 1] = lift;
          pAttr1[gIdx * 4 + 2] = shimmer;

          pColor[gIdx * 3] = pc[0] * shine;
          pColor[gIdx * 3 + 1] = pc[1] * shine;
          pColor[gIdx * 3 + 2] = pc[2] * shine;

          const radial = radBase - lift * cs;
          const height = hBase + lift * sn;
          refGrid[pIdx * 3] = (radial * cPhi - across * sPhi) * size;
          refGrid[pIdx * 3 + 1] = height * size;
          refGrid[pIdx * 3 + 2] = (radial * sPhi + across * cPhi) * size;
        }
      }
      const areaSlice = sheetArea(refGrid, steps0, steps1);
      for (let m = 0; m < perPetal; m++) {
        const gIdx = k * perPetal + m;
        pAttr1[gIdx * 4 + 3] = areaSlice[m];
        pArea[gIdx] = areaSlice[m];
      }
    }

    const stAx = matMulColVec(frame, stamenAxis);
    const up = normalize3(stAx[0], stAx[1], stAx[2]);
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

      const nPath = 48;
      const path = bezier([p0, p1, p2, p3], nPath);
      const radii = new Float32Array(nPath);
      for (let i = 0; i < nPath; i++) {
        const t = i / (nPath - 1);
        radii[i] = pistil ? 0.016 + 0.006 * t : 0.012 - 0.004 * t;
      }
      const tb = buildTube(path, nPath, radii, 10);
      const baseCol = pistil ? PISTIL_COLOR : FILAMENT_COLOR;
      const lCol = new Float32Array(tb.pos.length);
      for (let i = 0; i < tb.area.length; i++) {
        const w = FILAMENT_LIGHT * tb.area[i] * size * size * glow;
        lCol[i * 3] = baseCol[0] * w;
        lCol[i * 3 + 1] = baseCol[1] * w;
        lCol[i * 3 + 2] = baseCol[2] * w;
      }
      linePosList.push(tb.pos);
      lineColorList.push(lCol);

      const subPath = path.slice(4 * 3);
      antherPosList.push(subPath);
      antherNrmList.push(new Float32Array(subPath.length));
      const ak = new Uint8Array(nPath - 4);
      ak.fill(pistil ? PISTIL_M : FILAMENT_M);
      antherKindList.push(ak);

      if (pistil) {
        const bCount = 700;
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
        const nBar = 18;
        const bar = new Float32Array(nBar * 3);
        const barR = new Float32Array(nBar);
        const tIdx1 = nPath - 1;
        const tIdx0 = nPath - 6;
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
        const atb = buildTube(bar, nBar, barR, 12);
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

    const antherPos = concatF32(antherPosList);
    const antherNrm = concatF32(antherNrmList);
    const antherKindRaw = concatU8(antherKindList);
    const antherKindF32 = new Float32Array(antherKindRaw.length);
    for (let i = 0; i < antherKindRaw.length; i++) antherKindF32[i] = antherKindRaw[i];

    return {
      lilyIndex,
      center,
      frame,
      nodMatT: transpose3(nodMat),
      size,
      shine,
      glow,
      antherDark,
      antherBright,
      count: totalPts,
      pAttr0,
      pAttr1,
      pColor,
      pKind,
      pStep,
      pCosPhi,
      pSinPhi,
      pAcross,
      pLift,
      pArea,
      linePos: concatF32(linePosList),
      lineColor: concatF32(lineColorList),
      antherPos,
      antherNrm,
      antherKind: antherKindF32,
    };
  }

  function buildBudData(rng) {
    const base = world(...BUD_BASE);
    const frame = flowerFrame(BUD_AXIS, 0);
    const lean = rng.uniform(0, TAU);
    const nodMat = rotation([Math.cos(lean), 0, Math.sin(lean)], (BUD_NOD * Math.PI) / 180);
    const ns = 130;
    const na = 110;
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
        const w = rowVecMulMat([lx, ly, lz], frame);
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
    const paint = new Float32Array(total * 3);
    for (let i = 0; i < total; i++) {
      const sc = area[i] * BUD_GLOW;
      paint[i * 3] = color[i * 3] * sc;
      paint[i * 3 + 1] = color[i * 3 + 1] * sc;
      paint[i * 3 + 2] = color[i * 3 + 2] * sc;
    }
    return { base, nodMatT: transpose3(nodMat), pos, paint, area, count: total };
  }

  function buildGreeneryData(rng, worldSpanY = 1.82) {
    const posList = [];
    const paintList = [];
    const swayList = [];

    // Extend stems smoothly down to the bottom edge on tall portrait screens
    // without altering the desktop bouquet geometry (worldSpanY === 1.82).
    const stemSpecs = STEMS.map(([pts, radius]) => [pts.slice(), radius]);
    if (worldSpanY > 1.90) {
      const bottomY = ORIGIN_Y + worldSpanY * 0.5 + 0.08;
      if (bottomY > 1.88) {
        for (const [pts, radius] of STEMS) {
          const last = pts[pts.length - 1];
          const extPts = [
            [last[0], last[1] - 0.02],
            [last[0] + (last[0] - 0.60) * 0.1, last[1] + (bottomY - last[1]) * 0.33],
            [0.60 + (last[0] - 0.60) * 0.55, last[1] + (bottomY - last[1]) * 0.67],
            [0.60 + (last[0] - 0.60) * 0.4, bottomY],
          ];
          stemSpecs.push([extPts, radius]);
        }
      }
    }

    for (const [pts, radius] of stemSpecs) {
      const isExt = pts[0][1] > 1.75;
      const n = isExt ? 160 : 220;
      const around = 22;
      const path = bezier(pts.map(([x, y]) => world(x, y, STEM_DEPTH)), n);
      const tb = buildTube(path, n, radius, around);
      const count = tb.area.length;
      const paint = new Float32Array(count * 3);
      const sw = new Float32Array(count);
      for (let i = 0; i < n; i++) {
        const u = 1 - i / (n - 1);
        for (let j = 0; j < around; j++) {
          const idx = i * around + j;
          const sc = tb.area[idx] * STEM_LIGHT;
          paint[idx * 3] = STEM_COLOR[0] * sc;
          paint[idx * 3 + 1] = STEM_COLOR[1] * sc;
          paint[idx * 3 + 2] = STEM_COLOR[2] * sc;
          sw[idx] = isExt ? 0.02 * u : 0.25 * u;
        }
      }
      posList.push(tb.pos);
      paintList.push(paint);
      swayList.push(sw);
    }

    for (const [pts, width, twist, depth] of LEAVES) {
      const n = 140;
      const m = 16;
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
      const area = sheetArea(grid, n, m);
      const paint = new Float32Array(n * m * 3);
      for (let i = 0; i < area.length; i++) {
        paint[i * 3] = col[i * 3] * area[i];
        paint[i * 3 + 1] = col[i * 3 + 1] * area[i];
        paint[i * 3 + 2] = col[i * 3 + 2] * area[i];
      }
      posList.push(grid);
      paintList.push(paint);
      swayList.push(sw);
    }

    for (let i = 0; i < FIBERS; i++) {
      const n = 260;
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
      const paint = new Float32Array(n * 3);
      const sw = new Float32Array(n);
      const baseStrength = FIBER_LIGHT * Math.pow(rng.uniform(0.15, 1.0), 1.6);
      const fCol = FIBER_COLORS[rng.choice(FIBER_CHANCE)];
      rng.random();
      rng.random();
      for (let j = 0; j < n; j++) {
        const u = n > 1 ? j / (n - 1) : 0;
        const seg = Math.hypot(grad2[j * 3], grad2[j * 3 + 1], grad2[j * 3 + 2]);
        const area = seg * FIBER_WIDTH;
        const str = baseStrength * smoothstep(1.0, 0.75, u) * smoothstep(0.0, 0.1, u) * area;
        paint[j * 3] = fCol[0] * str;
        paint[j * 3 + 1] = fCol[1] * str;
        paint[j * 3 + 2] = fCol[2] * str;
        sw[j] = u * 0.85;
      }
      posList.push(path);
      paintList.push(paint);
      swayList.push(sw);
    }

    let total = 0;
    for (const sw of swayList) total += sw.length;
    const pos = new Float32Array(total * 3);
    const paint = new Float32Array(total * 3);
    const sway = new Float32Array(total);
    let off = 0;
    for (let k = 0; k < swayList.length; k++) {
      pos.set(posList[k], off * 3);
      paint.set(paintList[k], off * 3);
      sway.set(swayList[k], off);
      off += swayList[k].length;
    }
    return { pos, paint, sway, count: total };
  }

  function cpuBoxBlur(grid, tmp, rows, cols, radius) {
    const denom = 2 * radius + 1;
    for (let r = 0; r < rows; r++) {
      const off = r * cols;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        if (k >= 0 && k < cols) sum += grid[off + k];
      }
      for (let c = 0; c < cols; c++) {
        tmp[off + c] = sum / denom;
        const rem = c - radius;
        const add = c + radius + 1;
        if (rem >= 0) sum -= grid[off + rem];
        if (add < cols) sum += grid[off + add];
      }
    }
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        if (k >= 0 && k < rows) sum += tmp[k * cols + c];
      }
      for (let r = 0; r < rows; r++) {
        grid[r * cols + c] = sum / denom;
        const rem = r - radius;
        const add = r + radius + 1;
        if (rem >= 0) sum -= tmp[rem * cols + c];
        if (add < rows) sum += tmp[add * cols + c];
      }
    }
  }

  function buildAuraTextureData(lilies, bud, peonyScene, worldSpanX, worldSpanY) {
    const aRows = 120;
    const aCols = Math.max(80, Math.round(aRows * (worldSpanX / worldSpanY)));
    const grid = new Float32Array(aRows * aCols);
    const tmp = new Float32Array(aRows * aCols);
    const stride = CURVE_STEPS + 1;
    const refCurves = new Float32Array(2 * stride * 4);
    computeCurvesForBloom(1.0, refCurves, 0);

    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;

    for (const l of lilies) {
      const f = l.frame;
      for (let i = 0; i < l.count; i += 4) {
        const key = (l.pKind[i] * stride + l.pStep[i]) * 4;
        const sn = refCurves[key], cs = refCurves[key + 1], rad = refCurves[key + 2], h = refCurves[key + 3];
        const lift = l.pLift[i];
        const radial = rad - lift * cs;
        const height = h + lift * sn;
        const across = l.pAcross[i];
        const lx = (radial * l.pCosPhi[i] - across * l.pSinPhi[i]) * l.size;
        const ly = height * l.size;
        const lz = (radial * l.pSinPhi[i] + across * l.pCosPhi[i]) * l.size;
        const wx = lx * f[0] + ly * f[3] + lz * f[6] + l.center[0];
        const wy = lx * f[1] + ly * f[4] + lz * f[7] + l.center[1];
        const col = Math.floor(((wx + halfX) / worldSpanX) * aCols);
        const row = Math.floor(((wy + halfY) / worldSpanY) * aRows);
        if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
          grid[row * aCols + col] += l.pArea[i] * 4.0;
        }
      }
    }
    for (let i = 0; i < bud.count; i += 4) {
      const wx = bud.pos[i * 3] + bud.base[0];
      const wy = bud.pos[i * 3 + 1] + bud.base[1];
      const col = Math.floor(((wx + halfX) / worldSpanX) * aCols);
      const row = Math.floor(((wy + halfY) / worldSpanY) * aRows);
      if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
        grid[row * aCols + col] += bud.area[i] * 4.0;
      }
    }

    if (peonyScene && peonyScene.peonies) {
      for (const pe of peonyScene.peonies) {
        const col = Math.floor(((pe.center[0] + halfX) / worldSpanX) * aCols);
        const row = Math.floor(((pe.center[1] + halfY) / worldSpanY) * aRows);
        if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
          grid[row * aCols + col] += 0.085;
        }
      }
    }

    const reach = Math.max(2, Math.round((SMOKE_REACH / worldSpanX) * aCols));
    cpuBoxBlur(grid, tmp, aRows, aCols, reach);
    cpuBoxBlur(grid, tmp, aRows, aCols, reach);

    const sorted = Float32Array.from(grid).sort();
    const p995 = Math.max(1e-6, sorted[Math.floor(sorted.length * 0.995)]);
    const out = new Uint8Array(aRows * aCols * 4);
    for (let i = 0; i < grid.length; i++) {
      const val = Math.round(Math.sqrt(clamp(grid[i] / p995, 0, 1)) * 255);
      out[i * 4] = val;
      out[i * 4 + 1] = val;
      out[i * 4 + 2] = val;
      out[i * 4 + 3] = 255;
    }
    return { width: aCols, height: aRows, data: out };
  }

  window.LiliesData = {
    SEED,
    LILIES,
    CURVE_STEPS,
    STAMEN_SCALE,
    FIBER_ROOT,
    ORIGIN_X,
    ORIGIN_Y,
    SWAY,
    ROLL,
    CAUSTIC_ANGLE,
    SPARKLES,
    GLITTER,
    GLITTER_SPREAD,
    RAMPS,
    WORD_LIST,
    EDGE_GLYPHS,
    TAU,
    makeRng,
    clamp,
    smoothstep,
    easeOutCubic,
    spike,
    normalize3,
    cross3,
    world,
    rotation,
    mulMat3,
    transpose3,
    rowVecMulMat,
    matMulColVec,
    flowerFrame,
    valueNoise,
    fbm,
    bezier,
    gradientPath,
    sheetArea,
    buildTube,
    mixRgb,
    cpuBoxBlur,
    computeCurvesForBloom,
    buildLilyData,
    buildBudData,
    buildGreeneryData,
    buildAuraTextureData,
  };
})();
