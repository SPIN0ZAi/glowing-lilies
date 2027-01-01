/*
 * Higanbana — Faithful WebGL2 Port of koinoxlovesentropy/higanbana
 * Original work: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy/higanbana)
 * License: MIT
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-higanbana",
    name: "Higanbana Spider Lily",
    subtitle: "Fibrous crimson spider lily, 47-language word sphere, & light ring",
    icon: "lily",
    uiPalette: "ruby",
    eyebrow: "until we meet again",
    defaultQuestion: "Will you watch the red spider lily bloom with me?",
    okayLabel: "Let it bloom",
    noLines: [
      "The words are still gathering in the dark...",
      "The crimson bud is waiting for your heartbeat.",
      "Click to watch the spider lily open!",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // Exact constants from higanbana.py
  const TAU = 2 * Math.PI;
  const T_END = 16.4;
  const FOV = 38.0;
  const T_RISE = 3.3;
  const RISE = 26.0;
  const T_BLOOM = 3.4;
  const T_WORDS = [7.0, 9.8];
  const T_FIELD = 9.9;
  const T_RING = 10.5;
  const RING_V = 170.0;
  const T_QUOTE = 13.2;
  const EXPOSURE = 1.7;
  const E_CAP = 0.55;

  const CAM_KEYS = [
    [0.0, -2.20, 0.00, 15.0, 43.4, 0.0],
    [1.7, -0.80, 0.20, 12.8, 43.0, 0.0],
    [3.3, 0.40, 0.24, 24.0, 41.5, 0.0],
    [5.2, 0.80, 0.36, 31.0, 40.5, 0.0],
    [7.1, 1.00, 0.36, 30.0, 41.0, 0.0],
    [9.5, 1.26, 0.18, 46.0, 40.0, 0.0],
    [12.1, 1.48, -0.02, 86.0, 37.5, -150.0],
    [14.5, 1.60, -0.05, 96.0, 38.0, -225.0],
    [16.4, 1.67, -0.05, 100.0, 38.0, -235.0],
  ];

  const C_PETAL_DEEP = [0.80, 0.05, 0.13];
  const C_PETAL = [1.00, 0.16, 0.26];
  const C_PETAL_TIP = [1.00, 0.42, 0.55];
  const C_STAMEN = [1.00, 0.24, 0.34];
  const C_ANTHER = [1.00, 0.76, 0.36];
  const C_STIGMA = [1.00, 0.80, 0.88];
  const C_STEM = [0.20, 0.88, 0.62];
  const C_TEXT = [0.48, 1.00, 0.80];
  const C_GOLD = [1.00, 0.74, 0.36];
  const C_PINK = [1.00, 0.40, 0.62];
  const C_HAZE = [0.55, 0.03, 0.08];
  const C_GLOW = [0.60, 0.05, 0.14];
  const C_CORE = [1.00, 0.70, 0.42];
  const C_WORD_PINK = [1.00, 0.45, 0.75];
  const C_WORD_MINT = [0.35, 1.00, 0.78];
  const LIGHT = (() => {
    const l = [-0.45, 0.75, 0.50];
    const n = Math.hypot(l[0], l[1], l[2]);
    return [l[0] / n, l[1] / n, l[2] / n];
  })();

  const PHRASES = [
    "until we meet again", "tekrar görüşene dek", "また会う日まで", "다시 만날 때까지", "后会有期",
    "jusqu’à ce qu’on se revoie", "hasta que nos volvamos a ver", "finché non ci rivedremo",
    "até nos vermos de novo", "bis wir uns wiedersehen", "tot we elkaar weer zien",
    "до новой встречи", "до нової зустрічі", "μέχρι να ξανασυναντηθούμε",
    "do ponownego spotkania", "tills vi ses igen", "til vi ses igjen", "indtil vi ses igen",
    "kunnes tapaamme taas", "yenidən görüşənədək", "تا دیدار دوباره", "حتى نلتقي مجددًا",
    "להתראות", "फिर मिलेंगे", "আবার দেখা হবে", "sampai jumpa lagi", "hẹn gặp lại",
    "a hui hou", "na shledanou", "viszontlátásra", "până ne revedem", "ĝis revido",
    "ნახვამდის", "ցտեսություն", "แล้วพบกันใหม่", "қайта көріскенше", "yana koʻrishguncha",
    "tutaonana tena", "hanggang sa muli", "до нова среща", "do ponovnog viđenja",
    "iki pasimatymo", "uz redzēšanos", "nägemiseni", "mirupafshim", "sjáumst aftur", "tan y tro nesaf",
  ];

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
      integers: (a, b) => a + Math.floor(rand() * (b - a)),
      choice: (arr) => arr[Math.floor(rand() * arr.length)],
    };
  }

  const clip = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sm = (x) => { const k = clip(x, 0, 1); return k * k * (3 - 2 * k); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const spring = (x, z = 0.62, w = 2.3) => {
    if (x <= 0) return 0;
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x));
  };
  const heartbeat = (t) => {
    if (t >= T_BLOOM + 0.3) return 0;
    const x = (t + 0.30 * t * t) % 1.0;
    const b = Math.exp(-Math.pow(x / 0.07, 2)) + Math.exp(-Math.pow((x - 1) / 0.07, 2)) + 0.55 * Math.exp(-Math.pow((x - 0.2) / 0.07, 2));
    return b * (1 - sm((t - T_BLOOM) / 0.3));
  };

  function unitDisk(rng, n) {
    const out = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(rng.rand()), a = rng.rand() * TAU;
      out[i * 2] = r * Math.cos(a);
      out[i * 2 + 1] = r * Math.sin(a);
    }
    return out;
  }

  const LOD = {
    main: { W: 11, S: 220, SS: 360, NA: 24, NPED: 24, NF: 28, NSP: 520 },
    near: { W: 6, S: 60, SS: 72, NA: 8, NPED: 6, NF: 6, NSP: 90 },
    far: { W: 4, S: 30, SS: 44, NA: 5, NPED: 5, NF: 4, NSP: 45 },
  };

  class Flower {
    constructor(seed, base, height, lodName, yaw = 0, nFlorets = 6, scale = 1.0, tint = [1, 1, 1], stemGain = 1.0, petalGain = 1.0, stamenGain = 1.0) {
      const rng = createRng(seed);
      this.lod = LOD[lodName];
      this.base = base.slice();
      this.h = height;
      this.sc = scale;
      this.tint = tint.slice();
      this.stemGain = stemGain;
      this.petalGain = petalGain;
      this.stamenGain = stamenGain;
      this.bend = [rng.normal(0, 0.03 * height), 0, rng.normal(0, 0.03 * height)];
      this.top = [this.base[0] + this.bend[0], this.base[1] + height, this.base[2] + this.bend[2]];
      const nf = this.nf = nFlorets;
      this.phi = new Float32Array(nf);
      this.el = new Float32Array(nf);
      this.delay = new Float32Array(nf);
      const prot = new Float32Array(nf);
      for (let i = 0; i < nf; i++) {
        this.phi[i] = yaw + (TAU * i) / nf + rng.normal(0, 0.18);
        this.el[i] = rng.uniform(-0.05, 0.40);
        this.delay[i] = rng.uniform(0, 0.45);
        prot[i] = rng.uniform(0, TAU);
      }
      const P = nf * 6, Q = nf * 7;
      this.P = P; this.Q = Q;
      this.beta = new Float32Array(P);
      this.curlJ = new Float32Array(P);
      this.lenJ = new Float32Array(P);
      this.wph = new Float32Array(P);
      this.twist = new Float32Array(P);
      for (let i = 0; i < P; i++) {
        const fi = Math.floor(i / 6);
        this.beta[i] = (TAU * (i % 6)) / 6 + prot[fi] + rng.normal(0, 0.1);
        this.curlJ[i] = rng.uniform(0.85, 1.12);
        this.lenJ[i] = rng.uniform(0.9, 1.1);
        this.wph[i] = rng.uniform(0, TAU);
        this.twist[i] = rng.normal(0, 0.5);
      }
      this.sbeta = new Float32Array(Q);
      this.slen = new Float32Array(Q);
      this.sbend = new Float32Array(Q);
      this.pist = new Uint8Array(Q);
      for (let i = 0; i < Q; i++) {
        const fi = Math.floor(i / 7);
        this.sbeta[i] = (TAU * (i % 7)) / 6 + prot[fi] + Math.PI / 6 + rng.normal(0, 0.12);
        this.slen[i] = rng.uniform(0.85, 1.1);
        this.sbend[i] = rng.uniform(0.7, 1.25);
        this.pist[i] = (i % 7) === 6 ? 1 : 0;
      }

      const { W, S, SS, NA, NPED } = this.lod;
      this.sP = new Float32Array(S);
      for (let i = 0; i < S; i++) this.sP[i] = i / (S - 1);
      this.sS = new Float32Array(SS);
      for (let i = 0; i < SS; i++) this.sS[i] = i / (SS - 1);
      this.wArr = new Float32Array(W);
      for (let i = 0; i < W; i++) this.wArr[i] = -1 + (2 * i) / (W - 1);
      this.hwProf = new Float32Array(S);
      let maxProf = 1e-6;
      for (let i = 0; i < S; i++) {
        const p = Math.pow(this.sP[i], 0.4) * Math.pow(1 - this.sP[i], 0.55);
        this.hwProf[i] = p;
        if (p > maxProf) maxProf = p;
      }
      for (let i = 0; i < S; i++) this.hwProf[i] /= maxProf;

      this.jp = new Float32Array(P * W * S * 3);
      for (let i = 0; i < this.jp.length; i++) this.jp[i] = rng.normal(0, 0.010 * scale);
      this.js = new Float32Array(Q * SS * 3);
      for (let i = 0; i < this.js.length; i++) this.js[i] = rng.normal(0, 0.006 * scale);
      this.anth = new Float32Array(Q * NA * 3);
      for (let i = 0; i < Q * NA; i++) {
        this.anth[i * 3] = rng.normal(0, 1) * 0.10 * scale;
        this.anth[i * 3 + 1] = rng.normal(0, 1) * 0.06 * scale;
        this.anth[i * 3 + 2] = rng.normal(0, 1) * 0.10 * scale;
      }
      this.nHead = P * W * S + Q * SS + Q * NA + nf * NPED;
      this.diskHead = unitDisk(rng, this.nHead);
      this.coreN = 0;
      this._lastKey = "";
      this._headCache = null;

      // Build stem
      const { NF, NSP } = this.lod;
      const nStem = NF * NSP;
      this.stemX = new Float32Array(nStem * 3);
      this.stemRgb = new Float32Array(nStem * 3);
      this.stemArea = new Float32Array(nStem);
      this.stemYf = new Float32Array(nStem);
      let idx = 0;
      for (let f = 0; f < NF; f++) {
        for (let s = 0; s < NSP; s++) {
          const y = (height * s) / (NSP - 1);
          const yf = y / height;
          const th = (TAU * f) / NF + 0.35 * yf;
          const r = (0.46 - 0.10 * yf) * scale;
          const nx = Math.cos(th), nz = Math.sin(th);
          const cx = this.base[0] + yf * yf * this.bend[0];
          const cy = this.base[1] + y;
          const cz = this.base[2] + yf * yf * this.bend[2];
          this.stemX[idx * 3] = cx + r * nx + rng.normal(0, 0.006 * scale);
          this.stemX[idx * 3 + 1] = cy;
          this.stemX[idx * 3 + 2] = cz + r * nz + rng.normal(0, 0.006 * scale);
          const lam = Math.max(nx * LIGHT[0] + nz * LIGHT[2], 0);
          const sh = (0.35 + 0.65 * lam) * stemGain;
          this.stemRgb[idx * 3] = C_STEM[0] * sh;
          this.stemRgb[idx * 3 + 1] = C_STEM[1] * sh;
          this.stemRgb[idx * 3 + 2] = C_STEM[2] * sh;
          this.stemArea[idx] = (height / NSP) * ((TAU * r) / NF);
          this.stemYf[idx] = yf;
          idx++;
        }
      }
      this.nStem = nStem;
      this.diskStem = unitDisk(rng, nStem);
    }

    enableCore(n = 800, seed = 3) {
      const rng = createRng(seed);
      this.coreN = n;
      this.coreU = new Float32Array(this.nf * n);
      this.coreDir = new Float32Array(this.nf * n * 3);
      for (let i = 0; i < this.nf * n; i++) {
        this.coreU[i] = rng.rand();
        const dx = rng.normal(0, 1), dy = rng.normal(0, 1), dz = rng.normal(0, 1);
        const l = Math.hypot(dx, dy, dz) || 1;
        const sr = Math.sqrt(rng.rand());
        this.coreDir[i * 3] = (dx / l) * sr;
        this.coreDir[i * 3 + 1] = (dy / l) * sr;
        this.coreDir[i * 3 + 2] = (dz / l) * sr;
      }
      this.coreDisk = unitDisk(rng, this.nf * n);
    }

    head(bf) {
      const key = bf.map((v) => v.toFixed(3)).join(",");
      if (key === this._lastKey && this._headCache) return this._headCache;

      const { nf, sc, lod, P, Q } = this;
      const { W, S, SS, NA, NPED } = lod;
      const pos = new Float32Array(this.nHead * 3);
      const col = new Float32Array(this.nHead * 3);
      const area = new Float32Array(this.nHead);
      const nrm = new Float32Array(this.nHead * 3);

      const aArr = [], ttArr = [], vArr = [], p0Arr = [], bsfArr = [];
      let bfMean = 0;
      for (let f = 0; f < nf; f++) {
        const b = bf[f];
        bfMean += b;
        const bsf = sm(clip(b, 0, 1));
        bsfArr.push(bsf);
        const el = lerp(1.40, this.el[f], sm(clip(b * 1.25, 0, 1)));
        const phi = this.phi[f];
        const rx = Math.cos(phi), rz = Math.sin(phi);
        const tx = -Math.sin(phi), tz = Math.cos(phi);
        const ax = Math.cos(el) * rx, ay = Math.sin(el), az = Math.cos(el) * rz;
        // v = a x t
        const vx = ay * tz, vy = az * tx - ax * tz, vz = -ay * tx;
        const ped = lerp(0.3, 1.9, bsf) * sc;
        aArr.push([ax, ay, az]);
        ttArr.push([tx, 0, tz]);
        vArr.push([vx, vy, vz]);
        p0Arr.push([this.top[0] + ax * ped, this.top[1] + ay * ped, this.top[2] + az * ped]);
      }
      bfMean /= nf;
      const budDim = this.coreN ? lerp(0.85, 1.0, sm(bfMean / 0.3)) : 1.0;

      let idx = 0;
      const hw0Mean = new Float32Array(nf);
      const lpMean = new Float32Array(nf);

      // Petals
      for (let p = 0; p < P; p++) {
        const f = Math.floor(p / 6);
        const b = bf[f], bs = bsfArr[f];
        const A = aArr[f], T_ = ttArr[f], V = vArr[f], P0 = p0Arr[f];
        const cb = Math.cos(this.beta[p]), sb = Math.sin(this.beta[p]);
        const ex = cb * T_[0] + sb * V[0], ey = cb * T_[1] + sb * V[1], ez = cb * T_[2] + sb * V[2];
        // B = A x e
        const Bx = A[1] * ez - A[2] * ey, By = A[2] * ex - A[0] * ez, Bz = A[0] * ey - A[1] * ex;
        const psi0 = lerp(0.30, 0.58, b), curl = lerp(-0.78, 3.0, b) * this.curlJ[p];
        const Lp = lerp(2.3, 4.7, bs) * this.lenJ[p] * sc;
        const hw0 = lerp(0.21, 0.30, bs) * sc;
        hw0Mean[f] = hw0;
        lpMean[f] += Lp / 6;
        const ds = Lp / (S - 1);
        const amp = lerp(0.01, 0.13, bs) * sc;

        // Spine C[S]
        let cx = P0[0], cy = P0[1], cz = P0[2];
        for (let si = 0; si < S; si++) {
          const s = this.sP[si];
          const psi = psi0 + curl * Math.pow(s, 1.7);
          const cp = Math.cos(psi), sp = Math.sin(psi);
          const tgx = cp * A[0] + sp * ex, tgy = cp * A[1] + sp * ey, tgz = cp * A[2] + sp * ez;
          if (si > 0) {
            cx += tgx * ds; cy += tgy * ds; cz += tgz * ds;
          }
          // Nn = Tg x B
          const nx = tgy * Bz - tgz * By, ny = tgz * Bx - tgx * Bz, nz = tgx * By - tgy * Bx;
          const tw = this.twist[p] * bs * s;
          const ct = Math.cos(tw), st = Math.sin(tw);
          const btx = ct * Bx + st * nx, bty = ct * By + st * ny, btz = ct * Bz + st * nz;
          const ntx = ct * nx - st * Bx, nty = ct * ny - st * By, ntz = ct * nz - st * Bz;
          const hw = hw0 * this.hwProf[si];
          const lam = Math.abs(ntx * LIGHT[0] + nty * LIGHT[1] + ntz * LIGHT[2]);
          const occ = 0.40 + 0.60 * sm(s / 0.3);
          const tc = Math.pow(s, 1.5) * 0.75;
          const sSm = sm(s / 0.35);
          const colBase = [
            lerp(C_PETAL_DEEP[0], lerp(C_PETAL_DEEP[0], lerp(C_PETAL[0], C_PETAL_TIP[0], tc), 0.35 + 0.65 * bs), sSm),
            lerp(C_PETAL_DEEP[1], lerp(C_PETAL_DEEP[1], lerp(C_PETAL[1], C_PETAL_TIP[1], tc), 0.35 + 0.65 * bs), sSm),
            lerp(C_PETAL_DEEP[2], lerp(C_PETAL_DEEP[2], lerp(C_PETAL[2], C_PETAL_TIP[2], tc), 0.35 + 0.65 * bs), sSm),
          ];
          const arCell = ds * ((2 * hw) / (W - 1));

          for (let wi = 0; wi < W; wi++) {
            const w = this.wArr[wi];
            const wave = amp * Math.pow(Math.abs(w), 1.5) * Math.sin(TAU * 4.5 * s + this.wph[p] + 2.5 * w);
            const jOff = ((p * W + wi) * S + si) * 3;
            pos[idx * 3] = cx + w * hw * btx + wave * ntx + this.jp[jOff];
            pos[idx * 3 + 1] = cy + w * hw * bty + wave * nty + this.jp[jOff + 1];
            pos[idx * 3 + 2] = cz + w * hw * btz + wave * ntz + this.jp[jOff + 2];
            const k = (0.35 + 0.65 * lam) * occ * (1 + (Math.abs(w) > 0.99 ? 0.7 : 0)) * this.petalGain * budDim;
            col[idx * 3] = colBase[0] * k * this.tint[0];
            col[idx * 3 + 1] = colBase[1] * k * this.tint[1];
            col[idx * 3 + 2] = colBase[2] * k * this.tint[2];
            area[idx] = arCell;
            nrm[idx * 3] = ntx; nrm[idx * 3 + 1] = nty; nrm[idx * 3 + 2] = ntz;
            idx++;
          }
        }
      }

      // Stamens + Pistil + Anthers
      const tipX = new Float32Array(Q * 3);
      for (let q = 0; q < Q; q++) {
        const f = Math.floor(q / 7);
        const b = bf[f], A = aArr[f], T_ = ttArr[f], V = vArr[f], P0 = p0Arr[f];
        const cs = Math.cos(this.sbeta[q]), ss = Math.sin(this.sbeta[q]);
        const eq = [cs * T_[0] + ss * V[0], cs * T_[1] + ss * V[1], cs * T_[2] + ss * V[2]];
        const g0 = this.pist[q] ? 0.08 : 0.32;
        const cg = Math.cos(g0), sg = Math.sin(g0);
        let t0x = cg * A[0] + sg * eq[0], t0y = cg * A[1] + sg * eq[1], t0z = cg * A[2] + sg * eq[2];
        const l0 = Math.hypot(t0x, t0y, t0z) || 1;
        t0x /= l0; t0y /= l0; t0z /= l0;
        let t1x = 0.5 * A[0] + 0.4 * this.sbend[q] * eq[0], t1y = 1.0 + 0.5 * A[1] + 0.4 * this.sbend[q] * eq[1], t1z = 0.5 * A[2] + 0.4 * this.sbend[q] * eq[2];
        const l1 = Math.hypot(t1x, t1y, t1z) || 1;
        t1x /= l1; t1y /= l1; t1z /= l1;
        const grow = sm(clip((b - 0.15) / 0.85, 0, 1));
        const Ls = lerp(1.3, 8.8, grow) * this.slen[q] * (this.pist[q] ? 1.08 : 1.0) * sc;
        const dss = Ls / (SS - 1);
        const vis = 0.25 + 0.75 * sm((b - 0.1) / 0.5);
        const bCl = clip(b, 0, 1.1);
        let cx = P0[0], cy = P0[1], cz = P0[2];

        for (let si = 0; si < SS; si++) {
          const kk = Math.pow(this.sS[si], 1.25) * bCl;
          let tmx = (1 - kk) * t0x + kk * t1x, tmy = (1 - kk) * t0y + kk * t1y, tmz = (1 - kk) * t0z + kk * t1z;
          const lm = Math.hypot(tmx, tmy, tmz) || 1;
          tmx /= lm; tmy /= lm; tmz /= lm;
          if (si > 0) { cx += tmx * dss; cy += tmy * dss; cz += tmz * dss; }
          const jOff = (q * SS + si) * 3;
          pos[idx * 3] = cx + this.js[jOff];
          pos[idx * 3 + 1] = cy + this.js[jOff + 1];
          pos[idx * 3 + 2] = cz + this.js[jOff + 2];
          const k = vis * (0.55 + 0.45 * this.sS[si]) * this.stamenGain;
          col[idx * 3] = C_STAMEN[0] * k * this.tint[0];
          col[idx * 3 + 1] = C_STAMEN[1] * k * this.tint[1];
          col[idx * 3 + 2] = C_STAMEN[2] * k * this.tint[2];
          area[idx] = dss * 0.16 * sc;
          idx++;
        }
        tipX[q * 3] = pos[(idx - 1) * 3];
        tipX[q * 3 + 1] = pos[(idx - 1) * 3 + 1];
        tipX[q * 3 + 2] = pos[(idx - 1) * 3 + 2];
      }

      for (let q = 0; q < Q; q++) {
        const f = Math.floor(q / 7);
        const av = sm((bf[f] - 0.3) / 0.4) * Math.min(this.stamenGain, 1.6);
        const ca = this.pist[q] ? C_STIGMA : C_ANTHER;
        for (let ai = 0; ai < NA; ai++) {
          const aOff = (q * NA + ai) * 3;
          pos[idx * 3] = tipX[q * 3] + this.anth[aOff];
          pos[idx * 3 + 1] = tipX[q * 3 + 1] + this.anth[aOff + 1];
          pos[idx * 3 + 2] = tipX[q * 3 + 2] + this.anth[aOff + 2];
          col[idx * 3] = ca[0] * av * this.tint[0];
          col[idx * 3 + 1] = ca[1] * av * this.tint[1];
          col[idx * 3 + 2] = ca[2] * av * this.tint[2];
          area[idx] = 0.012 * sc * sc;
          idx++;
        }
      }

      // Pedicels
      for (let f = 0; f < nf; f++) {
        const A = aArr[f];
        const ped = lerp(0.3, 1.9, bsfArr[f]) * sc;
        for (let pi = 0; pi < NPED; pi++) {
          const u = pi / (NPED - 1);
          pos[idx * 3] = this.top[0] + A[0] * ped * u;
          pos[idx * 3 + 1] = this.top[1] + A[1] * ped * u;
          pos[idx * 3 + 2] = this.top[2] + A[2] * ped * u;
          col[idx * 3] = C_STEM[0] * 0.8 * this.tint[0];
          col[idx * 3 + 1] = C_STEM[1] * 0.8 * this.tint[1];
          col[idx * 3 + 2] = C_STEM[2] * 0.8 * this.tint[2];
          area[idx] = (ped / NPED) * 0.12 * sc;
          idx++;
        }
      }

      if (this.coreN) {
        this.coreX = new Float32Array(this.nf * this.coreN * 3);
        let ci = 0;
        for (let f = 0; f < nf; f++) {
          const A = aArr[f], P0 = p0Arr[f], hw0 = hw0Mean[f], Lm = lpMean[f];
          for (let k = 0; k < this.coreN; k++) {
            const u = this.coreU[ci] * 0.85 + 0.05;
            const rad = 0.9 * hw0 * Math.pow(Math.sin(Math.PI * u), 0.8);
            this.coreX[ci * 3] = P0[0] + A[0] * (u * Lm) + rad * this.coreDir[ci * 3];
            this.coreX[ci * 3 + 1] = P0[1] + A[1] * (u * Lm) + rad * this.coreDir[ci * 3 + 1];
            this.coreX[ci * 3 + 2] = P0[2] + A[2] * (u * Lm) + rad * this.coreDir[ci * 3 + 2];
            ci++;
          }
        }
      }

      this._lastKey = key;
      this._headCache = { pos, col, area, nrm };
      return this._headCache;
    }
  }

  function buildPhraseMasks() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 64;
    const ctx = c.getContext("2d");
    const masks = [];
    for (let i = 0; i < PHRASES.length; i++) {
      const txt = PHRASES[i];
      ctx.clearRect(0, 0, 512, 64);
      ctx.font = "36px Georgia, 'Noto Sans', 'Segoe UI', serif";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      const w = Math.min(500, Math.ceil(ctx.measureText(txt).width) + 6);
      ctx.fillText(txt, 2, 32);
      const data = ctx.getImageData(0, 0, w, 64).data;
      const pts = [];
      for (let y = 0; y < 64; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const a = data[(y * w + x) * 4 + 3] / 255;
          if (a > 0.3) pts.push([x, y, a]);
        }
      }
      masks.push({ w, h: 64, pts });
    }
    return masks;
  }

  function buildWords(masks, center) {
    const rng = createRng(3);
    const R = 12.0, EM_CM = 1.55, SIZE = 36, ROWS = 15;
    const cmpp = EM_CM / SIZE;
    const lon = [], lat = [], alpha = [], row = [], frac = [], area = [];
    let k = 0;
    const n = masks.length;
    for (let ri = 0; ri < ROWS; ri++) {
      const lat0 = (ri - (ROWS - 1) / 2) * ((EM_CM * 1.12) / R);
      const circ = (TAU * R * Math.cos(lat0)) / cmpp;
      let x = rng.uniform(0, 60);
      const gap = 0.7 * SIZE;
      while (true) {
        const m = masks[k % n];
        if (x + m.w > circ - gap) break;
        for (const [xs, ys, a] of m.pts) {
          lon.push(((x + xs) * cmpp) / (R * Math.cos(lat0)));
          lat.push(lat0 - ((ys - m.h / 2) * cmpp) / R);
          alpha.push(a);
          row.push(ri);
          frac.push((x + xs) / circ);
          area.push(2.2 * cmpp * cmpp * a * 2.5);
        }
        x += m.w + gap;
        k++;
      }
    }
    const N = lon.length;
    const disk = unitDisk(rng, N);
    const v0 = new Float32Array(N * 4);
    const v1 = new Float32Array(N * 4);
    const v2 = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const om = (row[i] % 2 === 0 ? 0.20 : -0.16);
      const tDis = T_WORDS[1] + 0.3 * rng.rand();
      const keep = rng.rand() < 0.03 ? 1 : 0;
      const vel = rng.uniform(3, 10), vup = rng.uniform(1, 4);
      v0[i * 4] = lon[i]; v0[i * 4 + 1] = lat[i]; v0[i * 4 + 2] = alpha[i]; v0[i * 4 + 3] = row[i];
      v1[i * 4] = frac[i]; v1[i * 4 + 1] = om; v1[i * 4 + 2] = rng.normal(0, 1); v1[i * 4 + 3] = tDis;
      v2[i * 4] = keep ? vel : -1; v2[i * 4 + 1] = vup; v2[i * 4 + 2] = area[i]; v2[i * 4 + 3] = disk[i * 2];
    }
    const v3 = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      v3[i * 4] = rng.normal(0, 2.0); v3[i * 4 + 1] = rng.normal(0, 2.0); v3[i * 4 + 2] = rng.normal(0, 2.0);
      v3[i * 4 + 3] = disk[i * 2 + 1];
    }
    return { v0, v1, v2, v3, count: N, center };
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
    const sScale = H / 1920;
    const fLen = (H / 2) / Math.tan((FOV * Math.PI) / 360);

    function camParams(t) {
      let i = 0;
      for (let k = 0; k < CAM_KEYS.length - 1; k++) if (t >= CAM_KEYS[k][0]) i = k;
      i = Math.min(i, CAM_KEYS.length - 2);
      const t0 = CAM_KEYS[i][0], t1 = CAM_KEYS[i + 1][0];
      const u = clip((t - t0) / (t1 - t0), 0, 1);
      const tanAt = (j) => {
        if (j === 0) return CAM_KEYS[1].slice(1).map((v, k) => (v - CAM_KEYS[0][k + 1]) / (CAM_KEYS[1][0] - CAM_KEYS[0][0]));
        const n = CAM_KEYS.length;
        if (j === n - 1) return CAM_KEYS[n - 1].slice(1).map((v, k) => (v - CAM_KEYS[n - 2][k + 1]) / (CAM_KEYS[n - 1][0] - CAM_KEYS[n - 2][0]));
        return CAM_KEYS[j + 1].slice(1).map((v, k) => (v - CAM_KEYS[j - 1][k + 1]) / (CAM_KEYS[j + 1][0] - CAM_KEYS[j - 1][0]));
      };
      const m0 = tanAt(i).map((v) => v * (t1 - t0)), m1 = tanAt(i + 1).map((v) => v * (t1 - t0));
      const u2 = u * u, u3 = u2 * u;
      const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
      return [0, 1, 2, 3, 4].map((k) => h00 * CAM_KEYS[i][k + 1] + h10 * m0[k] + h01 * CAM_KEYS[i + 1][k + 1] + h11 * m1[k]);
    }

    function riseAt(t) {
      const k = Math.pow(1 - clip(t / T_RISE, 0, 1), 2);
      return [-RISE * k, 0.72 + 0.28 * (1 - k)];
    }

    const seed = 11;
    const mainFl = new Flower(seed, [0, 0, 0], 42.0, "main", 0.3);
    mainFl.enableCore(750, 3);
    const headC = [mainFl.top[0], mainFl.top[1] + 0.8, mainFl.top[2]];

    function getCamera(t) {
      const [az, el, dist, tyBase, oy] = camParams(t);
      const ty = tyBase + 0.9 * riseAt(t)[0];
      const tgt = [mainFl.bend[0] * Math.pow(ty / 42, 2), ty, mainFl.bend[2] * Math.pow(ty / 42, 2)];
      const off = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
      const eye = [tgt[0] + dist * off[0], tgt[1] + dist * off[1], tgt[2] + dist * off[2]];
      const fwd = [-off[0], -off[1], -off[2]];
      const rRaw = [-fwd[2], 0, fwd[0]];
      const rl = Math.hypot(rRaw[0], rRaw[2]) || 1;
      const right = [rRaw[0] / rl, 0, rRaw[2] / rl];
      const up = [
        right[1] * fwd[2] - right[2] * fwd[1],
        right[2] * fwd[0] - right[0] * fwd[2],
        right[0] * fwd[1] - right[1] * fwd[0],
      ];
      const hp = [headC[0], headC[1] + riseAt(t)[0], headC[2]];
      const focus = Math.hypot(hp[0] - eye[0], hp[1] - eye[1], hp[2] - eye[2]);
      return { eye, fwd, right, up, focus, oy: oy * sScale };
    }

    // Field flowers
    const rngF = createRng(seed + 1);
    const cam13 = getCamera(13.7);
    const fwdH = (() => { const l = Math.hypot(cam13.fwd[0], cam13.fwd[2]) || 1; return [cam13.fwd[0] / l, 0, cam13.fwd[2] / l]; })();
    const rightH = [-fwdH[2], 0, fwdH[0]];
    const dMain = Math.hypot(mainFl.base[0] - cam13.eye[0], mainFl.base[2] - cam13.eye[2]);
    const tanH = Math.tan((FOV * Math.PI) / 360) * (W / H);
    const field = [], fPos = [];
    let guard = 0;
    while (field.length < 56 && guard++ < 2000) {
      const depth = -70 + 480 * Math.pow(rngF.rand(), 1.5);
      const dc = dMain + depth;
      if (dc < 50) continue;
      const half = dc * tanH * 1.6;
      const lat = rngF.uniform(-half, half);
      if (Math.hypot(depth, lat) < 15) continue;
      if (depth < -5 && Math.abs(lat) < 0.5 * dc * tanH) continue;
      const p = [mainFl.base[0] + fwdH[0] * depth + rightH[0] * lat, mainFl.base[1], mainFl.base[2] + fwdH[2] * depth + rightH[2] * lat];
      if (fPos.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 10)) continue;
      fPos.push(p);
      const g = rngF.uniform(0.62, 0.85);
      const fl = new Flower(rngF.integers(1, 1 << 29), p, rngF.uniform(26, 48), dc < 135 ? "near" : "far", rngF.uniform(0, TAU), rngF.integers(5, 8), rngF.uniform(0.9, 1.1), [g, 0.62 * g, 0.62 * g], 0.45, 0.6, 2.2);
      fl.t0 = T_RING + Math.hypot(depth, lat) / RING_V + rngF.uniform(0, 0.2);
      fl.gph = rngF.uniform(0, TAU);
      field.push(fl);
    }

    const masks = buildPhraseMasks();
    const words = buildWords(masks, [headC[0], headC[1] + 0.5, headC[2]]);

    // Thresholds for main flower
    const tr = createRng(seed + 5);
    const thrHead = new Float32Array(mainFl.nHead);
    for (let i = 0; i < thrHead.length; i++) thrHead[i] = tr.rand();
    const thrCore = new Float32Array(mainFl.nf * mainFl.coreN);
    for (let i = 0; i < thrCore.length; i++) thrCore[i] = tr.rand();
    const thrStem = new Float32Array(mainFl.nStem);
    for (let i = 0; i < thrStem.length; i++) thrStem[i] = tr.rand();

    // Sparks from bud
    const spRng = createRng(seed + 3);
    const sparkDir = new Float32Array(1200 * 3), sparkPh = new Float32Array(1200), sparkV = new Float32Array(1200), sparkDisk = unitDisk(spRng, 1200);
    for (let i = 0; i < 1200; i++) {
      const dx = spRng.normal(0, 1), dy = spRng.normal(0, 1) + 1.4, dz = spRng.normal(0, 1);
      const l = Math.hypot(dx, dy, dz) || 1;
      sparkDir[i * 3] = dx / l; sparkDir[i * 3 + 1] = dy / l; sparkDir[i * 3 + 2] = dz / l;
      sparkPh[i] = spRng.rand();
      sparkV[i] = spRng.uniform(2.5, 8);
    }

    // Ground ring (GPU)
    const rgRng = createRng(17);
    const RG_N = 20000;
    const rgData = new Float32Array(RG_N * 4);
    const rgData2 = new Float32Array(RG_N * 4);
    const rgDisk = unitDisk(rgRng, RG_N);
    for (let i = 0; i < RG_N; i++) {
      rgData[i * 4] = rgRng.uniform(0, TAU);
      rgData[i * 4 + 1] = rgRng.normal(0, 1);
      rgData[i * 4 + 2] = rgRng.normal(0, 1);
      rgData[i * 4 + 3] = Math.pow(rgRng.rand(), 2) * 0.5;
      rgData2[i * 4] = rgRng.rand() < 0.6 ? 1 : 0;
      rgData2[i * 4 + 1] = rgDisk[i * 2];
      rgData2[i * 4 + 2] = rgDisk[i * 2 + 1];
    }

    // Pollen (GPU)
    const plRng = createRng(5);
    const PL_FAR = 1100, PL_NEAR = 220, PL_K = 4, PL_N = (PL_FAR + PL_NEAR) * PL_K;
    const plData = new Float32Array(PL_N * 4), plData2 = new Float32Array(PL_N * 4);
    const plDisk = unitDisk(plRng, PL_N);
    for (let i = 0; i < PL_FAR + PL_NEAR; i++) {
      const isNear = i >= PL_FAR;
      let px, py, pz;
      if (!isNear) {
        const r = Math.sqrt(plRng.rand()) * 230, a = plRng.rand() * TAU;
        px = Math.cos(a) * r + fwdH[0] * 120 + mainFl.base[0];
        py = plRng.uniform(4, 90);
        pz = Math.sin(a) * r + fwdH[2] * 120 + mainFl.base[2];
      } else {
        px = plRng.normal(0, 7) + mainFl.base[0];
        py = plRng.normal(0, 7) + 42;
        pz = plRng.normal(0, 7) + mainFl.base[2];
      }
      const ph0 = plRng.uniform(0, TAU), ph1 = plRng.uniform(0, TAU), ph2 = plRng.uniform(0, TAU);
      const rise = plRng.uniform(0.4, 1.4), gold = plRng.rand() < 0.78 ? 1 : 0, sz = plRng.uniform(0.02, 0.07);
      for (let k = 0; k < PL_K; k++) {
        const idx = i * PL_K + k;
        plData[idx * 4] = px; plData[idx * 4 + 1] = py; plData[idx * 4 + 2] = pz; plData[idx * 4 + 3] = isNear ? 1 : 0;
        plData2[idx * 4] = ph0; plData2[idx * 4 + 1] = ph1; plData2[idx * 4 + 2] = rise; plData2[idx * 4 + 3] = gold ? sz * 2.5 : -sz * 2.5;
      }
    }
    const plData3 = new Float32Array(PL_N * 4);
    for (let i = 0; i < PL_N; i++) {
      plData3[i * 4] = plDisk[i * 2]; plData3[i * 4 + 1] = plDisk[i * 2 + 1];
      plData3[i * 4 + 2] = ((i / PL_K) | 0) * 0.17;
    }

    // Shaders
    const PT_COMMON = `
uniform vec3 EYE, FWD, RIGHT, UP_CAM, BASE_C;
uniform vec2 RES, CAM_EXTRA; // fLen, oy
uniform float S_SCALE, E_CAP;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
vec4 projectPoint(vec3 X, vec3 rgb, float area, vec2 disk, float blur, out vec3 outCol) {
  vec3 rel = X - EYE;
  float zc = dot(rel, FWD);
  if (zc <= 1.0) { outCol = vec3(0.0); return vec4(2.0, 2.0, 2.0, 1.0); }
  float inv = CAM_EXTRA.x / zc;
  float sx = RES.x * 0.5 + dot(rel, RIGHT) * inv;
  float sy = RES.y * 0.5 + CAM_EXTRA.y - dot(rel, UP_CAM) * inv;
  float coc = min(6.0 * S_SCALE * abs(1.0 - CAM_EXTRA.z / zc), 14.0 * S_SCALE) + blur * S_SCALE;
  sx += disk.x * coc;
  sy += disk.y * coc;
  float e = min(area * inv * inv, E_CAP) * exp(-max(zc - 160.0, 0.0) / 400.0);
  e *= 0.08 + 0.92 * sm((X.y - 1.0) / 24.0);
  outCol = rgb * e;
  return vec4((sx / RES.x) * 2.0 - 1.0, 1.0 - (sy / RES.y) * 2.0, 0.0, 1.0);
}`;

    const PT_FS = `#version 300 es
precision highp float;
in vec3 vCol;
out vec4 frag;
void main() { frag = vec4(vCol, 0.0); }`;

    const DYN_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aCol;
layout(location = 2) in vec4 aExtra; // area, disk.x, disk.y, blur
out vec3 vCol;
uniform vec3 EYE, FWD, RIGHT, UP_CAM, CAM_EXTRA;
uniform vec2 RES;
uniform float S_SCALE, E_CAP;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  vec3 rel = aPos - EYE;
  float zc = dot(rel, FWD);
  if (zc <= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float inv = CAM_EXTRA.x / zc;
  float sx = RES.x * 0.5 + dot(rel, RIGHT) * inv;
  float sy = RES.y * 0.5 + CAM_EXTRA.y - dot(rel, UP_CAM) * inv;
  float coc = min(6.0 * S_SCALE * abs(1.0 - CAM_EXTRA.z / zc), 14.0 * S_SCALE) + aExtra.w * S_SCALE;
  sx += aExtra.y * coc;
  sy += aExtra.z * coc;
  float e = min(aExtra.x * inv * inv, E_CAP) * exp(-max(zc - 160.0, 0.0) / 400.0);
  e *= 0.08 + 0.92 * sm((aPos.y - 1.0) / 24.0);
  vCol = aCol * e;
  gl_Position = vec4((sx / RES.x) * 2.0 - 1.0, 1.0 - (sy / RES.y) * 2.0, 0.0, 1.0);
  gl_PointSize = 1.25;
}`;

    const WORDS_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a0; // lon, lat, alpha, row
layout(location = 1) in vec4 a1; // frac, om, jit, tDis
layout(location = 2) in vec4 a2; // keepVel, vup, area, diskX
layout(location = 3) in vec4 a3; // vrand.xyz, diskY
out vec3 vCol;
uniform vec3 EYE, FWD, RIGHT, UP_CAM, CAM_EXTRA, W_CENTER;
uniform vec2 RES;
uniform float T, S_SCALE, E_CAP;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  if (T < 6.95 || T > 16.3) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float rev = sm((T - (7.0 + 0.06 * a0.w + 0.9 * a1.x)) / 0.25);
  float c = sm((T - a1.w) / 0.65);
  float lon0 = a0.x + a1.y * (min(T, a1.w) - 7.0) + (1.0 - rev) * 0.12 * a1.z;
  float lon = lon0 + 2.6 * pow(c, 1.5) * sign(a1.y);
  float lat = a0.y * (1.0 - 0.35 * c);
  vec3 n = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
  vec3 X = W_CENTER + (12.0 * pow(1.0 - c, 1.3) + 0.3) * n;
  float face = dot(EYE - X, n) > 0.0 ? 1.0 : 0.14;
  float k = rev * mix(face, 1.0, c) * pow(1.0 - c, 1.2) * (1.0 - sm((c - 0.75) / 0.2));
  vec3 col = mix(vec3(0.48, 1.0, 0.80), vec3(1.0, 0.74, 0.36), c);
  if (a2.x > 0.0) {
    float tau = max(T - a1.w, 0.0);
    vec3 n0 = vec3(cos(a0.y) * sin(lon0), sin(a0.y), cos(a0.y) * cos(lon0));
    vec3 vel = (n0 * a2.x + vec3(0.0, a2.y, 0.0) + a3.xyz) * 0.35;
    X = W_CENTER + 12.0 * n0 + vel * (1.0 - exp(-1.5 * tau)) / 1.5 + vec3(0.0, 0.8 * tau, 0.0);
    k = rev * exp(-0.5 * tau) * (tau > 0.0 ? 1.0 : face);
    col = mix(vec3(0.48, 1.0, 0.80), vec3(1.0, 0.74, 0.36), clamp(1.0 - exp(-2.5 * tau), 0.0, 1.0));
  }
  if (k <= 0.01) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  vec3 rel = X - EYE; float zc = dot(rel, FWD);
  if (zc <= 1.0) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float inv = CAM_EXTRA.x / zc;
  float sx = RES.x * 0.5 + dot(rel, RIGHT) * inv;
  float sy = RES.y * 0.5 + CAM_EXTRA.y - dot(rel, UP_CAM) * inv;
  float coc = min(6.0 * S_SCALE * abs(1.0 - CAM_EXTRA.z / zc), 14.0 * S_SCALE);
  sx += a2.w * coc; sy += a3.w * coc;
  float e = min(a2.z * inv * inv, E_CAP) * exp(-max(zc - 160.0, 0.0) / 400.0) * (0.08 + 0.92 * sm((X.y - 1.0) / 24.0));
  vCol = col * k * e;
  gl_Position = vec4((sx / RES.x) * 2.0 - 1.0, 1.0 - (sy / RES.y) * 2.0, 0.0, 1.0);
  gl_PointSize = 1.25;
}`;

    const RING_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a0; // a, jr, jy, lag
layout(location = 1) in vec4 a1; // gold, disk.x, disk.y, 0
out vec3 vCol;
uniform vec3 EYE, FWD, RIGHT, UP_CAM, CAM_EXTRA;
uniform vec2 RES;
uniform float T, S_SCALE, E_CAP;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  float tr = T - 10.5 - a0.w;
  float r = tr * 170.0;
  if (tr <= 0.0 || r >= 620.0) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float rr = r + a0.y * (1.0 + r / 150.0);
  float y = 3.0 + 0.7 * a0.z;
  vec3 X = vec3(cos(a0.x) * rr, y, sin(a0.x) * rr);
  float g = 3.5 * pow(1.0 - a0.w / 0.5, 1.5) * exp(-r / 420.0) * (1.0 + 1.5 * exp(-r / 30.0));
  g /= (0.08 + 0.92 * sm((y - 1.0) / 24.0));
  vec3 col = mix(vec3(1.0, 0.40, 0.62), vec3(1.0, 0.74, 0.36), a1.x) * g;
  float area = 0.08 * (1.0 + r / 120.0);
  vec3 rel = X - EYE; float zc = dot(rel, FWD);
  if (zc <= 1.0) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float inv = CAM_EXTRA.x / zc;
  float sx = RES.x * 0.5 + dot(rel, RIGHT) * inv;
  float sy = RES.y * 0.5 + CAM_EXTRA.y - dot(rel, UP_CAM) * inv;
  float coc = min(6.0 * S_SCALE * abs(1.0 - CAM_EXTRA.z / zc), 14.0 * S_SCALE);
  sx += a1.y * coc; sy += a1.z * coc;
  float e = min(area * inv * inv, E_CAP) * exp(-max(zc - 160.0, 0.0) / 400.0) * (0.08 + 0.92 * sm((y - 1.0) / 24.0));
  vCol = col * e;
  gl_Position = vec4((sx / RES.x) * 2.0 - 1.0, 1.0 - (sy / RES.y) * 2.0, 0.0, 1.0);
  gl_PointSize = 1.3;
}`;

    const POLLEN_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a0; // p0.xyz, isNear
layout(location = 1) in vec4 a1; // ph0, ph1, rise, signedSize
layout(location = 2) in vec4 a2; // disk.x, disk.y, ph2, 0
out vec3 vCol;
uniform vec3 EYE, FWD, RIGHT, UP_CAM, CAM_EXTRA;
uniform vec2 RES;
uniform float T, S_SCALE, E_CAP;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  float on = a0.w > 0.5 ? sm((T - 5.0) / 1.2) : sm((T - 9.9) / 1.5);
  if (on <= 0.0) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  vec3 X = a0.xyz + vec3(1.2 * sin(0.6 * T + a1.x), a1.z * (T - 3.4) + 0.6 * sin(0.9 * T + a1.y), 1.2 * cos(0.5 * T + a2.z));
  float tw = pow(0.5 + 0.5 * sin(3.1 * T + a1.x * 3.0), 2.0);
  vec3 col = (a1.w > 0.0 ? vec3(1.0, 0.74, 0.36) : vec3(1.0, 0.40, 0.62)) * (on * (0.35 + 0.65 * tw)) / 4.0;
  vec3 rel = X - EYE; float zc = dot(rel, FWD);
  if (zc <= 1.0) { gl_Position = vec4(2.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float inv = CAM_EXTRA.x / zc;
  float sx = RES.x * 0.5 + dot(rel, RIGHT) * inv;
  float sy = RES.y * 0.5 + CAM_EXTRA.y - dot(rel, UP_CAM) * inv;
  float coc = min(6.0 * S_SCALE * abs(1.0 - CAM_EXTRA.z / zc), 14.0 * S_SCALE);
  sx += a2.x * coc; sy += a2.y * coc;
  float e = min(abs(a1.w) * inv * inv, E_CAP) * exp(-max(zc - 160.0, 0.0) / 400.0) * (0.08 + 0.92 * sm((X.y - 1.0) / 24.0));
  vCol = col * e;
  gl_Position = vec4((sx / RES.x) * 2.0 - 1.0, 1.0 - (sy / RES.y) * 2.0, 0.0, 1.0);
  gl_PointSize = 1.25;
}`;

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 uv;
void main() { vec2 p = POS[gl_VertexID]; uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

    const TONE_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
out vec4 frag;
void main() {
  vec3 acc = texture(S, uv).rgb;
  frag = vec4(1.0 - exp(-acc * ${EXPOSURE.toFixed(2)}), 1.0);
}`;

    const DOWN_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
uniform float TH;
out vec4 frag;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec3 c = texture(S, uv).rgb * 4.0 + texture(S, uv + t * vec2(1,1)).rgb + texture(S, uv + t * vec2(-1,1)).rgb + texture(S, uv + t * vec2(1,-1)).rgb + texture(S, uv - t * vec2(1,1)).rgb;
  c /= 8.0;
  if (TH > 0.0) c = max(c - TH, 0.0);
  frag = vec4(c, 1.0);
}`;

    const UP_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
out vec4 frag;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec3 c = texture(S, uv).rgb * 4.0;
  c += 2.0 * (texture(S, uv + vec2(t.x, 0)).rgb + texture(S, uv - vec2(t.x, 0)).rgb + texture(S, uv + vec2(0, t.y)).rgb + texture(S, uv - vec2(0, t.y)).rgb);
  c += texture(S, uv + t).rgb + texture(S, uv - t).rgb + texture(S, uv + vec2(t.x, -t.y)).rgb + texture(S, uv + vec2(-t.x, t.y)).rgb;
  frag = vec4(c / 16.0, 1.0);
}`;

    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S, B, uNameTex;
uniform vec2 RES, HEAD_SCR;
uniform float T, S_SCALE, F_LEN, YH, HAZE_LV, GLOW_LV, R3, Z_HEAD, uHueShift;
out vec4 frag;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hueShift(vec3 col, float hs) {
  const vec3 k = vec3(0.57735);
  float c = cos(hs);
  return col * c + cross(k, col) * sin(hs) + k * dot(k, col) * (1.0 - c);
}
void main() {
  vec3 img = texture(S, uv).rgb + texture(B, uv).rgb * 0.6;
  vec2 px = uv * RES;
  if (HAZE_LV > 0.0) {
    img += vec3(0.55, 0.03, 0.08) * (0.10 * HAZE_LV) * exp(-pow((px.y - YH) / (330.0 * S_SCALE), 2.0));
  }
  if (GLOW_LV > 0.0 && Z_HEAD > 1.0) {
    float R0 = clamp(F_LEN * 11.0 / Z_HEAD, 160.0 * S_SCALE, 620.0 * S_SCALE);
    vec2 d = (px - HEAD_SCR) / R0;
    img += vec3(0.60, 0.05, 0.14) * (0.11 * GLOW_LV) * exp(-dot(d, d));
    if (R3 > 0.0 && R3 < 700.0) {
      float rp = F_LEN * R3 / Z_HEAD;
      float dist = length(px - HEAD_SCR);
      float wpx = 5.0 * S_SCALE + 0.07 * rp;
      float amp = 0.55 * exp(-R3 / 260.0) * smoothstep(0.0, 8.0, R3);
      float ring = amp * (exp(-pow((dist - rp) / wpx, 2.0)) + 0.35 * exp(-pow((dist - rp * 0.93) / (wpx * 3.0), 2.0)));
      img += ring * mix(vec3(1.0, 0.40, 0.62), vec3(1.0, 0.74, 0.36), 0.6);
    }
  }
  float asp = RES.x / RES.y;
  vec2 nmUv = vec2((uv.x - 0.5) / (asp > 1.1 ? 0.36 : 0.60) + 0.5, (uv.y - 0.88) / 0.14 + 0.5);
  if (nmUv.x > 0.0 && nmUv.x < 1.0 && nmUv.y > 0.0 && nmUv.y < 1.0) {
    vec3 nc = texture(uNameTex, nmUv).rgb;
    float nv = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
    img += vec3(1.0, 0.38, 0.52) * nv * 0.55;
  }
  vec2 v = vec2((uv.x - 0.5) / 0.62, (uv.y - 0.55) / 0.62);
  img *= clamp(1.0 - 0.42 * pow(length(v), 2.4), 0.35, 1.0);
  float gr = (h(px + T * 60.0) - 0.5) * 0.022;
  img += gr * (0.4 + 0.6 * clamp((img.r + img.g + img.b) / 3.0 * 4.0, 0.0, 1.0));
  if (abs(uHueShift) > 0.01) img = max(hueShift(img, uHueShift), 0.0);
  float fade = 1.0 - smoothstep(T_END - 0.35, T_END, T);
  frag = vec4(clamp(img * fade, 0.0, 1.0), 1.0);
}`.replace(/T_END/g, T_END.toFixed(2));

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

    const pDyn = link(DYN_VS, PT_FS);
    const pWords = link(WORDS_VS, PT_FS);
    const pRing = link(RING_VS, PT_FS);
    const pPollen = link(POLLEN_VS, PT_FS);
    const pTone = link(QUAD_VS, TONE_FS);
    const pDown = link(QUAD_VS, DOWN_FS);
    const pUp = link(QUAD_VS, UP_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);

    const quadVAO = gl.createVertexArray();
    const makeStaticVAO = (arrs) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      arrs.forEach((arr, loc) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
      });
      return vao;
    };
    const wordsVAO = makeStaticVAO([words.v0, words.v1, words.v2, words.v3]);
    const ringVAO = makeStaticVAO([rgData, rgData2]);
    const pollenVAO = makeStaticVAO([plData, plData2, plData3]);

    // Dynamic buffer for main + field points
    let maxDynPts = mainFl.nHead + mainFl.nStem + mainFl.nf * mainFl.coreN + 1200;
    for (const fl of field) maxDynPts += fl.nHead + fl.nStem;
    const dynPos = new Float32Array(maxDynPts * 3);
    const dynCol = new Float32Array(maxDynPts * 3);
    const dynExt = new Float32Array(maxDynPts * 4);

    const dynVAO = gl.createVertexArray();
    gl.bindVertexArray(dynVAO);
    const bDynPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bDynPos);
    gl.bufferData(gl.ARRAY_BUFFER, dynPos.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const bDynCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bDynCol);
    gl.bufferData(gl.ARRAY_BUFFER, dynCol.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    const bDynExt = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bDynExt);
    gl.bufferData(gl.ARRAY_BUFFER, dynExt.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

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
    const makeFbo = (tex) => {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return fbo;
    };
    const accTex = makeTex(W, H, gl.NEAREST), fAcc = makeFbo(accTex);
    const toneTex = makeTex(W, H, linFilter), fTone = makeFbo(toneTex);
    const mips = [2, 3].map((s) => {
      const w = Math.max(1, W >> s), h = Math.max(1, H >> s);
      const tex = makeTex(w, h, linFilter);
      return { w, h, tex, fbo: makeFbo(tex) };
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

    function setCamUniforms(prog, cam, t) {
      gl.useProgram(prog);
      const u3 = (n, v) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform3f(l, v[0], v[1], v[2]); };
      const u2 = (n, a, b) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform2f(l, a, b); };
      const u1 = (n, v) => { const l = gl.getUniformLocation(prog, n); if (l !== null) gl.uniform1f(l, v); };
      u3("EYE", cam.eye); u3("FWD", cam.fwd); u3("RIGHT", cam.right); u3("UP_CAM", cam.up);
      u3("CAM_EXTRA", [fLen, cam.oy, cam.focus]);
      u3("W_CENTER", words.center);
      u2("RES", W, H);
      u1("T", t); u1("S_SCALE", sScale); u1("E_CAP", E_CAP);
    }

    function stepFrame(elapsedSec) {
      const t = ((elapsedSec % T_END) + T_END) % T_END;
      const cam = getCamera(t);
      const [dy, bsc] = riseAt(t);
      const rb = 0.22 + 0.78 * sm(t / 2.7), rs = 0.15 + 0.85 * sm(t / 2.9);
      const wind = [0.35 * Math.sin(0.7 * t) + 0.15 * Math.sin(1.9 * t + 1), 0, 0.25 * Math.sin(0.55 * t + 2)];
      const beat = heartbeat(t);

      // Build dynamic points into dynPos, dynCol, dynExt
      let count = 0;
      const bfMain = [];
      for (let f = 0; f < mainFl.nf; f++) bfMain.push(spring(t - T_BLOOM - mainFl.delay[f]));
      const mh = mainFl.head(bfMain);
      const lvl = (1 + 0.5 * beat) * (1 + 0.6 * Math.exp(-Math.pow((t - T_RING) / 0.2, 2)));
      const vol = 1 - sm((t - T_BLOOM - 0.4) / 1.2);
      const hp = [headC[0], headC[1] + dy, headC[2]];
      const vd = (() => {
        const dx = cam.eye[0] - hp[0], dy2 = cam.eye[1] - hp[1], dz = cam.eye[2] - hp[2];
        const l = Math.hypot(dx, dy2, dz) || 1;
        return [dx / l, dy2 / l, dz / l];
      })();
      let bfSum = 0;
      for (const b of bfMain) bfSum += sm(clip(b, 0, 1));
      const R0 = 1.3 * bsc + 5.0 * (bfSum / mainFl.nf);

      // Main head
      for (let i = 0; i < mainFl.nHead; i++) {
        let px = mh.pos[i * 3], py = mh.pos[i * 3 + 1], pz = mh.pos[i * 3 + 2];
        if (dy < 0) {
          px = mainFl.top[0] + (px - mainFl.top[0]) * bsc;
          py = mainFl.top[1] + (py - mainFl.top[1]) * bsc + dy;
          pz = mainFl.top[2] + (pz - mainFl.top[2]) * bsc;
        }
        const yw = clip((py - mainFl.base[1]) / mainFl.h, 0, 1.4);
        const yw2 = yw * yw;
        px += yw2 * wind[0]; pz += yw2 * wind[2];

        let vis = rb < 1.2 ? sm((rb - thrHead[i]) / 0.06) : 1.0;
        if (vis <= 0.005) continue;

        const nx = mh.nrm[i * 3], ny = mh.nrm[i * 3 + 1], nz = mh.nrm[i * 3 + 2];
        const hasN = (nx * nx + ny * ny + nz * nz) > 0.5;
        let fres = 1.0;
        if (hasN) {
          const vx = cam.eye[0] - px, vy = cam.eye[1] - py, vz = cam.eye[2] - pz;
          const vl = Math.hypot(vx, vy, vz) + 1e-6;
          const c = Math.abs((vx * nx + vy * ny + vz * nz) / vl);
          fres = 0.62 + Math.pow(1 - c, 2);
        }
        let k = lvl * fres * vis;
        if (vol > 0) {
          const d = ((px - hp[0]) * vd[0] + (py - hp[1]) * vd[1] + (pz - hp[2]) * vd[2]) / R0;
          k *= 1 - vol * (1 - (0.22 + 0.78 * sm(d * 0.9 + 0.5)));
        }
        dynPos[count * 3] = px; dynPos[count * 3 + 1] = py; dynPos[count * 3 + 2] = pz;
        dynCol[count * 3] = mh.col[i * 3] * k; dynCol[count * 3 + 1] = mh.col[i * 3 + 1] * k; dynCol[count * 3 + 2] = mh.col[i * 3 + 2] * k;
        dynExt[count * 4] = mh.area[i]; dynExt[count * 4 + 1] = mainFl.diskHead[i * 2]; dynExt[count * 4 + 2] = mainFl.diskHead[i * 2 + 1]; dynExt[count * 4 + 3] = 0.0;
        count++;
      }

      // Bud core glow
      const ci = (0.6 + 3.0 * beat) * (1 - sm((bfMain.reduce((a, b) => a + b, 0) / mainFl.nf) / 0.3));
      if (ci > 0.01 && mainFl.coreX) {
        const cn = mainFl.nf * mainFl.coreN;
        for (let i = 0; i < cn; i++) {
          let px = mainFl.coreX[i * 3], py = mainFl.coreX[i * 3 + 1], pz = mainFl.coreX[i * 3 + 2];
          if (dy < 0) {
            px = mainFl.top[0] + (px - mainFl.top[0]) * bsc;
            py = mainFl.top[1] + (py - mainFl.top[1]) * bsc + dy;
            pz = mainFl.top[2] + (pz - mainFl.top[2]) * bsc;
          }
          const yw = clip((py - mainFl.base[1]) / mainFl.h, 0, 1.4);
          px += yw * yw * wind[0]; pz += yw * yw * wind[2];
          const k = ci * sm((rb - thrCore[i]) / 0.06);
          if (k <= 0.01) continue;
          dynPos[count * 3] = px; dynPos[count * 3 + 1] = py; dynPos[count * 3 + 2] = pz;
          dynCol[count * 3] = C_CORE[0] * k; dynCol[count * 3 + 1] = C_CORE[1] * k; dynCol[count * 3 + 2] = C_CORE[2] * k;
          dynExt[count * 4] = 0.004; dynExt[count * 4 + 1] = mainFl.coreDisk[i * 2]; dynExt[count * 4 + 2] = mainFl.coreDisk[i * 2 + 1]; dynExt[count * 4 + 3] = 22.0;
          count++;
        }
      }

      // Sparks from bud
      const sv = 1 - sm((t - T_BLOOM - 0.4) / 0.8);
      if (sv > 0) {
        const c0x = mainFl.top[0] + wind[0], c0y = mainFl.top[1] + 1.4 + dy, c0z = mainFl.top[2] + wind[2];
        for (let i = 0; i < 1200; i++) {
          const age = (t * 0.75 + sparkPh[i]) % 1.0;
          const dist = 1.2 + age * sparkV[i];
          dynPos[count * 3] = c0x + sparkDir[i * 3] * dist;
          dynPos[count * 3 + 1] = c0y + sparkDir[i * 3 + 1] * dist + 2.5 * age * age;
          dynPos[count * 3 + 2] = c0z + sparkDir[i * 3 + 2] * dist;
          const gs = 2.4 * sv * Math.pow(1 - age, 1.5) * (0.6 + 0.8 * beat);
          dynCol[count * 3] = C_GOLD[0] * gs; dynCol[count * 3 + 1] = C_GOLD[1] * gs; dynCol[count * 3 + 2] = C_GOLD[2] * gs;
          dynExt[count * 4] = 0.03; dynExt[count * 4 + 1] = sparkDisk[i * 2]; dynExt[count * 4 + 2] = sparkDisk[i * 2 + 1]; dynExt[count * 4 + 3] = 2.5;
          count++;
        }
      }

      // Main stem
      const stemScale = dy < 0 ? (mainFl.h + dy) / mainFl.h : 1.0;
      for (let i = 0; i < mainFl.nStem; i++) {
        const vis = rs < 1.2 ? sm((rs - thrStem[i]) / 0.06) : 1.0;
        if (vis <= 0.005) continue;
        const px = mainFl.stemX[i * 3], py = mainFl.stemX[i * 3 + 1] * stemScale, pz = mainFl.stemX[i * 3 + 2];
        const yw = clip((py - mainFl.base[1]) / mainFl.h, 0, 1.4);
        const yw2 = yw * yw;
        dynPos[count * 3] = px + yw2 * wind[0]; dynPos[count * 3 + 1] = py; dynPos[count * 3 + 2] = pz + yw2 * wind[2];
        dynCol[count * 3] = mainFl.stemRgb[i * 3] * vis; dynCol[count * 3 + 1] = mainFl.stemRgb[i * 3 + 1] * vis; dynCol[count * 3 + 2] = mainFl.stemRgb[i * 3 + 2] * vis;
        dynExt[count * 4] = mainFl.stemArea[i]; dynExt[count * 4 + 1] = mainFl.diskStem[i * 2]; dynExt[count * 4 + 2] = mainFl.diskStem[i * 2 + 1]; dynExt[count * 4 + 3] = 0.0;
        count++;
      }

      // Field flowers
      for (const fl of field) {
        if (t < fl.t0 - 1.0) continue;
        const gust = 0.5 + 0.5 * Math.sin(0.9 * t - 0.012 * fl.base[0] + fl.gph);
        const wvx = (0.5 + 0.6 * gust) * (fl.h / 40), wvz = (0.3 * Math.sin(0.6 * t + fl.gph)) * (fl.h / 40);
        const ps = sm((t - fl.t0 + 1.0) / 0.8) * 1.04;
        for (let i = 0; i < fl.nStem; i++) {
          if (fl.stemYf[i] >= ps) continue;
          const vis = 1 + 2.0 * Math.exp(-Math.pow((ps - fl.stemYf[i]) / 0.05, 2));
          const px = fl.stemX[i * 3], py = fl.stemX[i * 3 + 1], pz = fl.stemX[i * 3 + 2];
          const yw = clip((py - fl.base[1]) / fl.h, 0, 1.4);
          const yw2 = yw * yw;
          dynPos[count * 3] = px + yw2 * wvx; dynPos[count * 3 + 1] = py; dynPos[count * 3 + 2] = pz + yw2 * wvz;
          dynCol[count * 3] = fl.stemRgb[i * 3] * vis; dynCol[count * 3 + 1] = fl.stemRgb[i * 3 + 1] * vis; dynCol[count * 3 + 2] = fl.stemRgb[i * 3 + 2] * vis;
          dynExt[count * 4] = fl.stemArea[i]; dynExt[count * 4 + 1] = fl.diskStem[i * 2]; dynExt[count * 4 + 2] = fl.diskStem[i * 2 + 1]; dynExt[count * 4 + 3] = 0.0;
          count++;
        }
        const hv = sm((t - fl.t0 + 0.2) / 0.35);
        if (hv > 0) {
          const bfF = [];
          for (let f = 0; f < fl.nf; f++) bfF.push(spring(t - fl.t0 - 0.3 - 0.6 * fl.delay[f]));
          const fh = fl.head(bfF);
          const flash = hv * (1 + 1.3 * Math.exp(-Math.pow((t - fl.t0 - 0.1) / 0.22, 2)));
          for (let i = 0; i < fl.nHead; i++) {
            const px0 = fh.pos[i * 3], py0 = fh.pos[i * 3 + 1], pz0 = fh.pos[i * 3 + 2];
            const yw = clip((py0 - fl.base[1]) / fl.h, 0, 1.4);
            const yw2 = yw * yw;
            const px = px0 + yw2 * wvx, pz = pz0 + yw2 * wvz;
            const nx = fh.nrm[i * 3], ny = fh.nrm[i * 3 + 1], nz = fh.nrm[i * 3 + 2];
            let fres = 1.0;
            if ((nx * nx + ny * ny + nz * nz) > 0.5) {
              const vx = cam.eye[0] - px, vy = cam.eye[1] - py0, vz = cam.eye[2] - pz;
              const vl = Math.hypot(vx, vy, vz) + 1e-6;
              fres = 0.62 + Math.pow(1 - Math.abs((vx * nx + vy * ny + vz * nz) / vl), 2);
            }
            const k = flash * fres;
            dynPos[count * 3] = px; dynPos[count * 3 + 1] = py0; dynPos[count * 3 + 2] = pz;
            dynCol[count * 3] = fh.col[i * 3] * k; dynCol[count * 3 + 1] = fh.col[i * 3 + 1] * k; dynCol[count * 3 + 2] = fh.col[i * 3 + 2] * k;
            dynExt[count * 4] = fh.area[i]; dynExt[count * 4 + 1] = fl.diskHead[i * 2]; dynExt[count * 4 + 2] = fl.diskHead[i * 2 + 1]; dynExt[count * 4 + 3] = 0.0;
            count++;
          }
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, bDynPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynPos.subarray(0, count * 3));
      gl.bindBuffer(gl.ARRAY_BUFFER, bDynCol);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynCol.subarray(0, count * 3));
      gl.bindBuffer(gl.ARRAY_BUFFER, bDynExt);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynExt.subarray(0, count * 4));

      // 1. Additive splat
      gl.bindFramebuffer(gl.FRAMEBUFFER, fAcc);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      setCamUniforms(pDyn, cam, t);
      gl.bindVertexArray(dynVAO);
      gl.drawArrays(gl.POINTS, 0, count);

      if (t >= 6.95) {
        setCamUniforms(pWords, cam, t);
        gl.bindVertexArray(wordsVAO);
        gl.drawArrays(gl.POINTS, 0, words.count);
      }
      if (t >= T_RING) {
        setCamUniforms(pRing, cam, t);
        gl.bindVertexArray(ringVAO);
        gl.drawArrays(gl.POINTS, 0, RG_N);
      }
      if (t >= 5.0) {
        setCamUniforms(pPollen, cam, t);
        gl.bindVertexArray(pollenVAO);
        gl.drawArrays(gl.POINTS, 0, PL_N);
      }
      gl.disable(gl.BLEND);

      // 2. Tone map + Bloom
      gl.bindFramebuffer(gl.FRAMEBUFFER, fTone);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pTone);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, accTex); gl.uniform1i(gl.getUniformLocation(pTone, "S"), 0);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(pDown);
      gl.bindFramebuffer(gl.FRAMEBUFFER, mips[0].fbo);
      gl.viewport(0, 0, mips[0].w, mips[0].h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, toneTex); gl.uniform1i(gl.getUniformLocation(pDown, "S"), 0);
      gl.uniform1f(gl.getUniformLocation(pDown, "TH"), 0.28);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, mips[1].fbo);
      gl.viewport(0, 0, mips[1].w, mips[1].h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mips[0].tex); gl.uniform1i(gl.getUniformLocation(pDown, "S"), 0);
      gl.uniform1f(gl.getUniformLocation(pDown, "TH"), 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(pUp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, mips[0].fbo);
      gl.viewport(0, 0, mips[0].w, mips[0].h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mips[1].tex); gl.uniform1i(gl.getUniformLocation(pUp, "S"), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 3. Final atmosphere & composite
      const fh0 = [cam.fwd[0], 0, cam.fwd[2]], fhl = Math.hypot(fh0[0], fh0[2]) || 1;
      fh0[0] /= fhl; fh0[2] /= fhl;
      const yh = H * 0.5 + cam.oy - fLen * (fh0[0] * cam.up[0] + fh0[2] * cam.up[2]) / ((fh0[0] * cam.fwd[0] + fh0[2] * cam.fwd[2]) || 1e-4);
      const relH = [hp[0] - cam.eye[0], hp[1] - cam.eye[1], hp[2] - cam.eye[2]];
      const zHead = relH[0] * cam.fwd[0] + relH[1] * cam.fwd[1] + relH[2] * cam.fwd[2];
      const hx = W * 0.5 + fLen * (relH[0] * cam.right[0] + relH[1] * cam.right[1] + relH[2] * cam.right[2]) / (zHead || 1);
      const hy = H * 0.5 + cam.oy - fLen * (relH[0] * cam.up[0] + relH[1] * cam.up[1] + relH[2] * cam.up[2]) / (zHead || 1);
      const glowLv = Math.max(sm((t - T_BLOOM) / 1.8), t < T_BLOOM + 0.5 ? 0.35 + 0.5 * beat : 0) * (1 + 1.5 * Math.exp(-Math.pow((t - T_RING) / 0.25, 2)));

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, toneTex); gl.uniform1i(gl.getUniformLocation(pFinal, "S"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mips[0].tex); gl.uniform1i(gl.getUniformLocation(pFinal, "B"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nameTex); gl.uniform1i(gl.getUniformLocation(pFinal, "uNameTex"), 2);
      gl.uniform2f(gl.getUniformLocation(pFinal, "RES"), W, H);
      gl.uniform2f(gl.getUniformLocation(pFinal, "HEAD_SCR"), hx, H - hy);
      gl.uniform1f(gl.getUniformLocation(pFinal, "T"), t);
      gl.uniform1f(gl.getUniformLocation(pFinal, "S_SCALE"), sScale);
      gl.uniform1f(gl.getUniformLocation(pFinal, "F_LEN"), fLen);
      gl.uniform1f(gl.getUniformLocation(pFinal, "YH"), H - yh);
      gl.uniform1f(gl.getUniformLocation(pFinal, "HAZE_LV"), sm((t - T_FIELD) / 2.0));
      gl.uniform1f(gl.getUniformLocation(pFinal, "GLOW_LV"), glowLv);
      gl.uniform1f(gl.getUniformLocation(pFinal, "R3"), RING_V * (t - T_RING));
      gl.uniform1f(gl.getUniformLocation(pFinal, "Z_HEAD"), zHead);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(clip(((t - T_BLOOM) / 2.2) * 100, 0, 100)),
        lettersCount: count + (t >= 6.95 ? words.count : 0),
        hudSecondLabel: "points",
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
