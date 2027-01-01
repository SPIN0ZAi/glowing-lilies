/*
 * Flame Lily — Faithful WebGL2 Port of koinoxlovesentropy/flame-lily
 * Original work: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy/flame-lily)
 * License: MIT
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-flame-lily",
    name: "Flame Lily Bouquet",
    subtitle: "Crimson lilies, roses, berries, & golden ember sparks",
    icon: "bouquet",
    uiPalette: "ruby",
    eyebrow: "ignited in crimson & gold",
    defaultQuestion: "Will you let this flame lily bouquet bloom for you?",
    okayLabel: "Ignite the bouquet",
    noLines: [
      "Two sparks are waiting to collide...",
      "The crimson lilies haven't bloomed yet.",
      "Click to watch the bouquet weave from fire!",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // Exact constants from flame_lily.py
  const TAU = 2 * Math.PI;
  const T_HIT = 0.32;
  const BPM = 81.0;
  const beatAt = (n) => T_HIT + (n * 60.0) / BPM;
  const T_RISE = 3.45;
  const T_DIVE = 3.95;
  const T_BURN = beatAt(12);
  const T_OUT = 12.55;
  const T_END = Math.round((20 * 60 / BPM) * 60) / 60; // 14.82

  const Y_LOW = -2.0, Y_TOP = 1.95;
  const OMEGA = TAU * 1.12;
  const PHI0 = 0.4;
  const SPIN = 0.44;
  const HERO_EL = (33 * Math.PI) / 180;
  const T_FACE = 8.9;
  const DOME_C = [0.0, 0.10, 0.0];
  const BEATS = [beatAt(10), beatAt(11)];
  const T_LIGHT = T_DIVE - 0.10;
  const SHIFT = 0.07;
  const LIVE = 1.0;
  const POSE = 15;
  const STUDIO = 0.30, STUDIO_LIT = 0.16;

  const TEPAL = 0, TUBE = 1, ANTHER = 2, ROSE = 3, LEAF = 4, RIBBON = 6, KNOT = 7, STEM = 8;
  const M_LILY = 0, M_ROSE = 1, M_LEAF = 2, M_SATIN = 4, M_STAMEN = 5, M_POLLEN = 6, M_STEM = 7, M_BERRY = 8;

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
      choice: (arr) => arr[Math.floor(rand() * arr.length)],
    };
  }

  const clip = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sm = (x) => { const k = clip(x, 0, 1); return k * k * (3 - 2 * k); };
  const norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
  const unit = (v) => { const l = norm3(v) + 1e-12; return [v[0] / l, v[1] / l, v[2] / l]; };
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lin = (r, g, b) => [Math.pow(clip(r, 0, 255) / 255, 2.2), Math.pow(clip(g, 0, 255) / 255, 2.2), Math.pow(clip(b, 0, 255) / 255, 2.2)];
  const rotY = (p, th) => {
    const c = Math.cos(th), s = Math.sin(th);
    return [c * p[0] - s * p[2], p[1], s * p[0] + c * p[2]];
  };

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

  function buildSpin() {
    const N = 2801;
    const ts = new Float64Array(N), th = new Float64Array(N);
    for (let i = 0; i < N; i++) ts[i] = (T_END * i) / (N - 1);
    const w = (t) => SPIN * (1 - 0.60 * sm((t - 5.4) / 2.4) * (1 - sm((t - 9.9) / 1.6)));
    for (let i = 1; i < N; i++) {
      th[i] = th[i - 1] + 0.5 * (w(ts[i]) + w(ts[i - 1])) * (ts[i] - ts[i - 1]);
    }
    const ref = interp1D(T_FACE, ts, th);
    for (let i = 0; i < N; i++) th[i] -= ref;
    return (t) => interp1D(t, ts, th);
  }

  const HERO_DIR = [0.0, Math.sin(HERO_EL), Math.cos(HERO_EL)];

  function buildBouquet(rng, spinFn) {
    const rows = [], area = [];
    let hero = null, heroAxis = HERO_DIR;
    const heads = [], todo = [], faces = [];
    let gid = 0;
    const anchor = [[0.0, 9.0, 0.0]];
    const petals = []; // flat [x,y,z]
    const owner = [];
    const balls = [];
    const TIE = [0.0, -1.42, 0.0];

    const tAt = (y) => T_HIT + ((clip(y, Y_LOW, Y_TOP) - Y_LOW) / (Y_TOP - Y_LOW)) * (T_RISE - T_HIT);

    function add(kind, o, ax, ay, az, L, Wd, phase, prm, c0, mat, c1, tm, ar) {
      rows.push([
        o[0], o[1], o[2], kind,
        ax[0], ax[1], ax[2], L,
        ay[0], ay[1], ay[2], Wd,
        az[0], az[1], az[2], phase,
        prm[0], prm[1], prm[2], prm[3],
        c0[0], c0[1], c0[2], mat,
        c1[0], c1[1], c1[2], rng.rand(),
        tm[0], tm[1], tm[2], tm[3],
        rows.length, gid, 0, 0,
      ]);
      area.push(ar);
    }

    function sprout(o) {
      anchor.push([o[0], o[1], o[2]]);
      gid = anchor.length - 1;
      return gid;
    }

    function gap(pts, own = -1, useBalls = true) {
      const g = new Float64Array(pts.length).fill(9.0);
      if (petals.length > 0) {
        for (let i = 0; i < pts.length; i++) {
          const px = pts[i][0], py = pts[i][1], pz = pts[i][2];
          let minD2 = 81.0;
          for (let j = 0; j < owner.length; j++) {
            if (owner[j] === own) continue;
            const dx = px - petals[j * 3], dy = py - petals[j * 3 + 1], dz = pz - petals[j * 3 + 2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < minD2) minD2 = d2;
          }
          g[i] = Math.sqrt(Math.max(minD2, 0));
        }
      }
      if (useBalls) {
        for (let i = 0; i < pts.length; i++) {
          for (const [c, rad] of balls) {
            const d = norm3(sub3(pts[i], c)) - rad;
            if (d < g[i]) g[i] = d;
          }
        }
      }
      return g;
    }

    function minArr(a) {
      let m = a[0];
      for (let i = 1; i < a.length; i++) if (a[i] < m) m = a[i];
      return m;
    }

    function frame(d, spin = 0) {
      const ay = unit(d);
      const up = Math.abs(ay[1]) < 0.97 ? [0, 1, 0] : [1, 0, 0];
      const ax = unit(sub3(up, mul3(ay, dot3(up, ay))));
      const az = cross3(ax, ay);
      const c = Math.cos(spin), s = Math.sin(spin);
      return [
        add3(mul3(ax, c), mul3(az, s)),
        ay,
        add3(mul3(ax, -s), mul3(az, c)),
      ];
    }

    const turn = (fx, fz, a) => [
      add3(mul3(fx, Math.cos(a)), mul3(fz, Math.sin(a))),
      add3(mul3(fx, -Math.sin(a)), mul3(fz, Math.cos(a))),
    ];

    function spread(n, lo, hi, fixed, seed, kFixed = 1.0) {
      const r = createRng(seed);
      const P = [];
      for (let i = 0; i < n; i++) {
        const el = (r.uniform(lo, hi) * Math.PI) / 180;
        const az = r.uniform(0, TAU);
        P.push([Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)]);
      }
      const yLo = Math.sin((lo * Math.PI) / 180), yHi = Math.sin((hi * Math.PI) / 180);
      for (let it = 0; it < 260; it++) {
        for (let i = 0; i < n; i++) {
          let fx = 0, fy = 0, fz = 0;
          const addForce = (Q, k) => {
            for (let j = 0; j < Q.length; j++) {
              const dx = P[i][0] - Q[j][0], dy = P[i][1] - Q[j][1], dz = P[i][2] - Q[j][2];
              const r2 = dx * dx + dy * dy + dz * dz + 1e-4;
              if (r2 < 2e-4) continue;
              const inv = k / (r2 * r2);
              fx += dx * inv; fy += dy * inv; fz += dz * inv;
            }
          };
          addForce(P, 1.0);
          addForce(fixed, kFixed);
          const fn = Math.hypot(fx, fy, fz);
          const sc = 0.012 / (1 + fn);
          P[i][0] += fx * sc; P[i][1] += fy * sc; P[i][2] += fz * sc;
          const pl = norm3(P[i]) || 1;
          P[i][0] /= pl; P[i][1] /= pl; P[i][2] /= pl;
          const y = clip(P[i][1], yLo, yHi);
          const xzScale = Math.sqrt(Math.max(0, 1 - y * y)) / (Math.hypot(P[i][0], P[i][2]) + 1e-9);
          P[i][0] *= xzScale; P[i][2] *= xzScale; P[i][1] = y;
        }
      }
      return P;
    }

    function petalLocal(P) {
      const out = [];
      for (const [a, p0, p1, L, Wd, lift] of P) {
        let cx = 0, cy = lift;
        const pts = [];
        for (let xi = 0; xi < 48; xi++) {
          const x = (xi + 0.5) / 48;
          const an = p0 + (p1 - p0) * Math.pow(x, 1.35);
          cx += (Math.sin(an) * L) / 48;
          cy += (Math.cos(an) * L) / 48;
          if ((xi - 3) >= 0 && ((xi - 3) % 4) === 0) {
            const w = Wd * 2.77 * Math.pow(x, 0.66) * Math.pow(1 - x, 0.80);
            for (const u of [-0.92, -0.46, 0.0, 0.46, 0.92]) {
              pts.push([cx * Math.cos(a) - w * u * Math.sin(a), cy, cx * Math.sin(a) + w * u * Math.cos(a)]);
            }
          }
        }
        for (const pt of pts) out.push(pt);
      }
      return out;
    }

    function settle(loc, o, axis, spin, own) {
      const rnd = createRng(1000 + own);
      let best = null;
      for (let k = 0; k < 100; k++) {
        const w = k / 100;
        const o2 = k > 0 ? [o[0] + rnd.normal(0, 0.03 + 0.17 * w), o[1] + rnd.normal(0, 0.03 + 0.17 * w), o[2] + rnd.normal(0, 0.03 + 0.17 * w)] : o;
        const ax = k > 0 ? unit([axis[0] + rnd.normal(0, 0.05 + 0.22 * w), axis[1] + rnd.normal(0, 0.05 + 0.22 * w), axis[2] + rnd.normal(0, 0.05 + 0.22 * w)]) : axis;
        const sp = k === 0 ? spin : rnd.uniform(0, TAU);
        const [fx, fy, fz] = frame(ax, sp);
        const worldPts = loc.map((p) => [
          o2[0] + p[0] * fx[0] + p[1] * fy[0] + p[2] * fz[0],
          o2[1] + p[0] * fx[1] + p[1] * fy[1] + p[2] * fz[1],
          o2[2] + p[0] * fx[2] + p[1] * fy[2] + p[2] * fz[2],
        ]);
        const g = gap(worldPts, own);
        let hits = 0;
        for (let i = 0; i < g.length; i++) if (g[i] < 0.055) hits++;
        const cost = hits + 9 * norm3(sub3(o2, o)) + 3 * norm3(sub3(ax, axis));
        if (!best || cost < best[0]) best = [cost, o2, ax, sp];
      }
      return [best[1], best[2], best[3]];
    }

    function lily(o, axis, size, opened, isHero = false) {
      const own = heads.length;
      const P = [], extra = [];
      for (let k = 0; k < 6; k++) {
        const inner = k % 2;
        const j0 = clip(rng.normal(0, 1), -1.3, 1.3), j1 = clip(rng.normal(0, 1), -1.3, 1.3);
        const p0 = (((inner ? 40 : 62) + 2.5 * j0) * (0.45 + 0.55 * opened) * Math.PI) / 180;
        const p1 = (((inner ? 124 : 150) + 7 * j1) * Math.pow(opened, 1.3) * Math.PI) / 180;
        const L = size * rng.uniform(0.92, 1.12);
        P.push([(k * TAU) / 6 + rng.normal(0, 0.05), p0, p1, L, L * (inner ? 0.232 : 0.172) * rng.uniform(0.9, 1.1), 0.034 * inner]);
        extra.push([rng.uniform(0, TAU), rng.uniform(1.9, 2.9) * (isHero ? 0.5 : 0.85), rng.normal(0, 0.22)]);
      }
      const loc = petalLocal(P);
      let spin = isHero ? 0.5 : rng.uniform(0, TAU);
      if (!isHero) [o, axis, spin] = settle(loc, o, axis, spin, own);
      const [fx, fy, fz] = frame(axis, spin);
      const gId = sprout(o);
      heads.push(o);
      faces.push([o, axis]);
      for (const p of loc) {
        petals.push(
          o[0] + p[0] * fx[0] + p[1] * fy[0] + p[2] * fz[0],
          o[1] + p[0] * fx[1] + p[1] * fy[1] + p[2] * fz[1],
          o[2] + p[0] * fx[2] + p[1] * fy[2] + p[2] * fz[2]
        );
        owner.push(own);
      }
      const t0 = tAt(o[1] - 0.1);
      const bl0 = isHero ? 3.35 : t0 + 0.35 + rng.uniform(0, 0.25);
      if (isHero) {
        hero = add3(o, mul3(axis, 0.10));
        heroAxis = axis;
      }
      const tm = [t0, 0.42, bl0, isHero ? 0.95 : 1.0];
      const tone = isHero ? 0.45 : (own * 0.618) % 1.0;
      const rgb = [118 * (1 - tone) + 184 * tone, 2 * (1 - tone) + 20 * tone, 24 * (1 - tone) + 24 * tone];
      const deep = lin(rgb[0] + rng.normal(0, 3), rgb[1] + rng.normal(0, 3), rgb[2] + rng.normal(0, 3));
      const amber = lin(rng.normal(250, 3), rng.normal(168, 10), rng.normal(66, 10));

      for (let k = 0; k < 6; k++) {
        const [a, p0, p1, L, Wd, lift] = P[k];
        const [ph, wv, sw] = extra[k];
        const [px, pz] = turn(fx, fz, a);
        add(TEPAL, add3(o, mul3(axis, lift)), px, fy, pz, L, Wd, ph, [p0, p1, wv, sw], deep, M_LILY, amber, tm, L * L * 0.42);
      }
      for (let k = 0; k < 6; k++) {
        const [px, pz] = turn(fx, fz, ((k + 0.5) * TAU) / 6 + rng.normal(0, 0.14));
        const L = size * rng.uniform(0.56, 0.68);
        const prm = [(rng.normal(9, 4) * Math.PI) / 180, (rng.normal(60, 8) * (0.45 + 0.55 * opened) * Math.PI) / 180, 0.0098, 0.0];
        add(TUBE, o, px, fy, pz, L, 0, 0, prm, lin(172, 176, 92), M_STAMEN, lin(188, 92, 48), tm, 0.02);
        add(ANTHER, o, px, fy, pz, L, 0.071 * rng.uniform(0.88, 1.12), rng.normal(0, 0.5), prm, lin(112, 46, 12), M_POLLEN, lin(206, 118, 36), tm, 0.02);
      }
      const [px, pz] = turn(fx, fz, rng.uniform(0, TAU));
      const prm = [0.04, (38 * Math.PI) / 180, 0.0115, 0.0];
      add(TUBE, o, px, fy, pz, size * 0.80, 0, 0, prm, lin(140, 160, 78), M_STAMEN, lin(150, 150, 74), tm, 0.02);
      add(ANTHER, o, px, fy, pz, size * 0.80, 0.030, 0, [prm[0], prm[1], prm[2], 1.0], lin(96, 120, 48), M_STAMEN, lin(140, 158, 74), tm, 0.01);
      add(TUBE, o, px, fy, pz, size * 0.115, 0, 0, [0.0, 0.10, 0.027, 0.0], lin(84, 104, 36), M_STAMEN, lin(132, 140, 58), tm, 0.01);
      todo.push([o, axis, { own, gid: gId }]);
    }

    function bud(o, axis) {
      const L = rng.uniform(0.30, 0.44);
      const rnd = createRng(Math.floor(Math.abs(o[0]) * 1e4));
      let best = null;
      for (let k = 0; k < 140; k++) {
        const w = (0.02 + 0.30 * k / 140) * (k > 0 ? 1 : 0);
        const o2 = [o[0] + rnd.normal(0, w), o[1] + rnd.normal(0, w), o[2] + rnd.normal(0, w)];
        const pts = [];
        for (let i = 0; i < 7; i++) {
          const s = -0.1 + (1.15 * i) / 6;
          pts.push(add3(o2, mul3(axis, s * L)));
        }
        const g = minArr(gap(pts));
        const tip = add3(o2, mul3(axis, L * 0.5));
        let veil = 0;
        for (const [c, f] of faces) {
          const tc = sub3(tip, c);
          const h = dot3(tc, f);
          if (h > 0) veil += Math.max(0, 0.42 - norm3(sub3(tc, mul3(f, h))));
        }
        const cost = 40 * Math.max(0, 0.13 - g) + 2.5 * norm3(sub3(o2, o)) + 14 * veil;
        if (!best || cost < best[0]) best = [cost, o2];
      }
      o = best[1];
      const gId = sprout(o);
      const [fx, fy, fz] = frame(axis, rng.uniform(0, TAU));
      const t0 = tAt(o[1] - 0.1);
      const ripe = rng.rand();
      const cA = lin(150, 112, 40), cB = lin(170, 26, 24);
      const c0 = [cA[0] * (1 - ripe) + cB[0] * ripe, cA[1] * (1 - ripe) + cB[1] * ripe, cA[2] * (1 - ripe) + cB[2] * ripe];
      const startRow = rows.length;
      for (let k = 0; k < 6; k++) {
        const [px, pz] = turn(fx, fz, (k * TAU) / 6);
        add(TEPAL, o, px, fy, pz, L, L * 0.155, 0, [0.40, -0.40, 0.0, 0.10], c0, M_LILY, lin(196, 172, 84), [t0, 0.40, t0, 0.5], L * L * 0.22);
      }
      todo.push([o, axis, { rad: 0.012, gid: gId, span: [startRow, rows.length] }]);
    }

    function rose(o, d) {
      const axis = unit([d[0] + rng.normal(0, 0.12), d[1] + 0.25 + rng.normal(0, 0.12), d[2] + rng.normal(0, 0.12)]);
      const R = rng.uniform(0.34, 0.44);
      const rnd = createRng(Math.floor(Math.abs(o[0]) * 1e4) + 7);
      let best = null;
      for (let k = 0; k < 220; k++) {
        const w = k / 220;
        const nSig = 0.02 + 0.16 * w, dMove = rnd.uniform(0, 0.30) * w;
        const o2 = k > 0 ? [
          o[0] + rnd.normal(0, nSig) - d[0] * dMove,
          o[1] + rnd.normal(0, nSig) - d[1] * dMove,
          o[2] + rnd.normal(0, nSig) - d[2] * dMove,
        ] : o;
        const R2 = R * (1 - rnd.uniform(0, 0.24) * w);
        const c = add3(o2, mul3(axis, 0.34 * R2)), rad = 0.94 * R2;
        let cut = 0;
        for (let j = 0; j < owner.length; j++) {
          const dx = petals[j * 3] - c[0], dy = petals[j * 3 + 1] - c[1], dz = petals[j * 3 + 2] - c[2];
          if (dx * dx + dy * dy + dz * dz < rad * rad) cut++;
        }
        let hit = 0;
        for (const [a, b] of balls) hit += Math.max(0, rad + 0.86 * b - norm3(sub3(c, a)));
        const cost = cut + 60 * hit + 12 * norm3(sub3(o2, o)) + 20 * (R - R2);
        if (!best || cost < best[0]) best = [cost, o2, R2, c, rad];
      }
      o = best[1]; const Rfin = best[2], cFin = best[3], radFin = best[4];
      balls.push([cFin, radFin * 0.92]);
      const gId = sprout(o);
      const [fx, fy, fz] = frame(axis, rng.uniform(0, TAU));
      const t0 = tAt(o[1]);
      const n = 19;
      const base = [rng.normal(42, 7), rng.normal(2, 1), rng.normal(13, 3)];
      const baseLin = lin(base[0], base[1], base[2]);
      for (let k = 0; k < n; k++) {
        const q = k / (n - 1);
        const mul = rng.uniform(0.85, 1.15);
        add(ROSE, o, fx, fy, fz, Rfin, 0, k * 2.39996 + rng.normal(0, 0.16),
          [q, rng.uniform(0, TAU), rng.uniform(0.75, 1.25), 1.85 - 0.85 * q],
          mul3(baseLin, mul), M_ROSE, lin(116, 8, 30),
          [t0 + 0.12 * q, 0.35, t0 + 0.25, 0.9], Rfin * Rfin * (0.16 + 0.42 * q));
      }
      todo.push([sub3(o, mul3(axis, 0.05)), axis, { rad: 0.022, gid: gId }]);
    }

    function stem(top, axis, rad = 0.017, c0 = [58, 82, 40], foot = true, own = -1, gidOverride = null) {
      const h = [top[0], 0, top[2]];
      const a = rng.uniform(0, TAU), q = 0.10 * Math.sqrt(rng.rand());
      const p0 = [TIE[0] + q * Math.cos(a), TIE[1], TIE[2] + q * Math.sin(a)];
      const d = sub3(top, p0);
      const dNorm = norm3(d);
      let best = null;
      for (let k = 0; k < 60; k++) {
        const w = Math.min(1.0, 0.25 + k / 30);
        const sig1 = 0.03 + 0.10 * w * (k > 0 ? 1 : 0);
        const sig2 = 0.16 * w * (k > 0 ? 1 : 0);
        const c1 = [0.10 * h[0] + rng.normal(0, sig1), 0.42 * d[1] + 0.12 + rng.normal(0, sig1), 0.10 * h[2] + rng.normal(0, sig1)];
        const c2 = [d[0] - axis[0] * 0.34 * dNorm + rng.normal(0, sig2), d[1] - axis[1] * 0.34 * dNorm + rng.normal(0, sig2), d[2] - axis[2] * 0.34 * dNorm + rng.normal(0, sig2)];
        const pts = [];
        for (let i = 0; i < 14; i++) {
          const x = 0.30 + (0.62 * i) / 13, ix = 1 - x;
          pts.push([
            p0[0] + 3 * ix * ix * x * c1[0] + 3 * ix * x * x * c2[0] + x * x * x * d[0],
            p0[1] + 3 * ix * ix * x * c1[1] + 3 * ix * x * x * c2[1] + x * x * x * d[1],
            p0[2] + 3 * ix * ix * x * c1[2] + 3 * ix * x * x * c2[2] + x * x * x * d[2],
          ]);
        }
        const g = minArr(gap(pts, own));
        if (!best || g > best[0]) best = [g, c1, c2];
        if (g > 0.05) break;
      }
      const [, c1, c2] = best;
      if (gidOverride !== null) gid = gidOverride;
      const col = lin(c0[0] + rng.normal(0, 7), c0[1] + rng.normal(0, 7), c0[2] + rng.normal(0, 7));
      add(STEM, p0, c1, c2, d, 0, 0, rng.uniform(0, TAU), [rad, rad * 0.72, 0, 0], col, M_STEM, lin(112, 60, 36), [0, 0.30, 0, 1], 0.16);
      if (foot) {
        gid = 0;
        const e = [-0.30 * h[0] + rng.normal(0, 0.05), -rng.uniform(0.50, 0.72), -0.30 * h[2] + rng.normal(0, 0.05)];
        const uc1 = unit(c1), eLen = norm3(e);
        add(STEM, p0, mul3(uc1, -eLen * 0.34), sub3(mul3(e, 0.68), mul3(uc1, 0.05)), e, 0, 0,
          rng.uniform(0, TAU), [rad * 1.05, rad * 1.10, 1, 0], col, M_STEM, lin(112, 84, 46), [0, 0.30, 0, 1], 0.16);
      }
    }

    function pierces(R) {
      const pts = [];
      for (let i = 0; i < 60; i++) {
        const x = 0.3 + (0.7 * i) / 59, ix = 1 - x;
        pts.push([
          R[0] + 3 * ix * ix * x * R[4] + 3 * ix * x * x * R[8] + x * x * x * R[12],
          R[1] + 3 * ix * ix * x * R[5] + 3 * ix * x * x * R[9] + x * x * x * R[13],
          R[2] + 3 * ix * ix * x * R[6] + 3 * ix * x * x * R[10] + x * x * x * R[14],
        ]);
      }
      return minArr(gap(pts, -1, false)) < 0.04;
    }

    function berries(o, d) {
      const own = createRng(Math.floor(Math.abs(o[0] * 1e4)));
      const t0 = tAt(o[1]);
      sprout(o);
      stem(o, unit([d[0], d[1] + 0.5, d[2]]), 0.010, [70, 44, 30], false);
      for (let b = 0; b < 8; b++) {
        let v = unit([d[0] + rng.normal(0, 0.75), d[1] + 0.5 + rng.normal(0, 0.75), d[2] + rng.normal(0, 0.75)]);
        const q = [o[0] + rng.normal(0, 0.02), o[1] + rng.normal(0, 0.02), o[2] + rng.normal(0, 0.02)];
        let L = rng.uniform(0.08, 0.19);
        const z = rng.uniform(0.060, 0.080);
        let free = false, fx, fy, fz, tip;
        for (let k = 0; k < 60; k++) {
          [fx, fy, fz] = frame(v);
          tip = add3(q, mul3(add3(mul3(fx, 0.28), mul3(fy, 0.94)), L));
          free = minArr(gap([add3(tip, mul3(v, 0.015))])) > 0.065;
          if (free) break;
          v = unit([d[0] + own.normal(0, 0.95), d[1] + 0.5 + own.normal(0, 0.95), d[2] + own.normal(0, 0.95)]);
          L = own.uniform(0.08, 0.24);
        }
        if (!free) { rng.rand(); rng.rand(); continue; }
        add(TUBE, q, fx, fy, fz, L, 0, 0, [0.0, 0.5, 0.0045, 0], lin(70, 44, 30), M_STAMEN, lin(80, 50, 34), [t0, 0.3, 0, 1], 0.004);
        add(TUBE, sub3(tip, mul3(v, 0.02)), fx, fy, fz, z, 0, 0, [0.0, 0.0, z * 0.44, 1], lin(66, 4, 16), M_BERRY, lin(140, 20, 34), [t0 + 0.1, 0.3, 0, 1], 0.010);
      }
    }

    function foliage() {
      for (let i = 0; i < 58; i++) {
        const low = i < 22;
        const az = rng.uniform(0, TAU);
        const el = ((low ? rng.uniform(-30, 10) : rng.uniform(0, 78)) * Math.PI) / 180;
        const d = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
        let o;
        if (low) {
          const y = rng.uniform(-1.05, -0.25);
          const r0 = 0.10 + 0.26 * (y + 1.42);
          o = [r0 * Math.cos(az), y, r0 * Math.sin(az)];
        } else {
          o = [DOME_C[0] + d[0] * 0.60, DOME_C[1] + d[1] * 0.80, DOME_C[2] + d[2] * 0.60];
        }
        const L = rng.uniform(0.62, 1.05) * (low ? 0.85 : 1.0);
        let best = null;
        for (let k = 0; k < 50; k++) {
          const sig = 0.2 + 0.012 * k;
          const F = frame(unit([d[0] + rng.normal(0, sig), d[1] + 0.55 + rng.normal(0, sig), d[2] + rng.normal(0, sig)]), rng.uniform(0, TAU));
          const b0 = (rng.uniform(0, 20) * Math.PI) / 180, b1 = (rng.uniform(45, 105) * Math.PI) / 180;
          const pts = [];
          let cx = 0, cy = 0;
          for (let xi = 0; xi < 20; xi++) {
            const x = (xi + 0.5) / 20;
            const an = b0 + (b1 - b0) * Math.pow(x, 1.2);
            cx += (Math.sin(an) * L) / 20;
            cy += (Math.cos(an) * L) / 20;
            if (!low && xi < 5) continue;
            pts.push(add3(o, add3(mul3(F[0], cx), mul3(F[1], cy))));
          }
          const g = minArr(gap(pts));
          if (!best || g > best[0]) best = [g, F, b0, b1];
          if (g > 0.07) break;
        }
        const [g, F, b0, b1] = best;
        if (g < 0.0) continue;
        sprout(o);
        const t0 = tAt(o[1]) + 0.08;
        add(LEAF, o, F[0], F[1], F[2], L, L * rng.uniform(0.060, 0.095), rng.uniform(0, TAU),
          [b0, b1, rng.uniform(4.0, 8.0) * rng.choice([-1, 1]), rng.normal(0, 0.5)],
          lin(30 + rng.normal(0, 6), 50 + rng.normal(0, 6), 30 + rng.normal(0, 6)), M_LEAF, lin(84, 100, 52),
          [t0, 0.4, t0, 0.8], L * L * 0.22);
      }
    }

    function tie() {
      gid = 0;
      const c0 = lin(74, 4, 16), c1 = lin(150, 60, 40);
      const t0 = tAt(-1.45);
      const ys = [-1.512, -1.474, -1.434, -1.396, -1.356];
      for (let i = 0; i < ys.length; i++) {
        add(KNOT, [0, ys[i], 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.150 + 0.003 * (i % 2), 0.0255, i * 1.3, [0.007, 0, 0, 0], c0, M_SATIN, c1, [t0, 0.35, 0, 1], 0.12);
      }
      add(KNOT, [0, -1.434, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.158, 0.027, 0.9, [0.060, 0, 0, 0], c0, M_SATIN, c1, [t0 + 0.05, 0.35, 0, 1], 0.12);
      const a = Math.PI / 2 - spinFn(5.0) + 0.35;
      for (const [da, out, drop, w, amp] of [[-0.10, 0.30, -0.86, 0.052, 0.10], [0.35, 0.40, -0.70, 0.046, -0.12], [0.15, 0.16, -0.52, 0.038, 0.07]]) {
        const f = [Math.cos(a + da), 0, Math.sin(a + da)];
        const r = [-f[2], 0, f[0]];
        const k = add3(TIE, mul3(f, 0.155));
        add(RIBBON, k,
          [f[0] * 0.16, 0.02, f[2] * 0.16],
          [f[0] * 0.10 + r[0] * amp * 2.2, drop * 0.55, f[2] * 0.10 + r[2] * amp * 2.2],
          [f[0] * 0.12 + r[0] * out * Math.sign(amp), drop, f[2] * 0.12 + r[2] * out * Math.sign(amp)],
          1.2, w, rng.uniform(0, TAU), [0, amp, 0, 0], c0, M_SATIN, c1, [t0 + 0.15, 0.4, 0, 1], 0.30);
      }
    }

    // Compose bouquet
    const tall = unit([0.75, 0, -0.66]);
    const spot = (d, rh, rv) => {
      const lean = d[0] * tall[0] + d[2] * tall[2];
      return [DOME_C[0] + d[0] * rh, DOME_C[1] + d[1] * rv * (1 + 0.34 * lean + 0.20 * d[1]), DOME_C[2] + d[2] * rh];
    };
    lily(add3(DOME_C, mul3(HERO_DIR, 1.30)), HERO_DIR, 0.84, 1.0, true);
    for (const d of spread(9, 12, 84, [HERO_DIR], 21, 2.0)) {
      const p = spot(d, rng.uniform(0.92, 1.16), rng.uniform(1.22, 1.50));
      lily(p, unit([d[0] + rng.normal(0, 0.20), d[1] * 0.7 + 0.22 + rng.normal(0, 0.20), d[2] + rng.normal(0, 0.20)]), rng.uniform(0.58, 0.76), rng.uniform(0.62, 1.0));
    }
    for (const [p, ax, sz, op] of [[[-0.98, -0.16, 0.62], [-0.75, -0.05, 0.60], 0.66, 0.95], [[-0.92, -0.46, 0.02], [-0.85, -0.35, 0.10], 0.56, 0.78]]) {
      lily(p, unit(ax), sz, op);
    }
    for (const [az, el, rh, rv] of [[-50, 66, 1.0, 2.05], [-20, 48, 1.25, 1.85], [-95, 52, 1.1, 1.90], [30, 60, 1.0, 1.75], [150, 30, 1.50, 1.5], [205, -10, 1.16, 1.5], [134, -6, 1.40, 1.4], [235, 46, 1.2, 1.7]]) {
      const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
      const d = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)];
      bud([DOME_C[0] + d[0] * rh, DOME_C[1] + d[1] * rv, DOME_C[2] + d[2] * rh], unit([d[0], d[1] * 0.2 + (el < 40 ? -0.35 : 0.5), d[2]]));
    }
    const lilDirs = heads.map((p) => unit(sub3(p, DOME_C)));
    for (const d of spread(9, -8, 72, lilDirs, 4, 1.5)) {
      const sc = rng.uniform(0.94, 1.08);
      rose([DOME_C[0] + d[0] * 0.72 * sc, DOME_C[1] + d[1] * 0.86 * sc, DOME_C[2] + d[2] * 0.72 * sc], d);
    }
    const dropSpans = [];
    for (const [top, axis, kw] of todo) {
      const sp = kw.span, n0 = rows.length;
      stem(top, axis, kw.rad || 0.017, [58, 82, 40], true, kw.own !== undefined ? kw.own : -1, kw.gid);
      if (sp && pierces(rows[n0])) {
        rows.splice(n0);
        area.splice(n0);
        dropSpans.push(sp);
      }
    }
    dropSpans.sort((a, b) => b[0] - a[0]);
    for (const [a, b] of dropSpans) {
      rows.splice(a, b - a);
      area.splice(a, b - a);
    }
    for (const d of spread(9, 5, 80, lilDirs, 8, 0.6)) berries(spot(d, 1.02, 1.36), d);
    foliage();
    tie();

    const NP = rows.length;
    const data = new Float32Array(NP * 36);
    let lilIdx = 0;
    for (let i = 0; i < NP; i++) {
      const r = rows[i];
      r[32] = i;
      const gId = r[33];
      const arm = sub3(anchor[gId], TIE);
      r[34] = norm3(arm);
      if (r[3] === TEPAL && r[18] > 0) {
        r[35] = lilIdx % 2;
        lilIdx++;
      }
      data.set(r, i * 36);
    }
    return { data, area, NP, anchor, hero, heroAxis, TIE };
  }

  function buildSway(bq, spinFn) {
    const SHZ = 60, STEP = 180, PRE = 3.0, AIR = 0.62;
    const NP = bq.NP, d = bq.data;
    const A = bq.anchor;
    const NA = A.length;
    const arm = A.map((a) => sub3(a, bq.TIE));
    const ln = arm.map((a) => norm3(a) || 1);
    const up = arm.map((a, i) => mul3(a, 1 / ln[i]));
    const rnd = createRng(77);
    const om = ln.map((l) => TAU * clip((1.25 * 1.9) / l, 0.95, 2.1) * rnd.uniform(0.93, 1.07));

    const kd = new Int32Array(NP), gid = new Int32Array(NP);
    const nrmX = new Float32Array(NP), nrmY = new Float32Array(NP), nrmZ = new Float32Array(NP);
    const wp = new Float32Array(NP), gain = new Float32Array(NP);
    const ribIdx = [], heroIdx = [];
    let heroGid = 0;

    for (let i = 0; i < NP; i++) {
      const o = i * 36;
      kd[i] = Math.round(d[o + 3]);
      gid[i] = Math.round(d[o + 33]);
      if (kd[i] === RIBBON) ribIdx.push(i);
      const mid = 0.5 * (d[o + 16] + d[o + 17]);
      if (kd[i] === ROSE) {
        nrmX[i] = d[o + 8]; nrmY[i] = d[o + 9]; nrmZ[i] = d[o + 10];
      } else {
        const cm = Math.cos(mid), smm = Math.sin(mid);
        nrmX[i] = cm * d[o + 4] - smm * d[o + 8];
        nrmY[i] = cm * d[o + 5] - smm * d[o + 9];
        nrmZ[i] = cm * d[o + 6] - smm * d[o + 10];
      }
      let f0 = 3.0, g = 0.0;
      if (kd[i] === TEPAL) {
        f0 = rnd.uniform(1.7, 2.5);
        g = d[o + 18] === 0 ? 1.5 : 13.0;
      } else if (kd[i] === LEAF) {
        f0 = rnd.uniform(1.1, 1.8); g = 11.0;
      } else if (kd[i] === TUBE) {
        f0 = rnd.uniform(2.8, 3.6);
        g = d[o + 19] > 0.5 ? 0.0 : 8.0;
      } else if (kd[i] === ROSE) {
        f0 = 2.2 + 0.05 * (gid[i] % 7); g = 4.0;
      }
      wp[i] = TAU * f0;
      gain[i] = g;
      if (kd[i] === TEPAL && Math.hypot(d[o] - bq.hero[0], d[o + 1] - bq.hero[1], d[o + 2] - bq.hero[2]) < 0.16) {
        heroIdx.push(i);
        heroGid = gid[i];
      }
    }

    const tang = A.map((a) => {
      const l = Math.hypot(a[0], a[2]) + 1e-9;
      return [-a[2] / l, 0, a[0] / l];
    });
    const tPass = A.map((a) => T_HIT + ((clip(a[1], Y_LOW, Y_TOP) - Y_LOW) / (Y_TOP - Y_LOW)) * (T_RISE - T_HIT));
    const near = A.map((a) => Math.exp(-(Math.pow(a[0] - bq.hero[0], 2) + Math.pow(a[1] - bq.hero[1], 2) + Math.pow(a[2] - bq.hero[2], 2)) / (0.55 * 0.55)));

    const D = new Float64Array(NA * 3), V = new Float64Array(NA * 3);
    const E = new Float64Array(ribIdx.length * 3), W = new Float64Array(ribIdx.length * 3);
    const q = new Float64Array(NP), v = new Float64Array(NP);
    const dt = 1 / STEP, every = STEP / SHZ;
    const frames = Math.floor(T_END * SHZ) + 2;
    const tab = new Float32Array(frames * NP * 4);
    const tipx = add3(bq.TIE, [0, -0.6, 0.2]);

    const gusts = [
      [0.21, 1.0, 1.1, 0.5, 0.4, 0.4],
      [0.37, 0.7, -0.6, 0.9, 1.0, 2.1],
      [0.63, 0.45, 1.5, -0.7, 0.6, 4.0],
      [1.05, 0.25, -1.2, 1.4, 1.1, 1.2],
    ];
    const airAt = (x, y, z, t) => {
      let ax = 0, ay = 0, az = 0;
      for (const [f, g, kx, ky, kz, ph] of gusts) {
        const w = TAU * f * t - (x * kx + y * ky + z * kz) + ph;
        ax += g * Math.sin(w);
        ay += g * 0.22 * Math.sin(1.3 * w + 1);
        az += g * 0.7 * Math.cos(w * 0.9 + ph);
      }
      return [ax * AIR, ay * AIR, az * AIR];
    };

    const aBuf = new Float64Array(NA * 3), fBuf = new Float64Array(NA * 3);
    const kStart = -Math.floor(PRE * STEP), kEnd = (frames - 1) * every;
    for (let k = kStart; k <= kEnd; k++) {
      const t = k * dt;
      const th = spinFn(clip(t, 0, T_END));
      const cth = Math.cos(th), sth = Math.sin(th);
      const divePush = Math.exp(-Math.pow((t - T_DIVE) / 0.13, 2)) * 2.6;
      for (let g = 0; g < NA; g++) {
        const px = A[g][0] + D[g * 3], py = A[g][1] + D[g * 3 + 1], pz = A[g][2] + D[g * 3 + 2];
        const wx = cth * px - sth * pz, wz = sth * px + cth * pz;
        const ar = airAt(wx, py, wz, t);
        let ax = cth * ar[0] + sth * ar[2], ay = ar[1], az = -sth * ar[0] + cth * ar[2];
        const wind = 1.5 * Math.exp(-Math.pow((t - tPass[g] - 0.15) / 0.34, 2));
        ax += tang[g][0] * wind; az += tang[g][2] * wind;
        aBuf[g * 3] = ax; aBuf[g * 3 + 1] = ay; aBuf[g * 3 + 2] = az;

        const dax = ax - bq.heroAxis[0] * near[g] * divePush;
        const day = ay - bq.heroAxis[1] * near[g] * divePush;
        const daz = az - bq.heroAxis[2] * near[g] * divePush;
        const o2 = om[g] * om[g], dmp = 2 * 0.17 * om[g];
        let fx = dax - o2 * D[g * 3] - dmp * V[g * 3];
        let fy = day - o2 * D[g * 3 + 1] - dmp * V[g * 3 + 1];
        let fz = daz - o2 * D[g * 3 + 2] - dmp * V[g * 3 + 2];
        const dotU = fx * up[g][0] + fy * up[g][1] + fz * up[g][2];
        fx -= up[g][0] * dotU; fy -= up[g][1] * dotU; fz -= up[g][2] * dotU;
        if (g === 0) { fx = fy = fz = 0; }
        fBuf[g * 3] = fx; fBuf[g * 3 + 1] = fy; fBuf[g * 3 + 2] = fz;
        V[g * 3] += fx * dt; V[g * 3 + 1] += fy * dt; V[g * 3 + 2] += fz * dt;
        D[g * 3] += V[g * 3] * dt; D[g * 3 + 1] += V[g * 3 + 1] * dt; D[g * 3 + 2] += V[g * 3 + 2] * dt;
      }

      const b0 = 3.0 * Math.exp(-Math.pow((t - BEATS[0] - 0.14) / 0.09, 2)) + 3.0 * Math.exp(-Math.pow((t - BEATS[1] - 0.14) / 0.09, 2));
      for (let i = 0; i < NP; i++) {
        const g = gid[i];
        const push = (aBuf[g * 3] * nrmX[i] + aBuf[g * 3 + 1] * nrmY[i] + aBuf[g * 3 + 2] * nrmZ[i]) * gain[i]
          - 1.3 * (fBuf[g * 3] * nrmX[i] + fBuf[g * 3 + 1] * nrmY[i] + fBuf[g * 3 + 2] * nrmZ[i]);
        let acc = push - wp[i] * wp[i] * q[i] - 2 * 0.15 * wp[i] * v[i];
        if (kd[i] === TEPAL && g === heroGid) acc += b0;
        v[i] += acc * dt;
        q[i] += v[i] * dt;
      }

      const wTipX = cth * tipx[0] - sth * tipx[2], wTipZ = sth * tipx[0] + cth * tipx[2];
      const arTip = airAt(wTipX, tipx[1], wTipZ, t);
      const rax = (cth * arTip[0] + sth * arTip[2]) * 2.0, raz = (-sth * arTip[0] + cth * arTip[2]) * 2.0;
      const rw = TAU * 0.9;
      for (let ri = 0; ri < ribIdx.length; ri++) {
        W[ri * 3] += (rax - rw * rw * E[ri * 3] - 2 * 0.13 * rw * W[ri * 3]) * dt;
        W[ri * 3 + 1] += (-rw * rw * E[ri * 3 + 1] - 2 * 0.13 * rw * W[ri * 3 + 1]) * dt;
        W[ri * 3 + 2] += (raz - rw * rw * E[ri * 3 + 2] - 2 * 0.13 * rw * W[ri * 3 + 2]) * dt;
        E[ri * 3] += W[ri * 3] * dt; E[ri * 3 + 1] += W[ri * 3 + 1] * dt; E[ri * 3 + 2] += W[ri * 3 + 2] * dt;
      }

      if (k >= 0 && k % every === 0) {
        const f = k / every;
        const base = f * NP * 4;
        for (let i = 0; i < NP; i++) {
          const g = gid[i];
          tab[base + i * 4] = D[g * 3];
          tab[base + i * 4 + 1] = D[g * 3 + 1];
          tab[base + i * 4 + 2] = D[g * 3 + 2];
          tab[base + i * 4 + 3] = q[i];
        }
        for (let ri = 0; ri < ribIdx.length; ri++) {
          const idx = ribIdx[ri];
          tab[base + idx * 4] = E[ri * 3];
          tab[base + idx * 4 + 1] = E[ri * 3 + 1];
          tab[base + idx * 4 + 2] = E[ri * 3 + 2];
        }
      }
    }

    for (let f = 0; f < frames; f++) {
      const base = f * NP * 4;
      for (let i = 0; i < NP; i++) {
        if (kd[i] === ANTHER && i > 0) tab[base + i * 4 + 3] = tab[base + (i - 1) * 4 + 3];
        tab[base + i * 4 + 3] = 0.20 * Math.tanh(tab[base + i * 4 + 3] / 0.20);
      }
    }

    const headIdx = heroIdx[0] || 0;
    function head(t) {
      const x = Math.min(Math.max(t, 0) * SHZ, frames - 1.001);
      const f = Math.floor(x), fr = x - f;
      const b0 = (f * NP + headIdx) * 4, b1 = ((f + 1) * NP + headIdx) * 4;
      return [
        tab[b0] * (1 - fr) + tab[b1] * fr,
        tab[b0 + 1] * (1 - fr) + tab[b1 + 1] * fr,
        tab[b0 + 2] * (1 - fr) + tab[b1 + 2] * fr,
      ];
    }
    return { tab, frames, SHZ, head };
  }

  function hermite3(x, p0, m0, p1, m1) {
    const x2 = x * x, x3 = x2 * x;
    const h00 = 2 * x3 - 3 * x2 + 1, h10 = x3 - 2 * x2 + x, h01 = -2 * x3 + 3 * x2, h11 = x3 - x2;
    return [
      h00 * p0[0] + h10 * m0[0] + h01 * p1[0] + h11 * m1[0],
      h00 * p0[1] + h10 * m0[1] + h01 * p1[1] + h11 * m1[1],
      h00 * p0[2] + h10 * m0[2] + h01 * p1[2] + h11 * m1[2],
    ];
  }

  function buildSparks(hero, spinFn) {
    const HZ = 240, n = Math.floor(T_END * HZ);
    const tab = new Float32Array(2 * n * 4);
    const hit = [0.0, -1.42, 0.42];
    const rNodesY = [-2.0, -1.4, 0.4, 1.0, 1.95], rNodesV = [0.62, 0.50, 1.72, 1.80, 0.85];

    for (let k = 0; k < 2; k++) {
      const sgn = k === 0 ? 1 : -1;
      const S = [0.36 * sgn, -1.42 + 0.24 * sgn, 0.42];
      const V = [-0.45 * sgn, -1.5 * sgn, 0.0];
      const A = [0.0, -1.30, 0.1];
      const B = [-0.62 * sgn, -1.52 - 0.34 * sgn, 0.10];
      const C = [0.45 * sgn, -1.42 + 0.70 * sgn, 0.36];
      const tsOut = [T_OUT, T_OUT + 0.394 * (T_END - T_OUT), T_OUT + 0.770 * (T_END - T_OUT), T_END];
      const psOut = [A, B, C, S];
      const vsOut = [
        [-0.8 * sgn, 0.2, 0],
        mul3(sub3(psOut[2], psOut[0]), 1 / (tsOut[2] - tsOut[0])),
        mul3(sub3(psOut[3], psOut[1]), 1 / (tsOut[3] - tsOut[1])),
        V,
      ];

      for (let i = 0; i < n; i++) {
        const t = i / HZ;
        let p;
        if (t < T_HIT) {
          p = hermite3(t / T_HIT, S, mul3(V, T_HIT), hit, [-2.6 * sgn * T_HIT, 0.5 * sgn * T_HIT, 0]);
        } else if (t < T_DIVE) {
          const x = (t - T_HIT) / (T_RISE - T_HIT);
          let y = Y_LOW + (Y_TOP - Y_LOW) * x;
          if (x < 0.12) y = hit[1] + (y - hit[1]) * sm(x / 0.12);
          if (x > 1) y = Y_TOP;
          const ph = PHI0 + OMEGA * (t - T_HIT) + k * Math.PI;
          const r = interp1D(y, rNodesY, rNodesV) * sm(x / 0.10);
          const smx = 1 - sm(x / 0.10);
          const q = [r * Math.cos(ph) + hit[0] * smx, y, r * Math.sin(ph) + hit[2] * smx];
          const hw = rotY(hero, spinFn(t));
          const e = Math.pow(sm((t - (T_RISE - 0.15)) / (T_DIVE - T_RISE + 0.15)), 1.3);
          p = [q[0] * (1 - e) + hw[0] * e, q[1] * (1 - e) + hw[1] * e, q[2] * (1 - e) + hw[2] * e];
        } else if (t < T_OUT) {
          p = rotY(hero, spinFn(t));
        } else {
          let seg = 0;
          if (t >= tsOut[2]) seg = 2; else if (t >= tsOut[1]) seg = 1;
          const d = tsOut[seg + 1] - tsOut[seg];
          p = hermite3((t - tsOut[seg]) / d, psOut[seg], mul3(vsOut[seg], d), psOut[seg + 1], mul3(vsOut[seg + 1], d));
        }
        let inten = t < T_DIVE ? 1.0 : 0.0;
        inten *= 1 - sm((t - (T_DIVE - 0.06)) / 0.06);
        if (t >= T_OUT) inten = Math.max(inten, sm((t - T_OUT) / 0.45));
        const o = (k * n + i) * 4;
        tab[o] = p[0]; tab[o + 1] = p[1]; tab[o + 2] = p[2]; tab[o + 3] = inten;
      }
    }
    return {
      tab,
      n,
      at(k, t) {
        const x = (((t % T_END) + T_END) % T_END) * HZ;
        const i = Math.floor(x) % n, i1 = (i + 1) % n, f = x - Math.floor(x);
        const o0 = (k * n + i) * 4, o1 = (k * n + i1) * 4;
        return [
          tab[o0] * (1 - f) + tab[o1] * f,
          tab[o0 + 1] * (1 - f) + tab[o1 + 1] * f,
          tab[o0 + 2] * (1 - f) + tab[o1 + 2] * f,
          tab[o0 + 3] * (1 - f) + tab[o1 + 3] * f,
        ];
      },
    };
  }

  function buildCamera(hero, spinFn) {
    const KEYS = [
      [0.00, -1.42, Math.log(4.3), 4, 0, 0.0],
      [0.50, -1.30, Math.log(4.7), 5, 1, 0.0],
      [1.40, -0.80, Math.log(9.8), 19, 8, 0.0],
      [3.40, -0.30, Math.log(12.6), 15, 30, 0.0],
      [4.10, -0.28, Math.log(12.0), 15, 38, 0.0],
      [7.60, 0.05, Math.log(4.4), 20, 32, 0.97],
      [9.00, 0.05, Math.log(3.6), 22, 28, 1.0],
      [9.80, 0.05, Math.log(4.1), 21, 21, 0.95],
      [11.2, 0.22, Math.log(12.4), 13, 2, 0.0],
      [12.4, -0.35, Math.log(11.0), 9, -2, 0.0],
      [T_END, -1.42, Math.log(4.3), 4, 0, 0.0],
    ];
    const n = KEYS.length;
    const m = Array.from({ length: n }, () => [0, 0, 0, 0, 0]);
    for (let i = 1; i < n - 1; i++) {
      const dt0 = KEYS[i][0] - KEYS[i - 1][0], dt1 = KEYS[i + 1][0] - KEYS[i][0];
      for (let j = 1; j < 6; j++) {
        const a = (KEYS[i][j] - KEYS[i - 1][j]) / dt0;
        const b = (KEYS[i + 1][j] - KEYS[i][j]) / dt1;
        m[i][j - 1] = a * b > 0 ? (2 * a * b) / (a + b) : 0;
      }
    }
    const dt0 = KEYS[1][0] - KEYS[0][0];
    for (let j = 1; j < 6; j++) {
      const d0 = (0.5 * (KEYS[1][j] - KEYS[0][j])) / dt0;
      m[0][j - 1] = d0;
      m[n - 1][j - 1] = d0;
    }
    return function (t) {
      let idx = 0;
      for (let i = 0; i < n - 1; i++) if (t >= KEYS[i][0]) idx = i;
      idx = Math.min(idx, n - 2);
      const dt = KEYS[idx + 1][0] - KEYS[idx][0];
      const x = clip((t - KEYS[idx][0]) / dt, 0, 1);
      const x2 = x * x, x3 = x2 * x;
      const h00 = 2 * x3 - 3 * x2 + 1, h10 = x3 - 2 * x2 + x, h01 = -2 * x3 + 3 * x2, h11 = x3 - x2;
      const vals = [0, 0, 0, 0, 0];
      for (let j = 0; j < 5; j++) {
        vals[j] = h00 * KEYS[idx][j + 1] + h10 * m[idx][j] * dt + h01 * KEYS[idx + 1][j + 1] + h11 * m[idx + 1][j] * dt;
      }
      const [y, ld, elDeg, azDeg, w] = vals;
      const hPos = rotY(hero, spinFn(t));
      const tgt = [hPos[0] * w, y * (1 - w) + hPos[1] * w, hPos[2] * w];
      const el = (elDeg * Math.PI) / 180, az = (azDeg * Math.PI) / 180, d = Math.exp(ld);
      const eye = [
        tgt[0] + d * Math.sin(az) * Math.cos(el),
        tgt[1] + d * Math.sin(el),
        tgt[2] + d * Math.cos(az) * Math.cos(el),
      ];
      return { eye, tgt };
    };
  }

  function lookAtColMajor(eye, tgt, up = [0, 1, 0]) {
    const f = unit(sub3(tgt, eye));
    const s = unit(cross3(f, up));
    const u = cross3(s, f);
    return new Float32Array([
      s[0], u[0], -f[0], 0,
      s[1], u[1], -f[1], 0,
      s[2], u[2], -f[2], 0,
      -dot3(s, eye), -dot3(u, eye), dot3(f, eye), 1,
    ]);
  }

  function mulMat4(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function perspectiveColMajor(fovDeg, asp, n, f) {
    const k = 1 / Math.tan((fovDeg * Math.PI) / 360);
    return new Float32Array([
      k / asp, 0, 0, 0,
      0, k, 0, 0,
      0, -SHIFT, (f + n) / (n - f), -1,
      0, 0, (2 * f * n) / (n - f), 0,
    ]);
  }

  function orthoColMajor(r, n, f) {
    return new Float32Array([
      1 / r, 0, 0, 0,
      0, 1 / r, 0, 0,
      0, 0, -2 / (f - n), 0,
      0, 0, -(f + n) / (f - n), 1,
    ]);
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
    const CELL = Math.max(2, Math.round((4 * Math.min(W, H)) / 1080));

    const rng = createRng(14);
    const spinFn = buildSpin();
    const bq = buildBouquet(rng, spinFn);
    const sway = buildSway(bq, spinFn);
    const sparks = buildSparks(bq.hero, spinFn);
    const camFn = buildCamera(bq.hero, spinFn);

    const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
#define PI 3.14159265
#define TAU 6.2831853
struct Patch { vec4 o, ax, ay, az, prm, c0, c1, tm, ex; };
uniform sampler2D uPatchTex, uPathTex, uSwayTex;
uniform int NP, PATH_N;
uniform float SHZ, LIVE;
uniform vec2 BEAT;
uniform float TLIGHT, T, TH, HITT, RISE, OMG, PH0, TH0, SPN, YLO, YHI, TBURN, TEND;
uniform vec3 HERO, DOME;

Patch getPatch(int id) {
  Patch p;
  p.o   = texelFetch(uPatchTex, ivec2(0, id), 0);
  p.ax  = texelFetch(uPatchTex, ivec2(1, id), 0);
  p.ay  = texelFetch(uPatchTex, ivec2(2, id), 0);
  p.az  = texelFetch(uPatchTex, ivec2(3, id), 0);
  p.prm = texelFetch(uPatchTex, ivec2(4, id), 0);
  p.c0  = texelFetch(uPatchTex, ivec2(5, id), 0);
  p.c1  = texelFetch(uPatchTex, ivec2(6, id), 0);
  p.tm  = texelFetch(uPatchTex, ivec2(7, id), 0);
  p.ex  = texelFetch(uPatchTex, ivec2(8, id), 0);
  return p;
}

float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h31(float p){ vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
  return fract((q.xxy+q.yzz)*q.zyx); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float sst(float a,float b,float x){ return smoothstep(a,b,x); }
vec3 rotY(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z); }

vec3 spine(float L,float p0,float p1,float s,float pw){
  vec2 q=vec2(0); const int N=10; float ds=s/float(N);
  for(int i=0;i<N;i++){ float a=mix(p0,p1,pow((float(i)+.5)*ds,pw)); q+=vec2(sin(a),cos(a))*ds; }
  return vec3(q*L, mix(p0,p1,pow(max(s,1e-4),pw)));
}

float bloomOf(Patch p){ float x=clamp((T-p.tm.z)/p.tm.w,0.,1.);
  float e=1.-pow(1.-x,3.); return e + .10*sin(x*PI)*x; }

float tepW(Patch p,float s){
  if(p.prm.z==0.) return 3.15*pow(s+.012,.74)*pow(max(1.-s,0.),.98);
  return 2.77*pow(s+.010,.66)*pow(max(1.-s,0.),.80); }

vec3 surf0(Patch p, float s, float u, float b, float FLEX){
  int k=int(p.o.w+.5);
  vec3 o=p.o.xyz, ax=p.ax.xyz, ay=p.ay.xyz, az=p.az.xyz;
  float L=p.ax.w, Wd=p.ay.w, ph=p.az.w;
  if(k==0){
    float p0=mix(.42,p.prm.x,b)+.30*FLEX, p1=mix(-.42,p.prm.y,b)+1.35*FLEX;
    vec3 c=spine(L*mix(.82,1.,b),p0,p1,s,1.35);
    float w=Wd*tepW(p,s)*mix(.50,1.,b);
    vec2 n=vec2(cos(c.z),-sin(c.z));
    float sd=u>0.?1.:-1., au=abs(u);
    float am=.6+.7*sin(3.1*s+ph*2.+sd);
    float env=sst(.22,.62,s)*(1.-.75*sst(.72,1.,s))*b*p.prm.z/3.;
    float f=TAU*p.prm.z*s+ph+sd*1.1+.9*sin(4.*s+ph);
    float off=env*am*L*(.060*sin(f)*pow(au,1.8)+.011*sin(f*2.7+ph*3.)*pow(au,3.));
    off+=w*mix(.55,p.ex.w>.5?.16:-.34,b)*-u*u - .13*w*exp(-pow(u/.10,2.))*(1.-.6*s);
    float lat=w*u+env*am*.016*L*cos(f)*au;
    float tw=p.prm.w*s*s*b+1.1*FLEX*sin(ph)*s;
    vec2 q=c.xy+n*(off*cos(tw)+lat*sin(tw))+vec2(.015,0.);
    return o+ax*q.x+ay*q.y+az*(lat*cos(tw)-off*sin(tw)+.16*p.prm.w*L*s*s*b);
  }
  if(k==4){
    float x=min(s/.74,1.), y=max(s-.74,0.)/.26;
    vec3 c=spine(L,p.prm.x+.3*FLEX,p.prm.y+1.3*FLEX,min(s,.74),1.2);
    vec2 q=c.xy; float a0=c.z; const int N=14; float ds=y/float(N)*L*.34;
    for(int i=0;i<N;i++){ float g=(float(i)+.5)/float(N)*y; a0=c.z+p.prm.z*g*g; q+=vec2(sin(a0),cos(a0))*ds*(1.-.55*g); }
    float w=Wd*2.2*pow(x+.01,.6)*pow(max(1.-x,0.),.8)+.0035;
    vec2 n=vec2(cos(a0),-sin(a0));
    float tw=p.prm.w*s*1.4, off=.45*w*u*u+.10*w*sin(9.*s+ph)*u, lat=w*u;
    q+=n*(off*cos(tw)+lat*sin(tw));
    return o+ax*q.x+ay*q.y+az*(lat*cos(tw)-off*sin(tw)+.10*L*p.prm.w*s*s);
  }
  if(k==8){
    float i=1.-s; vec3 q=3.*i*i*s*ax+3.*i*s*s*ay+s*s*s*az;
    vec3 d=normalize(3.*i*i*ax+6.*i*s*(ay-ax)+3.*s*s*(az-ay)+vec3(1e-4));
    vec3 e1=normalize(cross(d,vec3(.31,.1,.94))), e2=cross(d,e1);
    float a=u*PI, r=mix(p.prm.x,p.prm.y,s)*(1.+.10*sin(s*23.+ph)+.07*cos(3.*a));
    if(p.prm.z>.5) q+=d*cos(a)*r*1.5*sst(.9,.984,s)*(1.-sst(.984,1.,s));
    if(p.prm.z>.5) r*=1.-clamp((s-.985)/.015,0.,1.);
    return o+q+(e1*cos(a)+e2*sin(a))*r;
  }
  if(k==1||k==2){
    float p0=mix(.03,p.prm.x,b)+.3*FLEX, p1=mix(.02,p.prm.y,b)+1.2*FLEX, LL=L*mix(.55,1.,b);
    if(k==1){
      vec3 c=spine(LL,p0,p1,s,.8);
      float a=u*PI, r=p.prm.z*(1.-.35*s)*sqrt(max(0.,1.-pow(abs(2.*s-1.),14.)));
      if(p.prm.w>.5) r=p.prm.z*sqrt(max(0.,1.-pow(2.*s-1.,2.)));
      else if(p.prm.z>.02) r=p.prm.z*sqrt(max(0.,1.-pow(2.*s-1.,2.)))*(1.+.12*cos(3.*a));
      vec2 n=vec2(cos(c.z),-sin(c.z));
      return o+ax*(c.x+n.x*cos(a)*r)+ay*(c.y+n.y*cos(a)*r)+az*sin(a)*r;
    }
    vec3 c=spine(LL,p0,p1,1.,.8);
    vec2 tg=vec2(sin(c.z),cos(c.z)), n=vec2(cos(c.z),-sin(c.z));
    float a=u*PI, x=(2.*s-1.);
    float r=Wd*.20*sqrt(max(0.,1.-x*x))*mix(.7,1.,b);
    vec3 T3=ax*tg.x+ay*tg.y, N3=ax*n.x+ay*n.y;
    if(p.prm.w>.5){ float rs=Wd*.62*sqrt(max(0.,1.-x*x))*(1.+.22*cos(3.*a));
      return o+ax*c.x+ay*c.y+T3*x*Wd*.55+(N3*cos(a)+az*sin(a))*rs; }
    vec3 dir=normalize(az*cos(ph)+N3*sin(ph)*.6+T3*.25);
    vec3 e1=normalize(cross(dir,N3)), e2=cross(dir,e1);
    return o+ax*c.x+ay*c.y+dir*x*Wd*mix(.6,1.,b)+N3*(-.10*Wd*x*x)+e1*cos(a)*r+e2*sin(a)*r*1.15;
  }
  if(k==3){
    float q=p.prm.x, sp=p.prm.w, rr=p.prm.y, open=mix(.35,1.,b), au=abs(u);
    float ss=s*(1.-.13*pow(au,3.)-.04*au+.025*sin(4.*u+rr)*q);
    float A=mix(.30,1.45,q), B=mix(-.24,.16,q)*open+.5*q*FLEX;
    float C=mix(.10,2.3,pow(q,1.3))*p.prm.z*open*(1.+.45*u*u*sin(rr)+.25*sin(2.6*u+rr*2.));
    vec2 c=vec2(.010+.045*q,0); const int N=14; float ds=ss/float(N);
    float reach=L*mix(.98,1.30,q);
    for(int i=0;i<N;i++){ float x=(float(i)+.5)*ds;
      float a=A*(1.-x)*(1.-x)+B+C*smoothstep(.66,1.,x)*smoothstep(.66,1.,x); c+=vec2(sin(a),cos(a))*ds*reach; }
    float a=ph+u*sp*(.75+.25*s);
    c.x+=.055*L*u*(1.+q)+.030*L*q*sin(2.3*u+rr)*s*s+.010*L*q*sin(7.*u+rr*3.)*pow(s,5.);
    c.y+=.035*L*q*sin(3.1*u+rr*1.7)*s*s;
    return o+(ax*cos(a)+az*sin(a))*c.x+ay*(c.y-.13*L*q);
  }
  if(k==6){
    if(p.prm.x<.5) s*=1.-.07*(1.-abs(u));
    float sw=p.prm.y*sin(TAU*1.15*s+ph)*s;
    float i=1.-s; vec3 a=ax,b2=ay,c=az;
    vec3 q=3.*i*i*s*a+3.*i*s*s*b2+s*s*s*c;
    vec3 d=normalize(3.*i*i*a+6.*i*s*(b2-a)+3.*s*s*(c-b2)+vec3(1e-4));
    vec3 f=normalize(vec3(o.x,0.,o.z)), nn=normalize(cross(d,f)+1e-4);
    vec3 wd=normalize(p.prm.x>.5?f*.62-nn*.78*sign(dot(nn,-q)+1e-4)*sst(0.,.2,s)*sst(1.,.8,s):nn+f*1.1*sin(5.5*s+ph));
    float w=Wd*mix(.45,1.,sst(0.,.25,s))*(p.prm.x>.5?mix(.45,1.,sst(1.,.75,s)):1.);
    return o+q+wd*w*u+f*(.02*sin(9.*s)*u+.35*sw)+cross(f,vec3(0,1,0))*sw*.8;
  }
  float a=u*PI;
  float y=(s-.5)*2.*Wd, r=L*(1.-.030*pow(abs(2.*s-1.),2.))+.0018*sin(a*11.+ph*5.);
  return o+vec3(r*cos(a),y+p.prm.x*sin(a+ph),r*sin(a));
}

vec4 swayAt(int id,float t){ float x=clamp(t,0.,TEND)*SHZ; int f=int(x);
  return mix(texelFetch(uSwayTex, ivec2(id, f), 0), texelFetch(uSwayTex, ivec2(id, f + 1), 0), fract(x))*LIVE; }
vec3 surf(Patch p, float s, float u, float b){
  int k=int(p.o.w+.5), id=int(p.ex.x+.5);
  if(k==6){ vec3 q=surf0(p,s,u,b,0.); return q+swayAt(id,T-.30*s).xyz*s*s; }
  vec4 w=swayAt(id,(k==0||k==4)?T-.075*s:T);
  vec3 q=surf0(p,s,u,b,w.w);
  if(p.ex.y<.5) return q;
  vec3 r=q-vec3(0.,-1.42,0.); float x=length(r)/p.ex.z, g=x<1.?x*x:2.*x-1.;
  vec3 d=w.xyz*g; return q+d-normalize(r+1e-5)*dot(d,d)/(2.*length(r)+1e-3);
}

float passTime(vec3 q){
  float ts=HITT+clamp((q.y-YLO)/(YHI-YLO),0.,1.)*(RISE-HITT);
  float a=atan(q.z,q.x);
  float lead=PH0+OMG*(ts-HITT)-(TH0+SPN*ts);
  return ts+mod(a-lead,PI)/(OMG-SPN);
}
float birthOf(Patch p, float s, float u, float h){
  int k=int(p.o.w+.5);
  if(k==8) return passTime(surf0(p,s,u,1.,0.))+p.tm.y*h*h+.03*p.prm.x+(p.prm.z>.5?.45:0.);
  float lag=passTime(p.o.xyz)-(HITT+clamp((p.o.y-YLO)/(YHI-YLO),0.,1.)*(RISE-HITT));
  return p.tm.x+lag*.6+p.tm.y*(.55*s+.6*h);
}
float lightAt(vec3 q){ return TLIGHT+.60*length(q-HERO); }
float beat(float d){ float o=0.; for(int i=0;i<2;i++){ float w=T-BEAT[i]-.42*max(d,0.);
    o+=exp(-pow(w/.085,2.))+.5*exp(-pow((w-.24)/.10,2.)); } return o*exp(-1.1*max(d,0.)); }
float lightOf(vec3 q,float h){ float g=T-lightAt(q)-.40*h; if(g<0.) return 0.;
  return sst(0.,.95,g)*(1.+.75*beat(length(q-HERO)-.25))*mix(1.,.42,sst(.55,1.9,length(q-HERO))); }
float burnOf(vec3 q, float s, float u, int k){
  float d=length(q-HERO);
  float t=TBURN+1.42*sqrt(max(d,0.))*(1.-.04*d);
  t+=.42*(vn(q*5.5)-.5)+.20*(vn(q*17.)-.5)+.07*(vn(q*46.)-.5);
  if(k==0||k==4) t-=.22*pow(abs(u),2.)*sst(.1,.4,s)+.10*s-.12;
  return t;
}
vec3 fireCol(float h){
  return mix(vec3(.55,.035,.004),mix(vec3(1.,.24,.025),vec3(1.,.66,.24),sst(.5,1.,h)),sst(0.,.55,h)); }
vec4 pathAt(int k,float t){ float x=mod(t,TEND)*float(PATH_N)/TEND; int i=int(x)%PATH_N;
  return mix(texelFetch(uPathTex, ivec2(i, k), 0), texelFetch(uPathTex, ivec2((i+1)%PATH_N, k), 0), fract(x)); }
`;

    const MESH_VS = COMMON + `
uniform mat4 VP, LVP;
layout(location = 0) in vec2 g;
layout(location = 1) in float aPid;
out vec3 vL, vWpos, vN; out vec2 vSU; flat out int vP; out vec4 vSh;
void main(){
  int pid = int(aPid + 0.5);
  Patch p=getPatch(pid); float s=g.x,u=g.y, b=bloomOf(p);
  vec3 q=surf(p,s,u,b);
  float e=.004, s1=s>.5?s-e:s+e, u1=u>0.?u-e:u+e;
  vec3 ds=(surf(p,s1,u,b)-q)*(s>.5?-1.:1.), du=(surf(p,s,u1,b)-q)*(u>0.?-1.:1.);
  vec3 n=cross(ds,du); n/=length(n)+1e-12;
  vL=surf0(p,s,u,b,0.); vWpos=rotY(q,TH); vN=rotY(n,TH); vSU=g; vP=pid;
  vSh=LVP*vec4(vWpos,1.); gl_Position=VP*vec4(vWpos,1.);
}`;

    const GRAIN_INC = `
uniform float CELLS;
vec4 grain(Patch p, vec2 su, out float px){
  int k=int(p.o.w+.5);
  vec2 m = k==3 ? vec2(p.ax.w*1.2,p.ax.w*(.35+.45*p.prm.x)) :
           k==7 ? vec2(.15,.7) : k==6 ? vec2(1.2,.075) : k==1 ? vec2(p.ax.w,.035) :
           k==2 ? vec2(.12,.05) : k==8 ? vec2(1.2,.05) : vec2(p.ax.w,p.ay.w*1.25);
  vec2 q=vec2(su.x,su.y)*m*CELLS; q.x*=1.1547;
  px=1./max(length(fwidth(q))*.7071,1e-4);
  float row=floor(q.x); q.y+=.5*mod(row,2.);
  vec2 id=vec2(row,floor(q.y)); vec2 f=vec2(q.x,q.y)-id-.5;
  return vec4(id,length(f),h21(id+vec2(p.c1.w*917.,p.c1.w*331.)));
}`;

    const SHADOW_FS = COMMON + GRAIN_INC + `
in vec3 vL,vWpos,vN; in vec2 vSU; flat in int vP; in vec4 vSh;
out vec4 o;
void main(){ Patch p=getPatch(vP); float px; vec4 c=grain(p,vSU,px);
  if(T<birthOf(p,vSU.x,vSU.y,c.w)) discard;
  if(T>TBURN-.5 && T>burnOf(vL,vSU.x,vSU.y,int(p.o.w+.5))) discard;
  o = vec4(1.0);
}`;

    const INK_INC = `
vec3 inv(vec3 y){ y=pow(clamp(y,0.,.985),vec3(2.2)); vec3 a=2.43*y-2.51,b=.59*y-.03,c=.14*y;
  return (-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a)/.92; }
vec3 hx(int h){ return vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.; }
`;

    const MESH_FS = COMMON + GRAIN_INC + INK_INC + `
in vec3 vL,vWpos,vN; in vec2 vSU; flat in int vP; in vec4 vSh;
uniform vec3 EYE, KEY, SPK0, SPK1; uniform vec2 SPKI;
uniform sampler2DShadow SHM;
layout(location=0) out vec4 frag; layout(location=1) out vec4 glow;
float shadow(vec3 n){
  vec3 c=vSh.xyz*.5+.5; float bias=.0012+.0022*(1.-abs(dot(n,KEY)));
  float s=0.; float r=.7;
  for(int i=0;i<16;i++){ float a=r+float(i)*2.39996, d=sqrt((float(i)+.5)/16.)*.0030;
    s+=texture(SHM,vec3(c.xy+vec2(cos(a),sin(a))*d,c.z-bias)); }
  return s/16.;
}
vec3 bump(vec3 N, vec3 q, float h){
  vec3 dx=dFdx(q), dy=dFdy(q), r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-g); }
float streak(float u,float s,float id){
  float w=fwidth(u);
  return .55*mix(vn(vec3(u*17.,s*1.5,id*53.)),.5,sst(.25,.6,w*17.))+.30*mix(vn(vec3(u*41.,s*2.5,id*91.)),.5,sst(.25,.6,w*41.))
        +.15*mix(vn(vec3(u*95.,s*5.,id*17.)),.5,sst(.25,.6,w*95.)); }
float freckles(vec2 m,float u,float rows,float step_,float dens,float id){
  float v=u*rows, r0=floor(v), o=0., aa=length(fwidth(m))*.6;
  float wr=m.y/(abs(u)<1e-3?1e-3*sign(u+1e-6):u)/rows;
  for(int y=-1;y<=1;y++){ float rw=r0+float(y); float ph=h11(rw*7.7+id*91.); float c0=floor(m.x/step_+ph);
    for(int x=-1;x<=1;x++){ float c=c0+float(x); vec3 q=h31(rw*31.7+c*173.3+id*613.); if(q.z>dens) continue;
      vec2 e=vec2(m.x-(c-ph+.5+(q.x-.5)*.7)*step_,(v-rw-.5-(q.y-.5)*.5)*wr);
      float rd=step_*mix(.11,.19,fract(q.z*57.3)); float d=length(e*vec2(.62,1.));
      o=max(o,(1.-smoothstep(rd*.55-aa,rd+aa,d))*min(1.,rd/(aa+1e-6))*mix(.65,1.,q.y)); } }
  return o; }
void main(){
  Patch p=getPatch(vP); int k=int(p.o.w+.5), m=int(p.c0.w+.5);
  float s=vSU.x,u=vSU.y,px; vec4 c=grain(p,vSU,px);
  float tb=birthOf(p,s,u,c.w), age=T-tb;
  if(age<0.) discard;
  float bt=1e3; if(T>TBURN-1.2) bt=burnOf(vL,s,u,k)-T;
  if(bt<0.) discard;

  vec3 V=normalize(EYE-vWpos), N=normalize(vN); if(dot(N,V)<0.) N=-N;
  vec3 col, emi=vec3(0); float au=abs(u), id=p.c1.w, hgt=0.; vec2 mt=vec2(0);

  if(m==0){ mt=vec2(s*p.ax.w,u*p.ay.w*tepW(p,s));
    hgt=.0055*(streak(u,s,id)-.5)*(1.-.5*s)+.002*(vn(vec3(s*38.,u*9.,id*13.))-.5); }
  else if(m==1){ mt=vec2(s*p.ax.w*1.2,u*p.ax.w*(.12+.75*p.prm.x)*s); hgt=.004*(streak(u*1.4,s,id)-.5); }
  else if(m==2) hgt=.003*(streak(u*.8,s,id)-.5);
  else if(m==4) hgt=.002*(streak(u*2.5,s*.6,id)-.5);
  else if(m==7) hgt=.002*vn(vec3(u*9.,s*14.,id*40.));
  else if(m==6) hgt=.0018*vn(vec3(s*40.,u*22.,id*60.));

  if(m==1){
    vec2 w=mt*13.+id*57., ci=floor(w); vec3 q=h31(ci.x*7.13+ci.y*113.7+id*971.);
    float rd=mix(.06,.17,q.z*q.z)*step(.58,h21(ci+id*31.)); vec2 e=fract(w)-.5-(q.xy-.5)*.5;
    float d2=dot(e,e)/(rd*rd+1e-6);
    float wet=(rd>0.&&d2<1.)?sst(.5,1.4,age)*sst(.45,.9,bt)*sst(2.,6.,px*rd*4.):0.;
    if(wet>0.) hgt=mix(hgt,sqrt(max(0.,1.-d2))*rd/13.*.75,wet);
  }
  N=bump(N,vWpos,hgt);

  float dr=length((vL-DOME)*vec3(1.,.80,1.))/1.15;
  float ao=mix(.16,1.,sst(.35,1.0,dr));
  if(k>=6) ao=mix(.55,1.,sst(-.1,-.9,vL.y));
  if(m==1) ao*=mix(.16,1.,sst(.30,1.,s))*mix(.45,1.,p.prm.x);
  if(m==0) ao*=mix(.42,1.,sst(.0,.32,s))*(p.ex.w>.5||p.prm.z==0.?1.:mix(.62,1.,sst(.18,.62,s)));

  float sh=shadow(N);

  if(m==0||m==1){ float lt=lightOf(vL,.25)*sst(0.,.25,bt);
    float e1=m==0?au:s, rim=pow(sst(m==0?.66:.80,1.,e1+.16*(vn(vec3(s*19.,u*7.,id*61.))-.5)),2.2);
    float pw=m==0?(p.prm.z==0.?.45:mix(.25,1.,sst(.15,.55,s))):.12*p.prm.x;
    emi+=vec3(1.,.46,.17)*rim*lt*pw*(.92+.16*c.w)*.05; }
  if(m==0&&length(p.o.xyz-HERO)<.16&&T>BEAT.x-.2&&bt>0.){ float bd_=length(vL-HERO), w=beat(bd_);
    float ve=sst(.50,.80,streak(u,s,id))+.9*exp(-pow(u/.06,2.));
    emi+=vec3(1.,.30,.055)*w*ve*.42*sst(.0,.3,bt); }
  float fm=1.;
  if(m==1) fm=mix(.16,1.,pow(clamp(dot(N,V),0.,1.),1.6))*mix(.22,1.15,sst(.35,1.,s))*mix(.55,1.,p.prm.x);
  float ht=exp(-age/.16); emi+=fm*fireCol(.16+.50*ht)*ht*.85*(.5+c.w);
  if(bt<1.){
    float ed=exp(-bt/.050); float mid=exp(-bt/.17);
    emi+=fireCol(clamp(ed*1.15,0.,1.))*ed*4.2*(.45+c.w)+vec3(.9,.10,.01)*mid*.45*(.3+1.2*c.w); }

  vec3 Ns=normalize(vN); if(dot(Ns,V)<0.) Ns=-Ns;
  float hand=streak(u*1.2,s,id)-.5;
  float tone=.08+.92*pow(clamp(dot(Ns,KEY)*.8+.2,0.,1.),1.15)*mix(.22,1.,sh)+.12*max(dot(Ns,V),0.);
  tone*=mix(.55,1.,clamp(ao,0.,1.));
  for(int i=0;i<2;i++){ vec3 d=(i==0?SPK0:SPK1)-vWpos; float q=dot(d,d);
    tone+=SPKI[i]*.55*(max(dot(Ns,d/sqrt(q)),0.)*.8+.2)/(.16+q); }
  vec3 q0_,q1_,q2_,q3_,q4_; float acc=0., ink=0.; bool gold=false;
  float lt2=m==0?lightOf(vL,.25)*sst(0.,.25,bt):0.;
  if(m==0){ bool bd=p.prm.z==0.;
    gold=bd||((au<.24-.40*s+.16*hand)&&(s+.3*hand<.48));
    if(!bd) ink=max(step(.5,freckles(mt,u,15.,.034,.40*sst(.02,.12,s)*(1.-sst(.30,.62,s)),id)),0.);
    ink=max(ink,step(au/(1.15-s),.014)); acc=step(.895,au+.05*hand);
    tone-=.17*sst(6.2,8.,T)*(1.-sst(9.2,9.8,T));
    tone+=.16*(au-.42)-.10*s+.05*hand;
    float t=clamp((p.c0.r-.18)/.31,0.,1.);
    q0_=hx(0x330A3E); q1_=mix(hx(0x6E1048),hx(0x861444),t); q2_=mix(hx(0xB81A3E),hx(0xD02438),t);
    q3_=mix(hx(0xE63C30),hx(0xF8562C),t); q4_=mix(hx(0xFF7E38),hx(0xFFA03C),t);
  } else if(m==1){ q0_=hx(0x22083C); q1_=hx(0x52104E); q2_=hx(0x921456); q3_=hx(0xD02A62); q4_=hx(0xFF6E7C); acc=step(.93,s)*step(.35,p.prm.x); tone*=mix(.55,1.08,s); }
  else if(m==2||m==7){ q0_=hx(0x0C2340); q1_=hx(0x12474A); q2_=hx(0x1F7A48); q3_=hx(0x5CB03C); q4_=hx(0xC6E04A); ink=m==2?step(au,.04)*.5:0.; if(m==7) tone*=.82; }
  else if(m==4){ q0_=hx(0x2A0A40); q1_=hx(0x5C1060); q2_=hx(0x9C1A6A); q3_=hx(0xE0407A); q4_=hx(0xFFA0A0); }
  else if(m==8){ q0_=hx(0x3B0A3C); q1_=hx(0x7E1245); q2_=hx(0xC81E3C); q3_=hx(0xF24A2E); q4_=hx(0xFFF0C0); tone=tone*.8+.5*step(.975,dot(reflect(-KEY,Ns),V)); }
  else gold=true;
  if(gold){ q0_=hx(0x5A1E30); q1_=hx(0x9C3C1E); q2_=hx(0xDC7A1E); q3_=hx(0xFFBE32); q4_=hx(0xFFF08C); }
  float lv=floor(clamp(tone*.88+.08*hand,0.,.999)*5.)-step(.4,ink)*2.;
  vec3 c1=lv<.5?q0_:lv<1.5?q1_:lv<2.5?q2_:lv<3.5?q3_:q4_;
  if(m==1) c1=mix(c1,lv<1.5?q2_:q4_,acc);
  if(m==0&&p.prm.z>0.) c1=mix(c1,hx(0xFFE48C),acc*step(.45,lt2));
  if(bt<1.) c1*=mix(vec3(1.),vec3(.34,.20,.24),floor((1.-sst(.05,.50,bt))*3.+.5)/3.);
  col=inv(c1);
  frag=vec4(col+emi,m==0&&p.prm.z>0.?lt2:0.); glow=vec4(emi,float(vP)+1.);
}`;

    const PT_FS = `#version 300 es
precision highp float;
in vec4 vC; in float vSoft;
out vec4 frag;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard;
  float a=mix(1.-r*r,exp(-r*4.5)*(1.-r),vSoft); frag=vec4(vC.rgb*a,0.); }`;

    const PT_HEAD = COMMON + `
uniform mat4 VP; uniform float PXU;
out vec4 vC; out float vSoft;
void put(vec3 w,float size,float minpx){ gl_Position=VP*vec4(w,1.); float z=max(gl_Position.w,.05);
  float s=size*PXU/z; float k=min(1.,s/minpx); vC*=k*k*sst(.25,.9,z); gl_PointSize=clamp(max(s,minpx),1.,900.); }
void hide(){ gl_Position=vec4(2,2,2,1); gl_PointSize=1.; vC=vec4(0); vSoft=0.; }
vec3 curl(vec3 p){ return vec3(sin(p.y*2.1+p.z*1.3)+.5*sin(p.z*4.3+1.),sin(p.z*1.9+p.x*1.7)+.5*sin(p.x*3.9+2.),
  sin(p.x*2.3+p.y*1.1)+.5*sin(p.y*4.7+3.)); }
`;

    const FLY_VS = PT_HEAD + `
layout(location = 0) in vec4 a; layout(location = 1) in float fPid;
void main(){
  int pid = int(fPid + 0.5);
  Patch p=getPatch(pid); float tb=birthOf(p,a.x,a.y,a.z);
  float dur=mix(.30,1.05,a.w*a.w); dur=min(dur,tb-HITT);
  float te=tb-dur; vSoft=.35;
  if(T<te||T>tb||dur<.02){ hide(); return; }
  float x=(T-te)/dur, e=1.-pow(1.-x,1.9);
  vec3 r3=h31(a.z*7919.+float(pid)*13.7);
  int k=r3.x<.5?0:1;
  vec3 A=pathAt(k,te).xyz;
  vec3 B=rotY(surf(p,a.x,a.y,bloomOf(p)),TH);
  float ra=length(A.xz), rb=length(B.xz), fa=atan(A.z,A.x), fb=atan(B.z,B.x);
  float df=mod(fb-fa,TAU); if(df>PI*1.5) df-=TAU;
  float r=mix(ra,rb,e)+sin(PI*x)*(.10+.42*r3.y*r3.y), f=fa+df*e;
  vec3 w=vec3(cos(f)*r,mix(A.y,B.y,e)+sin(PI*x)*(.28*r3.z-.05),sin(f)*r);
  w+=curl(w*1.6+r3*2.)*.07*sin(PI*x);
  vec3 tint=k==0?vec3(1.,.17,.05):vec3(1.,.52,.14);
  float h=1.-x;
  vC=vec4(mix(tint,vec3(1.,.72,.36),.6*h*h)*(.05+.42*h*h*h)*(.2+1.8*r3.y*r3.y*r3.y)*sst(.0,.25,T-HITT),0.);
  put(w,.0075+.006*r3.x,2.2);
}`;

    const ASH_VS = PT_HEAD + `
layout(location = 0) in vec4 a; layout(location = 1) in float fPid; uniform float WRAP;
void main(){
  int pid = int(fPid + 0.5);
  float t=T+WRAP; Patch p=getPatch(pid); vec3 q=surf(p,a.x,a.y,1.);
  float tb=burnOf(q,a.x,a.y,int(p.o.w+.5)), g=t-tb; vec3 r3=h31(a.z*6151.+float(pid)*7.3);
  float life=mix(.5,2.5,a.w*a.w); life=min(life,max(.35,TEND+.35-tb)); vSoft=.2;
  if(g<0.||g>life){ hide(); return; }
  float x=g/life;
  vec3 w=rotY(q,TH);
  float r=length(w.xz), f=atan(w.z,w.x);
  float lift=g*g*(.55+.9*r3.x)+.22*g;
  f+=(1.5*g+.55*g*g)*(.6+.6*r3.y);
  r=r*(1.-.30*sst(0.,.8,g))+.30*g*(.3+r3.z)+.16*lift;
  w=vec3(cos(f)*r,w.y+lift,sin(f)*r);
  w+=curl(w*1.3+vec3(0,-t*.5,0)+r3*1.5)*.13*min(g,1.);
  float hot=exp(-g/(.16+1.1*r3.x*r3.x));
  vec3 ash=vec3(.0065,.0052,.0050)*(.4+r3.y);
  vC=vec4((fireCol(hot*.9)*hot*.9*(.04+2.4*pow(r3.x,5.))+ash)*(1.-sst(.55,1.,x)),0.);
  put(w,.0075+.010*r3.y*r3.y,2.0);
}`;

    const TRAIL_VS = PT_HEAD + `
layout(location = 0) in vec4 a; layout(location = 1) in float fPid;
void main(){
  int pid = int(fPid + 0.5);
  float g=mod(T-a.x,TEND); vec3 r3=h31(a.y*9173.+a.x*31.), q3=h31(a.z*5077.+3.);
  bool core=a.w<.42; float life=core?.17:mix(.25,1.1,r3.x*r3.x);
  vec4 s=pathAt(pid,a.x); vSoft=core?.9:.3;
  if(g>life||s.w<.01){ hide(); return; }
  vec3 v=(pathAt(pid,a.x+.008).xyz-pathAt(pid,a.x-.008).xyz)/.016;
  float x=g/life; vec3 w=s.xyz; vec3 rnd=normalize(q3-.5)*pow(r3.y,.6);
  vec3 tint=pid==0?vec3(1.,.11,.035):vec3(1.,.50,.11), hot=pid==0?vec3(1.,.50,.26):vec3(1.,.80,.42);
  if(core){ w+=rnd*.022*(.3+x);
    vC=vec4(mix(hot,tint,sst(0.,.6,x))*pow(1.-x,1.8)*.13*s.w,0.); put(w,mix(.052,.012,x),2.); }
  else { float d=1.-exp(-g*3.2);
    w+=(v*.16+rnd*.85)*d/3.2+vec3(0,.10,0)*g*g; w+=curl(w*2.+r3)*.05*g;
    vC=vec4(mix(hot,tint,sst(0.,.5,x))*(1.-x)*(1.-x)*2.6*(.2+r3.z*r3.z*1.6)*s.w,0.); put(w,.010+.008*q3.x,2.2); }
}`;

    const BURST_VS = PT_HEAD + `
layout(location = 0) in vec4 a; layout(location = 1) in float fPid; uniform vec3 HITP;
void main(){
  int pid = int(fPid + 0.5);
  float g=T-HITT; vec3 r3=h31(a.x*8087.+1.), q=h31(a.y*4099.+5.); float life=mix(.25,1.35,r3.x*r3.x);
  vSoft=.3; if(g<0.||g>life){ hide(); return; }
  float x=g/life, z=2.*q.x-1., f=TAU*q.y; vec3 d=vec3(sqrt(1.-z*z)*cos(f),z,sqrt(1.-z*z)*sin(f));
  float sp=mix(.6,4.6,pow(r3.y,1.8));
  if(pid==1){ d=normalize(vec3(cos(f),.16*z+.18*sin(f+.8),sin(f))); sp=4.3+.5*q.z; life*=.6; }
  float dr=3.4; vec3 w=HITP+d*sp*(1.-exp(-g*dr))/dr+vec3(0,-.35*g*g,0); w+=curl(w*2.2+r3)*.10*g;
  vec3 tint=a.z<.5?vec3(1.,.13,.04):vec3(1.,.52,.12);
  x=min(g/life,1.);
  vC=vec4(mix(vec3(1.,.82,.50),tint,sst(0.,.35,x))*(1.-x)*(1.-x)*2.4*(.08+r3.z*r3.z*r3.z*1.8)*sst(-.02,.14,g),0.); put(w,.011+.010*q.z,2.3);
}`;

    const FLARE_VS = `#version 300 es
precision highp float;
uniform mat4 VP; uniform float PXU;
layout(location = 0) in vec4 pos; layout(location = 1) in vec4 col;
out vec4 vC; out float vSoft;
void main(){ gl_Position=VP*vec4(pos.xyz,1.); gl_PointSize=min(pos.w*PXU/gl_Position.w,1800.); vC=vec4(col.rgb,0); vSoft=1.; }`;

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 uv;
void main(){ vec2 p = POS[gl_VertexID]; uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

    const COMPOSE_FS = `#version 300 es
precision highp float;
uniform sampler2D S, G, D; out vec4 frag; in vec2 uv;
uniform vec3 LH; uniform float SMOKE, FIRE, ASP;
vec3 studio(){ vec2 as=vec2(ASP,1.), e=(uv-vec2(.5,.60))*as; float d=dot(e,e);
  vec3 c=vec3(.0330,.0062,.0072)*exp(-d*9.)+vec3(.0090,.0022,.0030)*exp(-d*2.6);
  e=(uv-LH.xy)*as; c+=(vec3(.022,.0052,.0034)*LH.z+vec3(.040,.0120,.0035)*FIRE)*exp(-dot(e,e)*8.); return c; }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec3 c=texelFetch(S,q,0).rgb, g=texelFetch(G,q,0).rgb;
  vec3 o=max(c-g,0.); o+=g; if(SMOKE>.001&&texelFetch(D,q,0).r>=1.) o+=studio()*SMOKE;
  frag=vec4(o,texelFetch(S,q,0).a); }`;

    const PIXEL_FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D S, G, D, P; uniform int CELL; uniform ivec2 ANCH; uniform float PULSE, TT, RING, ASH, BIG; uniform vec2 LV; uniform vec4 H0, H1; uniform vec3 HC;
layout(location=0) out vec4 frag; layout(location=1) out vec4 glow;
ivec2 at(ivec2 c){ return clamp(c*CELL+ANCH+CELL/2,ivec2(0),textureSize(G,0)-1); }
float id(ivec2 c){ return texelFetch(G,at(c),0).a; }
float dz(ivec2 c){ return texelFetch(D,at(c),0).r; }
float au(ivec2 c){ return texelFetch(S,at(c),0).a; }
vec3 hx(int h){ return pow(vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.,vec3(2.2)); }
vec3 ramp(float l,float gold){ int i=int(l);
  vec3 a=i<=1?hx(0x3A0B4A):i==2?hx(0x7C1250):i==3?hx(0xD01E46):i==4?hx(0xFF5238):i==5?hx(0xFFB070):hx(0xFFF4DC);
  vec3 b=i<=1?hx(0x4A1640):i==2?hx(0x96342A):i==3?hx(0xE2701C):i==4?hx(0xFFB22C):i==5?hx(0xFFE676):hx(0xFFFBE4);
  return mix(a,b,step(.5,gold)); }
float bayer(ivec2 p){ int x=p.x&3,y=p.y&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[y*4+x])+.5)/16.; }
float star(ivec2 c,vec4 h,float big){ ivec2 d=abs(c-ivec2(floor((h.xy-vec2(ANCH))/float(CELL)))); if(h.w<.05||dz(c)<h.z) return 0.;
  int f=int(TT*15.)&1, L=int(round((f==0?7.:5.)*big*h.w)), K=int(round((f==0?2.:3.)*big*h.w)); int mn=min(d.x,d.y), mx=max(d.x,d.y);
  if(mx<=1) return 6.; if(mn==0&&mx<=L) return mx<=L/2?6.:mx<L?5.:4.; if(mn==1&&mx<=2) return 5.; if(d.x==d.y&&mx<=K) return 4.; return 0.; }
void main(){
  ivec2 c=ivec2(floor(vec2(ivec2(gl_FragCoord.xy)-ANCH)/float(CELL))), o=c*CELL+ANCH, lim=textureSize(S,0)-1; vec3 v[16], g[16], m=vec3(0), p=vec3(0); int st=max(1, CELL/4);
  for(int i=0;i<16;i++){ ivec2 q=clamp(o+ivec2(i%4,i/4)*st+st/2,ivec2(0),lim); v[i]=texelFetch(S,q,0).rgb; g[i]=texelFetch(G,q,0).rgb; m+=sqrt(v[i]); p+=texelFetch(P,q,0).rgb; }
  m/=16.; p/=16.; int b=0; float bd=1e9; for(int i=0;i<16;i++){ vec3 e=sqrt(v[i])-m; float d=dot(e,e); if(d<bd){ bd=d; b=i; } }
  vec3 k=v[b], glCol=g[b]; float i0=id(c), z0=dz(c); ivec2 N[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  bool ln=false; for(int i=0;i<4;i++) if(abs(id(c+N[i])-i0)>.5&&dz(c+N[i])<z0-1e-5) ln=true;
  float eg=max(glCol.r,max(glCol.g,glCol.b));
  if(eg>.16){ float l=clamp(floor(1.05*log2(eg/.16)+1.+.95*bayer(c)),1.,6.); vec3 f=ramp(l,1.); k=max(k-glCol,0.)*.55; k=max(k,f); glCol=f*.35*step(2.5,l); }
  else glCol=vec3(0);
  if(ln&&i0>.5) k=k*vec3(.22,.12,.30)+vec3(.0030,.0006,.0052);
  if(au(c)<.02){ float a1=0.,a2=0.,a3=0.; for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ float r=length(vec2(x,y)); if(r>3.3||r<.5) continue;
      ivec2 q=c+ivec2(x,y); float a=au(q)*step(dz(q),z0+1e-4); if(r<1.5) a1=max(a1,a); else if(r<2.4) a2=max(a2,a); else a3=max(a3,a); }
    bool ck=((c.x+c.y)&1)==0; vec3 au_=vec3(0);
    if(a1>.30) au_=vec3(1.10,.66,.20); else if(a2>.75&&(ck||a2>1.05)) au_=vec3(.80,.24,.045); else if(a3>.75&&PULSE>.35&&ck) au_=vec3(.60,.09,.03);
    if(au_.r>0.){ k=au_; glCol=au_*.55; } }
  float e=max(p.r,max(p.g,p.b)), l=e>.010?floor(LV.x*log2(e/LV.y)+1.+.95*bayer(c)):0., gd=ASH>.5||(p.g-.5*p.b)/max(p.r,1e-4)>.41?1.:0.;
  l=clamp(l,0.,6.);
  float s0=star(c,H0,BIG), s1=star(c,H1,BIG); if(s0>l){ l=s0; gd=0.; } if(s1>l){ l=s1; gd=1.; }
  if(RING>0.){ vec2 d=(vec2(c)+.5-(HC.xy-vec2(ANCH))/float(CELL)); float rr=length(d)-RING*95.; float w=3.5*(1.-RING)+.6;
    if(abs(rr)<w){ float q=floor(6.4-5.2*RING-abs(rr)/w*1.5+.5*bayer(c)); if(q>l){ l=q; gd=1.; } } }
  if(l>=1.){ vec3 f=ramp(l,gd); k=l>=3.?f:max(k,f); glCol=max(glCol,f*(l>=5.?.42:l>=4.?.26:l>=3.?.10:.02)); }
  frag=vec4(k,1.); glow=vec4(glCol,0.); }`;

    const DOWN_FS = `#version 300 es
precision highp float;
uniform sampler2D S; uniform float TH_; out vec4 frag; in vec2 uv;
void main(){ vec2 p=.5/vec2(textureSize(S,0)); vec3 c=vec3(0);
  c+=texture(S,uv).rgb*4.; c+=texture(S,uv+p*vec2(2,2)).rgb+texture(S,uv+p*vec2(-2,2)).rgb
    +texture(S,uv+p*vec2(2,-2)).rgb+texture(S,uv-p*vec2(2,2)).rgb; c/=8.;
  if(TH_>0.){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(TH_,TH_*2.2,m); c=min(c,vec3(12.)); }
  frag=vec4(c,1.); }`;

    const UP_FS = `#version 300 es
precision highp float;
uniform sampler2D S; out vec4 frag; in vec2 uv;
void main(){ vec2 p=1./vec2(textureSize(S,0)); vec3 c=texture(S,uv).rgb*4.;
  c+=2.*(texture(S,uv+p*vec2(1,0)).rgb+texture(S,uv-p*vec2(1,0)).rgb+texture(S,uv+p*vec2(0,1)).rgb+texture(S,uv-p*vec2(0,1)).rgb);
  c+=texture(S,uv+p).rgb+texture(S,uv-p).rgb+texture(S,uv+p*vec2(1,-1)).rgb+texture(S,uv+p*vec2(-1,1)).rgb;
  frag=vec4(c/16.,1.); }`;

    const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D S, B, uNameTex; uniform float BLOOM, WARM, ASP, uHueShift; uniform vec2 CEN; out vec4 frag; in vec2 uv;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 hueShift(vec3 col, float hs) {
  const vec3 k = vec3(0.57735);
  float c = cos(hs);
  return col * c + cross(k, col) * sin(hs) + k * dot(k, col) * (1.0 - c);
}
void main(){ vec4 s=texture(S,uv); vec2 d=(uv-CEN)*vec2(ASP,1.);
  vec3 c=s.rgb+texture(B,uv).rgb*BLOOM;
  c+=vec3(.030,.0085,.0065)*exp(-dot(d,d)*9.)*WARM+vec3(.0011,.0009,.0012);
  float nmCx = ASP > 1.1 ? 0.80 : 0.50;
  float nmW = ASP > 1.1 ? 0.30 : 0.56;
  vec2 nmUv = vec2((uv.x - nmCx) / nmW + 0.5, (uv.y - 0.86) / 0.14 + 0.5);
  if (nmUv.x > 0.0 && nmUv.x < 1.0 && nmUv.y > 0.0 && nmUv.y < 1.0) {
    vec3 nc = texture(uNameTex, nmUv).rgb;
    float nv = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
    c += vec3(0.85, 0.28, 0.08) * nv * 0.45;
  }
  vec2 v=(uv-.5); c*=1.-.55*dot(v,v);
  if (abs(uHueShift) > 0.01) c = max(hueShift(c, uHueShift), 0.0);
  c=aces(c*.92); c=pow(c,vec3(1./2.2));
  c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+71.)-1.)*1.8/255.;
  frag=vec4(c,1.); }`;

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

    const pShadow = link(MESH_VS, SHADOW_FS);
    const pMesh = link(MESH_VS, MESH_FS);
    const pFly = link(FLY_VS, PT_FS);
    const pAsh = link(ASH_VS, PT_FS);
    const pTrail = link(TRAIL_VS, PT_FS);
    const pBurst = link(BURST_VS, PT_FS);
    const pFlare = link(FLARE_VS, PT_FS);
    const pCompose = link(QUAD_VS, COMPOSE_FS);
    const pPixel = link(QUAD_VS, PIXEL_FS);
    const pDown = link(QUAD_VS, DOWN_FS);
    const pUp = link(QUAD_VS, UP_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);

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
    const patchTex = makeFloatTex(9, bq.NP, bq.data);
    const pathTex = makeFloatTex(sparks.n, 2, sparks.tab);
    const swayTex = makeFloatTex(bq.NP, sway.frames, sway.tab);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const quadVAO = gl.createVertexArray();

    function makeMeshGroup(ids, ns, nu) {
      const verts = new Float32Array((ns + 1) * (nu + 1) * 2);
      let vp = 0;
      for (let i = 0; i <= ns; i++) {
        const s = i / ns;
        for (let j = 0; j <= nu; j++) {
          verts[vp++] = s;
          verts[vp++] = -1 + (2 * j) / nu;
        }
      }
      const idx = new Uint32Array(ns * nu * 6);
      let ip = 0;
      for (let i = 0; i < ns; i++) {
        for (let j = 0; j < nu; j++) {
          const k = i * (nu + 1) + j;
          idx[ip++] = k; idx[ip++] = k + (nu + 1); idx[ip++] = k + 1;
          idx[ip++] = k + 1; idx[ip++] = k + (nu + 1); idx[ip++] = k + (nu + 1) + 1;
        }
      }
      const pids = new Float32Array(ids.length);
      for (let i = 0; i < ids.length; i++) pids[i] = ids[i];

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb);
      gl.bufferData(gl.ARRAY_BUFFER, pids, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(1, 1);

      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      return { vao, count: idx.length, instances: ids.length };
    }

    const kdIds = { lilyLeaf: [], rose: [], tubeAnther: [], ribbonKnot: [], stem: [] };
    for (let i = 0; i < bq.NP; i++) {
      const k = Math.round(bq.data[i * 36 + 3]);
      if (k === TEPAL || k === LEAF) kdIds.lilyLeaf.push(i);
      else if (k === ROSE) kdIds.rose.push(i);
      else if (k === TUBE || k === ANTHER) kdIds.tubeAnther.push(i);
      else if (k === RIBBON || k === KNOT) kdIds.ribbonKnot.push(i);
      else if (k === STEM) kdIds.stem.push(i);
    }
    const meshes = [
      makeMeshGroup(kdIds.lilyLeaf, 72, 20),
      makeMeshGroup(kdIds.rose, 36, 36),
      makeMeshGroup(kdIds.tubeAnther, 20, 10),
      makeMeshGroup(kdIds.ribbonKnot, 64, 48),
      makeMeshGroup(kdIds.stem, 48, 10),
    ];

    // Weighted point samplers
    const totalArea = bq.area.reduce((a, b) => a + b, 0) || 1;
    const cdf = new Float64Array(bq.NP);
    let acc = 0;
    for (let i = 0; i < bq.NP; i++) { acc += bq.area[i] / totalArea; cdf[i] = acc; }
    const pickPatch = () => {
      const r = rng.rand();
      let lo = 0, hi = bq.NP - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
      return lo;
    };
    const makeCloud = (aArr, pidArr) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const b0 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b0);
      gl.bufferData(gl.ARRAY_BUFFER, aArr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      const b1 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b1);
      gl.bufferData(gl.ARRAY_BUFFER, pidArr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
      return { vao, count: pidArr.length };
    };
    const makeAreaCloud = (N) => {
      const a = new Float32Array(N * 4), p = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        a[i * 4] = rng.rand(); a[i * 4 + 1] = rng.rand() * 2 - 1; a[i * 4 + 2] = rng.rand(); a[i * 4 + 3] = rng.rand();
        p[i] = pickPatch();
      }
      return makeCloud(a, p);
    };

    const N_FLY = 80000, N_ASH = 65000, N_TRAIL = 36000, N_BURST = 12000;
    const cFly = makeAreaCloud(N_FLY);
    const cAsh = makeAreaCloud(N_ASH);
    const cTrail = (() => {
      const a = new Float32Array(N_TRAIL * 4), p = new Float32Array(N_TRAIL);
      const visA = T_DIVE, visB = T_END - T_OUT, visTot = visA + visB;
      for (let i = 0; i < N_TRAIL; i++) {
        const u = rng.rand() * visTot;
        a[i * 4] = u < visA ? u : T_OUT + (u - visA);
        a[i * 4 + 1] = rng.rand(); a[i * 4 + 2] = rng.rand(); a[i * 4 + 3] = rng.rand();
        p[i] = rng.rand() < 0.5 ? 0 : 1;
      }
      return makeCloud(a, p);
    })();
    const cBurst = (() => {
      const a = new Float32Array(N_BURST * 4), p = new Float32Array(N_BURST);
      for (let i = 0; i < N_BURST; i++) {
        a[i * 4] = rng.rand(); a[i * 4 + 1] = rng.rand(); a[i * 4 + 2] = rng.rand(); a[i * 4 + 3] = rng.rand();
        p[i] = rng.rand() < 0.22 ? 1 : 0;
      }
      return makeCloud(a, p);
    })();

    const flareVAO = gl.createVertexArray();
    gl.bindVertexArray(flareVAO);
    const flareBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, flareBuf);
    gl.bufferData(gl.ARRAY_BUFFER, 32, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);

    const fFmt = extFloat ? gl.RGBA16F : gl.RGBA8;
    const fType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const linFilter = (extFloat && !extLin) ? gl.NEAREST : gl.LINEAR;
    const makeTex = (w, h, internalFmt, fmt, type, filter = linFilter) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const makeFbo = (cols, depthTex = null) => {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const bufs = [];
      cols.forEach((t, i) => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
        bufs.push(gl.COLOR_ATTACHMENT0 + i);
      });
      if (bufs.length > 1) gl.drawBuffers(bufs);
      if (depthTex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
      return fbo;
    };

    const hdrTex = makeTex(W, H, fFmt, gl.RGBA, fType, gl.NEAREST);
    const hdr2Tex = makeTex(W, H, fFmt, gl.RGBA, fType, gl.NEAREST);
    const depTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, depTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fHdr = makeFbo([hdrTex, hdr2Tex], depTex);

    const comp0Tex = makeTex(W, H, fFmt, gl.RGBA, fType, gl.NEAREST);
    const fComp0 = makeFbo([comp0Tex]);
    const comp1Tex = makeTex(W, H, fFmt, gl.RGBA, fType, linFilter);
    const glowpTex = makeTex(W, H, fFmt, gl.RGBA, fType, linFilter);
    const fComp1 = makeFbo([comp1Tex, glowpTex]);
    const fComp1Depth = makeFbo([comp1Tex, glowpTex], depTex);

    const litxTex = makeTex(W, H, fFmt, gl.RGBA, fType, gl.NEAREST);
    const fLit = makeFbo([litxTex], depTex);

    const shmSize = 2048;
    const shmTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shmTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shmSize, shmSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fShm = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fShm);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shmTex, 0);

    const mips = [1, 2, 3, 4, 5, 6].map((i) => {
      const w = Math.max(1, W >> i), h = Math.max(1, H >> i);
      const tex = makeTex(w, h, fFmt, gl.RGBA, fType, linFilter);
      return { w, h, tex, fbo: makeFbo([tex]) };
    });

    const lightDir = unit([-0.42, 0.80, 0.72]);
    const FOV = 32;
    const pxu = H / 2 / Math.tan((FOV * Math.PI) / 360);
    const LVP = mulMat4(orthoColMajor(2.7, 0.1, 14), lookAtColMajor(mul3(lightDir, 7).map((v, i) => v + (i === 1 ? -0.1 : 0)), [0, -0.1, 0]));

    function setCommon(prog, tVal, th, eye, VP, s0, s1, flash) {
      gl.useProgram(prog);
      const setF = (n, v) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform1f(l, v); };
      const setI = (n, v) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform1i(l, v); };
      const setV2 = (n, a, b) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform2f(l, a, b); };
      const setV3 = (n, v) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform3f(l, v[0], v[1], v[2]); };
      const setM4 = (n, m) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniformMatrix4fv(l, false, m); };

      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, patchTex); setI("uPatchTex", 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, pathTex); setI("uPathTex", 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, swayTex); setI("uSwayTex", 3);

      setI("NP", bq.NP); setI("PATH_N", sparks.n);
      setF("SHZ", sway.SHZ); setF("LIVE", LIVE);
      setV2("BEAT", BEATS[0], BEATS[1]);
      setF("TLIGHT", T_LIGHT); setF("T", tVal); setF("TH", th);
      setF("HITT", T_HIT); setF("RISE", T_RISE); setF("OMG", OMEGA);
      setF("PH0", PHI0); setF("TH0", spinFn(0)); setF("SPN", SPIN);
      setF("YLO", Y_LOW); setF("YHI", Y_TOP); setF("TBURN", T_BURN); setF("TEND", T_END);
      setV3("HERO", bq.hero); setV3("DOME", DOME_C);
      setM4("VP", VP); setM4("LVP", LVP); setF("PXU", pxu); setF("CELLS", 150.0);
      setV3("EYE", eye); setV3("KEY", lightDir);
      setV3("SPK0", s0); setV3("SPK1", s1);
      setV2("SPKI", 0.30 * s0[3] + flash, 0.26 * s1[3] + flash);
      setV3("HITP", [0.0, -1.42, 0.42]);
    }

    function projectPt(VP, p) {
      const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12];
      const y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13];
      const z = VP[2] * p[0] + VP[6] * p[1] + VP[10] * p[2] + VP[14];
      const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      return [(x / w * 0.5 + 0.5) * W, (y / w * 0.5 + 0.5) * H, z / w * 0.5 + 0.5];
    }

    function stepFrame(elapsedSec) {
      const t = ((elapsedSec % T_END) + T_END) % T_END;
      const tp = t > 0.9 && t < 13.0 ? Math.floor(t * POSE + 1e-6) / POSE : t;
      const th = spinFn(t);
      const { eye, tgt } = camFn(t);
      const asp = W / H;
      const VP = mulMat4(perspectiveColMajor(FOV, asp, 0.1, 60), lookAtColMajor(eye, tgt));
      const herow = rotY(add3(bq.hero, mul3(sway.head(t), LIVE)), th);
      const s0 = sparks.at(0, t), s1 = sparks.at(1, t);
      let heart = 0.17 * sm((t - 7.3) / 2.0) * (1 - sm((t - T_BURN - 1.0) / 1.2));
      for (const b of BEATS) {
        heart += 0.085 * (Math.exp(-Math.pow((t - b) / 0.085, 2)) + 0.5 * Math.exp(-Math.pow((t - b - 0.24) / 0.10, 2)));
      }
      heart += 0.16 * sm((t - T_DIVE + 0.08) / 0.08) * Math.exp(-Math.max(0, t - T_DIVE) / 0.45);
      const flash = t >= T_HIT ? Math.exp(-(t - T_HIT) / 0.075) : 0.0;

      // 1. Shadow + Mesh HDR
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      const solid = T_HIT < t && t < 14.3;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fShm);
      gl.viewport(0, 0, shmSize, shmSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (solid) {
        setCommon(pShadow, tp, th, eye, VP, s0, s1, flash);
        for (const m of meshes) {
          gl.bindVertexArray(m.vao);
          gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0, m.instances);
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, fHdr);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (solid) {
        setCommon(pMesh, tp, th, eye, VP, s0, s1, flash);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shmTex);
        gl.uniform1i(gl.getUniformLocation(pMesh, "SHM"), 0);
        for (const m of meshes) {
          gl.bindVertexArray(m.vao);
          gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0, m.instances);
        }
      }

      // 2. Compose studio glow
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fComp0);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pCompose);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hdrTex); gl.uniform1i(gl.getUniformLocation(pCompose, "S"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hdr2Tex); gl.uniform1i(gl.getUniformLocation(pCompose, "G"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, depTex); gl.uniform1i(gl.getUniformLocation(pCompose, "D"), 2);
      const lhScr = projectPt(VP, herow);
      gl.uniform3f(gl.getUniformLocation(pCompose, "LH"), lhScr[0] / W, lhScr[1] / H, sm((t - T_LIGHT) / 2.0));
      gl.uniform1f(gl.getUniformLocation(pCompose, "FIRE"), sm((t - T_BURN) / 1.2) * (1 - sm((t - 11.2) / 1.8)));
      gl.uniform1f(gl.getUniformLocation(pCompose, "SMOKE"), sm((t - 0.6) / 2.2) * (1 - sm((t - 12.4) / 1.6)) * (STUDIO + (STUDIO_LIT - STUDIO) * sm((t - T_LIGHT) / 2.0)));
      gl.uniform1f(gl.getUniformLocation(pCompose, "ASP"), asp);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 3. Light particles
      gl.bindFramebuffer(gl.FRAMEBUFFER, fLit);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      setCommon(pTrail, t, th, eye, VP, s0, s1, flash);
      gl.bindVertexArray(cTrail.vao);
      gl.drawArrays(gl.POINTS, 0, cTrail.count);

      if (t >= T_HIT && t < T_DIVE + 1.2) {
        setCommon(pFly, t, th, eye, VP, s0, s1, flash);
        gl.bindVertexArray(cFly.vao);
        gl.drawArrays(gl.POINTS, 0, cFly.count);
        setCommon(pBurst, t, th, eye, VP, s0, s1, flash);
        gl.bindVertexArray(cBurst.vao);
        gl.drawArrays(gl.POINTS, 0, cBurst.count);
      }
      if (t > T_BURN - 0.5) {
        setCommon(pAsh, t, th, eye, VP, s0, s1, flash);
        gl.uniform1f(gl.getUniformLocation(pAsh, "WRAP"), 0.0);
        gl.bindVertexArray(cAsh.vao);
        gl.drawArrays(gl.POINTS, 0, cAsh.count);
      }
      if (t < 0.6) {
        setCommon(pAsh, t, th, eye, VP, s0, s1, flash);
        gl.uniform1f(gl.getUniformLocation(pAsh, "WRAP"), T_END);
        gl.bindVertexArray(cAsh.vao);
        gl.drawArrays(gl.POINTS, 0, cAsh.count);
      }
      gl.depthMask(true);

      // 4. Pixel pass
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fComp1);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pPixel);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, comp0Tex); gl.uniform1i(gl.getUniformLocation(pPixel, "S"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hdr2Tex); gl.uniform1i(gl.getUniformLocation(pPixel, "G"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, depTex); gl.uniform1i(gl.getUniformLocation(pPixel, "D"), 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, litxTex); gl.uniform1i(gl.getUniformLocation(pPixel, "P"), 3);

      const an = projectPt(VP, rotY(add3(bq.hero, mul3(sway.head(tp), LIVE)), th));
      const distCam = norm3(sub3(eye, tgt)) || 1;
      const near = (t < 2.2 || t > 12.3) ? Math.max(0.0, 11.0 / distCam - 1.0) : 0.0;
      const p0 = projectPt(VP, s0), p1 = projectPt(VP, s1), hc = projectPt(VP, [0, -1.42, 0.42]);
      gl.uniform1i(gl.getUniformLocation(pPixel, "CELL"), CELL);
      const ax = (Math.round(an[0] / 2) * 2 % CELL) - CELL, ay = (Math.round(an[1] / 2) * 2 % CELL) - CELL;
      gl.uniform2i(gl.getUniformLocation(pPixel, "ANCH"), ax, ay);
      gl.uniform1f(gl.getUniformLocation(pPixel, "PULSE"), Math.min(1.0, heart * 9));
      gl.uniform1f(gl.getUniformLocation(pPixel, "TT"), t);
      gl.uniform1f(gl.getUniformLocation(pPixel, "ASH"), T_BURN - 0.2 < t && t < T_OUT - 0.1 ? 1.0 : 0.0);
      gl.uniform2f(gl.getUniformLocation(pPixel, "LV"), 0.80, 0.030 * Math.pow(1 + near, 1.7) + 0.030 * sm((t - T_BURN) / 0.8) * (1 - sm((t - 12.0) / 0.8)));
      gl.uniform1f(gl.getUniformLocation(pPixel, "BIG"), 1.0 + 0.75 * near);
      gl.uniform1f(gl.getUniformLocation(pPixel, "RING"), t - T_HIT > 0 && t - T_HIT < 0.42 ? (t - T_HIT) / 0.42 : 0.0);
      gl.uniform4f(gl.getUniformLocation(pPixel, "H0"), p0[0], p0[1], p0[2], s0[3]);
      gl.uniform4f(gl.getUniformLocation(pPixel, "H1"), p1[0], p1[1], p1[2], s1[3]);
      gl.uniform3f(gl.getUniformLocation(pPixel, "HC"), hc[0], hc[1], hc[2]);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (heart > 0.003) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fComp1Depth);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.depthMask(false);
        const d = norm3(sub3(eye, herow)) || 1;
        const dir = mul3(sub3(eye, herow), 1 / d);
        const pos = add3(herow, mul3(dir, 0.6));
        const flArr = new Float32Array([
          pos[0], pos[1], pos[2], 0.85 * (d - 0.6) / d,
          4.2 * heart, 0.30 * 4.2 * heart, 0.07 * 4.2 * heart, 0.0,
        ]);
        gl.bindBuffer(gl.ARRAY_BUFFER, flareBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, flArr);
        gl.useProgram(pFlare);
        gl.uniformMatrix4fv(gl.getUniformLocation(pFlare, "VP"), false, VP);
        gl.uniform1f(gl.getUniformLocation(pFlare, "PXU"), pxu);
        gl.bindVertexArray(flareVAO);
        gl.drawArrays(gl.POINTS, 0, 1);
        gl.depthMask(true);
      }

      // 5. Bloom + Final
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      let srcTex = glowpTex;
      gl.useProgram(pDown);
      gl.uniform1f(gl.getUniformLocation(pDown, "TH_"), 0.0);
      gl.bindVertexArray(quadVAO);
      for (const m of mips) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.viewport(0, 0, m.w, m.h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(gl.getUniformLocation(pDown, "S"), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = m.tex;
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(pUp);
      for (let i = mips.length - 1; i > 0; i--) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, mips[i - 1].fbo);
        gl.viewport(0, 0, mips[i - 1].w, mips[i - 1].h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mips[i].tex); gl.uniform1i(gl.getUniformLocation(pUp, "S"), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, comp1Tex); gl.uniform1i(gl.getUniformLocation(pFinal, "S"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mips[0].tex); gl.uniform1i(gl.getUniformLocation(pFinal, "B"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nameTex); gl.uniform1i(gl.getUniformLocation(pFinal, "uNameTex"), 2);
      const warm = sm((t - 0.3) / 2.5) * (1 - sm((t - 12.0) / 1.8));
      gl.uniform1f(gl.getUniformLocation(pFinal, "BLOOM"), 0.11);
      gl.uniform1f(gl.getUniformLocation(pFinal, "WARM"), 0.35 + 0.65 * warm);
      gl.uniform1f(gl.getUniformLocation(pFinal, "ASP"), asp);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift || 0);
      gl.uniform2f(gl.getUniformLocation(pFinal, "CEN"), 0.5, 0.52);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(clip((t / T_LIGHT) * 100, 0, 100)),
        lettersCount: N_FLY + N_ASH + N_TRAIL + N_BURST,
        hudSecondLabel: "sparks",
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
