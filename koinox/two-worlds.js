/*
 * Required Notice: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 *
 * Two Worlds — WebGL2 faithful port of koinoxlovesentropy/two-worlds
 * Source: https://github.com/koinoxlovesentropy/two-worlds
 * Data attribution (./assets/two-worlds/): NASA (Blue Marble, Black Marble, VIIRS)
 * and Terrain Tiles on AWS (SRTM and 3DEP terrain data courtesy of the U.S. Geological Survey).
 *
 * License: PolyForm Noncommercial License 1.0.0 (NOT MIT)
 * Terms: https://polyformproject.org/licenses/noncommercial/1.0.0
 * Full license text: ./LICENSE-POLYFORM-NC-1.0.0.txt (and ./assets/two-worlds/LICENSE)
 * Release status: EXCLUDED from MIT release builds by default (scripts/build-release.mjs).
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-two-worlds",
    name: "Two Worlds",
    subtitle: "Two colliding worlds, dusk city & spiral crust",
    icon: "sparkles",
    uiPalette: "lavender",
    eyebrow: "across two colliding worlds",
    defaultQuestion: "Even if two worlds collide, will you stay with me?",
    okayLabel: "Always",
    noLines: [
      "The stars are already aligning...",
      "Two worlds are pulling closer...",
      "Even gravity says yes.",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // ---- Constants from two_worlds.py
  const FPS = 60;
  const FRAMES = 960;
  const KISS = 450;
  const TOUCH = 435;
  const OPEN = 36;
  const EVENTS = 85;
  const DAY = 22.0;
  const SPIN = 0.65;
  const N_PLATES = 240;
  const ROCKS = 300;
  const CELL = 4;

  const RAMPS = {
    SPACE: [0x070922, 0x0A0C2C, 0x11133C, 0x1B1A52, 0x2A2468, 0x42307E],
    SEA:   [0x0B0E33, 0x12205E, 0x183C94, 0x2262C0, 0x3690DC, 0x86D4F4],
    GRASS: [0x0E1436, 0x143C44, 0x1F643F, 0x46903E, 0x86BC48, 0xCDE272],
    WOOD:  [0x0B1030, 0x0F2C3A, 0x154A3C, 0x266A3E, 0x458C40, 0x7CB24C],
    SAND:  [0x1A1236, 0x542A4E, 0x964F44, 0xCE8448, 0xF0BA64, 0xFCE2A0],
    CLOUD: [0x171A48, 0x363E84, 0x6476BA, 0x9CB4E2, 0xD8E6F8, 0xFFFFFF],
    ROCK:  [0x120E2A, 0x281E44, 0x463254, 0x744E60, 0xAA786C, 0xDCAE8C],
    FIRE:  [0x2A0B34, 0x5E1C56, 0xCC3F3A, 0xF2641E, 0xFFB62E, 0xFFF2AC],
    SNOW:  [0x23245E, 0x3E428C, 0x6E72B8, 0xD48C98, 0xFFC48C, 0xFFF0D0],
    DUSK:  [0x1F1C52, 0x2F2664, 0x483272, 0x6C4078, 0x9C5674, 0xD8885E],
    DAWN:  [0xD8885E, 0xF0AC64, 0xFACB80, 0xFFE6AC, 0xFFF6DC, 0xFFFFFF],
    TOWN:  [0x090818, 0x100E28, 0x19163A, 0x262050, 0x3A2C66, 0x5E3C76],
    SLATE: [0x0E0F2C, 0x1B1F48, 0x2F3666, 0x4E5A8C, 0x7C8CB4, 0xB4C2DA],
    ICE:   [0x14133E, 0x2A2C80, 0x3C66C8, 0x5EB6EC, 0xB6ECFA, 0xFFFFFF],
  };

  const RAMP_DECLS = Object.keys(RAMPS)
    .map((k, i) => `const int ${k} = ${i * 6};`)
    .join("\n") + "\n" +
    `const int PALETTE[${6 * Object.keys(RAMPS).length}] = int[${6 * Object.keys(RAMPS).length}](${
      Object.values(RAMPS).flat().join(", ")
    });\n`;

  // ---- Math & PRNG helpers
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randn(rng) {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function ease(a, b, x) {
    const k = clamp((x - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  }
  function clock(film) {
    const slow = 0.25;
    const w = 14;
    if (film <= TOUCH) return film;
    if (film < TOUCH + w) {
      const k = (film - TOUCH) / w;
      return TOUCH + (1 - slow) * w * (k - (k * k) / 2) + slow * (film - TOUCH);
    }
    return TOUCH + (1 - slow) * w * 0.5 + slow * (film - TOUCH);
  }
  function v3norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function v3cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function v3dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function v3sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function v3add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }
  function v3scale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
  }
  function slerp(a, b, k) {
    a = v3norm(a);
    b = v3norm(b);
    const w = Math.acos(clamp(v3dot(a, b), -1, 1));
    if (w < 1e-4) return a;
    const s = Math.sin(w);
    return v3add(v3scale(a, Math.sin((1 - k) * w) / s), v3scale(b, Math.sin(k * w) / s));
  }
  function hermite(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last[1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, p0, m0] = keys[i];
      const [t1, p1, m1] = keys[i + 1];
      if (t <= t1) {
        const dt = t1 - t0;
        const u = (t - t0) / dt;
        const u2 = u * u, u3 = u2 * u;
        const h00 = 2 * u3 - 3 * u2 + 1;
        const h10 = u3 - 2 * u2 + u;
        const h01 = -2 * u3 + 3 * u2;
        const h11 = u3 - u2;
        if (Array.isArray(p0)) {
          return p0.map((_, j) => h00 * p0[j] + h10 * dt * m0[j] + h01 * p1[j] + h11 * dt * m1[j]);
        }
        return h00 * p0 + h10 * dt * m0 + h01 * p1 + h11 * dt * m1;
      }
    }
    return last[1];
  }
  function quat(axis, angle) {
    const a = v3norm(axis);
    const h = angle * 0.5;
    const s = Math.sin(h);
    return [a[0] * s, a[1] * s, a[2] * s, Math.cos(h)];
  }
  function qmul(a, b) {
    const [ax, ay, az, aw] = a;
    const [bx, by, bz, bw] = b;
    return [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ];
  }
  function qturn(q, v) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const cx = qy * v[2] - qz * v[1] + qw * v[0];
    const cy = qz * v[0] - qx * v[2] + qw * v[1];
    const cz = qx * v[1] - qy * v[0] + qw * v[2];
    return [
      v[0] + 2 * (qy * cz - qz * cy),
      v[1] + 2 * (qz * cx - qx * cz),
      v[2] + 2 * (qx * cy - qy * cx),
    ];
  }
  function qmat(m) {
    const tr = m[0][0] + m[1][1] + m[2][2];
    let x, y, z, w;
    if (tr > 0) {
      const s = Math.sqrt(tr + 1.0) * 2;
      w = 0.25 * s;
      x = (m[2][1] - m[1][2]) / s;
      y = (m[0][2] - m[2][0]) / s;
      z = (m[1][0] - m[0][1]) / s;
    } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
      const s = Math.sqrt(1.0 + m[0][0] - m[1][1] - m[2][2]) * 2;
      w = (m[2][1] - m[1][2]) / s;
      x = 0.25 * s;
      y = (m[0][1] + m[1][0]) / s;
      z = (m[0][2] + m[2][0]) / s;
    } else if (m[1][1] > m[2][2]) {
      const s = Math.sqrt(1.0 + m[1][1] - m[0][0] - m[2][2]) * 2;
      w = (m[0][2] - m[2][0]) / s;
      x = (m[0][1] + m[1][0]) / s;
      y = 0.25 * s;
      z = (m[1][2] + m[2][1]) / s;
    } else {
      const s = Math.sqrt(1.0 + m[2][2] - m[0][0] - m[1][1]) * 2;
      w = (m[1][0] - m[0][1]) / s;
      x = (m[0][2] + m[2][0]) / s;
      y = (m[1][2] + m[2][1]) / s;
      z = 0.25 * s;
    }
    const l = Math.hypot(x, y, z, w) || 1;
    return [x / l, y / l, z / l, w / l];
  }
  function qmix(a, b, k, sign) {
    const bx = b[0] * sign, by = b[1] * sign, bz = b[2] * sign, bw = b[3] * sign;
    const dot = clamp(a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw, -1, 1);
    const w = Math.acos(dot);
    const s = Math.sin(w);
    let p, r;
    if (s > 1e-4) {
      p = Math.sin((1 - k) * w) / s;
      r = Math.sin(k * w) / s;
    } else {
      p = 1 - k;
      r = k;
    }
    const rx = a[0] * p + bx * r;
    const ry = a[1] * p + by * r;
    const rz = a[2] * p + bz * r;
    const rw = a[3] * p + bw * r;
    const l = Math.hypot(rx, ry, rz, rw) || 1;
    return [rx / l, ry / l, rz / l, rw / l];
  }
  function m3mul(A, B) {
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    return C;
  }
  function m3T(A) {
    return [
      [A[0][0], A[1][0], A[2][0]],
      [A[0][1], A[1][1], A[2][1]],
      [A[0][2], A[1][2], A[2][2]],
    ];
  }
  function m3flat(A) {
    // column-major for WebGL uniformMatrix3fv
    return new Float32Array([
      A[0][0], A[1][0], A[2][0],
      A[0][1], A[1][1], A[2][1],
      A[0][2], A[1][2], A[2][2],
    ]);
  }
  function m3vec(A, v) {
    return [
      A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
      A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
      A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2],
    ];
  }
  function facing(lat, lon, view, up, roll = 0) {
    const la = (lat * Math.PI) / 180;
    const lo = (lon * Math.PI) / 180;
    const q = [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    const e = v3norm(v3cross([0, 1, 0], q));
    const n = v3cross(q, e);
    const v = v3norm(view);
    let r = v3norm(v3cross(up, v));
    let u = v3cross(v, r);
    const rad = (roll * Math.PI) / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const nr = v3add(v3scale(r, c), v3scale(u, s));
    const nu = v3add(v3scale(r, -s), v3scale(u, c));
    r = nr;
    u = nu;
    // [e, n, q] columns @ [r, u, v] rows
    const L = [
      [e[0], n[0], q[0]],
      [e[1], n[1], q[1]],
      [e[2], n[2], q[2]],
    ];
    const R = [r, u, v];
    return m3mul(L, R);
  }
  function orbit(eye, deg) {
    const a = (deg * Math.PI) / 180;
    return [
      eye[0] * Math.cos(a) + eye[2] * Math.sin(a),
      eye[1],
      eye[2] * Math.cos(a) - eye[0] * Math.sin(a),
    ];
  }
  function makeCam(eye, at, f, W, H, roll = 0, up = 0) {
    const near = 0.01, far = 200.0;
    const z = v3norm(v3sub(at, eye));
    const x0 = v3norm(v3cross(z, [0, 1, 0]));
    const y0 = v3cross(x0, z);
    const rad = (roll * Math.PI) / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const x = v3add(v3scale(x0, c), v3scale(y0, s));
    const y = v3add(v3scale(x0, -s), v3scale(y0, c));
    // View matrix (row-major)
    const v = [
      [x[0], x[1], x[2], -v3dot(x, eye)],
      [y[0], y[1], y[2], -v3dot(y, eye)],
      [-z[0], -z[1], -z[2], v3dot(z, eye)],
      [0, 0, 0, 1],
    ];
    const p = [
      [(2 * f) / W, 0, 0, 0],
      [0, (2 * f) / H, 0, (2 * up) / H],
      [0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near)],
      [0, 0, -1, 0],
    ];
    // vp = p * v, then column-major Float32Array
    const vp = new Float32Array(16);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += p[row][k] * v[k][col];
        vp[col * 4 + row] = sum;
      }
    }
    return {
      eye, x, y, z, f, up, vp,
      cell(pt) {
        const e = v3sub(pt, eye);
        const ez = v3dot(e, z);
        const sc = Math.abs(ez) < 1e-6 ? 1e-6 : ez;
        return [
          ((v3dot(e, x) / sc) * f + W * 0.5) / CELL,
          ((v3dot(e, y) / sc) * f + H * 0.5 + up) / CELL,
          ez,
        ];
      },
    };
  }

  // ---- Geometry builders (shell, pebble, ball)
  function wobble(pts, f, seed) {
    const rng = mulberry32(seed);
    const out = new Float32Array(pts.length);
    for (let k = 0; k < 7; k++) {
      const scale = f * Math.pow(1.55, k);
      const amp = Math.pow(0.62, k);
      const w = [];
      for (let r = 0; r < 3; r++) {
        w.push([randn(rng) * scale, randn(rng) * scale, randn(rng) * scale, rng() * 6.2831853]);
      }
      for (let i = 0; i < pts.length; i += 3) {
        const px = pts[i], py = pts[i + 1], pz = pts[i + 2];
        for (let r = 0; r < 3; r++) {
          const wr = w[r];
          out[i + r] += Math.sin(px * wr[0] + py * wr[1] + pz * wr[2] + wr[3]) * amp;
        }
      }
    }
    return out;
  }

  function buildShell(n, seed, deep = 0.80, seg = 36, rings = 6, walls = 4, near0 = 0.45) {
    const rng = mulberry32(seed);
    const poolN = n * 16;
    const pool = new Float32Array(poolN * 3);
    const weight = new Float32Array(poolN);
    const near = new Float32Array(poolN).fill(9);
    for (let i = 0; i < poolN; i++) {
      const y = 1 - 2 * rng();
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      pool[i * 3] = r * Math.cos(a);
      pool[i * 3 + 1] = y;
      pool[i * 3 + 2] = r * Math.sin(a);
      const ang = Math.acos(clamp(y, -1, 1)) / 1.9;
      weight[i] = 1 / (near0 + (1 - near0) * clamp(ang, 0, 1));
    }
    const seeds = new Float32Array(n * 3);
    seeds[0] = pool[0]; seeds[1] = pool[1]; seeds[2] = pool[2];
    for (let sIdx = 1; sIdx < n; sIdx++) {
      const sx = seeds[(sIdx - 1) * 3];
      const sy = seeds[(sIdx - 1) * 3 + 1];
      const sz = seeds[(sIdx - 1) * 3 + 2];
      let bestI = 0, bestScore = -1;
      for (let i = 0; i < poolN; i++) {
        const dx = pool[i * 3] - sx, dy = pool[i * 3 + 1] - sy, dz = pool[i * 3 + 2] - sz;
        const d = Math.hypot(dx, dy, dz);
        if (d < near[i]) near[i] = d;
        const sc = near[i] * weight[i];
        if (sc > bestScore) { bestScore = sc; bestI = i; }
      }
      seeds[sIdx * 3] = pool[bestI * 3];
      seeds[sIdx * 3 + 1] = pool[bestI * 3 + 1];
      seeds[sIdx * 3 + 2] = pool[bestI * 3 + 2];
    }
    const jitter = 0.80 / Math.sqrt(n);
    for (let i = 0; i < n; i++) {
      const x = seeds[i * 3] + randn(rng) * jitter;
      const y = seeds[i * 3 + 1] + randn(rng) * jitter;
      const z = seeds[i * 3 + 2] + randn(rng) * jitter;
      const l = Math.hypot(x, y, z) || 1;
      seeds[i * 3] = x / l; seeds[i * 3 + 1] = y / l; seeds[i * 3 + 2] = z / l;
    }

    const uList = [];
    const dList = [];
    for (let i = 0; i < rings; i++) {
      uList.push(0.02 + (0.98 * i) / (rings - 1));
      dList.push(0);
    }
    for (let i = 0; i < walls; i++) {
      uList.push(1.0);
      dList.push(0.004 + (0.996 * i) / (walls - 1));
    }
    const ringCount = uList.length;
    const vertsPerPlate = ringCount * seg;
    const totalVerts = n * vertsPerPlate;
    const flatPts = new Float32Array(totalVerts * 3);
    const ddArr = new Float32Array(totalVerts);
    const pidArr = new Float32Array(totalVerts);

    const cosPhi = new Float32Array(seg), sinPhi = new Float32Array(seg);
    for (let k = 0; k < seg; k++) {
      const phi = (k * 2 * Math.PI) / seg;
      cosPhi[k] = Math.cos(phi);
      sinPhi[k] = Math.sin(phi);
    }

    for (let i = 0; i < n; i++) {
      const s = [seeds[i * 3], seeds[i * 3 + 1], seeds[i * 3 + 2]];
      const ref = Math.abs(s[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1];
      const e1 = v3norm(v3cross(s, ref));
      const e2 = v3cross(s, e1);
      for (let k = 0; k < seg; k++) {
        const tx = e1[0] * cosPhi[k] + e2[0] * sinPhi[k];
        const ty = e1[1] * cosPhi[k] + e2[1] * sinPhi[k];
        const tz = e1[2] * cosPhi[k] + e2[2] * sinPhi[k];
        let far = 1.2;
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const dotij = s[0] * seeds[j * 3] + s[1] * seeds[j * 3 + 1] + s[2] * seeds[j * 3 + 2];
          if (dotij < 0.4) continue;
          const kt = tx * seeds[j * 3] + ty * seeds[j * 3 + 1] + tz * seeds[j * 3 + 2];
          if (kt > 1e-5) {
            const ang = Math.atan2(1 - dotij, kt);
            if (ang < far) far = ang;
          }
        }
        for (let r = 0; r < ringCount; r++) {
          const idx = i * vertsPerPlate + r * seg + k;
          const dVal = dList[r];
          const th = far * uList[r] * (1 - 0.32 * Math.pow(dVal, 1.5));
          const cT = Math.cos(th), sT = Math.sin(th);
          flatPts[idx * 3] = cT * s[0] + sT * tx;
          flatPts[idx * 3 + 1] = cT * s[1] + sT * ty;
          flatPts[idx * 3 + 2] = cT * s[2] + sT * tz;
          ddArr[idx] = dVal;
          pidArr[idx] = i;
        }
      }
    }

    const w1 = wobble(flatPts, 7.5, seed + 1);
    for (let i = 0; i < totalVerts; i++) {
      const x = flatPts[i * 3] + w1[i * 3] * 0.021;
      const y = flatPts[i * 3 + 1] + w1[i * 3 + 1] * 0.021;
      const z = flatPts[i * 3 + 2] + w1[i * 3 + 2] * 0.021;
      const l = Math.hypot(x, y, z) || 1;
      flatPts[i * 3] = x / l;
      flatPts[i * 3 + 1] = y / l;
      flatPts[i * 3 + 2] = z / l;
    }
    const w2 = wobble(flatPts, 9.0, seed + 2);
    const w3 = wobble(flatPts, 30.0, seed + 3);
    const rArr = new Float32Array(totalVerts);
    for (let i = 0; i < totalVerts; i++) {
      const dd = ddArr[i];
      rArr[i] = 1 - (1 - deep) * dd * (1 + 0.22 * w2[i * 3]) + (dd > 0.01 ? 0.012 * w3[i * 3 + 1] : 0);
    }

    const trisPerPlate = (ringCount - 1) * seg * 2 + (seg - 2);
    const tri = new Uint32Array(n * trisPerPlate * 3);
    let tOff = 0;
    for (let i = 0; i < n; i++) {
      const vBase = i * vertsPerPlate;
      for (let r = 0; r < ringCount - 1; r++) {
        for (let k = 0; k < seg; k++) {
          const a = vBase + r * seg + k;
          const b = vBase + r * seg + ((k + 1) % seg);
          tri[tOff++] = a; tri[tOff++] = a + seg; tri[tOff++] = b + seg;
          tri[tOff++] = a; tri[tOff++] = b + seg; tri[tOff++] = b;
        }
      }
      const last = vBase + (ringCount - 1) * seg;
      for (let k = 1; k < seg - 1; k++) {
        tri[tOff++] = last;
        tri[tOff++] = last + k;
        tri[tOff++] = last + k + 1;
      }
    }
    return { flatPts, rArr, ddArr, pidArr, tri, seeds };
  }

  function buildPebble(seed, seg = 8) {
    const segP = seg + 3;
    const grid = new Float32Array(seg * segP * 3);
    for (let i = 0; i < seg; i++) {
      const t = (i * Math.PI) / (seg - 1);
      const st = Math.sin(t), ct = Math.cos(t);
      for (let j = 0; j < segP; j++) {
        const p = (j * 2 * Math.PI) / (segP - 1);
        const idx = (i * segP + j) * 3;
        grid[idx] = st * Math.cos(p);
        grid[idx + 1] = ct;
        grid[idx + 2] = st * Math.sin(p);
      }
    }
    const w = wobble(grid, 2.2, seed);
    for (let i = 0; i < seg * segP; i++) {
      const sc = 1 + 0.30 * w[i * 3];
      grid[i * 3] *= sc * 1.0;
      grid[i * 3 + 1] *= sc * 0.72;
      grid[i * 3 + 2] *= sc * 0.85;
    }
    const out = new Float32Array((seg - 1) * (segP - 1) * 6 * 3);
    let o = 0;
    const push = (i, j) => {
      const idx = (i * segP + j) * 3;
      out[o++] = grid[idx]; out[o++] = grid[idx + 1]; out[o++] = grid[idx + 2];
    };
    for (let i = 0; i < seg - 1; i++) {
      for (let j = 0; j < segP - 1; j++) {
        push(i, j); push(i + 1, j); push(i + 1, j + 1);
        push(i, j); push(i + 1, j + 1); push(i, j + 1);
      }
    }
    return out;
  }

  function buildBall(latN = 72, lonN = 144) {
    const q = new Float32Array(latN * (lonN + 1) * 3);
    for (let i = 0; i < latN; i++) {
      const t = (i * Math.PI) / (latN - 1);
      const st = Math.sin(t), ct = Math.cos(t);
      for (let j = 0; j <= lonN; j++) {
        const a = (j * 2 * Math.PI) / lonN;
        const idx = (i * (lonN + 1) + j) * 3;
        q[idx] = st * Math.cos(a);
        q[idx + 1] = ct;
        q[idx + 2] = st * Math.sin(a);
      }
    }
    const tri = new Uint32Array((latN - 1) * lonN * 6);
    let o = 0;
    for (let i = 0; i < latN - 1; i++) {
      for (let j = 0; j < lonN; j++) {
        const k = i * (lonN + 1) + j;
        const k2 = k + lonN + 1;
        tri[o++] = k; tri[o++] = k2; tri[o++] = k2 + 1;
        tri[o++] = k; tri[o++] = k2 + 1; tri[o++] = k + 1;
      }
    }
    return { q, tri };
  }

  function spiralPts(n, world, rng) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const w = Array.isArray(world) ? world[i] : world;
      const r = 0.72 + 3.1 * Math.pow(rng(), 0.95);
      const turn = w * Math.PI - 2.35 * Math.log(r + 0.12) + randn(rng) * 0.36;
      const z = randn(rng) * (0.05 + 0.08 * r);
      out.push([r * Math.cos(turn), r * Math.sin(turn), z, r]);
    }
    return out;
  }

  function floatToHalf(val) {
    const f32 = new Float32Array(1);
    const u32 = new Uint32Array(f32.buffer);
    f32[0] = val;
    const x = u32[0];
    const sign = (x >>> 16) & 0x8000;
    let exp = ((x >>> 23) & 0xff) - 127 + 15;
    let mant = x & 0x7fffff;
    if (exp <= 0) {
      if (exp < -10) return sign;
      mant = (mant | 0x800000) >>> (1 - exp);
      return sign | (mant >>> 13);
    }
    if (exp >= 31) return sign | 0x7c00;
    return sign | (exp << 10) | (mant >>> 13);
  }

  // ---- GLSL ES 3.00 Shader Library
  const QUAD_VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const NOISE_GLSL = `
float h11(float p) {
  p = fract(p * .1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float h31(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 h33(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
const mat3 RT = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float fbm(vec3 p, int n) {
  float a = .5, s = 0.;
  for (int i = 0; i < 6; i++) {
    if (i >= n) break;
    s += a * vn(p);
    p = RT * p * 2.03 + 3.1;
    a *= .5;
  }
  return s;
}
float sat(float x) { return clamp(x, 0., 1.); }
float spow(float x, float e) { return pow(max(x, 1e-5), e); }
`;

  const PAINT_GLSL = RAMP_DECLS + `
float bayer(ivec2 p) {
  int x = p.x & 3, y = p.y & 3;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[y * 4 + x]) + .5) / 16.;
}
`;

  const KEEP_GLSL = `
uniform sampler2D PREV;
ivec2 cel() { return ivec2(gl_FragCoord.xy) / 4; }
int prv() { return int(floor(texelFetch(PREV, cel(), 0).x + .5)); }
int tone(int ramp, float v) {
  float x = v + .5 + (bayer(cel()) - .5) * .42;
  int n = int(clamp(floor(x), 0., 5.)), p = prv() - ramp;
  const float H = .12;
  if (p >= 0 && p < 6) {
    if (p == n - 1 && x - float(n) < H) n = p;
    else if (p == n + 1 && float(n + 1) - x < H) n = p;
  }
  return ramp + n;
}
`;

  const FLAT_GLSL = `
ivec2 cel() { return ivec2(gl_FragCoord.xy); }
int tone(int ramp, float v) {
  return ramp + int(clamp(floor(v + .5 + (bayer(cel()) - .5) * .42), 0., 5.));
}
vec3 hx(int h) {
  vec3 c = vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255.;
  return pow(max(c, vec3(1e-5)), vec3(2.2));
}
`;

  const SPACE_GLSL = `
uniform sampler2D day, night, cloud0, cloud1;
uniform vec3 eye, cx, cy, cz, sun, C0, C1;
uniform float F, shy, TH, tide, airy;
uniform vec2 RES;
uniform mat3 M0, M1;
const float PI = 3.14159265;
vec3 lin(vec3 c) { return pow(max(c, vec3(1e-5)), vec3(2.2)); }
vec2 sph(vec3 o, vec3 d, vec3 c, float r) {
  vec3 q = o - c;
  float b = dot(q, d), h = b * b - dot(q, q) + r * r;
  if (h < 0.) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
vec2 geo(vec3 q) {
  return vec2(atan(q.x, q.z) / (2. * PI) + .5, .5 - asin(clamp(q.y, -1., 1.)) / PI);
}
vec4 tex(sampler2D s, vec2 u, vec2 a, vec2 b) { return textureGrad(s, u, a, b); }
float shade(vec3 p, vec3 c, float r) {
  vec3 q = c - p;
  float t = dot(q, sun);
  if (t < 0.) return 1.;
  float d = length(q - sun * t);
  return smoothstep(r - .012 * t, r + .03 * t, d);
}
float cl(int w, vec2 u, vec2 a, vec2 b) {
  return w == 0 ? tex(cloud0, u, a, b).r : tex(cloud1, u, a, b).r;
}
vec3 look(vec2 f) {
  vec2 p = (f - RES * .5 - vec2(0., shy)) / F;
  return normalize(cz + cx * p.x + cy * p.y);
}
vec4 space() {
  ivec2 c = cel();
  vec2 p = vec2(c) * 4. + 2.;
  vec3 d = look(p);
  float mw = exp(-pow(dot(d, normalize(vec3(.72, .60, 0.))) * 5.5, 2.));
  float n = fbm(d * 20. + vec3(3., 7., 1.), 4);
  int i = tone(SPACE, .7 + 2.7 * mw * smoothstep(.25, .66, n) + .5 * n);
  return vec4(float(i), 0., 1e4, 0.);
}
int world(int w, vec3 n, vec3 q, mat3 M, vec3 p, vec3 oc, float sh, out float g) {
  g = 0.;
  vec2 u = geo(q), a = dFdx(u), b = dFdy(u);
  a.x -= round(a.x);
  b.x -= round(b.x);
  float lim = .004;
  a = clamp(a, -lim, lim) * 3.2;
  b = clamp(b, -lim, lim) * 3.2;
  vec3 al = lin(tex(day, u, a, b).rgb), big = lin(tex(day, u, a * 5., b * 5.).rgb);
  float lu = dot(al, vec3(.3, .6, .1)), lb = dot(big, vec3(.3, .6, .1));
  float nl = dot(n, sun);
  float v = nl <= 0. ? .15 + .5 * sat(nl * 6. + 1.) : .75 + 3.55 * spow(nl, .62);
  v = mix(min(v, .6), v, sh);
  bool sea = al.b > al.r * 1.45 && al.b > al.g * .82 && al.g < .16;
  int ramp = SEA;
  if (!sea) {
    ramp = al.b > .33 ? CLOUD : al.r > .165 && al.r > al.b * 1.45 ? SAND : lu < .050 ? WOOD : GRASS;
    v += clamp((lu - lb) / max(lb, .02) * 1.5, -.9, .9);
    if (ramp == SAND) v += .35;
  } else {
    v += clamp((lu - .012) * 22., 0., .8) - .25;
    vec3 h = normalize(sun + normalize(eye - p));
    float gl = smoothstep(.930, .996, dot(n, h));
    v += 1.5 * step(.80 - .42 * gl, vn(q * vec3(16., 70., 16.))) * step(.05, gl);
    if (gl > .55 && vn(q * vec3(22., 95., 22.)) > .86 - .34 * gl) {
      ramp = CLOUD;
      v = 4.6;
    }
    v += .55 * (fbm(q * vec3(5., 11., 5.) + 4., 3) - .5) * 2.;
  }
  vec3 s = M * sun;
  vec3 st = normalize(s - q * dot(s, q) + 1e-5);
  float k = cl(w, u, a * 1.9, b * 1.9), k2 = cl(w, geo(normalize(q + st * .030)), a * 1.9, b * 1.9),
        k3 = cl(w, geo(normalize(q + st * .018)), a * 1.9, b * 1.9);
  int pr = prv();
  float TK = TH + (pr < 0 ? 0. : pr >= CLOUD && pr < ROCK ? -.02 : .02);
  if (k > TK) {
    ramp = CLOUD;
    v += .95 + clamp((k - k3) * 3.4, -1.3, .7);
  } else if (k2 > TH + .04) v -= 1.;
  if (nl < .02 || sh < .4) {
    float e = tex(night, u, a * .9, b * .9).r;
    if (e > .24 && k < TH) {
      g = .35;
      return FIRE + (e > .46 ? 5 : 4);
    }
  }
  return tone(ramp, v);
}
void rim(int k, vec3 d, bool on, inout vec4 o) {
  vec3 C = k == 0 ? C0 : C1;
  vec3 e = C - eye;
  float s = dot(e, d);
  vec3 m = eye + d * s - C;
  float r = length(m), R = F / sqrt(max(dot(e, e) - 1., 1e-4)) / 4., lit = dot(normalize(m), sun);
  if (on) {
    float w = (1. - r) * R;
    if (w < 1.25 * airy && lit > -.10) {
      o.x = float(SEA + (lit > .12 ? 5 : 4));
      o.w = lit > .12 ? .5 : .2;
    } else if (w < 2.6 * airy && lit > .30) o.x = float(tone(SEA, 4.4));
  } else if (o.y < .5 && r > 1. && airy > 0.) {
    float w = (r - 1.) * R;
    float v = (lit * .8 + .42) * exp(-w / (3.6 * min(R / 100., 2.))) * 5.2 * airy;
    if (v > .5) {
      int j = tone(SEA, v - 1.2);
      if (v > 1.1 + .9 * bayer(cel())) o = vec4(float(j), 0., 1e4, .10 * v * .3);
    }
  }
}
void between(vec3 d, inout vec4 o) {
  if (tide <= 0. || o.y > .5) return;
  vec3 m = (C0 + C1) * .5;
  float D = length(m - eye), u = F / D / 4., sc = spow(7.2 / D, .6);
  float w0 = (length(eye + d * dot(C0 - eye, d) - C0) - 1.) * u;
  float w1 = (length(eye + d * dot(C1 - eye, d) - C1) - 1.) * u;
  float g = (length(C1 - C0) - 2.) * u;
  if (min(w0, w1) < -1.) return;
  float f = tide * 5. * exp(-(w0 + w1 - g) / (16. * sc) - abs(w0 - w1) / (10. * sc));
  if (f > .7) {
    int l = int(floor(f + bayer(cel()) * .9));
    if (l >= 1) o = vec4(float(l >= 6 ? DAWN + 5 : l >= 2 ? SEA + min(l, 5) : SEA + 1), 0., 1e4, .12 * float(l));
  }
}
`;

  const APPROACH_FS = `#version 300 es
precision highp float;
` + NOISE_GLSL + PAINT_GLSL + KEEP_GLSL + SPACE_GLSL + `
out vec4 o;
void main() {
  vec3 d = look(gl_FragCoord.xy);
  o = space();
  vec2 h0 = sph(eye, d, C0, 1.), h1 = sph(eye, d, C1, 1.);
  vec3 q0 = eye + d * (h0.x < 1e8 ? h0.x : max(dot(C0 - eye, d), 0.));
  vec3 q1 = eye + d * (h1.x < 1e8 ? h1.x : max(dot(C1 - eye, d), 0.));
  vec3 n0 = normalize(q0 - C0), n1 = normalize(q1 - C1);
  float g0, g1;
  int i0 = world(0, n0, M0 * n0, M0, q0, C1, shade(q0, C1, 1.), g0);
  int i1 = world(1, n1, M1 * n1, M1, q1, C0, shade(q1, C0, 1.), g1);
  if (h0.x < 1e8) o = vec4(float(i0), 1., h0.x, g0);
  if (h1.x < 1e8 && (h0.x > 1e8 || h1.x < h0.x)) o = vec4(float(i1), 2., h1.x, g1);
  rim(0, d, abs(o.y - 1.) < .5, o);
  rim(1, d, abs(o.y - 2.) < .5, o);
  between(d, o);
}`;

  const PLATE_VS = `#version 300 es
uniform mat4 VP;
uniform sampler2D uPoseTex;
in vec3 p, q, nr;
in vec2 k;
out vec3 wp, qq, n0;
out vec4 kk;
vec3 rot(vec4 a, vec3 v) {
  return v + 2. * cross(a.xyz, cross(a.xyz, v) + a.w * v);
}
void main() {
  int pid = int(k.y + .5);
  vec4 at   = texelFetch(uPoseTex, ivec2(0, pid), 0);
  vec4 turn = texelFetch(uPoseTex, ivec2(1, pid), 0);
  vec4 mid  = texelFetch(uPoseTex, ivec2(2, pid), 0);
  vec4 heat = texelFetch(uPoseTex, ivec2(3, pid), 0);
  wp = at.xyz + rot(turn, (p - mid.xyz) * at.w);
  qq = q;
  n0 = rot(turn, nr);
  kk = vec4(k.x, heat.x, heat.y, heat.z);
  gl_Position = VP * vec4(wp, 1.);
}`;

  const PLATE_FS = `#version 300 es
precision highp float;
uniform vec3 eye;
in vec3 wp, qq, n0;
in vec4 kk;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
layout(location = 2) out vec4 c;
void main() {
  vec3 n = normalize(cross(dFdx(wp), dFdy(wp)));
  if (dot(n, eye - wp) < 0.) n = -n;
  if (kk.x < .0015) n = normalize(n0);
  a = vec4(wp, kk.x);
  b = vec4(n, kk.y);
  c = vec4(normalize(qq), kk.z + 10. * floor(kk.w + .5));
}`;

  const ROCK_VS = `#version 300 es
uniform mat4 VP;
in vec3 v;
in vec3 P, A;
in vec4 K;
out vec3 wp, qq, n0;
out vec4 kk;
void main() {
  vec3 x = normalize(A);
  float c = cos(K.y), s = sin(K.y);
  vec3 r = v * c + cross(x, v) * s + x * dot(x, v) * (1. - c);
  wp = P + r * K.x;
  qq = v;
  n0 = r;
  kk = vec4(.5, K.z, 3., float(gl_InstanceID % 900) + 1000.);
  gl_Position = VP * vec4(wp, 1.);
}`;

  const WRECK_FS = `#version 300 es
precision highp float;
` + NOISE_GLSL + PAINT_GLSL + KEEP_GLSL + SPACE_GLSL + `
uniform sampler2D gp, gn, gq;
uniform vec3 K, AX;
uniform float ring, burst, rays, away, shd, dA, dB, reach, shr, phi, flow;
uniform mat3 Q0, Q1;
out vec4 o;
float dust(vec3 e, vec3 d, float tm) {
  if (dA <= 0. && dB <= 0.) return 0.;
  vec3 U = normalize(cross(AX, vec3(.13, .2, 1.))), V = cross(AX, U);
  float oz = dot(e - K, AX), dz = dot(d, AX), th = dA > 0. ? .50 : .32, rm = dB > 0. ? 3.9 : 2.7;
  vec2 s = sph(e, d, K, rm);
  float a = max(s.x, 0.), b = min(s.y, tm);
  float t0 = (-th - oz) / (abs(dz) < 1e-6 ? 1e-6 : dz), t1 = (th - oz) / (abs(dz) < 1e-6 ? 1e-6 : dz);
  a = max(a, min(t0, t1));
  b = min(b, max(t0, t1));
  if (b <= a) return 0.;
  const int N = 20;
  float dt = (b - a) / float(N), L = 0., T = 1.;
  for (int i = 0; i < N; i++) {
    vec3 p = e + d * (a + dt * (float(i) + .5)) - K;
    float z = dot(p, AX);
    vec2 r2 = vec2(dot(p, U), dot(p, V));
    float r = length(r2), an = atan(r2.y, r2.x) - phi, den = 0., h = 0.;
    if (dA > 0.) {
      float w = .03 + .13 * max(r - ring, 0.);
      if (abs(z) < w * 2.4 && r > ring - .1) {
        float go = (r - ring) / reach;
        float jt = spow(sat(fbm(vec3(cos(an) * 8., sin(an) * 8., ring + go * .9), 4) * 2.3 - .72), 1.4);
        float cl = fbm(vec3(cos(an) * 4.5, sin(an) * 4.5, (r - flow) * 5.) + vec3(0., z * 7., 0.), 4);
        float x = dA * exp(-pow(z / w, 2.)) * smoothstep(ring - .1, ring, r) * smoothstep(.12 + 1.9 * jt, 0., go)
          * (.1 + 1.6 * jt) * spow(sat(cl * 2.6 - .85), 1.3) * 7.;
        den += x;
        h += x * 1.05 * exp(-max(r - ring, 0.) * 1.15) * (.6 + .8 * cl);
      }
    }
    if (dB > 0.) {
      float R = r / shr, w = .03 + .06 * r;
      if (abs(z) < w * 2.4 && R < 3.8 && R > .3) {
        float sw = an + 2.35 * log(R + .12);
        float arm = spow(.5 + .5 * cos(2. * sw), 1.3);
        float n = .30 * fbm(vec3(cos(sw) * R * 2.4, z * 4., sin(sw) * R * 2.4) + 3., 3)
          + .70 * fbm(vec3(cos(sw) * 11., sin(sw) * 11., log(R) * 1.7 + z * 3.), 4);
        float x = dB * exp(-pow(z / w, 2.)) * smoothstep(3.8, 1.4, R) * smoothstep(.30, .50, R) * (.02 + 1.5 * arm)
          * spow(sat(n * 2.9 - 1.02), 1.3) * 2.6;
        den += x;
        h += x * 1.05 * exp(-R * .62) * (.55 + .9 * n);
      }
    }
    if (den < 1e-4) continue;
    float al = 1. - exp(-den * dt * 2.4);
    L += T * al * h / den;
    T *= 1. - al;
    if (T < .03) break;
  }
  return L;
}
void main() {
  vec3 d = look(gl_FragCoord.xy);
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(gp, ip, 0), b = texelFetch(gn, ip, 0), q = texelFetch(gq, ip, 0);
  o = space();
  float kind = mod(q.w, 10.), pid = floor(q.w / 10.);
  int w = kind > 1.5 && kind < 2.5 ? 1 : 0;
  vec3 C = w == 1 ? C1 : C0, OC = w == 1 ? C0 : C1;
  vec3 qe = (w == 1 ? Q1 : Q0) * q.xyz;
  float g;
  int id = world(w, b.xyz, qe, w == 1 ? M1 : M0, a.xyz, OC, mix(1., shade(a.xyz, OC, 1.), shd), g);
  float t = 1e8;
  float ht = b.w;
  vec3 n = b.xyz, tk = K - a.xyz;
  float near = 1. / (dot(tk, tk) + .06);
  float fl = max(dot(n, normalize(tk)), 0.);
  bool home = false;
  if (q.w > .5) {
    t = length(a.xyz - eye);
    float key = max(dot(n, sun), 0.), me = 20. + pid + float(w) * 950.;
    if (kind > 4.5) {
      float f = fbm(q.xyz * 5., 4);
      float v0 = ht * (2.2 + 4.2 * f), v1 = 2.25 + 2.6 * spow(max(dot(n, -d), 0.), .75) + 1.6 * (f - .5), v = mix(v0, v1, away);
      o = vec4(float(tone(ICE, v)), 5., t, mix(v0 > 3.5 ? .55 : .25, v1 > 4.5 ? .34 : .22, away));
    } else if (kind < 2.5 && a.w < .0015) {
      if (ht < .012) me = 1. + float(w);
      o = vec4(float(id), me, t, g * (1. - away));
      home = abs(length(a.xyz - C) - 1.) < .012 && ht < .25;
    } else if (kind < 2.5) {
      bool wall = ht > mix(.02, .45, away);
      if (wall) {
        o = vec4(float(tone(ICE, mix(3.3 + 1.9 * sqrt(max(ht, 0.)), .5 + 3.6 * ht * smoothstep(0., .8, a.w) + 1.2 * fl, away))), me, t,
          mix(.65, ht > .6 ? .25 : 0., away));
      } else o = vec4(float(tone(SLATE, .7 + 2.6 * key + min(near * .5, 2.) * fl)), me, t, 0.);
    } else {
      float f = h31(vec3(pid, 3., 1.));
      float hv = 1.6 + 3. * ht * (.4 + .8 * fl) + f * .8;
      bool hot = ht > .62;
      o = vec4(float(hot ? tone(ICE, hv) : tone(SLATE, .5 + 2.5 * key + min(near * .6, 2.6) * fl)), 2000. + pid, t, hot ? .35 : 0.);
    }
  }
  rim(0, d, home && w == 0, o);
  rim(1, d, home && w == 1, o);
  float L = dust(eye, d, t);
  float lx = 1.18 * log2(max(L, 1e-5) / .040) + 1. + .95 * bayer(cel()), l = L > .030 ? floor(lx) : 0.;
  {
    float qq = float(prv() - ICE + 1);
    if (qq >= 1. && qq <= 6. && abs(qq - l) == 1. && (qq < l ? lx - l : l + 1. - lx) < .30) l = qq;
  }
  vec3 e = K - eye;
  vec2 z = vec2(dot(e, cx), dot(e, cy)) / dot(e, cz) * F + RES * .5 + vec2(0., shy);
  vec2 c = (vec2(cel()) * 4. + 2. - z) / 4.;
  float r = length(c);
  if (burst > 0.) {
    float an = atan(c.y, c.x), N = 46.;
    float s = (an / 6.2831853 + .5) * N;
    float i = floor(s);
    vec3 h = h33(vec3(i, 2., 7.));
    vec2 ad = normalize(vec2(dot(AX, cx), dot(AX, cy)) + 1e-5);
    float al = abs(dot(c / max(r, 1.), vec2(-ad.y, ad.x)));
    float ln = rays * (9. + 88. * h.x * h.x * spow(al, 5.) + 12. * h.y);
    float x = r / max(ln, .01);
    if (x < 1. && abs(fract(s) - .5 - (h.y - .5) * .5) * 6.2831853 / N * r < (1. - x) * (.6 + 1.1 * h.z)) {
      float v = 5.9 - 1.7 * x;
      l = max(l, floor(v + bayer(cel()) * .6));
    }
    float co = min(burst, 1.3) * 6.6 * exp(-r / 13.);
    l = max(l, floor(co + bayer(cel()) * .8));
  }
  if (q.w > .5 && kind > 4.5 && away > .5) l = l >= 4. ? 5. : 0.;
  if (l >= 3. || (l >= 1. && o.y < .5 && o.x < 6.)) {
    l = min(l, 6.);
    o = vec4(float(ICE) + l - 1., l >= 3. ? 9. : 0., l >= 3. ? t : 1e4, l >= 6. ? .75 : l >= 5. ? .5 : l >= 4. ? .28 : .06);
    if (l >= 6. && r < burst * 9.) o.x = float(CLOUD + 5);
  }
  between(d, o);
}`;

  const LAND_FS = `#version 300 es
precision highp float;
` + NOISE_GLSL + PAINT_GLSL + KEEP_GLSL + `
uniform sampler2D demL, demU;
uniform vec3 eye, cx, cy, cz, sun, mL, mU;
uniform float F, vs, top, shy, gy, amp, wide, drift, pan, rise, win, tide;
uniform vec2 RES, gap, uGridSize;
uniform mat2 turn;
out vec4 o;
vec2 mir(vec2 u) { return 1. - abs(mod(u, 2.) - 1.); }
vec2 toU(vec2 p) { return turn * p; }
float curve(vec2 p) {
  vec2 d = p - eye.xz;
  return dot(d, d) / 1500.;
}
float hL(vec2 p, float l) { return textureLod(demL, mir(mL.xy + p / mL.z), l).r * vs - curve(p); }
float hU(vec2 p, float l) { return top - textureLod(demU, mir(mU.xy + toU(p) / mU.z), l).r * vs + curve(p); }
float bic(sampler2D s, vec2 u) {
  vec2 z = vec2(textureSize(s, 0));
  u = u * z - .5;
  vec2 f = fract(u);
  u -= f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = (u - 1. + w1 / g0 + .5) / z, b = (u + 1. + w3 / g1 + .5) / z;
  return mix(
    mix(textureLod(s, b, 0.).r, textureLod(s, vec2(a.x, b.y), 0.).r, g0.x),
    mix(textureLod(s, vec2(b.x, a.y), 0.).r, textureLod(s, a, 0.).r, g0.x),
    g0.y
  );
}
float fine(int w, vec2 p) {
  vec2 u = w == 0 ? mir(mL.xy + p / mL.z) : mir(mU.xy + toU(p) / mU.z);
  float h = w == 0 ? bic(demL, u) : bic(demU, u);
  float g = w == 0 ? textureLod(demL, u, 0.).r : textureLod(demU, u, 0.).r;
  return mix(h, g, .55) * vs;
}
float shadow(vec3 p, int w, vec3 s) {
  float r = 1., t = .06;
  for (int i = 0; i < 24; i++) {
    vec3 q = p + s * t;
    float l = log2(1. + t * 2.);
    float d = w == 0 ? q.y - hL(q.xz, l) : hU(q.xz, l) - q.y;
    r = min(r, .5 + .5 * d / (.012 * t + .012));
    if (r <= 0.) break;
    t += max(.05, d * .55);
    if (t > 16.) break;
  }
  return smoothstep(0., 1., sat(r));
}
vec4 evening(ivec2 c, vec3 d) {
  vec2 p = vec2(c) - gap / 4.;
  float r = length(p * vec2(.62, 1.));
  float v = 1.5 + 7.2 * amp * exp(-r / wide) + 2.6 * exp(-pow((abs(p.y) - 46.) / 26., 2.)) + 1.1 * smoothstep(-90., 130., p.x);
  float an = atan(p.y, p.x);
  v += .75 * step(.56, vn(vec3(cos(an) * 9., sin(an) * 9., 2.))) * exp(-r / 80.) * smoothstep(7., 22., r) * smoothstep(.85, 1.1, amp);
  float g = 0.;
  for (int j = 0; j < 5; j++) {
    float f = float(j), sg = (j & 1) == 0 ? 1. : -1.;
    float base = sg * (9. + 8.5 * f + 3. * h11(f));
    float X = float(c.x) + ((j & 3) < 2 ? 1. : -1.) * drift * (1. + .25 * f), x = X * (.021 - .002 * f) + f * 13.7;
    float bo = (vn(vec3(x, f * 5., 1.)) - .47) * 2.;
    float y = (p.y - base) * sg;
    float topC = (9. + 1.5 * f) * bo * (.62 + .55 * vn(vec3(X * .085 + f * 9., 3., 1.))) + 1.5 * vn(vec3(X * .27, f, 1.));
    if (j < 2) topC *= smoothstep(34., 84., abs(p.x));
    if (bo > .10 && topC > 4.5 && y > 0. && y < topC) {
      float lit = y < 1.4 ? 1. : 0.;
      v = mix(v * .52 + .6, v + .8, lit);
    }
  }
  g = v > 8. ? .6 : v > 6.8 ? .25 : v > 5.5 ? .08 : 0.;
  if (v > 5.6) return vec4(float(tone(DAWN, v - 5.4)), 0., 1e4, g);
  return vec4(float(tone(DUSK, v)), 0., 1e4, g);
}
float hh(float x, float y) { return h31(vec3(x, y, 4.)); }
int dimT(int i) {
  int r = (i / 6) * 6;
  return r + max(i - r - 1, 0);
}
const float KX = 203.;
const int NB = 26;
const vec4 BL[NB] = vec4[NB](
  vec4(1, 8, 61, 1), vec4(19, 6, 47, 3), vec4(34, 7, 56, 2), vec4(49, 5, 38, 4),
  vec4(62, 6, 33, 1), vec4(75, 5, 22, 0), vec4(87, 5, 15, 3), vec4(180, 5, 14, 0), vec4(224, 5, 34, 4),
  vec4(237, 7, 50, 1), vec4(252, 6, 42, 3), vec4(267, 7, 59, 2), vec4(282, 7, 50, 0), vec4(-9, 7, 70, 0),
  vec4(11, 6, 68, 5), vec4(27, 6, 63, 0), vec4(42, 6, 51, 5), vec4(56, 5, 44, 0), vec4(69, 5, 31, 5),
  vec4(81, 5, 24, 0), vec4(190, 6, 25, 0), vec4(217, 6, 41, 0), vec4(230, 5, 58, 5), vec4(245, 6, 62, 0),
  vec4(259, 6, 69, 5), vec4(275, 7, 72, 0)
);
float halfw(vec4 b, float y) {
  float w = b.y, h = b.z, k = y / h;
  if (y < 0.) return -1.;
  if (b.w < .5) return y < h ? w : y < h + 3. ? w * .45 : -1.;
  if (b.w < 1.5) return k < .60 ? w : k < .80 ? w - 2. : k < .93 ? w - 4. : k < 1. ? 1. : y < h + 9. ? .4 : -1.;
  if (b.w < 2.5) return y < h ? w : -1.;
  if (b.w < 3.5) {
    float d = y - (h - w * .8);
    return d < 0. ? w : d < w * .8 ? w * sqrt(max(1. - d * d / (w * w * .64), 0.)) : -1.;
  }
  if (b.w < 4.5) return k < .74 ? w : k < .80 ? w - 1. : k < 1. ? (w - 1.) * (1. - k) / .20 + .4 : y < h + 5. ? .4 : -1.;
  return y < h ? w * (1. - .55 * k * k) : y < h + 7. ? .4 : -1.;
}
bool within(vec4 b, vec2 q, float s) {
  float x = (q.x - b.x) * s, w = halfw(b, q.y);
  if (b.w > 1.5 && b.w < 2.5 && q.y > b.z - (b.y - x) * 1.5) return false;
  return w > 0. && abs(x) <= w;
}
bool block(vec2 q, int lo, int hi, out vec4 r) {
  for (int j = lo; j < hi; j++) {
    vec4 b = BL[j];
    if (abs(q.x - b.x) > b.y + .5 || q.y > b.z + 10.) continue;
    float s = b.x < 135. ? 1. : -1.;
    if (!within(b, q, s)) continue;
    bool far = j >= 13;
    float x = (q.x - b.x) * s, w = halfw(b, q.y), k = clamp(q.y / b.z, 0., 1.),
      near = 1. - smoothstep(30., 150., abs(b.x - 135.)), sd = float(j) * 13.7;
    float gl = 0.;
    int i;
    if (w < 1. && b.w != 4. || q.y >= b.z) {
      i = far ? DUSK + 1 : x > 0. ? DUSK + 3 : TOWN + 3;
      if (b.w < .5) i = far ? DUSK + 1 : x > w - 1.5 ? DUSK + 3 : TOWN + 2;
      r = vec4(float(i), 3000., 30., 0.);
      return true;
    }
    float cut = w * .24;
    bool lit = x > cut;
    float a = (x + w) / (2. * w);
    float col = floor(x - cut + 40.), row = floor(q.y);
    bool cap = !within(b, q + vec2(0, 1), s);
    if (far) {
      float v = 1.55 - .75 * k + (lit ? .85 + .5 * near * amp : 0.);
      if (mod(row, 3.) < 1.) v -= .35;
      i = tone(DUSK, v);
      if (cap) i = DUSK + 2;
      if (!lit && mod(col, 2.) < 1. && mod(row, 3.) == 1. && hh(col + sd, row) > win + .27) {
        i = DUSK + 5;
        gl = .05;
      }
      r = vec4(float(i), 3000., 30., gl);
      return true;
    }
    if (b.w > 2.5 && b.w < 3.5) {
      float v = .9 + 3.5 * spow(a, 1.7) * (.45 + .55 * k) * (.55 + .45 * amp);
      i = v > 2.35 ? tone(DUSK, v - .35) : tone(TOWN, v + .75);
      if (mod(row, 3.) < 1.) i = dimT(i);
    } else if (lit) {
      float v = 1.60 + (1.55 + 1.35 * near) * k * (.45 + .6 * amp) + .45 * near;
      if (b.w > 1.5 && b.w < 2.5) v += .9 * step(.5, fract((q.y + x * 2.2) / 26.)) * k;
      if (mod(row, b.w < 1.5 ? 3. : 2.) < 1.) v -= .75;
      i = tone(DUSK, v);
    } else {
      float v = 3.0 - 1.55 * k;
      bool rib = b.w == 1. || b.w == 4. || b.w == 5.;
      if (rib ? mod(col, 2.) < 1. : mod(row, 3.) < 1.) v -= .95;
      i = tone(TOWN, v);
    }
    if (cap) i = near * amp > .25 || lit ? DUSK + 4 : DUSK + 2;
    if (lit && x - cut <= 1. && !cap && k > .25 && b.w != 3.) i = DUSK + (near * amp > .35 ? 4 : 3);
    if (!cap && row > 2. && abs(x) < w - .5) {
      bool strip = b.w == 0. || b.w == 2. || b.w == 3.;
      float fl = floor(row / 3.), on;
      if (strip) {
        on = mod(row, 3.) == 1. ? hh(floor((col + fl * 2.) / 4.) + sd, fl) * .62 + .38 * hh(fl, sd) - win - .13 : -1.;
      } else {
        on = mod(row, 3.) >= 1. && mod(col, 2.) >= 1. ? hh(col + sd, fl) * .70 + .30 * hh(floor(fl / 4.), sd) - win - .17 : -1.;
      }
      if (on > 0.) {
        i = FIRE + (hh(col + sd, fl + 9.) > .80 ? 5 : 4);
        gl = .16 * clamp(on / .024, .05, 1.);
      }
    }
    r = vec4(float(i), 3000., 30., gl);
    return true;
  }
  return false;
}
bool front(vec2 q, out vec4 r) {
  float gl = 0.;
  if (q.y < 2.) {
    bool lamp = q.y == 1. && mod(q.x, 17.) == 6.;
    r = vec4(float(lamp ? FIRE + 5 : TOWN), 3000., 30., lamp ? .4 : 0.);
    return true;
  }
  float f = floor(q.x / 13.), x = q.x - f * 13., s = f + 300., r1 = hh(s, 2.), r2 = hh(s, 3.), mid = f * 13. + 6.,
    H = mix(2.5, 12., smoothstep(20., 120., abs(mid - 135.)));
  {
    float tx = floor(q.x / 5.), rr = 1.6 + 1.7 * hh(tx, 71.);
    vec2 c = vec2(tx * 5. + 2. + hh(tx, 72.), 2. + rr * .7);
    if (abs(mid - 135.) > 26. && hh(tx, 73.) > .45 && length((q - c) * vec2(1., .85)) < rr) {
      r = vec4(float(q.y > c.y && q.x * sign(135. - q.x) > c.x * sign(135. - q.x) ? TOWN + 2 : TOWN), 3000., 30., 0.);
      return true;
    }
  }
  float x0 = floor(r2 * 3.), wd = 7. + floor(r1 * 5.), ht = floor(H * (.55 + .6 * r1)) + 1.;
  x -= x0;
  if (x < 0. || x >= wd) return false;
  float lw = floor(wd * .36);
  bool left = mid > 135.;
  float u = left ? x : wd - 1. - x;
  bool lit = u < lw;
  float up = ht;
  if (u >= lw + 1. && u < lw + 4. && ht > 5.) up += 2.;
  if (q.y >= up) return false;
  bool cap = q.y >= up - 1.;
  int i = lit ? (cap ? DUSK + 4 : tone(DUSK, 1.6 + .9 * q.y / ht)) : (cap ? TOWN + 4 : tone(TOWN, 1.5));
  if (!cap && !lit && mod(u - lw, 2.) == 1. && mod(q.y, 3.) >= 1. && mod(q.y, 3.) < 2. && q.y < ht - 1.) {
    float on = hh(x + s * 7., q.y) - win - .10;
    if (on > 0.) {
      i = FIRE + 4;
      gl = .2 * clamp(on / .024, .05, 1.);
    }
  }
  r = vec4(float(i), 3000., 30., gl);
  return true;
}
bool tower(vec2 q, out vec4 r) {
  float x = q.x - KX, y = q.y, L = -10. + y * .045, R = 10. - y * .030;
  if (y > 52.) L = -7.7 + 15. * spow((y - 52.) / 31., 1.65);
  if (y < 11.) { L = -13.; R = 13.; }
  bool body = y < 83. && x >= L && x <= R;
  float dl = y >= 53. ? -23. : y >= 52. ? -21. : y >= 51. ? -17. : y >= 50. ? -13. : -10.;
  bool deck = y >= 49. && y < 54. && x < L + 2. && x >= dl, mast = x == 7. && y >= 83. && y < 95.;
  if (!(body || deck || mast)) return false;
  float gl = 0.;
  int i;
  float a = clamp((x - L) / max(R - L, 1.), 0., 1.), k = y / 83., row = floor(y);
  if (mast) {
    i = y >= 93. ? ICE + 5 : DUSK + 3;
    if (y >= 93.) gl = .6;
  } else if (deck) {
    i = y >= 53. ? DUSK + 5 : y >= 52. ? DUSK + 3 : TOWN + 1;
    if (y == 52. && mod(x, 4.) == 0.) { i = ICE + 5; gl = .35; }
  } else if (y < 11.) {
    bool cap = y >= 10.;
    i = cap ? DUSK + 4 : x < -6. ? DUSK + 2 : TOWN + 2;
    if (!cap && y >= 3. && y < 8. && mod(abs(x), 3.) >= 1. && abs(x) < 12.) {
      i = FIRE + (y >= 7. ? 5 : 4);
      gl = .22;
    }
  } else {
    float v = 3.7 * spow(1. - a, 1.5) * (.55 + .45 * k) * (.6 + .4 * amp);
    i = v > 1.7 ? tone(DUSK, v + .55) : tone(TOWN, v + 1.5 + .6 * (1. - k));
    if (mod(row, 3.) < 1.) i = dimT(i);
    if (x - L < 1.) i = DUSK + (y > 52. ? 5 : 4);
    if (R - x < 1.) i = TOWN + 4;
    if (y < 43. && y > 13. && x >= 1. && x <= 2.) {
      i = x == 1. ? ICE + 4 : ICE + 2;
      gl = x == 1. ? .30 : .10;
    }
    float c = x - L;
    if (y >= 55. && y < 80. && c >= 2. && c < 3.3) { i = ICE + 5; gl = .55; }
    else if (y >= 55. && y < 76. && c >= 3.3 && c < 4.3) i = ICE + 2;
    if (y == 48. && x > L + 1. && x < R - 2.) { i = ICE + 2; gl = .08; }
    if (y > 12. && y < 47. && mod(row, 3.) == 1. && (x < 0. || x > 3.) && c > 1.5 && x < R - 1.) {
      float on = hh(floor((x + 20.) / 3.) + row, row + 80.) - win - .10;
      if (on > 0.) { i = FIRE + 4; gl = .18 * clamp(on / .024, .05, 1.); }
    }
  }
  r = vec4(float(i), 3000., 30., gl);
  return true;
}
bool town(vec2 q, out vec4 r) {
  if (q.y < 0.) return false;
  q.x = floor(q.x + pan * .05 + .5);
  // tile cityscape horizontally if wider than 270 cells
  float qx = mod(q.x + 15., 295.) - 15.;
  vec2 qt = vec2(qx, q.y);
  bool spot = abs(qt.x - KX) <= 13.;
  if ((!spot || qt.y < 2.) && front(qt, r)) return true;
  if (tower(qt, r)) return true;
  return block(qt, 0, 13, r) || block(qt, 13, NB, r);
}
bool boat(vec2 q, out vec4 r) {
  float h = q.y, x = q.x;
  int i = -1;
  float gl = 0.;
  float hw = h < 1. ? 8. : h < 2. ? 11. : h < 3. ? 13. : 0.;
  if (h >= 0. && h < 3. && abs(x) <= hw) i = h == 2. ? DUSK + 4 : TOWN;
  if ((h == 3. && abs(x) >= 12. && abs(x) <= 15.) || (h == 4. && abs(x) >= 14. && abs(x) <= 15.)) {
    i = h == 4. ? DUSK + 4 : TOWN;
  }
  if (h >= 3. && h < 9. && x >= (h < 6. ? 0. : h < 8. ? -1. : 0.) && x <= (h < 5. ? 6. : h < 8. ? 5. : 4.)) i = TOWN;
  if (h == 9. && x >= 2. && x <= 3.) i = TOWN;
  if (h >= 10. && h < 13. && x >= 1. && x <= 3.) i = TOWN;
  if (h >= 3. && h < 5. && x >= -3. && x < 1.) i = TOWN + 1;
  if (x == -12. && h >= 4. && h < 9.) i = TOWN;
  if (x >= -13. && x <= -11. && h >= 9. && h < 12.) {
    i = FIRE + (x == -12. && h == 10. ? 5 : 4);
    gl = .8;
  }
  if (i < 0) return false;
  r = vec4(float(i), 3100., 3., gl);
  return true;
}
vec3 ray(vec2 c) {
  vec2 px = (c * 4. + 2. - RES * .5 - vec2(0., shy)) / F;
  return normalize(cz + cx * px.x + cy * px.y);
}
vec4 view(vec3 eye0, vec3 d, ivec2 c, out int hit, out vec3 at) {
  vec4 o;
  float t = .25, pt = t, pix = 1. / F;
  hit = -1;
  at = vec3(0);
  for (int i = 0; i < 180; i++) {
    vec3 p = eye0 + d * t;
    float l = max(0., log2(t * pix / mL.z * 1024. * 2.));
    float a = p.y - hL(p.xz, l), b = hU(p.xz, l) - p.y;
    if (a < 0. || b < 0.) {
      hit = a < 0. ? 0 : 1;
      break;
    }
    pt = t;
    t += max(.0022 * t, .42 * min(a, b));
    if (t > 160.) break;
  }
  o = evening(c, d);
  if (hit < 0) return o;
  {
    float a = pt, b = t;
    for (int i = 0; i < 8; i++) {
      float m = .5 * (a + b);
      vec3 p = eye0 + d * m;
      float l = max(0., log2(m * pix / mL.z * 1024. * 2.));
      bool within = hit == 0 ? p.y < hL(p.xz, l) : p.y > hU(p.xz, l);
      if (within) b = m; else a = m;
    }
    t = b;
  }
  vec3 p = eye0 + d * t;
  at = p;
  vec2 q = p.xz;
  float fp = t * pix, e = hit == 1 ? .13 : .09;
  float h = fine(hit, q);
  vec2 g = vec2(
    fine(hit, q + vec2(e, 0)) - fine(hit, q - vec2(e, 0)),
    fine(hit, q + vec2(0, e)) - fine(hit, q - vec2(0, e))
  ) / (2. * e);
  vec3 n = normalize(vec3(-g.x, .62, -g.y));
  if (hit == 1) n.y = -n.y;
  float slope = length(g) / vs, km = h / vs;
  if (t > 42.) {
    float v = hit == 0 ? 2.4 : 2.0;
    return vec4(float(tone(DUSK, v + 1.3 * smoothstep(42., 90., t))), 10. + min(floor(t / 14.), 8.), t, 0.);
  }
  vec3 s = hit == 0 ? sun : vec3(sun.x, -sun.y, sun.z);
  float nl = dot(n, s);
  float sh = shadow(p + n * .03, hit, s);
  bool lit = nl > .06 && sh > .45 && km > 1.25;
  vec3 gp = vec3(0., gy, 0.) - p;
  float gd = length(gp);
  float gg = max(dot(n, gp / gd), 0.) * 2.1 * exp(-gd / 1.5);
  float jag = .6 * (fbm(vec3(q * 1.4, 3.), 3) - .5);
  float line = (hit == 0 ? 1.98 : 1.90) + 1.1 * jag;
  if (hit == 0) line += .95 * (vn(vec3(atan(q.y, q.x) * 8., 2., 1.)) - .5);
  bool sn = km > line && slope < (hit == 0 ? 1.02 : .92) + 1.5 * jag;
  int ramp;
  float v;
  if (sn) {
    ramp = SNOW;
    v = lit ? 3.9 + 1.9 * nl - .9 * smoothstep(1.6, 5.2, gd)
      : clamp(.35 + 1.7 * (.5 + .5 * dot(n, normalize(vec3(.7, hit == 0 ? .6 : -.6, -.5)))), 0., 2.35);
    v += gg * (lit ? .8 : 1.8);
    if (hit == 0) v -= 1.5 * smoothstep(2.75, 1.75, km);
  } else if (hit == 0) {
    ramp = DUSK;
    v = 1.95 + 1.0 * smoothstep(1.35, 2.1, km) + (nl > .10 ? .75 : -.15) + gg;
  } else {
    bool wood = hit == 1 && km < 1.75 + .5 * jag;
    ramp = wood ? WOOD : ROCK;
    v = lit ? 2.3 + 2.6 * nl : .55 + 1.25 * (.5 + .5 * dot(n, normalize(vec3(.7, hit == 0 ? .6 : -.6, -.5))));
    v += gg * 1.6 + 1.2 * jag;
    if (wood) v = min(v - .7, 3.5);
  }
  float gx = 0.;
  int i = tone(ramp, v);
  if (hit == 1 && km < 1.24 + .16 * jag) {
    i = tone(SEA, 1.7 + 1.5 * vn(vec3(q * vec2(1.2, 3.), tide * .02)) + gg);
    return vec4(float(i), 8., t, 0.);
  }
  if (hit == 1 && km < 1.0) {
    vec2 k = floor(q / .55);
    if (hh(k.x, k.y) > .45 && length(q - (k + .2 + .6 * vec2(hh(k.x, k.y + 90.), hh(k.x + 90., k.y))) * .55) < max(fp * 2.4, .05)
      && vn(vec3(q * .7, 8.)) > .42) {
      i = FIRE + 4;
      gx = .25;
    }
  }
  return vec4(float(i), hit == 0 ? 6. : 7., t, gx);
}
void main() {
  ivec2 c = cel();
  float xOff = (uGridSize.x - 270.) * .5;
  float B = floor(uGridSize.y * 0.325) - rise;
  vec2 cTown = vec2(float(c.x) - xOff, float(c.y));
  vec2 q = cTown - vec2(0., B);
  int hit;
  vec3 p;
  vec2 bt = vec2(111. + tide * .024, B - 38. + floor(.5 + .5 * sin(tide * .045)));
  if (boat(cTown - floor(bt + .5), o)) return;
  if (q.y >= 0.) {
    if (town(q, o)) return;
    o = view(eye, normalize(cz + cx * ((gl_FragCoord.x - RES.x * .5) / F) + cy * ((gl_FragCoord.y - RES.y * .5 - shy) / F)), c, hit, p);
    return;
  }
  float D = -q.y, near = clamp(D / 60., 0., 1.), dx = float(c.x) - gap.x / 4., row = floor(D / (1. + near));
  float wv = vn(vec3(float(c.x) * mix(.13, .045, near), row * .83, tide * .014)) - .5,
        w2 = vn(vec3(float(c.x) * mix(.20, .07, near) + 40., row * 1.31, tide * .020 + 5.)) - .5;
  float sh = floor(wv * mix(3., 13., near) + .5);
  vec4 v;
  if (boat(vec2(cTown.x + floor(sh * .5) - floor(bt.x + .5), floor((floor(bt.y + .5) - 2. - float(c.y)) * 1.7)), v) && w2 < .12 && w2 > -.30) {
    o = vec4(v.x >= float(FIRE) && v.x < float(SNOW) ? float(FIRE + 3) : float(TOWN + 3), 3000., 20., v.w * .3);
    return;
  }
  float wide_ = mix(7., 20., spow(near, .8)), path = exp(-pow(dx / wide_, 2.) * 1.1);
  int i;
  float gl = 0.;
  if (town(vec2(cTown.x + sh, floor((D - 1.) * 1.7)), v)) {
    int k = int(v.x + .5);
    bool lit = k >= FIRE && k < SNOW;
    i = lit ? TOWN + 4 : k >= ICE ? SEA + 3 : k >= DUSK + 3 && k < DAWN ? DUSK + 1 : k >= DUSK && k < DAWN ? DUSK
      : TOWN + (k > TOWN + 2 ? 2 : 1);
    if (k >= ICE) gl = .05;
  } else {
    vec4 m = view(eye, ray(vec2(float(c.x) + sh * 1.6, B + D * 1.75)), ivec2(c.x + int(sh * 1.6), int(B + D * 1.75)), hit, p);
    int k = int(m.x + .5);
    float t = hit == 0 && k >= SNOW && k < DUSK ? 1.95 + .14 * float(k - SNOW) : hit < 0 ? 2.4 + .9 * path : 1.35;
    i = tone(DUSK, t - .9 * near + .25 * wv);
  }
  {
    vec4 u;
    float col = cTown.x, cc = col + floor(pan * .05 + .5);
    if (D < 13. && abs(mod(cc + 15., 295.) - 15. - KX) > 13. && w2 > -.12 && mod(cc, 3.) < 1.
      && town(vec2(col, 3. + floor(hh(cc, 60.) * 7.)), u)
      && u.x >= float(FIRE) && u.x < float(SNOW) && D < 13. * min(u.w / .16, 1.)) {
      i = DUSK + 5;
      gl = .04;
    }
  }
  if (w2 > .24 && path < .5) i = tone(SEA, 1.1 + .6 * near);
  float g = path * (.55 + .60 * amp) + w2 * .95 + wv * .35 - .42;
  g *= 1. - .62 * smoothstep(45., 75., D);
  if (g > 0.) {
    i = tone(DAWN, .35 + 3.4 * g * amp);
    gl = .04 + .10 * path * amp;
  }
  o = vec4(float(i), 3000., 20., gl);
}`;

  const VOTE_FS = `#version 300 es
precision highp float;
uniform sampler2D ART, PREV;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  int n[84];
  for (int i = 0; i < 84; i++) n[i] = 0;
  vec4 v[16];
  int id[16];
  for (int i = 0; i < 16; i++) {
    v[i] = texelFetch(ART, c * 4 + ivec2(i & 3, i >> 2), 0);
    id[i] = clamp(int(v[i].x + .5), 0, 83);
    n[id[i]]++;
  }
  int b = 0;
  for (int i = 1; i < 16; i++) {
    if (n[id[i]] > n[id[b]]) b = i;
  }
  int p = int(floor(texelFetch(PREV, c, 0).x + .5));
  if (p >= 0 && p < 84 && n[p] > 0 && n[p] + 2 >= n[id[b]]) {
    for (int i = 0; i < 16; i++) {
      if (id[i] == p) { b = i; break; }
    }
  }
  o = v[b];
  o.x = float(id[b]);
}`;

  const CELLS_FS = `#version 300 es
precision highp float;
` + NOISE_GLSL + PAINT_GLSL + FLAT_GLSL + `
uniform sampler2D V, ART, DOTS;
uniform vec2 hub, uGridSize;
uniform float hubk;
uniform vec4 veil;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
bool cloud(vec2 p, float zoom, float seed, float lag, out float v) {
  float r = length(p) / 280.;
  vec2 u = p / (46. * zoom);
  vec2 dir = normalize(vec2(.5, .8) - .6 * normalize(p + 1e-3));
  float n = fbm(vec3(u * vec2(1., 1.35), seed), 6), n2 = fbm(vec3((u + dir * .22) * vec2(1., 1.35), seed), 4);
  float a = clamp(veil.x * 1.25 - lag, 0., 1.), b = clamp(.34 + .66 * (veil.y * 1.25 - lag), 0., 1.);
  float m = veil.y > 0. ? n + .40 - b * 1.3 * (1. + .7 * (1. - r)) : n + a * 1.15 - (1. - r) * .60 * (1. - a) - .75;
  v = 2.7 + (n - n2) * 13. + 1.2 * exp(-r * 4.) - (m < .035 ? 1.1 : 0.);
  return m > 0.;
}
vec4 at(ivec2 c) {
  ivec2 mx = ivec2(uGridSize) - 1;
  return texelFetch(ART, clamp(c, ivec2(0), mx) * 4 + 2, 0);
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 me = texelFetch(V, c, 0);
  int id = int(me.x + .5);
  vec4 dt = texelFetch(DOTS, c, 0);
  if (dt.w > .5 && (dt.z > 9e3 ? me.y < .5 && id < 6 : me.y < 2999. && dt.z < me.z + .02)) {
    id = int(dt.x + .5);
    me = vec4(dt.x, 3200., dt.z, dt.y);
  }
  vec3 k = hx(PALETTE[clamp(id, 0, 83)]);
  float ln = 0.;
  const ivec2 N4[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  bool hot = (id >= FIRE && id < SNOW) || (id >= DAWN && id < TOWN) || id >= ICE;
  if (me.y > .5 && !hot && me.y < 2999. && !(me.y > 9.5 && me.y < 19.)) {
    for (int i = 0; i < 4; i++) {
      vec4 x = at(c + N4[i]);
      if ((x.y > .5 && abs(x.y - me.y) > .5 && x.z < me.z - .004)
        || (abs(x.y - me.y) < .5 && x.y > 5.5 && x.y < 7.5 && x.z < me.z * .90)) {
        ln = 1.;
      }
    }
  }
  if (me.y > 19. && me.y < 1999. && !hot) {
    for (int i = 0; i < 4; i++) {
      if (abs(at(c + N4[i]).y - 9.) < .5) ln = 1.;
    }
    float best = 0.;
    vec2 to = hub - vec2(c);
    float far = length(to);
    to /= max(far, 1.);
    for (int i = 0; i < 4; i++) {
      vec4 x = at(c + N4[i]);
      if ((x.y < 19. || x.z > me.z + .02) && abs(x.y - me.y) > .5) best = max(best, dot(vec2(N4[i]), to));
    }
    far /= max(hubk, .01);
    if (best > .35 && far < 115.) {
      ln = 0.;
      k = hx(PALETTE[ICE + (far < 48. ? 4 : 3)]);
      me.w = .08;
    }
  }
  if (ln > 0.) {
    vec3 h = k / max(max(k.r, max(k.g, k.b)), 1e-4);
    k = k * h * .30 + vec3(.0040, .0010, .0090);
    me.w = 0.;
  }
  if (veil.x > 0.) {
    float cv;
    vec2 p = vec2(c) - hub;
    bool f = cloud(p, veil.z * 1.7, 3., .25, cv);
    bool g = f;
    if (!f) { g = cloud(p, veil.z, 8., 0., cv); cv -= .7; }
    if (g) {
      bool wm = veil.w * exp(-length(p) / 95.) * 1.5 + .22 * (cv - 2.5) + .10 * bayer(c) > .62;
      k = hx(PALETTE[wm ? tone(SNOW, clamp(cv * 1.25 - .2, 1.6, 4.7)) : tone(CLOUD, clamp(cv, 1., 4.))]);
      me = vec4(0., 3500., 0., wm ? .06 : 0.);
    }
  }
  o = vec4(k, me.y);
  glow = vec4(k * me.w, 1.);
}`;

  const TIDY_FS = `#version 300 es
precision highp float;
uniform sampler2D S, SHINE;
uniform vec2 uGridSize;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
bool same(vec3 a, vec3 b) { return dot(abs(a - b), vec3(1.)) < .004; }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 mx = ivec2(uGridSize) - 1;
  o = texelFetch(S, c, 0);
  glow = texelFetch(SHINE, c, 0);
  if (o.a < .5 || o.a > 2999.) return;
  vec3 n[8];
  int k = 0, mine = 0;
  for (int y = -1; y < 2; y++) {
    for (int x = -1; x < 2; x++) {
      if (x != 0 || y != 0) {
        n[k] = texelFetch(S, clamp(c + ivec2(x, y), ivec2(0), mx), 0).rgb;
        if (same(n[k], o.rgb)) mine++;
        k++;
      }
    }
  }
  bool land = o.a > 5.5 && o.a < 7.5, plate = o.a > 19.;
  if (mine > (land ? 2 : plate ? 1 : 0) || (!plate && dot(glow.rgb, vec3(1.)) > .05)) return;
  int best = 0, at = 0;
  for (int i = 0; i < 8; i++) {
    int m = 0;
    for (int j = 0; j < 8; j++) {
      if (same(n[i], n[j])) m++;
    }
    if (m > best) { best = m; at = i; }
  }
  if (best >= 3) o.rgb = n[at];
}`;

  const WINDOW_FS = `#version 300 es
precision highp float;
` + NOISE_GLSL + PAINT_GLSL + FLAT_GLSL + `
uniform sampler2D A, GA, B, GB;
uniform vec2 hub;
uniform float R;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 glow;
void main() {
  ivec2 c = cel();
  float d = length((vec2(c) - hub) * vec2(1., .92)), w = min(8. + R * .30, 58.);
  bool within = d < R + w * (bayer(c) - .5);
  o = within ? texelFetch(B, c, 0) : texelFetch(A, c, 0);
  glow = within ? texelFetch(GB, c, 0) : texelFetch(GA, c, 0);
  float e = (d - R) / (w * .42), l = exp(-e * e) * (1. - smoothstep(30., 210., R)) * .50;
  if (l > bayer(c + ivec2(2, 1)) + .12) {
    int i = within ? ICE + 4 : DAWN + 3;
    vec3 k = hx(PALETTE[i]);
    o = vec4(k, 3500.);
    glow = vec4(k * .10, 1.);
  }
}`;

  const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D S;
uniform vec2 d, uGridSize;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uGridSize;
  vec3 s = vec3(0.);
  float w = 0.;
  for (int i = -14; i <= 14; i++) {
    float fi = float(i);
    float g = exp(-fi * fi / 46.) + .18 * exp(-fi * fi / 160.);
    s += texture(S, uv + d * fi).rgb * g;
    w += g;
  }
  o = vec4(s / w, 1.);
}`;

  const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D S, B, uNameTex;
uniform float bloom, uHasName;
uniform vec2 uRes, uGridSize;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  ivec2 ci = clamp(ivec2(uv * uGridSize), ivec2(0), ivec2(uGridSize) - 1);
  vec4 sc = texelFetch(S, ci, 0);
  vec3 k = sc.rgb + texture(B, uv).rgb * bloom * (sc.a > 19. && sc.a < 2999. ? .4 : 1.);
  if (uHasName > 0.5) {
    vec2 nuv = vec2(uv.x, 1.0 - uv.y);
    vec3 nc = texture(uNameTex, nuv).rgb;
    float m = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
    if (m > 0.01) {
      float sh = smoothstep(0.10, 0.65, texture(uNameTex, nuv - vec2(0.003, 0.006)).r);
      vec3 nameCol = vec3(1.0, 0.88, 0.62);
      k = mix(k, k * 0.25 + vec3(0.06, 0.03, 0.14), sh * 0.65 * (1.0 - m));
      k = mix(k, nameCol, m * 0.92);
      k += nameCol * m * 0.12;
    }
  }
  vec2 v = uv - .5;
  k *= 1. - .45 * dot(v, v);
  o = vec4(pow(clamp(k, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

  // ---- GL helpers
  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("Shader compile error:\n" + log);
    }
    return sh;
  }
  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(p));
    }
    const uniforms = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      uniforms[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { program: p, uniforms };
  }
  function createTex(gl, w, h, internalFmt, fmt, type, filter, data = null) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.LINEAR_MIPMAP_LINEAR ? gl.LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, data);
    return t;
  }
  function createFBO(gl, texList, depthBuf = null) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const bufs = [];
    for (let i = 0; i < texList.length; i++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texList[i], 0);
      bufs.push(gl.COLOR_ATTACHMENT0 + i);
    }
    gl.drawBuffers(bufs);
    if (depthBuf) {
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuf);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return f;
  }

  // ---- Main Simulation
  function createSimulation(canvas, viewportW, viewportH, nameCanvas) {
    const portrait = viewportW <= viewportH;
    const GW = portrait ? 216 : Math.min(384, Math.max(300, Math.round(216 * (viewportW / viewportH))));
    const GH = portrait ? Math.min(384, Math.max(300, Math.round(216 * (viewportH / viewportW)))) : 216;
    const W = GW * CELL;
    const H = GH * CELL;
    canvas.width = W;
    canvas.height = H;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 not supported");
    gl.getExtension("EXT_color_buffer_float");

    // Programs
    const progApproach = createProgram(gl, QUAD_VS, APPROACH_FS);
    const progWreck = createProgram(gl, QUAD_VS, WRECK_FS);
    const progLand = createProgram(gl, QUAD_VS, LAND_FS);
    const progVote = createProgram(gl, QUAD_VS, VOTE_FS);
    const progCells = createProgram(gl, QUAD_VS, CELLS_FS);
    const progTidy = createProgram(gl, QUAD_VS, TIDY_FS);
    const progWindow = createProgram(gl, QUAD_VS, WINDOW_FS);
    const progBlur = createProgram(gl, QUAD_VS, BLUR_FS);
    const progFinal = createProgram(gl, QUAD_VS, FINAL_FS);
    const progPlate = createProgram(gl, PLATE_VS, PLATE_FS);
    const progRock = createProgram(gl, ROCK_VS, PLATE_FS);

    const emptyVAO = gl.createVertexArray();

    // Framebuffers & Textures
    const depthRB = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthRB);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    const solidTex = [
      createTex(gl, W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST),
      createTex(gl, W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST),
      createTex(gl, W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST),
    ];
    const fSolid = createFBO(gl, solidTex, depthRB);
    const artTex = createTex(gl, W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    const fArt = createFBO(gl, [artTex]);
    const dotsTex = createTex(gl, GW, GH, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);

    const makePair = () => {
      const t = [
        createTex(gl, GW, GH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST),
        createTex(gl, GW, GH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST),
      ];
      return { t, f: createFBO(gl, t) };
    };
    const mem = {};
    for (const key of ["space", "ground"]) {
      const votes = [
        createTex(gl, GW, GH, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST),
        createTex(gl, GW, GH, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST),
      ];
      const fVotes = [createFBO(gl, [votes[0]]), createFBO(gl, [votes[1]])];
      const initClear = new Float32Array(GW * GH * 4);
      for (let i = 0; i < GW * GH; i++) initClear[i * 4] = -9;
      for (const v of votes) {
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.FLOAT, initClear);
      }
      mem[key] = { votes, fVotes, pic: makePair(), tick: 0 };
    }
    const rawPair = makePair();
    const mixPair = makePair();
    const softTex = [
      createTex(gl, GW, GH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR),
      createTex(gl, GW, GH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR),
    ];
    const fSoft = [createFBO(gl, [softTex[0]]), createFBO(gl, [softTex[1]])];

    const poseTex = createTex(gl, 4, 2 * N_PLATES + 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);

    // Name texture
    let uHasName = 0.0;
    const nameTex = createTex(gl, 2, 2, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array(16));
    if (nameCanvas && nameCanvas.width > 0 && nameCanvas.height > 0) {
      uHasName = 1.0;
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    // Placeholder 1x1 textures for external assets while loading
    const maps = [
      createTex(gl, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([20, 40, 100, 255])),
      createTex(gl, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([0, 0, 0, 255])),
      createTex(gl, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([120, 120, 120, 255])),
      createTex(gl, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([100, 100, 100, 255])),
    ];
    const demTex = [
      createTex(gl, 2, 2, gl.R16F, gl.RED, gl.HALF_FLOAT, gl.LINEAR, new Uint16Array([0, 0, 0, 0])),
      createTex(gl, 2, 2, gl.R16F, gl.RED, gl.HALF_FLOAT, gl.LINEAR, new Uint16Array([0, 0, 0, 0])),
    ];

    const demMeta = {
      erciyes: { m: [0.5271809895833334, 0.52001953125, 91.84433371496262], peak: 3.861, hmin: 0.930, hmax: 3.861, size: 1024 },
      rainier: { m: [0.4695638020833333, 0.51025390625, 80.29175640286971], peak: 4.388, hmin: -0.049, hmax: 4.388, size: 1024 },
    };
    const snowH = new Float32Array(150);
    const vs = 1.45;

    let destroyed = false;
    function loadImg(url, onLoad) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => { if (!destroyed) onLoad(img); };
      img.src = url;
    }
    const base = "koinox/assets/two-worlds/";
    ["day.jpg", "night.jpg", "clouds_a.jpg", "clouds_b.jpg"].forEach((fname, idx) => {
      loadImg(base + fname, (img) => {
        gl.bindTexture(gl.TEXTURE_2D, maps[idx]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
    });

    // Snow particles
    const rng8 = mulberry32(8);
    const snowN = 150;
    const snowUp = new Uint8Array(snowN);
    const snowA = new Float32Array(snowN);
    const snowR = new Float32Array(snowN);
    const snowT = new Float32Array(snowN);
    const snowLife = new Float32Array(snowN);
    const snowRare = new Float32Array(snowN);
    for (let i = 0; i < snowN; i++) {
      snowUp[i] = i % 2;
      snowA[i] = rng8() * 2 * Math.PI;
      snowR[i] = 0.25 + 1.65 * rng8();
      snowT[i] = rng8();
      snowLife[i] = 130 + 80 * rng8();
      snowRare[i] = rng8();
      snowH[i] = 1.6 * vs;
    }

    ["erciyes", "rainier"].forEach((name, idx) => {
      loadImg(base + name + ".png", (img) => {
        const c2 = document.createElement("canvas");
        c2.width = img.width; c2.height = img.height;
        const ctx = c2.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, img.width, img.height).data;
        const info = demMeta[name];
        const sz = img.width;
        const half = new Uint16Array(sz * sz);
        const floats = new Float32Array(sz * sz);
        const span = info.hmax - info.hmin;
        for (let i = 0; i < sz * sz; i++) {
          const u16 = (px[i * 4] << 8) | px[i * 4 + 1];
          const val = info.hmin + (u16 / 65535.0) * span;
          floats[i] = val;
          half[i] = floatToHalf(val);
        }
        gl.bindTexture(gl.TEXTURE_2D, demTex[idx]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, sz, sz, 0, gl.RED, gl.HALF_FLOAT, half);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        // Update snow heights from actual DEM
        const aRad = (150 * Math.PI) / 180;
        const ca = Math.cos(aRad), sa = Math.sin(aRad);
        for (let i = 0; i < snowN; i++) {
          if (snowUp[i] !== idx) continue;
          const px0 = Math.cos(snowA[i]) * snowR[i];
          const pz0 = Math.sin(snowA[i]) * snowR[i];
          const qx = idx === 0 ? px0 : ca * px0 - sa * pz0;
          const qz = idx === 0 ? pz0 : sa * px0 + ca * pz0;
          const ix = clamp(Math.floor((info.m[0] + qx / info.m[2]) * sz), 0, sz - 1);
          const iy = clamp(Math.floor((info.m[1] + qz / info.m[2]) * sz), 0, sz - 1);
          snowH[i] = floats[iy * sz + ix] * vs;
        }
      });
    });

    // Stars
    const rng4 = mulberry32(4);
    const STAR_N = 2500;
    const starDir = new Float32Array(STAR_N * 3);
    const starLum = new Float32Array(STAR_N);
    for (let i = 0; i < STAR_N; i++) {
      const v = v3norm([randn(rng4), randn(rng4), randn(rng4)]);
      starDir[i * 3] = v[0]; starDir[i * 3 + 1] = v[1]; starDir[i * 3 + 2] = v[2];
      starLum[i] = rng4();
    }

    // ---- Build Plates, Cores, and Stones
    const PAIR = [[0.90, -0.43, -0.05], [-0.90, 0.43, 0.05]];
    const PAIR_MID = [0, 0, 0];
    const AXIS = v3norm([0.35, 0.90, 0.22]);

    const rng3 = mulberry32(3);
    const rng12 = mulberry32(12);
    const rimAng = Math.acos(0.87);

    const plateData = {
      seed: [], angle: [], wide: [], u: [], jump: [], fly: [], axis: [], spin: [], size: [], dim: [], r: [], home: [],
    };
    const Vchunks = [];
    const Tchunks = [];
    let vBase = 0;

    for (let w = 0; w < 2; w++) {
      const sSign = w === 0 ? 1.0 : -1.0;
      const sh = buildShell(N_PLATES, 11 + w);
      const ang = new Float32Array(N_PLATES);
      const wide = new Uint8Array(N_PLATES);
      const thin = new Float32Array(N_PLATES);
      const uArr = new Float32Array(N_PLATES);
      const jumpArr = new Float32Array(N_PLATES);
      const flyArr = new Float32Array(N_PLATES * 3);
      const axArr = new Float32Array(N_PLATES * 3);
      const spinArr = new Float32Array(N_PLATES);
      const sizeArr = new Float32Array(N_PLATES);
      const dimArr = new Float32Array(N_PLATES);

      for (let i = 0; i < N_PLATES; i++) {
        const sx = sh.seeds[i * 3], sy = sh.seeds[i * 3 + 1], sz = sh.seeds[i * 3 + 2];
        plateData.seed.push([sx, sy * sSign, sz * sSign]);
        ang[i] = Math.acos(clamp(sy, -1, 1));
        wide[i] = ang[i] < rimAng + 0.03 ? 1 : 0;
        thin[i] = wide[i] ? 0.22 : 1.0;
        uArr[i] = 0.7 + 0.4 * rng3();
        jumpArr[i] = 0.02 + 0.13 * rng3();
        const outXZ = v3norm([sx, 0, sz]);
        const fMag = 0.45 + 1.25 * rng3();
        const fY = 0.3 * rng3();
        flyArr[i * 3] = outXZ[0] * fMag;
        flyArr[i * 3 + 1] = -fY * sSign;
        flyArr[i * 3 + 2] = outXZ[2] * fMag * sSign;
        axArr[i * 3] = randn(rng3); axArr[i * 3 + 1] = randn(rng3); axArr[i * 3 + 2] = randn(rng3);
        spinArr[i] = wide[i] ? rng3() * 6 : randn(rng3) * 0.30;
        sizeArr[i] = wide[i] ? 0.35 + 0.45 * rng3() : 0;
        dimArr[i] = 1 - (0.1 + 0.7 * rng3()) * wide[i];
      }
      plateData.angle.push(...ang);
      plateData.wide.push(...wide);
      plateData.u.push(...uArr);
      plateData.jump.push(...jumpArr);
      for (let i = 0; i < N_PLATES; i++) {
        plateData.fly.push([flyArr[i * 3], flyArr[i * 3 + 1], flyArr[i * 3 + 2]]);
        plateData.axis.push([axArr[i * 3], axArr[i * 3 + 1], axArr[i * 3 + 2]]);
      }
      plateData.spin.push(...spinArr);
      plateData.size.push(...sizeArr);
      plateData.dim.push(...dimArr);

      const sp = spiralPts(N_PLATES, w, rng12);
      for (let i = 0; i < N_PLATES; i++) {
        plateData.r.push(sp[i]);
        const sdB = plateData.seed[w * N_PLATES + i];
        const face = v3norm([0.25 + randn(rng12) * 0.50, 0.20 + randn(rng12) * 0.50, 1.0 + randn(rng12) * 0.50]);
        const cr = v3cross(sdB, face);
        const qA = quat([randn(rng12), randn(rng12), randn(rng12)], randn(rng12) * 0.35);
        const qB = quat([cr[0] + 1e-6, cr[1] + 1e-6, cr[2] + 1e-6], Math.atan2(Math.hypot(cr[0], cr[1], cr[2]), v3dot(sdB, face)));
        const q = qmul(qA, qB);
        const big = (0.45 + 0.85 * Math.pow(rng12(), 1.6)) * (i < 170 ? 1.25 : 0.42);
        const hSize = big * clamp(0.35 + 0.30 * sp[i][3], 0.4, 1.0);
        plateData.home.push([q, hSize, 0.6 + 0.5 * rng12(), randn(rng12) * 0.30, [randn(rng12), randn(rng12), randn(rng12)]]);
      }

      const nVerts = sh.pidArr.length;
      const vBuf = new Float32Array(nVerts * 11);
      for (let i = 0; i < nVerts; i++) {
        const pid = sh.pidArr[i] | 0;
        const th = thin[pid];
        const r = 1 - (1 - sh.rArr[i]) * th;
        const qx = sh.flatPts[i * 3], qy = sh.flatPts[i * 3 + 1] * sSign, qz = sh.flatPts[i * 3 + 2] * sSign;
        const o = i * 11;
        vBuf[o] = qx * r; vBuf[o + 1] = qy * r; vBuf[o + 2] = qz * r;
        vBuf[o + 3] = qx; vBuf[o + 4] = qy; vBuf[o + 5] = qz;
        vBuf[o + 6] = qx; vBuf[o + 7] = qy; vBuf[o + 8] = qz;
        vBuf[o + 9] = sh.ddArr[i];
        vBuf[o + 10] = pid + w * N_PLATES;
      }
      Vchunks.push(vBuf);
      const tBuf = new Uint32Array(sh.tri.length);
      for (let i = 0; i < sh.tri.length; i++) tBuf[i] = sh.tri[i] + vBase;
      Tchunks.push(tBuf);
      vBase += nVerts;
    }

    const ball = buildBall();
    for (let j = 0; j < 2; j++) {
      const nB = ball.q.length / 3;
      const vBuf = new Float32Array(nB * 11);
      for (let i = 0; i < nB; i++) {
        const qx = ball.q[i * 3], qy = ball.q[i * 3 + 1], qz = ball.q[i * 3 + 2];
        const o = i * 11;
        vBuf[o] = qx; vBuf[o + 1] = qy; vBuf[o + 2] = qz;
        vBuf[o + 3] = qx; vBuf[o + 4] = qy; vBuf[o + 5] = qz;
        vBuf[o + 6] = qx; vBuf[o + 7] = qy; vBuf[o + 8] = qz;
        vBuf[o + 9] = 0;
        vBuf[o + 10] = 2 * N_PLATES + j;
      }
      Vchunks.push(vBuf);
      const tBuf = new Uint32Array(ball.tri.length);
      for (let i = 0; i < ball.tri.length; i++) tBuf[i] = ball.tri[i] + vBase;
      Tchunks.push(tBuf);
      vBase += nB;
    }

    const totalVLen = Vchunks.reduce((s, a) => s + a.length, 0);
    const allV = new Float32Array(totalVLen);
    let off = 0;
    for (const c of Vchunks) { allV.set(c, off); off += c.length; }
    const totalTLen = Tchunks.reduce((s, a) => s + a.length, 0);
    const allT = new Uint32Array(totalTLen);
    off = 0;
    for (const c of Tchunks) { allT.set(c, off); off += c.length; }

    const plateVAO = gl.createVertexArray();
    gl.bindVertexArray(plateVAO);
    const plateVBO = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, plateVBO);
    gl.bufferData(gl.ARRAY_BUFFER, allV, gl.STATIC_DRAW);
    const strideP = 11 * 4;
    const locP = gl.getAttribLocation(progPlate.program, "p");
    const locQ = gl.getAttribLocation(progPlate.program, "q");
    const locNr = gl.getAttribLocation(progPlate.program, "nr");
    const locK = gl.getAttribLocation(progPlate.program, "k");
    if (locP >= 0) { gl.enableVertexAttribArray(locP); gl.vertexAttribPointer(locP, 3, gl.FLOAT, false, strideP, 0); }
    if (locQ >= 0) { gl.enableVertexAttribArray(locQ); gl.vertexAttribPointer(locQ, 3, gl.FLOAT, false, strideP, 12); }
    if (locNr >= 0) { gl.enableVertexAttribArray(locNr); gl.vertexAttribPointer(locNr, 3, gl.FLOAT, false, strideP, 24); }
    if (locK >= 0) { gl.enableVertexAttribArray(locK); gl.vertexAttribPointer(locK, 2, gl.FLOAT, false, strideP, 36); }
    const plateEBO = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, plateEBO);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, allT, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    // Rocks (4 batches)
    const rockW = new Uint8Array(ROCKS);
    const rockA = new Float32Array(ROCKS);
    const rockR = new Float32Array(ROCKS);
    const rockZ = new Float32Array(ROCKS);
    const rockS = new Float32Array(ROCKS);
    const rockAxis = [];
    const rockT0 = new Float32Array(ROCKS);
    const rockSp = new Float32Array(ROCKS);
    const rockH = new Float32Array(ROCKS);
    const rockD0 = new Float32Array(ROCKS);
    const rockD1 = new Float32Array(ROCKS);
    const rockEnd = [];
    for (let i = 0; i < ROCKS; i++) {
      rockA[i] = rng3() * 2 * Math.PI;
      rockR[i] = 0.55 + 2.2 * Math.pow(rng3(), 1.3);
      rockZ[i] = randn(rng3) * (0.04 + 0.15 * (rockR[i] - 0.45));
      rockS[i] = 0.007 + 0.040 * Math.pow(rng3(), 7);
      rockW[i] = rng3() < 0.5 ? 0 : 1;
      rockAxis.push([randn(rng3), randn(rng3), randn(rng3)]);
      rockT0[i] = rng3() * 6;
      rockSp[i] = randn(rng3) * 1.1;
      rockH[i] = randn(rng3) * 0.2;
      rockD0[i] = 535 + 60 * rng3();
      rockD1[i] = 684 + 40 * rng3();
      rockEnd.push(v3norm([randn(rng3), randn(rng3), randn(rng3)]));
    }
    const rockQ = spiralPts(ROCKS, Array.from(rockW), rng12);

    const rockBatches = [];
    for (let k = 0; k < 4; k++) {
      const peb = buildPebble(k);
      const count = Math.ceil((ROCKS - k) / 4);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, peb, gl.STATIC_DRAW);
      const locV = gl.getAttribLocation(progRock.program, "v");
      if (locV >= 0) { gl.enableVertexAttribArray(locV); gl.vertexAttribPointer(locV, 3, gl.FLOAT, false, 12, 0); }

      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ARRAY_BUFFER, count * 40, gl.DYNAMIC_DRAW);
      const locRP = gl.getAttribLocation(progRock.program, "P");
      const locRA = gl.getAttribLocation(progRock.program, "A");
      const locRK = gl.getAttribLocation(progRock.program, "K");
      if (locRP >= 0) { gl.enableVertexAttribArray(locRP); gl.vertexAttribPointer(locRP, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribDivisor(locRP, 1); }
      if (locRA >= 0) { gl.enableVertexAttribArray(locRA); gl.vertexAttribPointer(locRA, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribDivisor(locRA, 1); }
      if (locRK >= 0) { gl.enableVertexAttribArray(locRK); gl.vertexAttribPointer(locRK, 4, gl.FLOAT, false, 40, 24); gl.vertexAttribDivisor(locRK, 1); }
      gl.bindVertexArray(null);
      rockBatches.push({ vao, vbo, ibo, vertCount: peb.length / 3, count, instData: new Float32Array(count * 10) });
    }

    const eye3 = [0, 0.25, 7.4], eye1 = [0, 0, 7.2];
    const MC = [
      facing(34, 30, v3sub(eye3, [0, -0.87, 0]), [0, 1, 0], 8),
      facing(14, -74, v3sub(eye3, [0, 0.87, 0]), [0, 1, 0], -10),
    ];
    const MA = [
      facing(30, 33, v3sub(eye1, PAIR[0]), [0, 1, 0], 8),
      facing(18, -66, v3sub(eye1, PAIR[1]), [0, 1, 0], -14),
    ];

    function pace(f) {
      const n = f - KISS;
      return 0.72 * (ease(-12, 112, n) - ease(-12, 112, 0)) + 0.0030 * Math.max(n, 0) * ease(0, 60, n);
    }
    function shock(angle, rim, reach) {
      const k = clamp((Math.exp(-Math.max(angle - rim, 0) / 0.46) - 0.10) / 0.90, 0, 1);
      return k * ease(0, 0.35, rim + reach - angle);
    }
    function spun(w, df) {
      const a = (((DAY * df) / 60) * Math.PI) / 180 * (w === 0 ? 1 : -1);
      const c = Math.cos(a), s = Math.sin(a);
      return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    }
    function hearts(f) {
      const d = f > 690 ? hermite(f, [[690, 0, 0], [776, 2.42, 0], [840, 2.096, -0.00183]]) : 0;
      const to = v3norm(v3sub(PAIR[1], PAIR[0]));
      const mid = v3scale(PAIR_MID, ease(690, 800, f));
      const n = slerp(AXIS, to, ease(690, 812, f));
      const c = [v3sub(mid, v3scale(n, d / 2)), v3add(mid, v3scale(n, d / 2))];
      return { c, R: 0.34 + 0.615 * ease(690, 780, f), Rots: [spun(0, f - EVENTS), spun(1, f - EVENTS)] };
    }
    function burst(f) {
      const q = pace(f);
      const h = 1 - 0.13 * q;
      const rim = Math.acos(Math.min(h, 1));
      const at = [], rot = [], size = [], heat = [];
      for (let i = 0; i < 2 * N_PLATES; i++) {
        const k = clamp(shock(plateData.angle[i], rim, 1.41 * q) * plateData.u[i], 0, 1);
        const wide = plateData.wide[i];
        const side = i < N_PLATES ? -1 : 1;
        const sd = plateData.seed[i];
        let move;
        if (wide) {
          move = v3scale(plateData.fly[i], q * 0.34);
        } else {
          const out = v3scale(v3norm([sd[0], 0, sd[2]]), k * k * 0.10);
          move = v3add(out, v3scale(sd, k * plateData.jump[i]));
        }
        const outF = v3scale(sd, 0.40 * ease(500, 620, f - (26 * plateData.angle[i]) / Math.PI) * (0.6 + 0.5 * plateData.u[i]));
        at.push([sd[0] * 0.93 + move[0] + outF[0], sd[1] * 0.93 + move[1] + outF[1] + side * h, sd[2] * 0.93 + move[2] + outF[2]]);
        rot.push(quat(plateData.axis[i], plateData.spin[i] * (wide ? q : Math.pow(k, 1.3))));
        size.push(wide ? 1 + (plateData.size[i] - 1) * Math.min(q, 1) : 1 - 0.20 * k);
        heat.push(Math.pow(k, 0.75) * plateData.dim[i]);
      }
      return { at, rot, size, heat, h };
    }
    function swirl(f) {
      const U = v3norm(v3cross(AXIS, [0.13, 0.2, 1.0]));
      const V = v3cross(AXIS, U);
      const a = (SPIN * (f - 660)) / 60;
      const ca = Math.cos(a), sa = Math.sin(a);
      const at = [], rot = [], size = [], heat = [];
      for (let i = 0; i < 2 * N_PLATES; i++) {
        const r = plateData.r[i], hm = plateData.home[i];
        const x = r[0] * ca - r[1] * sa, y = r[0] * sa + r[1] * ca;
        at.push([x * U[0] + y * V[0] + r[2] * AXIS[0], x * U[1] + y * V[1] + r[2] * AXIS[1], x * U[2] + y * V[2] + r[2] * AXIS[2]]);
        rot.push(qmul(quat(hm[4], (hm[3] * (f - 660)) / 60), hm[0]));
        size.push(hm[1]);
        heat.push(clamp(1.05 - 0.46 * r[3], 0, 1) * hm[2]);
      }
      return { at, rot, size, heat };
    }
    function homing(f) {
      const { c, Rots } = hearts(f);
      const m = [m3mul(m3mul(Rots[0], m3T(MA[0])), MC[0]), m3mul(m3mul(Rots[1], m3T(MA[1])), MC[1])];
      const qM = [qmat(m[0]), qmat(m[1])];
      const at = [], rot = [];
      for (let i = 0; i < 2 * N_PLATES; i++) {
        const w = i < N_PLATES ? 0 : 1;
        const p = v3scale(plateData.seed[i], 0.93);
        at.push(v3add(m3vec(m[w], p), c[w]));
        rot.push(qM[w]);
      }
      return { at, rot };
    }

    const b590 = burst(590), s590 = swirl(590), s740 = swirl(740), h740 = homing(740);
    const sign1 = new Float32Array(2 * N_PLATES);
    const sign2 = new Float32Array(2 * N_PLATES);
    for (let i = 0; i < 2 * N_PLATES; i++) {
      const dot1 = b590.rot[i][0] * s590.rot[i][0] + b590.rot[i][1] * s590.rot[i][1] + b590.rot[i][2] * s590.rot[i][2] + b590.rot[i][3] * s590.rot[i][3];
      sign1[i] = dot1 < 0 ? -1 : 1;
      const m = qmix(b590.rot[i], s590.rot[i], 1, sign1[i]);
      const fl = m[0] * s590.rot[i][0] + m[1] * s590.rot[i][1] + m[2] * s590.rot[i][2] + m[3] * s590.rot[i][3] < 0 ? -1 : 1;
      const dot2 = (s740.rot[i][0] * fl * h740.rot[i][0]) + (s740.rot[i][1] * fl * h740.rot[i][1]) + (s740.rot[i][2] * fl * h740.rot[i][2]) + (s740.rot[i][3] * fl * h740.rot[i][3]);
      sign2[i] = dot2 < 0 ? -1 : 1;
    }

    const poseBuf = new Float32Array((2 * N_PLATES + 2) * 16);
    const dotsBuf = new Float32Array(GW * GH * 4);

    function camera(f) {
      const scaleF = H / 1920;
      if (f < 200) {
        const t = f / 60;
        const z = 7.2 * Math.exp(-0.26 * t - 0.150 * t * t * t);
        const orb = orbit([0, 0, z], 6 * t);
        return makeCam(v3sub(v3add(PAIR_MID, orb), [0, 0, PAIR_MID[2] * Math.exp(-t)]), PAIR_MID, 2800 * scaleF, W, H, -2.5 * t);
      }
      const z = Math.exp(hermite(f, [[450, Math.log(5.2), 0.0045], [530, Math.log(7.6), 0.0030], [690, Math.log(9.3), 0], [840, Math.log(7.2), -0.00433]]));
      const roll = hermite(f, [[450, -18, 0.02], [520, -15, 0.10], [610, 6, 0.28], [670, 22, 0.06], [720, 21, -0.12], [840, 0, -0.0417]]);
      const o = f > 510 ? 5.25 * Math.sin((2 * Math.PI * (f - 510)) / 330) : 0.1 * (f - 510);
      const k = ease(690, 838, f);
      const y = 0.25 * (1 - ease(520, 650, f));
      const eye = v3sub(v3add(v3scale(PAIR_MID, k), orbit([0, y, z], o)), [0, 0, PAIR_MID[2] * k]);
      return makeCam(eye, v3scale(PAIR_MID, k), (2950 - 50 * ease(510, 660, f) - 100 * k) * scaleF, W, H, roll, 120 * scaleF * (1 - ease(510, 660, f)));
    }
    function sunny(f) {
      const a = v3norm([0.80, 0.22, 0.56]), c = v3norm([0.74, 0.30, 0.60]), s = v3norm([0.70, 0.40, 0.60]);
      return f < 200 ? a : slerp(slerp(c, s, ease(510, 660, f)), a, ease(690, 836, f));
    }
    function tideFn(f) {
      return f < 200 ? 1.35 + 0.85 * ease(-20, 95, f) - 0.85 * ease(-20, 95, 0) : 1.35 * ease(748, 800, f);
    }

    // ---- Uniform helpers
    function setCamU(p, cam) {
      const u = p.uniforms;
      if (u.eye) gl.uniform3fv(u.eye, cam.eye);
      if (u.cx) gl.uniform3fv(u.cx, cam.x);
      if (u.cy) gl.uniform3fv(u.cy, cam.y);
      if (u.cz) gl.uniform3fv(u.cz, cam.z);
      if (u.F) gl.uniform1f(u.F, cam.f);
      if (u.shy) gl.uniform1f(u.shy, cam.up);
      if (u.VP) gl.uniformMatrix4fv(u.VP, false, cam.vp);
    }
    function bindTex(unit, tex, loc) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (loc !== undefined && loc !== null) gl.uniform1i(loc, unit);
    }
    function drawFull(prog, fbo, w, h, setup) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog.program);
      if (setup) setup(prog.uniforms);
      gl.bindVertexArray(emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function starsDots(cam) {
      dotsBuf.fill(0);
      for (let i = 0; i < STAR_N; i++) {
        const pt = [
          starDir[i * 3] * 1e4 + cam.eye[0],
          starDir[i * 3 + 1] * 1e4 + cam.eye[1],
          starDir[i * 3 + 2] * 1e4 + cam.eye[2],
        ];
        const p = cam.cell(pt);
        if (p[2] <= 0) continue;
        const x = Math.floor(p[0]), y = Math.floor(p[1]);
        if (x < -2 || x >= GW + 2 || y < -2 || y >= GH + 2) continue;
        const u = starLum[i];
        const put = (ix, iy, tone, glow) => {
          if (ix >= 0 && ix < GW && iy >= 0 && iy < GH) {
            const idx = (iy * GW + ix) * 4;
            dotsBuf[idx] = tone; dotsBuf[idx + 1] = glow; dotsBuf[idx + 2] = 9999; dotsBuf[idx + 3] = 1;
          }
        };
        if (u > 0.91) {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            put(x + dx, y + dy, 34, 0.1);
            put(x + 2 * dx, y + 2 * dy, 32, 0.0);
          }
          put(x, y, 35, 0.4);
        } else {
          put(x, y, u > 0.75 ? 35 : u > 0.43 ? 33 : 32, u > 0.75 ? 0.3 : 0);
        }
      }
    }

    function paintCells(memKey, hub, hubk, veil) {
      const m = mem[memKey];
      gl.bindTexture(gl.TEXTURE_2D, dotsTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.FLOAT, dotsBuf);
      const nw = m.tick & 1;
      const old = 1 - nw;
      m.tick++;
      drawFull(progVote, m.fVotes[nw], GW, GH, (u) => {
        bindTex(0, artTex, u.ART);
        bindTex(1, m.votes[old], u.PREV);
      });
      drawFull(progCells, rawPair.f, GW, GH, (u) => {
        bindTex(0, m.votes[nw], u.V);
        bindTex(1, artTex, u.ART);
        bindTex(2, dotsTex, u.DOTS);
        gl.uniform2f(u.hub, hub[0], hub[1]);
        gl.uniform2f(u.uGridSize, GW, GH);
        gl.uniform1f(u.hubk, hubk);
        gl.uniform4f(u.veil, veil[0], veil[1], veil[2], veil[3]);
      });
      drawFull(progTidy, m.pic.f, GW, GH, (u) => {
        bindTex(0, rawPair.t[0], u.S);
        bindTex(1, rawPair.t[1], u.SHINE);
        gl.uniform2f(u.uGridSize, GW, GH);
      });
      return m.pic;
    }

    function runSpace(f, veil) {
      const cam = camera(f);
      const df = f < 200 ? f : f - EVENTS;
      const n = v3norm(v3sub(PAIR[1], PAIR[0]));
      let c;
      if (f < 200) {
        const D = 2.008 + 0.088 * Math.exp((-1.25 * df) / 60);
        c = [v3sub(PAIR_MID, v3scale(n, D / 2)), v3add(PAIR_MID, v3scale(n, D / 2))];
      } else {
        c = hearts(f).c;
      }
      const M0 = m3mul(MA[0], m3T(spun(0, df)));
      const M1 = m3mul(MA[1], m3T(spun(1, df)));
      const oldV = mem.space.votes[1 - (mem.space.tick & 1)];

      drawFull(progApproach, fArt, W, H, (u) => {
        setCamU(progApproach, cam);
        for (let i = 0; i < 4; i++) bindTex(i, maps[i], u[["day", "night", "cloud0", "cloud1"][i]]);
        bindTex(9, oldV, u.PREV);
        gl.uniform2f(u.RES, W, H);
        gl.uniform3fv(u.C0, c[0]); gl.uniform3fv(u.C1, c[1]);
        gl.uniformMatrix3fv(u.M0, false, m3flat(m3T(M0)));
        gl.uniformMatrix3fv(u.M1, false, m3flat(m3T(M1)));
        gl.uniform1f(u.TH, 0.66);
        gl.uniform1f(u.tide, tideFn(f));
        gl.uniform1f(u.airy, 1.0);
        gl.uniform3fv(u.sun, sunny(f));
      });
      starsDots(cam);
      const hp = cam.cell(PAIR_MID);
      return paintCells("space", hp, 0.0, veil);
    }

    function runWreck(f, veil) {
      const cam = camera(f);
      const b = burst(f);
      const q = pace(f);
      const ring = Math.sqrt(Math.max(1 - b.h * b.h, 0));
      let c = [[0, -b.h, 0], [0, b.h, 0]];
      const s540 = ease(540, 640, f);
      c = [v3scale(c[0], 1 - s540), v3scale(c[1], 1 - s540)];
      let R = 0.955 + (0.34 - 0.955) * s540;

      let at = b.at, rot = b.rot, size = b.size, heat = b.heat;
      if (f > 524) {
        const sw = swirl(f);
        for (let i = 0; i < 2 * N_PLATES; i++) {
          const near = plateData.angle[i] / Math.PI;
          const e = ease(0, 118, f - 524 - 36 * near);
          const sTurn = qturn(quat(AXIS, -(1 - e) * 1.3), sw.at[i]);
          at[i] = [at[i][0] * (1 - e) + sTurn[0] * e, at[i][1] * (1 - e) + sTurn[1] * e, at[i][2] * (1 - e) + sTurn[2] * e];
          rot[i] = qmix(rot[i], sw.rot[i], e, sign1[i]);
          size[i] = size[i] + (sw.size[i] - size[i]) * e;
          heat[i] = heat[i] + (sw.heat[i] - heat[i]) * e;
        }
      }
      if (f > 684) {
        const hInfo = hearts(f);
        c = hInfo.c; R = hInfo.R;
        const hm = homing(f);
        const e684 = ease(684, 750, f) * 0.5;
        for (let i = 0; i < 2 * N_PLATES; i++) {
          const near = plateData.angle[i] / Math.PI;
          const u = ease(0, 70, f - 684 - 45 * (1 - near));
          const aTurn = qturn(quat(AXIS, u * 1.2), at[i]);
          at[i] = [aTurn[0] * (1 - u) + hm.at[i][0] * u, aTurn[1] * (1 - u) + hm.at[i][1] * u, aTurn[2] * (1 - u) + hm.at[i][2] * u];
          rot[i] = qmix(rot[i], hm.rot[i], u, sign2[i]);
          size[i] = size[i] + (1 - size[i]) * u;
          heat[i] = (heat[i] + (0.60 - heat[i]) * Math.max(u, e684)) * (1 - ease(0, 44, f - 762 - 18 * (1 - near)));
        }
      }
      for (let i = 0; i < 2 * N_PLATES; i++) {
        for (let k = 0; k < 2; k++) {
          const vx = at[i][0] - c[k][0], vy = at[i][1] - c[k][1], vz = at[i][2] - c[k][2];
          const d = Math.hypot(vx, vy, vz);
          const sc = Math.max(1, (0.9738 * R) / Math.max(d, 1e-6));
          at[i] = [c[k][0] + vx * sc, c[k][1] + vy * sc, c[k][2] + vz * sc];
        }
        const o = i * 16;
        poseBuf[o] = at[i][0]; poseBuf[o + 1] = at[i][1]; poseBuf[o + 2] = at[i][2]; poseBuf[o + 3] = size[i];
        poseBuf[o + 4] = rot[i][0]; poseBuf[o + 5] = rot[i][1]; poseBuf[o + 6] = rot[i][2]; poseBuf[o + 7] = rot[i][3];
        poseBuf[o + 8] = plateData.seed[i][0] * 0.93; poseBuf[o + 9] = plateData.seed[i][1] * 0.93; poseBuf[o + 10] = plateData.seed[i][2] * 0.93;
        poseBuf[o + 12] = clamp(heat[i], 0, 1); poseBuf[o + 13] = (i < N_PLATES ? 1 : 2); poseBuf[o + 14] = i % N_PLATES;
      }
      for (let j = 0; j < 2; j++) {
        const o = (2 * N_PLATES + j) * 16;
        poseBuf[o] = c[j][0]; poseBuf[o + 1] = c[j][1]; poseBuf[o + 2] = c[j][2]; poseBuf[o + 3] = R;
        poseBuf[o + 4] = 0; poseBuf[o + 5] = 0; poseBuf[o + 6] = 0; poseBuf[o + 7] = 1;
        poseBuf[o + 8] = 0; poseBuf[o + 9] = 0; poseBuf[o + 10] = 0;
        poseBuf[o + 12] = 0.9; poseBuf[o + 13] = 5; poseBuf[o + 14] = 0;
      }

      gl.bindTexture(gl.TEXTURE_2D, poseTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, 2 * N_PLATES + 2, gl.RGBA, gl.FLOAT, poseBuf);

      // Rocks state
      const U = v3norm(v3cross(AXIS, [0.13, 0.2, 1.0]));
      const V = v3cross(AXIS, U);
      const aSp = (SPIN * (f - 660)) / 60;
      for (let k = 0; k < 4; k++) {
        const rb = rockBatches[k];
        let idx = 0;
        for (let i = k; i < ROCKS; i += 4) {
          const rr = ring + (rockR[i] - 0.49) * q * 0.62;
          let rp = [Math.cos(rockA[i]) * rr, rockZ[i] * q, Math.sin(rockA[i]) * rr];
          let rh = 0.95 - 0.40 * (rr - 0.5) + rockH[i];
          if (f > 528) {
            const e = ease(0, 110, f - rockD0[i]);
            const ang = aSp - (1 - e) * 1.3;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const s = rockQ[i];
            const x = s[0] * ca - s[1] * sa, y = s[0] * sa + s[1] * ca;
            const spP = [x * U[0] + y * V[0] + s[2] * AXIS[0], x * U[1] + y * V[1] + s[2] * AXIS[1], x * U[2] + y * V[2] + s[2] * AXIS[2]];
            rp = [rp[0] * (1 - e) + spP[0] * e, rp[1] * (1 - e) + spP[1] * e, rp[2] * (1 - e) + spP[2] * e];
            rh = rh + (1.15 - 0.45 * s[3] + rockH[i] * 0.6 - rh) * e;
          }
          if (f > 684) {
            const u = ease(0, 70, f - rockD1[i]);
            const tP = qturn(quat(AXIS, u * 1.2), rp);
            const tgt = v3add(c[rockW[i]], v3scale(rockEnd[i], 0.6 * R));
            rp = [tP[0] * (1 - u) + tgt[0] * u, tP[1] * (1 - u) + tgt[1] * u, tP[2] * (1 - u) + tgt[2] * u];
          }
          const grow = f < 600 ? ease(462 + (50 * rockD0[i]) / 595, 560, f) : 1.0;
          const o = idx * 10;
          rb.instData[o] = rp[0]; rb.instData[o + 1] = rp[1]; rb.instData[o + 2] = rp[2];
          rb.instData[o + 3] = rockAxis[i][0]; rb.instData[o + 4] = rockAxis[i][1]; rb.instData[o + 5] = rockAxis[i][2];
          rb.instData[o + 6] = rockS[i] * grow;
          rb.instData[o + 7] = rockT0[i] + (rockSp[i] * (f - KISS)) / 60;
          rb.instData[o + 8] = clamp(rh, 0, 1.1);
          rb.instData[o + 9] = rockS[i];
          idx++;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, rb.ibo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, rb.instData);
      }

      // Render solid G-buffer
      gl.bindFramebuffer(gl.FRAMEBUFFER, fSolid);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);

      gl.useProgram(progPlate.program);
      setCamU(progPlate, cam);
      bindTex(0, poseTex, progPlate.uniforms.uPoseTex);
      gl.bindVertexArray(plateVAO);
      gl.drawElements(gl.TRIANGLES, allT.length, gl.UNSIGNED_INT, 0);

      gl.useProgram(progRock.program);
      setCamU(progRock, cam);
      for (const rb of rockBatches) {
        gl.bindVertexArray(rb.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, rb.vertCount, rb.count);
      }
      gl.disable(gl.DEPTH_TEST);

      const S = (a, b2) => ease(a, b2, f);
      const M = f > 684 ? [m3mul(MA[0], m3T(spun(0, f - EVENTS))), m3mul(MA[1], m3T(spun(1, f - EVENTS)))] : MC;
      const bVal = (0.35 + 0.65 * S(450, 505)) * (1 - S(548, 625));
      const oldV = mem.space.votes[1 - (mem.space.tick & 1)];

      drawFull(progWreck, fArt, W, H, (u) => {
        setCamU(progWreck, cam);
        for (let i = 0; i < 4; i++) bindTex(i, maps[i], u[["day", "night", "cloud0", "cloud1"][i]]);
        for (let i = 0; i < 3; i++) bindTex(4 + i, solidTex[i], u[["gp", "gn", "gq"][i]]);
        bindTex(9, oldV, u.PREV);
        gl.uniform2f(u.RES, W, H);
        gl.uniform3fv(u.C0, c[0]); gl.uniform3fv(u.C1, c[1]);
        gl.uniformMatrix3fv(u.M0, false, m3flat(m3T(M[0])));
        gl.uniformMatrix3fv(u.M1, false, m3flat(m3T(M[1])));
        gl.uniformMatrix3fv(u.Q0, false, m3flat(m3T(MC[0])));
        gl.uniformMatrix3fv(u.Q1, false, m3flat(m3T(MC[1])));
        gl.uniform3fv(u.sun, sunny(f));
        gl.uniform3f(u.K, 0, 0, 0.3 * (1 - S(530, 620)));
        gl.uniform3fv(u.AX, slerp([0, 1, 0], AXIS, S(530, 660)));
        gl.uniform1f(u.ring, ring);
        gl.uniform1f(u.burst, bVal);
        gl.uniform1f(u.rays, bVal * (0.35 + 0.75 * S(455, 520)));
        gl.uniform1f(u.away, S(516, 610) * (1 - S(735, 795)));
        gl.uniform1f(u.shd, 1 - S(520, 580) + S(776, 826));
        gl.uniform1f(u.dA, 0.42 * S(468, 540) * (1 - S(540, 640)));
        gl.uniform1f(u.dB, S(540, 640) * (1 - S(745, 775)));
        gl.uniform1f(u.reach, Math.max(pace(f), 0.05));
        gl.uniform1f(u.shr, (0.35 + 0.65 * S(540, 650)) * (1 - 0.80 * S(690, 772)));
        gl.uniform1f(u.phi, (SPIN * (f - 660)) / 60);
        gl.uniform1f(u.flow, 0.0075 * (f - KISS));
        gl.uniform1f(u.TH, 0.66 + 0.5 * S(528, 640) - 0.5 * S(745, 826));
        gl.uniform1f(u.tide, f < 600 ? Math.max(tideFn(f), 1.5 * (1 - S(462, 520))) : tideFn(f));
        gl.uniform1f(u.airy, S(776, 826) + 1 - S(505, 570));
      });
      starsDots(cam);
      const hp = cam.cell([0, 0, 0]);
      return paintCells("space", hp, S(464, 500) * (1 - S(740, 800)), veil);
    }

    function runCountry(f, veil) {
      const keys = [
        [96, [-1.4, 2.75, -33.5], [0.010, -0.002, 0.0165]],
        [316, [0.6, 2.40, -30.0], [0.007, -0.0012, 0.0175]],
        [450, [1.3, 2.28, -27.5], [0.004, -0.0006, 0.0195]],
      ];
      let eye;
      if (f <= 450) eye = hermite(f, keys);
      else eye = keys[2][1].map((v, j) => v + (f - 450) * keys[2][2][j]);

      const d2 = (eye[0] * eye[0] + eye[2] * eye[2]) / 1500;
      const gap = 7.2 * Math.pow(Math.max(1 - (f - 96) / 358, 0), 1.5) + 0.12 * (1 - ease(380, 449, f));
      const low = demMeta.erciyes.peak, high = demMeta.rainier.peak;
      const gy = low * vs - d2 + gap / 2;
      const scaleF = H / 1920;
      const cam = makeCam(eye, [0, gy, 0], 3150 * Math.exp(-0.42 * (1 - ease(90, 400, f))) * scaleF, W, H, 0, 120 * scaleF);
      const horizon = cam.cell([0, eye[1], 0])[1];
      const hub = cam.cell([0, gy, 0]);
      const tBreath = f - 0.75 * (Math.max(f - 438, 0) - 10 * (1 - Math.exp(-Math.max(f - 438, 0) / 10)));
      const aRad = (150 * Math.PI) / 180;
      const oldV = mem.ground.votes[1 - (mem.ground.tick & 1)];

      const winVal = f <= 316 ? 0.68 + ((0.53 - 0.68) * (f - 104)) / (316 - 104) : 0.53 + ((0.42 - 0.53) * (f - 316)) / (440 - 316);
      drawFull(progLand, fArt, W, H, (u) => {
        setCamU(progLand, cam);
        bindTex(0, demTex[0], u.demL);
        bindTex(2, demTex[1], u.demU);
        bindTex(9, oldV, u.PREV);
        gl.uniform2f(u.RES, W, H);
        gl.uniform2f(u.uGridSize, GW, GH);
        gl.uniform3fv(u.mL, demMeta.erciyes.m);
        gl.uniform3fv(u.mU, demMeta.rainier.m);
        gl.uniform1f(u.vs, vs);
        gl.uniformMatrix2fv(u.turn, false, new Float32Array([Math.cos(aRad), -Math.sin(aRad), Math.sin(aRad), Math.cos(aRad)]));
        gl.uniform3fv(u.sun, v3norm([-0.84, 0.26, -0.36]));
        gl.uniform2f(u.gap, Math.round(hub[0]) * 4, Math.round(hub[1]) * 4);
        gl.uniform1f(u.gy, gy);
        gl.uniform1f(u.top, (low + high) * vs - 2 * d2 + gap);
        gl.uniform1f(u.amp, Math.min(Math.max(1.18 - 0.08 * gap, 0.74), 1.18));
        gl.uniform1f(u.wide, 36 - 12 * ease(428, 449, f) + 30 * ease(449, 500, f));
        gl.uniform1f(u.drift, (tBreath / 60) * 3.2);
        gl.uniform1f(u.pan, (eye[0] - 0.6) * 40);
        gl.uniform1f(u.rise, clamp(180 - horizon, -20, 90) * (GH / 480));
        gl.uniform1f(u.tide, tBreath);
        gl.uniform1f(u.win, clamp(winVal, 0.42, 0.68));
      });

      // Snow flakes
      dotsBuf.fill(0);
      for (let i = 0; i < snowN; i++) {
        const k = (tBreath / snowLife[i] + snowT[i]) % 1;
        const born = f - k * snowLife[i];
        const e = k * k * (3 - 2 * k);
        const a = snowA[i] + 1.1 * e;
        const r = snowR[i] * (1 - e) + 0.02;
        const y0 = snowUp[i] === 0 ? snowH[i] - d2 : (low + high) * vs - d2 + gap - snowH[i];
        const at = [Math.cos(a) * r, y0 + (gy - y0) * Math.pow(k, 1.4), Math.sin(a) * r];
        const thr = born <= 250 ? 0.25 + ((0.6 - 0.25) * Math.max(born - 60, 0)) / 190 : 0.6 + ((1 - 0.6) * Math.min(born - 250, 180)) / 180;
        if (snowRare[i] >= thr || k >= 0.985) continue;
        const p = cam.cell(at);
        const ix = Math.floor(p[0]), iy = Math.floor(p[1]);
        if (ix >= 0 && ix < GW && iy >= 0 && iy < GH) {
          const dist = Math.hypot(at[0] - cam.eye[0], at[1] - cam.eye[1], at[2] - cam.eye[2]);
          const idx = (iy * GW + ix) * 4;
          dotsBuf[idx] = k < 0.55 ? 41 : 65;
          dotsBuf[idx + 1] = 0.15 + 0.25 * k;
          dotsBuf[idx + 2] = dist - 0.15;
          dotsBuf[idx + 3] = 1;
        }
      }
      return { pic: paintCells("ground", hub, 0.0, veil), hub };
    }

    function develop(pic, bloom) {
      drawFull(progBlur, fSoft[0], GW, GH, (u) => {
        bindTex(0, pic.t[1], u.S);
        gl.uniform2f(u.d, 1 / GW, 0);
        gl.uniform2f(u.uGridSize, GW, GH);
      });
      drawFull(progBlur, fSoft[1], GW, GH, (u) => {
        bindTex(0, softTex[0], u.S);
        gl.uniform2f(u.d, 0, 1 / GH);
        gl.uniform2f(u.uGridSize, GW, GH);
      });
      drawFull(progFinal, null, W, H, (u) => {
        bindTex(0, pic.t[0], u.S);
        bindTex(1, softTex[1], u.B);
        bindTex(2, nameTex, u.uNameTex);
        gl.uniform1f(u.bloom, bloom);
        gl.uniform1f(u.uHasName, uHasName);
        gl.uniform2f(u.uRes, W, H);
        gl.uniform2f(u.uGridSize, GW, GH);
      });
    }

    function stepFrame(tSec) {
      const film = ((tSec * FPS) % FRAMES + FRAMES) % FRAMES;
      const f = clock(film);
      let veil = [0, 0, 1, 0];
      if (f >= 70 && f < 126) {
        veil = [
          clamp((f - 70) / 26, 0, 1),
          clamp((f - 97) / 28, 0, 1),
          Math.exp((f - 70) / 42) * 0.8,
          0.2 + 0.8 * ease(84, 106, f),
        ];
      }
      if (f < 98 || f >= 830) {
        develop(runSpace(f, veil), 1.0);
      } else if (film >= TOUCH + OPEN) {
        develop(runWreck(f, veil), 1.05);
      } else {
        const res = runCountry(f, veil);
        if (film <= TOUCH) {
          develop(res.pic, 1.0);
        } else {
          const nw = runWreck(f, veil);
          const k = (film - TOUCH) / OPEN;
          const R = 2 + 380 * k * k * (1.35 - 0.35 * k);
          drawFull(progWindow, mixPair.f, GW, GH, (u) => {
            bindTex(0, res.pic.t[0], u.A);
            bindTex(1, res.pic.t[1], u.GA);
            bindTex(2, nw.t[0], u.B);
            bindTex(3, nw.t[1], u.GB);
            gl.uniform2f(u.hub, res.hub[0], res.hub[1]);
            gl.uniform1f(u.R, R);
          });
          develop(mixPair, 1.05);
        }
      }

      const cyclePct = Math.round(((film % FRAMES) / FRAMES) * 100);
      return {
        bloomPct: Math.min(100, Math.round(65 + 35 * Math.sin((film / FRAMES) * Math.PI))),
        lettersCount: GW * GH,
        hudSecondLabel: "cells",
        cyclePct,
      };
    }

    function destroy() {
      destroyed = true;
      gl.deleteVertexArray(emptyVAO);
      gl.deleteVertexArray(plateVAO);
      gl.deleteBuffer(plateVBO);
      gl.deleteBuffer(plateEBO);
      for (const rb of rockBatches) {
        gl.deleteVertexArray(rb.vao);
        gl.deleteBuffer(rb.vbo);
        gl.deleteBuffer(rb.ibo);
      }
      gl.deleteFramebuffer(fSolid);
      gl.deleteFramebuffer(fArt);
      gl.deleteRenderbuffer(depthRB);
    }

    return {
      mode: "webgl2-koinox",
      width: W,
      height: H,
      stepFrame,
      destroy,
    };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = {
    meta: SCENE_META,
    createSimulation,
  };
})();
