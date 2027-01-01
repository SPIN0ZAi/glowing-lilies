/*
 * Christmas Tree — Faithful WebGL2 Port of koinoxlovesentropy/christmas-tree
 * Original work: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy/christmas-tree)
 * License: MIT
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-christmas-tree",
    name: "Midnight Christmas Tree",
    subtitle: "Paris window, glowing fir, & midnight willow fireworks",
    icon: "sparkles",
    uiPalette: "gold",
    eyebrow: "a midnight paris wish",
    defaultQuestion: "Will you watch the midnight tree light up with me?",
    okayLabel: "Light the tree",
    noLines: [
      "The clock tower is almost at midnight...",
      "The snow is falling outside the window.",
      "Click to watch the star and fireworks bloom!",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // Exact constants from christmas_tree.py
  const FPS = 60;
  const GH = 360;
  const FRAMES = 1070;
  const T_END = 922 / FPS;
  const PACE = 922 / FRAMES;
  const BAR = T_END / 8;
  const BEAT = BAR / 4;
  const DROP = 3 * BAR;
  const SWELL = 16 * BEAT;
  const DARK = 5 * BAR + 1.5;
  const SEAM = 4 * BEAT;
  const START = 936;
  const POSE = 4;
  const TAN = 0.485;
  const SHIFT = -0.10;
  const DIST = 10.25;

  const FOOT = 186;
  const LOW = 232;
  const TOP = 410;
  const WIDE = 70;
  const RED = 0, COPPER = 5, GOLD = 10, PINE = 15, IVORY = 20, WARM = 25, SNOW = 30, BERRY = 35;

  const SPRITES = {
    cane: ["..rrww..", ".rrwwrr.", "ww...rrw", "wr....ww", "rr....wr", ".......r", ".......r", "......ww", "......wr", "......rr", "......rw", "......ww", "......wr", "......rr", "......rw"],
    man: ["....ggg....", "...bBBBb...", "..bBeBeBb..", "..bBBBBBb..", "...bwwwb...", ".bbbBBBbbb.", "bBwBBrBBwBb", "bBwBBBBBwBb", ".bbbBrBbbb.", "...bBBBb...", "..bBBBBBb..", ".bBBbbbBBb.", ".bwwb.bwwb.", ".bbb...bbb."],
    bell: ["....h....", "...gGg...", "..gGGHg..", ".ggGGHGg.", ".ggGGHGg.", ".ggGGHGg.", ".ggGGHGg.", "ggGGGHHGg", "hhhhhhhhh", "...rRr...", "....r...."],
    bow: [".rrr...rrr.", "rRRRr.rRRRr", "rRrRRrRRrRr", "rRRRrRrRRRr", ".rrrrRrrrr.", "...rRrRr...", "..rRr.rRr..", ".rRr...rRr.", ".rr.....rr."],
    flake: ["....S....", ".s..S..s.", "..s.S.s..", "...sSs...", "SSSSSSSSS", "...sSs...", "..s.S.s..", ".s..S..s.", "....S...."],
  };
  const BOW = [".333...443.", "31133.34114", "32113234123", ".3333233433", "...21323...", "..21...23.."];
  const SMALL_BOW = [".33.44.", "3.323.4", ".33234."];
  const INK = {
    r: BERRY + 1, R: BERRY + 3, w: IVORY + 3, b: WARM, B: WARM + 2,
    e: RED, g: GOLD + 1, G: GOLD + 2, H: GOLD + 4, h: GOLD + 1, s: SNOW + 3, S: SNOW + 4,
  };

  function createRng(seed) {
    let s = (seed >>> 0) || 1;
    function rand() {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      rand,
      uniform: (a, b) => a + (b - a) * rand(),
      integers: (a, b) => a + Math.floor(rand() * (b - a)),
      normal: (mu = 0, sigma = 1) => {
        const u1 = Math.max(1e-7, rand()), u2 = rand();
        return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      },
    };
  }

  function clip(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(a, b, x) { const k = clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function unit(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  function interp1D(x, xp, fp) {
    if (x <= xp[0]) return fp[0];
    const last = xp.length - 1;
    if (x >= xp[last]) return fp[last];
    let lo = 0, hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xp[mid] <= x) lo = mid; else hi = mid;
    }
    const t = (x - xp[lo]) / ((xp[hi] - xp[lo]) || 1e-9);
    return fp[lo] + (fp[hi] - fp[lo]) * t;
  }

  function firW(y, foot = 232, tipH = 410, wide = 70) {
    const h = clip((tipH - y) / (tipH - foot), 0, 1);
    return 3 + wide * Math.pow(h, 0.92);
  }

  function spiralPt(u, turns = 7.5) {
    const y = 250 + 156 * u;
    const a = 2 * Math.PI * turns * u;
    const w = firW(y);
    const z = Math.cos(a);
    return [w * Math.sin(a), y - 0.23 * w * z, z];
  }

  function sproutT(s, start, life = 0.95) {
    return start + life * (1 - Math.sqrt(Math.max(0, 1 - s)));
  }

  function swellVal(h, beat) {
    const d = (h - beat / 4) / 0.16;
    return Math.exp(-d * d);
  }

  function droop(y) {
    return y + 66 * Math.pow(firW(y) / (3 + WIDE), 0.78) + 8;
  }

  // Precompute light timing tables exactly as in christmas_tree.py
  const NU = 3000;
  const U_ARR = new Float64Array(NU);
  const PX = new Float64Array(NU);
  const PY = new Float64Array(NU);
  const PZ = new Float64Array(NU);
  const T_UP = new Float64Array(NU);
  const T_DOWN = new Float64Array(NU);

  const wayX = [0, 1, 2, 3, 4, 5, 6, 7, 7.5];
  const wayY = [-0.7, 2, 4, 6, 7.7, 9, 10, 11, 11.5];
  const rawWay = new Float64Array(NU);
  for (let i = 0; i < NU; i++) {
    const u = i / (NU - 1);
    U_ARR[i] = u;
    const p = spiralPt(u);
    PX[i] = p[0]; PY[i] = p[1]; PZ[i] = p[2];
    rawWay[i] = interp1D(u * 7.5, wayX, wayY);
  }
  const winHalf = 120;
  for (let i = 0; i < NU; i++) {
    let sum = 0;
    for (let k = -winHalf; k <= winHalf; k++) {
      let idx = i + k;
      let val;
      if (idx < 0) val = 2 * rawWay[0] - rawWay[-idx];
      else if (idx >= NU) val = 2 * rawWay[NU - 1] - rawWay[2 * (NU - 1) - idx];
      else val = rawWay[idx];
      sum += val;
    }
    T_UP[i] = (sum / (2 * winHalf + 1)) * BEAT;
  }

  const FOLD = [19.8 * BEAT, 27.7 * BEAT];
  const NS = 800;
  const TIPS = new Float64Array(NS);
  const NEG_TIPS = new Float64Array(NS);
  const WHEN = new Float64Array(NS);
  const _vx = [0, 0.10, 0.50, 1], _vy = [0.25, 1, 1, 0.10];
  const _v = new Float64Array(NS);
  const _h = new Float64Array(NS);
  for (let i = 0; i < NS; i++) {
    const s = i / (NS - 1);
    _v[i] = interp1D(s, _vx, _vy);
    if (i > 0) _h[i] = _h[i - 1] + (_v[i] + _v[i - 1]) * 0.5;
  }
  const hMax = _h[NS - 1] || 1;
  const topDroop = droop(TOP - 4);
  for (let i = 0; i < NS; i++) {
    const s = i / (NS - 1);
    TIPS[i] = topDroop - (topDroop - FOOT - 30) * (_h[i] / hMax);
    NEG_TIPS[i] = -TIPS[i];
    WHEN[i] = FOLD[0] + (FOLD[1] - FOLD[0]) * s;
  }
  for (let i = 0; i < NU; i++) {
    T_DOWN[i] = interp1D(-droop(250 + 156 * U_ARR[i]), NEG_TIPS, WHEN);
  }
  const NEG_TDOWN = new Float64Array(NU);
  const REV_TDOWN = new Float64Array(NU);
  const REV_U = new Float64Array(NU);
  for (let i = 0; i < NU; i++) {
    NEG_TDOWN[i] = -T_DOWN[i];
    REV_TDOWN[i] = -T_DOWN[NU - 1 - i];
    REV_U[i] = U_ARR[NU - 1 - i];
  }

  const CURL = FOLD[1] - T_DOWN[0];
  const CLIMB = [T_UP[0], T_UP[NU - 1]];
  const SINK = [T_DOWN[NU - 1], T_DOWN[0]];
  const LAND = -3.7 * BEAT;
  const EVER = [-99, 99];

  function reach(y) {
    return interp1D((y - 250) / 156, U_ARR, T_UP);
  }
  function leave(y) {
    return interp1D((y - 250) / 156, U_ARR, T_DOWN);
  }

  const _up = new Float64Array(402);
  const _tu = new Float64Array(402);
  _up[0] = FOOT + 30; _tu[0] = LAND + 0.02;
  _up[1] = FOOT + 44; _tu[1] = LAND + 0.32;
  for (let i = 0; i < 400; i++) {
    const y = (LOW - 2) + ((TOP - 4) - (LOW - 2)) * (i / 399);
    _up[i + 2] = droop(y);
    _tu[i + 2] = interp1D((y - 250) / 156, U_ARR, T_UP) - 0.22;
  }
  function tip(h) { return interp1D(h, _up, _tu); }
  function sink(h) { return interp1D(-h, NEG_TIPS, WHEN) + 0.06; }

  function descentPt(t) {
    const u = interp1D(-t, REV_TDOWN, REV_U);
    const sp = spiralPt(u, 4.5);
    const q = clip((t - SINK[1]) / CURL, 0, 1);
    if (q <= 0) return sp;
    const tall = clip((interp1D(t, WHEN, TIPS) - FOOT - 30) / (droop(250) - FOOT - 30), 0, 1);
    const a = -2 * Math.PI * 2.6 * (1 - Math.pow(1 - q, 1.7));
    const r = firW(250) * Math.pow(tall, 1.15);
    return [r * Math.sin(a), 225 + 25 * tall - 0.23 * r * Math.cos(a), Math.cos(a)];
  }

  const HALO = new Float32Array(21 * 21);
  for (let y = -10; y <= 10; y++) {
    for (let x = -10; x <= 10; x++) {
      HALO[(y + 10) * 21 + (x + 10)] = Math.exp(-(x * x + y * y) / 15.0);
    }
  }

  function paintTree(GW, CX) {
    const log = [];
    let whenA = EVER[0], whenB = EVER[1];
    const span = (a, b) => { whenA = a; whenB = b; };
    const roughRng = createRng(7);
    const rough = new Float32Array(GH * GW);
    for (let i = 0; i < rough.length; i++) rough[i] = roughRng.uniform(-3, 3);
    let grow = false;

    const g = createRng(12);
    const idx = new Int32Array(GH * GW).fill(-1);
    const kind = new Uint8Array(GH * GW);
    const bulb = [];

    function dotCell(x, y, i, k) {
      const ix = Math.floor(x), iy = Math.floor(y);
      if (ix >= 11 && ix < GW - 11 && iy >= 0 && iy < GH) {
        const cell = iy * GW + ix;
        idx[cell] = i;
        kind[cell] = k;
        let a = whenA, b = whenB;
        if (grow) {
          const h = iy + 66 * Math.pow(Math.max(Math.abs(ix - CX) + rough[cell], 0) / (3 + WIDE), 0.78);
          a = Math.max(a, tip(h));
          b = Math.min(b, sink(h));
        }
        log.push(cell, i, k, a, b);
      }
    }
    const tone = (t) => PINE + clip(Math.floor(t + 0.5), 0, 4);

    // Earth in the pot
    for (let y = FOOT + 36; y < FOOT + 41; y++) {
      for (let x = -17; x <= 17; x++) {
        if (Math.abs(x) <= 17.5 * Math.sqrt(Math.max(0, 1 - Math.pow((y - FOOT - 36) / 5, 2)))) {
          const colIdx = y < FOOT + 39 ? GOLD + (g.rand() < 0.16 ? 1 : 0) : RED + (g.rand() < 0.3 ? 1 : 0);
          dotCell(CX + x, y, colIdx, 5);
        }
      }
    }

    // Glazed pot
    for (let y = 0; y < 37; y++) {
      const r = 14.5 + 4.5 * Math.pow(y / 36, 0.8) + (y > 31 ? 2 : 0);
      for (let x = -22; x <= 22; x++) {
        if (Math.abs(x + 0.5) > r) continue;
        const u = (x + 0.5) / r;
        const t = 1.35 + 1.5 * u - 1.0 * Math.pow(u, 4) * (u > 0 ? 1 : 0) + (y > 31 ? 0.8 : 0) - (y < 3 || y === 31 ? 0.8 : 0);
        let i = BERRY + clip(Math.round(t), 0, 3);
        if (y === 24 || y === 25 || y === 9 || y === 10) i = GOLD + clip(Math.round(t + 0.3), 0, 4);
        else if (y >= 11 && y <= 23 && ((x + 40 + Math.abs(y - 17)) % 8) === 0) i = GOLD + clip(Math.round(t), 0, 3);
        if (u > 0.42 && u < 0.56 && y > 12 && y < 30 && y !== 24 && y !== 25) i = BERRY + 3;
        dotCell(CX + x, FOOT + y, i, y === 36 ? 6 : 5);
      }
    }

    // Trunk
    for (let y = FOOT + 37; y < TOP + 2; y++) {
      const r = 4.5 * (1 - (y - FOOT) / (TOP + 14 - FOOT));
      for (let x = -4; x <= 4; x++) {
        if (Math.abs(x) <= r) {
          span(tip(y - 7) + 0.16 * (y > LOW + 14 ? 1 : 0) + 0.26 * Math.max(Math.abs(x) - 0.5, 0), sink(y - 5) - 0.02 * Math.abs(x));
          dotCell(CX + x, y, PINE + (x > 0 ? 3 : 2), 1);
        }
      }
    }

    // Sprout needles
    for (let y = FOOT + 38; y < LOW + 16; y++) {
      const n = 1 + Math.floor(6 * (1 - (y - FOOT - 38) / 24) + 2 * g.rand());
      for (let q = -n; q <= n; q++) {
        if (Math.abs(q) > 1) {
          span(tip(y - 3) + 0.045 * Math.abs(q), sink(y - 3));
          dotCell(CX + q, y - Math.floor(Math.abs(q) / 3), PINE + ((q > 0 ? 1 : 0) + g.rand() > 0.9 ? 3 : 1 + (y % 3 === 0 ? 1 : 0)), 1);
        }
      }
    }
    for (let y = LOW + 14; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        idx[y * GW + x] = -1;
        kind[y * GW + x] = 0;
      }
    }

    // Boughs
    grow = true;
    const tiers = 12;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const y0 = LOW + 15 + (TOP - LOW - 12) * Math.pow(f, 0.93);
      const w = firW(y0 - 13) * (i % 2 ? 1 : 0.94);
      const born = tip(y0 - 8), gone = sink(y0 - 14);
      for (let yy = Math.floor(y0 - 14 - w * 0.16); yy < Math.floor(y0 + 4); yy++) {
        for (let x = Math.floor(-w * 0.74); x <= Math.floor(w * 0.74); x++) {
          if (yy >= 0 && yy < GH && CX + x >= 0 && CX + x < GW &&
              Math.abs(x) < firW(yy) * 0.72 &&
              (yy - y0) > -14 - w * 0.16 * Math.sqrt(Math.max(1 - Math.pow(x / w, 2), 0)) &&
              idx[yy * GW + (CX + x)] < 0) {
            span(sproutT(Math.min(Math.abs(x) / w * 1.25, 1), born + 0.38), gone + 0.30 * (1 - Math.abs(x) / w));
            dotCell(CX + x, yy, PINE, 1);
          }
        }
      }
      const nFan = Math.floor(7 + w / 5);
      const fan = [];
      for (let k = 0; k < nFan; k++) fan.push(-1 + (2 * k) / Math.max(nFan - 1, 1) + g.normal(0, 0.035));
      if (i === 0) {
        for (let k = 0; k < 11; k++) fan.push(-0.36 + (0.72 * k) / 10 + g.normal(0, 0.015));
      }
      fan.sort((a, b) => Math.abs(b) - Math.abs(a));
      for (const a of fan) {
        const front = Math.sqrt(Math.max(1 - a * a, 0));
        const L = w * g.uniform(0.90, 1.07);
        const ex = a * L, ey = -(9 + 0.22 * L * front + 0.10 * L);
        const steps = Math.floor(Math.hypot(ex, ey) * 1.3) + 3;
        const side = 0.38 * Math.abs(a) + 0.12 * a;
        const late = g.uniform(0, 0.12);
        for (let si = 0; si < steps; si++) {
          const s = 0.12 + (0.88 * si) / Math.max(steps - 1, 1);
          span(sproutT(s, born + late), gone + late + 0.42 * Math.pow(1 - s, 0.8));
          const x = CX + ex * s;
          const y = y0 + ey * Math.pow(s, 1.5) + 2.5 * Math.max(s - 0.8, 0) * 5 * (1 - front * 0.6);
          let dx = ex, dy = ey * 1.5 * Math.sqrt(s);
          const d = Math.hypot(dx, dy) + 1e-6;
          dx /= d; dy /= d;
          const size = (6.8 - 3.6 * s) * (0.60 + 0.45 * w / WIDE);
          for (const q of [-1, 1]) {
            const nx = dx * 0.72 - q * dy * 0.70, ny = dy * 0.72 + q * dx * 0.70 - 0.18;
            const up = ny > 0;
            const b = 0.35 + 1.55 * s + side + (up ? 0.65 : -0.35) + g.normal(0, 0.38);
            const m = Math.max(Math.floor(size * g.uniform(0.7, 1.15)), 1);
            for (let j = 0; j <= m; j++) {
              dotCell(x + nx * j, y + ny * j, tone(b + (j === m ? 0.55 : 0) - (j === 0 ? 0.7 : 0)), 1);
            }
          }
        }
        if (g.rand() < 0.62) {
          const m = Math.floor(g.integers(3, 7) * (0.55 + 0.5 * w / WIDE));
          for (let q = -m; q <= m; q++) {
            span(reach(y0 + ey + 0.2 * w * front) + 0.10 + late + 0.04 * Math.abs(q), gone + late);
            const X = CX + ex * 0.93 + q;
            const Y = y0 + ey * 0.93 + 2.2 + (1 - Math.abs(q) / (m + 1)) * 1.6;
            dotCell(X, Y, SNOW + (a > -0.2 ? 4 : 3), 1);
            dotCell(X, Y - 1, SNOW + 2, 1);
          }
        }
      }
    }

    // Leader
    for (let y = TOP - 10; y < TOP + 5; y++) {
      for (const x of [-1, 0, 1]) {
        if (Math.abs(x) <= (TOP + 5 - y) / 7) {
          span(tip(y) - 0.05, sink(y));
          dotCell(CX + x, y, PINE + 2 + (x > 0 ? 1 : 0), 1);
        }
      }
    }

    const treeMask = new Uint8Array(GH * GW);
    for (let i = 0; i < idx.length; i++) treeMask[i] = idx[i] >= 0 ? 1 : 0;

    // Lowest boughs shade the pot
    grow = false;
    span(tip(LOW + 7) + 0.45, sink(LOW + 1));
    for (let x = CX - 22; x <= CX + 22; x++) {
      let y = FOOT + 37;
      while (y > 1 && kind[(y - 1) * GW + x] === 1) y--;
      for (let d = 1; d < 6; d++) {
        const cIdx = (y - d) * GW + x;
        const i = idx[cIdx];
        if ((kind[cIdx] === 5 || kind[cIdx] === 6) && (i % 5) > 0 && (d < 4 || ((x + d) % 2))) {
          dotCell(x, y - d, i - 1, 5);
        }
      }
    }

    // Light string
    span(CLIMB[0], SINK[1]);
    let lastRun = -99, runDist = 0;
    for (let n = 0; n < NU; n++) {
      if (n > 0) runDist += Math.hypot(PX[n] - PX[n - 1], PY[n] - PY[n - 1]);
      if (PZ[n] <= -0.12) continue;
      const X = Math.floor(CX + PX[n]), Y = Math.floor(PY[n]);
      if (X < 11 || X >= GW - 11 || !treeMask[Y * GW + X]) continue;
      span(T_UP[n], T_DOWN[n]);
      if (kind[Y * GW + X] !== 2 && kind[Y * GW + X] !== 7) {
        dotCell(X, Y, COPPER + 1, 7);
        if (treeMask[(Y - 1) * GW + X] && kind[(Y - 1) * GW + X] === 1) dotCell(X, Y - 1, PINE, 1);
      }
      if (runDist - lastRun >= 6.5 + 3.5 * Math.max(PZ[n], 0) * Math.min(firW(Y) / 40, 1)) {
        lastRun = runDist;
        bulb.push([X, Y, n]);
      }
    }

    // Ornaments
    const taken = [], seen = [];
    const isFree = (x, y, r) => taken.every(([a, b, c]) => Math.hypot(x - a, y - b) > r + c);
    const pop = [0, 0, 1, 0, 0];
    const hang = (x, y, i, k = 3) => {
      const l = Math.min(Math.hypot(x - pop[0], y - pop[1]) / pop[2], 1.4);
      span(pop[3] + 0.20 * l, pop[4] + 0.16 * (1.4 - l));
      dotCell(x, y, i, k);
    };
    const shadeOrn = (x, y, r) => {
      for (let yy = -r - 3; yy < r + 2; yy++) {
        for (let xx = -r - 2; xx < r + 2; xx++) {
          if (Math.hypot(xx + 0.6, yy + 1.2) < r + 1.6) {
            const X = x + xx, Y = y + yy;
            if (kind[Y * GW + X] === 1) hang(X, Y, PINE, 1);
          }
        }
      }
    };
    const ball = (x, y, r, ramp) => {
      shadeOrn(x, y, r);
      for (let yy = -r - 1; yy < r + 2; yy++) {
        for (let xx = -r - 1; xx < r + 2; xx++) {
          const l = Math.hypot(xx, yy) / (r + 0.35);
          if (l > 1) continue;
          let t = 2.0 + 1.7 * (xx * 0.55 + yy * 0.75) / r - (l > 0.8 ? 0.5 : 0);
          if (yy < -r * 0.3 && xx < 0 && l > 0.72) t = 1.6;
          hang(x + xx, y + yy, ramp + clip(Math.round(t), 0, 3), 3);
        }
      }
      const o = Math.max(r >> 1, 1);
      hang(x + o, y + o, ramp + 4, 3);
      if (r > 3) { hang(x + o - 1, y + o, ramp + 4, 3); hang(x + o, y + o - 1, ramp + 4, 3); }
      for (const xx of [-1, 0, 1]) hang(x + xx, y + r + 1, GOLD + 2, 3);
      hang(x, y + r + 2, GOLD + 1, 3);
    };
    const sprite = (name, x, y) => {
      const rows = SPRITES[name];
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j];
        for (let i = 0; i < line.length; i++) {
          if (line[i] === ".") continue;
          for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1]]) {
            const X = x + i - (line.length >> 1) + a, Y = y - j + (rows.length >> 1) + b;
            if (kind[Y * GW + X] === 1) hang(X, Y, PINE, 1);
          }
        }
      }
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j];
        for (let i = 0; i < line.length; i++) {
          if (line[i] !== ".") hang(x + i - (line.length >> 1), y - j + (rows.length >> 1), INK[line[i]], 3);
        }
      }
    };

    const todo = [8, 7, "man", 6, "cane", "bell", 7, "bow", 5, "flake", "man", 6, 6, "cane", "bow", 6, "bell", "flake", "man", 5, 5, "cane", "bow", 5, 5, "bell", 5, 4, "flake", 4, 4, 4, 4, 3, 3, 3, 3, 3, 3, 3];
    const ramps = [BERRY, GOLD, SNOW, BERRY, IVORY, GOLD, BERRY];
    for (let n = 0; n < todo.length; n++) {
      const what = todo[n];
      const isNum = typeof what === "number";
      const r = isNum ? what + 1.5 : 8.4;
      for (let tr = 0; tr < 6000; tr++) {
        const y = g.uniform(LOW + 4, TOP - 20);
        const w = firW(y) * 0.86 - r;
        if (w <= 0) continue;
        const x = CX + g.uniform(-w, w);
        if (seen.some(([k, a, b]) => k === what && Math.hypot(x - a, y - b) < 52)) continue;
        const m = isNum ? Math.floor(r) : 5;
        const yMin = Math.floor(y) - (isNum ? m : 7), yMax = Math.floor(y) + m + 3;
        const xMin = Math.floor(x) - m, xMax = Math.floor(x) + m + 1;
        let hasWire = false;
        for (let yy = yMin; yy < yMax && !hasWire; yy++) {
          for (let xx = xMin; xx < xMax; xx++) {
            if (yy >= 0 && yy < GH && xx >= 0 && xx < GW && kind[yy * GW + xx] === 7) { hasWire = true; break; }
          }
        }
        if (isFree(x, y, r + 0.5) && !hasWire) {
          taken.push([x, y, r]);
          if (!isNum) seen.push([what, x, y]);
          pop[0] = x; pop[1] = y; pop[2] = r;
          pop[3] = reach(y + 0.20 * firW(y)) + g.uniform(0.05, 0.35);
          pop[4] = leave(y + 0.20 * firW(y)) + g.uniform(-0.16, -0.04);
          if (isNum) ball(Math.floor(x), Math.floor(y), what, ramps[n % ramps.length]);
          else sprite(what, Math.floor(x), Math.floor(y));
          break;
        }
      }
    }

    // Bulbs
    const lamps = [];
    for (let m = 0; m < bulb.length; m++) {
      const [X, Y, n] = bulb[m];
      const ramp = [GOLD + 2, BERRY + 2, IVORY + 4, GOLD + 2, SNOW + 3][m % 5];
      let hasOrn = false;
      for (let yy = Y - 2; yy < Y + 3 && !hasOrn; yy++) {
        for (let xx = X - 1; xx < X + 3; xx++) {
          if (kind[yy * GW + xx] === 3) { hasOrn = true; break; }
        }
      }
      if (hasOrn) continue;
      span(T_UP[n], T_DOWN[n]);
      for (let a = -1; a < 3; a++) {
        for (let b = -2; b < 2; b++) {
          if (kind[(Y + b) * GW + (X + a)] === 1) dotCell(X + a, Y + b, PINE, 1);
        }
      }
      for (const [a, b] of [[0, 0], [1, 0], [0, -1], [1, -1]]) dotCell(X + a, Y + b, ramp, 2);
      lamps.push([X, Y, n]);
    }

    // Star on top
    const sx = CX, sy = TOP + 8;
    for (let y = -13; y <= 13; y++) {
      for (let x = -13; x <= 13; x++) {
        const an = Math.atan2(x, y), l = Math.hypot(x, y);
        const q = (((an + Math.PI / 5) % (2 * Math.PI / 5)) + (2 * Math.PI / 5)) % (2 * Math.PI / 5) - Math.PI / 5;
        if (l * (Math.cos(q) + 1.02 * Math.abs(Math.sin(q))) <= 11.6 * (1 - 0.62 * Math.abs(q) / 0.63 * 0.55)) {
          span(5.12 + 0.024 * l, SINK[0] + 0.25 - 0.016 * l);
          dotCell(sx + x, sy + y, GOLD + (q < 0 ? 1 : 3) + (l < 3 ? 1 : 0), 4);
        }
      }
    }

    // Gifts
    span(EVER[0], EVER[1]);
    const gift = (x, y, w, h, paper, band, dots = false) => {
      const mid = x + (w >> 1), lid = h > 11 ? 4 : 3;
      for (let b = 0; b < h + 2; b++) {
        const top = b >= h, cap = b >= h - lid;
        const out = cap && b <= h ? 1 : 0;
        for (let a = -out; a < w + out; a++) {
          const u = a / (w - 1);
          const t = 1.2 + 1.5 * u - (b === 0 ? 0.9 : 0) + (cap ? 0.5 : 0) + (top ? 1.0 : 0) - (b === h - lid - 1 ? 1.1 : 0);
          const ribbon = Math.abs(x + a - mid) <= (w > 14 ? 1 : 0.5);
          if (dots && !ribbon && !top && ((a + 2 * (Math.floor(b / 3) % 2)) % 5) === 2 && (b % 3) === 1) {
            dotCell(x + a, y + b, band + clip(Math.round(t - 0.2), 0, 3), 5);
          } else {
            dotCell(x + a, y + b, (ribbon ? band : paper) + clip(Math.round(t + (ribbon ? 0.4 : 0)), 0, ribbon ? 4 : 3), 5);
          }
        }
      }
      const rows = w > 14 ? BOW : SMALL_BOW;
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j];
        for (let i = 0; i < line.length; i++) {
          if (line[i] !== ".") dotCell(mid + i - (line.length >> 1), y + h + rows.length - j, band + Number(line[i]), 5);
        }
      }
    };
    gift(CX - 31, 182, 18, 14, IVORY, BERRY, true);
    gift(CX + 12, 181, 21, 16, PINE, GOLD);
    gift(CX + 17, 199, 12, 8, SNOW, GOLD);

    const count = log.length / 5;
    const cells = new Int32Array(count);
    const cellIdx = new Uint8Array(count);
    const cellKind = new Uint8Array(count);
    const born = new Float32Array(count);
    const gone = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      cells[i] = log[i * 5];
      cellIdx[i] = log[i * 5 + 1];
      cellKind[i] = log[i * 5 + 2];
      born[i] = log[i * 5 + 3];
      gone[i] = log[i * 5 + 4];
    }

    // Embers & Sparks
    const sg = createRng(4);
    const embers = [];
    for (let i = 0; i < 60; i++) {
      embers.push([
        sg.uniform(SINK[1] + 0.85 * CURL - T_END, LAND + 0.45),
        sg.normal(0, 5), sg.normal(0, 4), sg.uniform(12, 34), sg.rand(),
      ]);
    }
    const nSparks = 2600;
    const spT = new Float32Array(nSparks);
    const spX = new Float32Array(nSparks);
    const spY = new Float32Array(nSparks);
    const spZ = new Float32Array(nSparks);
    const spVx = new Float32Array(nSparks);
    const spVy = new Float32Array(nSparks);
    const spLife = new Float32Array(nSparks);
    const spR = new Float32Array(nSparks);
    for (let i = 0; i < nSparks; i++) {
      const up = i < nSparks * 0.62;
      const t = up ? CLIMB[0] + (CLIMB[1] - CLIMB[0]) * sg.rand() : SINK[0] + (SINK[1] + 0.7 * CURL - SINK[0]) * sg.rand();
      const pt = up ? spiralPt(interp1D(t, T_UP, U_ARR)) : descentPt(t);
      spT[i] = t;
      spX[i] = pt[0]; spY[i] = pt[1]; spZ[i] = pt[2];
      spVx[i] = sg.normal(0, 17);
      spVy[i] = sg.uniform(-4, 30);
      spLife[i] = sg.uniform(0.35, 1.25);
      spR[i] = sg.rand();
    }

    const topArr = new Int32Array(GH * GW);
    const outArr = new Float32Array(GH * GW * 4);
    const runArr = new Float32Array(GH * GW * 4);
    const lightArr = new Float32Array(GH * GW);
    const fullMask = new Uint8Array(GH * GW);

    function at(t) {
      topArr.fill(-1);
      for (let i = 0; i < count; i++) {
        if (born[i] <= t && gone[i] > t) topArr[cells[i]] = i;
      }
      outArr.fill(0);
      runArr.fill(0);
      lightArr.fill(0);
      fullMask.fill(0);

      for (let c = 0; c < GH * GW; c++) {
        const k = topArr[c];
        if (k >= 0) {
          fullMask[c] = 1;
          outArr[c * 4] = cellIdx[k] + 1;
          outArr[c * 4 + 1] = cellKind[k];
          outArr[c * 4 + 2] = clip(1 - (t - born[k]) / 0.20, 0, 1);
        }
      }

      let lit = 0;
      for (let m = 0; m < lamps.length; m++) {
        const [X, Y, n] = lamps[m];
        if (T_UP[n] <= t && t < T_DOWN[n]) {
          let b = 0.82 + 0.18 * Math.sin(2 * Math.PI * (9 * U_ARR[n] - 1.04 * t)) + 0.9 * Math.exp(-(t - T_UP[n]) / 0.25);
          b += 1.0 * swellVal((Y - LOW) / (TOP - LOW), (t - SWELL) / BEAT);
          const sc = b * 0.95;
          for (let dy = -10; dy <= 10; dy++) {
            const yy = Y + dy;
            if (yy < 0 || yy >= GH) continue;
            for (let dx = -10; dx <= 10; dx++) {
              const xx = X + dx;
              if (xx < 0 || xx >= GW) continue;
              lightArr[yy * GW + xx] += HALO[(dy + 10) * 21 + (dx + 10)] * sc;
            }
          }
          lit++;
        }
      }
      for (let i = 0; i < lightArr.length; i++) if (lightArr[i] > 1.5) lightArr[i] = 1.5;

      const addRun = (x, y, v, z = null) => {
        const ix = Math.floor(CX + x), iy = Math.floor(y);
        if (ix >= 11 && ix < GW - 11 && iy >= 199 && iy < GH) {
          const cell = iy * GW + ix;
          if (z === null || z > -0.12 || !fullMask[cell]) {
            if (v > runArr[cell * 4]) runArr[cell * 4] = v;
          }
        }
      };

      let u = null, head = null;
      if (t >= CLIMB[0] && t <= CLIMB[1]) u = interp1D(t, T_UP, U_ARR);
      else if (t >= SINK[0] && t <= SINK[1] + CURL) u = interp1D(-t, REV_TDOWN, REV_U);

      if (u !== null) {
        const up = t < 8;
        const nBack = 320;
        for (let bi = 0; bi < nBack; bi++) {
          const back = (0.62 * bi) / (nBack - 1);
          const past = clip(t - back, up ? CLIMB[0] : SINK[0], up ? CLIMB[1] : SINK[1] + CURL);
          const pt = up ? spiralPt(interp1D(past, T_UP, U_ARR)) : descentPt(past);
          const glow = 1.9 * Math.exp(-back / 0.15) * (up ? 1 : 1 - 0.55 * clip((t - SINK[1] - 0.75 * CURL) / (0.25 * CURL), 0, 1));
          addRun(pt[0], pt[1], glow, pt[2]);
          const gSide = glow * 0.55 * Math.exp(-back / 0.10);
          addRun(pt[0], pt[1] - 1, gSide, pt[2]);
          addRun(pt[0], pt[1] + 1, gSide, pt[2]);
        }
        const hPt = up ? spiralPt(u) : descentPt(t);
        const near = hPt[2] > -0.12 ? 0.55 + 0.45 * hPt[2] : 0.30;
        const hx = Math.round(CX + hPt[0]), hy = Math.round(hPt[1]);
        for (let dy = -36; dy <= 36; dy++) {
          const yy = hy + dy;
          if (yy < 0 || yy >= GH) continue;
          for (let dx = -36; dx <= 36; dx++) {
            const xx = hx + dx;
            if (xx < 0 || xx >= GW) continue;
            lightArr[yy * GW + xx] += 2.0 * near * Math.exp(-(dx * dx + dy * dy) / 210.0);
          }
        }
        const cyClamped = clip(Math.floor(hPt[1]), 0, GH - 1), cxClamped = clip(Math.floor(CX + hPt[0]), 0, GW - 1);
        if (hPt[2] > -0.12 || !fullMask[cyClamped * GW + cxClamped]) {
          head = [CX + hPt[0], hPt[1]];
        }
      }

      const s = t > 8 ? t - T_END : t;
      const env = interp1D(
        s,
        [SINK[1] + 0.72 * CURL - T_END, SINK[1] + CURL - T_END, LAND - 0.10, LAND + 0.16, LAND + 1.0],
        [0, 0.75, 0.80, 1, 0]
      );
      if (env > 0) {
        for (let y = FOOT + 37; y < FOOT + 42; y++) {
          for (let x = -15; x <= 15; x++) {
            addRun(x, y, 1.5 * env * Math.exp(-Math.pow(x / (3 + 5 * env), 2) - Math.pow((y - FOOT - 38) / 2.2, 2)));
          }
        }
        for (let dy = -38; dy <= 38; dy++) {
          const yy = FOOT + 42 + dy;
          if (yy < 0 || yy >= GH) continue;
          for (let dx = -38; dx <= 38; dx++) {
            const xx = CX + dx;
            if (xx < 0 || xx >= GW) continue;
            lightArr[yy * GW + xx] += 1.6 * env * Math.exp(-(dx * dx + dy * dy) / 260.0);
          }
        }
      }
      for (let i = 0; i < embers.length; i++) {
        const [t1, x1, vx, vy, r] = embers[i];
        const a = s - t1;
        if (a > 0 && a < 0.5 + 0.7 * r) {
          addRun(x1 + vx * a + 1.5 * Math.sin(5 * a + 9 * r), FOOT + 39 + vy * a, (1 - a / (0.5 + 0.7 * r)) * (0.25 + 0.7 * r * r));
        }
      }
      for (let i = 0; i < nSparks; i++) {
        const a = t - spT[i];
        if (a > 0 && a < spLife[i]) {
          const dx = spVx[i] * (1 - Math.exp(-2 * a)) * 0.5;
          const dy = spVy[i] * a - 34 * a * a;
          addRun(spX[i] + dx, spY[i] + dy, Math.pow(1 - a / spLife[i], 1.5) * (0.25 + 1.1 * spR[i] * spR[i]), spZ[i]);
        }
      }
      for (let c = 0; c < GH * GW; c++) outArr[c * 4 + 3] = lightArr[c];
      return { outArr, runArr, litFrac: lit / Math.max(lamps.length, 1), lit, head };
    }
    return { at, cellCount: count };
  }

  function makeWillow(stars = 360, each = 650) {
    const g = createRng(5);
    const total = stars * each;
    const aArr = new Float32Array(total * 4);
    const bArr = new Float32Array(total * 4);
    const cArr = new Float32Array(total * 2);
    let idx = 0;
    for (let i = 0; i < stars; i++) {
      const th = Math.acos(1 - 1.55 * (i + 0.5) / stars) + g.normal(0, 0.07);
      let phi = i * 2.39996323 + g.normal(0, 0.22);
      if (Math.cos(phi) < -0.05) phi = Math.PI - phi;
      const length = 2.62 * (1.12 - 0.74 * Math.pow(g.rand(), 1.25));
      const weight = 1.14 * length * (0.25 + 1.5 * Math.pow(g.rand(), 1.6));
      for (let k = 0; k < each; k++) {
        aArr[idx * 4] = phi; aArr[idx * 4 + 1] = th; aArr[idx * 4 + 2] = length; aArr[idx * 4 + 3] = Math.pow(g.rand(), 0.85);
        bArr[idx * 4] = g.rand(); bArr[idx * 4 + 1] = g.rand(); bArr[idx * 4 + 2] = g.rand(); bArr[idx * 4 + 3] = g.rand();
        cArr[idx * 2] = g.rand(); cArr[idx * 2 + 1] = weight;
        idx++;
      }
    }
    return { aArr, bArr, cArr, count: total };
  }

  const FAR_SHELLS = [
    [DROP + 0.02, [-4.3, 5.9, -9], 2.5, [1.0, 0.30, 0.10]],
    [DROP + 0.16, [4.4, 6.9, -10], 2.7, [0.34, 0.26, 1.0]],
    [DROP + 0.34, [-3.0, 8.9, -12], 2.4, [1.0, 0.62, 0.26]],
    [DROP + 0.50, [5.0, 3.7, -9], 1.8, [1.0, 0.14, 0.24]],
    [DROP + 0.72, [-5.3, 3.3, -11], 1.9, [0.30, 0.55, 1.0]],
    [DROP + 0.96, [1.7, 9.8, -12], 2.5, [1.0, 0.44, 0.14]],
    [DROP + 1.55, [-5.2, 6.9, -12], 1.9, [0.72, 0.24, 0.95]],
    [DROP + 2.75, [-4.5, 4.6, -11], 1.7, [1.0, 0.24, 0.20]],
    [DROP + 3.20, [4.7, 7.6, -13], 1.8, [0.36, 0.50, 1.0]],
  ];

  function makeFar() {
    const g = createRng(31);
    const stars = 130, each = 120;
    const total = FAR_SHELLS.length * stars * each;
    const aArr = new Float32Array(total * 4);
    const bArr = new Float32Array(total * 4);
    let idx = 0;
    for (let i = 0; i < FAR_SHELLS.length; i++) {
      for (let s = 0; s < stars; s++) {
        const th = Math.acos(1 - 2 * (s + 0.5) / stars) + g.normal(0, 0.05);
        const phi = s * 2.39996 + g.normal(0, 0.05);
        const r2 = g.rand(), r3 = g.rand();
        for (let k = 0; k < each; k++) {
          aArr[idx * 4] = i; aArr[idx * 4 + 1] = Math.pow(g.rand(), 0.7); aArr[idx * 4 + 2] = th; aArr[idx * 4 + 3] = phi;
          bArr[idx * 4] = g.rand(); bArr[idx * 4 + 1] = r2; bArr[idx * 4 + 2] = r3; bArr[idx * 4 + 3] = g.rand();
          idx++;
        }
      }
    }
    return { aArr, bArr, count: total };
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: "high-performance",
    });
    if (!gl) return null;

    const extFloat = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    const W = Math.max(360, Math.round(viewportW * dpr));
    const H = Math.max(360, Math.round(viewportH * dpr));
    canvas.width = W;
    canvas.height = H;

    const GW = Math.max(270, Math.round(GH * (W / H)));
    const CX = Math.floor(GW / 2);
    const LW = GW * 2, LH = GH * 2;
    const BLOOM_AT = [0, 4.79, 0];

    const NOISE = `
float h2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}`;

    const PAINT = `
vec3 hx(int h) {
  return pow(vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255.0, vec3(2.2));
}
vec3 five(float t, int a, int b, int c, int d, int e) {
  int i = int(clamp(t, 0.0, 4.0));
  return hx(i == 0 ? a : i == 1 ? b : i == 2 ? c : i == 3 ? d : e);
}
const int PAL[40] = int[40](
  0x220C34, 0x5C1038, 0xA81C34, 0xDC3A34, 0xFF8258,
  0x5A1236, 0xA0301E, 0xE06C18, 0xFFB030, 0xFFE88A,
  0x5E2A1E, 0xA85A1C, 0xE8942A, 0xFFCE58, 0xFFF6CC,
  0x0A1430, 0x0F2A3E, 0x1A4A48, 0x3C7454, 0x94B476,
  0x3A3468, 0x7A6E9E, 0xBCAEC4, 0xF2E2D2, 0xFFFAEC,
  0x7A2E2C, 0xC25A34, 0xF2944A, 0xFFC27A, 0xFFE8B8,
  0x2C3A78, 0x5468B0, 0x8CA2DC, 0xC4D4F8, 0xF4F8FF,
  0x34081E, 0x9A1420, 0xEC3222, 0xFF6A3E, 0xFFF0DC
);
vec3 pal(float i) { return hx(PAL[int(i + 0.5)]); }
float bayer(ivec2 p) {
  int x = p.x & 3, y = p.y & 3;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[y * 4 + x]) + 0.5) / 16.0;
}`;

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(0,0), vec2(1,0), vec2(0,1), vec2(1,1));
out vec2 uv;
void main() {
  vec2 p = POS[gl_VertexID];
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

    const DOWN_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = texture(S, uv) * 4.0;
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * vec2(float(i & 1), float(i >> 1)) * 2.0 - t);
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * (vec2(float(i & 1), float(i >> 1)) * 4.0 - 2.0)) * 0.5;
  o = c / 10.0;
}`;

    const UP_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S, B;
uniform float K;
out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = vec4(0.0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++)
    c += texture(S, uv + t * vec2(float(x), float(y))) * float((2 - abs(x)) * (2 - abs(y)));
  o = texture(B, uv) + c / 16.0 * K;
}`;

    const ROOM_FS = `#version 300 es
precision highp float;
precision highp int;
uniform float T, LP, LOOP, HIT, HUSH, LEFT, RIGHT;
uniform int GW_U, CX_U;
uniform sampler2D TREE;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
${NOISE}
${PAINT}
const int EDGE = 191, WATER = 208;
const float DISC = 28.0;
vec3 glCol = vec3(0.0);
float strike() {
  float a = T - HIT;
  return smoothstep(-0.005, 0.045, a) * exp(-max(a - 0.20, 0.0) / 0.34);
}
vec3 sky(ivec2 c, vec2 p, float b) {
  vec2 moonPos = vec2(float(CX_U), 322.0);
  float v = 6.1 * exp(-(p.y - 212.0) / 92.0) + 2.6 * strike() * exp(-max(p.y - 216.0, 0.0) / 210.0) - 1.3 * HUSH;
  float md = length(p - moonPos);
  v += 2.1 * exp(-max(md - DISC, 0.0) / 26.0) + 0.5 * smoothstep(118.0, 70.0, md);
  for (int j = 0; j < 4; j++) {
    float fj = float(j), base = j == 0 ? 268.0 : j == 1 ? 309.0 : j == 2 ? 366.0 : 421.0;
    float x = p.x * (j < 2 ? 0.021 : 0.017) + fj * 13.7;
    float body = (vn(vec2(x, fj * 5.0)) - 0.50) * 2.0;
    float top = base + (j < 2 ? 13.0 : 11.0) * body * (0.62 + 0.55 * vn(vec2(p.x * 0.075 + fj * 9.0, 3.0))) + 1.6 * vn(vec2(p.x * 0.24, fj));
    if (body > 0.05 && p.y > base && p.y < top) v += p.y > top - 1.6 ? 1.35 : 0.62;
  }
  int i = int(clamp(floor(v + 0.5 + (b - 0.5) * 0.55), 0.0, 8.0));
  int m[9] = int[9](0x080920, 0x0D0F2E, 0x151540, 0x1F1C52, 0x2F2664, 0x483272, 0x6C4078, 0x9C5674, 0xD8885E);
  return hx(m[i]);
}
bool moon(ivec2 c, out vec3 col) {
  vec2 moonPos = vec2(float(CX_U), 322.0);
  vec2 q = vec2(c) + 0.5 - moonPos;
  float l = length(q), b = bayer(c);
  if (l > DISC) return false;
  float sea = vn(q * 0.085 + vec2(3.1, 7.4)) + 0.45 * vn(q * 0.21 + vec2(9.0, 2.0)) - 0.10 * length(q - vec2(9.0, -8.0)) / DISC;
  float t = 3.0 - (sea > 0.80 + 0.06 * b ? 1.0 : 0.0) - (sea > 0.98 + 0.06 * b ? 1.0 : 0.0) - (l > DISC - 2.2 ? 0.8 : 0.0) + 0.35 * (q.y / DISC);
  for (int k = 0; k < 5; k++) {
    vec2 at = DISC * 0.82 * (vec2(h2(vec2(float(k), 3.0)), h2(vec2(float(k), 8.0))) * 2.0 - 1.0) * 0.8;
    float d = length(q - at), r = 1.6 + 1.8 * h2(vec2(float(k), 5.0));
    if (d < r) t = d < r - 1.0 ? 2.2 : 3.2;
  }
  col = five(floor(clamp(t + 0.5, 0.0, 4.0)), 0xA08CA0, 0xC4ACAE, 0xDCC6B8, 0xF2E2C8, 0xFFF4DA);
  glCol += col * 0.13;
  return true;
}
float fog(vec2 p) {
  vec2 go = 0.55 * vec2(cos(LP), sin(LP));
  float n = vn(vec2(p.x * 0.016, p.y * 0.050) + go) * 0.65 + vn(vec2(p.x * 0.041 + 7.0, p.y * 0.11) - go) * 0.35;
  float low = exp(-pow((p.y - 236.0) / 24.0, 2.0)), veil = 0.62 * exp(-pow((p.y - 311.0) / 11.0, 2.0));
  return max(low, veil) * smoothstep(0.30, 0.74, n);
}
vec3 stars(ivec2 c) {
  ivec2 g = c / 11;
  vec2 k = vec2(g);
  if (h2(k + 5.0) < 0.80 - 0.25 * smoothstep(260.0, 470.0, float(c.y))) return vec3(0.0);
  ivec2 at = ivec2(int(1.0 + 8.0 * h2(k + 1.0)), int(1.0 + 8.0 * h2(k + 2.0)));
  ivec2 d = abs(c - g * 11 - at);
  float r = h2(k + 9.0);
  if (d == ivec2(0)) return r > 0.80 ? hx(0xF0E8FF) : r > 0.4 ? hx(0x7C80C0) : hx(0x45488A);
  if (r > 0.93 && d.x + d.y == 1) return hx(0x5A5EA0);
  return vec3(0.0);
}
int snow(ivec2 c) {
  int best = 0;
  for (int k = 0; k < 3; k++) {
    float w = k == 0 ? 12.0 : k == 1 ? 17.0 : 29.0, j0 = floor(float(c.x) / w);
    for (float j = j0 - 1.0; j < j0 + 2.0; j++) for (int n = 0; n < 2; n++) {
      vec2 id = vec2(j, float(k * 2 + n) * 7.0 + 3.0);
      float turns = float(k + 1), y = 480.0 - mod(290.0 * (h2(id) + turns * T / LOOP), 290.0);
      float x = (j + h2(id + 20.0)) * w + 3.0 * sin(LP * (2.0 + turns) + y * 0.045 + 6.0 * h2(id + 30.0));
      ivec2 d = c - ivec2(floor(vec2(x, y)));
      if (d == ivec2(0) || (k == 2 && d.y == 0 && d.x == 1)) best = max(best, k + 1);
    }
  }
  return best;
}
float awake(float x, float h) {
  float on = HIT + 0.08 + abs(x - float(CX_U)) / 150.0 + 0.15 * h, off = 10.0 + 2.5 * h;
  return step(on, T) * (1.0 - step(off, T));
}
int edgeOf(float id, float w, float s) {
  return int(floor((id + 0.50 * (h2(vec2(id, s)) - 0.5)) * w));
}
bool haus(ivec2 c, int k, out vec3 col) {
  float w = k == 0 ? 33.0 : k == 1 ? 27.0 : 21.0, s = float(k) * 5.0 + 31.0;
  float x = float(c.x + k * 41 + 200), id = floor(x / w), fl = strike();
  int X = int(x);
  if (X < edgeOf(id, w, s)) id -= 1.0;
  else if (X >= edgeOf(id + 1.0, w, s)) id += 1.0;
  int L = edgeOf(id, w, s), wd = edgeOf(id + 1.0, w, s) - L, lx = X - L, m = min(lx, wd - 1 - lx), y = c.y - WATER;
  float r = h2(vec2(id, s + 1.0)), r2 = h2(vec2(id, s + 2.0));
  int wall = (k == 0 ? 17 : k == 1 ? 25 : 32) + int(3.0 * r), roof = k == 2 ? 4 : 6, up = y - wall;
  if (up >= roof - 1) {
    int from = r2 > 0.5 ? 1 : wd - 7, a = lx - from;
    if (k == 2 || a < 0 || a > 5 || up >= roof + 4) return false;
    if (up == roof + 3) { if ((a & 1) == 1) return false; col = hx(k == 0 ? 0xB4623E : 0x6E4456); return true; }
    if (up >= roof) { col = up == roof + 2 ? hx(k == 0 ? 0xC4CCF6 : 0x7A82C2) : hx(k == 0 ? (a > 3 ? 0x7C6070 : 0x503C58) : (a > 3 ? 0x4E4068 : 0x3A2E56)); return true; }
  }
  if (up >= roof || (up >= roof - 2 && m < 1)) return false;
  int cell = k == 0 ? 5 : k == 1 ? 4 : 3, n = max((wd - 3) / cell, 1), at = lx - (wd - n * cell + cell - 2) / 2, wx = at - (at / cell) * cell;
  bool col_ = at >= 0 && at / cell < n && wx < (k == 2 ? 1 : 2);
  float id_ = float(at / cell);
  if (up >= 0) {
    col = up == roof - 1 ? hx(k == 0 ? 0xD4DCFF : k == 1 ? 0x8E98D0 : 0x565C98) : hx(k == 0 ? (lx > wd * 2 / 3 ? 0x6C7CB0 : (lx % 4) == 0 ? 0x3E4A7C : 0x4C5A90) : k == 1 ? (lx > wd * 2 / 3 ? 0x4A548C : 0x3A4276) : 0x33346A);
    float lie = vn(vec2(float(c.x) * 0.16 + float(k) * 9.0, 4.0)) * 3.2 + (r2 - 0.5);
    if (up < roof - 1 && float(roof - 1 - up) < lie) col = hx(k == 0 ? (float(roof - up) < lie ? 0xAEB8EE : 0x7C88C4) : k == 1 ? 0x6E78B4 : 0x484E88);
    if (up == 0 && h2(vec2(floor(float(lx) / 3.0), id)) > 0.45) col = hx(k == 0 ? 0xAEB8EE : k == 1 ? 0x6E78B4 : 0x484E88);
    if (k < 2 && up > 0 && up < 4 && at >= 0 && at / cell < n && (at / cell) % 2 == 0) {
      bool on = h2(vec2(id_ + 3.0, id + s)) < 0.34;
      if (wx < 2 && up < 3) { col = hx(on ? (k == 0 ? 0xFFC24A : 0xD8923E) : 0x1A1636); if (on) glCol += col * 0.13; }
      else if (up == 3 && wx < 2) col = hx(k == 0 ? 0xC4CCF6 : 0x7A82C2);
    }
    if (fl > 0.25) col = mix(col, hx(0xFFC8A0), up == roof - 1 ? 0.5 : 0.22);
    return true;
  }
  int floor_ = (wall - 1 - y) / 5, fy = (wall - 1 - y) % 5;
  bool ground = y < 4, right = lx > wd * 3 / 4;
  col = hx(k == 0 ? (y < 8 ? (right ? 0x9A7470 : 0x7C5C66) : right ? 0x7E646E : 0x5E4A62) : k == 1 ? (right ? 0x54446C : 0x43365E) : 0x2F2856);
  if (up == -1) col = hx(k == 0 ? 0xB09498 : k == 1 ? 0x6A5A80 : 0x443C6C);
  else if (lx == 0) col = hx(k == 0 ? 0x3A2C4C : k == 1 ? 0x30284E : 0x28224C);
  else if (ground && k == 0) {
    int g = lx % 9;
    if (y == 3) col = hx(r > 0.6 ? 0x8E2A34 : r > 0.3 ? 0x24505A : 0x3A3468);
    else if (g > 1 && g < 8 && h2(vec2(float(lx / 9), id + s)) < 0.55) { col = hx(g == 5 ? 0x5A3230 : y == 2 ? 0xFFD873 : 0xFFB24A); glCol += col * 0.15; }
  } else if (col_ && fy > 0 && fy < 4 && y > (k == 0 ? 3 : 0)) {
    float q = h2(vec2(id_ + id * 7.0, float(floor_) + s)), live = (k == 0 ? 0.30 : k == 1 ? 0.24 : 0.12) * (0.55 + 0.9 * r2);
    bool on = q < live || (q < live * 1.4 + 0.08 && awake(float(c.x), q) > 0.5);
    col = hx(on ? (q < live * 0.55 ? 0xFFCE66 : 0xF09A3C) : k == 0 ? 0x1E1838 : k == 1 ? 0x261E46 : 0x241E48);
    if (on) { if (k == 2) col = hx(0xB07048); glCol += col * (k == 0 ? 0.15 : 0.10); }
  } else if (k < 2 && fy == 4 && (floor_ == 0 || floor_ == 2)) {
    col = hx(k == 0 ? ((lx & 1) == 0 ? 0x1C1430 : 0x3A2C48) : 0x2C2448);
  }
  if (fl > 0.25) col = mix(col, hx(0xE09A70), k == 0 ? 0.22 : 0.30);
  return true;
}
bool sacre(ivec2 c, out vec3 col) {
  ivec2 d = c - ivec2(CX_U + 87, 250);
  int ax = abs(d.x);
  float hill = -1.5 - pow(float(d.x) / 15.0, 2.0);
  if (float(d.y) < hill) { col = hx(h2(vec2(c / 2) + 4.0) > 0.90 ? 0xA87050 : 0x2C2654); return d.y > -20; }
  bool in_ = false;
  float lit = 0.0;
  if (d.y < 7 && ax <= 11) { in_ = true; lit = d.y == 6 ? 3.0 : d.x > 5 ? 2.6 : 1.6; if (d.y < 5 && d.y > 0 && (ax == 0 || ax == 3 || ax == 6)) lit = 0.4; }
  float big = d.y < 10 ? 5.0 : 5.4 * sqrt(max(1.0 - pow(float(d.y - 10) / 11.0, 2.0), 0.0));
  if (d.y >= 7 && d.y < 21 && float(ax) <= big) { in_ = true; lit = (d.x > 1 ? 2.8 : d.x < -2 ? 1.2 : 2.0) - (d.y < 10 && (ax & 1) == 1 ? 1.2 : 0.0); }
  if (d.y >= 21 && d.y < 25 && ax <= (d.y < 23 ? 1 : 0)) { in_ = true; lit = 2.8; }
  int e = abs(ax - 9);
  float small = 2.6 * sqrt(max(1.0 - pow(float(d.y - 7) / 6.0, 2.0), 0.0));
  if (d.y >= 7 && d.y < 13 && float(e) <= small) { in_ = true; lit = d.x > 0 ? 2.6 : 1.6; }
  if (d.y == 13 && e == 0) { in_ = true; lit = 2.6; }
  if (!in_) return false;
  col = five(floor(lit + 0.5), 0x453C70, 0x665A8C, 0x8A7CA6, 0xB4A6C2, 0xD8CCD8);
  glCol += col * 0.05;
  return true;
}
bool lamp(ivec2 c, out vec3 col) {
  int x = (c.x + 7) % 27 - 13, y = c.y - WATER;
  if (y < 0 || y > 12 || abs(x) > 1) return false;
  if (y > 8 && y < 12) { col = hx(x == 0 ? 0xFFF6D0 : 0xFFC860); glCol += col * 0.40; return true; }
  if (x != 0 && y != 0 && y != 12) return false;
  if (y == 12 && x != 0) return false;
  col = hx(0x140E24);
  return true;
}
bool segment(vec2 d, float an, float len, float w) {
  vec2 u = vec2(sin(an), cos(an));
  return length(d - u * clamp(dot(d, u), 0.0, len)) < w;
}
bool tower(ivec2 c, out vec3 col) {
  ivec2 d = c - ivec2(CX_U - 91, 247);
  int ax = abs(d.x);
  float fl = strike();
  if (d.y >= 13) {
    int y = d.y - 13;
    if (y < 2 && ax <= 14) { col = hx(y == 1 ? 0xC4CCF6 : 0x4A3558); return true; }
    if (y >= 2 && y < 14 && float(ax) <= 11.5 * pow(1.0 - pow(float(y - 2) / 12.5, 1.7), 0.62)) {
      col = hx(d.x < -6 ? 0x353A72 : d.x < 0 ? 0x4C5A90 : d.x < 6 ? 0x6C7CB0 : 0x9AA6DA);
      if (y > 3 && y < 8 && ax <= 1) { col = hx(y == 7 ? 0xC4CCF6 : 0xFFC24A); if (y < 7) glCol += col * 0.14; }
      return true;
    }
    if (y >= 13 && y < 18 && ax <= 2) { bool gap = ax == 1 && y > 13 && y < 17; col = hx(gap ? 0xFFD873 : y == 17 ? 0xC4CCF6 : 0x4C5A90); if (gap) glCol += col * 0.2; return true; }
    if (y >= 18 && y < 24 && ax == 0) { col = hx(0xFFC24A); return true; }
    return false;
  }
  if (ax > 12 || c.y < 198) return false;
  col = hx(d.x < -6 ? 0x3E3050 : d.x < 5 ? 0x5E4A62 : 0x86707A);
  if ((d.y + 40) % 5 == 0) col *= 0.82;
  if (d.y == -13 || d.y == -12) col = hx(d.y == -12 ? 0x8088C8 : 0x5A3E66);
  for (int i = -1; i < 2; i++) if (abs(d.x - i * 6) <= 1 && d.y <= -17 && d.y >= -25 && !(d.y == -17 && d.x != i * 6)) {
    col = hx(d.y > -20 ? 0xE8802C : 0xFFC24A);
    glCol += col * 0.16;
  }
  vec2 q = vec2(d);
  float l = length(q), a = T - HIT, x = clamp(T / HIT, 0.0, 1.0);
  if (l < 11.6) col = hx(l < 10.4 ? 0xFFE9B0 : 0xB4702C);
  if (l < 10.4) {
    if (d.x + d.y < -7) col = hx(0xF2C880);
    if (d.x + d.y < -11) col = hx(0xD8A062);
    for (int i = 0; i < 12; i++) {
      float an = float(i) * 0.5235988;
      if (d == ivec2(round(9.0 * vec2(sin(an), cos(an)))) || (i % 3 == 0 && d == ivec2(round(8.0 * vec2(sin(an), cos(an)))))) col = hx(i % 3 == 0 ? 0x4A1A34 : 0xB4702C);
    }
    float back = smoothstep(9.6, 14.2, T), mn = a < 0.0 ? -0.5236 * (1.0 - x * x * (1.6 - 0.6 * x)) : -0.5236 * back;
    mn = round(mn / 0.1047) * 0.1047;
    if (segment(q, mn / 12.0 - 0.02, 4.6, 0.80) || segment(q, mn, 8.2, 0.58)) col = hx(0x3A1030);
    if (l < 1.1) col = hx(0xC83A2C);
    glCol += col * (0.16 + 0.9 * (a > 0.0 ? exp(-a / 0.6) : 0.0));
  }
  if (l >= 11.6 && fl > 0.25) col = mix(col, hx(0xF09A60), 0.28);
  return true;
}
float bowl(float y) {
  float t = 1.0 - clamp((y - 0.025) / 0.385, 0.0, 1.0);
  return 0.098 + 0.150 * sqrt(1.0 - t * t * t * 0.98);
}
vec3 cupTone(float t, bool blue) {
  return blue ? five(t, 0x1A1A44, 0x343E7C, 0x5E72B4, 0x9CB4E4, 0xEAF2FF) : five(t, 0x2C1436, 0x5E2A50, 0x9C4A62, 0xDE8A80, 0xFFDCBC);
}
float lampNow() { return 1.35 * max(LEFT, RIGHT) + 1.2 * strike() - 1.0 * HUSH; }
bool eiffel(ivec2 c, out vec3 col) {
  float h = (float(c.y) - 216.0) / 176.0, x = abs(float(c.x) + 0.5 - float(CX_U));
  int X = int(x), Y = c.y - 216;
  if (h < 0.0 || h > 1.0) return false;
  float w = h > 0.945 ? 0.6 : 47.0 * exp(-4.6 * h) + 1.1 + 1.2 * step(h, 0.90);
  bool deck = (abs(h - 0.21) < 0.017 && x < w + 2.5) || (abs(h - 0.43) < 0.012 && x < w + 2.0) || (abs(h - 0.90) < 0.012 && x < w + 1.6);
  if (x > w && !deck) return false;
  float leg = h < 0.21 ? w * 0.40 + 1.0 : h < 0.43 ? w * 0.46 + 0.6 : 99.0, in_ = w - leg;
  float span_ = 47.0 * exp(-4.6 * 0.06) * 0.60, rise = 0.185 - 0.13 * (1.0 - sqrt(max(1.0 - pow(x / span_, 2.0), 0.0)));
  bool arch = h < 0.195 && x < span_ && abs(h - rise) < 0.011;
  if (!deck && x < in_ && !arch) return false;
  bool edge = x > w - 1.3 || abs(x - in_) < 0.8, web = (X + Y) % 6 == 0 || (X - Y + 600) % 6 == 0;
  float t = (deck ? (fract(h * 88.0) < 0.5 ? 3.3 : 2.7) : arch ? 2.8 : edge ? 2.6 : web ? 2.0 : 0.55) - 0.9 * h + 0.35 * float(c.x > CX_U) + 0.5 * strike();
  col = five(floor(clamp(t + 0.5, 0.0, 4.0)), 0x4A2640, 0x8A4634, 0xCE7A30, 0xFFBE4A, 0xFFE9A0);
  glCol += col * 0.11;
  float glint = max(step(HIT, T) * (1.0 - smoothstep(9.2, 9.8, T)), smoothstep(12.6, 13.2, T) * (1.0 - smoothstep(14.2, 15.0, T)));
  float r = h2(vec2(c) + 3.0), ph = fract(T * 1.6 + h2(vec2(c) + 9.0));
  if (glint > 0.0 && r > 0.93 && ph < 0.30 * glint) { col = hx(ph < 0.20 * glint ? 0xFFFFF0 : 0xFFE9A0); glCol += col * 0.4; }
  return true;
}
bool cup(ivec2 c, ivec2 at, float k, float side, bool blue, out vec3 col) {
  vec2 d = vec2(c - at) / k;
  float lamp = lampNow(), y = d.y, r = bowl(y);
  vec2 e = vec2(d.x / 0.345, (y - 0.034) / 0.048);
  bool hit = false;
  if (dot(e, e) < 1.0) { col = cupTone(floor(1.1 + lamp + (d.x > 0.1 ? 1.0 : 0.0) + (e.y > 0.2 ? 0.7 : -0.6)), blue); hit = true; }
  vec2 h = vec2((d.x - side * 0.262) * 1.10, (y - 0.240) * 0.92);
  float hl = length(h);
  if (abs(hl - 0.088) < 0.027) { col = cupTone(floor(0.6 + lamp + (h.y > 0.02 ? 1.0 : 0.0) + (side > 0.0 ? 0.6 : 0.0)), blue); hit = true; }
  if (y > 0.04 && y < 0.41 && abs(d.x) < r) {
    float t = d.x / r;
    col = cupTone(floor(0.75 + lamp * (0.7 + 0.6 * t) + 1.5 * smoothstep(-0.5, 0.95, t) - 0.8 * smoothstep(0.24, 0.06, y)), blue);
    if (abs(y - 0.335) < 0.012) col = hx(lamp + t > 0.9 ? 0xFFC24A : lamp + t > 0.0 ? 0xC87A30 : 0x7A4428);
    if (t > 0.50 && t < 0.70 && y > 0.15 && y < 0.29) col = cupTone(4.0, blue);
    hit = true;
  }
  vec2 m = vec2(d.x / 0.252, (y - 0.41) / 0.040);
  if (dot(m, m) < 1.0) {
    col = m.y < -0.25 || abs(m.x) > 0.88 ? cupTone(3.0 + step(0.3, lamp), blue) : hx(m.y > 0.45 ? 0x5A2418 : m.x > 0.1 && m.x < 0.5 ? 0xC8743A : 0x8A3E20);
    hit = true;
  }
  return hit;
}
vec3 peel(float t) { return five(t, 0x6E1E24, 0xB8401C, 0xEE741C, 0xFFA83C, 0xFFE2A0); }
bool fruit(ivec2 c, vec2 at, float r, bool leaf, out vec3 col) {
  vec2 q = vec2(c) + 0.5 - at - vec2(0.0, r * 0.90);
  q.y *= 1.10;
  if (leaf) {
    vec2 l = q - vec2(2.4, r + 1.2);
    float a = l.x * 0.92 + l.y * 0.38, b = -l.x * 0.38 + l.y * 0.92;
    if (abs(a) < 4.4 && abs(b) < 1.7 * (1.0 - a * a / 20.0)) { col = hx(b > 0.0 ? 0x58A83E : 0x1E6A42); return true; }
    if (abs(q.x) < 0.9 && q.y > r - 1.2 && q.y < r + 1.6) { col = hx(0x3A5030); return true; }
  }
  float l = length(q);
  if (l > r) return false;
  vec3 n = vec3(q, sqrt(max(r * r - l * l, 0.0))) / r;
  float t = 1.0 + 0.9 * lampNow() + 1.9 * (dot(n, normalize(vec3(-0.55, 0.62, 0.55))) - 0.45);
  t += 0.9 * smoothstep(0.62, 0.95, n.x) * step(-0.45, n.y);
  col = peel(floor(t + 0.5));
  if (length(q - vec2(-r * 0.34, r * 0.42)) < 1.2) col = peel(4.0);
  if (h2(vec2(c) + at) > 0.90 && t > 1.0) col = peel(floor(t + 0.5) - 1.0);
  return true;
}
bool wedge(ivec2 c, vec2 at, out vec3 col) {
  vec2 q = vec2(c) + 0.5 - at;
  float l = length(q);
  if (q.y < 0.0 || l > 5.4) return false;
  float an = atan(q.y, q.x);
  col = l > 4.3 ? hx(0xEE741C) : abs(fract(an * 1.6) - 0.5) > 0.40 ? hx(0xFFE2A0) : hx(0xFFA83C);
  if (q.y < 1.0) col = hx(0xFFD08A);
  return true;
}
bool candle(ivec2 c, ivec2 at, out vec3 col) {
  ivec2 d = c - at;
  int ax = abs(d.x);
  if (d.y >= 0 && d.y < 3 && ax <= (d.y == 0 ? 6 : d.y == 1 ? 8 : 7)) { col = hx(d.y == 0 ? 0x5A2E24 : d.x > -3 && d.x < 2 ? 0xFFD070 : d.y == 2 ? 0xC8803A : 0x8E5028); return true; }
  if (d.y >= 3 && d.y < 19 && ax <= 2) {
    col = hx(d.y > 15 ? (ax < 2 ? 0xFFF0C0 : 0xFFC878) : d.x < 0 ? 0xE8C8B0 : d.x < 2 ? 0xC89A98 : 0x8A5E7C);
    if (d.x == 2 && d.y > 9) col = hx(0xE8C8B0);
    return true;
  }
  if (d.x == 0 && d.y >= 19 && d.y < 21) { col = hx(0x3A1A20); return true; }
  float u = float(d.y - 20) / 9.0;
  if (u >= 0.0 && u < 1.0) {
    float lean = u * u * (1.5 * sin(LP * 9.0) + 0.8 * sin(LP * 23.0)), w = 2.5 * sin(3.14159 * pow(1.0 - u, 1.4)) * (1.0 - 0.25 * u) + 0.3, x = abs(float(d.x) - lean);
    if (x < w) {
      col = hx(u < 0.16 ? 0x5A6CE0 : x < w * 0.45 && u < 0.62 ? 0xFFFBE4 : x < w * 0.8 ? 0xFFDC6A : 0xFF9A2C);
      glCol += col * 0.85;
      return true;
    }
  }
  return false;
}
const int THINGS = 6;
int foot(int n) { return int[6](191, 185, 186, 184, 181, 185)[n]; }
bool thing(int n, ivec2 c, out vec3 col) {
  int ox = CX_U - 135;
  if (n == 0) return cup(c, ivec2(ox + 91, 191), 42.0, 1.0, true, col);
  if (n == 1) return cup(c, ivec2(ox + 54, 185), 49.0, -1.0, false, col);
  if (n == 2) return fruit(c, vec2(float(ox + 200), 186.0), 8.6, true, col);
  if (n == 3) return fruit(c, vec2(float(ox + 184), 184.0), 7.6, false, col);
  if (n == 4) return wedge(c, vec2(float(ox + 173), 181.0), col);
  return candle(c, ivec2(ox + 236, 185), col);
}
float steam(vec2 q, float seed) {
  if (q.y < 0.0 || q.y > 1.0) return 0.0;
  float s = 0.0;
  for (int j = 0; j < 2; j++) {
    float fj = float(j), x = q.x + 0.05 - 0.10 * fj - (0.05 + 0.15 * q.y) * sin(q.y * (6.2 + 0.8 * fj) - LP * 4.0 + seed + fj * 0.9), w = (fj < 0.5 ? 0.085 : 0.060) * (1.0 - 0.35 * q.y);
    s = max(s, smoothstep(w, w * 0.3, abs(x)) * (1.05 - q.y * (1.0 + 0.25 * fj)) * smoothstep(0.0, 0.10, q.y));
  }
  return s;
}
bool fir(ivec2 c, out vec3 col) {
  vec4 q = texelFetch(TREE, c, 0);
  if (q.x < 0.5) return false;
  int i = int(q.x + 0.5) - 1, kind = int(q.y + 0.5), ramp = i / 5;
  float t = float(i - ramp * 5), fl = strike();
  float w = q.w * (1.0 - 0.6 * HUSH), b = bayer(c), fresh = q.z;
  float star_ = T >= HIT ? 1.0 - smoothstep(9.70, 9.95, T) : 0.0;
  float swell = exp(-pow((T - 9.60) / 0.30, 2.0)), beat_ = star_ * (0.75 + 0.25 * sin(LP * 8.0) + 1.3 * swell);
  float down = star_ * exp(-length(vec2(c) - vec2(float(CX_U), 418.0)) / 52.0) * (1.1 + 1.4 * fl + 0.9 * swell);
  if (kind == 1) {
    float lamp = 1.6 * fresh + 1.9 * w + 1.5 * down + 0.9 * fl - 0.9 * HUSH + 0.9 * max(LEFT, RIGHT) * exp(-pow((float(c.y) - 300.0) / 80.0, 2.0)) * 0.5;
    t += floor(lamp + 0.75 * b);
    col = five(clamp(t, 0.0, 4.0), 0x0A1430, 0x0F2A3E, 0x1A4A48, 0x3C7454, 0x94B476);
    if (ramp == 6) col = five(clamp(t, 0.0, 4.0), 0x2C3A78, 0x5468B0, 0x8CA2DC, 0xC4D4F8, 0xF4F8FF);
    else if (lamp > 1.5 + 0.5 * b) col = five(clamp(t - 1.0, 0.0, 4.0), 0x1A4A48, 0x4A6A3C, 0x8E8A3A, 0xD8B04C, 0xFFE08A);
  } else if (kind == 2) {
    col = q.w > 1.35 + 0.3 * b || fl > 0.35 ? hx(0xFFF6DC) : pal(float(i));
    glCol += col * (1.0 + 0.9 * q.w + 0.9 * fl) * (1.0 - 0.6 * HUSH);
  } else if (kind == 7) {
    col = hx(fl > 0.3 ? 0xFFE08A : w > 1.30 + 0.3 * b ? 0xE89A3C : w > 0.75 + 0.3 * b ? 0xB06A30 : 0x74482C);
    glCol += col * 0.12 * w;
  } else if (kind == 4) {
    col = star_ > b * 0.9 ? pal(float(ramp * 5) + min(t + 1.0, 4.0)) : pal(25.0 + t * 0.6);
    if (star_ > b * 0.9) glCol += col * (0.55 * beat_ + 1.1 * fl);
    else col *= 0.55;
  } else {
    t += floor(2.2 * fresh + 1.1 * w + 0.7 * down + 0.8 * fl - 0.7 * HUSH + 0.5 * b);
    col = pal(float(ramp * 5) + clamp(t, 0.0, 4.0));
    if (kind == 6) {
      float heat = T > 12.7 ? 0.85 * smoothstep(12.8, 13.25, T) : T < 2.0 ? 0.85 * (1.0 - smoothstep(0.2, 1.4, T)) : 0.0;
      if (heat > b * 0.8 + 0.1) { col = hx(heat > 0.7 ? 0xFFE98A : 0xFF9A2C); glCol += col * 0.6 * heat; }
    }
  }
  return true;
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 p = vec2(c) + 0.5;
  float b = bayer(c), fl = strike();
  int bx = min(c.x, GW_U - 1 - c.x);
  int ox = CX_U - 135;
  float near_ = 1.0;
  vec3 col = vec3(0.0), k3;
  float side = c.x < CX_U ? LEFT : RIGHT;
  vec2 moonPos = vec2(float(CX_U), 322.0);
  if (c.y >= EDGE) {
    col = sky(c, p, b);
    if (c.y > 262) {
      vec3 s = stars(c);
      if (s != vec3(0.0) && fl < 0.3 && length(p - moonPos) > DISC + 9.0) col = s;
      if (moon(c, k3)) col = k3;
    }
    bool built = false;
    if (c.y >= WATER) {
      built = lamp(c, k3) || haus(c, 0, k3) || tower(c, k3) || eiffel(c, k3);
      if (!built) { glCol = vec3(0.0); built = haus(c, 1, k3) || sacre(c, k3) || haus(c, 2, k3); }
      if (built) col = k3;
    } else {
      float row = float(WATER - 1 - c.y), go = round(2.4 * sin(row * 2.1 + LP * 5.0));
      float n = h2(vec2(floor((p.x + go) / 3.0), 3.0)), cut = h2(vec2(floor((p.x + go) / 4.0), row));
      col = hx(row < 1.0 ? 0x5A3A5C : fl > 0.3 ? 0x6A4468 : 0x15143A);
      if (n > 0.60 && cut > 0.30 + 0.05 * row) { col = hx(n > 0.86 ? 0xFFC24A : 0xA85A34); glCol += col * 0.08; }
      else if (cut > 0.86) col = hx(0x2C2860);
      float cl = abs(p.x - float(CX_U - 91) + go * 0.5);
      if (cl < 6.0 - row * 0.2 && cut > 0.30) { col = hx(cut > 0.6 ? 0xFFDC90 : 0xC88848); glCol += col * 0.08; }
    }
    float mist = fog(p);
    if (mist > b * 0.95 + 0.04) col = mix(col, hx(length(p - moonPos) < DISC ? 0xB49CB4 : p.y > 300.0 ? 0x352C68 : 0x5A4886), length(p - moonPos) < DISC ? 0.55 : built ? 0.38 : 0.50);
    int f = snow(c);
    if (f > 0) col = hx(f == 1 ? 0x5A5E9C : f == 2 ? 0x9AA2DC : 0xE4EAFF);
    int ledge = 198 + int(2.0 * vn(vec2(p.x * 0.05, 2.0))) + (bx < 26 ? (26 - bx) / 7 : 0);
    if (c.y <= ledge) col = hx(c.y == ledge ? (fl > 0.3 ? 0xFFE8D0 : 0xD4DAFF) : c.y > ledge - 2 ? 0x8890CC : 0x565A9A);
    if (bx < 11 || c.y < 196) {
      glCol = vec3(0.0);
      near_ = 0.0;
      bool sill = c.y < 196;
      float grain = h2(sill ? vec2(floor(p.x / 14.0 + h2(vec2(float(c.y), 1.0)) * 9.0), p.y) : vec2(p.x, floor(p.y / 17.0 + h2(vec2(float(c.x), 1.0)) * 9.0)));
      int d = sill ? (c.y == 195 ? 3 : c.y == 191 ? 0 : 1) : bx < 5 ? 1 : bx == 5 ? 0 : bx < 9 ? 2 : bx == 9 ? 1 : 3;
      float t = float(d) + (grain > 0.80 ? -1.0 : 0.0) + 1.2 * fl - 1.0 * HUSH;
      col = five(floor(clamp(t, 0.0, 4.0) + 0.5), 0x120818, 0x261226, 0x3E1E32, 0x603042, 0x98525A);
      float hgt = exp(-pow((p.y - 322.0) / 105.0, 2.0)), near = bx == 10 ? 1.0 : bx == 9 ? 0.55 : bx > 5 ? 0.30 : 0.0;
      if (sill) { hgt = exp(-pow((p.x - float(CX_U)) / 70.0, 2.0)); near = c.y == 195 ? 1.0 : 0.3; side = p.x < float(CX_U + 10) ? LEFT : RIGHT; }
      float l = side * hgt * near * 4.6;
      if (l > b * 0.9 + 0.35) {
        int i = int(min(l + b, 4.0));
        col = hx(i < 2 ? 0x5A2E40 : i < 3 ? 0x9A5C50 : i < 4 ? 0xE0A070 : 0xFFE0B0);
        glCol += col * 0.18 * near;
      }
    }
  } else {
    float dy = float(EDGE - c.y), seam = c.y == 172 || c.y == 147 || c.y == 112 || c.y == 66 ? 1.0 : 0.0;
    float plank = float(c.y > 172) + 2.0 * float(c.y > 147) + 3.0 * float(c.y > 112);
    float t = 3.25 * exp(-dy / 50.0) + 0.35 * (h2(vec2(plank, 8.0)) - 0.5) + 1.4 * fl * exp(-dy / 70.0) - 1.0 * HUSH * exp(-dy / 70.0);
    float len = 9.0 + 17.0 * h2(vec2(p.y, 4.0)), grain = h2(vec2(floor((p.x + 40.0 * h2(vec2(p.y, 5.0))) / len), p.y));
    if (grain > 0.86) t -= 0.75;
    else if (grain < 0.07) t += 0.45;
    vec2 cq = (p - vec2(float(ox + 236), 184.0)) / vec2(46.0, 13.0);
    t += 1.5 * exp(-dot(cq, cq)) + 0.05 * sin(LP * 9.0) * exp(-dot(cq, cq));
    t -= seam * 0.9;
    col = five(floor(clamp(t + 0.5 + (b - 0.5) * 0.45, 0.0, 4.0)), 0x0B0716, 0x1C0D20, 0x381830, 0x64293A, 0xA85444);
    if (c.y == EDGE - 1) col = hx(fl > 0.3 ? 0xFFC890 : 0xB06050);
    vec2 pq = (p - vec2(float(CX_U), 183.0)) / vec2(66.0, 15.0);
    float side_ = smoothstep(-0.35, 0.45, pq.x + 0.10 * (b - 0.5)), pool = 5.4 * exp(-dot(pq, pq) * 1.1) * mix(LEFT, RIGHT, side_) - (grain > 0.86 ? 0.6 : 0.0);
    int warm = int(floor(pool + (b - 0.5) * 0.5));
    if (warm > 0) col = hx(warm < 2 ? 0x5A2C34 : warm < 3 ? 0x96543C : 0xE09A58);
    for (int i = 0; i < THINGS; i++) {
      vec2 atPos = i == 0 ? vec2(float(ox + 88), 191.0) : i == 1 ? vec2(float(ox + 51), 185.0) : i == 2 ? vec2(float(ox + 203), 186.0) : i == 3 ? vec2(float(ox + 187), 184.0) : i == 4 ? vec2(float(ox + 175), 181.0) : vec2(float(ox + 236), 185.0);
      vec2 e = (p - atPos) / (i < 2 ? vec2(20.0, 4.0) : i == 4 ? vec2(6.0, 1.5) : vec2(10.0, 2.6));
      if (dot(e, e) < 1.0) col = hx(0x14081C);
    }
    vec2 e1 = (p - vec2(float(ox + 114), 182.0)) / vec2(13.0, 2.6), e2 = (p - vec2(float(ox) + 158.5, 181.0)) / vec2(14.0, 2.8), e3 = (p - vec2(float(ox + 136), 186.0)) / vec2(19.0, 3.0);
    if (min(dot(e1, e1), min(dot(e2, e2), dot(e3, e3))) < 1.0) col = hx(0x14081C);
    vec3 keep = glCol;
    for (int i = 0; i < THINGS; i++) {
      int m = 2 * foot(i) - 1 - c.y;
      if (c.y < foot(i) && foot(i) - c.y < (i == 5 ? 30 : 17) && (c.y & 1) == 0 && thing(i, ivec2(c.x + int(round(sin(p.y * 1.7 + LP * 2.0) * 0.7)), m), k3))
        col = max(col, k3 * 0.20 * (1.0 - float(foot(i) - c.y) / (i == 5 ? 34.0 : 19.0)));
    }
    glCol = keep;
  }
  vec3 q;
  for (int i = 0; i < THINGS; i++) {
    vec3 keep = glCol;
    glCol = vec3(0.0);
    if (thing(i, c, q)) col = q;
    else glCol = keep;
  }
  vec3 keep2 = glCol;
  glCol = vec3(0.0);
  if (fir(c, q)) { col = q; near_ = 1.0; }
  else glCol = keep2;
  float s1 = steam((p - vec2(float(ox + 54), 207.0)) / vec2(26.0, 36.0), 1.0);
  float s2 = steam((p - vec2(float(ox + 91), 210.0)) / vec2(23.0, 31.0), 4.0);
  float st = max(s1, s2);
  if (st > 0.30 + 0.30 * (b - 0.5)) col = mix(col, hx(0xCFC2E8), st > 0.62 ? 0.42 : 0.22);
  o = vec4(col, near_);
  glow = vec4(glCol, 1.0);
}`;

    const VIEW_INC = `
uniform vec3 EYE, CW, CU, CV;
uniform float T, ASP, TF, SHY;
uniform sampler2D TREE;
void put(vec3 P, float size, out float z) {
  vec3 d = P - EYE;
  z = dot(d, CW);
  gl_Position = z < 0.3 ? vec4(9.0) : vec4(dot(d, CU) / z / (ASP * TF), dot(d, CV) / z / TF + SHY, z / 20.0 - 1.0, 1.0);
  gl_PointSize = size;
}
float open() {
  return texture(TREE, clamp(gl_Position.xy * 0.5 + 0.5, 0.0, 1.0)).x < 0.5 ? 1.0 : 0.0;
}`;

    const GRAIN_FS = `#version 300 es
precision highp float;
in vec3 col;
out vec4 o;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 5.0;
  o = vec4(col * exp(-dot(p, p) / 1.1) * 0.04, 0.0);
}`;

    const WILLOW_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec2 c;
out vec3 col;
uniform float DROP, FLARE;
uniform vec3 AT;
${VIEW_INC}
void main() {
  float s = a.w, age = T - DROP, z;
  float life = min(age, 5.2 * (0.50 + 0.50 * c.x)), t1 = life * s, e = (1.0 - exp(-6.0 * t1)) / 6.0;
  vec3 v = vec3(-sin(a.x) * sin(a.y), cos(a.y), -cos(a.x) * sin(a.y));
  v.y *= mix(1.05, v.y > 0.0 ? 0.40 : 0.72, 1.0 - exp(-3.6 * t1));
  vec3 P = AT + v * a.z * 6.0 * e - vec3(0.0, 1.0, 0.0) * 0.71 * (t1 - e);
  float since = age - t1, reach = 1.0 - exp(-6.0 * age), head = exp(-(1.0 - s) * life / 0.07);
  P += (b.xyz - 0.5) * (0.006 + 0.016 * since * b.w);
  vec3 L = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.64, 0.22), b.x) * (0.38 + 0.70 * exp(-since / 2.2) * (0.35 + 0.9 * b.y) + 1.6 * pow(b.z, 30.0));
  L = mix(L, vec3(1.0, 0.47, 0.10) * (0.35 + 0.9 * b.y * b.y), 0.85 * exp(-age / 0.30)) + vec3(1.0, 0.80, 0.48) * head * 1.5;
  L *= smoothstep(-0.012, 0.04, age) * mix(0.010, 1.0, pow(reach, 2.6)) * (1.0 + 1.6 * exp(-pow(age / 0.75, 2.0)));
  L *= mix(1.0, 0.22 + 0.78 * smoothstep(0.0, 0.45, s), smoothstep(0.0, 0.5, reach)) * (1.0 - 0.30 * smoothstep(3.6, 6.0, age));
  L *= (1.0 - smoothstep(2.5, 4.5, age)) * mix(1.0, 0.42, smoothstep(1.1, 2.8, age));
  put(P, 2.5, z);
  if (P.y < 0.0) gl_Position = vec4(9.0);
  col = L * c.y * open() * (1.0 + FLARE) * 80.0 / (z * z);
}`;

    const FAR_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
uniform vec4 F0[9], F1[9];
uniform vec2 LW_RES;
out vec3 col;
${VIEW_INC}
void main() {
  int i = int(a.x);
  float age = T - F0[i].w, R = F1[i].w * (0.84 + 0.22 * b.y);
  gl_Position = vec4(9.0);
  gl_PointSize = 0.0;
  col = vec3(0.0);
  float life = 1.7 + 0.7 * b.z;
  if (age < 0.0 || age > life + 0.7) return;
  float t1 = min(age, life) * mix(1.0 - 0.50 * smoothstep(0.0, 0.8, age), 1.0, a.y), since = age - t1;
  float e = log(1.0 + 8.0 * min(t1 / 2.0, 1.0)) / log(9.0);
  vec3 v = vec3(sin(a.z) * cos(a.w), cos(a.z), sin(a.z) * sin(a.w));
  vec3 P = F0[i].xyz + v * R * e - vec3(0.0, 1.0, 0.0) * (0.20 * t1 * t1 + 0.16 * since) + (vec3(b.x, b.w, fract(b.x * 7.0)) - 0.5) * (0.006 + 0.045 * since);
  float turn = -0.90 * atan(-CW.x, -CW.z);
  P.xz = EYE.xz + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (P.xz - EYE.xz);
  float hot = exp(-since / 0.05), white = exp(-age / 0.07);
  vec3 c = mix(F1[i].rgb, vec3(1.0, 0.55, 0.20), 0.55 * smoothstep(0.3 * life, life, t1));
  vec3 L = mix(c, vec3(1.0, 0.88, 0.70), white) * (0.30 * exp(-since / 0.45) * (0.4 + b.x) + 3.2 * hot) * (1.0 + 5.0 * white);
  L *= mix(0.015, 1.0, pow(smoothstep(0.0, 0.95, e), 2.2));
  L *= 1.0 - smoothstep(life - 0.7, life + 0.5, age);
  float z;
  put(P, 2.75, z);
  vec2 px = (gl_Position.xy * 0.5 + 0.5) * LW_RES;
  float in_ = smoothstep(23.0, 29.0, px.x) * smoothstep(LW_RES.x - 23.0, LW_RES.x - 29.0, px.x);
  col = L * in_ * 1.15 * open();
}`;

    const LED_FS = `#version 300 es
precision highp float;
uniform sampler2D S;
out vec4 o;
void main() {
  o = vec4(texelFetch(S, ivec2(gl_FragCoord.xy) / 2, 0).r * vec3(1.0, 0.72, 0.34), 0.0);
}`;

    const CELLS_FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D LIGHT, BACK, SHINE, TREE;
uniform vec3 STAR[2];
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
${PAINT}
vec3 ramp(int i, int hue) {
  if (hue == 0) return hx(i <= 1 ? 0x4A1640 : i == 2 ? 0x96342A : i == 3 ? 0xE2701C : i == 4 ? 0xFFB22C : i == 5 ? 0xFFE676 : 0xFFFBE4);
  if (hue == 1) return hx(i <= 1 ? 0x3A0B4A : i == 2 ? 0x86104E : i == 3 ? 0xD81E4A : i == 4 ? 0xFF5260 : i == 5 ? 0xFFA89A : 0xFFF4EC);
  if (hue == 2) return hx(i <= 1 ? 0x24104E : i == 2 ? 0x4E1C90 : i == 3 ? 0x8A36DC : i == 4 ? 0xC46CFF : i == 5 ? 0xE8B8FF : 0xFFF6FF);
  return hx(i <= 1 ? 0x101A50 : i == 2 ? 0x1E3C98 : i == 3 ? 0x3A78E0 : i == 4 ? 0x6EB4FF : i == 5 ? 0xB8E4FF : 0xF8FFFF);
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 back = texelFetch(BACK, c, 0);
  vec3 k = back.rgb, glCol = texelFetch(SHINE, c, 0).rgb, p = vec3(0.0);
  for (int i = 0; i < 4; i++) p += texelFetch(LIGHT, c * 2 + ivec2(i & 1, i >> 1), 0).rgb * 0.25;
  if (back.a < 0.5) p = vec3(0.0);
  float e = max(p.r, max(p.g, p.b)), l = e > 0.055 * 0.35 ? floor(1.05 * log2(e / 0.055) + 1.0 + 0.95 * bayer(c)) : 0.0;
  int hue = 0;
  vec3 u = p / max(e, 1e-5);
  if (u.b > 0.98 && u.r < 0.62 && u.g > 0.42 * u.b + 0.06) hue = 3;
  else if (u.b > 0.70 && u.g < 0.80) hue = 2;
  else if (u.r > 0.9 && u.g < 0.60 && u.b > u.g * 0.62) hue = 1;
  for (int i = 0; i < 2; i++) {
    if (STAR[i].z < 0.5) continue;
    ivec2 d = abs(c - ivec2(STAR[i].xy));
    int L = int(STAR[i].z), mn = min(d.x, d.y), mx = max(d.x, d.y);
    float s = mx <= 1 ? 6.0 : mn == 0 && mx <= L ? (mx <= L / 2 ? 6.0 : mx < L ? 5.0 : 4.0) : mn == 1 && mx <= L / 4 + 1 ? 5.0 : d.x == d.y && mx <= L / 3 ? 4.0 : 0.0;
    if (s > l) { l = s; hue = 0; }
  }
  l = clamp(l, 0.0, 6.0);
  if (l >= 1.0) {
    vec3 f = ramp(int(l), hue);
    k = l >= 3.0 ? f : max(k, f);
    glCol = max(glCol, f * (l >= 5.0 ? 0.50 : l >= 4.0 ? 0.30 : l >= 3.0 ? 0.12 : 0.02));
  }
  o = vec4(k, l >= 3.0 || texelFetch(TREE, c, 0).x > 0.5 ? 1.0 : 0.0);
  glow = vec4(glCol, 1.0);
}`;

    const MIRROR_FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D S, SHINE;
uniform float LP;
uniform int GW_U;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  const int foot = 186;
  o = texelFetch(S, c, 0);
  glow = texelFetch(SHINE, c, 0);
  if (c.y >= foot) return;
  int dy = foot - 1 - c.y, sh = int(round(1.6 * sin(float(c.y) * 1.9 + LP * 3.0) * smoothstep(4.0, 60.0, float(dy))));
  vec4 r = texelFetch(S, ivec2(clamp(c.x + sh, 0, GW_U - 1), min(foot + dy, 479)), 0);
  float a = max(0.27 - 0.0010 * float(dy), 0.0) * (((c.y / 2) & 1) == 0 ? 1.0 : 0.55);
  if (r.a > 0.5) o.rgb = max(o.rgb, r.rgb * a);
}`;

    const FINAL_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
uniform sampler2D S, B, uNameTex;
uniform ivec2 SHAKE, GRID_RES;
uniform float BLOOM, uHueShift;
out vec4 o;
vec3 hueShift(vec3 col, float h) {
  const vec3 k = vec3(0.57735);
  float c = cos(h);
  return col * c + cross(k, col) * sin(h) + k * dot(k, col) * (1.0 - c);
}
void main() {
  ivec2 c = clamp(ivec2(floor(uv * vec2(GRID_RES))) + SHAKE, ivec2(0), GRID_RES - 1);
  vec3 k = texelFetch(S, c, 0).rgb + texture(B, uv).rgb * BLOOM;
  vec2 nmUv = vec2((uv.x - 0.5) / 0.55 + 0.5, (uv.y - 0.90) / 0.12 + 0.5);
  if (nmUv.x > 0.0 && nmUv.x < 1.0 && nmUv.y > 0.0 && nmUv.y < 1.0) {
    vec3 nc = texture(uNameTex, nmUv).rgb;
    float nVal = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
    k += vec3(1.0, 0.86, 0.52) * nVal * 0.65;
  }
  vec2 v = uv - 0.5;
  k *= 1.0 - 0.45 * dot(v, v);
  if (abs(uHueShift) > 0.01) k = max(hueShift(k, uHueShift), 0.0);
  o = vec4(pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) + "\n" + src.slice(0, 400));
      return sh;
    }
    function link(vsSrc, fsSrc) {
      const p = gl.createProgram();
      const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(p, vs); gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.deleteShader(vs); gl.deleteShader(fs);
      return p;
    }

    const pRoom = link(QUAD_VS, ROOM_FS);
    const pLed = link(QUAD_VS, LED_FS);
    const pCells = link(QUAD_VS, CELLS_FS);
    const pMirror = link(QUAD_VS, MIRROR_FS);
    const pDown = link(QUAD_VS, DOWN_FS);
    const pUp = link(QUAD_VS, UP_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);
    const pWillow = link(WILLOW_VS, GRAIN_FS);
    const pFar = link(FAR_VS, GRAIN_FS);

    const tree = paintTree(GW, CX);
    const willow = makeWillow();
    const far = makeFar();

    const farF0 = new Float32Array(9 * 4), farF1 = new Float32Array(9 * 4);
    for (let i = 0; i < 9; i++) {
      const [tb, p, r, col] = FAR_SHELLS[i];
      farF0.set([p[0], p[1], p[2], tb], i * 4);
      farF1.set([col[0], col[1], col[2], r], i * 4);
    }
    gl.useProgram(pFar);
    gl.uniform4fv(gl.getUniformLocation(pFar, "F0"), farF0);
    gl.uniform4fv(gl.getUniformLocation(pFar, "F1"), farF1);

    const quadVAO = gl.createVertexArray();
    const makeGrainVAO = (bufs) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      bufs.forEach(([arr, size], loc) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      });
      return vao;
    };
    const willowVAO = makeGrainVAO([[willow.aArr, 4], [willow.bArr, 4], [willow.cArr, 2]]);
    const farVAO = makeGrainVAO([[far.aArr, 4], [far.bArr, 4]]);

    const makeTex = (w, h, internalFmt, fmt, type, smooth = false) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const fFmt = extFloat ? gl.RGBA16F : gl.RGBA8;
    const fType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const makeFbo = (texs) => {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const bufs = [];
      texs.forEach((t, i) => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
        bufs.push(gl.COLOR_ATTACHMENT0 + i);
      });
      if (bufs.length > 1) gl.drawBuffers(bufs);
      return fbo;
    };

    const tTree = makeTex(GW, GH, gl.RGBA32F, gl.RGBA, gl.FLOAT, false);
    const tRun = makeTex(GW, GH, gl.RGBA32F, gl.RGBA, gl.FLOAT, false);
    const tLight = makeTex(LW, LH, fFmt, gl.RGBA, fType, false);
    const fLight = makeFbo([tLight]);

    const pair = [0, 1, 2].map(() => {
      const cTex = makeTex(GW, GH, fFmt, gl.RGBA, fType, false);
      const gTex = makeTex(GW, GH, fFmt, gl.RGBA, fType, true);
      return { cTex, gTex, fbo: makeFbo([cTex, gTex]) };
    });
    const mip = [1, 2, 3, 4, 5].map((i) => {
      const w = Math.max(1, GW >> i), h = Math.max(1, GH >> i);
      const tex = makeTex(w, h, fFmt, gl.RGBA, fType, true);
      return { w, h, tex, fbo: makeFbo([tex]) };
    });
    const blur = [0, 1, 2, 3, 4].map((i) => {
      const w = Math.max(1, GW >> i), h = Math.max(1, GH >> i);
      const tex = makeTex(w, h, fFmt, gl.RGBA, fType, true);
      return { w, h, tex, fbo: makeFbo([tex]) };
    });

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const bindTex = (prog, name, unitIdx, tex) => {
      const loc = gl.getUniformLocation(prog, name);
      if (loc === null) return;
      gl.activeTexture(gl.TEXTURE0 + unitIdx);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, unitIdx);
    };

    const starBuf = new Float32Array(6);

    function stepFrame(elapsedSec) {
      const frame = (Math.floor(elapsedSec * FPS) + START) % FRAMES;
      const t = (frame / FPS) * PACE;
      const step = (Math.floor(frame / POSE) * POSE / FPS) * PACE;
      const tn = t < T_END - SEAM ? t : t - T_END;
      const a = tn - DROP;
      const flare = a > 0 ? 1.1 * Math.exp(-a / 0.5) : -0.55 * ease(-1.0, -0.12, a);
      const hush = Math.max(-flare, 0) / 0.55;

      const { outArr, runArr, litFrac, lit, head } = tree.at(tn);
      gl.bindTexture(gl.TEXTURE_2D, tTree);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.FLOAT, outArr);
      gl.bindTexture(gl.TEXTURE_2D, tRun);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.FLOAT, runArr);

      const yaw = -0.04 + 0.20 * Math.sin(2 * Math.PI * (step / T_END - 0.16));
      const at = [0, 0.62, 0];
      const eye = [at[0] + DIST * Math.sin(yaw), at[1], at[2] + DIST * Math.cos(yaw)];
      const cw = unit([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]);
      const cu = unit(cross(cw, [0, 1, 0]));
      const cv = cross(cu, cw);
      const asp = W / H;

      // 1. Fireworks + running light into LIGHT buffer
      gl.bindFramebuffer(gl.FRAMEBUFFER, fLight);
      gl.viewport(0, 0, LW, LH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (tn > DROP && tn < DROP + 4.5) {
        gl.useProgram(pWillow);
        gl.uniform1f(gl.getUniformLocation(pWillow, "T"), tn);
        gl.uniform1f(gl.getUniformLocation(pWillow, "DROP"), DROP);
        gl.uniform1f(gl.getUniformLocation(pWillow, "FLARE"), flare);
        gl.uniform3fv(gl.getUniformLocation(pWillow, "AT"), BLOOM_AT);
        gl.uniform3fv(gl.getUniformLocation(pWillow, "EYE"), eye);
        gl.uniform3fv(gl.getUniformLocation(pWillow, "CW"), cw);
        gl.uniform3fv(gl.getUniformLocation(pWillow, "CU"), cu);
        gl.uniform3fv(gl.getUniformLocation(pWillow, "CV"), cv);
        gl.uniform1f(gl.getUniformLocation(pWillow, "ASP"), asp);
        gl.uniform1f(gl.getUniformLocation(pWillow, "TF"), TAN);
        gl.uniform1f(gl.getUniformLocation(pWillow, "SHY"), SHIFT);
        bindTex(pWillow, "TREE", 0, tTree);
        gl.bindVertexArray(willowVAO);
        gl.drawArrays(gl.POINTS, 0, willow.count);
      }
      if (tn > DROP && tn < DARK) {
        gl.useProgram(pFar);
        gl.uniform1f(gl.getUniformLocation(pFar, "T"), tn);
        gl.uniform3fv(gl.getUniformLocation(pFar, "EYE"), eye);
        gl.uniform3fv(gl.getUniformLocation(pFar, "CW"), cw);
        gl.uniform3fv(gl.getUniformLocation(pFar, "CU"), cu);
        gl.uniform3fv(gl.getUniformLocation(pFar, "CV"), cv);
        gl.uniform1f(gl.getUniformLocation(pFar, "ASP"), asp);
        gl.uniform1f(gl.getUniformLocation(pFar, "TF"), TAN);
        gl.uniform1f(gl.getUniformLocation(pFar, "SHY"), SHIFT);
        gl.uniform2f(gl.getUniformLocation(pFar, "LW_RES"), LW, LH);
        bindTex(pFar, "TREE", 0, tTree);
        gl.bindVertexArray(farVAO);
        gl.drawArrays(gl.POINTS, 0, far.count);
      }
      gl.useProgram(pLed);
      bindTex(pLed, "S", 0, tRun);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);

      // 2. Room
      const turn = (2 * Math.PI * step) / T_END;
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair[0].fbo);
      gl.viewport(0, 0, GW, GH);
      gl.useProgram(pRoom);
      gl.uniform1f(gl.getUniformLocation(pRoom, "T"), t);
      gl.uniform1f(gl.getUniformLocation(pRoom, "LP"), turn);
      gl.uniform1f(gl.getUniformLocation(pRoom, "LOOP"), T_END);
      gl.uniform1f(gl.getUniformLocation(pRoom, "HIT"), DROP);
      gl.uniform1f(gl.getUniformLocation(pRoom, "HUSH"), hush);
      gl.uniform1f(gl.getUniformLocation(pRoom, "LEFT"), 0.62 * litFrac);
      gl.uniform1f(gl.getUniformLocation(pRoom, "RIGHT"), 0.45 * litFrac);
      gl.uniform1i(gl.getUniformLocation(pRoom, "GW_U"), GW);
      gl.uniform1i(gl.getUniformLocation(pRoom, "CX_U"), CX);
      bindTex(pRoom, "TREE", 0, tTree);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 3. Cells
      starBuf.fill(0);
      if (a >= 0 && a < 0.26) {
        const d = [BLOOM_AT[0] - eye[0], BLOOM_AT[1] - eye[1], BLOOM_AT[2] - eye[2]];
        const z = dot(d, cw);
        const x = dot(d, cu) / z / TAN / asp;
        const y = dot(d, cv) / z / TAN + SHIFT;
        starBuf[0] = (x + 1) * GW * 0.5;
        starBuf[1] = (y + 1) * GH * 0.5;
        starBuf[2] = 18 * (1 - a / 0.26) * (Math.floor(a * 30) % 2 === 0 ? 1 : 0.7);
      }
      if (head) {
        starBuf[3] = head[0];
        starBuf[4] = head[1];
        starBuf[5] = (frame % 6) < 3 ? 6 : 4;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair[1].fbo);
      gl.viewport(0, 0, GW, GH);
      gl.useProgram(pCells);
      gl.uniform3fv(gl.getUniformLocation(pCells, "STAR"), starBuf);
      bindTex(pCells, "LIGHT", 0, tLight);
      bindTex(pCells, "BACK", 1, pair[0].cTex);
      bindTex(pCells, "SHINE", 2, pair[0].gTex);
      bindTex(pCells, "TREE", 3, tTree);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 4. Mirror
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair[2].fbo);
      gl.viewport(0, 0, GW, GH);
      gl.useProgram(pMirror);
      gl.uniform1f(gl.getUniformLocation(pMirror, "LP"), turn);
      gl.uniform1i(gl.getUniformLocation(pMirror, "GW_U"), GW);
      bindTex(pMirror, "S", 0, pair[1].cTex);
      bindTex(pMirror, "SHINE", 1, pair[1].gTex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 5. Bloom Down + Up
      let srcTex = pair[2].gTex;
      gl.useProgram(pDown);
      for (const m of mip) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.viewport(0, 0, m.w, m.h);
        bindTex(pDown, "S", 0, srcTex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = m.tex;
      }
      gl.useProgram(pUp);
      gl.uniform1f(gl.getUniformLocation(pUp, "K"), 0.62);
      for (let i = 4; i >= 0; i--) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, blur[i].fbo);
        gl.viewport(0, 0, blur[i].w, blur[i].h);
        bindTex(pUp, "S", 0, srcTex);
        bindTex(pUp, "B", 1, i > 0 ? mip[i - 1].tex : pair[2].gTex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = blur[i].tex;
      }

      // 6. Final composite
      const kShake = a > 0 ? Math.floor(a * 24) : 99;
      const SHAKES = [[0, -2], [2, 1], [-2, 1], [1, -1], [-1, 0], [0, 1], [1, 0]];
      const shake = kShake < 7 ? SHAKES[kShake] : [0, 0];
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.uniform2i(gl.getUniformLocation(pFinal, "SHAKE"), shake[0], shake[1]);
      gl.uniform2i(gl.getUniformLocation(pFinal, "GRID_RES"), GW, GH);
      gl.uniform1f(gl.getUniformLocation(pFinal, "BLOOM"), 0.30);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift || 0);
      bindTex(pFinal, "S", 0, pair[2].cTex);
      bindTex(pFinal, "B", 1, srcTex);
      bindTex(pFinal, "uNameTex", 2, nameTex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(clip((t / DROP) * 100, 0, 100)),
        lettersCount: lit + tree.cellCount,
        hudSecondLabel: "lights",
      };
    }

    function destroy() {
      const lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    }

    return { mode: "webgl2-koinox", width: W, height: H, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
