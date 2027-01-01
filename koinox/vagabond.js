/*
 * Vagabond — WebGL2 faithful port of koinoxlovesentropy/vagabond
 * Copyright (c) 2026 koinoxlovesentropy
 */
(function () {
  "use strict";

  const SCENE_META = {
    id: "koinox-vagabond",
    name: "Vagabond",
    subtitle: "Musashi in ASCII, Dokkōdō kanji & burning washi",
    icon: "sparkles",
    uiPalette: "ruby",
    eyebrow: "written in ink and embers",
    defaultQuestion: "Think lightly of yourself and deeply of the world — walk with me?",
    okayLabel: "I will",
    noLines: [
      "The ink has already dried...",
      "The page is turning to embers...",
      "Even Musashi would say yes.",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  // ---- Timeline & constants from vagabond.py
  const T_END = 16.0;
  const TRACE_START = -3.0, TRACE_SPREAD = 6.6;
  const FILL_START = 3.4, FILL_END = 7.8;
  const SCRAMBLE = 0.42;
  const SUN_T = 6.2, SUN_DUR = 1.6;
  const FLIP_START = 8.1, FLIP_END = 10.9;
  const QUOTE_T = 11.9, SEAL_T = 13.3;

  const CHARS = " .,:;'`\"^~-_=+*/\\|()<>[]{}!?#%@&$ilt1ox";
  const DOKKODO =
    "独行道世々の道をそむく事なし身にたのしみをたくまずよろずに依怙の心なし" +
    "身をあさく思世をふかく思ふ一生の間よくしん思はず我事において後悔をせず" +
    "善悪に他をねたむ心なしいづれの道にもわかれをかなしまず自他共にうらみかこつ心なし" +
    "れんぼの道思ひよるこころなし物毎にすきこのむ事なし私宅においてのぞむ心なし" +
    "身ひとつに美食をこのまず末々代物なる古き道具所持せずわが身にいたり物いみする事なし" +
    "兵具は格別よの道具たしなまず道においては死をいとはず思ふ老身に財宝所領もちゆる心なし" +
    "仏神は貴し仏神をたのまず身を捨ても名利はすてず常に兵法の道をはなれず新免武蔵";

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
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---- Build ASCII & Kanji atlases
  function buildAsciiAtlas(bold, cw, ch) {
    const n = CHARS.length;
    const c = document.createElement("canvas");
    c.width = cw * n;
    c.height = ch;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    ctx.font = `${bold ? "bold " : ""}${Math.round(ch * 0.84)}px Consolas, "Courier New", monospace`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    const glyphs = [];
    for (let i = 0; i < n; i++) {
      ctx.fillText(CHARS[i], i * cw + cw * 0.5, ch * 0.52);
    }
    const img = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let g = 0; g < n; g++) {
      const arr = new Float32Array(cw * ch);
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          arr[y * cw + x] = img[(y * c.width + g * cw + x) * 4] / 255;
        }
      }
      glyphs.push(arr);
    }
    return { canvas: c, glyphs, cw, ch, n };
  }

  function buildKanjiAtlas(tw, ch) {
    const uniq = Array.from(new Set(DOKKODO.split("")));
    const n = uniq.length + 1; // index 0 = empty
    const c = document.createElement("canvas");
    c.width = tw * n;
    c.height = ch;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    ctx.font = `${Math.round(ch * 0.88)}px "Yu Gothic", "Meiryo", "MS Gothic", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (let i = 0; i < uniq.length; i++) {
      ctx.fillText(uniq[i], (i + 1) * tw + tw * 0.5, ch * 0.52);
    }
    return { canvas: c, uniq, n, tw, ch };
  }

  function buildOverlayCanvas(W, H) {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    // Quote at top-center
    const scale = Math.min(W / 540, H / 960);
    const cx = W * 0.5;
    const topY = H * 0.16;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgb(22, 19, 16)";
    ctx.font = `italic ${Math.round(29 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.fillText("Think lightly of yourself", cx, topY);
    ctx.fillText("and deeply of the world.", cx, topY + 35 * scale);
    ctx.fillStyle = "rgb(110, 98, 86)";
    ctx.font = `${Math.round(11 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.fillText("MIYAMOTO MUSASHI  ·  DOKKŌDŌ, 1645", cx, topY + 81 * scale);

    // Vermilion seal 武蔵
    const sn = Math.round(46 * scale);
    const sx = cx + 180 * scale;
    const sy = topY + 85 * scale;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((-3 * Math.PI) / 180);
    ctx.fillStyle = "rgb(182, 40, 32)";
    ctx.fillRect(-sn / 2, -sn / 2, sn, sn);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.font = `bold ${Math.round(19 * scale)}px "Yu Gothic", "Meiryo", sans-serif`;
    ctx.fillText("武", 0, -sn * 0.22);
    ctx.fillText("蔵", 0, sn * 0.22);
    ctx.restore();
    return c;
  }

  // ---- GLSL ES 3.00 Shaders
  const QUAD_VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const SCENE_FS = `#version 300 es
precision highp float;

uniform sampler2D uSourceTex;   // R: ink, G: fig, B: mass
uniform sampler2D uCellA;       // R: finalGlyph, G: litGlyph, B: sunGlyph, A: cglyph
uniform sampler2D uCellB;       // R: tfill, G: ctime, B: sun_t, A: phase
uniform sampler2D uRankTex;     // 14 ranked glyphs packed or 4 top alt glyphs (RGBA)
uniform sampler2D uKanjiIdx;    // R: kanji index / 256, G: tkanji
uniform sampler2D uAtlasReg;
uniform sampler2D uAtlasBold;
uniform sampler2D uKanjiAtlas;

uniform vec2 uRes, uGrid, uCellPx, uImgRectMin, uImgRectSize, uHandsPx;
uniform float uTime, uAtlasN, uKanjiN;

layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oEmis;

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
float sm(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * (3.0 - 2.0 * x);
}
vec3 burnRamp(float T) {
  T = clamp(T, 0.0, 1.0);
  vec3 c0 = vec3(0.0, 0.0, 0.0);
  vec3 c1 = vec3(158.0, 41.0, 10.0) / 255.0;
  vec3 c2 = vec3(239.0, 124.0, 43.0) / 255.0;
  vec3 c3 = vec3(255.0, 166.0, 66.0) / 255.0;
  vec3 c4 = vec3(255.0, 209.0, 115.0) / 255.0;
  if (T < 0.20) return mix(c0, c1, T / 0.20);
  if (T < 0.45) return mix(c1, c2, (T - 0.20) / 0.25);
  if (T < 0.72) return mix(c2, c3, (T - 0.45) / 0.27);
  return mix(c3, c4, (T - 0.72) / 0.28);
}

float sampleGlyph(sampler2D atl, float idx, float nGlyphs, vec2 cellUV) {
  if (idx < 0.5) return 0.0;
  float u = (floor(idx + 0.5) + clamp(cellUV.x, 0.02, 0.98)) / nGlyphs;
  return texture(atl, vec2(u, cellUV.y)).r;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;

  // Source image UV (mapped into portrait/desktop figure rect)
  vec2 imgUV = (px - uImgRectMin) / uImgRectSize;
  bool inImg = imgUV.x >= 0.0 && imgUV.x <= 1.0 && imgUV.y >= 0.0 && imgUV.y <= 1.0;
  vec3 srcMask = inImg ? texture(uSourceTex, imgUV).rgb : vec3(0.0);
  float ink = srcMask.r;
  float fig = srcMask.g;
  float mass = srcMask.b;

  // Fibrous page-flip front spreading from Musashi's hands
  float dh = length(px - uHandsPx) / length(uRes * 0.95);
  float nz = (vnoise(uv * 10.0) - 0.5) * 0.14
           + (vnoise(uv * 34.0) - 0.5) * 0.045
           + (vnoise(uv * 110.0) - 0.5) * 0.016
           + (vnoise(uv * 280.0) - 0.5) * 0.006;
  float dhn = clamp(dh + nz, 0.0, 1.0);
  float tflip = ${FLIP_START.toFixed(2)} + ${(FLIP_END - FLIP_START).toFixed(2)} * pow(max(dhn, 1e-5), 0.8);
  float d = uTime - tflip;
  float fp = uTime > ${(FLIP_START - 0.4).toFixed(2)} ? sm(d / 0.035) : 0.0;
  bool burning = uTime > ${(FLIP_START - 0.4).toFixed(2)} && uTime < ${(FLIP_END + 1.6).toFixed(2)};

  // Backgrounds: dark ink space vs warm fibrous washi paper
  float g1 = vnoise(uv * 55.0) - 0.5;
  float g2 = vnoise(uv * 210.0) - 0.5;
  float fib = vnoise(vec2(uv.x * 24.0, uv.y * 120.0)) - 0.5;
  vec2 vp = (uv - vec2(0.5, 0.55)) / vec2(0.75, 0.70);
  float vig = clamp(1.0 - dot(vp, vp) * 0.55, 0.45, 1.0);

  vec3 DARK = vec3(14.0, 13.0, 12.0) / 255.0;
  vec3 WASHI = vec3(236.0, 229.0, 211.0) / 255.0;
  vec3 ROBE_L = vec3(24.0, 21.0, 18.0) / 255.0;
  vec3 bg_d = DARK * vig * (1.0 + 0.25 * g1);
  vec3 bg_l = WASHI * (vig * 0.25 + 0.75) + (g1 * 6.0 + g2 * 5.0 + fib * 7.0) / 255.0;

  vec3 bg = mix(bg_d, bg_l, fp);
  float robe = clamp(max(mass, ink * 0.92), 0.0, 1.0) * fp;
  bg = mix(bg, ROBE_L, robe);

  // Soft vermilion wash behind sun on page side
  vec2 sunC = uImgRectMin + uImgRectSize * vec2(0.477, 0.28);
  float sunR = uImgRectSize.x * 0.324;
  float rd = length(px - sunC);
  float sunPx = clamp((sunR - rd) / 6.0, 0.0, 1.0) * (1.0 - clamp(fig * 1.4, 0.0, 1.0));
  float sw = sunPx * sm((uTime - ${(FLIP_END - 0.6).toFixed(2)}) / 1.0);
  bg = mix(bg, vec3(230.0, 128.0, 100.0) / 255.0, sw * fp * 0.30);

  // Scorch & toast right behind the burning front
  if (burning && d > 0.0) {
    float pores = clamp((vnoise(uv * 160.0) - 0.3) * 2.2, 0.0, 1.0);
    float ch = exp(-max(d, 0.0) / 0.018) * (0.35 + 0.65 * pores);
    vec3 CHAR = vec3(46.0, 26.0, 14.0) / 255.0;
    bg = mix(bg, CHAR, ch * 0.7);
    float to = exp(-max(d, 0.0) / 0.55) * 0.55;
    vec3 TOAST = vec3(0.93, 0.80, 0.62);
    bg *= 1.0 - to * (1.0 - TOAST);
  }

  // Cell lookup
  vec2 cellPos = px / uCellPx;
  vec2 cellIdx = floor(cellPos);
  vec2 cellUV = fract(cellPos);
  vec2 cellTexUV = (cellIdx + 0.5) / uGrid;
  bool inGrid = cellIdx.x >= 0.0 && cellIdx.x < uGrid.x && cellIdx.y >= 0.0 && cellIdx.y < uGrid.y;

  float g = 0.0, gp = 0.0, A = 0.0, Ap = 0.0;
  int kind = 0;
  if (inGrid) {
    vec4 ca = texture(uCellA, cellTexUV);
    vec4 cb = texture(uCellB, cellTexUV);
    vec4 rk = texture(uRankTex, cellTexUV);
    float finalG = ca.r, litG = ca.g, sunG = ca.b, cglyph = ca.a;
    float tfill = cb.r, ctime = cb.g, sun_t = cb.b, phase = cb.a;

    // 1) Trace glyphs
    float age = uTime - ctime;
    if (age >= 0.0 && uTime < tfill + 0.12 && cglyph > 0.5) {
      g = cglyph;
      if (age < 0.12) {
        int k = int(mod(floor(uTime * 30.0) + phase * 97.0, 4.0));
        g = k == 0 ? rk.r : k == 1 ? rk.g : k == 2 ? rk.b : rk.a;
      }
      float hot = clamp(1.0 - age / 0.35, 0.0, 1.0);
      A = (0.95 + 0.6 * hot) * clamp(1.0 - (uTime - tfill) / 0.12, 0.0, 1.0);
      kind = 1;
    }

    // 2) Fill glyphs (scramble -> lock)
    float u = (uTime - (tfill - ${SCRAMBLE.toFixed(2)})) / ${SCRAMBLE.toFixed(2)};
    if (u > 0.0 && (finalG > 0.5 || litG > 0.5)) {
      if (u < 1.0) {
        int k = int(clamp(floor((1.0 - u) * 4.0), 0.0, 3.0));
        g = k == 0 ? rk.r : k == 1 ? rk.g : k == 2 ? rk.b : rk.a;
        A = 0.35 + 0.45 * u;
        kind = 0;
      } else {
        g = litG;
        A = 1.0 + 0.65 * exp(-((uTime - tfill) / 0.22));
        kind = 0;
        gp = finalG;
        Ap = 1.0 - 0.5 * mass;
      }
    }

    // 3) Vermilion Sun
    if (sunG > 0.5) {
      float us = (uTime - sun_t) / 0.35;
      if (us > 0.0) {
        float rnd = 14.0 + mod(floor(uTime * 24.0) + phase * 89.0, 10.0);
        g = us < 1.0 ? rnd : sunG;
        A = 0.55 + 0.45 * clamp(us, 0.0, 1.0);
        kind = 2;
        gp = g;
        Ap = A;
      }
    }
  }

  float litPx = (kind == 0) ? ((1.0 - ink * 0.85) * clamp(fig * 1.35, 0.0, 1.0)) : 1.0;
  float alphaD = sampleGlyph(uAtlasBold, g, uAtlasN, cellUV) * clamp(A, 0.0, 1.0) * litPx;
  float alphaL = sampleGlyph(uAtlasReg, gp, uAtlasN, cellUV) * clamp(Ap, 0.0, 1.0);
  float alpha = mix(alphaD, alphaL, fp);

  vec3 BONE = vec3(242.0, 236.0, 224.0) / 255.0;
  vec3 TRACE = vec3(236.0, 214.0, 170.0) / 255.0;
  vec3 VERM = vec3(214.0, 58.0, 44.0) / 255.0;
  vec3 SUMI = vec3(22.0, 19.0, 16.0) / 255.0;
  vec3 VERM_L = vec3(182.0, 40.0, 32.0) / 255.0;
  vec3 GLYPH_ON_INK = vec3(118.0, 106.0, 92.0) / 255.0;
  vec3 IGNITE = vec3(255.0, 138.0, 52.0) / 255.0;

  float boost = 1.0 + max(A - 1.0, 0.0);
  vec3 colD = (kind == 0 ? BONE * 1.35 : kind == 1 ? TRACE : VERM) * boost;
  vec3 colL = (kind == 2 ? VERM_L : SUMI);
  float onInk = mass * (kind == 0 ? 1.0 : 0.0);
  colL = mix(colL, GLYPH_ON_INK, onInk);

  if (burning && d < 0.0) {
    float h = exp(min(d, 0.0) / 0.065);
    colD = mix(colD, IGNITE * 1.15, h * 0.9);
  }
  vec3 col = mix(colD, colL, fp);
  vec3 frame = mix(bg, col, alpha);

  // Dokkodo Kanji tiles (2 cells wide) on robe
  if (inGrid && mass > 0.05) {
    vec2 kCellIdx = vec2(floor(cellIdx.x * 0.5), cellIdx.y);
    vec2 kCellUV = vec2(fract(cellPos.x * 0.5), cellUV.y);
    vec2 kTexUV = (vec2(kCellIdx.x * 2.0 + 0.5, kCellIdx.y + 0.5)) / uGrid;
    vec2 kd = texture(uKanjiIdx, kTexUV).rg;
    float kIdx = kd.r;
    float tkanji = kd.g;
    if (kIdx > 0.5) {
      float uk = (uTime - (tkanji - ${SCRAMBLE.toFixed(2)})) / ${SCRAMBLE.toFixed(2)};
      if (uk > 0.0) {
        float kg = kIdx;
        float ka = 0.0;
        if (uk < 1.0) {
          kg = 1.0 + mod(kIdx + floor(uTime * 20.0) + h21(kCellIdx) * 50.0, max(1.0, uKanjiN - 1.0));
          ka = 0.5 * uk;
        } else {
          ka = 1.0 + 0.5 * exp(-((uTime - tkanji) / 0.25));
        }
        float kalpha = sampleGlyph(uKanjiAtlas, kg, uKanjiN, kCellUV) * clamp(ka, 0.0, 1.0) * clamp(mass * 1.3, 0.0, 1.0);
        vec3 KANJI_D = BONE * 0.32 * max(ka, 1.0);
        vec3 KANJI_L = vec3(104.0, 94.0, 80.0) / 255.0;
        vec3 kcol = mix(KANJI_D, KANJI_L, fp);
        frame = mix(frame, kcol, kalpha);
      }
    }
  }

  // Emissive layer: dark-phase glyphs + burning paper ember rim & flame tongues
  vec3 emis = colD * alpha * 0.55 * (1.0 - fp);
  if (burning) {
    float flick = 0.72 + 0.28 * (0.5 + 0.5 * sin(uTime * 6.3)) * (0.8 + 0.2 * sin(uTime * 9.1 + 1.7));
    float bead = 0.45 + 0.85 * pow(max(vnoise(uv * 95.0), 1e-5), 1.5);
    float bw = 0.011 * bead;
    float T = exp(-pow(d / bw, 2.0)) * flick * clamp(bead, 0.6, 1.1);
    vec3 rim = burnRamp(T) * clamp(T * 1.15, 0.0, 1.0);
    vec3 halo = exp(-pow(d / 0.075, 2.0)) * (vec3(150.0, 52.0, 16.0) / 255.0) * 0.20;

    // Rising flame tongues
    float fFade = sm((uTime - ${(FLIP_START + 0.3).toFixed(2)}) / 0.5);
    float tongue = 0.0;
    for (int i = 1; i <= 8; i++) {
      float fi = float(i);
      vec2 upPx = px + vec2(sin(uv.y * 28.0 + uTime * 4.0) * 2.5, fi * 4.0);
      float dhU = length(upPx - uHandsPx) / length(uRes * 0.95);
      float nzU = (vnoise(upPx / uRes * 10.0) - 0.5) * 0.14 + (vnoise(upPx / uRes * 34.0) - 0.5) * 0.045;
      float dU = uTime - (${FLIP_START.toFixed(2)} + ${(FLIP_END - FLIP_START).toFixed(2)} * pow(max(clamp(dhU + nzU, 0.0, 1.0), 1e-5), 0.8));
      float Tq = exp(-pow(dU / (0.011 * 1.3), 2.0)) * flick * fFade;
      tongue += Tq * pow(0.78, fi);
    }
    float tgN = vnoise(vec2(uv.x * 70.0, uv.y * 16.0 + uTime * 1.8));
    tongue *= clamp((tgN - 0.48) * 2.6, 0.0, 1.0) * 0.42;
    vec3 fcol = burnRamp(clamp(tongue * 1.25, 0.0, 0.92)) * clamp(tongue * 2.2, 0.0, 1.0);

    vec3 fire = rim + halo + fcol;
    emis += fire * 0.72;
    frame += fire * 0.62;
  }

  oColor = vec4(clamp(frame, 0.0, 1.0), 1.0);
  oEmis = vec4(clamp(emis, 0.0, 1.5), 1.0);
}`;

  const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(uTex, 0));
  vec3 s = vec3(0.0);
  float w = 0.0;
  for (int i = -10; i <= 10; i++) {
    float fi = float(i);
    float g = exp(-fi * fi / 24.0);
    s += texture(uTex, uv + uDir * fi).rgb * g;
    w += g;
  }
  o = vec4(s / w, 1.0);
}`;

  const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uColor, uBloom, uOverlay, uNameTex;
uniform float uTime, uHasName;
uniform vec2 uRes;
out vec4 o;
float sm(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 flipUV = vec2(uv.x, 1.0 - uv.y);
  vec3 col = texture(uColor, uv).rgb + texture(uBloom, uv).rgb * 0.55;

  // Overlay quote & seal fade in at ending
  float qa = sm((uTime - ${QUOTE_T.toFixed(2)}) / 1.2);
  if (qa > 0.01) {
    vec4 ov = texture(uOverlay, flipUV);
    col = mix(col, ov.rgb, ov.a * qa * 0.92);
  }

  // Recipient name glowing in warm bone/vermilion near upper right/center
  if (uHasName > 0.5) {
    vec2 centered = (flipUV - vec2(0.5, 0.14)) / vec2(0.70, 0.22) + 0.5;
    if (centered.x > 0.0 && centered.x < 1.0 && centered.y > 0.0 && centered.y < 1.0) {
      vec3 nc = texture(uNameTex, centered).rgb;
      float m = smoothstep(0.18, 0.78, max(nc.r, max(nc.g, nc.b)));
      float sh = smoothstep(0.12, 0.65, texture(uNameTex, centered - vec2(0.004, 0.008)).r);
      float fp = sm((uTime - ${FLIP_START.toFixed(2)}) / 2.2);
      vec3 darkCol = vec3(0.95, 0.88, 0.78);
      vec3 pageCol = vec3(0.14, 0.11, 0.09);
      vec3 nameCol = mix(darkCol, pageCol, fp * 0.65);
      col = mix(col, col * 0.3, sh * 0.45 * (1.0 - m));
      col = mix(col, nameCol, m * 0.88);
      col += vec3(0.85, 0.25, 0.18) * m * (1.0 - fp) * 0.15;
    }
  }

  o = vec4(clamp(col, 0.0, 1.0), 1.0);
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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, data);
    return t;
  }
  function createFBO(gl, texList) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const bufs = [];
    for (let i = 0; i < texList.length; i++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texList[i], 0);
      bufs.push(gl.COLOR_ATTACHMENT0 + i);
    }
    gl.drawBuffers(bufs);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return f;
  }

  // ---- Simulation
  function createSimulation(canvas, viewportW, viewportH, nameCanvas) {
    const portrait = viewportW <= viewportH;
    const W = portrait ? 540 : Math.min(1280, Math.round(720 * (viewportW / viewportH)));
    const H = portrait ? Math.min(960, Math.round(540 * (viewportH / viewportW))) : 720;
    canvas.width = W;
    canvas.height = H;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 not supported");
    gl.getExtension("EXT_color_buffer_float");

    const cw = portrait ? 4 : 5;
    const ch = portrait ? 8 : 10;
    const cols = Math.floor(W / cw);
    const rows = Math.floor(H / ch);

    const atlasReg = buildAsciiAtlas(false, cw, ch);
    const atlasBold = buildAsciiAtlas(true, cw, ch);
    const kanjiAtlas = buildKanjiAtlas(cw * 2, ch);

    // 6-circle shape vectors for ASCII glyphs
    const cx6 = [0.28, 0.72, 0.28, 0.72, 0.28, 0.72];
    const cy6 = [0.22, 0.17, 0.52, 0.47, 0.82, 0.77];
    const r6 = 0.32 * cw;
    const masks = [];
    for (let k = 0; k < 6; k++) {
      const m = new Float32Array(cw * ch);
      let sum = 0;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const d = Math.hypot(x + 0.5 - cx6[k] * cw, y + 0.5 - cy6[k] * ch);
          const v = clamp(r6 + 0.5 - d, 0, 1);
          m[y * cw + x] = v;
          sum += v;
        }
      }
      if (sum > 0) for (let i = 0; i < m.length; i++) m[i] /= sum;
      masks.push(m);
    }

    function glyphShapeVecs(glyphs) {
      const vecs = [];
      const colMax = new Float32Array(6).fill(1e-6);
      for (let g = 0; g < glyphs.length; g++) {
        const v = new Float32Array(6);
        for (let k = 0; k < 6; k++) {
          let s = 0;
          for (let i = 0; i < cw * ch; i++) s += glyphs[g][i] * masks[k][i];
          v[k] = s;
          if (s > colMax[k]) colMax[k] = s;
        }
        vecs.push(v);
      }
      for (let g = 0; g < glyphs.length; g++) {
        for (let k = 0; k < 6; k++) vecs[g][k] /= colMax[k];
      }
      return vecs;
    }
    const Creg = glyphShapeVecs(atlasReg.glyphs);
    const Cbold = glyphShapeVecs(atlasBold.glyphs);

    // Figure placement rect inside W x H
    const imgH = portrait ? H : H * 1.12;
    const imgW = imgH * (540 / 960);
    const imgX = (W - imgW) * 0.5;
    const imgY = portrait ? 0 : H - imgH + H * 0.08;
    const eyePx = [imgX + imgW * 0.308, imgY + imgH * 0.556];
    const handsPx = [imgX + imgW * 0.106, imgY + imgH * 0.580];
    const sunPx = [imgX + imgW * 0.477, imgY + imgH * 0.28];
    const sunR = imgW * 0.324;

    const progScene = createProgram(gl, QUAD_VS, SCENE_FS);
    const progBlur = createProgram(gl, QUAD_VS, BLUR_FS);
    const progFinal = createProgram(gl, QUAD_VS, FINAL_FS);
    const emptyVAO = gl.createVertexArray();

    const colorTex = createTex(gl, W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
    const emisTex = createTex(gl, W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
    const fScene = createFBO(gl, [colorTex, emisTex]);

    const bw = Math.max(64, Math.floor(W / 4)), bh = Math.max(64, Math.floor(H / 4));
    const blurTex = [
      createTex(gl, bw, bh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR),
      createTex(gl, bw, bh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR),
    ];
    const fBlur = [createFBO(gl, [blurTex[0]]), createFBO(gl, [blurTex[1]])];

    const texAtlasReg = createTex(gl, atlasReg.canvas.width, atlasReg.canvas.height, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, atlasReg.canvas);
    const texAtlasBold = createTex(gl, atlasBold.canvas.width, atlasBold.canvas.height, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, atlasBold.canvas);
    const texKanjiAtlas = createTex(gl, kanjiAtlas.canvas.width, kanjiAtlas.canvas.height, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, kanjiAtlas.canvas);

    const overlayCanvas = buildOverlayCanvas(W, H);
    const texOverlay = createTex(gl, W, H, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, overlayCanvas);

    let uHasName = 0.0;
    const texName = createTex(gl, 2, 2, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array(16));
    if (nameCanvas && nameCanvas.width > 0 && nameCanvas.height > 0) {
      uHasName = 1.0;
      gl.bindTexture(gl.TEXTURE_2D, texName);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    const texSource = createTex(gl, 2, 2, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array(16));
    const texCellA = createTex(gl, cols, rows, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    const texCellB = createTex(gl, cols, rows, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    const texRank = createTex(gl, cols, rows, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    const texKanjiIdx = createTex(gl, cols, rows, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);

    let destroyed = false;
    let activeCells = 0;

    function buildFieldFromImage(img) {
      const sw = img.width, sh = img.height;
      const c2 = document.createElement("canvas");
      c2.width = sw; c2.height = sh;
      const ctx2 = c2.getContext("2d");
      ctx2.drawImage(img, 0, 0);
      const px = ctx2.getImageData(0, 0, sw, sh).data;

      gl.bindTexture(gl.TEXTURE_2D, texSource);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      const cellA = new Float32Array(cols * rows * 4);
      const cellB = new Float32Array(cols * rows * 4);
      const rankBuf = new Float32Array(cols * rows * 4);
      const kanjiBuf = new Float32Array(cols * rows * 4);

      const rng = mulberry32(11);
      const denseIdx = ["@", "#", "%", "&", "$"].map((chStr) => CHARS.indexOf(chStr));
      const sunRampIdx = " .:-=+*#%@".split("").map((chStr) => CHARS.indexOf(chStr));
      const dashI = CHARS.indexOf("-"), slashI = CHARS.indexOf("/"), pipeI = CHARS.indexOf("|"), bslashI = CHARS.indexOf("\\");

      // Sample source at pixel coordinates
      const sampleSrc = (x, y) => {
        const u = (x - imgX) / imgW;
        const v = (y - imgY) / imgH;
        if (u < 0 || u > 1 || v < 0 || v > 1) return [0, 0, 0];
        const ix = clamp(Math.floor(u * (sw - 1)), 0, sw - 1);
        const iy = clamp(Math.floor(v * (sh - 1)), 0, sh - 1);
        const o = (iy * sw + ix) * 4;
        return [px[o] / 255, px[o + 1] / 255, px[o + 2] / 255];
      };

      const tc = Math.floor(cols / 2);
      const kmask = new Uint8Array(tc * rows);
      const tfillArr = new Float32Array(cols * rows);
      let maxD = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cw, cy = (r + 0.5) * ch;
          const [ink, fig, mass] = sampleSrc(cx, cy);
          const d = Math.hypot(cx - eyePx[0], cy - eyePx[1]);
          if (ink > 0.1 || fig > 0.1) {
            if (d > maxD) maxD = d;
          }
          if (c < tc * 2 && mass > 0.30) {
            kmask[Math.floor(c / 2) * rows + r] = 1;
          }
        }
      }

      // Kanji flow right-to-left, top-to-bottom
      const dokIdx = DOKKODO.split("").map((chStr) => kanjiAtlas.uniq.indexOf(chStr) + 1);
      const kGrid = new Int32Array(tc * rows);
      let kn = 0;
      for (let i = tc - 1; i >= 0; i--) {
        for (let j = 0; j < rows; j++) {
          if (kmask[i * rows + j]) {
            kGrid[i * rows + j] = dokIdx[kn % dokIdx.length];
            kn++;
          }
        }
      }

      let active = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const cx = (c + 0.5) * cw, cy = (r + 0.5) * ch;
          const [inkC, figC, massC] = sampleSrc(cx, cy);
          const isKanji = c < tc * 2 && kmask[Math.floor(c / 2) * rows + r] === 1;

          let finalG = 0, litG = 0;
          let top4 = [0, 0, 0, 0];

          if (!isKanji && (inkC > 0.04 || figC > 0.06)) {
            // Compute 6-circle vectors for ink and lit_px inside cell
            const vInk = new Float32Array(6);
            const vLit = new Float32Array(6);
            let litMean = 0;
            for (let y = 0; y < ch; y++) {
              for (let x = 0; x < cw; x++) {
                const [ink, fig] = sampleSrc(c * cw + x + 0.5, r * ch + y + 0.5);
                const litPx = (1 - ink * 0.85) * clamp(fig * 1.3, 0, 1);
                litMean += litPx;
                const mi = y * cw + x;
                for (let k = 0; k < 6; k++) {
                  vInk[k] += ink * masks[k][mi];
                  vLit[k] += litPx * masks[k][mi];
                }
              }
            }
            litMean /= (cw * ch);

            const matchVec = (V, Clist) => {
              let mx = 1e-6;
              for (let k = 0; k < 6; k++) if (V[k] > mx) mx = V[k];
              if (mx < 0.06) return [0, [0, 0, 0, 0]];
              const Vn = new Float32Array(6);
              for (let k = 0; k < 6; k++) Vn[k] = clamp(Math.pow(V[k] / mx, 1.6) * mx, 0, 1);
              let best = 0, bestD = 1e9;
              const dists = [];
              for (let g = 0; g < Clist.length; g++) {
                let d2 = 0;
                for (let k = 0; k < 6; k++) {
                  const diff = Vn[k] - Clist[g][k];
                  d2 += diff * diff;
                }
                dists.push([d2, g]);
                if (d2 < bestD) { bestD = d2; best = g; }
              }
              dists.sort((a, b) => a[0] - b[0]);
              return [best, [dists[2][1], dists[5][1], dists[9][1], dists[12][1]]];
            };

            const [fG] = matchVec(vInk, Creg);
            const [lG, t4] = matchVec(vLit, Cbold);
            finalG = fG;
            litG = litMean > 0.88 ? denseIdx[Math.floor(rng() * denseIdx.length)] : lG;
            top4 = t4;
            if (finalG > 0 || litG > 0) active++;
          }

          // Edge direction glyph + trace time
          const gx = sampleSrc(cx + 2, cy)[0] - sampleSrc(cx - 2, cy)[0];
          const gy = sampleSrc(cx, cy + 2)[0] - sampleSrc(cx, cy - 2)[0];
          const mag = Math.hypot(gx, gy);
          let cglyph = 0, ctime = 99.0;
          if (mag > 0.12 && figC > 0.05) {
            const deg = ((Math.atan2(-gy, gx) + Math.PI / 2) * 180 / Math.PI + 180) % 180;
            cglyph = deg >= 22.5 && deg < 67.5 ? slashI : deg >= 67.5 && deg < 112.5 ? pipeI : deg >= 112.5 && deg < 157.5 ? bslashI : dashI;
            const dFocus = Math.min(Math.hypot(cx - eyePx[0], cy - eyePx[1]), Math.hypot(cx - handsPx[0], cy - handsPx[1]) * 1.15);
            ctime = TRACE_START + TRACE_SPREAD * Math.pow(clamp(dFocus / maxD, 0, 1), 0.85) + rng() * 0.4;
          }

          // Glyph fill wave time
          const dEye = Math.hypot(cx - eyePx[0], cy - eyePx[1]);
          const warp = (Math.sin(c * 0.15 + r * 0.11) * Math.cos(r * 0.19 - c * 0.08)) * 0.09;
          const dn = clamp(dEye / maxD + warp, 0, 1);
          const tfill = FILL_START + (FILL_END - FILL_START) * Math.pow(dn, 0.95);
          tfillArr[idx] = tfill;

          // Sun disc
          const sd = Math.hypot(cx - sunPx[0], cy - sunPx[1]);
          const ang = Math.atan2(cy - sunPx[1], cx - sunPx[0]);
          const rag = 1 + 0.025 * Math.sin(ang * 7 + 1.3) + 0.015 * Math.sin(ang * 17);
          let sunG = 0, sunT = 99.0;
          if (sd < sunR * rag && figC < 0.35 && finalG === 0 && !isKanji) {
            const streak = 0.5 * Math.sin(r * 0.5) * 0.5 + 0.5 * rng();
            const val = clamp(0.62 + 0.45 * (streak - 0.5) + 0.15 * (1 - sd / sunR), 0.3, 0.98);
            sunG = sunRampIdx[clamp(Math.floor(val * sunRampIdx.length), 2, sunRampIdx.length - 1)];
            sunT = SUN_T + SUN_DUR * Math.pow(sd / sunR, 1.3) + rng() * 0.15;
            active++;
          }

          cellA[idx * 4] = finalG; cellA[idx * 4 + 1] = litG; cellA[idx * 4 + 2] = sunG; cellA[idx * 4 + 3] = cglyph;
          cellB[idx * 4] = tfill; cellB[idx * 4 + 1] = ctime; cellB[idx * 4 + 2] = sunT; cellB[idx * 4 + 3] = rng();
          rankBuf[idx * 4] = top4[0]; rankBuf[idx * 4 + 1] = top4[1]; rankBuf[idx * 4 + 2] = top4[2]; rankBuf[idx * 4 + 3] = top4[3];
        }
      }

      // Upload kanji grid
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const ti = Math.floor(c / 2);
          if (ti < tc && kmask[ti * rows + r]) {
            kanjiBuf[idx * 4] = kGrid[ti * rows + r];
            kanjiBuf[idx * 4 + 1] = tfillArr[idx] + 0.15;
            active++;
          }
        }
      }
      activeCells = active;

      const upload = (tex, data) => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.FLOAT, data);
      };
      upload(texCellA, cellA);
      upload(texCellB, cellB);
      upload(texRank, rankBuf);
      upload(texKanjiIdx, kanjiBuf);
    }

    const srcImg = new Image();
    srcImg.crossOrigin = "anonymous";
    srcImg.onload = () => { if (!destroyed) buildFieldFromImage(srcImg); };
    srcImg.src = "koinox/assets/vagabond/musashi.png";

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

    function stepFrame(tSec) {
      const t = tSec % (T_END + 1.5);
      const uTime = Math.min(t, T_END);

      drawFull(progScene, fScene, W, H, (u) => {
        bindTex(0, texSource, u.uSourceTex);
        bindTex(1, texCellA, u.uCellA);
        bindTex(2, texCellB, u.uCellB);
        bindTex(3, texRank, u.uRankTex);
        bindTex(4, texKanjiIdx, u.uKanjiIdx);
        bindTex(5, texAtlasReg, u.uAtlasReg);
        bindTex(6, texAtlasBold, u.uAtlasBold);
        bindTex(7, texKanjiAtlas, u.uKanjiAtlas);
        gl.uniform2f(u.uRes, W, H);
        gl.uniform2f(u.uGrid, cols, rows);
        gl.uniform2f(u.uCellPx, cw, ch);
        gl.uniform2f(u.uImgRectMin, imgX, imgY);
        gl.uniform2f(u.uImgRectSize, imgW, imgH);
        gl.uniform2f(u.uHandsPx, handsPx[0], handsPx[1]);
        gl.uniform1f(u.uTime, uTime);
        gl.uniform1f(u.uAtlasN, atlasReg.n);
        gl.uniform1f(u.uKanjiN, kanjiAtlas.n);
      });

      drawFull(progBlur, fBlur[0], bw, bh, (u) => {
        bindTex(0, emisTex, u.uTex);
        gl.uniform2f(u.uDir, 1 / bw, 0);
      });
      drawFull(progBlur, fBlur[1], bw, bh, (u) => {
        bindTex(0, blurTex[0], u.uTex);
        gl.uniform2f(u.uDir, 0, 1 / bh);
      });

      drawFull(progFinal, null, W, H, (u) => {
        bindTex(0, colorTex, u.uColor);
        bindTex(1, blurTex[1], u.uBloom);
        bindTex(2, texOverlay, u.uOverlay);
        bindTex(3, texName, u.uNameTex);
        gl.uniform1f(u.uTime, uTime);
        gl.uniform1f(u.uHasName, uHasName);
        gl.uniform2f(u.uRes, W, H);
      });

      return {
        bloomPct: Math.min(100, Math.round((uTime / FLIP_END) * 100)),
        lettersCount: activeCells || cols * rows,
        hudSecondLabel: "kanji & glyphs",
      };
    }

    function destroy() {
      destroyed = true;
      gl.deleteVertexArray(emptyVAO);
      gl.deleteFramebuffer(fScene);
      gl.deleteFramebuffer(fBlur[0]);
      gl.deleteFramebuffer(fBlur[1]);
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
