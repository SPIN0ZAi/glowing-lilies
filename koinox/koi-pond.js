/**
 * Rainy Koi Pond — "A rainy koi pond, a sleeping cat and a firefly, drawn with text characters."
 * WebGL2 character-cell glyph shader port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/koi-pond
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-koi-pond",
    name: "Rainy Koi Pond",
    subtitle: "Lantern pond, 5 koi, sleeping cat & firefly in glyphs (by koinox)",
    icon: "lotus",
    uiPalette: "gold",
    eyebrow: "Rain at dusk over a lantern-lit garden",
    defaultQuestion: "{name}… five koi, warm lanterns, and a sleepy cat are waiting in the rain. Step onto the wooden deck?",
    okayLabel: "Visit the pond",
    noLines: [
      "(Even the firefly is waiting by the lantern!)",
      "(The sleeping cat blinked—say yes!)",
      "(Click the glowing button to watch the koi swim)",
      "(Warm tea and gentle rain are waiting)",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(viewportW * dpr));
    const h = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = w;
    canvas.height = h;

    // 16-glyph density ramp atlas (8x16 cells)
    const glyphCv = document.createElement("canvas");
    const ramp = " .,:;~+*oO#@%&WM";
    glyphCv.width = ramp.length * 16;
    glyphCv.height = 16;
    const gCtx = glyphCv.getContext("2d");
    gCtx.fillStyle = "#000";
    gCtx.fillRect(0, 0, glyphCv.width, 16);
    gCtx.fillStyle = "#fff";
    gCtx.font = '700 13px "JetBrains Mono", monospace';
    gCtx.textBaseline = "middle";
    gCtx.textAlign = "center";
    for (let i = 0; i < ramp.length; i++) {
      gCtx.fillText(ramp[i], i * 16 + 8, 8);
    }

    const VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() { vec2 p = POS[gl_VertexID]; vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

    const FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uNameTex;
uniform sampler2D uGlyphAtlas;
uniform float uTime;
uniform float uAspect;
uniform float uHueShift;
out vec4 outFrag;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  // 8x8 character cell grid
  vec2 cellCount = vec2(floor(135.0 * uAspect / 0.5625), 240.0);
  vec2 cell = floor(vUv * cellCount);
  vec2 cellFrac = fract(vUv * cellCount);
  vec2 uv = (cell + 0.5) / cellCount;

  float loop = mod(uTime, 17.78);
  float rain = smoothstep(0.4, 4.0, loop) * (1.0 - smoothstep(9.5, 12.0, loop));
  float xOff = uAspect >= 1.15 ? -0.18 : 0.0;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) - vec2(xOff, 0.0);

  // Dark mossy pond water
  vec3 col = mix(vec3(0.03, 0.08, 0.07), vec3(0.06, 0.14, 0.10), 0.5 + 0.5 * sin(p.x * 5.0 + p.y * 4.0));

  // River pebbles on pond floor
  float pebbles = sin(p.x * 26.0) * cos(p.y * 28.0);
  col += vec3(0.04, 0.06, 0.05) * smoothstep(0.3, 0.9, pebbles);

  // 5 Swimming Koi fish
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float ang = uTime * (0.42 + fk * 0.08) + fk * 1.25;
    vec2 center = vec2(0.24 * cos(ang), 0.18 * sin(ang * 1.3 + fk)) + vec2(0.0, 0.06);
    vec2 dir = normalize(vec2(-0.24 * sin(ang), 0.18 * 1.3 * cos(ang * 1.3 + fk)));
    vec2 q = p - center;
    float along = dot(q, dir);
    float side = dot(q, vec2(-dir.y, dir.x)) + 0.012 * sin(along * 35.0 - uTime * 7.0);
    float len = 0.11 - fk * 0.008;
    float wid = 0.024 * sin(clamp((along + len * 0.5) / len, 0.0, 1.0) * 3.14159);
    if (along > -len * 0.5 && along < len * 0.5 && abs(side) < wid) {
      vec3 koiCol = mod(fk, 3.0) < 0.5 ? vec3(1.0, 0.45, 0.16) : (mod(fk, 3.0) < 1.5 ? vec3(1.0, 0.85, 0.35) : vec3(0.95, 0.96, 0.98));
      col = mix(col, shiftHue(koiCol, uHueShift), 0.92);
    }
  }

  // Warm paper lanterns & water reflections
  vec2 lan[3];
  lan[0] = vec2(-0.22, 0.24);
  lan[1] = vec2(0.06, 0.28);
  lan[2] = vec2(0.24, 0.18);
  for (int i = 0; i < 3; i++) {
    float d = length(p - lan[i]);
    col += vec3(1.0, 0.70, 0.24) * (exp(-d * 18.0) * 0.85 + exp(-abs(p.x - lan[i].x) * 34.0) * step(p.y, lan[i].y) * 0.28);
  }

  // Expanding concentric rain ripples
  for (int r = 0; r < 5; r++) {
    float fr = float(r);
    float age = fract(uTime * 0.55 + fr * 0.21);
    vec2 rPos = vec2(sin(fr * 12.3) * 0.28, cos(fr * 7.1) * 0.20 + 0.08);
    float ring = exp(-abs(length(p - rPos) - age * 0.12) * 85.0) * (1.0 - age) * (0.25 + 0.75 * rain);
    col += vec3(0.55, 0.82, 0.78) * ring * 0.65;
  }

  // Wooden deck at bottom + sleeping ginger cat (ears, body, head) + teacup
  if (uv.y < 0.22) {
    col = vec3(0.18, 0.09, 0.05) * (0.85 + 0.15 * sin(uv.y * 140.0));
    vec2 catP = p - vec2(0.14, -0.36);
    float body = smoothstep(0.085, 0.065, length(catP * vec2(0.75, 1.3)));
    float head = smoothstep(0.048, 0.035, length(catP - vec2(-0.04, 0.025)));
    float ear1 = smoothstep(0.020, 0.010, length(catP - vec2(-0.065, 0.065)));
    float ear2 = smoothstep(0.020, 0.010, length(catP - vec2(-0.018, 0.068)));
    float catMask = max(max(body, head), max(ear1, ear2));
    col = mix(col, vec3(0.95, 0.58, 0.22), catMask);
    // Teacup
    if (length(p - vec2(0.14, -0.44)) < 0.022) col = vec3(0.75, 0.88, 0.86);
  }

  // Visiting golden firefly
  vec2 ff = vec2(0.14 + 0.18 * sin(uTime * 0.9), -0.22 + 0.26 * sin(uTime * 0.55));
  col += vec3(1.0, 0.92, 0.42) * exp(-length(p - ff) * 28.0) * 1.4;

  // Sample 16-glyph density ramp for authentic ASCII character pond aesthetic
  float lum = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 0.99);
  float gIdx = floor(lum * 15.99);
  float gTex = texture(uGlyphAtlas, vec2((gIdx + cellFrac.x) / 16.0, cellFrac.y)).r;
  vec3 asciiCol = col * (0.35 + 0.85 * gTex);

  vec3 nameCol = texture(uNameTex, vUv).rgb;
  float nameFade = min(1.0, uTime / 1.5) * (0.88 + 0.12 * sin(uTime * 1.4));
  asciiCol += nameCol * nameFade * 0.92;

  outFrag = vec4(clamp(asciiCol, 0.0, 1.0), 1.0);
}`;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    const prog = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const glyphTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, glyphTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphCv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const vao = gl.createVertexArray();
    const uName = gl.getUniformLocation(prog, "uNameTex");
    const uGlyph = gl.getUniformLocation(prog, "uGlyphAtlas");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uAspect = gl.getUniformLocation(prog, "uAspect");
    const uHue = gl.getUniformLocation(prog, "uHueShift");

    function stepFrame(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(uName, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glyphTex);
      gl.uniform1i(uGlyph, 1);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uAspect, w / h);
      gl.uniform1f(uHue, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return { bloomPct: 100, lettersCount: 32400, hudSecondLabel: "glyphs" };
    }

    function destroy() {
      gl.deleteTexture(glyphTex);
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    }

    return { mode: "webgl2-koinox", width: w, height: h, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
