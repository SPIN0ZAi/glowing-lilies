/*
 * NOTICE (Phase 0 License Audit — Pending Author Permission / Clean-Room Replacement):
 * Contains ribbon heart outline and stroke control points ported from
 * "Ribbon Heart" (ribbon_heart.py) by Halil Çolak (@diamondart.dev).
 * Upstream page: https://halilcolak.com/en/kaynak-kodlar/kurdele-kalp
 * Upstream copyright notice: © 2027 Halil Çolak. All rights reserved. (No OSI open-source license published.)
 * See THIRD_PARTY_NOTICES.md and docs/licensing/PERMISSION_REQUESTS.md.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SEED = 7;

  const FRAME_WIDTH = 740.0;
  const CAMERA_CENTER = [460.0, 415.0];

  const OUTLINE = [
    [[400, 684], [352, 612], [292, 545], [232, 480], [178, 408], [142, 330], [136, 250], [166, 176], [228, 122], [304, 98], [378, 108], [434, 152], [462, 220], [472, 300]],
    [[436, 676], [462, 618], [530, 554], [612, 492], [690, 424], [748, 345], [768, 262], [746, 188], [690, 142], [618, 130], [548, 152], [500, 198], [478, 250], [472, 300]],
  ];
  const OUTLINE_WIDTH = 24;
  const OUTLINE_LIGHT = 0.95;

  const STROKES = [
    [[[420, 690], [375, 680], [343, 630], [358, 588], [405, 552], [475, 525], [555, 500], [630, 462], [680, 415], [694, 365]], 26, 1.00, [1.06, 0.16]],
    [[[510, 520], [570, 506], [630, 476], [674, 428], [694, 370]], 46, 1.15, [0.93, 0.27]],
    [[[690, 385], [650, 375], [588, 392], [540, 432], [522, 478], [540, 508], [590, 500], [650, 460]], 9, 0.80, [0.51, 0.23]],
    [[[350, 560], [370, 505], [430, 470], [520, 445], [610, 410], [700, 392], [778, 345]], 26, 0.55, [0.91, 0.15]],
    [[[606, 342], [600, 368], [650, 382], [710, 362], [760, 310], [780, 260], [765, 225], [735, 220]], 40, 0.85, [0.16, 0.23]],
    [[[640, 375], [700, 345], [728, 285], [715, 215], [670, 182], [620, 183], [570, 215], [550, 255], [565, 285], [585, 290]], 24, 1.00, [0.01, 0.16]],
    [[[700, 350], [695, 290], [680, 230], [640, 190], [580, 185], [510, 200], [470, 235], [455, 270]], 32, 0.70, [-0.04, 0.16]],
    [[[745, 250], [720, 185], [670, 140], [610, 132], [550, 155], [500, 200], [478, 250], [490, 305], [520, 335]], 28, 0.50, [-0.13, 0.15]],
    [[[658, 262], [630, 305], [590, 328], [558, 328]], 22, 0.55, null],
    [[[352, 560], [340, 490], [310, 420], [255, 365], [195, 330], [152, 285], [160, 240], [200, 205], [250, 175]], 46, 1.10, [1.01, 0.16]],
    [[[350, 600], [300, 540], [255, 480], [240, 430], [180, 390], [145, 320], [145, 265], [175, 220], [235, 185]], 22, 0.80, [1.06, 0.16]],
    [[[320, 480], [270, 430], [200, 395], [155, 340], [145, 280]], 14, 1.00, [1.29, 0.29]],
    [[[345, 590], [290, 545], [262, 500], [245, 440]], 26, 0.45, null],
    [[[450, 262], [435, 205], [400, 155], [350, 128], [300, 130], [265, 165], [258, 205], [280, 242], [318, 258], [348, 245], [350, 222], [333, 203], [314, 210], [318, 232], [335, 232]], 36, 1.00, [-0.17, 0.14]],
    [[[290, 215], [305, 185], [335, 178], [358, 190], [362, 205]], 13, 1.30, null],
    [[[180, 192], [215, 160], [280, 125], [340, 92], [400, 78], [445, 100], [466, 145], [468, 200], [455, 255], [465, 310], [478, 340]], 30, 0.62, [0.17, 0.13]],
    [[[375, 98], [418, 108], [440, 145], [450, 200], [452, 250], [455, 300]], 44, 0.85, [-0.42, 0.23]],
    [[[240, 180], [300, 140], [370, 130], [420, 160], [445, 230]], 22, 0.60, [0.08, 0.21]],
    [[[456, 250], [454, 305], [432, 345], [402, 356], [384, 332], [388, 300], [410, 283], [428, 290]], 14, 0.95, null],
    [[[380, 255], [420, 262], [455, 262]], 24, 0.35, null],
    [[[470, 562], [445, 583], [412, 575]], 11, 0.70, [2.02, 0.40]],
    [[[400, 688], [436, 680], [450, 645], [438, 608], [412, 594], [392, 608], [394, 632], [412, 638], [420, 622]], 15, 1.15, [1.32, 0.20]],
    [[[392, 672], [362, 620], [372, 565], [415, 520]], 32, 0.60, null],
    [OUTLINE[0], OUTLINE_WIDTH, OUTLINE_LIGHT, [0.58, 0.08]],
    [OUTLINE[1], OUTLINE_WIDTH, OUTLINE_LIGHT, [0.58, 0.08]],
  ];

  const RIBBON_LIGHT = 1.10;
  const RIBBON_WIDTH = 1.28;
  const HAIR_LIGHT = 1.0;
  const HAIRS = 7;
  const HAIR_SPREAD = 1.20;
  const TWIST = 0.95;
  const SHEEN_LIGHT = 1.1;

  const FIBERS = 36;
  const FIBER_SPREAD = 95.0;
  const FIBER_LIGHT = 0.46;
  const FIBER_ROOT = [420.0, 825.0]; // Soft trailing silk threads below floating heart

  const SHARDS = 34;
  const SHARD_LIGHT = 1.0;
  const SPARKLES = 22;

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
    function c(i, j) {
      const h = Math.sin((xi + i) * 127.1 + (yi + j) * 311.7 + seed * 74.7) * 43758.5453;
      return h - Math.floor(h);
    }
    const top = c(0, 0) + (c(1, 0) - c(0, 0)) * fx;
    const bot = c(0, 1) + (c(1, 1) - c(0, 1)) * fx;
    return top + (bot - top) * fy;
  }

  function spline2D(points, count) {
    const n = points.length;
    const padded = [];
    padded.push([2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]]);
    for (let i = 0; i < n; i++) padded.push(points[i]);
    padded.push([2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]]);
    const out = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      const place = clamp(t, 0, 1) * (n - 1);
      const index = Math.min(Math.floor(place), n - 2);
      const f = place - index;
      const f2 = f * f;
      const f3 = f2 * f;
      const a = padded[index];
      const b = padded[index + 1];
      const c = padded[index + 2];
      const d = padded[index + 3];
      out[i * 2] = 0.5 * (2 * b[0] + (c[0] - a[0]) * f + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * f2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * f3);
      out[i * 2 + 1] = 0.5 * (2 * b[1] + (c[1] - a[1]) * f + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * f2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * f3);
    }
    return out;
  }

  function evenPath(points, step) {
    const fineN = 320;
    const fine = spline2D(points, fineN);
    for (let pass = 0; pass < 10; pass++) {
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
    const count = Math.max(8, Math.ceil(total / step));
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
      const i0 = i === 0 ? 0 : i - 1;
      const i1 = i === n - 1 ? n - 1 : i + 1;
      const dx = path[i1 * 2] - path[i0 * 2];
      const dy = path[i1 * 2 + 1] - path[i0 * 2 + 1];
      const d = Math.max(Math.hypot(dx, dy), 1e-6);
      out[i * 2] = -dy / d;
      out[i * 2 + 1] = dx / d;
    }
    return out;
  }

  // Convert Python pixel space -> normalized WebGL Y-up heart coords
  function toNorm(px, py) {
    return [(px - CAMERA_CENTER[0]) / FRAME_WIDTH, -(py - CAMERA_CENTER[1]) / FRAME_WIDTH];
  }

  function makeExtraShapes() {
    const cx = 460, cy = 415;

    // 1. Swallowtail Butterfly
    const bfOutL = [[455, 385], [395, 280], [285, 170], [180, 162], [156, 236], [212, 340], [335, 396], [448, 412], [345, 444], [244, 502], [232, 584], [286, 654], [308, 698], [346, 630], [418, 555], [455, 468]];
    const bfOutR = bfOutL.map(([x, y]) => [2 * cx - x, y]);
    const bfStrokes = [
      [bfOutL, 22, 0.98, [0.35, 0.16]],
      [bfOutR, 22, 0.98, [0.35, 0.16]],
      [[[448, 396], [380, 315], [288, 228], [218, 232], [235, 305], [330, 368], [445, 405]], 28, 0.88, [0.48, 0.20]],
      [[[472, 396], [540, 315], [632, 228], [702, 232], [685, 305], [590, 368], [475, 405]], 28, 0.88, [0.48, 0.20]],
      [[[320, 275], [272, 255], [252, 286], [284, 320], [330, 308]], 16, 1.05, null],
      [[[600, 275], [648, 255], [668, 286], [636, 320], [590, 308]], 16, 1.05, null],
      [[[448, 434], [362, 472], [285, 535], [295, 602], [365, 575], [446, 462]], 24, 0.85, [0.52, 0.22]],
      [[[472, 434], [558, 472], [635, 535], [625, 602], [555, 575], [474, 462]], 24, 0.85, [0.52, 0.22]],
      [[[460, 305], [458, 365], [460, 435], [462, 505], [460, 558]], 24, 1.25, [0.45, 0.25]],
      [[[455, 312], [432, 238], [392, 178], [364, 186], [374, 206]], 11, 1.10, [0.75, 0.20]],
      [[[465, 312], [488, 238], [528, 178], [556, 186], [546, 206]], 11, 1.10, [0.75, 0.20]],
    ];

    // 2. Sakura 5-Petal Cleft Blossom
    const skStrokes = [];
    const skPolyA = [], skPolyB = [];
    for (let k = 0; k < 5; k++) {
      const a0 = -Math.PI * 0.5 + (k * TAU) / 5;
      const rot = (rx, ry) => [cx + rx * Math.cos(a0) - ry * Math.sin(a0), cy + rx * Math.sin(a0) + ry * Math.cos(a0)];
      const petal = [
        rot(34, 0), rot(105, -66), rot(196, -92), rot(256, -54),
        rot(224, 0), // signature V-cleft notch!
        rot(256, 54), rot(196, 92), rot(105, 66), rot(34, 0),
      ];
      skStrokes.push([petal, 24, 0.96, [0.48, 0.18]]);
      skStrokes.push([[rot(42, 0), rot(125, -34), rot(208, -28)], 18, 0.68, null]);
      skStrokes.push([[rot(42, 0), rot(125, 34), rot(208, 28)], 18, 0.68, null]);
      skStrokes.push([[rot(18, 0), rot(76, -12), rot(122, -16)], 10, 1.20, [0.85, 0.15]]);
      if (k < 3) skPolyA.push(...petal.slice(0, 5));
      else skPolyB.push(...petal.slice(0, 5));
    }

    // 3. Festive Silk Party Balloon
    const blLeft = [[460, 595], [382, 542], [308, 448], [274, 336], [292, 222], [362, 142], [460, 116]];
    const blRight = [[460, 595], [538, 542], [612, 448], [646, 336], [628, 222], [558, 142], [460, 116]];
    const blStrokes = [
      [blLeft, 26, 1.00, [0.62, 0.16]],
      [blRight, 26, 1.00, [0.58, 0.16]],
      [[[356, 472], [318, 368], [332, 252], [395, 176], [468, 158]], 36, 1.15, [0.65, 0.22]],
      [[[552, 488], [596, 382], [584, 265], [520, 188]], 30, 0.72, [0.40, 0.20]],
      [[[312, 340], [390, 372], [488, 356], [598, 312]], 22, 0.68, [0.50, 0.22]],
      [[[336, 436], [422, 458], [516, 438], [588, 398]], 20, 0.64, null],
      [[[460, 598], [412, 584], [392, 612], [426, 632], [460, 606]], 16, 1.15, null],
      [[[460, 598], [508, 584], [528, 612], [494, 632], [460, 606]], 16, 1.15, null],
      [[[460, 608], [442, 654], [478, 704], [446, 756], [468, 804]], 11, 0.95, [0.35, 0.25]],
    ];

    // 4. Celestial 5-Point Silk Star
    const stPts = [];
    for (let i = 0; i <= 10; i++) {
      const idx = i % 10;
      const r = idx % 2 === 0 ? 275 : 118;
      const a = -Math.PI * 0.5 + (idx * Math.PI) / 5;
      stPts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    const stInner = [];
    for (let i = 0; i <= 10; i++) {
      const idx = i % 10;
      const r = idx % 2 === 0 ? 182 : 76;
      const a = -Math.PI * 0.5 + (idx * Math.PI) / 5 + 0.12;
      stInner.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    const stStrokes = [
      [stPts.slice(0, 6), 24, 1.05, [0.45, 0.18]],
      [stPts.slice(5, 11), 24, 1.05, [0.55, 0.18]],
      [stInner.slice(0, 6), 20, 0.85, [0.50, 0.22]],
      [stInner.slice(5, 11), 20, 0.85, [0.50, 0.22]],
      [[[460, 355], [512, 392], [492, 456], [428, 456], [408, 392], [460, 355]], 26, 1.12, [0.30, 0.25]],
    ];

    // 5. Diamond Solitaire Wedding Ring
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
      // Diamond crown & facets perched at top [460, 274]
      [[[460, 276], [376, 192], [408, 140], [512, 140], [544, 192], [460, 276]], 22, 1.25, [0.52, 0.18]],
      [[[376, 192], [428, 194], [460, 192], [492, 194], [544, 192]], 14, 1.10, [0.50, 0.25]],
      [[[408, 140], [432, 192], [460, 274], [488, 192], [512, 140]], 13, 1.05, null],
      // Sparkle rays above diamond
      [[[460, 112], [460, 76]], 12, 1.20, null],
      [[[382, 126], [352, 96]], 11, 1.10, null],
      [[[538, 126], [568, 96]], 11, 1.10, null],
    ];

    return {
      butterfly: { strokes: bfStrokes, outline: [bfOutL, bfOutR], fiberIdx: [0, 1, 6, 7], seed: 19 },
      sakura: { strokes: skStrokes, outline: [skPolyA, skPolyB], fiberIdx: [0, 4, 8, 12, 16], seed: 31 },
      balloon: { strokes: blStrokes, outline: [blLeft, blRight], fiberIdx: [6, 7, 8], seed: 43 },
      star: { strokes: stStrokes, outline: [stPts.slice(0, 6), stPts.slice(5, 11)], fiberIdx: [0, 1], seed: 53 },
      ring: { strokes: rgStrokes, outline: [rgL, rgR], fiberIdx: [0, 1], seed: 61 },
    };
  }

  const SHAPE_CACHE = {};
  let EXTRA_SHAPES = null;

  // Builds 1 canonical high-detail Ribbon Sculpture mesh + halo LUT + sparkles + shards
  function buildCanonicalRibbonShape(shapeKey = "heart") {
    if (SHAPE_CACHE[shapeKey]) return SHAPE_CACHE[shapeKey];
    if (shapeKey !== "heart" && !EXTRA_SHAPES) {
      EXTRA_SHAPES = makeExtraShapes();
    }
    const spec = shapeKey === "heart" || !EXTRA_SHAPES[shapeKey]
      ? { strokes: STROKES, outline: OUTLINE, fiberIdx: [0, 9, 10, 22], seed: SEED }
      : EXTRA_SHAPES[shapeKey];

    const activeStrokes = spec.strokes;
    const activeOutline = spec.outline;
    const activeSeed = spec.seed;

    const rng = makeRng(activeSeed);
    // Sampling tuned for crisp silk ribbons (~55k points across 25 strokes)
    const k = 0.36;

    const posSideList = []; // placeX, placeY, sideX, sideY
    const wave0List = [];   // offset, weight, share, bend
    const wave1List = [];   // twist, waver, sheen, flag (0=ribbon, 1=fiber, 2=shard)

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

      const columns = Math.max(5, Math.ceil(width * k / 0.62));
      const dA_norm = (step / FRAME_WIDTH) * (width / columns / FRAME_WIDTH);

      const rCount = count * columns;
      const posSide = new Float32Array(rCount * 4);
      const wave0 = new Float32Array(rCount * 4);
      const wave1 = new Float32Array(rCount * 4);

      let idx = 0;
      for (let i = 0; i < count; i++) {
        const u = i / Math.max(1, count - 1);
        const profile = Math.pow(clamp(Math.sin(Math.PI * u), 0, 1), 0.62);
        const [nx, ny] = toNorm(path[i * 2], path[i * 2 + 1]);
        // Side vector flips Y just like position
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

          const offNorm = (across * 0.5 * width * profile) / FRAME_WIDTH;
          posSide[idx * 4] = nx;
          posSide[idx * 4 + 1] = ny;
          posSide[idx * 4 + 2] = sx;
          posSide[idx * 4 + 3] = sy;

          wave0[idx * 4] = offNorm;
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

      // Hair wisps along the stroke
      for (let h = 0; h < HAIRS; h++) {
        const spot = rng.uniform(-HAIR_SPREAD, HAIR_SPREAD);
        const wFreq = rng.uniform(0.4, 1.3);
        const wPh = rng.uniform(0, TAU);
        let begin = rng.uniform(-0.15, 1.15);
        let end = rng.uniform(-0.15, 1.15);
        if (begin > end) { const tmp = begin; begin = end; end = tmp; }
        begin = Math.min(begin, 0.45);
        end = Math.max(end, 0.60);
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
          const hairOff = ((0.5 * width + 5.0) * (spot + wander) * (0.25 + 0.75 * profile)) / FRAME_WIDTH;
          const [nx, ny] = toNorm(path[i * 2], path[i * 2 + 1]);
          const shineVal = sheen ? SHEEN_LIGHT * Math.exp(-(((u - sheen[0]) / sheen[1]) ** 2)) : 0.0;

          hPosSide[i * 4] = nx;
          hPosSide[i * 4 + 1] = ny;
          hPosSide[i * 4 + 2] = side[i * 2];
          hPosSide[i * 4 + 3] = -side[i * 2 + 1];

          hWave0[i * 4] = hairOff;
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

    // Trailing rising light FIBERS under floating shape
    const fibRng = makeRng(activeSeed * 13 + 2);
    let endSamples = [];
    for (const si of spec.fiberIdx) {
      if (!activeStrokes[si]) continue;
      const p = evenPath(activeStrokes[si][0], 9.0);
      const take = Math.min(14, p.length / 2);
      for (let i = 0; i < take; i++) endSamples.push([p[i * 2], p[i * 2 + 1]]);
    }
    const chosenEnds = [];
    for (let i = 0; i < FIBERS; i++) {
      chosenEnds.push(endSamples[fibRng.int(0, endSamples.length)]);
    }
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
        fWave1[i * 4 + 3] = 1.0; // flag = fiber
      }
      posSideList.push(fPosSide);
      wave0List.push(fWave0);
      wave1List.push(fWave1);
    }

    // Triangular Confetti Shards
    const shRng = makeRng(activeSeed * 29 + 5);
    const allStrokePts = [];
    for (const st of activeStrokes) {
      const p = evenPath(st[0], 8.0);
      for (let i = 0; i < p.length; i += 2) allStrokePts.push([p[i], p[i + 1]]);
    }

    const shardGrain = [];
    const gs = 6;
    for (let r = 0; r <= gs; r++) {
      for (let c = 0; c <= gs - r; c++) {
        shardGrain.push([r / gs - 1 / 3, c / gs - 1 / 3]);
      }
    }
    const shPts = SHARDS * shardGrain.length;
    const sPosSide = new Float32Array(shPts * 4);
    const sWave0 = new Float32Array(shPts * 4);
    const sWave1 = new Float32Array(shPts * 4);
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
        const px = cx + sz * (ca * a - sa * b);
        const py = cy + sz * (sa * a + ca * b);
        const [nx, ny] = toNorm(px, py);
        sPosSide[sIdx * 4] = nx;
        sPosSide[sIdx * 4 + 1] = ny;
        sPosSide[sIdx * 4 + 2] = 0.0;
        sPosSide[sIdx * 4 + 3] = 0.0;
        sWave0[sIdx * 4] = 0.0;
        sWave0[sIdx * 4 + 1] = sLight;
        sWave0[sIdx * 4 + 2] = 0.5;
        sWave0[sIdx * 4 + 3] = ang;
        sWave1[sIdx * 4] = 0.0;
        sWave1[sIdx * 4 + 1] = 0.0;
        sWave1[sIdx * 4 + 2] = 0.0;
        sWave1[sIdx * 4 + 3] = 2.0; // shard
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
      for (const a of list) {
        out.set(a, off);
        off += a.length;
      }
      return out;
    }

    const posSide = concatF32(posSideList);
    const wave0 = concatF32(wave0List);
    const wave1 = concatF32(wave1List);

    // Sparkle canonical points along strokes
    const sparkles = [];
    for (let i = 0; i < SPARKLES; i++) {
      const pick = allStrokePts[shRng.int(0, allStrokePts.length)];
      const spread = shRng.random() < 0.65 ? 7.0 : 38.0;
      const [nx, ny] = toNorm(pick[0] + shRng.normal(0, spread), pick[1] + shRng.normal(0, spread));
      sparkles.push({ x: nx, y: ny, phase: shRng.uniform(0, TAU), speed: shRng.uniform(1.6, 3.4) });
    }

    // Build 64x64 Heart Halo / Inner Fill LUT texture (center = [0, 0], spans [-0.72, +0.72] in norm coords)
    const lutSize = 64;
    const span = 1.44;
    const outlinePoly = [];
    const o0 = evenPath(activeOutline[0], 14.0);
    const o1 = evenPath(activeOutline[1], 14.0);
    for (let i = 0; i < o0.length; i += 2) outlinePoly.push(toNorm(o0[i], o0[i + 1]));
    for (let i = o1.length - 2; i >= 0; i -= 2) outlinePoly.push(toNorm(o1[i], o1[i + 1]));

    const strokeSpots = [];
    for (let i = 0; i < allStrokePts.length; i += 7) {
      strokeSpots.push(toNorm(allStrokePts[i][0], allStrokePts[i][1]));
    }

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
          if (((yi > ny) !== (yj > ny)) && (nx < (xj - xi) * (ny - yi) / (yj - yi) + xi)) {
            inside = !inside;
          }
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

    // Smooth fill slightly
    const haloData = new Uint8Array(lutSize * lutSize * 4);
    for (let r = 0; r < lutSize; r++) {
      for (let c = 0; c < lutSize; c++) {
        let fSum = 0;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const rr = clamp(r + dr, 0, lutSize - 1);
            const cc = clamp(c + dc, 0, lutSize - 1);
            fSum += fillArr[rr * lutSize + cc];
          }
        }
        const fVal = clamp(fSum / 25.0, 0, 1);
        const aVal = clamp(auraArr[r * lutSize + c] / (maxAura * 0.88), 0, 1);
        const idx = (r * lutSize + c) * 4;
        haloData[idx] = Math.round(fVal * 255);
        haloData[idx + 1] = Math.round(aVal * 255);
        haloData[idx + 2] = 0;
        haloData[idx + 3] = 255;
      }
    }

    const built = {
      pointCount: wave0.length / 4,
      posSide,
      wave0,
      wave1,
      sparkles,
      haloLut: { size: lutSize, span, data: haloData },
    };
    SHAPE_CACHE[shapeKey] = built;
    return built;
  }

  function buildCanonicalRibbonHeart() {
    return buildCanonicalRibbonShape("heart");
  }

  // Defines the multiple small floating Ribbon Hearts flanking Left & Right of the bouquet
  function buildFloatingHeartInstances(aspect) {
    const worldSpanY = Math.max(1.82, 1.72 / aspect);
    const worldSpanX = worldSpanY * aspect;
    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;

    const kX = clamp(aspect / 1.778, aspect < 0.85 ? 0.68 : 0.56, 1.06);
    const sizeK = aspect < 0.85 ? 0.72 : (aspect < 1.25 ? 0.78 : 1.0);

    return [
      // Left side floating hearts
      {
        x: -Math.min(halfX * 0.70, 1.13 * kX),
        y: halfY * 0.48,
        scale: 0.48 * sizeK,
        tiltDeg: -10.5,
        floatAmpY: 0.042,
        floatAmpX: 0.018,
        floatSpeed: 0.85,
        phase: 0.4,
        delay: 0.35,
      },
      {
        x: -Math.min(halfX * 0.84, 1.37 * kX),
        y: halfY * 0.06,
        scale: 0.34 * sizeK,
        tiltDeg: 13.0,
        floatAmpY: 0.036,
        floatAmpX: 0.014,
        floatSpeed: 1.05,
        phase: 2.1,
        delay: 0.65,
      },
      {
        x: -Math.min(halfX * 0.47, 0.76 * kX),
        y: halfY * 0.70,
        scale: 0.25 * sizeK,
        tiltDeg: 7.5,
        floatAmpY: 0.028,
        floatAmpX: 0.012,
        floatSpeed: 1.22,
        phase: 4.0,
        delay: 0.90,
      },
      // Right side floating hearts
      {
        x: Math.min(halfX * 0.70, 1.13 * kX),
        y: halfY * 0.52,
        scale: 0.47 * sizeK,
        tiltDeg: 10.0,
        floatAmpY: 0.040,
        floatAmpX: 0.018,
        floatSpeed: 0.92,
        phase: 1.6,
        delay: 0.45,
      },
      {
        x: Math.min(halfX * 0.85, 1.38 * kX),
        y: halfY * 0.16,
        scale: 0.33 * sizeK,
        tiltDeg: -12.0,
        floatAmpY: 0.035,
        floatAmpX: 0.015,
        floatSpeed: 1.10,
        phase: 3.4,
        delay: 0.75,
      },
      {
        x: Math.min(halfX * 0.48, 0.77 * kX),
        y: halfY * 0.72,
        scale: 0.24 * sizeK,
        tiltDeg: -8.0,
        floatAmpY: 0.026,
        floatAmpX: 0.012,
        floatSpeed: 1.28,
        phase: 5.1,
        delay: 1.00,
      },
    ];
  }

  window.HeartsModule = {
    buildCanonicalRibbonHeart,
    buildCanonicalRibbonShape,
    buildFloatingHeartInstances,
  };
})();
