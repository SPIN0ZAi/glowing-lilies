/**
 * Vagabond Sumi-e — "Musashi in ASCII & Dokkōdō kanji, turning into washi paper and sumi ink."
 * WebGL2 ASCII/Kanji & ember-burn shader port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/vagabond
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-vagabond",
    name: "Vagabond Sumi-e",
    subtitle: "ASCII strokes, Dokkōdō kanji, vermilion sun & washi burn (by koinox)",
    icon: "sparkles",
    uiPalette: "ruby",
    eyebrow: "Think lightly of yourself and deeply of the world",
    defaultQuestion: "{name}… watch glowing ink strokes and Musashi's Dokkōdō kanji burn into warm washi paper?",
    okayLabel: "Unfurl the scroll",
    noLines: [
      "(The vermilion sun is already rising behind the ink)",
      "(The burning ember front won't wait forever)",
      "(Click the glowing button to reveal the scroll)",
      "(Sumi ink and washi paper await)",
    ],
  };

  if (window.ScenesData && window.ScenesData.registerCustomScene) {
    window.ScenesData.registerCustomScene(SCENE_META);
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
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

    // Build Kanji & ASCII glyph atlas (Dokkōdō 1645 characters + directional strokes)
    const dokkodo = "独行道世々の道をそむく事なし身にたのしみをたくまず|/\\-_";
    const atlasCv = document.createElement("canvas");
    atlasCv.width = 512;
    atlasCv.height = 512;
    const aCtx = atlasCv.getContext("2d");
    aCtx.fillStyle = "#000";
    aCtx.fillRect(0, 0, 512, 512);
    aCtx.fillStyle = "#fff";
    aCtx.font = '700 26px "Noto Serif JP", "Yu Mincho", "JetBrains Mono", monospace';
    aCtx.textBaseline = "middle";
    aCtx.textAlign = "center";
    const cols = 16;
    for (let i = 0; i < 64; i++) {
      const ch = dokkodo[i % dokkodo.length];
      aCtx.fillText(ch, (i % cols) * 32 + 16, Math.floor(i / cols) * 32 + 16);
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
uniform sampler2D uKanjiAtlas;
uniform float uTime;
uniform float uAspect;
uniform float uHueShift;
out vec4 outFrag;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
}
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  float loop = mod(uTime, 16.0);
  float sunIn = smoothstep(3.2, 6.2, loop);
  float flip = smoothstep(7.5, 11.4, loop);
  float xOff = uAspect >= 1.15 ? -0.18 : 0.0;
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) - vec2(xOff, 0.0);

  // Silhouette of warrior head + topknot + robe shoulders + praying hands
  float head = smoothstep(0.115, 0.10, length((p - vec2(0.01, 0.09)) * vec2(1.05, 0.88)));
  float knot = smoothstep(0.038, 0.025, length(p - vec2(0.08, 0.19)));
  float robe = smoothstep(0.32, 0.29, length((p - vec2(0.05, -0.28)) * vec2(0.75, 0.62))) * step(p.y, -0.02);
  float hands = smoothstep(0.068, 0.052, length((p - vec2(-0.13, -0.03)) * vec2(1.5, 0.65)));
  float inkMask = max(max(max(head, knot), robe), hands);

  // Vermilion halftone sun behind warrior head
  vec2 sunP = p - vec2(0.02, 0.12);
  float sunR = length(sunP);
  float scan = step(0.35, fract(vUv.y * 110.0));
  float sunMask = smoothstep(0.24, 0.23, sunR) * scan * sunIn * (1.0 - inkMask * 0.85);

  // Kanji & ASCII stroke grid
  vec2 gCell = floor(vUv * vec2(52.0 * uAspect, 52.0));
  vec2 gFrac = fract(vUv * vec2(52.0 * uAspect, 52.0));
  float ci = floor(hash(gCell) * 32.0);
  vec2 kUv = vec2((mod(ci, 16.0) + gFrac.x) / 16.0, (floor(ci / 16.0) + gFrac.y) / 16.0);
  float glyph = texture(uKanjiAtlas, kUv).r;

  // Burning ember front spreading from hands (-0.14, -0.04)
  float front = length(p - vec2(-0.14, -0.04)) + 0.06 * vnoise(p * 14.0);
  float burnPos = flip * 0.95;
  float washiMask = smoothstep(burnPos + 0.02, burnPos - 0.02, front);
  float ember = exp(-abs(front - burnPos) * 55.0) * step(0.02, flip) * (1.0 - step(0.98, flip));

  vec3 darkBg = vec3(0.055, 0.05, 0.045);
  vec3 washiBg = vec3(0.925, 0.898, 0.827);
  vec3 bg = mix(darkBg, washiBg, washiMask);
  vec3 inkCol = mix(vec3(0.95, 0.92, 0.86) * glyph * 0.65, vec3(0.086, 0.075, 0.063) * (0.65 + 0.35 * glyph), washiMask);
  vec3 vermCol = shiftHue(vec3(0.84, 0.22, 0.17), uHueShift);

  vec3 col = mix(bg, inkCol, inkMask);
  col = mix(col, vermCol, sunMask * 0.92);
  col += vec3(1.0, 0.56, 0.22) * ember * 1.8;

  vec3 nameCol = texture(uNameTex, vUv).rgb;
  float nameFade = min(1.0, uTime / 1.5) * (0.88 + 0.12 * sin(uTime * 1.4));
  col += nameCol * nameFade * (1.0 - washiMask * 0.55);

  outFrag = vec4(clamp(col, 0.0, 1.0), 1.0);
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

    const kanjiTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, kanjiTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCv);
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
    const uKanji = gl.getUniformLocation(prog, "uKanjiAtlas");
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
      gl.bindTexture(gl.TEXTURE_2D, kanjiTex);
      gl.uniform1i(uKanji, 1);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uAspect, w / h);
      gl.uniform1f(uHue, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const loop = t % 16.0;
      return { bloomPct: Math.round((loop / 16.0) * 100), lettersCount: 2704, hudSecondLabel: "kanji" };
    }

    function destroy() {
      gl.deleteTexture(kanjiTex);
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    }

    return { mode: "webgl2-koinox", width: w, height: h, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
