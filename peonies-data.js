/*
 * Clean-Room Procedural Corner Peony & Floral Frame Generator
 * Copyright (c) 2026 Soulaimane Ben Louaret — MIT License
 * Authored cleanly using Fibonacci phyllotaxis tiers and analytical rose-spiral tendrils.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SEED = 29;

  // Procedural 7-tier phyllotaxis parameters generated from normalized layer index t in [0..1]
  // Each entry: [layerRadiusScale, petalCount, openBaseDeg, openTipDeg]
  const PETAL_LAYERS = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const radius = Number((1.0 - 0.92 * t).toFixed(2));
    const count = i === 0 || i === 1 || i === 4 ? 7 : i < 4 ? 8 : i === 5 ? 6 : 4;
    const openLow = Math.round(64 - 58 * Math.pow(t, 0.95));
    const openHigh = Math.round(108 - 126 * Math.pow(t, 1.15));
    return [radius, count, openLow, openHigh];
  });

  const CLOSED_LAYER_ANGLES = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [Math.round(14 - 10 * t), Math.round(24 - 30 * Math.pow(t, 1.45))];
  });

  const CORNER_STYLE_PROFILES = {
    0: PETAL_LAYERS,
    1: PETAL_LAYERS.map(([r, c, l, h], i) => [r, c, Math.round(l * 0.85), Math.round(h * 0.86 - i * 0.5)]),
    2: PETAL_LAYERS.map(([r, c, l, h]) => [r, c, Math.round(l + 4), Math.max(8, Math.round(h * 0.82))]),
    3: PETAL_LAYERS.map(([r, c, l, h]) => [r, c, Math.round(l + 14), Math.max(12, Math.round(h + 8))]),
    4: PETAL_LAYERS.map(([r, c, l, h]) => [r, c, Math.round(l + 3), Math.max(4, Math.round(h * 0.82))]),
  };

  const PEONY_CURVE_STEPS = 24;
  const CURLS = 16;
  const CURL_STRANDS = 10;
  const CURL_SPREAD = 34.0;
  const CURL_LIGHT = 0.80;
  const THREAD_LIGHT = 1.05;
  const THREAD_WAVES = 1.2;
  const THREAD_SWING = 8.0;
  const THREAD_FAN = 1.85;

  const STEM_WIDTH = 0.016;
  const STEM_LIGHT = 1.05;
  const LEAF_LIGHT = 0.98;
  const RISERS = 14;
  const RISER_WIDTH = 0.032;
  const RISER_LIGHT = 1.22;

  const STEM_DARK = [22 / 255, 34 / 255, 16 / 255];
  const STEM_PALE = [144 / 255, 152 / 255, 86 / 255];
  const LEAF_DARK = [18 / 255, 42 / 255, 28 / 255];
  const LEAF_PALE = [132 / 255, 178 / 255, 120 / 255];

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

  function facing(tilt, spin) {
    const normal = normalize3(tilt[0], tilt[1], 1.0);
    const cr = cross3([0.0, 1.0, 0.0], normal);
    const side = normalize3(cr[0], cr[1], cr[2]);
    const up = cross3(normal, side);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    const basis = [side[0], side[1], side[2], up[0], up[1], up[2], normal[0], normal[1], normal[2]];
    const rz = [c, s, 0, -s, c, 0, 0, 0, 1];
    const out = new Float32Array(9);
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        out[r * 3 + col] = rz[r * 3] * basis[col] + rz[r * 3 + 1] * basis[3 + col] + rz[r * 3 + 2] * basis[6 + col];
      }
    }
    return out;
  }

  function spline2D(points, count) {
    const n = points.length;
    const padded = [[2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]], ...points,
      [2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]]];
    const out = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      const place = clamp(t, 0, 1) * (n - 1);
      const idx = Math.min(Math.floor(place), n - 2);
      const f = place - idx;
      const f2 = f * f;
      const f3 = f2 * f;
      const a = padded[idx], b = padded[idx + 1], c = padded[idx + 2], d = padded[idx + 3];
      out[i * 2] = 0.5 * (2 * b[0] + (c[0] - a[0]) * f + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * f2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * f3);
      out[i * 2 + 1] = 0.5 * (2 * b[1] + (c[1] - a[1]) * f + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * f2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * f3);
    }
    return out;
  }

  function evenPath2D(points, step) {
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

  function normals2D(path) {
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
    const aP0 = new Float32Array(totalVerts * 4);
    const aP1 = new Float32Array(totalVerts * 4);
    const aP2 = new Float32Array(totalVerts * 4);
    const aP3 = new Float32Array(totalVerts * 4);
    const indices = new Uint32Array(totalIndices);

    let vCursor = 0;
    let iCursor = 0;
    const GOLDEN_ANGLE = 2.399963229728653;

    for (let L = 0; L < PETAL_LAYERS.length; L++) {
      const [layer, count] = PETAL_LAYERS[L];
      for (let p = 0; p < count; p++) {
        const around = TAU * (p / count) + L * GOLDEN_ANGLE * 0.5;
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

  function buildPeonyCornerScene(aspect) {
    const worldSpanY = Math.max(1.82, 1.72 / aspect);
    const worldSpanX = worldSpanY * aspect;
    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;

    const scaleBoost = clamp(aspect / 1.778, aspect < 0.85 ? 0.72 : 0.58, 1.08);
    const mobileScale = aspect < 0.85 ? 0.76 : (aspect < 1.2 ? 0.84 : 1.0);
    const liftY = aspect < 1.2 ? 0.86 : 1.0;

    // Corner cluster: 1 lower-left blossom + 2 tiered lower-right blossoms
    const specs = [
      {
        id: 0,
        mirrorX: true,
        center: [-Math.min(halfX * 0.66, 1.04 * scaleBoost), -halfY + 0.39 * liftY],
        sizeWorld: 0.256 * mobileScale,
        tilt: [0.34, -0.46],
        spin: 1.85,
        lean: 0.022,
        swirl: 6.18,
        glow: 0.055,
        delay: 0.20,
        stemRoot: [-Math.min(halfX * 0.74, 1.18 * scaleBoost), -halfY - 0.08],
      },
      {
        id: 1,
        mirrorX: false,
        center: [Math.min(halfX * 0.74, 1.18 * scaleBoost), -halfY + 0.57 * liftY],
        sizeWorld: 0.250 * mobileScale,
        tilt: [-0.14, -0.56],
        spin: 0.50,
        lean: -0.025,
        swirl: 4.52,
        glow: 0.055,
        delay: 0.00,
        stemRoot: [Math.min(halfX * 0.78, 1.24 * scaleBoost), -halfY - 0.08],
      },
      {
        id: 2,
        mirrorX: false,
        center: [Math.min(halfX * 0.54, 0.86 * scaleBoost), -halfY + 0.31 * liftY],
        sizeWorld: 0.224 * (aspect < 0.85 ? 0.74 : (aspect < 1.2 ? 0.82 : 1.0)),
        tilt: [-0.18, -0.22],
        spin: 3.60,
        lean: 0.005,
        swirl: 1.72,
        glow: 0.080,
        delay: 0.55,
        stemRoot: [Math.min(halfX * 0.67, 1.06 * scaleBoost), -halfY - 0.08],
      },
    ];

    const rng = makeRng(SEED + 5);
    const peonies = specs.map((sp, i) => ({
      ...sp,
      facingMat: facing(sp.tilt, sp.spin),
      mesh: buildPeonyMesh(SEED * 97 + i * 31 + 11),
      pxScale: sp.sizeWorld / 194.0,
    }));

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
      const cx = pe.center[0];
      const cy = pe.center[1];
      const midX = (rx + cx) * 0.5 + (cx > 0 ? 0.04 : -0.04) * pe.sizeWorld;
      const midY = (ry + cy) * 0.5;
      const stemPts = [[rx, ry], [midX, midY], [cx, cy - 0.02 * pe.sizeWorld]];
      const path = evenPath2D(stemPts, sPtStep);
      stemPaths.push({ path, peonyIdx: pi });
      const n = path.length / 2;
      const nrm = normals2D(path);
      const sw = Math.max(5, Math.round(STEM_WIDTH / sPtStep));
      const pCount = n * sw;
      const gPos = new Float32Array(pCount * 2);
      const gCol = new Float32Array(pCount * 3);
      const gGrw = new Float32Array(pCount);
      const gOwn = new Float32Array(pCount);
      const scale = sPtStep * (STEM_WIDTH / sw);

      let cursor = 0;
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1);
        for (let k = 0; k < sw; k++) {
          const across = -1 + (2 * k) / Math.max(1, sw - 1);
          const off = 0.5 * STEM_WIDTH * across * (1.1 - 0.25 * u);
          gPos[cursor * 2] = path[i * 2] + nrm[i * 2] * off;
          gPos[cursor * 2 + 1] = path[i * 2 + 1] + nrm[i * 2 + 1] * off;
          const ridge = Math.exp(-((across / 0.35) ** 2));
          const col = mix3(STEM_DARK, STEM_PALE, 0.3 + 0.6 * ridge);
          const str = STEM_LIGHT * (0.4 + 0.7 * ridge) * smoothstep(1.0, 0.9, u) * scale;
          gCol[cursor * 3] = col[0] * str;
          gCol[cursor * 3 + 1] = col[1] * str;
          gCol[cursor * 3 + 2] = col[2] * str;
          gGrw[cursor] = u;
          gOwn[cursor] = pi;
          cursor++;
        }
      }
      greenPosList.push(gPos);
      greenColList.push(gCol);
      greenGrowList.push(gGrw);
      greenOwnerList.push(gOwn);

      // Pair of corner leaves along each rising stem
      const leafBranches = [
        [0.40, -1, 0.75 * pe.sizeWorld, 0.28 * pe.sizeWorld],
        [0.64, 1, 0.68 * pe.sizeWorld, 0.24 * pe.sizeWorld],
      ];
      for (const [uPos, sideSign, lx, ly] of leafBranches) {
        const idx = Math.min(n - 1, Math.floor(uPos * (n - 1)));
        const bx = path[idx * 2];
        const by = path[idx * 2 + 1];
        const dirSign = pe.mirrorX ? -sideSign : sideSign;
        const leafPath = evenPath2D([
          [bx, by],
          [bx + dirSign * lx * 0.45, by + ly * 0.55],
          [bx + dirSign * lx * 0.90, by + ly * 0.85],
          [bx + dirSign * lx, by + ly * 0.70],
        ], sPtStep);
        const ln = leafPath.length / 2;
        const lnrm = normals2D(leafPath);
        const leafW = 0.24 * pe.sizeWorld;
        const lw = Math.max(8, Math.round((leafW * 0.9) / sPtStep));
        const lPos = new Float32Array(ln * lw * 2);
        const lCol = new Float32Array(ln * lw * 3);
        const lGrw = new Float32Array(ln * lw);
        const lOwn = new Float32Array(ln * lw);

        let lc = 0;
        for (let i = 0; i < ln; i++) {
          const s = i / Math.max(1, ln - 1);
          const halfW = 0.5 * leafW * Math.sin(Math.PI * Math.pow(s, 0.75));
          const lScale = sPtStep * ((leafW * 0.85) / Math.max(1, lw));
          for (let k = 0; k < lw; k++) {
            const v = -1 + (2 * k) / Math.max(1, lw - 1);
            const off = v * halfW;
            lPos[lc * 2] = leafPath[i * 2] + lnrm[i * 2] * off;
            lPos[lc * 2 + 1] = leafPath[i * 2 + 1] + lnrm[i * 2 + 1] * off;
            const vein = Math.exp(-(((v - 0.0) / 0.16) ** 2)) + 0.45 * Math.pow(0.5 + 0.5 * Math.cos(14 * s - 4 * Math.abs(v)), 6);
            const rim = smoothstep(0.75, 1.0, Math.abs(v));
            const col = mix3(LEAF_DARK, LEAF_PALE, clamp(0.32 + 0.48 * vein + 0.65 * rim, 0, 1));
            const str = LEAF_LIGHT * (0.35 + 0.55 * vein + 0.95 * rim) * lScale * smoothstep(0, 0.08, s) * smoothstep(1, 0.92, s);
            lCol[lc * 3] = col[0] * str;
            lCol[lc * 3 + 1] = col[1] * str;
            lCol[lc * 3 + 2] = col[2] * str;
            lGrw[lc] = uPos;
            lOwn[lc] = pi;
            lc++;
          }
        }
        greenPosList.push(lPos);
        greenColList.push(lCol);
        greenGrowList.push(lGrw);
        greenOwnerList.push(lOwn);
      }
    }

    function concatTyped(list, Ctor) {
      let total = 0;
      for (const a of list) total += a.length;
      const out = new Ctor(total);
      let off = 0;
      for (const a of list) { out.set(a, off); off += a.length; }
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

    const thPosList = [];
    const thParamList = [];
    const thMetaList = [];

    // 1. Stem risers rising gracefully behind each corner flower
    for (const { path, peonyIdx } of stemPaths) {
      const n = path.length / 2;
      const nrm = normals2D(path);
      for (let r = 0; r < RISERS; r++) {
        const freq = rng.uniform(1.5, 3.4);
        const ph = rng.random();
        const wid = RISER_WIDTH * rng.uniform(0.35, 1.0);
        const rLight = RISER_LIGHT * rng.uniform(0.25, 1.0);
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
          const str = rLight * (0.55 + 0.45 * Math.cos(ang)) * smoothstep(1.0, 0.96, u) * 0.23;
          param[i * 4] = u;
          param[i * 4 + 1] = str * 1.45;
          param[i * 4 + 2] = 0.0;
          param[i * 4 + 3] = 0.0;
          meta[i * 4] = peonyIdx;
          meta[i * 4 + 1] = risePh;
          meta[i * 4 + 2] = u;
          meta[i * 4 + 3] = 1.0;
        }
        thPosList.push(pos);
        thParamList.push(param);
        thMetaList.push(meta);
      }
    }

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
        const bright = k % 5 === 0 ? 1.45 : rng.uniform(0.28, 0.85);
        const offset = wave + 0.12 * spot;

        const pos = new Float32Array(n * 2);
        const param = new Float32Array(n * 4);
        const meta = new Float32Array(n * 4);

        for (let i = 0; i < n; i++) {
          const u = i / Math.max(1, n - 1);
          const opened = (0.18 + 0.82 * smoothstep(0.05, 0.8, u)) * Math.cos(lean + Math.PI * twist * u + 0.5 * spot);
          const stray = 0.14 * Math.sin(TAU * strayFreq * u + strayPh);
          const fade = smoothstep(first, first + 0.14, u) * smoothstep(last, last - 0.28, u);
          const swing = (THREAD_SWING * pe.pxScale) * (0.25 + 0.75 * u) * Math.sin(TAU * (THREAD_WAVES * u + offset + 0.27));
          const off = 0.5 * sBase * (spot * opened + stray) + swing;

          pos[i * 2] = path[i * 2] + nrm[i * 2] * off;
          pos[i * 2 + 1] = path[i * 2 + 1] + nrm[i * 2 + 1] * off;

          param[i * 4] = u;
          param[i * 4 + 1] = THREAD_LIGHT * light * bright * fade * 0.64;
          param[i * 4 + 2] = cool ? 1.0 : 0.0;
          param[i * 4 + 3] = front ? 1.0 : 0.0;

          meta[i * 4] = peIdx;
          meta[i * 4 + 1] = offset;
          meta[i * 4 + 2] = 0.55 + 0.45 * u;
          meta[i * 4 + 3] = 0.0;
        }
        thPosList.push(pos);
        thParamList.push(param);
        thMetaList.push(meta);
      }
    }

    // 2. Clean-room parametric sweeping silk halos & logarithmic swirl tendrils per peony
    for (let pi = 0; pi < peonies.length; pi++) {
      const pe = peonies[pi];
      const radPx = pe.sizeWorld / pe.pxScale;

      // Sweeping scalloped botanical silk arcs embracing each peony crown
      const arcCount = 8;
      for (let a = 0; a < arcCount; a++) {
        const theta0 = TAU * (a / arcCount) + pe.swirl * 0.25;
        const arcSpan = rng.uniform(1.15, 1.85);
        const dir = a % 2 === 0 ? 1 : -1;
        const pts = [];
        for (let st = 0; st < 6; st++) {
          const u = st / 5;
          const th = theta0 + dir * arcSpan * u;
          const rr = radPx * (0.62 + 0.46 * Math.sin(Math.PI * u) + 0.14 * Math.sin(3 * th));
          pts.push([pe.center[0] + rr * pe.pxScale * Math.cos(th), pe.center[1] + rr * 0.90 * pe.pxScale * Math.sin(th)]);
        }
        const cool = (a + pi) % 3 === 1;
        const front = a % 4 !== 0;
        emitStrandBundle(pi, pts, 9 + (a % 3) * 2, rng.uniform(18, 32), rng.uniform(0.55, 1.0), cool, front);
      }

      // Logarithmic spiral wisps radiating around the perimeter
      for (let cIdx = 0; cIdx < CURLS; cIdx++) {
        const angle = TAU * ((cIdx + rng.uniform(0, 1)) / CURLS);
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
        emitStrandBundle(pi, pts, CURL_STRANDS, CURL_SPREAD * rng.uniform(0.6, 1.5), CURL_LIGHT * rng.uniform(0.5, 1.2), rng.random() < 0.35, rng.random() < 0.6);
      }
    }

    const threads = {
      pos: concatTyped(thPosList, Float32Array),
      param: concatTyped(thParamList, Float32Array),
      meta: concatTyped(thMetaList, Float32Array),
      count: 0,
    };
    threads.count = threads.pos.length / 2;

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
