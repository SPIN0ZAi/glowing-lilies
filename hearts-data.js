/*
 * Clean-Room Analytical Ribbon Heart & Floating Ornament Sculptor
 * Copyright (c) 2026 Soulaimane Ben Louaret — MIT License
 * Uses classical parametric heart, butterfly, blossom, star, balloon, and ring equations.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SEED = 13;

  const FRAME_WIDTH = 740.0;
  const CAMERA_CENTER = [460.0, 415.0];

  const RIBBON_LIGHT = 1.10;
  const RIBBON_WIDTH = 1.26;
  const HAIR_LIGHT = 1.0;
  const HAIRS = 7;
  const HAIR_SPREAD = 1.20;
  const TWIST = 0.95;
  const SHEEN_LIGHT = 1.1;

  const FIBERS = 34;
  const FIBER_SPREAD = 92.0;
  const FIBER_LIGHT = 0.46;
  const FIBER_ROOT = [445.0, 820.0];

  const SHARDS = 34;
  const SHARD_LIGHT = 1.0;
  const SPARKLES = 22;

  function makeRng(seed) {
    let state = (seed >>> 0) || 1;
    function random() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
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

  function valueNoise2D(x, y, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smoothstep(0, 1, x - xi);
    const fy = smoothstep(0, 1, y - yi);
    function corner(ix, iy) {
      const n = Math.sin((xi + ix) * 127.1 + (yi + iy) * 311.7 + seed * 74.7) * 43758.5453123;
      return n - Math.floor(n);
    }
    const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * fx;
    const bot = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * fx;
    return top + (bot - top) * fy;
  }

  function spline2D(points, count) {
    const n = points.length;
    const padded = [[2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]], ...points,
      [2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]]];
    const out = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      const place = clamp(t, 0, 1) * (n - 1);
      const index = Math.min(Math.floor(place), n - 2);
      const f = place - index;
      const f2 = f * f;
      const f3 = f2 * f;
      const a = padded[index], b = padded[index + 1], c = padded[index + 2], d = padded[index + 3];
      out[i * 2] = 0.5 * (2 * b[0] + (c[0] - a[0]) * f + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * f2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * f3);
      out[i * 2 + 1] = 0.5 * (2 * b[1] + (c[1] - a[1]) * f + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * f2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * f3);
    }
    return out;
  }

  function evenPath(points, step) {
    const fineN = 280;
    const fine = spline2D(points, fineN);
    for (let pass = 0; pass < 8; pass++) {
      for (let i = 1; i < fineN - 1; i++) {
        fine[i * 2] = 0.25 * fine[(i - 1) * 2] + 0.5 * fine[i * 2] + 0.25 * fine[(i + 1) * 2];
        fine[i * 2 + 1] = 0.25 * fine[(i - 1) * 2 + 1] + 0.5 * fine[i * 2 + 1] + 0.25 * fine[(i + 1) * 2 + 1];
      }
    }
    const len = new Float32Array(fineN);
    for (let i = 1; i < fineN; i++) {
      len[i] = len[i - 1] + Math.hypot(fine[i * 2] - fine[(i - 1) * 2], fine[i * 2 + 1] - fine[(i - 1) * 2 + 1]);
    }
    const total = len[fineN - 1];
    const count = Math.max(8, Math.ceil(total / Math.max(step, 1e-5)));
    const out = new Float32Array(count * 2);
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const target = (total * i) / (count - 1);
      while (cursor < fineN - 2 && len[cursor + 1] < target) cursor++;
      const span = Math.max(1e-7, len[cursor + 1] - len[cursor]);
      const alpha = clamp((target - len[cursor]) / span, 0, 1);
      out[i * 2] = fine[cursor * 2] + (fine[(cursor + 1) * 2] - fine[cursor * 2]) * alpha;
      out[i * 2 + 1] = fine[cursor * 2 + 1] + (fine[(cursor + 1) * 2 + 1] - fine[cursor * 2 + 1]) * alpha;
    }
    return out;
  }

  function normals(path) {
    const n = path.length / 2;
    const out = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(n - 1, i + 1);
      const dx = path[i1 * 2] - path[i0 * 2];
      const dy = path[i1 * 2 + 1] - path[i0 * 2 + 1];
      const d = Math.max(Math.hypot(dx, dy), 1e-6);
      out[i * 2] = -dy / d;
      out[i * 2 + 1] = dx / d;
    }
    return out;
  }

  function toNorm(px, py) {
    return [(px - CAMERA_CENTER[0]) / FRAME_WIDTH, (CAMERA_CENTER[1] - py) / FRAME_WIDTH];
  }

  /**
   * Classical parametric heart coordinates centered near [460, 405]:
   * x(t) = 16 sin^3(t), y(t) = -(13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t))
   */
  function evalParametricHeart(theta, scale = 19.8, cx = 460, cy = 408) {
    const s = Math.sin(theta);
    const x = 16 * s * s * s;
    const y = -(13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta));
    return [cx + x * scale, cy + y * scale];
  }

  function buildAnalyticalHeartSpec() {
    const leftOutline = [];
    const rightOutline = [];
    for (let i = 0; i <= 14; i++) {
      const t = Math.PI - (i / 14) * Math.PI; // bottom cusp pi -> top cleft 0
      rightOutline.push(evalParametricHeart(t, 19.8, 460, 408));
      leftOutline.push(evalParametricHeart(-t, 19.8, 460, 408));
    }

    // Layered calligraphy swirls derived parametrically inside & across the heart
    const strokes = [
      [leftOutline, 24, 0.96, [0.58, 0.08]],
      [rightOutline, 24, 0.96, [0.58, 0.08]],
    ];

    // Inner parallel contour ribbons scaled concentrically inside each lobe
    for (const [scaleF, rotOff, w, lgt, sh] of [
      [0.84, 0.04, 34, 1.05, [0.95, 0.16]],
      [0.70, -0.05, 24, 0.85, [0.16, 0.22]],
    ]) {
      const rArc = [];
      const lArc = [];
      for (let i = 0; i <= 12; i++) {
        const t = Math.PI * (0.12 + 0.78 * (i / 12));
        rArc.push(evalParametricHeart(t + rotOff, 19.8 * scaleF, 460, 412));
        lArc.push(evalParametricHeart(-t - rotOff, 19.8 * scaleF, 460, 412));
      }
      strokes.push([rArc, w, lgt, sh], [lArc, w, lgt, sh]);
    }

    // Cross-waists: sweeping diagonal S-ribbons bridging left & right halves
    for (const sign of [-1, 1]) {
      const sCurve = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const x = 460 + sign * (-145 + 310 * u + 45 * Math.sin(TAU * u));
        const y = 625 - 265 * u + 36 * Math.sin(Math.PI * 2 * u);
        sCurve.push([x, y]);
      }
      strokes.push([sCurve, 28, 1.05, [0.85, 0.22]]);
    }

    // Archimedean calligraphy volutes nested inside upper lobes & lower apex
    for (const [cx, cy, rMax, spin, turns, w, lgt] of [
      [335, 245, 76, 1, 1.35, 24, 1.08],
      [585, 245, 76, -1, 1.35, 24, 1.08],
      [430, 610, 46, 1, 1.25, 16, 1.12],
    ]) {
      const spiral = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const ang = spin * TAU * turns * u - Math.PI * 0.4;
        const r = rMax * (1.0 - 0.72 * u);
        spiral.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      strokes.push([spiral, w, lgt, [0.35, 0.18]]);
    }

    // Delicate outer crest wisps framing left & right shoulders
    for (const sign of [-1, 1]) {
      const crest = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const th = sign * (Math.PI * (0.18 + 0.38 * u));
        const pt = evalParametricHeart(th, 19.8 * (0.94 + 0.08 * Math.sin(Math.PI * u)), 460, 405);
        crest.push(pt);
      }
      strokes.push([crest, 30, 0.78, [0.42, 0.20]]);
    }

    return { strokes, outline: [leftOutline, rightOutline], fiberIdx: [0, 1, 2, 3], seed: SEED };
  }

  function makeExtraShapes() {
    const cx = 460, cy = 400;

    // 1. Monarch / Swallowtail Butterfly
    const bfOutL = [], bfOutR = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI;
      const r = 135 * (0.72 + 0.52 * Math.sin(2.0 * t) + 0.26 * Math.cos(t));
      bfOutR.push([cx + 12 + r * Math.sin(t) * 1.38, cy - 28 - r * Math.cos(t) * 1.04]);
      bfOutL.push([cx - 12 - r * Math.sin(t) * 1.38, cy - 28 - r * Math.cos(t) * 1.04]);
    }
    const bfStrokes = [
      [bfOutL, 26, 1.05, [0.55, 0.12]],
      [bfOutR, 26, 1.05, [0.55, 0.12]],
      [[[cx, cy - 125], [cx - 28, cy - 195], [cx - 64, cy - 235]], 12, 1.1, null],
      [[[cx, cy - 125], [cx + 28, cy - 195], [cx + 64, cy - 235]], 12, 1.1, null],
      [[[cx, cy - 132], [cx, cy + 165]], 20, 1.0, [0.45, 0.25]],
      [[[cx + 18, cy - 42], [cx + 185, cy - 185], [cx + 265, cy - 95], [cx + 145, cy + 18], [cx + 16, cy - 14]], 24, 0.95, [0.4, 0.18]],
      [[[cx - 18, cy - 42], [cx - 185, cy - 185], [cx - 265, cy - 95], [cx - 145, cy + 18], [cx - 16, cy - 14]], 24, 0.95, [0.4, 0.18]],
      [[[cx + 18, cy + 8], [cx + 180, cy + 82], [cx + 150, cy + 205], [cx + 55, cy + 145], [cx + 14, cy + 34]], 22, 0.85, [0.7, 0.22]],
      [[[cx - 18, cy + 8], [cx - 180, cy + 82], [cx - 150, cy + 205], [cx - 55, cy + 145], [cx - 14, cy + 34]], 22, 0.85, [0.7, 0.22]],
    ];

    // 2. Five-Petal Notched Sakura Blossom
    const skStrokes = [];
    const skPolyA = [], skPolyB = [];
    for (let p = 0; p < 5; p++) {
      const a0 = -Math.PI * 0.5 + (p / 5) * TAU;
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const a = a0 + (u - 0.5) * 1.05;
        const cleft = 1.0 - 0.22 * Math.exp(-(((u - 0.5) / 0.11) ** 2));
        const r = (45 + 245 * Math.sin(Math.PI * u)) * cleft;
        const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
        pts.push([px, py]);
        if (p < 3) skPolyA.push([px, py]);
        else skPolyB.push([px, py]);
      }
      skStrokes.push([pts, 25, 1.02, [0.5, 0.16]]);
      skStrokes.push([[[cx + 28 * Math.cos(a0), cy + 28 * Math.sin(a0)], [cx + 165 * Math.cos(a0), cy + 165 * Math.sin(a0)]], 12, 0.72, null]);
    }

    // 3. Party Balloon & Curling Ribbon String
    const blLeft = [], blRight = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const th = u * Math.PI;
      const y = 130 + u * 355;
      const w = 185 * Math.sin(th) * (1.12 - 0.26 * u);
      blRight.push([cx + w, y]);
      blLeft.push([cx - w, y]);
    }
    const blStrokes = [
      [blLeft, 26, 1.02, [0.35, 0.14]],
      [blRight, 26, 1.02, [0.35, 0.14]],
      [[[382, 232], [335, 295], [342, 378], [380, 442]], 20, 1.25, [0.5, 0.25]],
      [[[452, 488], [468, 502], [448, 506], [464, 488]], 16, 1.05, null],
      [[[460, 505], [435, 575], [488, 635], [442, 695], [472, 748]], 14, 0.92, [0.55, 0.25]],
    ];

    // 4. Celestial 4-Point + 8-Point Sparkle Star
    const stPts = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU - Math.PI * 0.5;
      const r = i % 4 === 0 ? 275 : (i % 2 === 0 ? 155 : 68);
      stPts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    const stStrokes = [
      [stPts.slice(0, 9), 26, 1.08, [0.5, 0.14]],
      [stPts.slice(8, 17), 26, 1.08, [0.5, 0.14]],
      [[[cx, cy - 235], [cx, cy + 235]], 18, 1.20, [0.5, 0.2]],
      [[[cx - 235, cy], [cx + 235, cy]], 18, 1.20, [0.5, 0.2]],
      [[[cx - 140, cy - 140], [cx + 140, cy + 140]], 14, 0.95, null],
      [[[cx + 140, cy - 140], [cx - 140, cy + 140]], 14, 0.95, null],
    ];

    // 5. Diamond Wedding Ring
    const rgL = [], rgR = [], rgIn = [];
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI * 0.5 + (i / 12) * Math.PI;
      rgR.push([cx + 198 * Math.cos(a), 472 + 198 * Math.sin(a)]);
      rgL.push([cx - 198 * Math.cos(a), 472 + 198 * Math.sin(a)]);
    }
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU;
      rgIn.push([cx + 162 * Math.cos(a), 472 + 162 * Math.sin(a)]);
    }
    const rgStrokes = [
      [rgL, 26, 1.08, [0.42, 0.18]],
      [rgR, 26, 1.08, [0.42, 0.18]],
      [rgIn.slice(0, 9), 18, 0.84, [0.50, 0.20]],
      [rgIn.slice(8, 17), 18, 0.84, [0.50, 0.20]],
      [[[460, 276], [376, 192], [408, 140], [512, 140], [544, 192], [460, 276]], 22, 1.25, [0.52, 0.18]],
      [[[376, 192], [428, 194], [460, 192], [492, 194], [544, 192]], 14, 1.10, [0.50, 0.25]],
      [[[408, 140], [432, 192], [460, 274], [488, 192], [512, 140]], 13, 1.05, null],
      [[[460, 112], [460, 76]], 12, 1.20, null],
      [[[382, 126], [352, 96]], 11, 1.10, null],
      [[[538, 126], [568, 96]], 11, 1.10, null],
    ];

    return {
      butterfly: { strokes: bfStrokes, outline: [bfOutL, bfOutR], fiberIdx: [0, 1, 5, 6], seed: 19 },
      sakura: { strokes: skStrokes, outline: [skPolyA, skPolyB], fiberIdx: [0, 2, 4, 6, 8], seed: 31 },
      balloon: { strokes: blStrokes, outline: [blLeft, blRight], fiberIdx: [0, 1, 4], seed: 43 },
      star: { strokes: stStrokes, outline: [stPts.slice(0, 9), stPts.slice(8, 17)], fiberIdx: [0, 1], seed: 53 },
      ring: { strokes: rgStrokes, outline: [rgL, rgR], fiberIdx: [0, 1], seed: 61 },
    };
  }

  const SHAPE_CACHE = {};
  let HEART_SPEC = null;
  let EXTRA_SHAPES = null;

  function buildCanonicalRibbonShape(shapeKey = "heart") {
    if (SHAPE_CACHE[shapeKey]) return SHAPE_CACHE[shapeKey];
    if (!HEART_SPEC) HEART_SPEC = buildAnalyticalHeartSpec();
    if (shapeKey !== "heart" && !EXTRA_SHAPES) EXTRA_SHAPES = makeExtraShapes();

    const spec = shapeKey === "heart" || !EXTRA_SHAPES[shapeKey] ? HEART_SPEC : EXTRA_SHAPES[shapeKey];
    const activeStrokes = spec.strokes;
    const activeOutline = spec.outline;
    const rng = makeRng(spec.seed);
    const k = 0.38;

    const posSideList = [];
    const wave0List = [];
    const wave1List = [];

    for (const [points, rawWidth, light, sheen] of activeStrokes) {
      const step = 0.62 / k;
      const width = rawWidth * RIBBON_WIDTH;
      const path = evenPath(points, step);
      const side = normals(path);
      const count = path.length / 2;
      const length = count * step;
      const twist0 = rng.uniform(0, TAU);
      const bend0 = rng.uniform(0, TAU);
      const lean = rng.random() < 0.5 ? -1 : 1;
      const seed = Math.floor(rng.random() * 1000);
      const grain = rng.uniform(0, 50);
      const columns = Math.max(5, Math.ceil((width * k) / 0.62));
      const dA_norm = (step / FRAME_WIDTH) * (width / columns / FRAME_WIDTH);

      const posSide = new Float32Array(count * columns * 4);
      const wave0 = new Float32Array(count * columns * 4);
      const wave1 = new Float32Array(count * columns * 4);
      let idx = 0;

      for (let i = 0; i < count; i++) {
        const u = i / Math.max(1, count - 1);
        const profile = Math.pow(clamp(Math.sin(Math.PI * u), 0, 1), 0.62);
        const [nx, ny] = toNorm(path[i * 2], path[i * 2 + 1]);
        const sx = side[i * 2];
        const sy = -side[i * 2 + 1];
        const shineVal = sheen ? SHEEN_LIGHT * Math.exp(-(((u - sheen[0]) / sheen[1]) ** 2)) : 0.0;

        for (let c = 0; c < columns; c++) {
          const across = -1 + (2 * c) / Math.max(1, columns - 1);
          const streak = valueNoise2D(across * width * 0.16 + grain, (u * length) / 90 + grain, seed);
          const fine = valueNoise2D(across * width * 0.50 + grain, (u * length) / 160, seed + 1);
          const edge = Math.exp(-(((across * lean - 0.90) / 0.10) ** 2)) + 0.45 * Math.exp(-(((across * lean + 0.93) / 0.08) ** 2));
          let paint = 0.22 + 0.95 * streak * streak + 0.55 * smoothstep(0.55, 0.9, fine) + 1.10 * edge;
          paint *= (0.30 + 0.70 * smoothstep(-1.1, 0.9, across * lean)) * smoothstep(0, 0.06, u) * smoothstep(1, 0.92, u);

          posSide[idx * 4] = nx;
          posSide[idx * 4 + 1] = ny;
          posSide[idx * 4 + 2] = sx;
          posSide[idx * 4 + 3] = sy;
          wave0[idx * 4] = (across * 0.5 * width * profile) / FRAME_WIDTH;
          wave0[idx * 4 + 1] = RIBBON_LIGHT * light * paint * dA_norm;
          wave0[idx * 4 + 2] = u;
          wave0[idx * 4 + 3] = bend0;
          wave1[idx * 4] = twist0 + TWIST * TAU * u;
          wave1[idx * 4 + 1] = 0.0;
          wave1[idx * 4 + 2] = shineVal;
          wave1[idx * 4 + 3] = 0.0;
          idx++;
        }
      }
      posSideList.push(posSide);
      wave0List.push(wave0);
      wave1List.push(wave1);

      for (let h = 0; h < HAIRS; h++) {
        const spot = rng.uniform(-HAIR_SPREAD, HAIR_SPREAD);
        const wFreq = rng.uniform(0.4, 1.3);
        const wPh = rng.uniform(0, TAU);
        let begin = rng.uniform(-0.15, 0.45);
        let end = rng.uniform(0.60, 1.15);
        if (begin > end) { const t = begin; begin = end; end = t; }
        const hairBright = HAIR_LIGHT * light * Math.pow(rng.uniform(0.25, 1.0), 1.5) * (step / FRAME_WIDTH) * (2.6 / FRAME_WIDTH);
        const waverAmt = rng.uniform(0.4, 1.0);

        const hPosSide = new Float32Array(count * 4);
        const hWave0 = new Float32Array(count * 4);
        const hWave1 = new Float32Array(count * 4);
        for (let i = 0; i < count; i++) {
          const u = i / Math.max(1, count - 1);
          const profile = Math.pow(clamp(Math.sin(Math.PI * u), 0, 1), 0.62);
          const wander = 0.32 * Math.sin(TAU * wFreq * u + wPh);
          const fade = smoothstep(begin, begin + 0.15, u) * smoothstep(end, end - 0.15, u);
          const [nx, ny] = toNorm(path[i * 2], path[i * 2 + 1]);
          const shineVal = sheen ? SHEEN_LIGHT * Math.exp(-(((u - sheen[0]) / sheen[1]) ** 2)) : 0.0;

          hPosSide[i * 4] = nx;
          hPosSide[i * 4 + 1] = ny;
          hPosSide[i * 4 + 2] = side[i * 2];
          hPosSide[i * 4 + 3] = -side[i * 2 + 1];
          hWave0[i * 4] = ((0.5 * width + 5.0) * (spot + wander) * (0.25 + 0.75 * profile)) / FRAME_WIDTH;
          hWave0[i * 4 + 1] = hairBright * fade;
          hWave0[i * 4 + 2] = u;
          hWave0[i * 4 + 3] = bend0 + spot;
          hWave1[i * 4] = twist0 + TWIST * TAU * u;
          hWave1[i * 4 + 1] = waverAmt;
          hWave1[i * 4 + 2] = shineVal;
          hWave1[i * 4 + 3] = 0.0;
        }
        posSideList.push(hPosSide);
        wave0List.push(hWave0);
        wave1List.push(hWave1);
      }
    }

    const fibRng = makeRng(spec.seed * 13 + 2);
    const endSamples = [];
    for (const si of spec.fiberIdx) {
      if (!activeStrokes[si]) continue;
      const p = evenPath(activeStrokes[si][0], 9.0);
      const take = Math.min(14, p.length / 2);
      for (let i = 0; i < take; i++) endSamples.push([p[i * 2], p[i * 2 + 1]]);
    }
    const chosenEnds = [];
    for (let i = 0; i < FIBERS; i++) chosenEnds.push(endSamples[fibRng.int(0, endSamples.length)]);
    chosenEnds.sort((a, b) => a[0] - b[0]);

    for (let f = 0; f < FIBERS; f++) {
      const end = chosenEnds[f];
      const lean = (2 * (f + 0.5)) / FIBERS - 1;
      const root = [FIBER_ROOT[0] + FIBER_SPREAD * lean, FIBER_ROOT[1] + fibRng.uniform(0, 32)];
      const meanEnd = chosenEnds.reduce((acc, p) => [acc[0] + p[0] / FIBERS, acc[1] + p[1] / FIBERS], [0, 0]);
      const waist = [meanEnd[0] + 24 * lean, meanEnd[1]];
      const path = evenPath([
        root,
        [root[0] + 0.36 * (waist[0] - root[0]) + 24 * lean + fibRng.normal(0, 6), root[1] + 0.36 * (waist[1] - root[1])],
        [root[0] + 0.70 * (waist[0] - root[0]) + fibRng.normal(0, 5), root[1] + 0.70 * (waist[1] - root[1])],
        [end[0] + 0.12 * (root[0] - end[0]) * 0.3, end[1] + 0.12 * (root[1] - end[1])],
        end,
      ], 1.5);
      const n = path.length / 2;
      const str = FIBER_LIGHT * Math.pow(fibRng.uniform(0.2, 1.0), 1.5) * (1.5 / FRAME_WIDTH) * (2.4 / FRAME_WIDTH);
      const bVal = fibRng.random();

      const fPosSide = new Float32Array(n * 4);
      const fWave0 = new Float32Array(n * 4);
      const fWave1 = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1);
        const [nx, ny] = toNorm(path[i * 2], path[i * 2 + 1]);
        fPosSide[i * 4] = nx;
        fPosSide[i * 4 + 1] = ny;
        fPosSide[i * 4 + 2] = 1.0;
        fPosSide[i * 4 + 3] = 0.0;
        fWave0[i * 4] = 0.0;
        fWave0[i * 4 + 1] = str * smoothstep(0.0, 0.38, u);
        fWave0[i * 4 + 2] = u;
        fWave0[i * 4 + 3] = bVal;
        fWave1[i * 4] = 0.0;
        fWave1[i * 4 + 1] = 0.0;
        fWave1[i * 4 + 2] = 0.0;
        fWave1[i * 4 + 3] = 1.0;
      }
      posSideList.push(fPosSide);
      wave0List.push(fWave0);
      wave1List.push(fWave1);
    }

    const shRng = makeRng(spec.seed * 29 + 5);
    const allStrokePts = [];
    for (const st of activeStrokes) {
      const p = evenPath(st[0], 8.0);
      for (let i = 0; i < p.length; i += 2) allStrokePts.push([p[i], p[i + 1]]);
    }

    const shardGrain = [];
    const gs = 6;
    for (let r = 0; r <= gs; r++) {
      for (let c = 0; c <= gs - r; c++) shardGrain.push([r / gs - 1 / 3, c / gs - 1 / 3]);
    }
    const sPosSide = new Float32Array(SHARDS * shardGrain.length * 4);
    const sWave0 = new Float32Array(SHARDS * shardGrain.length * 4);
    const sWave1 = new Float32Array(SHARDS * shardGrain.length * 4);
    let sIdx = 0;
    for (let i = 0; i < SHARDS; i++) {
      const pick = allStrokePts[shRng.int(0, allStrokePts.length)];
      const ang = shRng.uniform(0, TAU);
      const sz = shRng.uniform(5.5, 11.5) * 1.5;
      const cx = pick[0] + shRng.normal(0, 32) + 9 * Math.sin(ang);
      const cy = pick[1] + shRng.normal(0, 32) + 12 * Math.cos(ang);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const sLight = SHARD_LIGHT * (0.55 + 0.75 * (0.5 + 0.5 * Math.sin(2 * ang)) ** 2) * (0.5 * (sz / FRAME_WIDTH) ** 2 / shardGrain.length);
      for (const [a, b] of shardGrain) {
        const [nx, ny] = toNorm(cx + sz * (ca * a - sa * b), cy + sz * (sa * a + ca * b));
        sPosSide[sIdx * 4] = nx;
        sPosSide[sIdx * 4 + 1] = ny;
        sWave0[sIdx * 4 + 1] = sLight;
        sWave0[sIdx * 4 + 2] = 0.5;
        sWave0[sIdx * 4 + 3] = ang;
        sWave1[sIdx * 4 + 3] = 2.0;
        sIdx++;
      }
    }
    posSideList.push(sPosSide);
    wave0List.push(sWave0);
    wave1List.push(sWave1);

    function concatF32(list) {
      let len = 0;
      for (const a of list) len += a.length;
      const out = new Float32Array(len);
      let off = 0;
      for (const a of list) { out.set(a, off); off += a.length; }
      return out;
    }

    const posSide = concatF32(posSideList);
    const wave0 = concatF32(wave0List);
    const wave1 = concatF32(wave1List);

    const sparkles = [];
    for (let i = 0; i < SPARKLES; i++) {
      const pick = allStrokePts[shRng.int(0, allStrokePts.length)];
      const spread = shRng.random() < 0.65 ? 7.0 : 38.0;
      const [nx, ny] = toNorm(pick[0] + shRng.normal(0, spread), pick[1] + shRng.normal(0, spread));
      sparkles.push({ x: nx, y: ny, phase: shRng.uniform(0, TAU), speed: shRng.uniform(1.6, 3.4) });
    }

    const lutSize = 64;
    const span = 1.44;
    const outlinePoly = [];
    const o0 = evenPath(activeOutline[0], 14.0);
    const o1 = evenPath(activeOutline[1], 14.0);
    for (let i = 0; i < o0.length; i += 2) outlinePoly.push(toNorm(o0[i], o0[i + 1]));
    for (let i = o1.length - 2; i >= 0; i -= 2) outlinePoly.push(toNorm(o1[i], o1[i + 1]));

    const strokeSpots = [];
    for (let i = 0; i < allStrokePts.length; i += 7) strokeSpots.push(toNorm(allStrokePts[i][0], allStrokePts[i][1]));

    const fillArr = new Float32Array(lutSize * lutSize);
    const auraArr = new Float32Array(lutSize * lutSize);
    let maxAura = 1e-6;
    for (let r = 0; r < lutSize; r++) {
      const ny = (r / (lutSize - 1) - 0.5) * span;
      for (let c = 0; c < lutSize; c++) {
        const nx = (c / (lutSize - 1) - 0.5) * span;
        let inside = false;
        for (let i = 0, j = outlinePoly.length - 1; i < outlinePoly.length; j = i++) {
          const xi = outlinePoly[i][0], yi = outlinePoly[i][1];
          const xj = outlinePoly[j][0], yj = outlinePoly[j][1];
          if (((yi > ny) !== (yj > ny)) && (nx < ((xj - xi) * (ny - yi)) / (yj - yi) + xi)) inside = !inside;
        }
        fillArr[r * lutSize + c] = inside ? 1.0 : 0.0;
        let aSum = 0.0;
        for (let s = 0; s < strokeSpots.length; s++) {
          const dx = nx - strokeSpots[s][0];
          const dy = ny - strokeSpots[s][1];
          aSum += Math.exp(-(dx * dx + dy * dy) / (2.0 * 0.145 * 0.145));
        }
        auraArr[r * lutSize + c] = aSum;
        if (aSum > maxAura) maxAura = aSum;
      }
    }

    const haloData = new Uint8Array(lutSize * lutSize * 4);
    for (let r = 0; r < lutSize; r++) {
      for (let c = 0; c < lutSize; c++) {
        let fSum = 0;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            fSum += fillArr[clamp(r + dr, 0, lutSize - 1) * lutSize + clamp(c + dc, 0, lutSize - 1)];
          }
        }
        const idx = (r * lutSize + c) * 4;
        haloData[idx] = Math.round(clamp(fSum / 25.0, 0, 1) * 255);
        haloData[idx + 1] = Math.round(clamp(auraArr[r * lutSize + c] / (maxAura * 0.88), 0, 1) * 255);
        haloData[idx + 2] = 0;
        haloData[idx + 3] = 255;
      }
    }

    const built = { pointCount: wave0.length / 4, posSide, wave0, wave1, sparkles, haloLut: { size: lutSize, span, data: haloData } };
    SHAPE_CACHE[shapeKey] = built;
    return built;
  }

  function buildCanonicalRibbonHeart() {
    return buildCanonicalRibbonShape("heart");
  }

  function buildFloatingHeartInstances(aspect) {
    const worldSpanY = Math.max(1.82, 1.72 / aspect);
    const worldSpanX = worldSpanY * aspect;
    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;
    const kX = clamp(aspect / 1.778, aspect < 0.85 ? 0.68 : 0.56, 1.06);
    const sizeK = aspect < 0.85 ? 0.72 : (aspect < 1.25 ? 0.78 : 1.0);

    return [
      { x: -Math.min(halfX * 0.70, 1.13 * kX), y: halfY * 0.48, scale: 0.48 * sizeK, tiltDeg: -10.5, floatAmpY: 0.042, floatAmpX: 0.018, floatSpeed: 0.85, phase: 0.4, delay: 0.35 },
      { x: -Math.min(halfX * 0.84, 1.37 * kX), y: halfY * 0.06, scale: 0.34 * sizeK, tiltDeg: 13.0, floatAmpY: 0.036, floatAmpX: 0.014, floatSpeed: 1.05, phase: 2.1, delay: 0.65 },
      { x: -Math.min(halfX * 0.47, 0.76 * kX), y: halfY * 0.70, scale: 0.25 * sizeK, tiltDeg: 7.5, floatAmpY: 0.028, floatAmpX: 0.012, floatSpeed: 1.22, phase: 4.0, delay: 0.90 },
      { x: Math.min(halfX * 0.70, 1.13 * kX), y: halfY * 0.52, scale: 0.47 * sizeK, tiltDeg: 10.0, floatAmpY: 0.040, floatAmpX: 0.018, floatSpeed: 0.92, phase: 1.6, delay: 0.45 },
      { x: Math.min(halfX * 0.85, 1.38 * kX), y: halfY * 0.16, scale: 0.33 * sizeK, tiltDeg: -12.0, floatAmpY: 0.035, floatAmpX: 0.015, floatSpeed: 1.10, phase: 3.4, delay: 0.75 },
      { x: Math.min(halfX * 0.48, 0.77 * kX), y: halfY * 0.72, scale: 0.24 * sizeK, tiltDeg: -8.0, floatAmpY: 0.026, floatAmpX: 0.012, floatSpeed: 1.28, phase: 5.1, delay: 1.00 },
    ];
  }

  window.HeartsModule = {
    buildCanonicalRibbonHeart,
    buildCanonicalRibbonShape,
    buildFloatingHeartInstances,
  };
})();
