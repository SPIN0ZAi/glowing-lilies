/**
 * Two Worlds — "Two Earths drift together and start again as one spiral."
 * WebGL2 pixel-art shader port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/two-worlds
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-two-worlds",
    name: "Two Worlds",
    subtitle: "Inverted sky mountain, sunset water & cosmic spiral (by koinox)",
    icon: "sparkles",
    uiPalette: "gold",
    eyebrow: "Where two worlds meet at the horizon",
    defaultQuestion: "{name}… two worlds are drifting together until their peaks touch in golden light. Watch them meet?",
    okayLabel: "Bring them together",
    noLines: [
      "(Gravity is already pulling the two worlds closer!)",
      "(The horizon light only opens when you say yes)",
      "(Click the glowing button to watch the peaks meet)",
      "(Two worlds, one spiral—just one click)",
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

    const VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() { vec2 p = POS[gl_VertexID]; vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

    const FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uNameTex;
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
float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1) + 0.15 * vnoise(p * 4.2); }
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  vec2 grid = vec2(floor(270.0 * uAspect / 0.5625), 480.0);
  vec2 uv = (floor(vUv * grid) + 0.5) / grid;
  float loop = mod(uTime, 16.0);

  // Phases: 0..2.4 planet approach, 2.4..9.0 inverted mountain kiss + sunset harbor, 9.0..16.0 spiral core
  float groundIn = smoothstep(1.6, 2.6, loop) * (1.0 - smoothstep(9.2, 10.8, loop));
  float spiralOn = 1.0 - groundIn;

  float xOff = uAspect >= 1.15 ? -0.18 : 0.0;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) - vec2(xOff, 0.0);

  // Sunset harbor + inverted mountain reflection
  vec3 col = mix(vec3(0.28, 0.12, 0.32), vec3(0.95, 0.62, 0.34), smoothstep(0.9, 0.35, uv.y));
  float sunY = 0.52;
  float sunD = length(p - vec2(0.0, sunY - 0.5));
  col += vec3(1.0, 0.92, 0.60) * exp(-sunD * 8.0);

  // Lower snow-capped mountain + city skyline + water reflection
  float waterY = 0.35;
  float mtnLow = waterY + 0.16 * exp(-pow(p.x / 0.28, 2.0)) * (0.7 + 0.3 * fbm(vec2(p.x * 9.0, 1.0)));
  if (uv.y >= waterY && uv.y < mtnLow) {
    float snow = smoothstep(waterY + 0.07, mtnLow, uv.y);
    col = mix(vec3(0.22, 0.14, 0.26), vec3(1.0, 0.92, 0.80), snow);
  }
  // City silhouette along water edge
  float cityH = waterY + 0.07 * step(0.18, abs(p.x)) * hash(vec2(floor(p.x * 45.0), 1.0));
  if (uv.y >= waterY && uv.y < cityH) {
    col = vec3(0.10, 0.07, 0.18);
    if (hash(floor(vec2(p.x * 110.0, uv.y * 220.0))) > 0.72) col = vec3(1.0, 0.84, 0.42);
  }
  // Water with golden sun path
  if (uv.y < waterY) {
    vec3 wCol = mix(vec3(0.08, 0.08, 0.22), vec3(0.18, 0.14, 0.34), uv.y / waterY);
    float rip = sin(uv.y * 220.0 + uTime * 3.0) * 0.015;
    float path = exp(-abs(p.x + rip) * 14.0);
    col = mix(wCol, vec3(1.0, 0.84, 0.46), path * 0.85);
  }
  // Inverted upper sky mountain descending to meet lower peak!
  float descend = smoothstep(2.4, 7.25, loop);
  float mtnTop = 1.0 - (0.30 + 0.17 * descend) * exp(-pow(p.x / 0.30, 2.0)) * (0.75 + 0.25 * fbm(vec2(p.x * 8.0, 4.0)));
  if (uv.y > mtnTop) {
    float snow = smoothstep(mtnTop + 0.16, mtnTop + 0.01, uv.y);
    col = mix(vec3(0.14, 0.36, 0.22), vec3(1.0, 0.90, 0.76), snow);
  }

  // Cosmic swirling two-planet spiral (start & end of seamless loop)
  float r = length(p);
  float ang = atan(p.y, p.x) + r * 6.5 - uTime * 1.4;
  float arm = pow(0.5 + 0.5 * sin(ang * 2.0), 4.0) * exp(-r * 2.6);
  vec3 spCol = mix(vec3(0.02, 0.03, 0.08), vec3(0.24, 0.58, 0.96), arm) + vec3(1.0, 0.84, 0.48) * exp(-r * 7.5);

  col = mix(spCol, col, groundIn);
  col = shiftHue(col, uHueShift * 0.5);

  vec3 nameCol = texture(uNameTex, vUv).rgb;
  float nameFade = min(1.0, uTime / 1.5) * (0.88 + 0.12 * sin(uTime * 1.4));
  col += nameCol * nameFade * 0.92;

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
      gl.uniform1f(uTime, t);
      gl.uniform1f(uAspect, w / h);
      gl.uniform1f(uHue, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const loop = t % 16.0;
      return { bloomPct: Math.round((loop / 16.0) * 100), lettersCount: 600, hudSecondLabel: "plates" };
    }

    function destroy() {
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    }

    return { mode: "webgl2-koinox", width: w, height: h, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
