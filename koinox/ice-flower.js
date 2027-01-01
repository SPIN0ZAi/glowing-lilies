/*
 * Ice Flower — Faithful WebGL2 Port of koinoxlovesentropy/ice-flower
 * Original work: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy/ice-flower)
 * License: MIT
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-ice-flower",
    name: "Crystalline Ice Flower",
    subtitle: "Aurora lake, frozen crystal lotus, frost cracks, & cabin light",
    icon: "lotus",
    uiPalette: "ice",
    eyebrow: "frozen in aurora light",
    defaultQuestion: "Will you watch the ice crystal bloom on the frozen lake?",
    okayLabel: "Awaken the crystal",
    noLines: [
      "The northern lights are waiting over the lake...",
      "The ice crystal hasn't touched the surface yet.",
      "Click to watch the frozen lotus bloom!",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // Exact constants from ice_flower.py
  const TAU = 2 * Math.PI;
  const FPS = 60;
  const FRAMES = 982;
  const T_END = FRAMES / FPS;
  const BEAT = T_END / 18;
  const T_HIT = 0.36;
  const OPEN0 = 0.60, OPEN1 = 1.55;
  const BEATS = [T_HIT + 4 * BEAT, T_HIT + 6 * BEAT, T_HIT + 8 * BEAT];
  const T_LIGHT = BEATS[2] + 0.92;
  const T_FREE = 9.85;
  const T_GATHER = 12.0;
  const SOLID0 = 14.15, SOLID1 = 15.2;
  const T_WHOLE = 15.1;
  const T_DROP = T_END - 0.45;
  const FIELD_END = 16.0;
  const TAN = 0.485, SHIFT = 0.100;
  const HEART = [0, 0.24, 0];
  const LENGTH = 1.22;
  const AXIS = (() => {
    const l = Math.hypot(0.38, 0.92, 0.05);
    return [0.38 / l, 0.92 / l, 0.05 / l];
  })();
  const TIP = [0, -0.02, 0];
  const DROP_HEIGHT = 0.85;
  const SHARDS = [
    [0.55, -0.22, 25, 0.74, 0.078], [1.75, -0.12, 17, 0.62, 0.062], [2.75, -0.26, 34, 0.48, 0.064],
    [3.85, -0.18, 21, 0.68, 0.072], [4.75, -0.28, 40, 0.36, 0.052], [5.55, -0.10, 15, 0.52, 0.054],
    [0.05, -0.30, 46, 0.30, 0.044],
  ];
  const PETAL_GRAINS = 14000, HEART_GRAINS = 2200, FROST_GRAINS = 180;
  const FIELD = [[14, 18000], [45, 7000], [160, 2200]];
  const SNOW = 2200, SNOW_TOP = 8.0, MAX_SPRITES = 3600;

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
        return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
      },
      choice: (arr) => arr[Math.floor(rand() * arr.length)],
      gamma: (alpha) => {
        if (alpha === 1) return -Math.log(Math.max(1e-7, rand()));
        let sum = 0;
        for (let i = 0; i < alpha; i++) sum -= Math.log(Math.max(1e-7, rand()));
        return sum;
      },
      dirichlet3: () => {
        const a = -Math.log(Math.max(1e-7, rand()));
        const b = -Math.log(Math.max(1e-7, rand()));
        const c = -Math.log(Math.max(1e-7, rand()));
        const s = a + b + c || 1;
        return [a / s, b / s, c / s];
      },
      clone: () => createRng(s),
    };
  }

  const clip = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ease = (a, b, x) => { const k = clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
  const unit = (v) => { const l = norm3(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const deg = (d) => (d * Math.PI) / 180;
  const remainder = (x, y) => x - Math.round(x / y) * y;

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

  function curve(t, kv) {
    const n = kv.length;
    if (t <= kv[0][0]) return kv[0][1];
    if (t >= kv[n - 1][0]) return kv[n - 1][1];
    const h = [], d = [], m = new Float64Array(n);
    for (let i = 0; i < n - 1; i++) {
      h.push(kv[i + 1][0] - kv[i][0]);
      d.push((kv[i + 1][1] - kv[i][1]) / h[i]);
    }
    for (let i = 1; i < n - 1; i++) {
      const p = Math.max(d[i - 1] * d[i], 0);
      const q = d[i - 1] + d[i] + (p === 0 ? 1 : 0);
      m[i] = (2 * p) / q;
    }
    let idx = 0;
    for (let i = 0; i < n - 1; i++) if (t >= kv[i][0]) idx = i;
    const s = (t - kv[idx][0]) / h[idx];
    const u = m[idx] * h[idx], v = m[idx + 1] * h[idx];
    const e = kv[idx + 1][1] - kv[idx][1];
    const r = u + v - 2 * e;
    return kv[idx][1] + s * (u + s * (e - u - r + s * r));
  }

  function grown(t) {
    return interp1D(t, [0.72, 1.15, 1.75, 2.35, 3.70], [0, 0.36, 0.68, 1.15, 2.2]);
  }
  function frostReach(t, hit, speed = 3.5, lag = 0.55) {
    if (t < hit) return 0;
    return speed * (1 - Math.exp(-(t - hit) / lag)) * (1 - ease(10.3, 11.9, t));
  }
  function wave(r, start) {
    const a = 3.3, b = 1.1;
    const root = Math.sqrt(Math.max(0, b * b + 4 * a * (r - 0.3)));
    return start + (root - b) / (2 * a);
  }

  // ---- Geometry: Flower, Petals, Heart, Crystal
  function buildFlower(seed = 21) {
    const rng = createRng(seed);
    const tris = [], parts = [], frostSegs = [];

    function branch(q, a, length, level, t0) {
      const n = level === 0 ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const a2 = a + rng.uniform(-0.13, 0.13);
        const e = [q[0] + (Math.cos(a2) * length) / n, q[1] + (Math.sin(a2) * length) / n];
        frostSegs.push([q[0], q[1], e[0], e[1], t0 + (i / n) * length, level]);
        if (level < 2 && i > 0) {
          for (const side of [-1, 1]) {
            if (rng.rand() < 0.78) {
              const turn = a2 + side * rng.uniform(0.9, 1.15);
              const size = length * (level === 0 ? 0.36 : 0.42) * (1 - 0.12 * i);
              branch(e, turn, size, level + 1, t0 + ((i + 1) / n) * length);
            }
          }
        }
        q = e;
      }
    }
    const a0 = rng.uniform(0, 1);
    for (let k = 0; k < 7; k++) branch([0, 0], a0 + (k * TAU) / 7 + rng.uniform(-0.2, 0.2), rng.uniform(1.2, 2.3), 0, 0);

    function facets(P, faces, st, hot, front, outward) {
      const smooth = P.map(() => [0, 0, 0]);
      const flat = [];
      for (const q of faces) {
        const p = q.map((i) => P[i]);
        let n = q.length === 4 ? cross3(sub3(p[2], p[0]), sub3(p[3], p[1])) : cross3(sub3(p[1], p[0]), sub3(p[2], p[0]));
        n = unit(n);
        flat.push(n);
        for (const i of q) { smooth[i][0] += n[0]; smooth[i][1] += n[1]; smooth[i][2] += n[2]; }
      }
      const smNorm = smooth.map(unit);
      const out = [];
      for (let fi = 0; fi < faces.length; fi++) {
        const q = faces[fi], n = flat[fi], tone = rng.rand();
        const tList = q.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];
        for (const t of tList) {
          const ia = q[t[0]], ib = q[t[1]], ic = q[t[2]];
          const s = (st[ia][0] + st[ib][0] + st[ic][0]) / 3;
          const mid = mul3(add3(add3(P[ia], P[ib]), P[ic]), 1 / 3);
          const k = dot3(n, outward(mid, s)) < 0 ? -1 : 1;
          const kn = mul3(n, k), ksa = mul3(smNorm[ia], k), ksb = mul3(smNorm[ib], k), ksc = mul3(smNorm[ic], k);
          out.push([
            P[ia][0], P[ia][1], P[ia][2], 0,
            P[ib][0], P[ib][1], P[ib][2], tone,
            P[ic][0], P[ic][1], P[ic][2], hot,
            kn[0], kn[1], kn[2], 0,
            st[ia][0], st[ia][1], st[ib][0], st[ib][1],
            st[ic][0], st[ic][1], front, 0,
            ksa[0], ksa[1], ksa[2], 0,
            ksb[0], ksb[1], ksb[2], 0,
            ksc[0], ksc[1], ksc[2], 0,
          ]);
        }
      }
      return out;
    }

    function addPart(partTris, info) {
      const first = tris.length;
      for (const t of partTris) tris.push(t);
      parts.push({ first, count: partTris.length, ...info });
    }

    function buildPetal(yaw, length, width, tilt, curl, base, thick) {
      const S = [0, 0.16, 0.37, 0.56, 0.73, 0.88, 1.0];
      for (let i = 1; i < 6; i++) S[i] += rng.uniform(-0.025, 0.025);
      const U = [-1, -0.55, rng.uniform(-0.12, 0.12), 0.55, 1.0];
      const rows = S.length;
      const fr = [Math.cos(yaw), 0, Math.sin(yaw)];
      const sd = [-fr[2], 0, fr[0]], up = [0, 1, 0];
      const lean = rng.normal(0, 0.03);
      const wX = [0, 0.16, 0.37, 0.56, 0.73, 0.88, 1], wY = [0.17, 0.36, 0.72, 0.93, 1.0, 0.66, 0.02];
      const aX = [0, 0.34, 0.40, 0.70, 0.76, 1], aY = [0, 0.12, 0.45, 0.55, 0.88, 1];
      const wide = (s) => width * interp1D(s, wX, wY);
      const angle = (s) => tilt + curl * interp1D(s, aX, aY);
      const spine = (s) => {
        let x = 0, y = 0;
        for (let i = 0; i < 30; i++) {
          const a = angle(((i + 0.5) / 30) * s);
          x += (Math.cos(a) * length * s) / 30;
          y += (Math.sin(a) * length * s) / 30;
        }
        const a = angle(s);
        const p = [
          fr[0] * (base + x) + sd[0] * lean * length * s * s,
          y + 0.03,
          fr[2] * (base + x) + sd[2] * lean * length * s * s,
        ];
        const n = [fr[0] * -Math.sin(a), Math.cos(a), fr[2] * -Math.sin(a)];
        return [p, n];
      };
      const twist = rng.uniform(-0.08, 0.08), roll = 0.16;
      const P = [], st = [], skew = rng.choice([-1, 1]);
      for (const front of [1, 0]) {
        for (let i = 0; i < rows; i++) {
          const s = S[i];
          for (let j = 0; j < 5; j++) {
            const u = U[j], inner = i > 0 && i < rows - 1 && j > 0 && j < 4;
            const uu = u + (inner ? rng.uniform(-0.07, 0.07) : 0);
            const [c, n] = spine(s + (inner ? [0, 0.06, -0.05, 0.05, 0][j] * skew : 0));
            const w = wide(s) * (1 + (j === 0 || j === 4 ? (i > 0 && i < rows - 1 ? rng.uniform(-0.05, 0.05) : 0) : 0));
            const z = (front ? thick : -thick * 0.55) * [0, 0.72, 1.0, 0.68, 0][j] * (1 - 0.7 * s) * (i ? 1 : 0.6);
            const cup = 0.26 * w * Math.pow(Math.abs(uu), 1.5);
            const offN = z + cup + (twist * s + roll) * uu * w;
            P.push([c[0] + sd[0] * w * uu + n[0] * offN, c[1] + n[1] * offN, c[2] + sd[2] * w * uu + n[2] * offN]);
            st.push([s, uu]);
          }
        }
      }
      const half = rows * 5, outTris = [];
      const faces = [];
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < 4; j++) faces.push([i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j]);
      for (const [o, side] of [[0, 1], [half, -1]]) {
        outTris.push(...facets(P.slice(o, o + half), faces, st.slice(o, o + half), 0, side > 0 ? 1 : 0, (_c, s) => mul3(spine(s)[1], side)));
      }
      for (const side of [-1, 1]) {
        let y = 0.50 + 0.1 * rng.rand();
        while (y < 0.95) {
          const [c, n] = spine(y);
          const w = wide(y);
          const e = add3(add3(c, mul3(sd, side * w * 0.97)), mul3(n, 0.26 * w + roll * side * w));
          const ax = unit(sub3(spine(Math.min(y + 0.03, 1))[0], c));
          const a = deg(y < 0.75 ? 58 : 36);
          const d = add3(mul3(ax, Math.cos(a)), mul3(sd, side * Math.sin(a)));
          const size = length * (0.035 + 0.085 * Math.pow(rng.rand(), 1.8));
          const b = mul3(ax, size * 0.20);
          const barb = [sub3(sub3(e, b), mul3(d, size * 0.2)), sub3(add3(e, b), mul3(d, size * 0.2)), add3(e, mul3(d, size))];
          const bn = cross3(sub3(barb[1], barb[0]), sub3(barb[2], barb[0]));
          outTris.push(...facets(barb, [[0, 1, 2]], [[y, side], [y, side], [y, side]], 0, 1, () => bn));
          y += rng.uniform(0.06, 0.20);
        }
      }
      return outTris;
    }

    const rings = [
      [6, 1.0, 0.27, 30, 9, 14, 0.0],
      [6, 0.84, 0.27, 52, 33, 44, 0.16],
      [5, 0.56, 0.25, 75, 57, 126, 0.32],
    ];
    for (let ring = 0; ring < 3; ring++) {
      const [n, size, wide, t0, t1, off] = rings[ring];
      for (let k = 0; k < n; k++) {
        let len = size * (1 + 0.055 * rng.normal());
        let a0 = t0 + rng.normal() * 2.5, a1 = t1 + rng.normal() * 4;
        if (ring === 0 && k === 2) len *= 0.88;
        if (ring === 0 && k === 5) a1 -= 8;
        if (ring === 1 && k === 3) { a0 += 4; a1 += 14; }
        const yaw = deg(off + (k * 360) / n + rng.normal() * 2.5);
        const late = 0.05 * rng.rand();
        const pt = buildPetal(yaw, len, len * wide, deg(a0), deg(a1 - a0), [0.07, 0.05, 0.045][ring], [0.045, 0.042, 0.036][ring]);
        addPart(pt, { kind: "petal", yaw, ring, born: [0, 0.594, 1.09][ring] + late, free: [0, 0.28, 0.56][ring] + 2 * late });
      }
    }

    function buildNeedle(o, d, length, radius) {
      d = unit(d);
      const a = unit(cross3(d, [0.3, 0.2, 1.0]));
      const b = cross3(d, a);
      const P = [o], st = [[0, 0]];
      for (const [h, r] of [[0.12, 0.85], [0.66, 1.0]]) {
        for (let k = 0; k < 6; k++) {
          const f = (k * Math.PI) / 3;
          P.push(add3(add3(o, mul3(d, length * h)), mul3(add3(mul3(a, Math.cos(f)), mul3(b, Math.sin(f))), radius * r)));
          st.push([h, k / 6]);
        }
      }
      P.push(add3(add3(o, mul3(d, length)), mul3(a, radius * 0.15)));
      st.push([1, 0]);
      const faces = [];
      for (let k = 0; k < 6; k++) {
        const n = (k + 1) % 6;
        faces.push([0, 1 + k, 1 + n], [1 + k, 1 + n, 7 + n, 7 + k], [7 + k, 7 + n, 13]);
      }
      const mid = add3(o, mul3(d, length * 0.5));
      return facets(P, faces, st, 1, 1, (c) => sub3(c, mid));
    }

    for (let k = 0; k < 11; k++) {
      const f = k * 2.39996 + 0.3, lean = deg(5 + 30 * Math.sqrt(k / 11)), r = 0.028 * Math.sqrt(k);
      const o = [Math.cos(f) * r, 0.05, Math.sin(f) * r];
      const d = [Math.sin(lean) * Math.cos(f), Math.cos(lean), Math.sin(lean) * Math.sin(f)];
      const nt = buildNeedle(o, d, 0.44 - 0.012 * k + 0.05 * rng.rand(), 0.024);
      addPart(nt, { kind: "heart", born: 0.95 + k * 0.03, free: 1.0 });
    }

    const triArr = new Float32Array(tris.length * 36);
    for (let i = 0; i < tris.length; i++) triArr.set(tris[i], i * 36);
    const frostArr = new Float32Array(frostSegs.length * 6);
    for (let i = 0; i < frostSegs.length; i++) frostArr.set(frostSegs[i], i * 6);
    return { tris: triArr, nTris: tris.length, parts, frost: frostArr, nFrost: frostSegs.length };
  }

  // ---- Crystal planes & edges
  function solve3(A, b) {
    const [a00, a01, a02] = A[0], [a10, a11, a12] = A[1], [a20, a21, a22] = A[2];
    const det = a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20) + a02 * (a10 * a21 - a11 * a20);
    if (Math.abs(det) <= 1e-4) return null;
    const x0 = b[0] * (a11 * a22 - a12 * a21) - a01 * (b[1] * a22 - a12 * b[2]) + a02 * (b[1] * a21 - a11 * b[2]);
    const x1 = a00 * (b[1] * a22 - a12 * b[2]) - b[0] * (a10 * a22 - a12 * a20) + a02 * (a10 * b[2] - b[1] * a20);
    const x2 = a00 * (a11 * b[2] - b[1] * a21) - a01 * (a10 * b[2] - b[1] * a20) + b[0] * (a10 * a21 - a11 * a20);
    return [x0 / det, x1 / det, x2 / det];
  }

  function hullEdges(P, use) {
    const X = [];
    for (let i = 0; i < use.length; i++) {
      for (let j = i + 1; j < use.length; j++) {
        for (let k = j + 1; k < use.length; k++) {
          const p0 = P[use[i]], p1 = P[use[j]], p2 = P[use[k]];
          const x = solve3([p0, p1, p2], [p0[3], p1[3], p2[3]]);
          if (x && P.every((pl) => pl[0] * x[0] + pl[1] * x[1] + pl[2] * x[2] <= pl[3] + 1e-6)) {
            const key = x.map((v) => Math.round(v * 1e5)).join(",");
            if (!X.some((q) => q.key === key)) X.push({ x, key });
          }
        }
      }
    }
    const pts = X.map((q) => q.x), E = [];
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const q = pts.filter((x) => Math.abs(P[i][0] * x[0] + P[i][1] * x[1] + P[i][2] * x[2] - P[i][3]) < 1e-3 &&
          Math.abs(P[j][0] * x[0] + P[j][1] * x[1] + P[j][2] * x[2] - P[j][3]) < 1e-3);
        if (q.length >= 2) {
          const dir = cross3(P[i], P[j]);
          q.sort((a, b) => dot3(a, dir) - dot3(b, dir));
          E.push([q[0], q[q.length - 1], unit(add3(P[i], P[j]))]);
        }
      }
    }
    return E;
  }

  function buildBodyPlanes() {
    const g = createRng(5), P = [], turn = 0.35;
    for (const [ny, off, d, jit] of [[0, turn, 0.205, 0.07], [0.46, turn, 0.61 * 0.46, 0.02], [0.24, turn + Math.PI / 6, 0.235, 0.03], [-0.52, turn, 0.61 * 0.52, 0], [-0.30, turn + Math.PI / 6, 0.240, 0.03]]) {
      for (let k = 0; k < 6; k++) {
        const f = (k * Math.PI) / 3 + off + g.normal(0, 0.035), c = Math.sqrt(1 - ny * ny);
        P.push([c * Math.cos(f), ny, c * Math.sin(f), d * (1 + g.uniform(-jit, jit))]);
      }
    }
    return P;
  }

  const BODY = buildBodyPlanes();
  const NP = BODY.length;

  function shardPlanes(g) {
    const P = Array.from({ length: NP }, () => [0, 1, 0, 9]);
    for (let k = 0; k < 6; k++) {
      const f = (k * Math.PI) / 3 + 0.35 + g.normal(0, 0.05);
      for (const [o, ny, d] of [[0, 0.0, 0.205 * g.uniform(0.86, 1.10)], [6, 0.72, 0.61 * 0.72 * g.uniform(0.90, 1.0)], [18, -0.6, 0.61 * 0.6]]) {
        const c = Math.sqrt(1 - ny * ny);
        P[o + k] = [c * Math.cos(f), ny, c * Math.sin(f), d];
      }
    }
    const use = [];
    for (let i = 0; i < 12; i++) use.push(i);
    for (let i = 18; i < 24; i++) use.push(i);
    return [P, hullEdges(P, use)];
  }

  function growShards() {
    const g = createRng(31), planes = [], edges = hullEdges(BODY, Array.from({ length: NP }, (_, i) => i));
    for (const [az, y, tilt, length, r] of SHARDS) {
      const out = [Math.cos(az), 0, Math.sin(az)], up = [0, 1, 0];
      const d = unit(add3(mul3(out, Math.sin(deg(tilt))), mul3(up, Math.cos(deg(tilt)))));
      const x = unit(cross3(d, [0.3, 0.2, 1.0]));
      const z = cross3(x, d);
      const R = [[x[0], d[0], z[0]], [x[1], d[1], z[1]], [x[2], d[2], z[2]]];
      const s = [r / 0.205, length / LENGTH, r / 0.205];
      const [P, E] = shardPlanes(g);
      const c = add3(add3(mul3(out, 0.10), mul3(up, y)), mul3(d, length * 0.36));
      const mulR = (v) => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
      const S = P.map((pl) => {
        const ns = [pl[0] / s[0], pl[1] / s[1], pl[2] / s[2]];
        const k = norm3(ns) || 1;
        const n = mulR([ns[0] / k, ns[1] / k, ns[2] / k]);
        return [n[0], n[1], n[2], pl[3] / k + dot3(n, c)];
      });
      planes.push(S);
      for (const [a, b, m] of E) {
        edges.push([add3(mulR([a[0] * s[0], a[1] * s[1], a[2] * s[2]]), c), add3(mulR([b[0] * s[0], b[1] * s[1], b[2] * s[2]]), c), unit(mulR([m[0] / s[0], m[1] / s[1], m[2] / s[2]]))]);
      }
    }
    return { planes, edges };
  }

  const { planes: SIDES, edges: EDGES } = growShards();

  function buried(p) {
    if (BODY.every((pl) => pl[0] * p[0] + pl[1] * p[1] + pl[2] * p[2] < pl[3] - 0.002)) return true;
    for (const S of SIDES) {
      if (S.every((pl) => pl[0] * p[0] + pl[1] * p[1] + pl[2] * p[2] < pl[3] - 0.002)) return true;
    }
    return false;
  }

  function makeGrains(flower) {
    const g = createRng(3), rgRime = createRng(9);
    const needles = [];
    while (needles.length < 900) {
      const [a, b, n] = EDGES[rgRime.integers(0, EDGES.length)];
      const p = add3(a, mul3(sub3(b, a), rgRime.rand()));
      if (buried(add3(p, mul3(n, 0.004))) || rgRime.rand() > 0.25 + 0.75 * clip(p[1] + 0.45, 0, 1)) continue;
      const d = unit([n[0] + rgRime.normal(0, 0.28), n[1] + 0.55 + rgRime.normal(0, 0.28), n[2] + rgRime.normal(0, 0.28)]);
      needles.push([p, add3(p, mul3(d, 0.005 + 0.017 * Math.pow(rgRime.rand(), 2)))]);
    }

    const edgeLens = EDGES.map(([a, b]) => norm3(sub3(b, a)));
    const edgeSum = edgeLens.reduce((a, b) => a + b, 0) || 1;
    const edgeCdf = [];
    let acc = 0;
    for (const l of edgeLens) { acc += l / edgeSum; edgeCdf.push(acc); }
    const pickEdge = () => {
      const r = g.rand();
      let lo = 0, hi = edgeCdf.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (edgeCdf[m] < r) lo = m + 1; else hi = m; }
      return lo;
    };
    const needleLens = needles.map(([a, b]) => norm3(sub3(b, a)));
    const needleSum = needleLens.reduce((a, b) => a + b, 0) || 1;
    const needleCdf = [];
    acc = 0;
    for (const l of needleLens) { acc += l / needleSum; needleCdf.push(acc); }
    const pickNeedle = () => {
      const r = g.rand();
      let lo = 0, hi = needleCdf.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (needleCdf[m] < r) lo = m + 1; else hi = m; }
      return lo;
    };

    const parts = flower.parts;
    let total = 0;
    for (const m of parts) total += m.kind === "heart" ? HEART_GRAINS : PETAL_GRAINS;
    const aArr = new Float32Array(total * 4), bArr = new Float32Array(total * 4), cArr = new Float32Array(total * 4), eArr = new Float32Array(total * 4);
    const n1Arr = new Float32Array(total * 3), n2Arr = new Float32Array(total * 3);
    const goals = [];

    let idx = 0;
    for (let p = 0; p < parts.length; p++) {
      const m = parts[p], hot = m.kind === "heart";
      const n = hot ? HEART_GRAINS : PETAL_GRAINS;
      const triIndices = [];
      for (let ti = m.first; ti < m.first + m.count; ti++) {
        if (hot || flower.tris[ti * 36 + 22] > 0.5) triIndices.push(ti);
      }
      const areas = triIndices.map((ti) => {
        const o = ti * 36;
        const p0 = [flower.tris[o], flower.tris[o + 1], flower.tris[o + 2]];
        const p1 = [flower.tris[o + 4], flower.tris[o + 5], flower.tris[o + 6]];
        const p2 = [flower.tris[o + 8], flower.tris[o + 9], flower.tris[o + 10]];
        return norm3(cross3(sub3(p1, p0), sub3(p2, p0)));
      });
      const aSum = areas.reduce((a, b) => a + b, 0) || 1;
      const cdf = new Float64Array(areas.length);
      acc = 0;
      for (let i = 0; i < areas.length; i++) { acc += areas[i] / aSum; cdf[i] = acc; }

      for (let k = 0; k < n; k++) {
        const r = g.rand();
        let lo = 0, hi = cdf.length - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
        const ti = triIndices[lo], o = ti * 36;
        const w = g.dirichlet3();
        const qx = flower.tris[o] * w[0] + flower.tris[o + 4] * w[1] + flower.tris[o + 8] * w[2];
        const qy = flower.tris[o + 1] * w[0] + flower.tris[o + 5] * w[1] + flower.tris[o + 9] * w[2];
        const qz = flower.tris[o + 2] * w[0] + flower.tris[o + 6] * w[1] + flower.tris[o + 10] * w[2];
        const s = flower.tris[o + 16] * w[0] + flower.tris[o + 18] * w[1] + flower.tris[o + 20] * w[2];
        const u = flower.tris[o + 17] * w[0] + flower.tris[o + 19] * w[1] + flower.tris[o + 21] * w[2];

        let gx, gy, gz, gnx, gny, gnz, rank = 0;
        if (hot) {
          const h = g.rand(), fk = g.integers(0, 3), f = g.uniform(0, TAU);
          const rad = 0.100 * [1, 0.70, 0.40][fk] * Math.pow(Math.sin(Math.PI * Math.pow(h, 0.62)), 0.8);
          gx = rad * Math.cos(f); gy = -0.29 + h * [0.40, 0.44, 0.47][fk]; gz = rad * Math.sin(f);
          gnx = 0; gny = 1; gnz = 0; rank = g.rand() * 0.25;
        } else {
          if (g.rand() < 0.90) {
            let pt = null, ei = 0;
            for (let tr = 0; tr < 4; tr++) {
              ei = pickEdge();
              const [ea, eb] = EDGES[ei];
              const f = g.rand();
              const cand = [
                ea[0] + (eb[0] - ea[0]) * f + g.normal(0, 0.001),
                ea[1] + (eb[1] - ea[1]) * f + g.normal(0, 0.001),
                ea[2] + (eb[2] - ea[2]) * f + g.normal(0, 0.001),
              ];
              pt = cand;
              if (!buried(cand)) break;
            }
            gx = pt[0]; gy = pt[1]; gz = pt[2];
            const en = EDGES[ei][2];
            gnx = en[0] * 0.8; gny = en[1] * 0.8; gnz = en[2] * 0.8;
          } else {
            const ni = pickNeedle();
            const [na, nb] = needles[ni], f = g.rand();
            gx = na[0] + (nb[0] - na[0]) * f + g.normal(0, 0.0006);
            gy = na[1] + (nb[1] - na[1]) * f + g.normal(0, 0.0006);
            gz = na[2] + (nb[2] - na[2]) * f + g.normal(0, 0.0006);
            const dn = unit([g.normal(), g.normal(), g.normal()]);
            gnx = dn[0] * 1.15; gny = dn[1] * 1.15; gnz = dn[2] * 1.15;
          }
          if (k < 2000) goals.push([gx, gy, gz]);
        }

        const free = T_FREE + m.free + (1 - s) * 0.6 + 0.10 * Math.sin(s * 17 + p * 2.1) * Math.cos(u * 5 + p);
        aArr[idx * 4] = qx; aArr[idx * 4 + 1] = qy; aArr[idx * 4 + 2] = qz; aArr[idx * 4 + 3] = p;
        bArr[idx * 4] = s; bArr[idx * 4 + 1] = u; bArr[idx * 4 + 2] = g.rand(); bArr[idx * 4 + 3] = g.rand();
        cArr[idx * 4] = gx; cArr[idx * 4 + 1] = gy; cArr[idx * 4 + 2] = gz; cArr[idx * 4 + 3] = rank;
        eArr[idx * 4] = hot ? 1 : 0; eArr[idx * 4 + 1] = free; eArr[idx * 4 + 2] = m.born; eArr[idx * 4 + 3] = 0;
        n1Arr[idx * 3] = flower.tris[o + 12]; n1Arr[idx * 3 + 1] = flower.tris[o + 13]; n1Arr[idx * 3 + 2] = flower.tris[o + 14];
        n2Arr[idx * 3] = gnx; n2Arr[idx * 3 + 1] = gny; n2Arr[idx * 3 + 2] = gnz;
        idx++;
      }
    }
    return { aArr, bArr, cArr, eArr, n1Arr, n2Arr, count: total, goals };
  }

  function makeFrostGrains(segments) {
    const g = createRng(10);
    const out = [];
    for (let si = 0; si < segments.length; si += 6) {
      const x0 = segments[si], z0 = segments[si + 1], x1 = segments[si + 2], z1 = segments[si + 3], arrT = segments[si + 4], lvl = segments[si + 5];
      const size = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.floor((FROST_GRAINS * size) / 0.25) + 12;
      for (let i = 0; i < n; i++) {
        const f = g.rand(), sp = g.rand() < 0.75 ? 0.0028 : 0.013;
        out.push(x0 + (x1 - x0) * f + g.normal(0, sp), z0 + (z1 - z0) * f + g.normal(0, sp), arrT + f * size, lvl);
      }
    }
    for (let i = 0; i < 24000; i++) {
      const r = 1.9 * Math.pow(g.rand(), 0.75), f = g.uniform(0, TAU);
      out.push(r * Math.cos(f), r * Math.sin(f), r * 1.05 + 0.1, 9.0);
    }
    return new Float32Array(out);
  }

  function makeField(totalMainGrains, spread = 1) {
    const g = createRng(12), P = [];
    const target = Math.round(FIELD.reduce((a, [n]) => a + n, 0) * spread);
    let tries = 0;
    while (P.length < target && tries < 100000) {
      tries++;
      const r = 2.3 + 25 * Math.pow(g.rand(), 0.72);
      const a = (r > 6 ? g.normal(0, 0.62) : g.uniform(-2.0, 2.0)) * (0.65 + 0.35 * spread);
      const x = r * Math.sin(a), z = -r * Math.cos(a);
      const s = g.uniform(0.30, 0.82) * (r > 3.2 ? 1 : 0.62);
      if (z > -0.3 && Math.abs(x) < 1.9) continue;
      if (P.every((q) => Math.hypot(x - q[0], z - q[1]) > 1.02 * (s + q[2])) && Math.hypot(x, z) > 1.25 + s) {
        P.push([x, z, s, g.uniform(0, 6.28)]);
      }
    }
    P.sort((a, b) => Math.hypot(a[0], a[1] - 5) - Math.hypot(b[0], b[1] - 5));
    const maxR = Math.max(...P.map((p) => Math.hypot(p[0], p[1])), 1);
    const data = new Float32Array(P.length * 8);
    for (let i = 0; i < P.length; i++) {
      const [x, z, s, turn] = P[i];
      const R = Math.hypot(x, z);
      const born = wave(R, BEATS[0] + 0.12) + g.uniform(0, 0.12);
      const free = 9.35 + 0.75 * (1 - R / maxR) + g.uniform(0, 0.25);
      data.set([x, z, s, turn, born, free, g.rand(), 0], i * 8);
    }
    // Random subset indices for field grains
    const fieldOrder = new Int32Array(FIELD[0][1]);
    for (let i = 0; i < fieldOrder.length; i++) fieldOrder[i] = Math.floor(g.rand() * totalMainGrains);
    return { data, count: P.length, fieldOrder };
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: "high-performance",
    });
    if (!gl) return null;

    const extFloat = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const extLin = gl.getExtension("OES_texture_float_linear");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(360, Math.round(viewportW * dpr));
    const H = Math.max(360, Math.round(viewportH * dpr));
    canvas.width = W;
    canvas.height = H;
    const asp = W / H;

    const flower = buildFlower(21);
    const grains = makeGrains(flower);
    const frostPts = makeFrostGrains(flower.frost);
    const spread = Math.min(2.2, Math.max(1.0, asp / (9 / 16)));
    const field = makeField(grains.count, spread);

    // Flakes & snow
    const flakes = (() => {
      const g = createRng(4), outP = [], outBorn = [], outSize = [], outHot = [];
      for (let p = 0; p < flower.parts.length; p++) {
        const m = flower.parts[p], isHeart = m.kind === "heart";
        if (isHeart) continue;
        const tris = [];
        for (let ti = m.first; ti < m.first + m.count; ti++) {
          if (flower.tris[ti * 36 + 22] > 0.5) tris.push(ti);
        }
        for (let k = 0; k < 70; k++) {
          const ti = tris[g.integers(0, tris.length)], o = ti * 36, w = g.dirichlet3();
          const q = [
            flower.tris[o] * w[0] + flower.tris[o + 4] * w[1] + flower.tris[o + 8] * w[2],
            flower.tris[o + 1] * w[0] + flower.tris[o + 5] * w[1] + flower.tris[o + 9] * w[2],
            flower.tris[o + 2] * w[0] + flower.tris[o + 6] * w[1] + flower.tris[o + 10] * w[2],
          ];
          const s = flower.tris[o + 16] * w[0] + flower.tris[o + 18] * w[1] + flower.tris[o + 20] * w[2];
          const u = flower.tris[o + 17] * w[0] + flower.tris[o + 19] * w[1] + flower.tris[o + 21] * w[2];
          const rim = Math.abs(u) > 0.90;
          const rSz = g.rand();
          const size = rim ? (rSz < 0.05 ? 42 : rSz < 0.18 ? 28 : 18) : (rSz < 0.02 ? 42 : rSz < 0.08 ? 28 : 18);
          const free = (1 - s) * 0.6 + 0.10 * Math.sin(s * 17 + p * 2.1) * Math.cos(u * 5 + p);
          outP.push(q);
          outBorn.push(T_FREE + m.free + free);
          outSize.push(size);
          outHot.push(false);
        }
      }
      const n = outP.length;
      const g8 = createRng(8), g6 = createRng(6);
      const drift = outP.map((p) => [(p[0]) * 0.045 + g.normal(0, 0.008), (p[1] - 0.15) * 0.045 + g.normal(0, 0.008) + 0.025, p[2] * 0.045 + g.normal(0, 0.008)]);
      const land = outP.map(() => 13.45 + (T_WHOLE - 13.45) * g.rand() - 0.30 * g.rand());
      const start = land.map((l) => Math.max(T_GATHER + 0.5 * g.rand(), l - g.uniform(1.1, 1.6)));
      const goal = outP.map(() => grains.goals[g6.integers(0, grains.goals.length)] || [0, 0, 0]);
      const rot = outP.map(() => g8.uniform(0, 6.28)), spin = outP.map(() => g8.uniform(-1.2, 1.2));
      return { p: outP, born: outBorn, size: outSize, drift, land, start, goal, rot, spin, n };
    })();

    const gSnow = createRng(14);
    const snowPos = new Float32Array(SNOW * 3), snowSize = new Float32Array(SNOW);
    const snowPh = new Float32Array(SNOW * 3), snowSway = new Float32Array(SNOW * 2);
    const snowTurns = new Int32Array(SNOW * 2), snowSpin = new Int32Array(SNOW);
    for (let i = 0; i < SNOW; i++) {
      snowPos[i * 3] = gSnow.uniform(-11 * spread, 11 * spread);
      snowPos[i * 3 + 1] = gSnow.uniform(0, SNOW_TOP);
      snowPos[i * 3 + 2] = gSnow.uniform(-22, 6.5);
      snowSize[i] = 3.4 + 8.5 * Math.pow(gSnow.rand(), 3);
      snowPh[i * 3] = gSnow.uniform(0, TAU); snowPh[i * 3 + 1] = gSnow.uniform(0, TAU); snowPh[i * 3 + 2] = gSnow.uniform(0, TAU);
      snowSway[i * 2] = gSnow.uniform(0.06, 0.22); snowSway[i * 2 + 1] = gSnow.uniform(0.06, 0.22);
      snowTurns[i * 2] = gSnow.integers(1, 4); snowTurns[i * 2 + 1] = gSnow.integers(1, 4);
      snowSpin[i] = gSnow.choice([-2, -1, 1, 2]);
    }

    // Sort table for ice petals
    const partCenters = flower.parts.map((m) => {
      let sx = 0, sy = 0, sz = 0;
      for (let ti = m.first; ti < m.first + m.count; ti++) {
        sx += flower.tris[ti * 36]; sy += flower.tris[ti * 36 + 1]; sz += flower.tris[ti * 36 + 2];
      }
      return [sx / m.count, sy / m.count, sz / m.count];
    });
    const totalIceInst = (1 + field.count) * flower.parts.length;
    const whereArr = new Float32Array(totalIceInst * 3);
    const rootArr = new Float32Array(totalIceInst * 3);
    const idsArr = new Int32Array(totalIceInst * 2);
    for (let f = -1; f < field.count; f++) {
      const fi = f + 1;
      const fx = f < 0 ? 0 : field.data[f * 8], fz = f < 0 ? 0 : field.data[f * 8 + 1];
      const fsz = f < 0 ? 1 : field.data[f * 8 + 2], fturn = f < 0 ? 0 : field.data[f * 8 + 3];
      const cy = Math.cos(fturn), sy = Math.sin(fturn);
      for (let p = 0; p < flower.parts.length; p++) {
        const idx = fi * flower.parts.length + p;
        const q = partCenters[p];
        whereArr[idx * 3] = (cy * q[0] + sy * q[2]) * fsz + fx;
        whereArr[idx * 3 + 1] = q[1] * fsz;
        whereArr[idx * 3 + 2] = (-sy * q[0] + cy * q[2]) * fsz + fz;
        rootArr[idx * 3] = fx; rootArr[idx * 3 + 1] = 0; rootArr[idx * 3 + 2] = fz;
        idsArr[idx * 2] = f; idsArr[idx * 2 + 1] = p;
      }
    }

    const turned = (d, spin) => {
      const x = unit(cross3(d, [0, 0, 1]));
      const z = cross3(x, d);
      const c = Math.cos(spin), k = Math.sin(spin);
      return [
        [x[0] * c + z[0] * k, d[0], z[0] * c - x[0] * k],
        [x[1] * c + z[1] * k, d[1], z[1] * c - x[1] * k],
        [x[2] * c + z[2] * k, d[2], z[2] * c - x[2] * k],
      ];
    };
    const upright = (x) => {
      const d = unit(add3(mul3(AXIS, 1 - x), [0, x, 0]));
      return [turned(d, 0.9 * T_HIT), add3(TIP, mul3(d, LENGTH * 0.5))];
    };
    const R0 = upright(1.0)[0];
    const want = flower.parts.slice(0, 6).map((m) => {
      const v = [Math.cos(m.yaw), 0, Math.sin(m.yaw)];
      const vx = R0[0][0] * v[0] + R0[1][0] * v[1] + R0[2][0] * v[2];
      const vz = R0[0][2] * v[0] + R0[1][2] * v[1] + R0[2][2] * v[2];
      return Math.atan2(vz, vx);
    });
    const freeWant = want.slice(), aim = [];
    for (const [az] of SHARDS) {
      const pool = freeWant.length ? freeWant : want;
      let best = pool[0], bestD = Math.abs(remainder(best - az, TAU));
      for (const w of pool) { const d = Math.abs(remainder(w - az, TAU)); if (d < bestD) { best = w; bestD = d; } }
      const idx = freeWant.indexOf(best);
      if (idx >= 0) freeWant.splice(idx, 1);
      aim.push(az + remainder(best - az, TAU));
    }

    // Shaders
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

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(0,0), vec2(1,0), vec2(0,1), vec2(1,1));
out vec2 uv;
void main() { vec2 p = POS[gl_VertexID]; uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

    const GRAIN_VS = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec4 c;
layout(location = 3) in vec4 e;
layout(location = 4) in vec3 n1;
layout(location = 5) in vec3 n2;
uniform sampler2D uPoseTex, uFieldTex;
uniform vec3 EYE, CW_, CU, CV, HP, CC;
uniform mat3 CR;
uniform float T, GROW, BA, PH, HI, ASP, TF, SHY, MIR, RING, WGT, SOL, OPN;
uniform int MODE, BASE;
uniform vec4 PL[${NP}];
float hidden(vec3 p) {
  vec3 ee = transpose(CR) * (EYE - CC), d = p - ee;
  float a = 0.0, bnd = 1.0;
  for (int i = 0; i < ${NP}; i++) {
    float s = dot(PL[i].xyz, d), h = PL[i].w - dot(PL[i].xyz, ee);
    if (s < 0.0) a = max(a, h / s);
    else bnd = min(bnd, h / max(s, 1e-6));
  }
  return smoothstep(0.0, 0.004, min(bnd, 0.997) - a);
}
const vec3 KEY = normalize(vec3(-0.55, 0.75, 0.50));
vec3 shine(vec3 C, vec3 N, vec3 P, float k) {
  vec3 v = normalize(EYE - P);
  float f = 1.0 - abs(dot(N, v)), g = pow(abs(dot(N, normalize(v + KEY))), 70.0),
    h = pow(abs(dot(N, normalize(v + vec3(0.75, 0.35, -0.55)))), 50.0);
  vec3 L = C * (0.62 + 1.25 * f * f) * mix(vec3(1.0), vec3(1.18, 0.84, 1.22), f * f * f * 0.7);
  L += (g * vec3(0.55, 0.95, 1.2) + h * vec3(0.45, 0.40, 1.1) * 0.8) * 0.075;
  return mix(C, L, k);
}
out vec3 col;
const float PI = 3.14159265;
void main() {
  bool hot = e.x > 0.5;
  vec3 g = CR * c.xyz + CC, ice = hot ? vec3(1.6, 0.80, 0.34) * 0.062 * (0.45 + 0.55 * HI) : vec3(0.27, 0.70, 1.16) * 0.0185;
  if (!hot) ice = mix(ice * 0.9, shine(ice, CR * normalize(n2), g, 1.0), 0.8) * length(n2);
  float ax = length(c.xz), sd = smoothstep(0.10, -0.06, c.y - SOL);
  bool fr = length(n2) > 0.9, early = T < 6.0;
  if (hot) ice *= 1.0 - sd;
  else ice *= fr ? 0.42 : mix(1.15, 0.10, sd);
  if (!hot && sd > 0.0 && MIR == 0.0) ice *= 1.0 - 0.86 * sd * hidden(c.xyz);
  float rk = hot ? c.w : 0.10 + 0.40 * (c.y / 1.22 + 0.5) + 0.85 * max(ax - 0.20, 0.0) + 0.16 * b.w + (fr ? 0.12 : 0.0);
  if (hot) {
    float w = abs(fract(atan(c.z, c.x) / 6.2831853 * 6.0) - 0.5) * 2.0;
    ice *= 0.10 + 1.05 * exp(-pow((w - 1.0) / 0.13, 2.0)) + 0.42 * exp(-pow(w / 0.10, 2.0)) + 0.75 * exp(-pow((c.y + 0.16) / 0.09, 2.0));
  }
  if (early && OPN > 0.0 && !hot) {
    vec3 j = vec3(sin(b.z * 91.7), cos(b.w * 77.3), sin((b.z + b.w) * 53.1)), u = normalize(vec3(c.x, 0.12, c.z));
    float st = 0.10 + 18.0 * pow(fract(b.z * 37.17 + b.w * 11.3), 24.0);
    g += (CR * u * (0.10 + 0.30 * b.z) + j * 0.07 + vec3(0.0, 0.10 * b.w, 0.0)) * OPN;
    ice *= (ax > 0.215 || fr ? 1.0 - smoothstep(0.0, 0.18, OPN) : 1.0) * mix(1.0, st, smoothstep(0.0, 0.35, OPN)) * (1.0 - smoothstep(0.35, 1.0, OPN));
  }
  float PS = 5.0;
  vec3 P = g, C = ice;
  if (MODE == 0 && hot && T > 0.62) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
  if (MODE >= 1) {
    float gw = GROW, TT = T, wt = 1.0, ba = BA, ph = PH, hi = HI;
    vec3 hp = HP, tint = vec3(1.0);
    vec4 f0 = vec4(0.0, 0.0, 1.0, 0.0), f1 = vec4(0.0);
    if (MODE == 2) {
      int k = BASE + gl_InstanceID;
      f0 = texelFetch(uFieldTex, ivec2(0, k), 0);
      f1 = texelFetch(uFieldTex, ivec2(1, k), 0);
      float x = (T - f1.x) / 1.75;
      if (x < 0.0 || T - f1.y > 5.4) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
      x = min(x, 1.0); gw = 2.25 * x * (1.6 - 0.6 * x); TT = T - f1.y + 9.85; hp = vec3(0.0, 0.24, 0.0); ba = 0.0; hi = 0.95;
      tint = mix(vec3(0.76, 1.02, 1.10), vec3(1.04, 0.98, 1.06), f1.z); wt = WGT;
    }
    int p = int(a.w + 0.5);
    vec4 M0 = texelFetch(uPoseTex, ivec2(0, p), 0), M1 = texelFetch(uPoseTex, ivec2(1, p), 0), M2 = texelFetch(uPoseTex, ivec2(2, p), 0);
    vec3 q = a.xyz - vec3(M0.w, M1.w, M2.w);
    q = q.x * M0.xyz + q.y * M1.xyz + q.z * M2.xyz;
    float s = b.x, u = abs(b.y), left, B = 0.0;
    float r = length(q - hp);
    vec3 N = n1.x * M0.xyz + n1.y * M1.xyz + n1.z * M2.xyz;
    if (hot && MODE == 1 && early) { left = 1.0; C = vec3(1.6, 0.80, 0.34) * 0.034 * hi; }
    else if (hot) { left = gw - e.z - s; C = vec3(1.6, 0.80, 0.34) * 0.034 * hi; }
    else {
      float near = min(u, min(abs(u - 0.55), 0.5));
      left = gw - e.z - (0.72 * s + 0.55 * near);
      float rib = exp(-near * near / 0.0013), rim = exp(-(1.0 - u) * (1.0 - u) / 0.0036) + exp(-(1.0 - s) * (1.0 - s) / 0.0025), wm = exp(-r * r / 0.050);
      B = 0.075 + 0.80 * rib + 1.75 * rim + 2.2 * exp(-max(left, 0.0) / 0.03);
      C = mix(mix(vec3(0.07, 0.24, 0.98), vec3(0.40, 0.84, 1.12), s), vec3(1.5, 0.66, 0.25) * 0.75, wm) * B * (1.0 + 0.55 * hi * exp(-r / 0.35)) * 0.27;
    }
    if (left < 0.0) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
    float sh = ba * exp(-pow((r - ph * 1.55) / 0.14, 2.0));
    q += normalize(q - hp + 1e-4) * sh * 0.030;
    C *= 1.0 + 1.5 * sh;
    float age = TT - e.y, solid = 1.0 - clamp(age / 0.3, 0.0, 1.0);
    if (age > 0.0) {
      float k = 1.0 - exp(-age / 0.30);
      vec3 o = q - vec3(0.0, 0.15, 0.0), j = vec3(sin(b.z * 91.7), cos(b.w * 77.3), sin((b.z + b.w) * 53.1));
      q += k * (o * 0.045 + vec3(0.0, 0.025, 0.0) + j * (0.010 + 0.045 * b.z * b.z * b.z));
      float star = 0.035 + 30.0 * pow(fract(b.z * 37.17 + b.w * 11.3), 48.0);
      vec3 loose = hot ? C * star * 1.6 : star * mix(vec3(0.16, 0.42, 1.05), vec3(0.62, 0.92, 1.12), b.w) * (0.030 + 0.20 * min(B, 1.6) * 0.62);
      C = mix(C, loose, k) * (1.0 + 1.6 * exp(-age / 0.07));
    }
    P = q;
    C *= hot && early && MODE == 1 ? 1.0 - smoothstep(2.3, 3.1, T) : smoothstep(0.0, 0.12, age);
    if (MODE == 2) {
      float cy = cos(f0.w), sy = sin(f0.w);
      mat3 Y = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy);
      P = Y * q * f0.z + vec3(f0.x, 0.0, f0.y); N = Y * N;
      float R = length(f0.xy), gap = exp(-f0.x * f0.x / 1.1) * exp(-max(-f0.y - 2.0, 0.0) / 5.0);
      C *= tint * mix(0.60, 0.40, smoothstep(4.0, 22.0, R)) * (1.0 - 0.62 * gap) * (1.0 + (T > 7.6 ? 0.9 : 2.0) * exp(-pow((R - RING) / (0.5 + 0.10 * R), 2.0)));
      if (age > 0.0) {
        P += vec3(sin(age * 1.3 + b.z * 20.0) * 0.10 * age, (0.16 + 0.46 * b.w) * (age - (1.0 - exp(-1.3 * age)) / 1.3), cos(age * 1.1 + b.w * 20.0) * 0.10 * age);
        float life = 2.5 + 2.7 * fract(b.z * 7.31 + b.w * 3.17);
        C *= (1.15 + 0.55 * exp(-age / 0.35)) * (1.0 - smoothstep(life - 1.3, life, age));
        float big = step(0.62, fract(b.z * 13.7 + b.w * 5.1)), lo = min(age / 0.8, 1.0);
        C *= mix(1.0, big * 1.55, lo); PS = mix(5.0, 8.5, lo * big);
      }
      float zz = dot(P - EYE, CW_);
      if (zz < 0.8) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
      wt *= f0.z * f0.z * 17.0 / (zz * zz);
      C *= wt * exp(-max(zz - 7.0, 0.0) / 20.0) * smoothstep(0.8, 3.2, zz);
      if (!hot) C = mix(C, shine(C / max(wt, 1e-3), N, P, solid) * wt, 0.8 * step(zz, 14.0));
    } else {
      C *= pow(WGT, 1.6);
      if (!hot) C = shine(C, N, P, solid);
    }
    if (MODE == 1 && early && hot) {
      float k = smoothstep(1.25 + 0.5 * b.w, 2.35 + 0.6 * b.w, T);
      P = mix(g, q, k); C = mix(ice * (1.15 + 0.35 * sin(T * 5.0)), C, k);
    }
    float t1 = mix(13.3, 14.95, rk) - 0.25 * b.z, t0 = max(12.0 + 0.45 * b.w, t1 - 1.35 - 0.35 * b.w), x = clamp((T - t0) / (t1 - t0), 0.0, 1.0);
    if (MODE == 1 && x > 0.0) {
      float k = x * x * x * (x * (6.0 * x - 15.0) + 10.0);
      vec3 A = q - CC, G = g - CC;
      float ra = length(A.xz), rb = length(G.xz), fa = atan(A.z, A.x), fb = atan(G.z, G.x);
      float f = fa + (mod(fb - fa + PI, 2.0 * PI) - PI) * k + 1.1 * sin(PI * k), R = mix(ra, rb, k);
      P = vec3(CC.x + R * cos(f), mix(q.y, g.y, k), CC.z + R * sin(f));
      if (x >= 1.0) P = g;
      C = mix(C, ice, smoothstep(0.72, 1.0, x)) * (1.0 + 0.9 * exp(-pow((x - 1.0) / 0.05, 2.0)) * step(x, 0.9999));
    }
  }
  if (P.y < -0.02) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
  if (MIR > 0.0) { P.y = -0.04 - P.y; P.xz += (b.zw - 0.5) * 0.035 * (-P.y); C *= MIR * exp(P.y * (MODE == 2 ? 0.4 : 0.75)); }
  vec3 d = P - EYE; float z = dot(d, CW_);
  gl_Position = vec4(dot(d, CU) / z / (ASP * TF), dot(d, CV) / z / TF + SHY, 0.0, 1.0);
  gl_PointSize = PS;
  col = C;
}`;

    const GRAIN_FS = `#version 300 es
precision highp float;
in vec3 col; out vec4 o;
void main() { vec2 p = (gl_PointCoord - 0.5) * 5.0; o = vec4(col * exp(-dot(p, p) / 1.1) * 0.36, 1.0); }`;

    const FROST_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a;
uniform vec3 EYE, CW_, CU, CV;
uniform float GT, GI, FG, BA, PH, ASP, TF, SHY;
out vec3 col;
void main() {
  float dt = GT - a.z;
  if (dt < 0.0) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; }
  float R = length(a.xy), li = GI * 0.42 / (0.36 + R * R) + 0.9 * BA * exp(-pow((R - PH * 2.0) / 0.18, 2.0)) * (1.0 - PH), hot = FG * exp(-dt / 0.16);
  col = (vec3(0.12, 0.42, 1.05) * (li + 0.05) * (1.0 - 0.22 * a.w) + vec3(0.45, 0.85, 1.1) * hot * 1.7) * 0.20 * (a.w > 8.0 ? 0.30 * exp(-R * 1.3) : 1.0);
  vec3 d = vec3(a.x, -0.02, a.y) - EYE; float z = dot(d, CW_);
  gl_Position = vec4(dot(d, CU) / z / (ASP * TF), dot(d, CV) / z / TF + SHY, 0.0, 1.0);
  gl_PointSize = 5.0;
}`;

    const SPRITE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a; layout(location = 1) in vec4 b;
uniform vec2 RES;
out vec3 col; flat out vec2 k;
void main() {
  gl_Position = vec4(a.x / (RES.x * 0.5) - 1.0, 1.0 - a.y / (RES.y * 0.5), 0.0, 1.0);
  gl_PointSize = max(a.z, 5.0) + 2.0;
  k = vec2(a.w, a.z);
  col = b.rgb * b.a;
}`;

    const SPRITE_FS = `#version 300 es
precision highp float;
in vec3 col; flat in vec2 k; out vec4 o;
float ln(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
void main() {
  vec2 p = (gl_PointCoord - 0.5) * (max(k.y, 5.0) + 2.0);
  if (k.y < 9.0) { float r = max(k.y * 0.28, 0.9); o = vec4(col * exp(-dot(p, p) / (r * r)), 1.0); return; }
  float R = k.y * 0.5, f = atan(p.y, p.x) + k.x, r = length(p);
  f = abs(mod(f + 0.5235988, 1.0471976) - 0.5235988);
  vec2 q = vec2(cos(f), sin(f)) * r / R;
  float d = min(ln(q, vec2(0.0), vec2(0.95, 0.0)), min(ln(q, vec2(0.36, 0.0), vec2(0.52, 0.27)), ln(q, vec2(0.64, 0.0), vec2(0.76, 0.20)))) * R;
  o = vec4(col * (exp(-d * d / 0.55) + 0.06 * exp(-r * r / (R * R * 0.25))), 1.0);
}`;

    const ICE_VS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uTriTex, uPoseTex, uFieldTex, uOrderTex, uPartTex;
uniform vec3 EYE, CW_, CU, CV, HP;
uniform float ASP, TF, SHY, T, GROW, BA, PH, HI, MIR, RING, TFREE;
out vec3 P, N, Nf, Q;
out vec2 su;
flat out vec4 inf, lit;
flat out float pt;
void main() {
  vec4 ord = texelFetch(uOrderTex, ivec2(gl_InstanceID & 255, gl_InstanceID >> 8), 0);
  int ox = int(round(ord.x)), oy = int(round(ord.y));
  vec4 pp = texelFetch(uPartTex, ivec2(oy, 0), 0);
  int k = gl_VertexID / 3, v = gl_VertexID % 3;
  gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
  if (float(k) >= pp.y) return;
  int tid = int(pp.x) + k;
  vec4 ta = texelFetch(uTriTex, ivec2(0, tid), 0), tb = texelFetch(uTriTex, ivec2(1, tid), 0), tc = texelFetch(uTriTex, ivec2(2, tid), 0);
  vec4 tn = texelFetch(uTriTex, ivec2(3, tid), 0), tst = texelFetch(uTriTex, ivec2(4, tid), 0), ts2 = texelFetch(uTriTex, ivec2(5, tid), 0);
  vec4 tna = texelFetch(uTriTex, ivec2(6, tid), 0), tnb = texelFetch(uTriTex, ivec2(7, tid), 0), tnc = texelFetch(uTriTex, ivec2(8, tid), 0);
  vec3 x = v == 0 ? ta.xyz : v == 1 ? tb.xyz : tc.xyz;
  vec3 n = v == 0 ? tna.xyz : v == 1 ? tnb.xyz : tnc.xyz;
  su = v == 0 ? tst.xy : v == 1 ? tst.zw : ts2.xy;
  vec4 M0 = texelFetch(uPoseTex, ivec2(0, oy), 0), M1 = texelFetch(uPoseTex, ivec2(1, oy), 0), M2 = texelFetch(uPoseTex, ivec2(2, oy), 0);
  vec3 q = x - vec3(M0.w, M1.w, M2.w);
  q = q.x * M0.xyz + q.y * M1.xyz + q.z * M2.xyz;
  n = n.x * M0.xyz + n.y * M1.xyz + n.z * M2.xyz;
  vec3 nf = tn.x * M0.xyz + tn.y * M1.xyz + tn.z * M2.xyz;
  bool hot = tc.w > 0.5;
  float gw = GROW, TT = T, hi = HI, ba = BA;
  vec3 hp = HP;
  lit = vec4(1.0, 1.0, 1.0, -99.0);
  if (ox >= 0) {
    vec4 f1 = texelFetch(uFieldTex, ivec2(1, ox), 0);
    float w = (T - f1.x) / 1.75;
    if (w < 0.0 || T - f1.y > 3.0) return;
    w = min(w, 1.0); gw = 2.25 * w * (1.6 - 0.6 * w); TT = T - f1.y + TFREE; hp = vec3(0.0, 0.24, 0.0); ba = 0.0; hi = 0.95;
  }
  float r = length(q - hp), sh = ba * exp(-pow((r - PH * 1.55) / 0.14, 2.0));
  Q = q; q += normalize(q - hp + 1e-4) * sh * 0.030;
  inf = vec4(gw - pp.z, TT - TFREE - pp.w, hot ? 1.0 : 0.0, hi);
  if (ox >= 0) {
    vec4 f0 = texelFetch(uFieldTex, ivec2(0, ox), 0), f1 = texelFetch(uFieldTex, ivec2(1, ox), 0);
    float cy = cos(f0.w), sy = sin(f0.w);
    mat3 Y = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy);
    q = Y * q * f0.z + vec3(f0.x, 0.0, f0.y); n = Y * n; nf = Y * nf;
    float R = length(f0.xy), gap = exp(-f0.x * f0.x / 1.1) * exp(-max(-f0.y - 2.0, 0.0) / 5.0);
    lit = vec4(mix(vec3(0.76, 1.0, 1.08), vec3(1.0, 0.98, 1.04), f1.z) * mix(0.80, 0.50, smoothstep(4.0, 22.0, R)) * (1.0 - 0.45 * gap) * (1.0 + (T > 7.6 ? 0.7 : 1.3) * exp(-pow((R - RING) / (0.5 + 0.10 * R), 2.0))), clamp((RING - R) / (0.5 + 0.10 * R), -50.0, 50.0));
  }
  P = q; N = n; Nf = nf; pt = float(oy);
  if (MIR > 0.0) q.y = -0.04 - q.y;
  vec3 d = q - EYE; float z = dot(d, CW_);
  if (z < 0.5) return;
  gl_Position = vec4(dot(d, CU) / (ASP * TF), dot(d, CV) / TF + SHY * z, 0.0, z);
}`;

    const ICE_FS = `#version 300 es
precision highp float;
in vec3 P, N, Nf, Q;
in vec2 su;
flat in vec4 inf, lit;
flat in float pt;
out vec4 o;
uniform vec3 EYE, HP;
uniform float T, MIR, A, LOW, BA, PH;
${NOISE}
const vec3 KEY = normalize(vec3(-0.55, 0.75, 0.50));
vec3 env(vec3 r) {
  vec3 c = mix(vec3(0.004, 0.010, 0.028), vec3(0.020, 0.050, 0.115), smoothstep(-0.2, 0.9, r.y));
  c += vec3(0.9, 1.25, 1.6) * smoothstep(0.90, 0.985, dot(r, KEY)) + vec3(0.20, 0.42, 0.80) * smoothstep(0.86, 0.98, dot(r, normalize(vec3(0.75, 0.35, 0.35))));
  c += A * (vec3(0.05, 0.75, 0.52) * exp(-pow((r.y - 0.42 + 0.18 * sin(r.x * 5.0)) / 0.16, 2.0)) + vec3(0.42, 0.16, 0.75) * exp(-pow((r.y - 0.75) / 0.16, 2.0))) * 0.75 * smoothstep(0.5, -0.6, r.z);
  return c;
}
void main() {
  vec3 e = P, eye = EYE;
  if (MIR > 0.0) eye.y = -0.04 - eye.y;
  vec3 V = normalize(eye - e);
  if (dot(Nf, V) <= 0.0) discard;
  bool hot = inf.z > 0.5;
  float s = su.x, u = abs(su.y), near = min(u, min(abs(u - 0.55), 0.5)), left = hot ? inf.x - s : inf.x - (0.72 * s + 0.55 * near);
  float fw = max(fwidth(left), 1e-4);
  if (left < 0.0) discard;
  float age = inf.y - (1.0 - s) * 0.6 - 0.10 * sin(s * 17.0 + pt * 2.1) * cos(su.y * 5.0 + pt);
  float n1 = vn(vec2(s * 26.0, su.y * 9.0) + pt * 7.0), n2 = vn(vec2(s * 70.0, su.y * 26.0) + pt * 3.0), n3 = vn(vec2(s * 190.0, su.y * 70.0) + pt * 5.0);
  float keep = 1.0 - smoothstep(-0.02, 0.26, age + 0.22 * (n2 - 0.5));
  if (keep <= 0.0) discard;
  vec3 Nn = normalize(mix(normalize(Nf + 1e-6), normalize(N + Nf * 1e-3 + 1e-6), 0.70) + 0.10 * (vec3(n1, n2, vn(vec2(s * 40.0, su.y * 60.0) + pt)) - 0.5));
  if (dot(Nn, V) < 0.0) Nn = normalize(Nn - 1.02 * dot(Nn, V) * V);
  float cs = clamp(dot(Nn, V), 0.0, 1.0), Fr = 0.03 + 0.97 * pow(max(1.0 - cs, 1e-5), 5.0);
  vec3 R = reflect(-V, Nn), c;
  float a, r = length(Q - HP);
  float sp = pow(max(dot(R, KEY), 1e-5), 110.0) * 4.5 + pow(max(dot(R, normalize(vec3(0.75, 0.35, -0.55))), 1e-5), 70.0) * 1.8;
  if (hot) {
    c = mix(vec3(1.35, 0.42, 0.14), vec3(1.9, 1.25, 0.70), s) * (0.30 + 0.55 * inf.w) * (0.35 + 0.65 * cs) + Fr * env(R) + sp * 0.4;
    a = 0.92;
  } else {
    float ed = max(1.0 - u, 0.0);
    float fr = clamp(smoothstep(0.56, 1.10, s + 0.30 * u * s + 0.46 * (n1 * 0.6 + n2 * 0.4 - 0.5)) * 0.92 + 0.60 * smoothstep(0.14, 0.0, ed + 0.05 * (n2 - 0.5)) + 0.20 * smoothstep(0.05, 0.0, abs(u - 0.55)) + 0.22 * smoothstep(0.035, 0.0, u), 0.0, 1.0);
    float df = pow(max(dot(Nn, KEY) * 0.55 + 0.45, 1e-5), 1.6), bk = pow(max(-dot(Nn, KEY) * 0.5 + 0.5, 1e-5), 2.0);
    vec3 sky = vec3(0.030, 0.075, 0.160) * (0.55 + 0.45 * Nn.y) * (0.55 + 0.45 * LOW) + A * (vec3(0.015, 0.130, 0.100) * max(Nn.y, 0.0) + vec3(0.060, 0.022, 0.110) * max(-Nn.z, 0.0));
    vec3 li = vec3(0.34, 0.46, 0.62) * df + sky * 1.5;
    vec3 heart = (vec3(1.40, 0.52, 0.17) * exp(-r * r / 0.052) + vec3(0.50, 0.26, 0.36) * 0.24 * exp(-r * r / 0.17) + vec3(0.045, 0.21, 0.46) * 0.95 * exp(-r * r / 0.60)) * inf.w;
    float str = 0.65 + 0.7 * vn(vec2(s * 3.0 + pt, su.y * 34.0)), th = 0.35 + 0.65 * smoothstep(0.0, 0.5, ed);
    vec3 body = vec3(0.012, 0.085, 0.205) * (0.6 + 1.2 * bk) * th * str + heart * (0.42 + 0.5 * str) * th + vec3(0.02, 0.10, 0.22) * pow(max(1.0 - cs, 1e-5), 2.0);
    vec3 frost = vec3(0.74, 0.88, 1.0) * li * (0.72 + 0.5 * n3) + heart * 0.42;
    c = mix(body, frost, fr) + Fr * env(R) * (1.0 - 0.75 * fr) * 1.4 + sp * (1.0 - 0.85 * fr) * vec3(0.8, 0.95, 1.1);
    c += vec3(0.55, 0.85, 1.1) * (0.42 * exp(-ed / 0.020) + 0.16 * exp(-max(1.0 - s, 0.0) / 0.02)) * (0.35 + li.b);
    float gl = h2(floor(vec2(s * 150.0, su.y * 60.0)) + pt * 13.0);
    c += step(0.985, gl) * fr * vec3(0.8, 0.95, 1.1) * 0.55 * pow(max(sin(gl * 900.0 + dot(V, vec3(9.0, 7.0, 11.0)) * 2.0), 1e-5), 6.0);
    a = clamp(0.40 + 0.54 * fr + 0.35 * Fr + 0.12 * th, 0.0, 0.97);
  }
  float sh = BA * exp(-pow((r - PH * 1.55) / 0.14, 2.0));
  c *= 1.0 + 1.1 * sh;
  if (!hot) {
    bool hero = lit.w < -90.0;
    float R0 = length(P.xz), d = hero ? PH * 1.55 - r : (lit.w + 0.35 - r * 1.1) * 0.30;
    float go = (d > 0.0 ? exp(-d / 0.30) : exp(-d * d / 0.0050)) * (hero ? BA * (T > 5.0 ? 1.9 : 1.0) : 1.7 * smoothstep(15.0, 6.0, R0) * (T > 7.6 ? 0.65 : 1.0));
    if (go > 0.004) {
      float y = su.y + 0.085 * (vn(vec2(s * 7.0, pt * 5.0 + floor(su.y * 1.8 + 9.0))) - 0.5) * smoothstep(0.0, 0.3, s), v = abs(y), w = max(fwidth(su.y), 1e-4), ws = max(fwidth(s), 1e-4);
      float m = min(v, abs(v - 0.55)), side = abs(fract((s - 0.20 * abs(v - 0.275)) * 8.0 + pt * 0.37) - 0.5) / 8.0, hs = step(0.35, h2(vec2(floor((s - 0.20 * abs(v - 0.275)) * 8.0 + pt * 0.37), floor(y * 3.6) + pt)));
      float br = 0.25 + 0.75 * smoothstep(0.35, 0.70, vn(vec2(s * 31.0, floor(y * 3.6) + pt * 3.0))), taper = 1.0 - 0.65 * s;
      float vw = 0.0125 * taper + 0.6 * w, core = exp(-pow(m / vw, 2.0)) * min(1.0, 0.016 / vw + 0.15) * br, sw = 0.0026 + 0.6 * ws, twig = hs * exp(-pow(side / sw, 2.0)) * min(1.0, 0.003 / sw) * br * smoothstep(0.12, 0.30, s);
      vec2 G = vec2(s * 62.0, (y + 2.0) * 21.0), id = floor(G), f = fract(G) - 0.5;
      float g = h2(id + pt * 17.0), g2 = h2(id + pt * 5.0 + 31.0);
      f -= 0.5 * vec2(g2 - 0.5, fract(g * 57.0) - 0.5);
      float dens = 0.10 * exp(-m / 0.16) + 0.55 * exp(-m / 0.035) + 0.30 * hs * exp(-side / 0.006), tw = 0.45 + 0.55 * sin(T * 8.0 + g2 * 40.0);
      float grain = step(1.0 - dens, g) * exp(-dot(f, f) * (14.0 + 20.0 * g2)) * (0.5 + 2.6 * pow(max(g2, 1e-5), 5.0)) * max(tw, 0.1) * smoothstep(0.07, 0.025, w);
      vec3 tint = mix(vec3(1.70, 0.86, 0.36), vec3(0.50, 1.05, 1.45), smoothstep(0.10, 0.62, r));
      c *= 1.0 - 0.30 * min(go, 1.0);
      c += tint * go * (2.1 * core + 1.1 * twig + 0.30 * exp(-m / 0.10) + 9.0 * grain) * (0.65 + 0.35 * cs) * smoothstep(1.02, 0.80, s);
    }
  }
  c += vec3(0.45, 0.95, 1.25) * exp(-left / 0.030) * 0.9 * step(inf.x, 2.2) * (hot ? 0.0 : 1.0);
  c += vec3(0.5, 0.85, 1.2) * 0.9 * smoothstep(0.05, 0.20, age + 0.22 * (n2 - 0.5)) * keep;
  if (P.y < -0.02) discard;
  float m = MIR > 0.0 ? MIR * exp(-P.y * 0.75) : 1.0;
  float dist = length(P - EYE), fg = 1.0 - exp(-max(dist - 8.0, 0.0) / 26.0);
  c = c * lit.rgb * 0.62;
  c = mix(c, vec3(0.004, 0.016, 0.032) * (LOW + A), fg * 0.75);
  a *= keep * m * smoothstep(0.0, 1.5 * fw, left);
  c = clamp(c, vec3(0.0), vec3(6.0));
  if (any(isnan(c)) || isnan(a)) discard;
  o = vec4(c * a, a);
}`;

    const GEM_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 EYE, CW_, CU, CV, CC;
uniform mat3 CR;
uniform float ASP, TF, SHY, HI, SOL, MK, SA;
uniform vec4 PL[${NP}], SH[${SHARDS.length * NP}];
out vec4 o;
${NOISE}
int BS = -1;
vec4 pl(int i) { return BS < 0 ? PL[i] : SH[BS + i]; }
const int N = ${NP};
const float PI = 3.14159265;
vec3 env(vec3 d) {
  float a = atan(d.x, d.z);
  vec3 c = mix(vec3(0.004, 0.010, 0.030), vec3(0.016, 0.040, 0.10), smoothstep(-0.5, 0.9, d.y));
  c += vec3(0.10, 0.95, 0.80) * 0.55 * exp(-pow((a + 1.15 + 0.35 * d.y) / 0.20, 2.0)) * smoothstep(-0.35, 0.5, d.y);
  c += vec3(0.55, 0.28, 1.1) * 0.60 * exp(-pow((a - 1.75 - 0.3 * d.y) / 0.24, 2.0)) * smoothstep(-0.6, 0.3, d.y);
  c += vec3(0.25, 0.60, 1.15) * 0.50 * exp(-pow((abs(a) - 2.75) / 0.16, 2.0));
  c += vec3(0.75, 0.95, 1.2) * 3.2 * smoothstep(0.955, 0.985, dot(d, normalize(vec3(-0.45, 0.80, 0.42))));
  c += vec3(0.35, 0.70, 1.2) * 0.9 * smoothstep(0.90, 0.99, dot(d, normalize(vec3(0.75, 0.15, 0.55))));
  return c;
}
vec3 bud(vec3 p) {
  float f = atan(p.z, p.x), r = length(p.xz);
  vec3 s = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float h = (p.y + 0.29) / (k == 0 ? 0.40 : k == 1 ? 0.44 : 0.47);
    if (h <= 0.0 || h >= 1.0) continue;
    float R = 0.100 * (k == 0 ? 1.0 : k == 1 ? 0.70 : 0.40) * pow(sin(PI * pow(h, 0.62)), 0.8);
    float g = abs(fract((f + float(k) * 0.52) / (2.0 * PI) * 6.0) - 0.5) * 2.0, d = (r - R * (1.0 - 0.10 * g * g)) / 0.0085, vein = exp(-pow(g / 0.07, 2.0)) * 0.55 + exp(-pow((g - 0.98) / 0.055, 2.0)) * 1.5;
    s += mix(vec3(1.5, 0.46, 0.16), vec3(1.5, 0.86, 0.62), h) * exp(-d * d) * (0.035 + vein) * (k == 0 ? 0.62 : 0.95);
  }
  vec3 q = p - vec3(0.0, -0.13, 0.0);
  s += vec3(1.6, 0.78, 0.30) * 0.9 * exp(-dot(q * vec3(1.0, 0.45, 1.0), q * vec3(1.0, 0.45, 1.0)) / 0.0011);
  return s;
}
bool enter(vec3 ro, vec3 rd, out float t, out int id) {
  float a = -1e9, b = 1e9; id = -1;
  for (int i = 0; i < N; i++) {
    float s = dot(pl(i).xyz, rd), e = (pl(i).w - dot(pl(i).xyz, ro));
    if (abs(s) < 1e-6) { if (e < 0.0) return false; continue; }
    e /= s;
    if (s < 0.0) { if (e > a) { a = e; id = i; } } else b = min(b, e);
  }
  t = a; return a < b && a > 0.0;
}
void leave(vec3 ro, vec3 rd, out float t, out int id) {
  t = 1e9; id = 0;
  for (int i = 0; i < N; i++) {
    float s = dot(pl(i).xyz, rd);
    if (s > 1e-6) { float e = (pl(i).w - dot(pl(i).xyz, ro)) / s; if (e < t) { t = e; id = i; } }
  }
  t = max(t, 0.0);
}
float edge(vec3 p, int id) {
  float m = 1.0;
  for (int i = 0; i < N; i++) if (i != id) { float c = dot(pl(i).xyz, pl(id).xyz); m = min(m, (pl(i).w - dot(pl(i).xyz, p)) / sqrt(max(1.0 - c * c, 1e-4))); }
  return m;
}
float fres(float c, float n) { float r = (n - 1.0) / (n + 1.0); r *= r; return r + (1.0 - r) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
vec3 face(vec3 p, int id) { vec3 n = pl(id).xyz, a = normalize(cross(n, vec3(0.1, 1.0, 0.05))), b = cross(n, a); return vec3(dot(p, a), dot(p, b), float(id)); }
vec3 inside(vec3 p, vec3 d, float ior, float jt) {
  vec3 c = vec3(0.0), T = vec3(1.0);
  for (int b = 0; b < 5; b++) {
    float t; int id; leave(p, d, t, id);
    int M = b < 2 ? 32 : 14; float st = t / float(M);
    for (int i = 0; i < M; i++) { vec3 q = p + d * (float(i) + jt) * st; c += T * bud(q) * st * 10.0 * HI; }
    vec3 fn = normalize(vec3(0.62, 0.42, -0.55));
    float s = dot(fn, d), u = (0.075 - dot(fn, p)) / s;
    if (u > 0.0 && u < t) {
      vec3 q = p + d * u;
      float m = smoothstep(0.50, 0.72, vn(q.xy * 13.0 + q.z * 7.0) * 0.6 + vn(q.yz * 34.0) * 0.4);
      c += T * m * (0.5 + 0.5 * cos(6.28 * (abs(s) * 1.4 + vec3(0.0, 0.33, 0.62) + q.y * 2.0))) * vec3(0.5, 0.9, 1.2) * 0.075;
    }
    p += d * t; T *= exp(-t * vec3(1.5, 0.42, 0.16));
    vec3 n = pl(id).xyz; float e = edge(p, id);
    c += T * vec3(0.30, 0.66, 1.1) * ((BS < 0 ? 0.15 : 0.10) * exp(-pow(e / 0.0032, 2.0)) + 0.030 * exp(-e / 0.022));
    vec3 r = refract(d, -n, ior); float F = 1.0;
    if (dot(r, r) > 0.01) { F = fres(dot(r, n), ior); c += T * (1.0 - F) * env(CR * r); }
    T *= F * 0.96; if (max(T.r, max(T.g, T.b)) < 0.02) break;
    d = reflect(d, -n); p -= n * 1e-5;
  }
  return c;
}
vec3 surf(vec3 a, vec3 d, float t, int id, float jt) {
  vec3 p = a + d * t, n = pl(id).xyz, wd = face(p, id), n0 = n;
  n = normalize(n + 0.018 * (vec3(vn(wd.xy * 22.0 + wd.z), vn(wd.xy * 22.0 + wd.z + 7.0), vn(wd.xy * 22.0 + wd.z + 13.0)) - 0.5));
  float F = fres(-dot(d, n), 1.31), e = edge(p, id);
  vec3 q = p - n0 * 1e-5, c;
  if (BS < 0) {
    vec3 g = inside(q, refract(d, n, 1.0 / 1.33), 1.33, jt);
    c = vec3(inside(q, refract(d, n, 1.0 / 1.30), 1.30, jt).r, g.g, inside(q, refract(d, n, 1.0 / 1.37), 1.37, jt).b);
  } else c = inside(q, refract(d, n, 1.0 / 1.33), 1.33, jt) + vec3(1.3, 0.55, 0.22) * 0.16 * HI * exp(-dot(p - vec3(0.0, -0.1, 0.0), p - vec3(0.0, -0.1, 0.0)) / 0.045);
  c = c * (1.0 - F) + env(CR * reflect(d, n)) * F * 2.2;
  float th = BS < 0 ? 1.0 : 0.62;
  c += vec3(0.42, 0.80, 1.15) * (0.44 * th * exp(-pow(e / (0.0026 * th), 2.0)) + 0.09 * exp(-e / 0.010));
  float fr = smoothstep(0.45, 0.85, vn(wd.xy * vec2(95.0, 60.0) + wd.z * 3.0) * 0.5 + vn(wd.xy * 210.0) * 0.5 + 0.42 * exp(-e / 0.020) - 0.12 + 0.10 * smoothstep(-0.1, 0.5, p.y));
  c += vec3(0.36, 0.66, 1.0) * fr * (0.024 + 0.13 * exp(-e / 0.016)) * (BS < 0 ? 1.0 : 0.45);
  return c;
}
vec4 shade(vec3 ro, vec3 rd, float jt) {
  vec3 a = transpose(CR) * (ro - CC), d = transpose(CR) * rd;
  float b = dot(a, d);
  if (b * b - dot(a, a) + 0.52 < 0.0) return vec4(0.0);
  float t0 = 1e9, t1 = 1e9; int i0 = -1, i1 = -1, s1 = -1; float t; int id;
  BS = -1;
  if (enter(a, d, t, id) && (CR * (a + d * t) + CC).y > -0.021) { t0 = t; i0 = id; }
  for (int k = 0; k < ${SHARDS.length}; k++) {
    BS = k * N;
    if (enter(a, d, t, id) && t < t1 && (CR * (a + d * t) + CC).y > -0.021) { t1 = t; i1 = id; s1 = BS; }
  }
  if (i0 < 0 && i1 < 0) return vec4(0.0);
  vec3 cm = vec3(0.0), cs = vec3(0.0);
  if (i0 >= 0) { BS = -1; cm = surf(a, d, t0, i0, jt); }
  if (i1 >= 0) { BS = s1; cs = surf(a, d, t1, i1, jt); }
  float y0 = (a + d * t0).y, k0 = i0 < 0 ? 0.0 : smoothstep(0.06, -0.06, y0 - SOL);
  float y1 = (a + d * t1).y, k1 = i1 < 0 ? 0.0 : SA < 0.0 ? smoothstep(0.06, -0.06, y1 - SOL) : SA;
  if (i0 >= 0) cm += vec3(0.4, 0.9, 1.2) * 0.6 * exp(-pow((y0 - SOL) / 0.035, 2.0));
  if (i1 >= 0 && SA < 0.0) cs += vec3(0.4, 0.9, 1.2) * 0.6 * exp(-pow((y1 - SOL) / 0.035, 2.0));
  cm *= k0; cs *= k1;
  vec3 c = i1 < 0 ? cm : i0 < 0 ? cs : t1 < t0 ? cs * mix(1.0, 0.80, k0) + cm * mix(1.0, 0.55, k1) : cm + cs * mix(1.0, 0.22, k0);
  return vec4(c, max(k0, k1 * (SA < 0.0 ? 1.0 : 0.75)) * 0.94);
}
void main() {
  vec2 p = uv * 2.0 - 1.0;
  vec3 d = normalize(CW_ + CU * p.x * ASP * TF + CV * (p.y - SHY) * TF);
  float jt = (h2(gl_FragCoord.xy) + 0.5) * 0.5;
  vec4 h = shade(EYE, d, jt);
  if (h.a <= 0.0 && d.y < 0.0) {
    vec3 g = EYE + d * ((EYE.y + 0.02) / -d.y);
    vec2 rn = (vec2(h2(gl_FragCoord.xy), h2(gl_FragCoord.yx)) - 0.5) * 0.022;
    vec3 r = normalize(vec3(d.x + rn.x, -d.y, d.z + rn.y));
    h = shade(g + vec3(0.0, 1e-4, 0.0), r, jt) * vec4(vec3(MK), MK);
  }
  h = min(h, vec4(2.2));
  o = h * vec4(vec3(0.50), 1.0);
}`;

    const WORLD_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 EYE, CW_, CU, CV, CC;
uniform vec2 RES;
uniform float ASP, TF, SHY, A, LP, RING, RA, LOW, T, WARM, GLOW;
out vec4 o;
${NOISE}
vec3 aurora(vec3 d) {
  vec3 s = vec3(0.0);
  float az = atan(d.x, -d.z), y = d.y;
  vec2 q = vec2(cos(LP), sin(LP));
  for (int i = 0; i < 3; i++) {
    float n = float(i), a = az * (1.0 + 0.25 * n) + n * 1.7;
    float b = 0.125 + 0.045 * n + (0.034 + 0.01 * n) * sin(a * 5.2 + q.x * 0.55 + n * 2.0) + 0.016 * sin(a * 12.5 - q.y * 0.8 + n) + (0.10 - 0.12 * n) * az;
    float bend = a + 0.045 * sin(a * 17.0 + y * 9.0 + q.y * 0.7) + 0.10 * (y - b) * sin(n * 2.0 + 1.0);
    float ray = 0.22 + 0.55 * pow(vn(vec2(bend * 34.0 + q.x * 0.8, n * 7.0 + q.y * 0.8)), 1.5) + 0.75 * pow(vn(vec2(bend * 95.0 + q.y * 1.2, n * 5.0 + q.x * 0.9)), 2.5);
    float big = 0.25 + 1.1 * vn(vec2(a * 4.0 + q.x * 0.5, n * 9.0 + q.y * 0.5)), u = y - b, h = (0.058 + 0.030 * n) * (0.6 + 0.8 * vn(vec2(bend * 20.0, n + q.x * 0.5)));
    float e = smoothstep(-0.012, 0.012, u) * exp(-max(u, 0.0) / h);
    vec3 c = mix(vec3(0.10, 1.0, 0.72), mix(vec3(0.10, 0.55, 1.0), vec3(0.62, 0.22, 1.0), smoothstep(0.06, 0.16, u)), smoothstep(0.015, 0.075, u));
    c += vec3(0.55, 0.10, 0.40) * exp(-pow((u - 0.002) / 0.010, 2.0)) * 0.35;
    s += c * ray * big * e * (1.0 - 0.27 * n);
  }
  return s;
}
const float CABIN = -0.075;
const mat2 M2 = mat2(0.8, 0.6, -0.6, 0.8);
float ridge(vec2 p, int oc) {
  float a = 0.5, s = 0.0, w = 1.0;
  for (int i = 0; i < oc; i++) {
    float n = 1.0 - abs(2.0 * vn(p) - 1.0); n *= n;
    s += a * n * w; w = clamp(n * 1.6, 0.0, 1.0); a *= 0.5; p = M2 * p * 2.07 + 3.1;
  }
  return s;
}
float hgt(vec2 p, int oc) {
  float R = length(p);
  return 21.0 * pow(ridge(p * 0.021 + vec2(5.3, 1.7), oc), 1.7) * smoothstep(56.0, 112.0, R) * (1.0 - 0.35 * smoothstep(150.0, 210.0, R));
}
vec3 night(vec3 d, float st) {
  float az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.0026, 0.0075, 0.021), vec3(0.0008, 0.0018, 0.0075), smoothstep(0.0, 0.45, d.y)) * LOW;
  vec3 au = aurora(d); c += au * sqrt(au) * A * 0.24;
  float mw = (d.y - 0.20) * 0.8 - az * 0.62 + 0.05 * sin(az * 9.0);
  float band = exp(-mw * mw / 0.012) * (0.35 + 0.9 * vn(vec2(az * 22.0, d.y * 22.0)) * vn(vec2(az * 61.0, d.y * 61.0) + 4.0) * 2.0);
  c += vec3(0.030, 0.036, 0.070) * band * 0.42 * LOW * st;
  for (int k = 0; k < 3; k++) {
    float s = k == 0 ? 52.0 : k == 1 ? 95.0 : 170.0;
    vec2 g = vec2(az, d.y) * s, i = floor(g), f = fract(g) - 0.5;
    float r = h2(i + float(k) * 31.0), px = s * 0.00066;
    vec2 of = vec2(h2(i + 3.0), h2(i + 7.0)) * 0.6 - 0.3;
    c += step((k == 0 ? 0.965 : k == 1 ? 0.94 : 0.88) - 0.12 * band, r) * exp(-dot(f - of, f - of) / (px * px * (k == 0 ? 2.0 : 1.1))) * mix(vec3(0.55, 0.75, 1.15), vec3(1.1, 0.86, 0.66), step(0.8, h2(i + 11.0))) * (k == 0 ? 0.62 : k == 1 ? 0.30 : 0.17) * st * LOW * smoothstep(0.04, 0.14, d.y);
  }
  return c + vec3(0.0022, 0.0095, 0.019) * exp(-max(d.y, 0.0) * 15.0) * (LOW + 1.2 * A);
}
float away(float az) { return smoothstep(0.10, 0.34, abs(az - CABIN)); }
float coast(float az) { return 46.0 + away(az) * (13.0 * (vn(vec2(az * 3.4 + 1.7, 1.3)) - 0.5) + 3.0 * (vn(vec2(az * 12.0, 4.0)) - 0.5)); }
vec3 land(vec3 ro, vec3 d, float st, int oc) {
  vec3 c = night(d, st);
  float az = atan(d.x, -d.z), sh = -ro.y / coast(az);
  if (d.y < 0.20 && LOW > 0.36) {
    float t = 54.0, dt = st > 0.5 ? 0.95 : 2.2, pt = t; bool hit = false;
    int steps = st > 0.5 ? 115 : 55;
    for (int i = 0; i < steps; i++) {
      vec3 p = ro + d * t;
      if (p.y < hgt(p.xz, oc)) { hit = true; break; }
      pt = t; t += dt; dt *= st > 0.5 ? 1.005 : 1.014;
      if (p.y > 26.0) break;
    }
    if (hit) {
      for (int i = 0; i < 5; i++) { float m = (pt + t) * 0.5; vec3 p = ro + d * m; if (p.y < hgt(p.xz, oc)) t = m; else pt = m; }
      vec3 p = ro + d * t; float e = 0.22;
      vec3 n = normalize(vec3(hgt(p.xz - vec2(e, 0), oc) - hgt(p.xz + vec2(e, 0), oc), 2.0 * e, hgt(p.xz - vec2(0, e), oc) - hgt(p.xz + vec2(0, e), oc)));
      float snow = smoothstep(0.50, 0.72, n.y + 0.22 * vn(p.xz * 0.9) - 0.10 + 0.012 * p.y), mo = max(dot(n, normalize(vec3(-0.72, 0.42, 0.45))), 0.0);
      vec3 al = mix(vec3(0.020, 0.026, 0.045), vec3(0.34, 0.44, 0.66), snow);
      vec3 li = vec3(0.075, 0.125, 0.235) * mo * mo * 0.85 + vec3(0.0025, 0.0055, 0.014) + A * 0.42 * (vec3(0.020, 0.115, 0.090) * max(n.y, 0.0) + vec3(0.050, 0.020, 0.095) * max(n.x, 0.0));
      vec3 m = al * li * LOW;
      float fog = clamp(1.0 - exp(-max(t - 60.0, 0.0) / 150.0) * 0.96 + 0.35 * exp(-p.y * 0.55), 0.0, 1.0);
      c = mix(m, vec3(0.0022, 0.0080, 0.0165) * (LOW + 0.9 * A), fog * 0.66);
    }
  }
  float bank = sh + 0.0045 + 0.0030 * vn(vec2(az * 24.0, 3.0)) * (0.3 + 0.7 * away(az));
  if (d.y < bank) c = vec3(0.016, 0.032, 0.062) * (LOW + 0.9 * A) * (0.45 + 0.65 * vn(vec2(az * 60.0, d.y * 900.0)));
  for (int k = 0; k < 3; k++) {
    float fr = k == 0 ? 120.0 : k == 1 ? 86.0 : 62.0, hh = (k == 0 ? 0.021 : k == 1 ? 0.029 : 0.040) * (0.40 + 0.95 * vn(vec2(az * (9.0 + 3.0 * float(k)), float(k) * 5.0)));
    if (k == 2) hh *= smoothstep(0.05, 0.11, abs(az - CABIN));
    vec3 tc = mix(vec3(0.0030, 0.0085, 0.0165), vec3(0.0008, 0.0022, 0.0055), float(k) * 0.5) * (LOW + 0.8 * A);
    float x = az * fr, i0 = floor(x);
    for (int q = -1; q < 2; q++) {
      float id = i0 + float(q), r = h2(vec2(id, float(k) * 7.0 + 2.0));
      if (vn(vec2(id / fr * (13.0 + 4.0 * float(k)), float(k) * 9.0 + 2.0)) + 0.22 * (h2(vec2(id, 31.0)) - 0.5) < (k == 0 ? 0.36 : k == 1 ? 0.46 : 0.52)) continue;
      float H = hh * (0.42 + 0.95 * r), cx = (id + 0.5 + 0.5 * (h2(vec2(id, 9.0 + float(k))) - 0.5)) / fr;
      float y = (d.y - sh - 0.002 - 0.0012 * float(2 - k)) / H, dx = abs(az - cx) / H;
      if (y < 0.0 || y > 1.0 || H < 0.006) continue;
      float sw = fract(y * 6.5 + r), w = (1.0 - y) * 0.30 * (0.55 + 0.60 * (1.0 - sw)) + 0.012, a = smoothstep(w, w - 0.055, dx);
      vec3 b = tc + vec3(0.030, 0.060, 0.105) * (LOW * 0.35 + 0.65 * A) * smoothstep(0.55, 0.0, sw) * smoothstep(-0.1, 0.4, (cx - az) / H / w + 0.35) * 0.55;
      c = mix(c, b, a);
    }
  }
  {
    vec2 q = vec2(az - CABIN, d.y - sh - 0.0035) / 0.0125; float aw = 0.10;
    float wall = smoothstep(aw, -aw, max(abs(q.x) - 1.0, max(q.y - 0.95, -q.y)));
    float rf = 1.85 - abs(q.x) * 0.80, roof = smoothstep(aw, -aw, max(abs(q.x) - 1.28, max(q.y - rf, 0.72 - q.y)));
    float sn = smoothstep(0.42, 0.12, rf - q.y);
    c = mix(c, vec3(0.0050, 0.0046, 0.0060) * LOW, wall);
    c = mix(c, mix(vec3(0.004, 0.006, 0.012), vec3(0.050, 0.085, 0.130) * (0.4 + 0.6 * A), sn) * LOW, roof);
    vec2 w = abs(q - vec2(0.28, 0.45));
    float win = smoothstep(aw, -aw, max(w.x - 0.27, w.y - 0.24));
    c += WARM * (vec3(1.7, 0.78, 0.24) * win * 0.85 + vec3(1.4, 0.55, 0.15) * 0.050 * exp(-dot(q - vec2(0.28, 0.3), q - vec2(0.28, 0.3)) / 3.2));
  }
  return c;
}
vec2 vor(vec2 p) {
  vec2 n = floor(p), f = fract(p), mg = vec2(0), mr = vec2(0);
  float md = 9.0, id = 0.0;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
    vec2 g = vec2(float(i), float(j)), v = g + vec2(h2(n + g), h2(n + g + 17.0)) - f;
    float d = dot(v, v);
    if (d < md) { md = d; mr = v; mg = g; id = h2(n + g + 5.0); }
  }
  md = 9.0;
  for (int j = -2; j < 3; j++) for (int i = -2; i < 3; i++) {
    vec2 g = mg + vec2(float(i), float(j)), v = g + vec2(h2(n + g), h2(n + g + 17.0)) - f;
    if (dot(mr - v, mr - v) > 1e-5) md = min(md, dot(0.5 * (mr + v), normalize(v - mr)));
  }
  return vec2(md, id);
}
void main() {
  vec2 p = uv * 2.0 - 1.0;
  vec3 d = normalize(CW_ + CU * p.x * ASP * TF + CV * (p.y - SHY) * TF);
  if (d.y > -EYE.y / coast(atan(d.x, -d.z)) + 0.0045) { o = vec4(land(EYE, d, 1.0, 6), 1.0); return; }
  float t = (EYE.y + 0.02) / max(-d.y, 1e-4);
  vec2 g = (EYE + d * t).xz;
  float R = length(g), far = exp(-t * 0.05), nr = exp(-t * 0.13);
  vec2 n = (vec2(vn(g * 1.3), vn(g * 1.3 + 9.0)) - 0.5) * 0.040 + (vec2(vn(g * 6.0), vn(g * 6.0 + 9.0)) - 0.5) * 0.026 * far;
  vec3 r = normalize(vec3(d.x + n.x * 0.6, -d.y + abs(n.y) * 0.35, d.z + n.y * 1.2));
  float F = 0.06 + 0.80 * pow(1.0 - abs(d.y), 4.0);
  vec3 c = t > 62.0 ? vec3(0.016, 0.032, 0.062) * (LOW + 0.9 * A) * 0.6 : land(vec3(g.x, 0.0, g.y), r, 0.25, 4) * F * (0.80 + 0.40 * vn(g * 0.8));
  vec3 lit = vec3(0.030, 0.095, 0.19) * (0.10 + 0.9 * exp(-R * R * 0.30)) + vec3(0.012, 0.070, 0.072) * A + vec3(0.05, 0.17, 0.34) * RA * exp(-pow((R - RING) / 0.9, 2.0));
  float px = t * TF / (RES.y * 0.5) / max(-d.y, 0.10);
  vec2 dp = d.xz / -d.y, wv = vec2(vn(g * 7.0), vn(g * 7.0 + 4.0)) * 0.045 + vec2(vn(g * 21.0), vn(g * 21.0 + 4.0)) * 0.012;
  vec2 v1 = vor(g * 0.55 + wv), v2 = vor((g + dp * 0.10) * 1.5 + wv * 1.5 + 7.0);
  float w1 = 0.0035 + px * 0.42, w2 = 0.004 + px * 1.1, on = smoothstep(0.30, 0.62, vn(g * 0.9 + 3.0));
  float cr = exp(-pow(v1.x / w1, 2.0)) * (0.0035 / w1 * 0.6 + 0.4) * (0.45 + 0.8 * vn(g * 5.0)) + 0.10 * exp(-v1.x / 0.035) * vn(g * 16.0) * vn(g * 47.0) * 2.0 + 0.40 * on * exp(-pow(v2.x / w2, 2.0)) * (0.004 / w2 * 0.7 + 0.3);
  float bb = 0.0;
  {
    vec2 q = (g + dp * 0.03) * 7.5, i = floor(q), f = fract(q) - 0.5;
    if (h2(i + 40.0) > 0.70 && vn(i * 0.13 + 2.0) > 0.60) {
      vec2 of = vec2(h2(i + 1.0), h2(i + 2.0)) * 0.5 - 0.25;
      float rr = 0.05 + 0.15 * pow(h2(i + 6.0), 2.0), l = length(f - of), e = 0.02 + px * 7.5;
      bb += smoothstep(rr + e, rr - e, l) * (0.30 + 0.5 * smoothstep(rr * 0.4, rr, l));
    }
  }
  c += lit * (cr * mix(0.30, 0.50, A) + bb * 0.16) * nr;
  float rg = RING > 0.0 ? exp(-pow((R - RING + 0.10 * (vn(g * 3.0) - 0.5) * min(RING, 2.0)) / (0.014 + 0.013 * RING), 2.0)) * (0.25 + 1.5 * vn(g * vec2(7.0, 7.0) + 3.0) * vn(g * 2.3)) * smoothstep(1.2, 4.2, t) + 0.045 * exp(-max(RING - R, 0.0) / (0.5 + 0.12 * RING)) * step(R, RING) : 0.0;
  c += rg * RA * vec3(0.045, 0.20, 0.42) * (0.55 + 0.9 * vn(g * 9.0) * far + 0.25 * (1.0 - far));
  c += vec3(0.05, 0.16, 0.34) * exp(-R * R * 0.9) * 0.10 * RA;
  float hh = max(CC.y, 0.0) + 0.22; vec2 cg = g - CC.xz;
  c += GLOW * (lit * cr * 0.8 + vec3(1.0, 0.45, 0.18) * cr * 0.022) * hh * hh / (dot(cg, cg) * 1.4 + hh * hh) / (0.6 + hh);
  o = vec4(c, 1.0);
}`;

    const DOWN_FS = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D S; out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = texture(S, uv) * 4.0;
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * vec2(float(i & 1), float(i >> 1)) * 2.0 - t);
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * (vec2(float(i & 1), float(i >> 1)) * 4.0 - 2.0)) * 0.5;
  o = c / 10.0;
}`;

    const UP_FS = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D S, B; uniform float K; out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = vec4(0.0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += texture(S, uv + t * vec2(float(x), float(y))) * float((2 - abs(x)) * (2 - abs(y)));
  o = texture(B, uv) + c / 16.0 * K;
}`;

    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D S, B, uNameTex; uniform float ASP, uHueShift; out vec4 o;
vec3 hueShift(vec3 col, float hs) {
  const vec3 k = vec3(0.57735);
  float c = cos(hs);
  return col * c + cross(k, col) * sin(hs) + k * dot(k, col) * (1.0 - c);
}
void main() {
  vec3 c = texture(S, uv).rgb * 1.25 + texture(B, uv).rgb * vec3(0.85, 0.97, 1.12) * 0.24;
  float m = max(c.r, max(c.g, c.b));
  vec2 v = uv - 0.5;
  vec3 x = 1.0 - exp(-1.45 * c), h = c / max(m, 1e-4) * (1.0 - exp(-1.45 * m));
  c = mix(x, h, 0.45);
  vec2 nmUv = vec2((uv.x - 0.5) / (ASP > 1.1 ? 0.36 : 0.60) + 0.5, (uv.y - 0.87) / 0.14 + 0.5);
  if (nmUv.x > 0.0 && nmUv.x < 1.0 && nmUv.y > 0.0 && nmUv.y < 1.0) {
    vec3 nc = texture(uNameTex, nmUv).rgb;
    float nv = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
    c += vec3(0.45, 0.92, 1.15) * nv * 0.55;
  }
  c += vec3(0.0010, 0.0022, 0.0085) * (1.0 - 0.8 * dot(v, v));
  c *= 1.0 - 0.55 * dot(v, v);
  if (abs(uHueShift) > 0.01) c = max(hueShift(c, uHueShift), 0.0);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  o = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 1.6 / 255.0, 1.0);
}`;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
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

    const pGrain = link(GRAIN_VS, GRAIN_FS);
    const pFrost = link(FROST_VS, GRAIN_FS);
    const pSprite = link(SPRITE_VS, SPRITE_FS);
    const pIce = link(ICE_VS, ICE_FS);
    const pGem = link(QUAD_VS, GEM_FS);
    const pWorld = link(QUAD_VS, WORLD_FS);
    const pDown = link(QUAD_VS, DOWN_FS);
    const pUp = link(QUAD_VS, UP_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);

    const bodyFlat = new Float32Array(NP * 4);
    for (let i = 0; i < NP; i++) bodyFlat.set(BODY[i], i * 4);
    gl.useProgram(pGem); gl.uniform4fv(gl.getUniformLocation(pGem, "PL"), bodyFlat);
    gl.useProgram(pGrain); gl.uniform4fv(gl.getUniformLocation(pGrain, "PL"), bodyFlat);

    function makeFloatTex(wTex, hTex, data) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, wTex, hTex, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    const triTex = makeFloatTex(9, flower.nTris, flower.tris);
    const fieldTex = makeFloatTex(2, field.count, field.data);
    const partData = new Float32Array(flower.parts.length * 4);
    flower.parts.forEach((m, i) => partData.set([m.first, m.count, m.born, m.free], i * 4));
    const partTex = makeFloatTex(flower.parts.length, 1, partData);
    const poseData = new Float32Array(flower.parts.length * 12);
    const poseTex = makeFloatTex(3, flower.parts.length, null);
    const orderW = 256, orderH = Math.ceil(totalIceInst / orderW);
    const orderData = new Float32Array(orderW * orderH * 4);
    const orderTex = makeFloatTex(orderW, orderH, null);

    const makeGrainVAO = (a, b, c, e, n1, n2) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      [[a, 4], [b, 4], [c, 4], [e, 4], [n1, 3], [n2, 3]].forEach(([arr, sz], loc) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 0, 0);
      });
      return vao;
    };
    const vGrain = makeGrainVAO(grains.aArr, grains.bArr, grains.cArr, grains.eArr, grains.n1Arr, grains.n2Arr);
    const fCount = field.fieldOrder.length;
    const fA = new Float32Array(fCount * 4), fB = new Float32Array(fCount * 4), fC = new Float32Array(fCount * 4), fE = new Float32Array(fCount * 4);
    const fN1 = new Float32Array(fCount * 3), fN2 = new Float32Array(fCount * 3);
    for (let i = 0; i < fCount; i++) {
      const k = field.fieldOrder[i];
      fA.set(grains.aArr.subarray(k * 4, k * 4 + 4), i * 4);
      fB.set(grains.bArr.subarray(k * 4, k * 4 + 4), i * 4);
      fC.set(grains.cArr.subarray(k * 4, k * 4 + 4), i * 4);
      fE.set(grains.eArr.subarray(k * 4, k * 4 + 4), i * 4);
      fN1.set(grains.n1Arr.subarray(k * 3, k * 3 + 3), i * 3);
      fN2.set(grains.n2Arr.subarray(k * 3, k * 3 + 3), i * 3);
    }
    const vField = makeGrainVAO(fA, fB, fC, fE, fN1, fN2);

    const vFrost = gl.createVertexArray();
    gl.bindVertexArray(vFrost);
    const bFrost = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bFrost);
    gl.bufferData(gl.ARRAY_BUFFER, frostPts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const spriteData = new Float32Array(MAX_SPRITES * 8);
    const vSprite = gl.createVertexArray();
    gl.bindVertexArray(vSprite);
    const bSprite = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bSprite);
    gl.bufferData(gl.ARRAY_BUFFER, spriteData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);

    const quadVAO = gl.createVertexArray();
    const iceVerts = Math.max(...flower.parts.map((m) => m.count)) * 3;

    const fFmt = extFloat ? gl.RGBA16F : gl.RGBA8;
    const fType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const linFilter = (extFloat && !extLin) ? gl.NEAREST : gl.LINEAR;
    const makeTex = (w, h) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, fFmt, w, h, 0, gl.RGBA, fType, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const makeFbo = (tex) => {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return fbo;
    };
    const hdrTex = makeTex(W, H), fHdr = makeFbo(hdrTex);
    const mip = [1, 2, 3, 4, 5, 6].map((i) => { const t = makeTex(Math.max(1, W >> i), Math.max(1, H >> i)); return { w: Math.max(1, W >> i), h: Math.max(1, H >> i), tex: t, fbo: makeFbo(t) }; });
    const blur = [1, 2, 3, 4, 5, 6].map((i) => { const t = makeTex(Math.max(1, W >> i), Math.max(1, H >> i)); return { w: Math.max(1, W >> i), h: Math.max(1, H >> i), tex: t, fbo: makeFbo(t) }; });

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    function cameraAt(t) {
      const el = deg(curve(t, [[0, 45.6], [2.5, 45.6], [6.3, 11.0], [9.8, 8.2], [12.7, 45.6]]));
      const dist = curve(t, [[0.6, 4.65], [2.6, 4.60], [3.7, 4.45], [6.6, 6.2], [9.8, 6.9], [12.7, 4.65]]);
      const up = curve(t, [[2.7, 0.20], [6.4, 0.78], [9.8, 0.88], [12.7, 0.20]]);
      const yaw = 0.20 * Math.sin(TAU * (t / T_END - 0.10)) + curve(t, [[2.9, 0], [6.4, -0.20], [9.6, 0.06], [12.4, 0]]);
      const q = t - T_HIT;
      const jolt = q > 0 ? 0.022 * Math.exp(-q / 0.09) * Math.cos(q * 40) : 0;
      const at = [0, up + jolt, 0];
      const eye = [at[0] + dist * Math.sin(yaw) * Math.cos(el), at[1] + dist * Math.sin(el), at[2] + dist * Math.cos(yaw) * Math.cos(el)];
      const w = unit(sub3(at, eye));
      const u = unit(cross3(w, [0, 1, 0]));
      const v = cross3(u, w);
      return [eye, w, u, v];
    }

    function crystalAt(t) {
      if (t > T_HIT && t <= 6) {
        const [R, c] = upright(ease(0.5, 1.5, t));
        const off = 0.20 * (1 - Math.exp(-(t - T_HIT) / 0.035));
        return [R, [c[0] - R[0][1] * off, c[1] - R[1][1] * off, c[2] - R[2][1] * off]];
      }
      const tt = t > 6 ? t - T_END : t;
      const t0 = T_DROP - T_END;
      const s = tt < t0 ? DROP_HEIGHT + 0.018 * Math.sin((tt - t0) * 2.6) * ease(0, 0.5, t0 - tt) : DROP_HEIGHT * (1 - Math.pow((tt - t0) / (T_HIT - t0), 2));
      return [turned(AXIS, 0.9 * tt), add3(TIP, mul3(AXIS, LENGTH * 0.5 + s))];
    }

    function shardsAt(x) {
      const out = new Float32Array(SHARDS.length * NP * 4);
      if (x <= 0) {
        for (let k = 0; k < SIDES.length; k++) for (let i = 0; i < NP; i++) out.set(SIDES[k][i], (k * NP + i) * 4);
        return out;
      }
      const dirFn = (a, th) => [Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th)];
      for (let k = 0; k < SHARDS.length; k++) {
        const [az, y, tilt, len] = SHARDS[k], az1 = aim[k], S = SIDES[k];
        const e = Math.min(1, x), a = az + (az1 - az) * e, th = deg(tilt + (64 - tilt) * e);
        const d0 = dirFn(az, deg(tilt)), d1 = dirFn(a, th);
        const v = cross3(d0, d1), c = dot3(d0, d1), k2 = 1 / (1 + c);
        const vx = v[0], vy = v[1], vz = v[2];
        const R = [
          [1 + (-vz * vz - vy * vy) * k2, -vz + vx * vy * k2, vy + vx * vz * k2],
          [vz + vx * vy * k2, 1 + (-vz * vz - vx * vx) * k2, -vx + vy * vz * k2],
          [-vy + vx * vz * k2, vx + vy * vz * k2, 1 + (-vy * vy - vx * vx) * k2],
        ];
        const c0 = add3([Math.cos(az) * 0.10, y, Math.sin(az) * 0.10], mul3(d0, len * 0.36));
        const c1 = add3([Math.cos(a) * (0.10 - 0.02 * e), y + (-0.36 - y) * e, Math.sin(a) * (0.10 - 0.02 * e)], mul3(d1, len * 0.36));
        for (let i = 0; i < NP; i++) {
          const s = S[i];
          const nx = R[0][0] * s[0] + R[0][1] * s[1] + R[0][2] * s[2];
          const ny = R[1][0] * s[0] + R[1][1] * s[1] + R[1][2] * s[2];
          const nz = R[2][0] * s[0] + R[2][1] * s[1] + R[2][2] * s[2];
          const w = s[3] - (s[0] * c0[0] + s[1] * c0[1] + s[2] * c0[2]) + (nx * c1[0] + ny * c1[1] + nz * c1[2]);
          out.set([nx, ny, nz, w], (k * NP + i) * 4);
        }
      }
      return out;
    }

    function setSharedUniforms(prog, obj) {
      gl.useProgram(prog);
      for (const [k, v] of Object.entries(obj)) {
        const loc = gl.getUniformLocation(prog, k);
        if (loc === null) continue;
        if (typeof v === "number") {
          if (k === "MODE" || k === "BASE") gl.uniform1i(loc, v);
          else gl.uniform1f(loc, v);
        } else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
        else if (v.length === 9) gl.uniformMatrix3fv(loc, false, v);
      }
    }

    const orderIdx = new Int32Array(totalIceInst);
    for (let i = 0; i < totalIceInst; i++) orderIdx[i] = i;

    function stepFrame(elapsedSec) {
      const t = ((elapsedSec % T_END) + T_END) % T_END;
      const early = t < 6.0;
      const pose = crystalAt(t), cam = cameraAt(t);
      const [eye, cw, cu, cv] = cam;

      let beat = 0, phase = 0;
      for (let i = 0; i < 3; i++) {
        const b = BEATS[i], a = [1, 0.75, 0.75][i];
        if (b <= t && t < b + 0.85) {
          phase = (t - b) / 0.85;
          beat = a * Math.min(1, (t - b) / 0.06) * (1 - ease(0.75, 1, phase));
        }
      }
      const bVal = beat * Math.sin(Math.PI * Math.min(phase * 1.6, 1));

      // Pose petals
      const live = ease(3.5, 5, t) * (1 - ease(7.6, 8.6, t));
      for (let p = 0; p < flower.parts.length; p++) {
        const m = flower.parts[p];
        let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], c = [0, 0, 0];
        if (m.kind === "petal") {
          const opened = ease(0.8 + 0.909 * m.ring, 3.9 + 0.5 * m.ring, t);
          const a = deg((1 - opened) * 7 + live * 0.55 * Math.sin(t * 2.1 + p * 1.7) - 1.5 * bVal);
          const kx = -Math.sin(m.yaw), kz = Math.cos(m.yaw), s = Math.sin(a), c1 = 1 - Math.cos(a);
          R = [
            1 + (-kz * kz) * c1, kz * s, kx * kz * c1,
            -kz * s, 1 + (-kz * kz - kx * kx) * c1, kx * s,
            kx * kz * c1, -kx * s, 1 + (-kx * kx) * c1,
          ];
          const oy = 0.03;
          c = [-R[1] * oy, oy - R[4] * oy, -R[7] * oy];
        }
        // Store R.T rows and -R.T @ c
        poseData.set([R[0], R[3], R[6], -(R[0] * c[0] + R[3] * c[1] + R[6] * c[2])], p * 12);
        poseData.set([R[1], R[4], R[7], -(R[1] * c[0] + R[4] * c[1] + R[7] * c[2])], p * 12 + 4);
        poseData.set([R[2], R[5], R[8], -(R[2] * c[0] + R[5] * c[1] + R[8] * c[2])], p * 12 + 8);
      }
      gl.bindTexture(gl.TEXTURE_2D, poseTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, flower.parts.length, gl.RGBA, gl.FLOAT, poseData);

      let ring = 0, ringLight = 0;
      for (let n = 0; n < 3; n++) {
        const s = t - BEATS[n] - 0.12;
        if (s >= 0 && s < 2.4 && (n === 2 || t < BEATS[n + 1] + 0.12)) {
          ring = 0.3 + 1.1 * s + [3.3, 6, 52][n] * s * s;
          ringLight = [1, 0.55, 0.60][n] * Math.exp(-s / [1.2, 0.9, 0.9][n]) * ease(0, 0.25, s);
        }
      }

      const qHit = t - T_HIT, firstB = BEATS[0] + 0.1;
      const glow = 0.5 * bVal + curve(t, [[0, 1], [1.6, 0.95], [3.6, 0.85], [firstB, 1.15], [6.2, 0.85], [9.6, 0.85], [11.6, 0.8], [14.6, 1]]);
      let frostLight = curve(t, [[T_HIT - 0.1, 0], [T_HIT, 1], [1.6, 0.7], [3.6, 0.8], [firstB, 1.1], [6.0, 0.7], [9.5, 0.7], [10.6, 0.8], [12.0, 0.5]]);
      if (qHit > 0) frostLight += 1.6 * Math.exp(-qHit / 0.16);
      const frostTip = curve(t, [[1.0, 1], [2.6, 0], [10.3, 0], [10.7, 0.5], [12.0, 0.5]]);

      const xLerp = early ? ease(0.6, 1.6, t) : 1 - ease(T_GATHER, 13.7, t);
      const heart = [pose[1][0] * (1 - xLerp) + HEART[0] * xLerp, pose[1][1] * (1 - xLerp) + HEART[1] * xLerp, pose[1][2] * (1 - xLerp) + HEART[2] * xLerp];
      const opened = early ? 1 - Math.pow(1 - clip((t - OPEN0) / (OPEN1 - OPEN0), 0, 1), 2.2) : 0;
      const shardIce = early ? 1 - ease(1.15, 1.75, t) : -1;
      const solid = early ? 0.75 - 1.5 * ease(OPEN0 - 0.06, 1.0, t) : -0.72 + 1.47 * ease(SOLID0, SOLID1, t);

      const aurora = curve(t, [[BEATS[1] + 0.1, 0], [BEATS[1] + 1.5, 1], [10.3, 1], [12.2, 0]]);
      const night = 0.35 + 0.65 * curve(t, [[3.4, 0], [5.4, 0.55], [BEATS[1] + 1.3, 1], [10.3, 1], [12.4, 0]]);
      const sLight = t - T_LIGHT;
      const windowOn = sLight < 0 ? 0 : (1 - Math.exp(-sLight / 0.07)) * (1 + 0.9 * Math.exp(-sLight / 0.28)) * (1 - ease(10.6, 12, t));
      const spill = early ? (1 - 0.45 * ease(0.7, 2.6, t)) * (1 - ease(3.0, 5.0, t)) : ease(13.4, 15, t);
      const crColMajor = new Float32Array([pose[0][0][0], pose[0][1][0], pose[0][2][0], pose[0][0][1], pose[0][1][1], pose[0][2][1], pose[0][0][2], pose[0][1][2], pose[0][2][2]]);
      const shared = {
        EYE: eye, CW_: cw, CU: cu, CV: cv, ASP: asp, TF: TAN, SHY: SHIFT, T: t, CC: pose[1],
        CR: crColMajor, SOL: solid, BA: bVal, PH: phase, GROW: grown(t), HI: glow, HP: heart,
      };

      // 1. World
      gl.bindFramebuffer(gl.FRAMEBUFFER, fHdr);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      setSharedUniforms(pWorld, { ...shared, RES: [W, H], A: aurora, LOW: night, LP: (TAU * t) / T_END, RING: ring, RA: ringLight, WARM: windowOn, GLOW: spill });
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. Crystal Gem
      if (t < 1.8 || t > SOLID0 - 0.1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        setSharedUniforms(pGem, { ...shared, MK: 0.30, HI: 1.0, SA: shardIce });
        gl.uniform4fv(gl.getUniformLocation(pGem, "SH"), shardsAt(opened));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 3. Frost
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      setSharedUniforms(pFrost, { ...shared, GT: frostReach(t, T_HIT), GI: frostLight, FG: frostTip });
      gl.bindVertexArray(vFrost);
      gl.drawArrays(gl.POINTS, 0, frostPts.length / 4);

      // 4. Solid Ice Petals (back to front)
      const mirror = curve(t, [[3.2, 0.17], [6.2, 0.42], [9.8, 0.42], [12.0, 0.17]]);
      if (t > 0.7 && t < 13.2) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const far = t > BEATS[0] ? totalIceInst : flower.parts.length;
        setSharedUniforms(pIce, { ...shared, A: aurora, LOW: night, RING: ring, TFREE: T_FREE });
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, triTex); gl.uniform1i(gl.getUniformLocation(pIce, "uTriTex"), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, poseTex); gl.uniform1i(gl.getUniformLocation(pIce, "uPoseTex"), 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fieldTex); gl.uniform1i(gl.getUniformLocation(pIce, "uFieldTex"), 2);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, orderTex); gl.uniform1i(gl.getUniformLocation(pIce, "uOrderTex"), 3);
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, partTex); gl.uniform1i(gl.getUniformLocation(pIce, "uPartTex"), 4);

        const sub = orderIdx.subarray(0, far);
        for (const mir of [mirror * 1.15, 0.0]) {
          const zRoot = new Float32Array(far), zWhere = new Float32Array(far);
          for (let i = 0; i < far; i++) {
            zRoot[i] = Math.round(((rootArr[i * 3] - eye[0]) * cw[0] + (rootArr[i * 3 + 1] - eye[1]) * cw[1] + (rootArr[i * 3 + 2] - eye[2]) * cw[2]) * 1000);
            const wy = mir ? -whereArr[i * 3 + 1] : whereArr[i * 3 + 1];
            zWhere[i] = (whereArr[i * 3] - eye[0]) * cw[0] + (wy - eye[1]) * cw[1] + (whereArr[i * 3 + 2] - eye[2]) * cw[2];
          }
          sub.sort((a, b) => (zRoot[b] - zRoot[a]) || (zWhere[b] - zWhere[a]));
          for (let i = 0; i < far; i++) {
            const id = sub[i];
            orderData[i * 4] = idsArr[id * 2]; orderData[i * 4 + 1] = idsArr[id * 2 + 1];
          }
          const rowsUpd = Math.ceil(far / orderW);
          gl.bindTexture(gl.TEXTURE_2D, orderTex);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, orderW, rowsUpd, gl.RGBA, gl.FLOAT, orderData.subarray(0, rowsUpd * orderW * 4));
          gl.uniform1f(gl.getUniformLocation(pIce, "MIR"), mir);
          gl.bindVertexArray(quadVAO);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, iceVerts, far);
        }
      }

      // 5. Grains
      gl.blendFunc(gl.ONE, gl.ONE);
      const dim = curve(t, [[3.9, 1], [6.2, 0.66], [9.8, 0.66], [11.6, 1]]);
      setSharedUniforms(pGrain, { ...shared, RING: ringLight > 0.015 ? ring : -50.0, OPN: opened });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, poseTex); gl.uniform1i(gl.getUniformLocation(pGrain, "uPoseTex"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fieldTex); gl.uniform1i(gl.getUniformLocation(pGrain, "uFieldTex"), 1);
      gl.bindVertexArray(vGrain);
      for (const [mode, on] of [[0, t < 1.7], [1, t > 0.62]]) {
        if (!on) continue;
        for (const mir of [0, mirror]) {
          gl.uniform1i(gl.getUniformLocation(pGrain, "MODE"), mode);
          gl.uniform1f(gl.getUniformLocation(pGrain, "MIR"), mir);
          gl.uniform1f(gl.getUniformLocation(pGrain, "WGT"), dim);
          gl.drawArrays(gl.POINTS, 0, grains.count);
        }
      }
      if (t > BEATS[0] && t < FIELD_END) {
        gl.bindVertexArray(vField);
        let first = 0;
        for (const [num, nPts] of FIELD) {
          const cnt = Math.min(num, field.count - first);
          if (cnt <= 0) break;
          for (const mir of [0, mirror]) {
            gl.uniform1i(gl.getUniformLocation(pGrain, "MODE"), 2);
            gl.uniform1i(gl.getUniformLocation(pGrain, "BASE"), first);
            gl.uniform1f(gl.getUniformLocation(pGrain, "MIR"), mir);
            gl.uniform1f(gl.getUniformLocation(pGrain, "WGT"), grains.count / nPts);
            gl.drawArraysInstanced(gl.POINTS, 0, nPts, cnt);
          }
          first += cnt;
        }
      }

      // 6. Sprites (snowflakes & snowfall)
      const proj = (px, py, pz) => {
        const qx = px - eye[0], qy = py - eye[1], qz = pz - eye[2];
        const z = qx * cw[0] + qy * cw[1] + qz * cw[2];
        return [((qx * cu[0] + qy * cu[1] + qz * cu[2]) / z / (TAN * asp) + 1) * W * 0.5, (1 - (qx * cv[0] + qy * cv[1] + qz * cv[2]) / z / TAN - SHIFT) * H * 0.5, z];
      };
      let spCount = 0;
      const pushSprite = (x, y, sz, rot, r, g, b, al) => {
        if (spCount >= MAX_SPRITES) return;
        const o = spCount * 8;
        spriteData[o] = x; spriteData[o + 1] = y; spriteData[o + 2] = sz; spriteData[o + 3] = rot;
        spriteData[o + 4] = r; spriteData[o + 5] = g; spriteData[o + 6] = b; spriteData[o + 7] = al;
        spCount++;
      };
      for (let i = 0; i < flakes.n; i++) {
        if (t >= flakes.born[i] && t < flakes.land[i]) {
          const age = t - flakes.born[i], fExp = 1.5 * (1 - Math.exp(-age / 0.30));
          const px = flakes.p[i][0] + flakes.drift[i][0] * fExp;
          const py = flakes.p[i][1] + flakes.drift[i][1] * fExp;
          const pz = flakes.p[i][2] + flakes.drift[i][2] * fExp;
          const [sx, sy, sz] = proj(px, py, pz);
          if (sz > 0.5) {
            const x = clip((flakes.land[i] - t) / 0.5, 0, 1);
            pushSprite(sx, sy, (flakes.size[i] * Math.min(age / 0.25, 1) * (0.35 + 0.65 * x) * 5) / sz, flakes.rot[i] + flakes.spin[i] * t, 0.55, 0.88, 1.1, 0.85 * Math.min(1, x + 0.2));
          }
        }
      }
      const aSnow = (TAU * t) / T_END;
      for (let i = 0; i < SNOW; i++) {
        let py = ((snowPos[i * 3 + 1] - (SNOW_TOP * t) / T_END) % SNOW_TOP + SNOW_TOP) % SNOW_TOP;
        const px = snowPos[i * 3] + snowSway[i * 2] * Math.sin(snowTurns[i * 2] * aSnow + snowPh[i * 3]);
        const pz = snowPos[i * 3 + 2] + snowSway[i * 2 + 1] * Math.sin(snowTurns[i * 2 + 1] * aSnow + snowPh[i * 3 + 1]);
        const [sx, sy, sz] = proj(px, py, pz);
        if (sz > 0.7 && sx > -40 && sx < W + 40 && sy > -40 && sy < H + 40) {
          const size = (snowSize[i] * 5) / sz;
          let al = 0.50 * clip((sz - 0.7) / 0.9, 0, 1) * Math.pow(clip(size / 5, 0.10, 1), 1.3);
          al *= clip(py / 0.25, 0, 1) * clip((SNOW_TOP - py) / 0.8, 0, 1);
          if (size > 16) al *= clip(1.5 - size / 60, 0.35, 1);
          pushSprite(sx, sy, Math.min(size, 46), snowPh[i * 3 + 2] + snowSpin[i] * aSnow, 0.45, 0.75, 1.0, al);
        }
      }
      if (spCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bSprite);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, spriteData.subarray(0, spCount * 8));
        gl.useProgram(pSprite);
        gl.uniform2f(gl.getUniformLocation(pSprite, "RES"), W, H);
        gl.bindVertexArray(vSprite);
        gl.drawArrays(gl.POINTS, 0, spCount);
      }
      gl.disable(gl.BLEND);

      // 7. Bloom & Final
      gl.bindVertexArray(quadVAO);
      let srcTex = hdrTex;
      gl.useProgram(pDown);
      for (const m of mip) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.viewport(0, 0, m.w, m.h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(gl.getUniformLocation(pDown, "S"), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = m.tex;
      }
      gl.useProgram(pUp);
      gl.uniform1f(gl.getUniformLocation(pUp, "K"), 0.62);
      for (let i = 5; i >= 0; i--) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, blur[i].fbo);
        gl.viewport(0, 0, blur[i].w, blur[i].h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(gl.getUniformLocation(pUp, "S"), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mip[i].tex); gl.uniform1i(gl.getUniformLocation(pUp, "B"), 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = blur[i].tex;
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hdrTex); gl.uniform1i(gl.getUniformLocation(pFinal, "S"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(gl.getUniformLocation(pFinal, "B"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nameTex); gl.uniform1i(gl.getUniformLocation(pFinal, "uNameTex"), 2);
      gl.uniform1f(gl.getUniformLocation(pFinal, "ASP"), asp);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(clip((grown(t) / 2.2) * 100, 0, 100)),
        lettersCount: grains.count + spCount,
        hudSecondLabel: "crystals",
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
