/*
 * Koi Pond — Faithful WebGL2 Port of koinoxlovesentropy/koi-pond
 * Original work: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy/koi-pond)
 * License: MIT
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-koi-pond",
    name: "Rainy Koi Pond",
    subtitle: "5 swimming koi, stone lanterns, sleeping cat, & glass lotus",
    icon: "lotus",
    uiPalette: "champagne",
    eyebrow: "under the rain & lanterns",
    defaultQuestion: "Will you rest by the rainy koi pond with me?",
    okayLabel: "Watch the koi",
    noLines: [
      "The paper lanterns are drifting across the water...",
      "The ginger cat is waiting on the wooden deck.",
      "Click to watch the koi swim in ASCII light!",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // Exact constants from koi_pond.py
  const TAU = 2 * Math.PI;
  const FPS = 60;
  const BPM = 81.0, LOOP = 24.0;
  const FRAMES = Math.round((LOOP * 60 / BPM) * FPS);
  const T_END = FRAMES / FPS;
  const EYE = [0.0, 13.8, 10.6];
  const AT = [0.0, 0.0, -1.75];
  const BASE_WIDTH = 8.5;
  const PLANT = [-1.75, 0.42, -6.95], SCALE = 0.43, TILT = 0.42;
  const NU = 36, NF = 18;
  const _U = [0, 0.015, 0.05, 0.12, 0.25, 0.40, 0.60, 0.80, 0.92, 1.0];
  const WIDE = [0.004, 0.030, 0.058, 0.088, 0.112, 0.108, 0.076, 0.040, 0.024, 0.016];
  const TALL = [0.004, 0.026, 0.050, 0.080, 0.112, 0.116, 0.088, 0.054, 0.040, 0.044];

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
      normal: (mu = 0, sigma = 1) => {
        const u1 = Math.max(1e-7, rand()), u2 = rand();
        return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
      },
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
  const unit = (v) => { const l = norm3(v) + 1e-9; return [v[0] / l, v[1] / l, v[2] / l]; };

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

  function keys(b, kList) {
    if (b <= kList[0][0]) return kList[0][1];
    for (let i = 0; i < kList.length - 1; i++) {
      const [a, x] = kList[i], [c, y] = kList[i + 1];
      if (b <= c) return x + (y - x) * ease(a, c, b);
    }
    return kList[kList.length - 1][1];
  }

  function downpour(b) {
    const rise = ease(0.5, 6, b), stop = ease(12.5, 15.5, b), again = ease(21.5, 24, b);
    return 0.12 * (1 - stop + again) + 0.88 * (rise - stop);
  }
  function pulse(b) {
    const on = ease(7, 8.5, b) * (1 - ease(15, 16.5, b));
    const k = b % 2;
    const beat = (x) => (x > 0 ? x * Math.exp(1 - x) : 0);
    return on * (beat(5 * k) + 0.6 * beat(5 * k - 2.5));
  }
  function wetness(b, hit, dry) {
    const wet = clip((b - hit) / 2.1, 0, 1);
    const back = clip((b - dry) / 3.2, 0, 1);
    return [back < 1 ? wet : 0, back < 1 ? back : 0];
  }
  function ringNod(b, hit) {
    const k = Math.max(b - hit, 0);
    return -0.16 * Math.exp(-1.9 * k) * Math.sin(7.5 * k);
  }
  function breathe(b) {
    const k = (b / 4) % 1;
    return 2 * (ease(0, 0.36, k) - ease(0.36, 0.82, k)) - 1;
  }
  function slowBlink(b) {
    return ease(15, 16.4, b) - ease(17.5, 18.1, b) + 0.7 * (ease(18.6, 19.4, b) - ease(19.9, 20.9, b));
  }
  function lanternPow(b, i) {
    const t = 14.6 + 0.5 * i;
    return 1 + 0.55 * (ease(t, t + 1.2, b) - ease(19.5, 23, b));
  }
  function acting(b) {
    const K = (arr) => keys(b, arr);
    const hx = K([[14.4, 0], [16.3, -0.035], [19.8, -0.03], [21.9, 0]]);
    const hy = K([[14.4, 0], [14.8, -0.012], [16.3, 0.115], [19.6, 0.10], [20.1, 0.115], [21.9, -0.014], [22.7, 0]]);
    const hr = K([[14.5, 0], [16.4, 0.13], [19.8, 0.11], [21.6, -0.03], [22.6, 0]]);
    const ht = [K([[14.8, 0], [16.4, -0.045], [19.8, -0.04], [21.6, 0]]), K([[14.8, 0], [16.4, 0.02], [19.8, 0.02], [21.6, 0]])];
    const earL = K([[5, 0], [5.08, 0.75], [5.2, -0.10], [5.28, 0.60], [5.5, -0.05], [5.8, 0], [14, 0], [14.3, -0.22], [20.3, -0.14], [21.4, 0]]);
    const earR = (b >= 5 && b <= 5.8) ? 0.12 * earL : K([[14.15, 0], [14.5, 0.28], [20.3, 0.15], [21.5, 0]]);
    const eye = 0.95 * slowBlink(b);
    const peek = K([[14.5, 0], [15, 0.28], [15.3, 0.24]]);
    const tl = K([[5.6, 0], [5.9, 0.10], [6.4, 0], [17, 0], [17.6, 0.13], [18.5, 0.02], [19, 0.08], [19.8, 0]]);
    const pw = K([[21.2, 0], [22, 0.05], [23.2, 0]]);
    const sigh = K([[20.9, 0], [21.6, 1], [22.8, 0]]);
    return {
      hd: [hx, hy], hr, ht, er: [earL, -earR], lk: [-0.8, 0.7], pw, tl,
      ey: [Math.max(eye, peek * (b < 16 ? 1 : 0)), b > 15.5 ? eye : 0],
      breath: breathe(b) * 1.25 + 0.5 * sigh,
    };
  }

  function buildLookAt(eye, at, width, W, H) {
    const f = sub3(at, eye), dist = norm3(f);
    const fn = mul3(f, 1 / dist);
    const r = unit(cross3(fn, [0, 1, 0]));
    const u = cross3(r, fn);
    const V = [
      r[0], u[0], -fn[0], 0,
      r[1], u[1], -fn[1], 0,
      r[2], u[2], -fn[2], 0,
      -dot3(r, eye), -dot3(u, eye), dot3(fn, eye), 1,
    ];
    const sx = (2 * dist) / width, n = 0.1, fa = 100.0;
    const P = [
      sx, 0, 0, 0,
      0, sx * (W / H), 0, 0,
      0, 0, -(fa + n) / (fa - n), -1,
      0, 0, (-2 * fa * n) / (fa - n), 0,
    ];
    const mulMat4 = (A, B) => {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) {
        out[c * 4 + row] = A[row] * B[c * 4] + A[4 + row] * B[c * 4 + 1] + A[8 + row] * B[c * 4 + 2] + A[12 + row] * B[c * 4 + 3];
      }
      return out;
    };
    return { vp: mulMat4(P, V), mulMat4 };
  }

  function invertMat4(m) {
    const inv = new Float32Array(16);
    inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
    inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
    inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
    inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
    inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
    inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
    inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
    inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
    inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
    inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
    inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
    inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
    inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
    inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
    inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
    inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];
    const det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12] || 1;
    for (let i = 0; i < 16; i++) inv[i] /= det;
    return inv;
  }

  function buildGlyphAtlas(cell) {
    const c = document.createElement("canvas");
    c.width = cell * 6;
    c.height = cell * 3;
    const ctx = c.getContext("2d");
    const rows = [
      { chars: ["-", "/", "|", "\\", " ", " "], bold: false },
      { chars: ["-", "/", "|", "\\", " ", " "], bold: true },
      { chars: [" ", ".", ":", "+", "*", "#"], bold: true },
    ];
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let r = 0; r < 3; r++) {
      const sz = Math.round(cell * 1.15);
      ctx.font = `${rows[r].bold ? "700" : "400"} ${sz}px Consolas, "Courier New", monospace`;
      for (let col = 0; col < 6; col++) {
        const ch = rows[r].chars[col];
        if (ch !== " ") {
          ctx.fillText(ch, (col + 0.5) * cell, (r + 0.52) * cell);
        }
      }
    }
    return c;
  }

  // ---- Koi Mesh Builder
  function curveCR(pts, nOut) {
    const p = [sub3(mul3(pts[0], 2), pts[1]), ...pts, sub3(mul3(pts[pts.length - 1], 2), pts[pts.length - 2])];
    const q = [];
    for (let i = 0; i < p.length - 3; i++) {
      const a = p[i], b = p[i + 1], c = p[i + 2], d = p[i + 3];
      for (let k = 0; k < 120; k++) {
        const t = k / 120, t2 = t * t, t3 = t2 * t;
        q.push([
          0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
          0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3),
          0.5 * (2 * b[2] + (c[2] - a[2]) * t + (2 * a[2] - 5 * b[2] + 4 * c[2] - d[2]) * t2 + (3 * b[2] - a[2] - 3 * c[2] + d[2]) * t3),
        ]);
      }
    }
    const s = new Float64Array(q.length);
    for (let i = 1; i < q.length; i++) s[i] = s[i - 1] + norm3(sub3(q[i], q[i - 1]));
    const total = s[q.length - 1], out = [];
    const qx = q.map((v) => v[0]), qy = q.map((v) => v[1]), qz = q.map((v) => v[2]);
    for (let i = 0; i < nOut; i++) {
      const g = (total * i) / (nOut - 1);
      out.push([interp1D(g, s, qx), interp1D(g, s, qy), interp1D(g, s, qz)]);
    }
    return out;
  }

  function stripIdx(nu, nv) {
    const idx = new Uint32Array((nu - 1) * (nv - 1) * 6);
    let p = 0;
    for (let i = 0; i < nu - 1; i++) {
      for (let j = 0; j < nv - 1; j++) {
        const a = i * nv + j, b = (i + 1) * nv + j, c = (i + 1) * nv + (j + 1), d = i * nv + (j + 1);
        idx[p++] = a; idx[p++] = b; idx[p++] = c;
        idx[p++] = a; idx[p++] = c; idx[p++] = d;
      }
    }
    return idx;
  }

  class Koi {
    constructor(coat, size, pts, depth, beats, start, way = 1, lazy = 0.02, rise = null) {
      let p = pts.map(([x, z]) => [x, depth, z]);
      if (way < 0) p = p.slice().reverse();
      const wrap = [...p.slice(-3), ...p, ...p.slice(0, 3)];
      const q = curveCR(wrap, 2000);
      let i0 = 0, d0 = 1e9, j0 = 1000, d1 = 1e9;
      for (let k = 0; k < 1000; k++) { const d = norm3(sub3(q[k], p[0])); if (d < d0) { d0 = d; i0 = k; } }
      for (let k = 1000; k < 2000; k++) { const d = norm3(sub3(q[k], p[0])); if (d < d1) { d1 = d; j0 = k; } }
      this.path = q.slice(i0, j0 + 1);
      this.path[this.path.length - 1] = this.path[0].slice();
      this.far = 0;
      for (let i = 1; i < this.path.length; i++) this.far += norm3(sub3(this.path[i], this.path[i - 1]));
      this.gPath = this.path.map((_, i) => i / (this.path.length - 1));
      this.px = this.path.map((v) => v[0]); this.py = this.path.map((v) => v[1]); this.pz = this.path.map((v) => v[2]);
      this.coat = coat; this.size = size; this.beats = beats; this.start = start; this.lazy = lazy;
      this.peak = rise || 0;
      this.lift = rise !== null ? -0.12 - depth : 0;
    }

    spine(b, uArr) {
      const t = b / LOOP + this.start;
      const gl = t + this.lazy * Math.sin(4 * Math.PI * t);
      const speed = 1 + this.lazy * Math.cos(4 * Math.PI * t) * 4 * Math.PI;
      const a = (((b - this.peak + 12) % 24) + 24) % 24 - 12;
      const liftAmp = this.lift * Math.exp(-Math.pow(a / 0.9, 2));
      const c = uArr.map((u) => {
        const d = (((gl - (u * this.size) / this.far) % 1) + 1) % 1;
        return [
          interp1D(d, this.gPath, this.px),
          interp1D(d, this.gPath, this.py) + liftAmp * clip(1 - 1.1 * u, 0, 1),
          interp1D(d, this.gPath, this.pz),
        ];
      });
      const out = [];
      for (let i = 0; i < uArr.length; i++) {
        const prev = c[Math.max(0, i - 1)], next = c[Math.min(uArr.length - 1, i + 1)];
        const fwd = unit(sub3(prev, next));
        const side = unit(cross3(fwd, [0, 1, 0]));
        const u = uArr[i];
        const sway = this.size * (0.008 + 0.075 * u * u) * (0.70 + 0.30 * speed * speed) * Math.sin(TAU * (b / this.beats - u));
        out.push(add3(c[i], mul3(side, sway)));
      }
      return out;
    }

    mesh(b) {
      const L = this.size, nS = 64;
      const u = Array.from({ length: nS }, (_, i) => (1.45 * i) / (nS - 1));
      const c = this.spine(b, u);
      const T = [], S = [], U = [];
      for (let i = 0; i < nS; i++) {
        const prev = c[Math.max(0, i - 1)], next = c[Math.min(nS - 1, i + 1)];
        const t = unit(sub3(prev, next)), s = unit(cross3(t, [0, 0.45, 0.9])), uu = cross3(s, t);
        T.push(t); S.push(s); U.push(uu);
      }
      const at = (arr, x) => {
        const f = clip(x / 1.45, 0, 1) * (nS - 1);
        const i = Math.min(nS - 2, Math.floor(f)), fr = f - i;
        return [arr[i][0] * (1 - fr) + arr[i + 1][0] * fr, arr[i][1] * (1 - fr) + arr[i + 1][1] * fr, arr[i][2] * (1 - fr) + arr[i + 1][2] * fr];
      };

      const body = new Float32Array(NU * NF * 13);
      let bp = 0;
      for (let i = 0; i < NU; i++) {
        const ub = Math.pow(i / (NU - 1), 1.15);
        const cb = at(c, ub), tb = at(T, ub), sb = at(S, ub), vb = at(U, ub);
        const w = interp1D(ub, _U, WIDE) * L, h = interp1D(ub, _U, TALL) * L;
        for (let j = 0; j < NF; j++) {
          const f = (TAU * j) / (NF - 1), cf = Math.cos(f), sf = Math.sin(f);
          const p = add3(cb, add3(mul3(sb, w * cf), mul3(vb, h * sf)));
          const n = unit(add3(mul3(sb, cf / (w + 1e-4)), mul3(vb, sf / (h + 1e-4))));
          body.set([p[0], p[1], p[2], n[0], n[1], n[2], tb[0], tb[1], tb[2], ub, f, 0, this.coat], bp);
          bp += 13;
        }
      }

      const packFin = (grid, nr, na, rArr, aArr, kind) => {
        const out = new Float32Array(nr * na * 13);
        let fp = 0;
        for (let i = 0; i < nr; i++) {
          for (let j = 0; j < na; j++) {
            const p = grid[i * na + j];
            const gr = sub3(grid[Math.min(nr - 1, i + 1) * na + j], grid[Math.max(0, i - 1) * na + j]);
            const ga = sub3(grid[i * na + Math.min(na - 1, j + 1)], grid[i * na + Math.max(0, j - 1)]);
            const n = unit(cross3(gr, ga)), d = unit(gr);
            out.set([p[0], p[1], p[2], n[0], n[1], n[2], d[0], d[1], d[2], rArr[i], aArr[j], kind, this.coat], fp);
            fp += 13;
          }
        }
        return { verts: out, nu: nr, nv: na };
      };

      const fins = [], ph = (TAU * b) / this.beats;
      const rArr = Array.from({ length: 12 }, (_, i) => i / 11);
      // Tail
      const aTail = Array.from({ length: 15 }, (_, i) => -1 + (2 * i) / 14);
      const tailGrid = [];
      for (let i = 0; i < 12; i++) {
        for (let j = 0; j < 15; j++) {
          const ln = 0.23 + 0.17 * Math.pow(Math.abs(aTail[j]), 1.4);
          const q = 1 + rArr[i] * ln;
          const op = (0.045 + 0.62 * rArr[i] * ln) * aTail[j] * L;
          const cq = at(c, q), sq = at(S, q), uq = at(U, q);
          tailGrid.push(add3(cq, mul3(add3(mul3(uq, 0.62), mul3(sq, 0.78)), op)));
        }
      }
      fins.push(packFin(tailGrid, 12, 15, rArr, aTail.map((v) => v * 0.5 + 0.5), 1.0));

      // Pectoral & pelvic
      const aPec = Array.from({ length: 11 }, (_, i) => i / 10);
      for (const [x, ln, spread, beatMul] of [[0.22, 0.24, 0.95, 1.0], [0.56, 0.13, 0.7, 0.5]]) {
        for (const e of [-1, 1]) {
          const flap = 0.22 * Math.sin(ph * 0.5 + (e > 0 ? 0 : 0.7)) * beatMul;
          const c0 = at(c, x), t0 = at(T, x), s0 = at(S, x), u0 = at(U, x);
          const root = sub3(add3(c0, mul3(s0, e * interp1D(x, _U, WIDE) * L * 0.82)), mul3(u0, 0.02 * L));
          const pGrid = [];
          for (let i = 0; i < 12; i++) {
            const rr = rArr[i], rp = Math.pow(rr, 0.9);
            for (let j = 0; j < 11; j++) {
              const aa = aPec[j], th = 0.42 + spread * aa + flap, rl = ln * (1 - 0.42 * Math.pow(aa, 1.5));
              const way = sub3(mul3(s0, e * Math.cos(th)), mul3(t0, Math.sin(th)));
              const pt = add3(add3(sub3(root, mul3(t0, 0.05 * L * aa * (1 - rr))), mul3(way, rp * rl * L)), mul3(u0, 0.05 * L * Math.sin(rr * 2.6 + flap * 3) * rr));
              pGrid.push(pt);
            }
          }
          fins.push(packFin(pGrid, 12, 11, rArr, aPec, 0.9));
        }
      }

      // Dorsal
      const aDor = Array.from({ length: 13 }, (_, i) => i / 12);
      const dorGrid = [];
      for (let i = 0; i < 12; i++) {
        const rr = rArr[i];
        for (let j = 0; j < 13; j++) {
          const aa = aDor[j], x = 0.34 + 0.30 * aa;
          const hh = 0.085 * Math.pow(Math.sin(Math.PI * clip(aa * 0.88 + 0.12, 0, 1)), 0.6);
          const q = x + rr * 0.07;
          const pt = add3(add3(at(c, q), mul3(at(U, q), (interp1D(x, _U, TALL) * 0.9 + rr * hh) * L)), mul3(at(S, q), 0.035 * L * rr * Math.sin(ph + aa * 3)));
          dorGrid.push(pt);
        }
      }
      fins.push(packFin(dorGrid, 12, 13, rArr, aDor, 0.8));
      return { body, fins };
    }
  }

  // ---- Flower on the Bank
  function buildFlower(eyeF) {
    const HEADS = [
      [[-0.35, 1.55, 0.9], [-0.10, 0.42, 1.0], 1.42, 0.34, 0.2],
      [[1.62, 2.35, -0.1], [0.50, 0.55, 0.8], 1.12, 0.42, 0.9],
      [[-1.95, 2.75, -0.5], [-0.55, 0.62, 0.65], 1.06, 0.46, 0.5],
      [[1.55, 0.42, 0.35], [0.55, 0.10, 0.95], 1.02, 0.40, 1.3],
      [[0.15, 3.55, -0.9], [0.05, 0.85, 0.55], 0.98, 0.52, 0.1],
      [[-2.15, 0.55, -0.1], [-0.75, 0.18, 0.75], 0.94, 0.50, 0.7],
    ];
    const BUDS = [
      [[-0.95, 4.35, -1.0], [-0.2, 1.0, 0.2], 0.50],
      [[1.25, 3.95, -1.2], [0.35, 1.0, 0.1], 0.46],
      [[2.55, 1.45, -0.6], [0.9, 0.55, 0.2], 0.44],
    ];
    const LEAVES = [
      [[-2.0, -2.35, 0.2], [-0.16, 0.80, 0.62], 2.15, 0.86, 2.4],
      [[2.15, -2.75, 0.0], [0.22, 0.84, 0.55], 2.05, 0.74, 0.8],
      [[0.1, -4.3, 0.9], [0.05, 0.80, 0.62], 2.1, 0.60, 1.6],
    ];
    const leaves = new Float32Array(LEAVES.length * 10);
    LEAVES.forEach(([p, n, r, li, a], i) => leaves.set([...p, ...unit(n), a, r, li, i * 1.7], i * 10));

    const tubes = [];
    const rngT = createRng(4), green = [0.13, 0.25, 0.11], gold = [1.0, 0.62, 0.16], node = [-0.1, -0.35, -0.5];
    const addTube = (a, m, b, col, kind, r0, r1) => tubes.push(...a, ...m, ...b, ...col, kind, r0, r1);
    addTube([0.1, -5.6, -0.2], [0.25, -2.6, -0.6], node, green, 1, 0.13, 0.09);
    for (const [p, n] of [...HEADS, ...BUDS]) {
      const nu = unit(n), mid = mul3(add3(node, p), 0.5);
      addTube(node, [mid[0], mid[1] + 0.35, mid[2] - 0.45], sub3(p, mul3(nu, 0.04)), green, 1, 0.065, 0.042);
    }
    for (const [p, n, L] of HEADS) {
      const nu = unit(n), a = unit(cross3(nu, [0.13, 0.2, 1.0])), b = cross3(nu, a);
      addTube(sub3(p, mul3(nu, 0.02)), add3(p, mul3(nu, 0.1 * L)), add3(p, mul3(nu, 0.27 * L)), [0.34, 0.50, 0.16], 2, 0.105 * L, 0);
      for (let i = 0; i < 6; i++) {
        const th = (i * Math.PI) / 3 + 0.52 + rngT.normal(0, 0.07);
        const d = add3(mul3(a, Math.cos(th)), mul3(b, Math.sin(th)));
        const e = add3(add3(p, mul3(nu, (0.27 + rngT.normal(0, 0.015)) * L)), mul3(d, 0.23 * L));
        addTube(p, add3(add3(p, mul3(nu, 0.16 * L)), mul3(d, 0.06 * L)), e, [0.75, 0.74, 0.42], 1, 0.020 * L, 0.014 * L);
        const ax = unit(add3(nu, mul3(d, 0.5)));
        addTube(sub3(e, mul3(ax, 0.075 * L)), e, add3(e, mul3(ax, 0.085 * L)), gold, 2, 0.040 * L, 0);
      }
    }

    const petalsRaw = [];
    HEADS.forEach(([p, n, L, opening, roll], i) => {
      const rng = createRng(i + 20), nu = unit(n);
      for (let k = 0; k < 6; k++) {
        const inner = k % 2;
        petalsRaw.push([
          ...add3(p, mul3(nu, 0.03 * inner)), ...nu,
          roll + (k * Math.PI) / 3 + rng.normal(0, 0.06), L * rng.uniform(0.93, 1.05),
          opening + 0.10 * inner + rng.normal(0, 0.06), i * 7 + k,
          0, rng.uniform(0.43, 0.49), 0.42 + rng.normal(0, 0.12), p[2] > -0.3 ? 1.0 : 0.82,
        ]);
      }
    });
    BUDS.forEach(([p, n, L], i) => {
      const nu = unit(n);
      for (let k = 0; k < 5; k++) {
        petalsRaw.push([...p, ...nu, k * 1.257, L, 1.42, 90 + i * 7 + k, 0, 0.52, -0.22, 0.72]);
      }
    });
    petalsRaw.sort((a, b) => {
      const dist = (r) => {
        const U = r.slice(3, 6), T = unit(cross3(U, [0.13, 0.2, 1])), B = cross3(U, T);
        const D = add3(mul3(T, Math.cos(r[6])), mul3(B, Math.sin(r[6])));
        const mid = add3(add3(r.slice(0, 3), mul3(U, 0.2)), mul3(D, r[7] * 0.5));
        return norm3(sub3(mid, eyeF));
      };
      return dist(b) - dist(a);
    });

    const rngS = createRng(8), order = [0, 2.2, 3.2, 1.7, 4.0, 2.8, 4.6];
    const hit = petalsRaw.map((a) => {
      const head = a[9] >= 90 ? 6 : Math.floor(a[9] / 7), k = Math.floor(a[9]) % 7;
      return order[head] + (head === 0 ? k * 0.62 : rngS.uniform(0, 1.7));
    });
    const dry = petalsRaw.map((a) => {
      const head = a[9] >= 90 ? 6 : Math.floor(a[9] / 7);
      return 16.6 + rngS.uniform(0, 2.2) + 0.36 * head + 0.6;
    });
    // First drop on highest tip of main head
    let topIdx = 0, topY = -1e9, firstIdx = 0, firstHit = 1e9;
    petalsRaw.forEach((a, idx) => {
      const head = a[9] >= 90 ? 6 : Math.floor(a[9] / 7);
      if (head !== 0) return;
      const U = a.slice(3, 6), T = unit(cross3(U, [0.13, 0.2, 1])), D = add3(mul3(T, Math.cos(a[6])), mul3(cross3(U, T), Math.sin(a[6])));
      const s = 0.86, ph = a[8] - a[12] * s;
      const tipY = a[1] + D[1] * (a[7] * s * Math.cos(ph)) + U[1] * (a[7] * s * Math.sin(ph) + 0.05);
      if (tipY > topY) { topY = tipY; topIdx = idx; }
      if (hit[idx] < firstHit) { firstHit = hit[idx]; firstIdx = idx; }
    });
    [hit[topIdx], hit[firstIdx]] = [hit[firstIdx], hit[topIdx]];
    hit[topIdx] = 0;
    const hitShift = hit.map((v) => v + 4.5);

    const stateBuf = new Float32Array(petalsRaw.length * 16);
    function state(b) {
      for (let i = 0; i < petalsRaw.length; i++) {
        const a = petalsRaw[i];
        const [w, d] = wetness(b, hitShift[i], dry[i]);
        const op = a[8] + ringNod(b, hitShift[i]) + ringNod(b + LOOP, hitShift[i]);
        const li = a[13] * (1 + 0.9 * w * (1 - d) + 0.5 * pulse(b));
        stateBuf.set([a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], op, a[9], w, a[11], a[12], li, d, 0], i * 16);
      }
      return stateBuf;
    }

    return { leaves, nLeaves: LEAVES.length, tubes: new Float32Array(tubes), nTubes: tubes.length / 14, nPetals: petalsRaw.length, state };
  }

  function makeGrid(nu, nv) {
    const out = new Float32Array((nu - 1) * (nv - 1) * 12);
    let p = 0;
    for (let i = 0; i < nu - 1; i++) {
      const u0 = i / (nu - 1), u1 = (i + 1) / (nu - 1);
      for (let j = 0; j < nv - 1; j++) {
        const v0 = -1 + (2 * j) / (nv - 1), v1 = -1 + (2 * (j + 1)) / (nv - 1);
        out[p++] = u0; out[p++] = v0; out[p++] = u1; out[p++] = v0; out[p++] = u1; out[p++] = v1;
        out[p++] = u0; out[p++] = v0; out[p++] = u1; out[p++] = v1; out[p++] = u0; out[p++] = v1;
      }
    }
    return out;
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: true, preserveDrawingBuffer: false, powerPreference: "high-performance",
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
    const CELL = Math.max(4, Math.round((8 * Math.min(W, H)) / 1080));
    const WIDTH = BASE_WIDTH * Math.min(1.9, Math.max(1.0, asp / (9 / 16)));

    const { vp, mulMat4 } = buildLookAt(EYE, AT, WIDTH, W, H);
    const ivp = invertMat4(vp);
    const cs = Math.cos(TILT), sn = Math.sin(TILT);
    const A = new Float32Array([
      SCALE, 0, 0, 0,
      0, SCALE * cs, -SCALE * sn, 0,
      0, SCALE * sn, SCALE * cs, 0,
      PLANT[0] - SCALE * (0.1),
      PLANT[1] - SCALE * (cs * -5.4 + sn * -0.2),
      PLANT[2] - SCALE * (-sn * -5.4 + cs * -0.2),
      1,
    ]);
    const vpf = mulMat4(vp, A);
    const invA = invertMat4(A);
    const eyef = [
      invA[0] * EYE[0] + invA[4] * EYE[1] + invA[8] * EYE[2] + invA[12],
      invA[1] * EYE[0] + invA[5] * EYE[1] + invA[9] * EYE[2] + invA[13],
      invA[2] * EYE[0] + invA[6] * EYE[1] + invA[10] * EYE[2] + invA[14],
    ];
    const flower = buildFlower(eyef);

    const COMMON = `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float sm(float a,float b,float x){ return smoothstep(a,b,x); }
vec2 dir2(vec2 d){ float l=length(d); if(l<1e-9)return vec2(0); d/=l; return vec2(d.x*d.x-d.y*d.y,2.*d.x*d.y); }`;

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(0,0), vec2(1,0), vec2(0,1), vec2(1,1));
out vec2 uv;
void main(){ vec2 p = POS[gl_VertexID]; uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

    const BLUR_FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 d; uniform float th;
void main(){
 vec3 s=vec3(0); float w=0.;
 for(int i=-10;i<=10;i++){ float g=exp(-float(i*i)/44.);
  vec3 c=texture(src,uv+d*float(i)).rgb; float m=max(c.r,max(c.g,c.b));
  c=c*max(m-th,0.)/max(m,1e-4); s+=c*g; w+=g; }
 o=vec4(s/w,1); }`;

    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D col, ori, blm, atlas, uNameTex; uniform vec2 R; uniform float C, BG, GAIN, BLOOM, EXPO, HI, uHueShift;
${COMMON}
vec3 hueShift(vec3 c, float hs) {
  const vec3 k = vec3(0.57735);
  float cs = cos(hs);
  return c * cs + cross(k, c) * sin(hs) + k * dot(k, c) * (1.0 - cs);
}
void main(){
 vec2 px=uv*R; vec2 c=floor(px/C); vec2 f=fract(px/C);
 vec3 cc=vec3(0); vec3 d=vec3(0);
 for(int j=0;j<4;j++)for(int i=0;i<4;i++){ vec2 q=(c+(vec2(i,j)+.5)/4.)*C/R;
  cc+=texture(col,q).rgb; d+=texture(ori,q).rgb; }
 cc/=16.; d/=16.;
 float str=length(d.xy); float den=clamp(d.z,0.,1.);
 float row,colm;
 if(str>.30 && den>.14){ float a=atan(d.y,d.x)*.5; colm=mod(floor(a/3.14159265*4.+.5),4.); row=den>.58?1.:0.; }
 else { colm=floor(clamp(den,0.,.999)*6.); row=2.; }
 float g=texture(atlas,(vec2(colm,row)+vec2(f.x,1.-f.y))/vec2(6.,3.)).r;
 vec3 hi=texture(col,uv).rgb;
 vec3 base=mix(cc,hi,HI);
 vec3 x=base*(BG+GAIN*g)+texture(blm,uv).rgb*BLOOM;
 float asp = R.x / R.y;
 vec2 nmUv = vec2((uv.x - 0.5) / (asp > 1.1 ? 0.34 : 0.58) + 0.5, (uv.y - 0.87) / 0.14 + 0.5);
 if (nmUv.x > 0.0 && nmUv.x < 1.0 && nmUv.y > 0.0 && nmUv.y < 1.0) {
   vec3 nc = texture(uNameTex, nmUv).rgb;
   float nv = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
   x += vec3(1.0, 0.72, 0.34) * nv * 0.65;
 }
 x=1.-exp(-x*EXPO);
 if (abs(uHueShift) > 0.01) x = max(hueShift(x, uHueShift), 0.0);
 x=pow(clamp(x,0.,1.),vec3(1./2.2));
 x+=(h21(px+.5)-.5)/170.;
 o=vec4(x,1);
}`;

    const WORLD = `
uniform vec4 boat[3]; uniform vec4 ev[6]; uniform float lp, rain, dusk, breath; uniform vec3 eye; uniform vec4 lamps;
const vec3 LAN=vec3(2.05,2.15,-7.5);
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float ell3(vec3 p,vec3 r){ float k=length(p/r); return (k-1.)*min(r.x,min(r.y,r.z))*.9; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float ground(vec2 q){
 float t=-6.1+.45*sin(q.x*.8+1.)+.25*sin(q.x*1.9)-q.y; t=max(t,-(q.x+4.55+.35*sin(q.y*.9)));
 t=max(t,q.x-4.75-.35*sin(q.y*.8+2.));
 return -.9+1.35*sm(-.7,1.1,t)+.5*sm(2.,7.,t)+.16*(fbm(q*1.1)-.5); }
float stone(vec3 p,vec2 c,vec3 r,float s){ p.xz-=c; p.xz*=rot(s*2.); return ell3(p+.05*sin(p.zxy*4.+s*9.),r); }
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 p){
 vec2 r=vec2((p.y-ground(p.xz))*.62,1.);
 if(p.z<-8.6){ float b=1e3; for(int i=0;i<6;i++){ float f=float(i); vec3 c=vec3(-6.5+2.6*f+.6*sin(f*3.),.7,-11.2-1.3*h11(f+2.));
   b=min(b,length((p-c)*vec3(1.,1.15,1.))-1.35-.35*h11(f)); }
  r=U(r,vec2((b+.22*sin(p.x*5.)*sin(p.y*6.)*sin(p.z*5.))*.6,7.)); }
 float st=1e3;
 if(p.y<1.1){ st=min(st,max(stone(p,vec2(2.85,.55),vec3(.84,.34,.66),.3),p.y-.17));
  st=min(st,max(stone(p,vec2(3.2,-1.45),vec3(.78,.32,.62),.9),p.y-.14));
  st=min(st,max(stone(p,vec2(2.75,-3.45),vec3(.74,.34,.60),1.7),p.y-.18));
  st=min(st,max(stone(p,vec2(3.2,-5.2),vec3(.66,.32,.54),2.2),p.y-.15));
  st=min(st,stone(p,vec2(-4.3,-5.2),vec3(.85,.62,.7),1.1)); st=min(st,stone(p,vec2(-3.1,-6.15),vec3(.6,.40,.5),2.));
  st=min(st,stone(p,vec2(.55,-6.2),vec3(.72,.42,.5),.5));
  st=min(st,stone(p,vec2(4.65,-3.3),vec3(.6,.5,.75),.2)); st=min(st,stone(p,vec2(-4.45,-.9),vec3(.55,.5,.85),1.9));
  st=min(st,stone(p,vec2(4.6,1.6),vec3(.55,.55,.7),2.6)); }
 vec3 q=p-vec3(LAN.x,.45,LAN.z); if(dot(q.xz,q.xz)>=3.) r=U(r,vec2(length(q.xz)-1.5,2.)); else { q.xz*=rot(.06);
  float l=box(q-vec3(0,.12,0),vec3(.62,.16,.62),.06); l=min(l,max(length(q.xz)-.20-.06*sm(.5,.2,q.y),abs(q.y-.70)-.6));
  l=min(l,box(q-vec3(0,1.32,0),vec3(.50,.10,.50),.04));
  float ch=box(q-vec3(0,1.72,0),vec3(.40,.34,.40),.03);
  float wi=min(box(q-vec3(0,1.72,0),vec3(.29,.28,.6),.02),box(q-vec3(0,1.72,0),vec3(.6,.28,.29),.02));
  r=U(r,vec2(box(q-vec3(0,1.72,0),vec3(.36,.31,.36),.02),3.)); l=min(l,max(ch,-wi));
  float k=q.y-2.06; float roof=max(max(abs(q.x),abs(q.z))-mix(.56,.10,clamp(k/.36,0.,1.))-.03*sm(.1,0.,k),max(-k,k-.36))*.7;
  l=min(l,roof); l=min(l,length(q-vec3(0,2.50,0))-.11); st=min(st,l); }
 r=U(r,vec2(st,2.));
 for(int i=0;i<3;i++){ vec3 b=p-vec3(boat[i].x,boat[i].w,boat[i].y); if(dot(b,b)>=1.2) r=U(r,vec2(length(b)-.92,4.)); else {
   b.xz*=rot(boat[i].z); vec2 ab=abs(b.xz); r=U(r,vec2(box(b-vec3(0,.71,0),vec3(.27,.035,.27),.02),4.));
   r=U(r,vec2(box(vec3(ab.x-.215,b.y-.36,ab.y-.215),vec3(.028,.33,.028),.01),4.));
   r=U(r,vec2(box(b-vec3(0,.03,0),vec3(.36,.05,.36),.03),4.)); r=U(r,vec2(box(b-vec3(0,.36,0),vec3(.21,.31,.21),.03),3.)); } }
 if(p.z>2.6){ r=U(r,vec2(box(p-vec3(0,.28,6.4),vec3(14.,.14,3.2),.04),4.)); }
 return r; }
vec3 nrm(vec3 p){
 vec2 e=vec2(.004,0.);
 return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
vec3 skyc(){ float b=lp*24.; vec3 A=vec3(.56,.27,.22),B=vec3(.17,.17,.30),C=vec3(.030,.105,.25),D=vec3(.26,.24,.37);
 vec3 c=mix(A,B,sm(2.,6.,b)); c=mix(c,C,sm(6.,10.,b)); c=mix(c,D,sm(13.,17.,b)); return mix(c,A,sm(19.,23.5,b)); }
vec3 lit(vec3 p,vec3 n,float wrap){ vec3 s=skyc()*(.30+.55*max(0.,.5+.5*n.y))*1.15; vec3 w=vec3(1.,.50,.17);
 vec3 d=LAN+vec3(0,-.1,.7)-p; float r2=dot(d,d); s+=w*7.6*lamps.w*max(0.,(dot(n,d)/sqrt(r2)+wrap)/(1.+wrap))/(1.2+r2);
 for(int i=0;i<3;i++){ d=vec3(boat[i].x,.55,boat[i].y)-p; r2=dot(d,d);
  s+=w*3.0*lamps[i]*max(0.,(dot(n,d)/sqrt(r2)+wrap)/(1.+wrap))/(.5+r2); }
 d=vec3(-4.2,2.6,6.2)-p; r2=dot(d,d); s+=vec3(1.,.55,.24)*4.6*max(0.,(dot(n,d)/sqrt(r2)+wrap)/(1.+wrap))/(1.5+r2); return s; }`;

    const BED_FS = `#version 300 es
precision highp float;
in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform mat4 iVP;
${COMMON}
${WORLD}
void main(){ vec4 a=iVP*vec4(uv*2.-1.,1,1); vec3 rd=normalize(a.xyz/a.w-eye); vec3 p=eye+rd*((-1.35-eye.y)/rd.y); vec2 q=p.xz;
 vec2 g=q*2.1,i=floor(g),f=fract(g); float m=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 c=vec2(float(x),float(y))+.15+.7*h22(i+vec2(float(x),float(y)))-f; float k=length(c*vec2(1.,1.2))/(.55+.45*h21(i+vec2(float(x),float(y))+7.)); if(k<m){ m=k;
   id=h21(i+vec2(float(x),float(y))+3.); } }
 float peb=sm(.85,.35,m);
 vec3 c=mix(vec3(.010,.022,.040),vec3(.040,.075,.095)*(.6+.9*id),peb*(.35+.65*sm(.35,.65,fbm(q*.45+3.))));
 c=mix(c,vec3(.020,.070,.055),sm(.50,.68,fbm(q*.8+9.))*.7); c*=.55+.9*lit(vec3(q.x,-.3,q.y),vec3(0,1,0),.4);
 o=vec4(c,1); d=vec4(0,0,.10+.16*peb,1); }`;

    const SCENE_FS = `#version 300 es
precision highp float;
in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform mat4 iVP, VP; uniform sampler2D uw, uwo; uniform vec2 R;
${COMMON}
${WORLD}
vec2 scr(vec3 p,vec3 v){ vec4 a=VP*vec4(p,1),b=VP*vec4(p+v*.02,1); return (b.xy/b.w-a.xy/a.w)*R; }
vec3 surf(vec2 q){ float t=6.2831853*lp; vec2 g=vec2(0);
 g+=vec2(1.,.4)*.020*cos(q.x*1.3+q.y*.6+3.*t)+vec2(-.5,1.)*.018*cos(-q.x*.9+q.y*2.1-5.*t+1.)+vec2(.8,1.)*.012*cos(q.x*3.1+q.y*3.7+8.*t)+vec2(-1.,.3)*.010*cos(q.x*5.3-q.y*2.+11.*t);
 float hi=0.; vec2 c=q*.95,i=floor(c); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 n=i+vec2(float(x),float(y));
  float ph=lp*13.+h21(n+.5)*13.; float k=mod(floor(ph),13.); float a=fract(ph);
  float on=sm(0.,.10,.80*rain-h21(n*1.3+k*7.1))*sm(0.,.10,a); if(on>0.){ vec2 v=c-(n+.2+.6*h22(n+k*3.7)); float r=length(v);
   float w=(r-a*(.45+.35*h21(n+k)))/.055; float e=exp(-w*w)*(1.-a)*(1.-a)*on; g+=v/(r+.01)*e*.20*sign(w+.001); hi+=e; } }
 for(int j=0;j<6;j++){ if(ev[j].w<=0.)continue; vec2 v=q-ev[j].xy; float r=length(v); for(int k=0;k<3;k++){
   float w=(r-ev[j].z*.85+float(k)*.26)/.085; float e=exp(-w*w)*ev[j].w*(1.-.28*float(k))*step(float(k)*.26,ev[j].z*.85);
   g+=v/(r+.01)*e*.34*sign(w+.001); hi+=e; } }
 return vec3(g,hi); }
void main(){
 vec4 a=iVP*vec4(uv*2.-1.,1,1); vec3 rd=normalize(a.xyz/a.w-eye); float tw=-eye.y/rd.y; float t=(5.2-eye.y)/rd.y; vec2 m=vec2(0);
 bool hit=false;
 for(int i=0;i<90;i++){ m=map(eye+rd*t); if(m.x<.0025*t*.35){ hit=true; break; } t+=m.x; if(t>tw)break; } if(t>tw)hit=false;
 vec3 p,c; float den=.2,st=0.; vec2 dr=vec2(1,0);
 if(hit){ p=eye+rd*t; vec3 n=nrm(p); float ao=clamp(.35+.65*map(p+n*.16).x/.16,0.,1.)*clamp(.45+.55*map(p+n*.5).x/.5,0.,1.);
  int k=int(m.y+.5); vec3 l=lit(p,n,.25)*ao; vec3 alb; vec3 tg=normalize(cross(n,rd)+1e-5); float q=fbm(p.xz*3.+p.y);
  if(k==1){ float tuft=vn(vec2(p.x*9.,p.z*3.)); alb=mix(vec3(.016,.040,.026),vec3(.050,.125,.055),tuft)*(.5+q);
   alb=mix(alb,vec3(.10,.075,.055),sm(.16,-.02,p.y)*.8); tg=vec3(.25*sin(p.x*3.+p.z*2.),1.,0.); den=.20+.45*tuft;
   st=.8*step(.42,tuft); c=alb*l*1.5; c*=sm(-15.,-8.5,p.z)*.9+.1; }
  else if(k==2){ alb=mix(vec3(.16,.165,.18),vec3(.30,.29,.28),q);
   alb=mix(alb,vec3(.10,.17,.08),sm(.52,.70,fbm(p.xz*1.7+4.))*sm(.2,.8,n.y)*.9);
   float wt=sm(.10,.0,p.y)*step(p.z,2.9)*step(-6.8,p.z);
   alb=mix(alb*(.75+.5*h11(floor(p.x*.9)+floor(p.z*.55)*7.)),vec3(.035,.040,.052),wt*.9); c=alb*l*1.25; den=.30+.35*q+.15*wt;
   st=.7*sm(.96,.80,n.y); c+=skyc()*rain*.10*pow(max(0.,n.y),8.)*q; }
  else if(k==3){ bool sl=p.z<-7.; float lit3=1.; for(int i=0;i<3;i++){ vec2 v=p.xz-boat[i].xy; if(dot(v,v)<.5)lit3=lamps[i]; }
   vec3 w=mix(vec3(.95,.34,.075),vec3(1.35,.72,.24),sm(.5,.0,abs(p.y-(sl?2.1:.28))));
   c=w*(sl?1.15*lamps.w:.85*lit3)*(.82+.18*vn(p.xy*14.)); if(!sl){ float e=1e3; for(int i=0;i<3;i++){
     vec2 v=p.xz-boat[i].xy; if(dot(v,v)<.4){ v*=rot(boat[i].z); v=abs(v); e=min(v.x,v.y); } } if(e>.15)c*=.22;
    if(p.y>.57)c*=.62; if(abs(p.y-.34)<.022)c*=.35; } den=.82; st=.0; }
  else if(k==4){ bool dk=p.z>2.9&&p.y>.2&&p.z<9.&&abs(p.y-.42)<.05; alb=vec3(.150,.085,.052); if(dk){ float b=(p.z-3.2)/.62;
    float id=floor(b); float gr=fbm(vec2(p.x*1.1+id*7.,p.z*11.)); alb*=(.62+.50*h11(id+3.))*(.55+.85*gr);
    alb*=.25+.75*sm(.0,.06,abs(fract(b)-.5)<.5?min(fract(b),1.-fract(b)):1.); } c=alb*l*1.15; tg=vec3(1,0,0); den=.16+.22*q;
   st=dk?.22:.5; }
  else { l+=skyc()*pow(max(0.,n.y),3.)*1.6; alb=mix(vec3(.018,.034,.026),vec3(.050,.085,.045),q);
   c=alb*l*1.1*(.35+.65*sm(-13.5,-9.,p.z)); den=.22+.3*q; st=.6; }
  dr=scr(p,tg);
 } else { p=eye+rd*tw; vec3 s=surf(p.xz); vec3 n=normalize(vec3(-s.x,1.,-s.y)); vec2 ru=uv+vec2(s.x,s.y*.7)*.055;
  vec3 u=texture(uw,ru).rgb; vec4 uo=texture(uwo,ru);
  float sh=sm(-.45,.02,ground(p.xz)); u=mix(u,vec3(.07,.075,.055)*lit(p,vec3(0,1,0),.3),sh*.8);
  vec3 Rvec=reflect(rd,n); float fr=.05+.75*pow(1.-max(0.,dot(n,-rd)),3.);
  vec3 sk=skyc()*(.8+1.3*sm(.25,.95,Rvec.y)+.8*sm(.0,.06,s.x+s.y*.5)); sk*=.5+.5*sm(-6.5,-2.,p.z); vec3 rf=sk*fr*.62;
  float shim=sm(.56,.74,vn(vec2(p.x*1.7+10.*s.x,p.z*7.5+18.*s.y))); vec3 w=vec3(1.,.50,.16); vec3 dl=normalize(LAN-p);
  vec3 hv=Rvec-dl; rf+=w*1.9*lamps.w*exp(-hv.x*hv.x*260.-hv.y*hv.y*7.)*(.03+1.5*shim);
  for(int i=0;i<3;i++){ vec3 q=vec3(boat[i].x,.42,boat[i].y)-p; float r=length(q.xz*vec2(1.,1.15));
   float pool=exp(-r*r*1.05)*lamps[i]; u*=1.+vec3(2.5,1.45,.5)*pool;
   rf+=w*lamps[i]*(.15*pool+.18*exp(-r*2.3)+1.0*exp(-25.*(p.x-boat[i].x+s.x*3.)*(p.x-boat[i].x+s.x*3.)-1.82*(p.z-boat[i].y-.70)*(p.z-boat[i].y-.70))*(.04+1.5*shim)); }
  float ca=pow(1.-abs(2.*vn(p.xz*2.1+vec2(.35*cos(6.283*lp),.35*sin(6.283*lp)))-1.),7.);
  c=u*(1.+.55*ca)+rf+mix(vec3(.30,.46,.66),vec3(.75,.50,.42),dusk)*s.z*.26; { vec2 v=p.xz-ev[5].xy; float r=length(v);
   c+=vec3(1.,.55,.18)*ev[5].w*(.9*exp(-pow((r-ev[5].z*.85)/.11,2.))+.5*exp(-r*r*2.2)*exp(-ev[5].z*1.2)); }
  c*=1.-.86*sm(2.25,3.05,p.z); c*=.55+.45*sm(.0,.30,map(p+vec3(0,.02,0)).x);
  float gl=clamp(s.z*1.1+3.*dot(rf,vec3(.33)),0.,1.); den=max(uo.z,.12+.55*gl); vec2 ed=vec2(-s.y,s.x);
  vec2 wd=dir2(scr(p,vec3(1.,0.,.12))); if(s.z>.12) wd=dir2(scr(p,vec3(ed.x,0.,ed.y)));
  vec2 dd=mix(uo.xy,wd*.8,sm(.16,.40,gl)*(1.-sm(.3,.6,length(uo.xy))*.8)); vec4 cp=VP*vec4(p,1); gl_FragDepth=cp.z/cp.w*.5+.5;
  o=vec4(c,1); d=vec4(dd,den,1); return; }
 vec4 cp=VP*vec4(p,1); gl_FragDepth=cp.z/cp.w*.5+.5; o=vec4(c,1); d=vec4(dir2(dr)*st,clamp(den,0.,1.),1); }`;

    const RAIN_FS = `#version 300 es
precision highp float;
in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform float rain, lp, halo, ASP;
${COMMON}
void main(){
 vec2 p=uv*vec2(ASP,1.0)*1.777; float R=0.; for(int k=0;k<2;k++){ float z=40.+26.*float(k); vec2 q=vec2(p.x+p.y*.05,p.y)*z;
  float ix=floor(q.x); float M=112.-22.*float(k);
  float y=q.y/(8.+3.*float(k))+lp*M+h11(ix+float(k)*51.)*37.; float id=h21(vec2(ix,mod(floor(y),M)+float(k)*17.));
  float on=sm(1.-.13*rain,1.-.13*rain+.02,id); float fy=fract(y);
  R+=on*sm(0.,.4,fy)*(1.-sm(.46,.52,fy))*(1.-sm(.10,.26,abs(fract(q.x)-.5))); }
 float a=R*.26*sm(.225,.30,uv.y); vec2 hq=(uv-vec2(.305,.898))*vec2(ASP,1.0);
 o=vec4(vec3(.50,.66,.85)*a+vec3(.022,.085,.125)*halo*exp(-dot(hq,hq)*46.),a*.35); d=vec4(0); }`;

    const KOI_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 d;
layout(location=3) in vec2 uv_; layout(location=4) in vec2 k_;
uniform mat4 VP; uniform float shade; uniform vec2 R; out vec3 wp,nn; out vec2 q,kd,sd;
void main(){
 vec3 pp=p; if(shade>.5)pp=vec3(pp.x+.35,-1.30,pp.z-.25); wp=pp; nn=n; q=uv_; kd=k_; gl_Position=VP*vec4(pp,1);
 vec4 a=VP*vec4(pp+d*.02,1);
 sd=(a.xy/a.w-gl_Position.xy/gl_Position.w)*R; }`;

    const KOI_FS = `#version 300 es
precision highp float;
in vec3 wp,nn; in vec2 q,kd,sd; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform vec3 eye;
uniform float beat, shade; uniform vec3 amb; uniform vec4 boat[3], lamps;
${COMMON}
vec3 coat(float u,vec2 m,float c,out float patch_){ patch_=0.;
 vec3 white=vec3(1.10,1.0,.90), red=vec3(1.30,.26,.045), gold=vec3(1.25,.62,.11);
 if(c>.5&&c<1.5){ patch_=.5; return mix(gold,vec3(1.30,.86,.36),sm(.25,.0,u)+.35*fbm(m*3.)); }
 if(c>1.5&&c<2.5){ float r=length(vec2((u-.085)*9.,m.y*11.)); patch_=1.-sm(.36,.46,r+.12*vn(m*18.));
  return mix(white,red,patch_); }
 if(c>2.5){ patch_=sm(-.1,.1,sin(u*19.)+1.8*(fbm(vec2(u*9.,m.y*20.)+c*3.)-.5));
  return c>3.5?mix(red*1.05,vec3(1.30,.50,.12),patch_*.6):mix(vec3(.085,.095,.13),vec3(1.2,.52,.12),patch_*.8); }
 patch_=sm(-.05,.10,sin(u*15.5-.35)-.15+1.5*(fbm(vec2(u*7.,m.y*16.)+vec2(2.3,5.1))-.5))*sm(.015,.04,u);
 return mix(white,red,patch_); }
void main(){ vec3 V=normalize(eye-wp),N=normalize(nn); N*=sign(dot(N,V)+1e-5); vec3 L=normalize(vec3(-.55,.95,.45));
 float dif=.5+.5*dot(N,L), fr=pow(max(1.-abs(dot(N,V)),1e-5),2.5); float pt; vec3 c; float den,a=1.;
 if(kd.x<.05){ float u=q.x; vec2 m=vec2(u,cos(q.y)*.10); c=coat(u,m,kd.y,pt);
  vec2 g=vec2(u*38.,q.y*4.2); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5;
  float sc=sm(.30,.52,length(f*vec2(1.,.9)+vec2(.12,0.)))*sm(.17,.24,u)*(1.-sm(.90,1.,u));
  float gill=exp(-pow((u-.175-.02*abs(cos(q.y)))/.007,2.))*.45;
  c*=(.20+.95*dif*dif)*(1.-.10*sc-gill); c*=1.-.45*sm(.2,-.9,sin(q.y));
  float ey=length(vec2((u-.060)*26.,(abs(cos(q.y))-.80)*3.6))+step(sin(q.y),0.)*9.; c=mix(c,vec3(.015),1.-sm(.28,.40,ey));
  c+=vec3(.9,.95,1.)*pow(max(dot(N,normalize(L+V)),1e-5),40.)*.55+vec3(.12,.36,.50)*fr*.8; den=.50+.35*dif-.12*pt;
 } else{ float r=q.x; c=coat(.9,vec2(.5,.02),kd.y,pt); if(kd.y<.5) c=mix(vec3(1.1,.95,.85),vec3(1.25,.42,.14),.55*(1.-r));
  if(kd.y>1.5) c=vec3(1.05,1.,.98);
  float ray=.5+.5*sin(q.y*44.+sin(r*5.)*.6); float edge=sm(1.,.86,r)*sm(0.,.05,q.y)*sm(1.,.95,q.y);
  a=mix(.74,.26,r)*(.50+.5*ray)*edge; c*=(.34+.62*dif)*(.65+.55*ray); c+=vec3(.14,.36,.48)*fr*.35; den=.42+.35*ray; }
 c*=1.08+.10*beat; if(shade>.5){ o=vec4(0,0,0,.42*a); d=vec4(0,0,.06*a,a*.4); return; } vec3 wl=vec3(0); for(int i=0;i<3;i++){
  vec2 v=wp.xz-boat[i].xy; wl+=vec3(1.,.62,.28)*.95*lamps[i]*exp(-dot(v,v)*.75); }
 c=mix(c*(amb*.82+wl),vec3(.016,.040,.062),clamp(-wp.y*.42-.10,0.,.75)); o=vec4(c*a,a); d=vec4(dir2(sd)*.92*a,den*a,a); }`;

    const PAINT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec4 A; layout(location=2) in vec4 B;
uniform mat4 VP; uniform vec3 eye; uniform float ASP; out vec2 q; flat out vec4 b; void main(){
 vec3 v=normalize(eye-vec3(0.,0.,-1.75)),u=cross(v,vec3(1,0,0)); q=g*1.05; b=B; vec4 m=VP*vec4(A.xyz,1),k=VP*vec4(A.xyz+u*A.w,1);
 float z=abs(k.y/k.w-m.y/m.w); gl_Position=m+vec4(g.x*z*B.z/ASP,g.y*z,0.,0.)*m.w;
 if(B.x<1.5||B.x>2.5)gl_Position.z-=.0012*m.w; }`;

    const PAINT_FS = `#version 300 es
precision highp float;
in vec2 q; flat in vec4 b; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform float breath, dusk, lp, warm;
${COMMON}
vec3 C=vec3(0); float A=0.,DEN=0.; vec2 DR=vec2(0);
void lay(float m,vec3 c,float den,vec2 dr){
 m=clamp(m,0.,1.); C=mix(C,c,m); A=max(A,m); DEN=mix(DEN,den,m); DR=mix(DR,dir2(dr)*.8*step(.01,dot(dr,dr)),m); }
float E(vec2 p,vec2 c,vec2 r){ p-=c; float k=length(p/r); return (k-1.)*min(r.x,r.y); }
float M(float d){ return sm(.018,-.018,d); }
vec3 vol(vec2 p,vec2 c,vec2 r){
 vec2 n=(p-c)/r; float z=sqrt(max(0.,1.-dot(n,n))); float w=max(0.,dot(normalize(vec3(n,z+.2)),normalize(vec3(-.75,-.15,.65))));
 float s=max(0.,.45+.55*n.y);
 return warm*vec3(1.25,.90,.62)*(.16+.95*w)+mix(vec3(.10,.16,.30),vec3(.34,.22,.22),dusk)*s*.75; }
float tri(vec2 p,vec2 a,vec2 b,vec2 c){
 vec2 e0=b-a,e1=c-b,e2=a-c; float s=sign(e0.x*(c-a).y-e0.y*(c-a).x);
 return -min(min(s*(e0.x*(p-a).y-e0.y*(p-a).x)/length(e0),s*(e1.x*(p-b).y-e1.y*(p-b).x)/length(e1)),
    s*(e2.x*(p-c).y-e2.y*(p-c).x)/length(e2)); }
uniform vec2 hd,ht,er,ey,lk,fp; uniform float hr,pw,tl,fl;
void cat(vec2 p){ vec3 org=vec3(.86,.42,.15),drk=vec3(.40,.145,.045),crm=vec3(1.02,.86,.68); float br=.014*breath;
 lay(.75*sm(.16,-.12,E(p,vec2(.08,-.44),vec2(.92,.26))),vec3(.010,.007,.008),.08,vec2(0));
 vec2 c=vec2(.12,.02+br),r=vec2(.76+.4*br,.50+br); float e=E(p,c,r); vec2 n=(p-c)/r; float th=atan(n.x,n.y+.55);
 float st=sm(.35,.75,sin(th*15.+.7*sin(length(n)*6.)))*sm(.35,.62,length(n));
 lay(M(e),mix(org,drk,st*.9)*vol(p,c,r),.60-.2*st,vec2(n.x*.8,n.y+.4));
 c=vec2(.47,-.14); r=vec2(.38,.33); e=E(p,c,r);
 lay(sm(.07,.0,e)*(1.-M(e))*M(E(p,vec2(.12,.02),vec2(.74,.49)))*.75,drk*.25,.2,vec2(0)); n=(p-c)/r;
 st=sm(.4,.8,sin(n.y*9.+n.x*2.))*sm(.0,.7,n.x+.35); lay(M(e),mix(org*1.05,drk,st*.8)*vol(p,c,r),.62,vec2(n.x,n.y+.6));
 float u=clamp((p.x+.22)/1.06,0.,1.); float cy=-.43-.035*sin(u*3.1)+.30*pow(max(0.,u-.72)/.28,2.);
 cy+=tl*pow(1.-clamp((p.x+.24)/.42,0.,1.),1.6); float tw=.088-.02*sm(.25,.0,u);
 float t=max(abs(p.y-cy)-tw,max(-.24-p.x,p.x-.84)); t=min(t,length(p-vec2(-.22,-.43+tl))-tw*.95);
 lay(sm(.06,.0,t)*(1.-M(t))*.7*step(p.y,-.1),drk*.2,.2,vec2(0)); st=sm(.2,.6,sin(p.x*26.)); float hi=.45+.8*sm(cy-tw,cy+tw,p.y);
 lay(M(t),mix(mix(org,drk,st*.8),crm,sm(-.06,-.12,p.x))*hi*vec3(1.1,.86,.66),.64,vec2(1,0));
 lay(M(E(p,vec2(-.40,-.27)+hd*.45,vec2(.20,.17))),org*.62*vec3(1.,.9,.8),.5,vec2(0,1));
 vec2 P0=p,pv=vec2(-.40,-.30); p=p-hd-pv; p=vec2(cos(hr)*p.x+sin(hr)*p.y,-sin(hr)*p.x+cos(hr)*p.y)+pv; c=vec2(-.44,-.13);
 r=vec2(.345,.285);
 vec2 q1=p-vec2(-.63,.04); q1=vec2(cos(er.x)*q1.x+sin(er.x)*q1.y,-sin(er.x)*q1.x+cos(er.x)*q1.y)+vec2(-.63,.04);
 vec2 q2=p-vec2(-.25,.04); q2=vec2(cos(er.y)*q2.x+sin(er.y)*q2.y,-sin(er.y)*q2.x+cos(er.y)*q2.y)+vec2(-.25,.04);
 float ear=min(tri(q1,vec2(-.745,-.02),vec2(-.48,.11),vec2(-.705,.345)),tri(q2,vec2(-.40,.11),vec2(-.135,-.02),vec2(-.175,.345)));
 e=min(E(p,c,r),ear-.012);
 lay(sm(.10,.0,e)*(1.-M(e))*.95*A,drk*.08,.2,vec2(0)); n=(p-c)/r; vec2 pf=p-ht;
 st=sm(.25,.6,cos((pf.x-c.x)*38.))*sm(.03,.08,pf.y)*sm(.20,.11,abs(pf.x-c.x));
 st=max(st,sm(.3,.7,sin(p.y*44.))*sm(.24,.31,abs(pf.x-c.x))*step(p.y,-.06)*step(ear,1.)*.7);
 lay(M(e),mix(org*1.14,drk,st*.8)*(vol(p,c,r*1.12)+vec3(1.,.68,.28)*fl*sm(.80,.05,length(P0-fp))),.66,vec2(n.x*.4,1.));
 float ie=min(tri(q1,vec2(-.69,.05),vec2(-.55,.11),vec2(-.685,.255)),tri(q2,vec2(-.33,.11),vec2(-.19,.05),vec2(-.195,.255)));
 lay(M(ie+.004)*.9,vec3(.66,.28,.22)*.85,.4,vec2(0));
 p=pf; vec3 mz=vec3(1.16,.86,.60)*(.58+.42*sm(-.32,-.18,p.y))*(1.+.35*fl);
 lay(M(min(E(p,vec2(-.494,-.248),vec2(.084,.070)),E(p,vec2(-.386,-.248),vec2(.084,.070)))),mz,.60,vec2(0,1));
 lay(M(max(abs(p.x+.44)-.013,abs(p.y+.250)-.030)),drk*.8,.5,vec2(0,1));
 lay(M(E(p,vec2(-.44,-.200),vec2(.044,.030))),vec3(.78,.27,.22),.8,vec2(0));
 for(int k=0;k<2;k++){ float o_=k==0?ey.x:ey.y; vec2 w=p-vec2(k==0?-.592:-.288,-.088);
  if(o_>.10){ vec2 R_=vec2(.082,.010+.078*o_); vec2 v=w-vec2(0,.006); float ed=E(v,vec2(0),R_);
   lay(M(ed-.022),vec3(.050,.020,.012),.8,vec2(1,0)); lay(M(ed),vec3(.74,.60,.17)*(.75+.40*fl),.62,vec2(0,1));
   vec2 pu=lk*vec2(.018,.014); lay(M(max(E(v,pu,vec2(.056,.066)),ed)),vec3(.012,.010,.010),.2,vec2(0));
   lay(M(E(v,pu+vec2(-.020,.026),vec2(.020,.019)))*step(.45,o_),vec3(1.35,1.15,.85),.7,vec2(0)); }
  else { float a=abs(length(w*vec2(1.,1.15)-vec2(0.,.030))-.085)-.022;
   lay(M(max(a,w.y-.004)),vec3(.050,.018,.012),.85,vec2(1,0)); } }
 p=P0;
 for(int k=0;k<2;k++){ vec2 pc=vec2(-.60+.20*float(k),-.405)+(k==0?vec2(-pw,-.25*pw):vec2(0));
  lay(sm(.04,.0,E(p,pc,vec2(.11,.062)))*.6,drk*.2,.2,vec2(0));
  lay(M(E(p,pc,vec2(.10+.5*pw,.052))),crm*vec3(1.,.90,.74)*(.55+.4*sm(-.45,-.37,p.y)),.7,vec2(1,0)); } }
void cup(vec2 p){
 lay(.7*sm(.10,-.1,E(p,vec2(.05,-.46),vec2(.86,.34))),vec3(.010,.007,.008),.08,vec2(0)); float w=sm(.9,-.8,p.x);
 lay(M(E(p,vec2(0,-.40),vec2(.74,.30))),vec3(.20,.30,.31)*(.45+1.*w),.5,vec2(1,0));
 lay(M(E(p,vec2(0,-.37),vec2(.60,.22))),vec3(.13,.20,.215)*(.5+w),.35,vec2(1,0));
 float bw=.34+.12*sm(-.45,.12,p.y); float bd=max(abs(p.x)-bw,max(p.y-.10,-.42-p.y));
 bd=min(bd,E(p,vec2(0,-.38),vec2(.35,.12))); lay(M(bd),vec3(.40,.58,.56)*(.25+1.05*sm(.45,-.40,p.x)),.62,vec2(.08*sign(p.x),1.));
 lay(M(abs(p.y+.12+.05*(1.-p.x*p.x*5.))-.022)*M(bd),vec3(.07,.15,.22)*(.5+w),.5,vec2(1,0));
 lay(M(E(p,vec2(0,.10),vec2(.465,.175))),vec3(.62,.78,.74)*(.45+.8*w),.72,vec2(1,0));
 lay(M(E(p,vec2(0,.085),vec2(.395,.135))),mix(vec3(.30,.10,.022),vec3(.82,.36,.08),sm(.25,-.35,p.x+p.y))*1.1,.6,vec2(1,0));
 for(int k=0;k<2;k++){ float f=float(k); float y=(p.y-.14)/.80; float x=(f-.5)*.24+.085*sin(y*6.5-6.2831853*(lp*6.)+f*2.)*(.3+y);
  float m=sm(.045,.012,abs(p.x-x))*sm(.0,.18,y)*sm(1.,.35,y);
  lay(m*.34,vec3(.80,.74,.70),.42,vec2(.35*cos(y*6.5-6.2831853*(lp*6.)+f*2.),1.)); } }
void reed(vec2 p){
 for(int i=0;i<9;i++){ float f=float(i),h=h11(f*3.7+b.y*17.); float y=(p.y+1.)/(1.05+.85*h); if(y<0.||y>1.)continue;
  float x=(f-4.)*.085+((f-4.)*.13+.10*(h-.5)+.045*sin(6.2831853*(4.*lp)+f+b.y*5.))*y*y*1.3; float w=.034*(1.-y*.85);
  vec3 c=mix(vec3(.020,.060,.034),mix(vec3(.10,.24,.12),vec3(.22,.26,.09),h),y); c*=mix(vec3(.75,.9,1.2),vec3(1.2,1.,.8),dusk);
  lay(M(abs(p.x-x)-w),c*(.7+.7*h),.55,vec2((f-4.)*.3*y,1.)); } }
void frog(vec2 p){
 lay(.6*sm(.1,-.1,E(p,vec2(0,-.5),vec2(.8,.25))),vec3(.008,.012,.010),.08,vec2(0)); vec3 g=vec3(.22,.50,.13),l=vec3(.66,.74,.36);
 vec3 v=vol(p,vec2(0,-.15),vec2(.72,.6))*1.15;
 lay(M(E(p,vec2(-.50,-.36),vec2(.26,.20))),g*.6*v,.5,vec2(0)); lay(M(E(p,vec2(.50,-.36),vec2(.26,.20))),g*.6*v,.5,vec2(0));
 lay(M(E(p,vec2(0,-.18),vec2(.56,.42+.02*breath))),g*v,.6,vec2(1,.2));
 lay(M(E(p,vec2(0,-.34),vec2(.40,.20+.025*breath))),l*v,.7,vec2(0));
 float bl=step(.04,abs(fract(lp*3.+.35)-.5)); for(int k=0;k<2;k++){ vec2 c=vec2(k==0?-.34:.34,.30);
  lay(M(E(p,c,vec2(.23,.22))),g*1.1*v,.6,vec2(0));
  lay(M(E(p,c+vec2(0,.01),vec2(.115,.115*bl+.02))),vec3(.95,.72,.22)*.9,.8,vec2(0));
  lay(M(E(p,c+vec2(0,.01),vec2(.055,.085*bl+.012))),vec3(.01),.2,vec2(0)); }
 C*=.85; }
void main(){
 int k=int(b.x+.5); if(k==0)cat(q); else if(k==1){ cup(q); C*=.80; } else if(k==2)reed(q); else frog(q); if(A<.02)discard;
 o=vec4(C*A,A); d=vec4(DR*A,DEN*A,A); }`;

    const MAPLE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec4 A; layout(location=2) in vec4 B;
uniform mat4 VP; uniform vec3 eye; out vec2 q; out vec4 b; flat out vec2 ax; void main(){
 vec3 v=normalize(eye-A.xyz),r=normalize(cross(vec3(0,1,0),v)),u=cross(v,r); r=normalize(mix(r,vec3(1,0,0),B.y));
 u=normalize(mix(u,vec3(0,0,-1),B.y)); float c=cos(B.x),s=sin(B.x); vec2 p=vec2(c*g.x-s*g.y,s*g.x+c*g.y)*A.w;
 q=g; b=B; ax=vec2(-s,c); gl_Position=VP*vec4(A.xyz+r*p.x+u*p.y,1); }`;

    const MAPLE_FS = `#version 300 es
precision highp float;
in vec2 q; in vec4 b; flat in vec2 ax; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform float dusk;
${COMMON}
void main(){
 vec2 p=q*1.08+vec2(0.,.12); float th=atan(p.x,p.y),r=length(p),R=.34,v=1.; float L[3]=float[3](1.,.92,.70);
 float T[3]=float[3](0.,.92,1.85);
 for(int i=0;i<3;i++){ float e=abs(abs(th)-T[i]); R=max(R,L[i]*(1.-e/.50)); v=min(v,e*r); } float a=sm(.03,-.03,r-R);
 a=max(a,sm(.05,.03,abs(p.x))*step(p.y,0.)*step(-.95,p.y)); if(a<.03)discard;
 vec3 c=mix(mix(vec3(.62,.13,.05),vec3(1.05,.34,.08),sm(0.,.5,b.z)),vec3(1.30,.72,.20),sm(.5,1.,b.z));
 c*=.55+.45*sm(0.,.8,r)+.5*sm(.05,.0,v); c*=b.w*mix(vec3(.62,.60,.80),vec3(1.1,.95,.85),dusk); o=vec4(c*a,a);
 d=vec4(dir2(ax)*.7*a,.66*a,a); }`;

    const BEND = `
uniform float ph;
vec3 bend(vec3 p){ float k=pow(max(0.,p.y+5.5)/9.,1.6);
 p.x+=k*(.085*sin(4.*ph+p.x*.5)+.030*sin(9.*ph+p.y*.7+1.)); p.z+=k*.07*cos(5.*ph+p.x*.6); return p; }`;

    const VEIN = `
float vline(float x,float n,float w){ return 1.-sm(w*.45,w,abs(fract(x*n+.5)-.5)/n); }
float veins(float s,float v,float n,float seed){
 v+=.035*sin(s*9.+seed)*s+.02*sin(s*21.+seed*2.+v*6.);
 float a=vline(v,n,.034*(1.15-.8*s));
 float r=0.; for(int k=0;k<3;k++){ float s0=.22+.2*float(k); if(s>s0){ float e=pow((s-s0)/(1.-s0),.75)*.5/n;
   float m=.024*(1.05-.65*s); float q=v; float i=(fract(q*n+.5)-.5)/n; float jit=.7+.5*h11(floor(q*n+.5)+seed+float(k)*7.);
   r=max(r,(1.-sm(m*.4,m,abs(abs(i)-e*jit*(1.-.28*float(k)))))*(.8-.16*float(k))); } }
 return max(a,r); }`;

    const PETAL_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec3 C; layout(location=2) in vec3 N;
layout(location=3) in vec4 P; layout(location=4) in vec4 Q; layout(location=5) in vec2 E;
out float dry_; uniform mat4 VP;
${BEND}
out vec3 wp,nn; out vec2 sv; out vec4 q; out float seed; out vec4 clipPos;
vec3 D,S,U;
vec3 surf(float s,float v){
 float L=P.y, w=Q.y*pow(max(s,1e-5),.66)*sqrt(max(0.,1.-pow(max(s,1e-5),4.6)));
 float ph_=P.z-Q.z*s; float wav=.035*sin(v*4.+P.w*3.)*s*s+.03*sin(v*9.+P.w*7.+s*5.)*s*s*s;
 float a=L*s*cos(ph_), u=L*s*sin(ph_);
 float notch=.05*exp(-v*v*30.)*s*s*s*s; a-=L*notch;
 return bend(C+D*a+S*(v*w*L*(1.-.10*v*v))+U*(u+L*(.30*v*v*w+wav+.02)));
}
void main(){ U=normalize(N); vec3 T=normalize(cross(U,vec3(.13,.2,1.))),B=cross(U,T);
 D=cos(P.x)*T+sin(P.x)*B; S=cross(U,D);
 float s=max(g.x,.002),v=g.y; vec3 p=surf(s,v); float e=.012;
 float s1=min(s+e,.995),s0=max(s-e,.002);
 nn=normalize(cross(surf(s1,v)-surf(s0,v),surf(s,v+e)-surf(s,v-e))+1e-7);
 wp=p; sv=vec2(s,v); q=Q; seed=P.w; dry_=E.x; gl_Position=VP*vec4(p,1); clipPos=gl_Position; }`;

    const PETAL_FS = `#version 300 es
precision highp float;
in vec3 wp,nn; in vec2 sv; in vec4 q; in float seed; in float dry_; in vec4 clipPos;
layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform vec3 eye; uniform sampler2D back; uniform float beat;
${COMMON}
${VEIN}
void main(){
 float s=sv.x,v=sv.y; vec3 N=normalize(nn),V=normalize(eye-wp); float side=sign(dot(N,V)+1e-5); N*=side; float nv=abs(dot(N,V));
 vec3 Lm=normalize(vec3(-.55,.95,.45)),Lb=normalize(vec3(.7,.35,-.8)); vec3 Hh=normalize(Lm+V);
 float ve=veins(s,v*.92,3.5,seed);
 float fr=.62*(1.-s)+.20*abs(v)+.32*(fbm(sv*vec2(5.,3.)+seed)-.5)-.07*ve;
 float wet=sm(-.06,.06,q.x*1.15-.08-fr);
 float back_=sm(-.07,.07,dry_*1.15-.08-fr); wet*=1.-back_;
 float line=exp(-pow((q.x*1.15-.08-fr)/.035,2.))*step(.02,q.x)*step(q.x,.98)+.5*exp(-pow((dry_*1.15-.08-fr)/.03,2.))*step(.02,dry_)*step(dry_,.98);
 float dif=.5+.5*dot(N,Lm); float tr=pow(max(1e-5,.5-.5*dot(N,Lb)),1.5);
 vec3 dry=mix(vec3(.80,.86,.55),vec3(1.55,1.46,1.28),sm(.02,.30,s));
 float occ=mix(.34,1.,sm(.0,.42,s));
 dry*=(.07+.95*dif*dif)*occ; dry+=vec3(.20,.22,.17)*tr*.5; dry*=1.-.20*ve; dry*=.93+.12*fbm(sv*vec2(3.,26.)+seed);
 dry*=mix(vec3(.60,.72,.88),vec3(1.06,1.,.91),dif);
 float fres=pow(max(1.-nv,1e-5),2.6), rim=sm(.80,1.,abs(v))*.8+sm(.90,1.,s);
 vec2 suv=clipPos.xy/clipPos.w*.5+.5; vec3 rf=texture(back,suv+N.xy*.045).rgb;
 float sp=pow(max(dot(N,Hh),1e-5),90.)*1.6+pow(max(dot(N,Hh),1e-5),14.)*.04;
 vec2 bc=sv*vec2(9.,5.); vec2 bi=floor(bc); vec2 bo=h22(bi+seed*13.); vec2 bd=(fract(bc)-.25-.5*bo)*vec2(1.,1.15);
 float br=.07+.12*h21(bi+seed);
 float on=step(.60,h21(bi*1.7+seed))*step(.18,s); float bl=length(bd);
 float bead=on*((1.-sm(br*.75,br,bl))*sm(br*.3,br*.9,bl)*.55+1.8*(1.-sm(.02,.055,length(bd-vec2(.35,-.3)*br))));
 vec3 ice=mix(vec3(.16,.62,1.),vec3(.50,.90,1.),ve);
 float run=.55+.45*beat+beat*1.2*exp(-pow((s-.55)/.18,2.));
 vec3 gl=ice*ve*(.50+.55*s)*run+vec3(.42,.78,.95)*(fres*.60+rim*.42)+vec3(.80,.95,1.)*(sp*.6+bead)+rf*.80;
 gl+=vec3(1.,.72,.30)*exp(-s*9.)*.35;
 float ga=clamp(.13+.45*fres+.55*ve+.45*rim+sp+bead*.8,0.,.95);
 vec3 c=mix(dry*.98,gl,wet); float a=mix(.985,ga,wet); c+=vec3(.65,.95,1.)*line*.8; a=max(a,line*.8);
 c*=q.w;
 float vx=dFdx(v),vy=dFdy(v); vec2 al=vec2(vy,-vx);
 float den=mix(.62+.25*dif-.22*ve,.10+.75*ve+.6*rim+.5*fres+bead,wet);
 float st=mix(.85,clamp(ve+rim+fres,0.,1.),wet);
 o=vec4(c*a,a); if(wet>.5) o.rgb=c*mix(1.,a,.35);
 d=vec4(dir2(al)*st*a,clamp(den,0.,1.)*a,a); }`;

    const LEAF_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec3 C; layout(location=2) in vec3 N; layout(location=3) in vec4 P;
uniform mat4 VP;
${BEND}
out vec3 wp,nn; out vec2 pt; out vec4 pp;
${COMMON}
vec3 T,B,U;
float rad(float th){ float a=abs(th)/3.14159;
 float lobe=.80+.20*pow(max(abs(cos(th*3.5)),1e-5),.55); float tooth=.035*(1.-2.*abs(fract(th*9.55)-.5));
 return (lobe+tooth)*mix(1.,.25,sm(.90,1.,a)); }
vec3 surf(float r,float th){ float R=rad(th)*P.y*r; float dr=-.26*r*r*P.y-.05*P.y*r*cos(th*7.)-.02*P.y*sin(th*13.+P.w)*r*r;
 return bend(C+(T*cos(th)+B*sin(th))*R+U*dr); }
void main(){ U=normalize(N); vec3 a=normalize(cross(U,vec3(.1,.0,1.))),b=cross(U,a); T=cos(P.x)*a+sin(P.x)*b; B=cross(U,T);
 float r=max(g.x,.01),th=g.y*3.14159; float e=.01; vec3 p=surf(r,th);
 nn=normalize(cross(surf(r+e,th)-surf(r-e,th),surf(r,th+e)-surf(r,th-e))+1e-7); wp=p; pt=vec2(r,th); pp=P;
 gl_Position=VP*vec4(p,1); }`;

    const LEAF_FS = `#version 300 es
precision highp float;
in vec3 wp,nn; in vec2 pt; in vec4 pp; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform vec3 eye;
uniform float rain,beat;
${COMMON}
${VEIN}
void main(){ float r=pt.x,th=pt.y; vec3 N=normalize(nn),V=normalize(eye-wp); N*=sign(dot(N,V)+1e-5);
 vec3 Lm=normalize(vec3(-.55,.95,.45)),Hh=normalize(Lm+V);
 float k=th/3.14159*3.5; float qk=abs(fract(k+.5)-.5)*2.; float ch=(r-qk*.30)*8.;
 float ve=max(vline(k/3.5,3.5,.016*(1.3-r)),(1.-sm(.03,.10,abs(fract(ch)-.5)))*sm(.12,.25,r)*(1.-.5*qk)*.6);
 float main_=vline(k/3.5,3.5,.02*(1.2-r));
 float rib=.5+.5*sin((abs(fract(k+.5)-.5)*2.2-r)*46.);
 float dif=max(0.,.5+.5*dot(N,Lm)); vec3 c=mix(vec3(.010,.050,.034),vec3(.085,.23,.10),dif*dif);
 c*=.86+.10*rib*sm(.1,.4,r); c+=vec3(.07,.15,.08)*ve*(.3+dif);
 float sp=pow(max(dot(N,Hh),1e-5),mix(12.,46.,rain));
 c+=mix(vec3(.04,.07,.06),vec3(.30,.52,.60),rain)*sp*(.35+.8*fbm(wp.xy*5.+3.));
 c+=vec3(.05,.11,.13)*pow(max(1.-abs(dot(N,V)),1e-5),3.);
 vec2 bi=floor(vec2(r*9.,k*4.)); vec2 bf=fract(vec2(r*9.,k*4.))-.5;
 float bead=step(.80,h21(bi+pp.w))*(1.-sm(.10,.2,length(bf)))*rain; c+=vec3(.5,.8,.9)*bead*.6;
 c*=pp.z*pp.z*(.20+.62*exp(-dot(wp.xy-vec2(-.2,-1.2),wp.xy-vec2(-.2,-1.2))*.10)); float tx=dFdx(th),ty=dFdy(th);
 vec2 al=vec2(ty,-tx); float q_=sign(fract(k+.5)-.5); vec2 ac=vec2(dFdy(r),-dFdx(r));
 vec2 dr=normalize(al+1e-7)+ (main_>.3?vec2(0):normalize(ac+1e-7)*q_*.75);
 float den=(.24+.26*dif+.25*ve+bead)*mix(.55,1.,pp.z);
 o=vec4(c,1); d=vec4(dir2(dr)*.8,clamp(den,0.,1.),1); }`;

    const TUBE_HEAD = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec3 A; layout(location=2) in vec3 M;
layout(location=3) in vec3 B; layout(location=4) in vec4 K; layout(location=5) in vec2 R;
uniform mat4 VP; uniform vec3 eye; out vec3 nn; out vec4 k; out vec3 wp; out float u;`;
    const TUBE_BODY = `
vec3 bz(float t){ return bend(mix(mix(A,M,t),mix(M,B,t),t)); }
void main(){ vec3 p=bz(g.x),t=normalize(bz(g.x+.01)-bz(g.x-.01)),v=normalize(eye-p),s=normalize(cross(t,v));
 float r=mix(R.x,R.y,g.x); if(K.w>1.5) r=R.x*sqrt(max(0.,1.-pow(2.*g.x-1.,2.)));
 nn=normalize(s*g.y+v*sqrt(max(0.,1.-g.y*g.y))); wp=p+s*g.y*r; k=K; u=g.x; gl_Position=VP*vec4(wp,1); }`;

    const TUBE_FS = `#version 300 es
precision highp float;
in vec3 nn,wp; in vec4 k; in float u; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform vec3 eye; uniform float beat;
${COMMON}
void main(){ vec3 N=normalize(nn),L=normalize(vec3(-.55,.95,.45)); float f=.5+.5*dot(N,L); vec3 c=k.rgb*(.12+.95*f*f);
 c+=k.rgb*pow(max(dot(N,normalize(L+normalize(eye-wp))),1e-5),30.)*.6; if(k.w>1.5) c*=1.25+.7*beat;
 vec2 t=vec2(dFdy(u),-dFdx(u)); t=vec2(-t.y,t.x); o=vec4(c,1); d=vec4(dir2(t)*.9,.45+.45*f,1); }`;

    const DROP_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 g; layout(location=1) in vec4 A; layout(location=2) in vec2 B;
uniform mat4 VP; uniform vec3 eye; out vec2 q; out float br;
void main(){ vec3 v=normalize(eye-A.xyz),s=normalize(cross(vec3(0,1,0),v)),u=cross(v,s); q=g; br=B.y;
 gl_Position=VP*vec4(A.xyz+s*g.x*A.w+u*g.y*A.w*B.x,1); }`;

    const makeDropFS = (colStr) => `#version 300 es
precision highp float;
in vec2 q; in float br; layout(location=0) out vec4 o; layout(location=1) out vec4 d;
void main(){
 float r=length(q); if(r>1.) discard; float e=smoothstep(1.,.75,r);
 float l=.35+.65*smoothstep(.3,.95,r)+1.6*exp(-dot(q-vec2(-.3,.4),q-vec2(-.3,.4))*14.);
 float a=e*min(1.,br); o=vec4(${colStr}*l*a*(.6+.6*br),a*.75); d=vec4(0,0,.95*a,a); }`;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) + "\n" + src.slice(0, 300));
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

    const pBed = link(QUAD_VS, BED_FS);
    const pGarden = link(QUAD_VS, SCENE_FS);
    const pRain = link(QUAD_VS, RAIN_FS);
    const pBlur = link(QUAD_VS, BLUR_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);
    const pKoi = link(KOI_VS, KOI_FS);
    const pPaint = link(PAINT_VS, PAINT_FS);
    const pMaple = link(MAPLE_VS, MAPLE_FS);
    const pPetal = link(PETAL_VS, PETAL_FS);
    const pLeaf = link(LEAF_VS, LEAF_FS);
    const pStem = link(TUBE_HEAD + BEND + TUBE_BODY, TUBE_FS);
    const pTwig = link(TUBE_HEAD + "vec3 bend(vec3 p){ return p; }" + TUBE_BODY, TUBE_FS);
    const pFly = link(DROP_VS, makeDropFS("vec3(1.5,1.05,.35)"));
    const pDrop = link(DROP_VS, makeDropFS("vec3(.62,.90,1.)"));

    // Targets
    const fFmt = extFloat ? gl.RGBA16F : gl.RGBA8;
    const fType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const linFilter = (extFloat && !extLin) ? gl.NEAREST : gl.LINEAR;
    const makeTex = (w, h, filter = linFilter) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, fFmt, w, h, 0, gl.RGBA, fType, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const makeDepth = (w, h) => {
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      return rb;
    };
    const makeFbo = (cols, depthRb = null) => {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const bufs = [];
      cols.forEach((t, i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); bufs.push(gl.COLOR_ATTACHMENT0 + i); });
      if (bufs.length > 1) gl.drawBuffers(bufs);
      if (depthRb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
      return fbo;
    };

    const uwCol = makeTex(W, H), uwOri = makeTex(W, H), fUw = makeFbo([uwCol, uwOri], makeDepth(W, H));
    const stCol = makeTex(W, H), stOri = makeTex(W, H), fSt = makeFbo([stCol, stOri], makeDepth(W, H));
    const backCol = makeTex(W, H), fBack = makeFbo([backCol]);
    const bw = Math.max(32, Math.floor(W / 6)), bh = Math.max(32, Math.floor(H / 6));
    const b0 = makeTex(bw, bh), b1 = makeTex(bw, bh), fb0 = makeFbo([b0]), fb1 = makeFbo([b1]);

    const atlasCanvas = buildGlyphAtlas(CELL);
    const atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // Static meshes
    const quadVAO = gl.createVertexArray();
    const gQuadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gQuadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    const makeGridBuf = (nu, nv) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, makeGrid(nu, nv), gl.STATIC_DRAW);
      return { buf: b, count: (nu - 1) * (nv - 1) * 6 };
    };
    const gPetal = makeGridBuf(42, 24), gLeaf = makeGridBuf(32, 120), gTube = makeGridBuf(18, 8);
    const koiBodyIdx = stripIdx(NU, NF);
    const bKoiIdx = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bKoiIdx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, koiBodyIdx, gl.STATIC_DRAW);

    const makeInstVAO = (meshBuf, attribs, staticInst = null) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      if (staticInst) gl.bufferData(gl.ARRAY_BUFFER, staticInst, gl.STATIC_DRAW);
      else gl.bufferData(gl.ARRAY_BUFFER, 16384, gl.DYNAMIC_DRAW);
      const stride = attribs.reduce((a, b) => a + b, 0) * 4;
      let off = 0;
      attribs.forEach((sz, idx) => {
        gl.enableVertexAttribArray(idx + 1);
        gl.vertexAttribPointer(idx + 1, sz, gl.FLOAT, false, stride, off);
        gl.vertexAttribDivisor(idx + 1, 1);
        off += sz * 4;
      });
      return { vao, ib };
    };

    const koiVAO = gl.createVertexArray();
    gl.bindVertexArray(koiVAO);
    const bKoiVert = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bKoiVert);
    gl.bufferData(gl.ARRAY_BUFFER, NU * NF * 13 * 4, gl.DYNAMIC_DRAW);
    [3, 3, 3, 2, 2].forEach((sz, loc) => {
      const off = [0, 12, 24, 36, 44][loc];
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 52, off);
    });
    const bKoiEl = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bKoiEl);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, koiBodyIdx.byteLength, gl.DYNAMIC_DRAW);

    // Scene objects
    const kois = [
      new Koi(0, 2.55, [[-2.57, 1.81], [-0.03, 2.24], [1.3, 1.27], [1.52, -0.98], [0.23, -2.19], [-2.51, -1.73], [-3.46, -0.03]], -0.34, 1.5, 0.40, 1, 0.02, 8.4),
      new Koi(1, 2.25, [[1.13, -4.92], [-0.61, -5.54], [-2.48, -4.25], [-3.16, -1.89], [-1.8, -0.23], [0.77, 0.1], [2.13, -1.63]], -0.62, 4 / 3, 0.77, -1),
      new Koi(2, 1.85, [[1.1, -0.4], [2.24, 1.23], [1.37, 2.0], [-1.97, 1.88], [-2.72, 0.33], [-2.07, -0.93], [-0.4, -1.34]], -0.50, 1.2, 0.34, -1, 0.02, 12.6),
      new Koi(4, 1.35, [[0.18, -3.36], [1.4, -2.0], [0.72, 0.32], [-1.2, 0.9], [-2.72, -1.21], [-2.13, -3.33]], -0.28, 1.0, 0.455, 1, 0.02, 22.2),
      new Koi(3, 2.0, [[-3.18, 0.94], [-0.01, 1.57], [2.02, 0.03], [1.72, -2.93], [-0.76, -4.01], [-3.75, -1.65]], -0.86, 1.5, 0.645),
    ];
    const koiOrder = [0, 1, 2, 3, 4].sort((a, b) => kois[a].path[0][1] - kois[b].path[0][1]);

    const r9 = createRng(9);
    const branch = [];
    for (let i = 0; i < 62; i++) {
      const t = Math.pow(r9.rand(), 0.8);
      branch.push([5.7 - 2.6 * t + r9.normal(0, 0.30), 4.4 - 1.5 * t + r9.normal(0, 0.30), -6.6 + 1.3 * t + r9.normal(0, 0.3), r9.uniform(0.17, 0.30), r9.uniform(-1, 1) + 3.1, 0, r9.rand(), r9.uniform(0.35, 0.85)]);
    }
    const twig = new Float32Array([
      6.6, 4.6, -7.0, 4.6, 4.3, -6.2, 3.2, 2.9, -5.3, 0.085, 0.048, 0.038, 1, 0.085, 0.022,
      5.7, 4.2, -6.4, 4.9, 3.5, -5.9, 4.7, 2.7, -5.5, 0.085, 0.048, 0.038, 1, 0.040, 0.014,
      5.4, 4.2, -6.4, 4.6, 4.2, -6.3, 4.0, 3.8, -6.2, 0.085, 0.048, 0.038, 1, 0.035, 0.012,
    ]);

    const r5 = createRng(5);
    const fireData = Array.from({ length: 26 }, () => [r5.rand(), r5.rand(), r5.rand(), r5.rand(), r5.rand(), r5.rand()]);
    const shore = [[-4.6, -4.35], [-3.75, -5.75], [-2.45, -6.25], [-0.35, -6.35], [1.35, -6.25], [3.85, -5.9], [4.75, -4.5], [-4.75, -2.6], [-4.75, 0.5], [4.8, -1.9], [4.75, 0.6], [-4.6, 2.2]];
    const upCat = cross3(unit(sub3(EYE, AT)), [1, 0, 0]);
    const atPx = (px, py, y) => {
      const xN = (px / 1080) * 2 - 1, yN = 1 - (py / 1920) * 2;
      const ax = ivp[0] * xN + ivp[4] * yN + ivp[8] + ivp[12];
      const ay = ivp[1] * xN + ivp[5] * yN + ivp[9] + ivp[13];
      const az = ivp[2] * xN + ivp[6] * yN + ivp[10] + ivp[14];
      const aw = ivp[3] * xN + ivp[7] * yN + ivp[11] + ivp[15];
      const d = [ax / aw - EYE[0], ay / aw - EYE[1], az / aw - EYE[2]];
      const s = (y - EYE[1]) / d[1];
      return [EYE[0] + d[0] * s, y, EYE[2] + d[2] * s];
    };
    const catPos = atPx(742, 1512, 1.10), catSz = 1.08 * 1.27;
    const frogPos = atPx(918, 952, 0.40), cupPos = atPx(705, 1765, 0.62);
    const paintArr = new Float32Array((shore.length + 3) * 8);
    shore.forEach(([x, z], i) => paintArr.set([x, 0.62, z, r5.uniform(0.55, 0.85), 2, r5.rand(), 1, 0], i * 8));
    paintArr.set([...frogPos, 0.50, 3, 0, 1, 0], shore.length * 8);
    paintArr.set([...cupPos, 0.52, 1, 0, 1, 0], (shore.length + 1) * 8);
    paintArr.set([...catPos, catSz, 0, 0, 1, 0], (shore.length + 2) * 8);
    const frogY0 = frogPos[1];

    const vLeaf = makeInstVAO(gLeaf.buf, [3, 3, 4], flower.leaves);
    const vStem = makeInstVAO(gTube.buf, [3, 3, 3, 4, 2], flower.tubes);
    const vTwig = makeInstVAO(gQuadBuf, []);
    const vTwigReal = makeInstVAO(gTube.buf, [3, 3, 3, 4, 2], twig);
    const vPetal = makeInstVAO(gPetal.buf, [3, 3, 4, 4, 2]);
    const vPaint = makeInstVAO(gQuadBuf, [4, 4]);
    const vMaple = makeInstVAO(gQuadBuf, [4, 4]);
    const vFly = makeInstVAO(gQuadBuf, [4, 2]);
    const vDrop = makeInstVAO(gQuadBuf, [4, 2]);

    const WAY = [[1.2, -3.6], [0.1, -2.5], [-1.2, -2.9], [-2.5, -1.7], [-2.1, -0.2], [-2.9, 1.2], [-1.9, 2.3], [-1.5, 3.9]];
    const BUG = [[12.6, [-2.55, 1.75]], [14.2, [-1.06, 0.20]], [15.2, [-0.95, 0.24]], [16.6, [-0.95, 0.31]], [19.2, [-0.97, 0.30]]];
    const BOATS = [[-2.75, -3.6, 0.35, 0.30, 0], [0.55, -4.9, 0.40, 0.22, 2], [-3.15, 0.55, 0.25, 0.42, 4.1]];

    const onCat = (x, y, near = 0.5) => {
      const e = unit(sub3(EYE, catPos));
      return [catPos[0] + x * catSz + upCat[0] * y * catSz + e[0] * near, catPos[1] + upCat[1] * y * catSz + e[1] * near, catPos[2] + upCat[2] * y * catSz + e[2] * near];
    };
    const kissPt = () => {
      const c = kois[3].spine(22.2, [0, 0.125, 0.25])[0];
      return [c[0], 0.05, c[2]];
    };

    function putUniforms(prog, kw) {
      gl.useProgram(prog);
      for (const [k, v] of Object.entries(kw)) {
        const loc = gl.getUniformLocation(prog, k);
        if (loc === null) continue;
        if (typeof v === "number") gl.uniform1f(loc, v);
        else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
        else if (v.length === 4) gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
        else if (v.length === 16) gl.uniformMatrix4fv(loc, false, v);
        else if (v.length === 12) gl.uniform4fv(loc, v);
        else if (v.length === 24) gl.uniform4fv(loc, v);
      }
    }

    function drawKoiMesh(verts, idxArr) {
      gl.bindVertexArray(koiVAO);
      gl.bindBuffer(gl.ARRAY_BUFFER, bKoiVert);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bKoiEl);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, idxArr);
      gl.drawElements(gl.TRIANGLES, idxArr.length, gl.UNSIGNED_INT, 0);
    }

    function stepFrame(elapsedSec) {
      const t = ((elapsedSec % T_END) + T_END) % T_END;
      const b = ((t / T_END) * LOOP) % LOOP;
      const lp = b / LOOP;
      const rain = clip((downpour(b) - 0.12) / 0.88, 0, 1);

      const xBug = keys(b, BUG.map(([tm, p]) => [tm, p[0]])), yBug = keys(b, BUG.map(([tm, p]) => [tm, p[1]]));
      const wBug = onCat(xBug + 0.035 * Math.sin(b * 3.1), yBug + 0.03 * Math.sin(b * 4.3 + 1));
      const kBug = ease(19.2, 22.1, b), kp = kissPt();
      const worldBug = [wBug[0] * (1 - kBug) + kp[0] * kBug, wBug[1] * (1 - kBug) + kp[1] * kBug + 0.54 * Math.sin(Math.PI * kBug), wBug[2] * (1 - kBug) + kp[2] * kBug];
      const shineBug = keys(b, [[12.4, 0], [13.2, 0.8], [17.9, 0.85], [18.5, 0.12], [18.9, 0.12], [19.5, 1], [21.9, 0.95], [22.5, 0]]);
      const nearBug = shineBug * (1 - kBug);

      const night = 1 + 0.10 * (ease(6, 10, b) - ease(13, 15, b));
      const lamps = [lanternPow(b, 1) * night, lanternPow(b, 2) * night, lanternPow(b, 0) * night, lanternPow(b, 3)];
      const dusk = 1 - ease(2, 9, b) + 0.5 * ease(13.5, 17.5, b) + 0.5 * ease(19, 23.5, b);
      const amb = [0.80 * (1 - dusk) + 1.18 * dusk, 0.88 * (1 - dusk) + 1.0 * dusk, 1.04 * (1 - dusk) + 0.88 * dusk];
      const halo = (ease(7, 11, b) - ease(17.5, 21, b)) * (1 + 0.6 * pulse(b));
      const act = acting(b);

      const boatsArr = new Float32Array(12);
      BOATS.forEach(([x, z, rx, rz, ph], i) => {
        boatsArr.set([x + rx * Math.cos(TAU * lp + ph), z + rz * Math.sin(TAU * lp + ph), 0.4 + i + 0.35 * Math.sin(TAU * lp + ph), 0.02 + 0.018 * Math.sin(5 * TAU * lp + ph)], i * 4);
      });
      const evArr = new Float32Array(24);
      let evIdx = 0;
      for (const [t0, ki, pw] of [[0.7, null, 1], [8.4, 0, 0.8], [12.6, 2, 0.8]]) {
        const a = ((b - t0) % LOOP + LOOP) % LOOP;
        if (a < 4.2) {
          const q = ki === null ? [1.2, 0, -3.6] : kois[ki].spine(t0, [0, 0.2])[0];
          evArr.set([q[0], q[2], a * 0.62, pw * Math.pow(1 - a / 4.2, 1.5) * Math.min(1, a * 5)], evIdx * 4);
          evIdx++;
        }
      }
      const aKiss = ((b - 22.2) % LOOP + LOOP) % LOOP;
      if (aKiss < 3.4) evArr.set([kp[0], kp[2], aKiss * 0.62, 0.95 * Math.pow(1 - aKiss / 3.4, 1.5) * Math.min(1, aKiss * 5)], 20);

      const shared = {
        VP: vp, iVP: ivp, eye: EYE, R: [W, H], ASP: asp, lp, rain, dusk, beat: 0, amb, lamps,
        warm: 0.86 + (0.34 * (lamps[3] - 1)) / 0.55, halo, fp: [xBug, yBug], fl: nearBug * 0.85,
        boat: boatsArr, ev: evArr, ...act,
      };

      // 1. Underwater
      gl.bindFramebuffer(gl.FRAMEBUFFER, fUw);
      gl.viewport(0, 0, W, H);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      putUniforms(pBed, shared);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const koiMeshes = kois.map((k) => k.mesh(b));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      putUniforms(pKoi, { ...shared, shade: 1.0 });
      for (const { body } of koiMeshes) drawKoiMesh(body, koiBodyIdx);
      putUniforms(pKoi, { ...shared, shade: 0.0 });
      gl.enable(gl.DEPTH_TEST);
      for (const i of koiOrder) {
        const { body, fins } = koiMeshes[i];
        gl.depthMask(false);
        for (let f = 0; f < 5; f++) drawKoiMesh(fins[f].verts, stripIdx(fins[f].nu, fins[f].nv));
        gl.depthMask(true); gl.disable(gl.BLEND);
        drawKoiMesh(body, koiBodyIdx);
        gl.enable(gl.BLEND); gl.depthMask(false);
        drawKoiMesh(fins[5].verts, stripIdx(fins[5].nu, fins[5].nv));
      }
      gl.depthMask(true);

      // 2. Garden & Water
      gl.bindFramebuffer(gl.FRAMEBUFFER, fSt);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      putUniforms(pGarden, shared);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, uwCol); gl.uniform1i(gl.getUniformLocation(pGarden, "uw"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, uwOri); gl.uniform1i(gl.getUniformLocation(pGarden, "uwo"), 1);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      putUniforms(pTwig, shared);
      gl.bindVertexArray(vTwigReal.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, gTube.count, 3);

      // 3. Flower
      const beatFl = pulse(b), phFl = TAU * lp;
      for (const [prog, vao, cnt, inst] of [[pLeaf, vLeaf.vao, gLeaf.count, flower.nLeaves], [pStem, vStem.vao, gTube.count, flower.nTubes]]) {
        putUniforms(prog, { VP: vpf, eye: eyef, rain, beat: beatFl, ph: phFl });
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, cnt, inst);
      }

      // Grab back color for petal refraction
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fSt);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fBack);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fSt);

      gl.enable(gl.BLEND); gl.depthMask(false);
      putUniforms(pPetal, { VP: vpf, eye: eyef, rain, beat: beatFl, ph: phFl });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, backCol); gl.uniform1i(gl.getUniformLocation(pPetal, "back"), 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, vPetal.ib);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, flower.state(b));
      gl.bindVertexArray(vPetal.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, gPetal.count, flower.nPetals);

      // 4. Cat, Cup, Frog, Reeds, Maple, Fireflies, Rain
      paintArr[shore.length * 8 + 1] = frogY0 - 0.05 * keys(b, [[9.1, 0], [9.25, 1], [9.7, 0]]);
      putUniforms(pPaint, shared);
      gl.bindBuffer(gl.ARRAY_BUFFER, vPaint.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, paintArr);
      gl.bindVertexArray(vPaint.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, shore.length + 3);

      const leavesOut = [];
      branch.forEach((x, i) => leavesOut.push(x[0], x[1], x[2], x[3], x[4] + 0.10 * Math.sin(4 * TAU * lp + i), x[5], x[6], x[7]));
      const land = 0.7;
      for (let k = 0; k < 7; k++) {
        const q = k + (((b - land) % LOOP + LOOP) % LOOP) / LOOP;
        const z = Math.min(q + 0.10 * Math.sin(2.4 * q), 6.999), i = Math.max(0, Math.floor(z)), fr = z - i;
        const px = WAY[i][0] + (WAY[i + 1][0] - WAY[i][0]) * fr, pz = WAY[i][1] + (WAY[i + 1][1] - WAY[i][1]) * fr;
        leavesOut.push(px, 0.02, pz, 0.27, 8 + 1.3 * q + 0.25 * Math.sin(TAU * q), 1, 0.45 + 0.35 * Math.sin(1.9 * q), 0.95);
      }
      for (const [t0, [sx, sz], [ex, ez]] of [[land, [2.6, -5.9], WAY[0]], [9.2, [3.4, -6.1], [2.95, -1.25]], [18.2, [3, -6], [2.6, -3.5]]]) {
        const s = 1 - (((t0 - b) % LOOP + LOOP) % LOOP) / 5.2, y1 = t0 === land ? 0.02 : 0.23;
        if (s > 0) {
          const e = s * s * (3 - 2 * s) * 0.4 + s * 0.6;
          leavesOut.push(sx + (ex - sx) * e + 0.38 * Math.sin(s * 11) * (1 - s), 3.5 + (y1 - 3.5) * s, sz + (ez - sz) * e, 0.27 * ease(0, 0.14, s), 1 + s * 7, s * s * s, 0.45, 0.95);
        } else if (t0 !== land) {
          const a = ((b - t0) % LOOP + LOOP) % LOOP;
          if (a < 9) leavesOut.push(ex, y1, ez, 0.27 * (1 - ease(7, 9, a)), 8, 1, 0.45, 0.95);
        }
      }
      putUniforms(pMaple, shared);
      gl.bindBuffer(gl.ARRAY_BUFFER, vMaple.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(leavesOut));
      gl.bindVertexArray(vMaple.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, leavesOut.length / 8);

      const fliesOut = [];
      for (const h of fireData) {
        const on = clip(0.5 + 0.9 * Math.sin(TAU * lp * Math.round(3 + 4 * h[3]) + h[4] * 6.3), 0, 1) * (1 - 0.85 * rain);
        const x = -4.6 + 9.2 * h[0] + 0.5 * Math.sin(TAU * lp * Math.round(1 + 2 * h[5]) + h[1] * 6.3);
        const z = -9.5 + 8.5 * Math.pow(h[1], 1.3) + 0.4 * Math.cos(2 * TAU * lp + h[0] * 6.3);
        const y = 0.7 + 1.9 * h[2] + 0.25 * Math.sin(3 * TAU * lp + h[5] * 6.3);
        fliesOut.push(x, y, z, 0.055, 1, on * 1.6);
      }
      fliesOut.push(...worldBug, 0.085, 1, shineBug * 2.4);
      putUniforms(pFly, shared);
      gl.bindBuffer(gl.ARRAY_BUFFER, vFly.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(fliesOut));
      gl.bindVertexArray(vFly.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, fliesOut.length / 6);

      if (b > 4.3 && b < 5.6) {
        const ear = onCat(-0.70, 0.33), dropArr = [];
        if (b < 5) dropArr.push(ear[0] + upCat[0] * 3 * ((5 - b) / 0.8), ear[1] + upCat[1] * 3 * ((5 - b) / 0.8), ear[2] + upCat[2] * 3 * ((5 - b) / 0.8), 0.050, 1.9, 1.2);
        else {
          const k = (b - 5) / 0.6;
          for (const [x, y] of [[-0.45, 0.7], [-0.15, 1], [0.2, 0.9], [0.5, 0.6]]) {
            dropArr.push(ear[0] + x * k + upCat[0] * (y * k - 1.1 * k * k), ear[1] + upCat[1] * (y * k - 1.1 * k * k), ear[2] + upCat[2] * (y * k - 1.1 * k * k), 0.034 * (1 - 0.6 * k), 1, 1.1 * (1 - k));
          }
        }
        putUniforms(pDrop, shared);
        gl.bindBuffer(gl.ARRAY_BUFFER, vDrop.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(dropArr));
        gl.bindVertexArray(vDrop.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, dropArr.length / 6);
      }

      gl.disable(gl.DEPTH_TEST);
      putUniforms(pRain, shared);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);

      // 5. Blur + ASCII Final
      gl.disable(gl.BLEND);
      let srcTex = stCol;
      const passes = [[fb0, b0, [6 / W, 0], 0.62], [fb1, b1, [0, 6 / H], 0], [fb0, b0, [14 / W, 0], 0], [fb1, b1, [0, 14 / H], 0]];
      for (const [fbo, tex, dVec, th] of passes) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, bw, bh);
        gl.useProgram(pBlur);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(gl.getUniformLocation(pBlur, "src"), 0);
        gl.uniform2f(gl.getUniformLocation(pBlur, "d"), dVec[0], dVec[1]);
        gl.uniform1f(gl.getUniformLocation(pBlur, "th"), th);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = tex;
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stCol); gl.uniform1i(gl.getUniformLocation(pFinal, "col"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stOri); gl.uniform1i(gl.getUniformLocation(pFinal, "ori"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b1); gl.uniform1i(gl.getUniformLocation(pFinal, "blm"), 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(gl.getUniformLocation(pFinal, "atlas"), 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, nameTex); gl.uniform1i(gl.getUniformLocation(pFinal, "uNameTex"), 4);
      gl.uniform2f(gl.getUniformLocation(pFinal, "R"), W, H);
      gl.uniform1f(gl.getUniformLocation(pFinal, "C"), CELL);
      gl.uniform1f(gl.getUniformLocation(pFinal, "BG"), 0.30);
      gl.uniform1f(gl.getUniformLocation(pFinal, "GAIN"), 2.5);
      gl.uniform1f(gl.getUniformLocation(pFinal, "BLOOM"), 0.30);
      gl.uniform1f(gl.getUniformLocation(pFinal, "EXPO"), 1.75);
      gl.uniform1f(gl.getUniformLocation(pFinal, "HI"), 0.14);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(clip((b / 10) * 100, 0, 100)),
        lettersCount: Math.round((W / CELL) * (H / CELL)),
        hudSecondLabel: "glyphs",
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
