/*
 * NOTICE (Phase 0 License Audit — Pending Author Permission / Clean-Room Replacement):
 * Contains peony constants and thread curve coordinates ported from
 * "Luminous Peonies" (luminous_peonies.py) by Halil Çolak (@diamondart.dev).
 * Upstream page: https://halilcolak.com/en/kaynak-kodlar/isiktan-sakayiklar
 * Upstream copyright notice: © 2027 Halil Çolak. All rights reserved. (No OSI open-source license published.)
 * See THIRD_PARTY_NOTICES.md and docs/licensing/PERMISSION_REQUESTS.md.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SEED = 23;

  // Exact constants from isiktan-sakayiklar (Luminous Peonies)
  const PETAL_LAYERS = [
    [1.00, 7, 64, 108],
    [0.86, 7, 52, 92],
    [0.70, 8, 40, 74],
    [0.54, 8, 30, 54],
    [0.38, 7, 21, 32],
    [0.22, 6, 13, 8],
    [0.08, 4, 6, -18],
  ];

  const CLOSED_LAYER_ANGLES = [
    [14, 24],
    [12, 22],
    [10, 19],
    [9, 16],
    [8, 12],
    [6, 6],
    [4, -8],
  ];

  const PETAL_WIDTH = 0.47;
  const PETAL_RUFFLE = 0.058;
  const PETAL_CUP = 0.16;
  const PETAL_STRAY = [0.24, 0.13, 13.0];
  const PETAL_YAW = 0.62;
  const PETAL_NOTCH = 0.085;
  const PEONY_CURVE_STEPS = 24;

  // Handcrafted THREADS from isiktan-sakayiklar (in flower-local offsets around reference centers)
  const REF_CENTERS = [
    [500, 288],
    [207, 556],
    [528, 792],
  ];
  const REF_THREADS = [
    [0, [[700, 395], [735, 400], [690, 455], [640, 458], [598, 432], [575, 380]], 16, 26, 0.9, 0, 1],
    [0, [[590, 500], [625, 520], [660, 480], [600, 440], [560, 400]], 9, 34, 0.5, 0, 0],
    [0, [[600, 215], [650, 232], [690, 190], [688, 128], [655, 172], [640, 215]], 10, 20, 0.9, 1, 1],
    [0, [[480, 150], [455, 100], [420, 80], [425, 125], [440, 160]], 10, 34, 0.6, 1, 0],
    [0, [[540, 170], [560, 110], [610, 78], [585, 130], [560, 180]], 14, 44, 0.5, 0, 0],
    [0, [[400, 180], [380, 140], [410, 128], [440, 165], [500, 180], [520, 130], [508, 110]], 10, 20, 0.8, 0, 1],
    [0, [[330, 260], [300, 220], [330, 175], [385, 190], [430, 240]], 9, 18, 0.7, 0, 1],
    [0, [[325, 330], [312, 365], [345, 400], [390, 418], [402, 455], [380, 490]], 12, 22, 1.0, 1, 1],
    [0, [[380, 375], [400, 425], [440, 440], [462, 500], [455, 560]], 16, 48, 0.5, 1, 0],
    [1, [[70, 640], [20, 600], [5, 560], [60, 552], [110, 590]], 12, 24, 0.9, 0, 1],
    [1, [[120, 650], [60, 690], [5, 690], [0, 645], [45, 620], [95, 640]], 14, 22, 1.1, 1, 1],
    [1, [[60, 520], [20, 500], [45, 455], [80, 470], [95, 510]], 8, 20, 0.5, 1, 0],
    [1, [[160, 450], [165, 400], [215, 385], [235, 420], [270, 440], [290, 395], [265, 365]], 14, 24, 1.0, 1, 1],
    [1, [[250, 390], [300, 350], [330, 400], [318, 445]], 10, 26, 0.7, 0, 1],
    [1, [[330, 520], [385, 500], [402, 455], [370, 430], [345, 470]], 11, 18, 0.9, 0, 1],
    [1, [[215, 400], [230, 340], [205, 300], [180, 340]], 12, 60, 0.35, 1, 0],
    [1, [[255, 615], [320, 650], [365, 600], [410, 575], [405, 545]], 12, 18, 0.9, 0, 1],
    [2, [[390, 712], [320, 735], [240, 748], [208, 715], [230, 670], [290, 640]], 20, 30, 1.2, 1, 1],
    [2, [[370, 835], [335, 795], [305, 830], [250, 800], [190, 760], [140, 775], [150, 830], [195, 850]], 18, 26, 1.1, 1, 1],
    [2, [[345, 800], [310, 870], [255, 880], [235, 820], [185, 795], [133, 800]], 12, 20, 0.8, 0, 1],
    [2, [[395, 860], [330, 830], [322, 880], [290, 930], [300, 960]], 16, 44, 0.6, 0, 0],
    [2, [[440, 860], [410, 800], [470, 890], [440, 960]], 10, 12, 0.8, 0, 1],
    [2, [[560, 960], [585, 1025], [630, 1030], [612, 990], [660, 960]], 10, 12, 0.9, 0, 1],
    [2, [[480, 560], [430, 548], [400, 590], [420, 640], [385, 690]], 12, 20, 0.8, 0, 1],
    [2, [[500, 560], [515, 490], [490, 440], [470, 500]], 16, 66, 0.35, 1, 0],
    [2, [[690, 690], [735, 650], [715, 610], [670, 650]], 9, 18, 0.45, 0, 0],
  ];

  const CURLS = 16;
  const CURL_STRANDS = 10;
  const CURL_SPREAD = 36.0;
  const CURL_LIGHT = 0.78;
  const THREAD_LIGHT = 1.05;
  const THREAD_FLOW = 0.70;
  const THREAD_WAVES = 1.2;
  const THREAD_SWING = 8.0;
  const THREAD_SHIFT = [0.2727, 0.8182];
  const THREAD_FAN = 1.85;

  const STEM_WIDTH = 0.016;
  const STEM_LIGHT = 1.05;
  const LEAF_LIGHT = 0.98;
  const RISERS = 16;
  const RISER_WIDTH = 0.032;
  const RISER_LIGHT = 1.25;

  const STEM_DARK = [22 / 255, 34 / 255, 16 / 255];
  const STEM_PALE = [144 / 255, 152 / 255, 86 / 255];
  const LEAF_DARK = [18 / 255, 42 / 255, 28 / 255];
  const LEAF_PALE = [132 / 255, 178 / 255, 120 / 255];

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
    };
  }

  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function normalize3(x, y, z) {
    const len = Math.max(Math.hypot(x, y, z), 1e-9);
    return [x / len, y / len, z / len];
  }

  function cross3(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  // Matches Python `facing(tilt, spin)` returning row-major 3x3 basis in Python Y-down space
  function facing(tilt, spin) {
    const normal = normalize3(tilt[0], tilt[1], 1.0);
    const cr = cross3([0.0, 1.0, 0.0], normal);
    const side = normalize3(cr[0], cr[1], cr[2]);
    const up = cross3(normal, side);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    // Rz(spin) @ [side; up; normal]
    const basis = [
      side[0], side[1], side[2],
      up[0], up[1], up[2],
      normal[0], normal[1], normal[2],
    ];
    const rz = [c, s, 0, -s, c, 0, 0, 0, 1];
    const out = new Float32Array(9);
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        out[r * 3 + col] =
          rz[r * 3] * basis[col] +
          rz[r * 3 + 1] * basis[3 + col] +
          rz[r * 3 + 2] * basis[6 + col];
      }
    }
    return out;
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

  function evenPath2D(points, step) {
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

  function normals2D(path) {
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

  const CORNER_STYLE_PROFILES = {
    0: PETAL_LAYERS, // Classic Peony
    1: [ // Velvet Rose (tight upright inner spiral cone + rolled outer petals)
      [1.00, 7, 54, 96],
      [0.86, 7, 44, 78],
      [0.70, 8, 34, 60],
      [0.54, 8, 24, 42],
      [0.38, 7, 16, 24],
      [0.22, 6, 10, 6],
      [0.08, 4, 5, -16],
    ],
    2: [ // Sacred Lotus / Camellia (serene pointed tiers)
      [1.00, 7, 68, 94],
      [0.86, 7, 56, 80],
      [0.70, 8, 44, 66],
      [0.54, 8, 34, 52],
      [0.38, 7, 24, 38],
      [0.22, 6, 15, 22],
      [0.08, 4, 8, 8],
    ],
    3: [ // Sun-Dahlia / Marigold (wide solar ray burst)
      [1.00, 7, 78, 108],
      [0.86, 7, 68, 96],
      [0.70, 8, 56, 84],
      [0.54, 8, 44, 70],
      [0.38, 7, 32, 54],
      [0.22, 6, 20, 34],
      [0.08, 4, 10, 12],
    ],
    4: [ // Spring Ranunculus / Blossom Cup
      [1.00, 7, 66, 88],
      [0.86, 7, 56, 76],
      [0.70, 8, 46, 64],
      [0.54, 8, 36, 52],
      [0.38, 7, 26, 38],
      [0.22, 6, 16, 22],
      [0.08, 4, 8, 4],
    ],
  };

  // Compute (outInt, riseInt, radSlope, bendRad) across s for all 7 layers at current bloom [0..1]
  function computePeonyCurves(bloom, outArr, rowStride, cornerStyle = 0) {
    const b = clamp(bloom, 0, 1);
    const steps = rowStride - 1;
    const layers = CORNER_STYLE_PROFILES[cornerStyle] || PETAL_LAYERS;
    for (let L = 0; L < layers.length; L++) {
      const [layer, , openLow, openHigh] = layers[L];
      const [closeLow, closeHigh] = CLOSED_LAYER_ANGLES[L];
      const low = closeLow + (openLow - closeLow) * b;
      const high = closeHigh + (openHigh - closeHigh) * b;
      const scaleLen = 0.46 + 0.54 * layer;
      const ds = 1.0 / steps;
      let outAcc = 0.05;
      let riseAcc = 0.0;
      const base = L * rowStride * 4;
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const bend = ((low + (high - low) * Math.pow(s, 1.3)) * Math.PI) / 180.0;
        const sn = Math.sin(bend);
        const cs = Math.cos(bend);
        if (i > 0) {
          outAcc += sn * scaleLen * ds;
          riseAcc += cs * scaleLen * ds;
        }
        outArr[base + i * 4] = outAcc;
        outArr[base + i * 4 + 1] = riseAcc;
        outArr[base + i * 4 + 2] = bend;
        outArr[base + i * 4 + 3] = layer;
      }
    }
  }

  // Builds parameterized triangle mesh for 1 full 7-layer peony flower
  // Every petal can unfold cleanly in real-time via uPeonyCurvesTex
  function buildPeonyMesh(rngSeed) {
    const rng = makeRng(rngSeed);
    const rows = 20;
    const cols = 14;
    const vertsPerPetal = rows * cols;
    const quadsPerPetal = (rows - 1) * (cols - 1);

    let totalPetals = 0;
    for (let L = 0; L < PETAL_LAYERS.length; L++) totalPetals += PETAL_LAYERS[L][1];

    const totalVerts = totalPetals * vertsPerPetal;
    const totalIndices = totalPetals * quadsPerPetal * 6;

    // Attributes per vertex:
    // aP0: vec4(s, v, layerIdx, around)
    // aP1: vec4(wave0, wave1, wave2, wave3)
    // aP2: vec4(wave4, wave5, ch0, ch1)
    // aP3: vec4(ch2, ch3, layerVal, 0)
    const aP0 = new Float32Array(totalVerts * 4);
    const aP1 = new Float32Array(totalVerts * 4);
    const aP2 = new Float32Array(totalVerts * 4);
    const aP3 = new Float32Array(totalVerts * 4);
    const indices = new Uint32Array(totalIndices);

    let vCursor = 0;
    let iCursor = 0;

    for (let L = 0; L < PETAL_LAYERS.length; L++) {
      const [layer, count] = PETAL_LAYERS[L];
      for (let p = 0; p < count; p++) {
        const around = TAU * (p + 0.5 * (L % 2)) / count + 0.5 * L;
        const w0 = rng.uniform(0, TAU), w1 = rng.uniform(0, TAU), w2 = rng.uniform(0, TAU);
        const w3 = rng.uniform(0, TAU), w4 = rng.uniform(0, TAU), w5 = rng.uniform(0, TAU);
        const c0 = rng.normal(0, 1), c1 = rng.normal(0, 1), c2 = rng.normal(0, 1), c3 = rng.normal(0, 1);

        const baseVertex = vCursor;
        for (let r = 0; r < rows; r++) {
          const s = r / (rows - 1);
          for (let c = 0; c < cols; c++) {
            const v = -1 + (2 * c) / (cols - 1);
            const idx4 = vCursor * 4;
            aP0[idx4] = s;
            aP0[idx4 + 1] = v;
            aP0[idx4 + 2] = L;
            aP0[idx4 + 3] = around;

            aP1[idx4] = w0;
            aP1[idx4 + 1] = w1;
            aP1[idx4 + 2] = w2;
            aP1[idx4 + 3] = w3;

            aP2[idx4] = w4;
            aP2[idx4 + 1] = w5;
            aP2[idx4 + 2] = c0;
            aP2[idx4 + 3] = c1;

            aP3[idx4] = c2;
            aP3[idx4 + 1] = c3;
            aP3[idx4 + 2] = layer;
            aP3[idx4 + 3] = 0.0;
            vCursor++;
          }
        }

        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols - 1; c++) {
            const i00 = baseVertex + r * cols + c;
            const i10 = i00 + cols;
            const i01 = i00 + 1;
            const i11 = i10 + 1;
            indices[iCursor++] = i00;
            indices[iCursor++] = i10;
            indices[iCursor++] = i01;
            indices[iCursor++] = i01;
            indices[iCursor++] = i10;
            indices[iCursor++] = i11;
          }
        }
      }
    }

    return { aP0, aP1, aP2, aP3, indices, vertexCount: totalVerts, indexCount: totalIndices };
  }

  // Defines the 3 peonies (1 bottom-left, 2 bottom-right) and builds all stems, leaves, risers, and curling threads
  function buildPeonyCornerScene(aspect) {
    // Responsive horizontal anchoring for widescreen (16:9) vs narrower viewports
    const worldSpanY = Math.max(1.82, 1.72 / aspect);
    const worldSpanX = worldSpanY * aspect;
    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;

    const scaleBoost = clamp(aspect / 1.778, aspect < 0.85 ? 0.72 : 0.58, 1.08);
    const mobileScale = aspect < 0.85 ? 0.76 : (aspect < 1.2 ? 0.84 : 1.0);
    // Peony unit conversion: Python flower size ~196 px => ~0.245 world units on 16:9
    const unitPxToWorld = (0.248 / 196.0) * (aspect < 0.85 ? 0.76 : (aspect < 1.25 ? 0.84 : 1.0));

    const specs = [
      // Bottom-left corner: 1 hero peony rising from bottom-left ground
      {
        id: 0,
        refIdx: 1,
        mirrorX: true,
        center: [-Math.min(halfX * 0.66, 1.04 * scaleBoost), -halfY + 0.39 * (aspect < 1.2 ? 0.86 : 1.0)],
        sizeWorld: 0.256 * mobileScale,
        tilt: [0.34, -0.46],
        spin: 1.85,
        lean: 0.022,
        swirl: 6.2696,
        glow: 0.055,
        delay: 0.20,
        stemRoot: [-Math.min(halfX * 0.74, 1.18 * scaleBoost), -halfY - 0.08],
      },
      // Bottom-right corner: 2 peonies rising from bottom-right ground
      {
        id: 1,
        refIdx: 0,
        mirrorX: false,
        center: [Math.min(halfX * 0.74, 1.18 * scaleBoost), -halfY + 0.57 * (aspect < 1.2 ? 0.86 : 1.0)],
        sizeWorld: 0.250 * mobileScale,
        tilt: [-0.14, -0.56],
        spin: 0.50,
        lean: -0.025,
        swirl: 4.5696,
        glow: 0.055,
        delay: 0.00,
        stemRoot: [Math.min(halfX * 0.78, 1.24 * scaleBoost), -halfY - 0.08],
      },
      {
        id: 2,
        refIdx: 2,
        mirrorX: false,
        center: [Math.min(halfX * 0.54, 0.86 * scaleBoost), -halfY + 0.31 * (aspect < 1.2 ? 0.86 : 1.0)],
        sizeWorld: 0.224 * (aspect < 0.85 ? 0.74 : (aspect < 1.2 ? 0.82 : 1.0)),
        tilt: [-0.18, -0.22],
        spin: 3.60,
        lean: 0.005,
        swirl: 1.6864,
        glow: 0.080,
        delay: 0.55,
        stemRoot: [Math.min(halfX * 0.67, 1.06 * scaleBoost), -halfY - 0.08],
      },
    ];

    const rng = makeRng(SEED + 2);
    const peonies = specs.map((sp, i) => ({
      ...sp,
      facingMat: facing(sp.tilt, sp.spin),
      mesh: buildPeonyMesh(SEED * 97 + i * 31 + 11),
      pxScale: sp.sizeWorld / (sp.refIdx === 0 ? 196.0 : sp.refIdx === 1 ? 180.0 : 206.0),
    }));

    // Build Stems & Leaves (world coordinates, with growth parameter uGrow [0..1] along stem from ground)
    const greenPosList = [];
    const greenColList = [];
    const greenGrowList = [];
    const greenOwnerList = [];

    const stemPaths = [];
    const sPtStep = 0.0018;

    for (let pi = 0; pi < peonies.length; pi++) {
      const pe = peonies[pi];
      const rx = pe.stemRoot[0];
      const ry = pe.stemRoot[1];
      const tx = pe.center[0] + (pi === 0 ? -0.02 : 0.02);
      const ty = pe.center[1] - 0.04;
      const mid1 = [rx * 0.7 + tx * 0.3 + (pi === 0 ? -0.05 : 0.05), ry * 0.65 + ty * 0.35];
      const mid2 = [rx * 0.3 + tx * 0.7 + (pi === 0 ? 0.03 : -0.03), ry * 0.30 + ty * 0.70];
      const path = evenPath2D([pe.stemRoot, mid1, mid2, [tx, ty]], sPtStep);
      stemPaths.push({ path, peonyIdx: pi });

      const n = path.length / 2;
      const nrm = normals2D(path);
      const cols = 8;
      const pos = new Float32Array(n * cols * 2);
      const col = new Float32Array(n * cols * 3);
      const grow = new Float32Array(n * cols);
      const owner = new Float32Array(n * cols);
      const segLen = Math.hypot(path[2] - path[0], path[3] - path[1]);
      const area = segLen * STEM_WIDTH / cols;

      for (let r = 0; r < n; r++) {
        const s = r / Math.max(1, n - 1);
        for (let c = 0; c < cols; c++) {
          const v = -1 + (2 * c) / (cols - 1);
          const idx = r * cols + c;
          pos[idx * 2] = path[r * 2] + nrm[r * 2] * (0.5 * STEM_WIDTH * v);
          pos[idx * 2 + 1] = path[r * 2 + 1] + nrm[r * 2 + 1] * (0.5 * STEM_WIDTH * v);
          const lit = Math.exp(-(((v + 0.45) / 0.35) ** 2)) + 0.5 * Math.exp(-(((v - 0.9) / 0.15) ** 2));
          const cMix = mix3(STEM_DARK, STEM_PALE, clamp(lit, 0, 1.2));
          col[idx * 3] = cMix[0] * STEM_LIGHT * area;
          col[idx * 3 + 1] = cMix[1] * STEM_LIGHT * area;
          col[idx * 3 + 2] = cMix[2] * STEM_LIGHT * area;
          grow[idx] = s;
          owner[idx] = pi;
        }
      }
      greenPosList.push(pos);
      greenColList.push(col);
      greenGrowList.push(grow);
      greenOwnerList.push(owner);
    }

    // Corner leaves (anchored near lower stems rising from bottom ground corners)
    const leafConfigs = [
      // Left peony leaves
      [0, [[-1.12, -halfY - 0.02], [-1.18, -halfY + 0.16], [-1.29, -halfY + 0.25], [-1.40, -halfY + 0.28]], 0.036, 0.22],
      [0, [[-1.08, -halfY + 0.04], [-0.99, -halfY + 0.19], [-0.88, -halfY + 0.26], [-0.77, -halfY + 0.25]], 0.032, 0.32],
      [0, [[-1.06, -halfY + 0.12], [-1.16, -halfY + 0.30], [-1.26, -halfY + 0.39], [-1.35, -halfY + 0.42]], 0.028, 0.44],
      // Right peonies leaves
      [1, [[1.16, -halfY - 0.02], [1.26, -halfY + 0.17], [1.38, -halfY + 0.27], [1.50, -halfY + 0.31]], 0.038, 0.20],
      [2, [[1.06, -halfY + 0.04], [0.94, -halfY + 0.18], [0.80, -halfY + 0.25], [0.66, -halfY + 0.23]], 0.036, 0.26],
      [1, [[1.14, -halfY + 0.14], [1.24, -halfY + 0.34], [1.34, -halfY + 0.44], [1.44, -halfY + 0.48]], 0.030, 0.38],
      [2, [[1.02, -halfY + 0.16], [0.88, -halfY + 0.30], [0.76, -halfY + 0.38], [0.64, -halfY + 0.39]], 0.026, 0.46],
    ];

    for (const [pi, rawPts, leafW, stemAttach] of leafConfigs) {
      const sp = peonies[pi];
      // Re-center leaves proportionally if aspect is narrower
      const dxShift = sp.stemRoot[0] - (pi === 0 ? -1.18 : pi === 1 ? 1.24 : 1.06);
      const pts = rawPts.map(([lx, ly]) => [
        lx * clamp(aspect / 1.778, 0.62, 1.06) + dxShift * 0.25,
        ly,
      ]);
      const path = evenPath2D(pts, 0.0018);
      const n = path.length / 2;
      const nrm = normals2D(path);
      const cols = 16;
      const pos = new Float32Array(n * cols * 2);
      const col = new Float32Array(n * cols * 3);
      const grow = new Float32Array(n * cols);
      const owner = new Float32Array(n * cols);
      const segLen = Math.hypot(path[2] - path[0], path[3] - path[1]);

      for (let r = 0; r < n; r++) {
        const s = r / Math.max(1, n - 1);
        const half = leafW * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(s, 0.85)), 0), 0.8);
        const area = (segLen * 2 * half) / cols;
        for (let c = 0; c < cols; c++) {
          const v = -1 + (2 * c) / (cols - 1);
          const idx = r * cols + c;
          pos[idx * 2] = path[r * 2] + nrm[r * 2] * (half * v);
          pos[idx * 2 + 1] = path[r * 2 + 1] + nrm[r * 2 + 1] * (half * v);
          const rib = Math.exp(-((v / 0.07) ** 2)) + 0.35 * Math.pow(Math.abs(Math.sin(Math.PI * (9 * s - 2.2 * Math.abs(v)))), 14);
          const edge = Math.exp(-(((1 - Math.abs(v)) * half / (0.0022)) ** 2));
          const lit = 0.12 + 0.22 * (v < 0 ? 1 : 0) + 0.45 * rib + 0.75 * edge;
          const cMix = mix3(LEAF_DARK, LEAF_PALE, clamp(lit, 0, 1.3));
          col[idx * 3] = cMix[0] * LEAF_LIGHT * area;
          col[idx * 3 + 1] = cMix[1] * LEAF_LIGHT * area;
          col[idx * 3 + 2] = cMix[2] * LEAF_LIGHT * area;
          grow[idx] = clamp(stemAttach + 0.32 * s, 0, 1);
          owner[idx] = pi;
        }
      }
      greenPosList.push(pos);
      greenColList.push(col);
      greenGrowList.push(grow);
      greenOwnerList.push(owner);
    }

    function concatTyped(list, Ctor) {
      let total = 0;
      for (const a of list) total += a.length;
      const out = new Ctor(total);
      let off = 0;
      for (const a of list) {
        out.set(a, off);
        off += a.length;
      }
      return out;
    }

    const greenery = {
      pos: concatTyped(greenPosList, Float32Array),
      color: concatTyped(greenColList, Float32Array),
      grow: concatTyped(greenGrowList, Float32Array),
      owner: concatTyped(greenOwnerList, Float32Array),
      count: 0,
    };
    greenery.count = greenery.grow.length;

    // Build Luminous Threads + Curls + Rising Stem Fibers (RISERS)
    // Per vertex for thread splats: aPos(xy), aParam(u, weight, isCool, isFront), aMeta(owner, wavePhase, growU, isRiser)
    const thPosList = [];
    const thParamList = [];
    const thMetaList = [];

    // 1. Risers along each stem (behind peony petals, pink warm threads)
    for (const { path, peonyIdx } of stemPaths) {
      const n = path.length / 2;
      const nrm = normals2D(path);
      for (let r = 0; r < RISERS; r++) {
        const freq = rng.uniform(1.5, 3.5);
        const ph = rng.random();
        const wid = RISER_WIDTH * rng.uniform(0.3, 1.0);
        const rLight = RISER_LIGHT * rng.uniform(0.2, 1.0);
        const risePh = rng.random();
        const pos = new Float32Array(n * 2);
        const param = new Float32Array(n * 4);
        const meta = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          const u = i / Math.max(1, n - 1);
          const ang = TAU * (freq * u + ph);
          const off = wid * Math.sin(ang) * (0.6 + 0.8 * u);
          pos[i * 2] = path[i * 2] + nrm[i * 2] * off;
          pos[i * 2 + 1] = path[i * 2 + 1] + nrm[i * 2 + 1] * off;
          const str = rLight * (0.55 + 0.45 * Math.cos(ang)) * smoothstep(1.0, 0.96, u) * 0.75 * 0.30;
          param[i * 4] = u;
          param[i * 4 + 1] = str * 1.45;
          param[i * 4 + 2] = 0.0; // warm pink
          param[i * 4 + 3] = 0.0; // behind flower
          meta[i * 4] = peonyIdx;
          meta[i * 4 + 1] = risePh;
          meta[i * 4 + 2] = u; // growU
          meta[i * 4 + 3] = 1.0; // isRiser
        }
        thPosList.push(pos);
        thParamList.push(param);
        thMetaList.push(meta);
      }
    }

    // 2. Flower curling threads (handcrafted + procedural CURLS per peony)
    function emitStrandBundle(peIdx, ptsWorld, count, spreadWorld, light, cool, front) {
      const pe = peonies[peIdx];
      const path = evenPath2D(ptsWorld, 0.0016);
      const n = path.length / 2;
      const nrm = normals2D(path);
      const lean = rng.uniform(0, TAU);
      const twist = rng.uniform(0.5, 1.1);
      const wave = rng.random();
      const sBase = pe.pxScale * THREAD_FAN * spreadWorld;

      for (let k = 0; k < count; k++) {
        const spot = (2 * (k + rng.uniform(0.1, 0.9))) / count - 1;
        const strayFreq = rng.uniform(0.5, 1.2);
        const strayPh = rng.uniform(0, TAU);
        const first = rng.uniform(-0.05, 0.16);
        const last = rng.uniform(0.72, 1.05);
        const bright = k % 5 === 0 ? 1.5 : rng.uniform(0.25, 0.85);
        const offset = wave + 0.12 * spot;

        const pos = new Float32Array(n * 2);
        const param = new Float32Array(n * 4);
        const meta = new Float32Array(n * 4);

        for (let i = 0; i < n; i++) {
          const u = i / Math.max(1, n - 1);
          const opened = (0.18 + 0.82 * smoothstep(0.05, 0.8, u)) * Math.cos(lean + Math.PI * twist * u + 0.5 * spot);
          const stray = 0.14 * Math.sin(TAU * strayFreq * u + strayPh);
          const fade = smoothstep(first, first + 0.14, u) * smoothstep(last, last - 0.28, u);
          const swing = (THREAD_SWING * pe.pxScale) * (0.25 + 0.75 * u) * Math.sin(TAU * (THREAD_WAVES * u + offset + THREAD_SHIFT[0]));
          const off = 0.5 * sBase * (spot * opened + stray) + swing;

          pos[i * 2] = path[i * 2] + nrm[i * 2] * off;
          pos[i * 2 + 1] = path[i * 2 + 1] + nrm[i * 2 + 1] * off;

          const baseStr = THREAD_LIGHT * light * bright * fade * 0.75;
          param[i * 4] = u;
          param[i * 4 + 1] = baseStr * 0.85;
          param[i * 4 + 2] = cool ? 1.0 : 0.0;
          param[i * 4 + 3] = front ? 1.0 : 0.0;

          meta[i * 4] = peIdx;
          meta[i * 4 + 1] = offset;
          meta[i * 4 + 2] = 0.55 + 0.45 * u;
          meta[i * 4 + 3] = 0.0; // flower thread
        }
        thPosList.push(pos);
        thParamList.push(param);
        thMetaList.push(meta);
      }
    }

    // Add handcrafted threads mapped into each peony's local frame (Flipping Y from Python to WebGL)
    for (const [refOwner, pts, count, spread, light, cool, front] of REF_THREADS) {
      for (let pi = 0; pi < peonies.length; pi++) {
        if (peonies[pi].refIdx !== refOwner) continue;
        const pe = peonies[pi];
        const rc = REF_CENTERS[refOwner];
        const sx = pe.mirrorX ? -1 : 1;
        const worldPts = pts.map(([px, py]) => [
          pe.center[0] + (px - rc[0]) * pe.pxScale * sx,
          pe.center[1] - (py - rc[1]) * pe.pxScale,
        ]);
        emitStrandBundle(pi, worldPts, Math.max(6, Math.round(count * 0.8)), spread, light, !!cool, !!front);
      }
    }

    // Add procedural CURLS swirling around every peony
    for (let pi = 0; pi < peonies.length; pi++) {
      const pe = peonies[pi];
      const radPx = pe.sizeWorld / pe.pxScale;
      for (let cIdx = 0; cIdx < CURLS; cIdx++) {
        const angle = TAU * (cIdx + rng.uniform(0, 1)) / CURLS;
        const spin = rng.random() < 0.5 ? -1 : 1;
        let px = radPx * rng.uniform(0.62, 0.98) * Math.cos(angle);
        let py = radPx * rng.uniform(0.62, 0.98) * 0.88 * Math.sin(angle);
        let heading = angle + spin * rng.uniform(0.5, 1.2);
        const bend = rng.uniform(1.2, 3.4);
        const wave = rng.uniform(0, TAU);
        const length = radPx * rng.uniform(0.55, 1.25);
        const pts = [[pe.center[0] + px * pe.pxScale, pe.center[1] - py * pe.pxScale]];
        for (let step = 0; step < 9; step++) {
          heading += spin * bend * (0.16 + 0.28 * ((step / 9) ** 2)) + 0.35 * Math.sin(0.9 * step + wave);
          px += (length / 9) * Math.cos(heading);
          py += (length / 9) * Math.sin(heading);
          pts.push([pe.center[0] + px * pe.pxScale, pe.center[1] - py * pe.pxScale]);
        }
        const spread = CURL_SPREAD * rng.uniform(0.6, 1.6);
        const light = CURL_LIGHT * rng.uniform(0.5, 1.2);
        const cool = rng.random() < 0.35;
        const front = rng.random() < 0.6;
        emitStrandBundle(pi, pts, CURL_STRANDS, spread, light, cool, front);
      }
    }

    const threads = {
      pos: concatTyped(thPosList, Float32Array),
      param: concatTyped(thParamList, Float32Array),
      meta: concatTyped(thMetaList, Float32Array),
      count: 0,
    };
    threads.count = threads.pos.length / 2;

    // Sparkles around the 3 peonies
    const sparkles = [];
    for (let i = 0; i < 66; i++) {
      const pi = i % peonies.length;
      const pe = peonies[pi];
      const ang = rng.uniform(0, TAU);
      const far = rng.uniform(0.35, 1.38) * pe.sizeWorld;
      sparkles.push({
        peonyIdx: pi,
        x: pe.center[0] + far * Math.cos(ang),
        y: pe.center[1] + far * 0.9 * Math.sin(ang),
        phase: rng.uniform(0, TAU),
        speed: rng.uniform(1.5, 3.2),
      });
    }

    return {
      peonies,
      greenery,
      threads,
      sparkles,
      curveSteps: PEONY_CURVE_STEPS,
      layerCount: PETAL_LAYERS.length,
    };
  }

  window.PeoniesModule = {
    buildPeonyCornerScene,
    computePeonyCurves,
  };
})();
