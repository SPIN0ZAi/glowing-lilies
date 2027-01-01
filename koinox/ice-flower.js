/**
 * Frozen Lake Ice Flower — "A crystal hits a frozen lake and blooms into an ice flower."
 * WebGL2 port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/ice-flower
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-ice-flower",
    name: "Ice Flower",
    subtitle: "Frozen lake crystal bloom, aurora & cabin light (by koinox)",
    icon: "lotus",
    uiPalette: "ice",
    eyebrow: "Beneath the northern lights on a frozen lake",
    defaultQuestion: "{name}… a crystal is falling onto a midnight frozen lake to bloom into an ice flower. Watch it open?",
    okayLabel: "Bloom in ice",
    noLines: [
      "(The frost cracks are already spreading across the lake)",
      "(The aurora only wakes when you say yes)",
      "(Click the icy button to wake the frozen lake)",
      "(A warm cabin glow awaits in the distance)",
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
float fbm(vec2 p) {
  return 0.55 * vnoise(p) + 0.28 * vnoise(p * 2.03 + 1.4) + 0.17 * vnoise(p * 4.1 + 3.2);
}
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

float shard(vec2 p, float ang, float len, float wid) {
  float ca = cos(ang), sa = sin(ang);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = clamp(q.x / len, 0.0, 1.0);
  float w = wid * sin(pow(t, 0.72) * 3.14159) * (1.1 - 0.3 * t);
  return smoothstep(w + 0.006, w * 0.45, abs(q.y)) * step(0.0, q.x) * step(q.x, len);
}

void main() {
  float loop = mod(uTime, 16.37);
  float open = smoothstep(0.60, 2.2, loop) * (1.0 - smoothstep(10.5, 14.5, loop));
  float auroraOn = smoothstep(4.2, 7.0, loop) * (1.0 - smoothstep(12.8, 15.6, loop));
  float cabinOn = smoothstep(7.2, 8.6, loop) * (1.0 - smoothstep(13.0, 15.2, loop));

  vec2 uv = vUv;
  float lakeY = 0.52;
  float xOff = uAspect >= 1.15 ? -0.20 : 0.0;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  vec2 fp = p - vec2(xOff, -0.04);

  // Arctic night sky + Aurora Borealis curtains + snow-capped mountains + warm cabin
  vec3 sky = mix(vec3(0.03, 0.06, 0.14), vec3(0.01, 0.02, 0.06), smoothstep(lakeY, 1.0, uv.y));
  if (uv.y > lakeY - 0.02) {
    float cur = fbm(vec2(p.x * 2.4 + uTime * 0.05, uv.y * 1.4)) + 0.35 * sin(p.x * 5.0 - uTime * 0.3);
    float band = exp(-pow((uv.y - 0.76 - 0.09 * sin(p.x * 2.5 + uTime * 0.25)) / 0.12, 2.0));
    vec3 aurCol = mix(vec3(0.14, 0.85, 0.62), vec3(0.45, 0.55, 0.98), clamp(cur, 0.0, 1.0));
    sky += aurCol * band * cur * 0.85 * auroraOn;

    // Distant jagged mountains
    float mtnH = lakeY + 0.05 + 0.14 * abs(sin(p.x * 3.1 + 0.7)) * fbm(vec2(p.x * 4.5, 1.2));
    if (uv.y < mtnH) {
      sky = mix(vec3(0.08, 0.14, 0.24), vec3(0.24, 0.34, 0.48), smoothstep(lakeY + 0.03, mtnH, uv.y));
    }

    // Warm glowing distant cabin at horizon
    vec2 cabP = vec2(p.x - xOff, uv.y - (lakeY + 0.012));
    float cabGlow = exp(-length(cabP * vec2(1.0, 1.6)) * 24.0) * cabinOn;
    sky += vec3(1.0, 0.66, 0.24) * cabGlow * 1.4;
    if (abs(cabP.x) < 0.010 && abs(cabP.y) < 0.008) sky = vec3(1.0, 0.85, 0.42) * cabinOn;
  }

  vec3 col = sky;

  // Frozen lake with Voronoi-like glowing cyan frost cracks
  if (uv.y < lakeY) {
    float depth = (lakeY - uv.y) / lakeY;
    vec3 iceBg = mix(vec3(0.05, 0.11, 0.20), vec3(0.02, 0.05, 0.11), depth);
    vec2 iceUV = vec2(fp.x / (0.28 + depth * 1.4), depth * 4.5);
    float crack = abs(sin(iceUV.x * 6.0 + fbm(iceUV * 2.2) * 5.0)) * abs(cos(iceUV.y * 5.0 - fbm(iceUV * 1.8) * 4.0));
    float crackLine = exp(-crack * 22.0) * (0.35 + 0.65 * open);
    col = iceBg + vec3(0.18, 0.72, 0.86) * crackLine * 0.55;
  }

  // Hero faceted Ice Flower + mirror reflection on the frozen lake
  float crystalMask = 0.0;
  float reflMask = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float ang = 0.35 + (fi - 3.0) * 0.42 * open + 0.02 * sin(uTime + fi);
    float len = (0.16 + 0.05 * mod(fi, 2.0)) * (0.35 + 0.65 * open);
    crystalMask = max(crystalMask, shard(fp, ang, len, 0.036));
    vec2 rfp = vec2(fp.x, -fp.y - 0.04);
    reflMask = max(reflMask, shard(rfp, ang, len, 0.036));
  }

  vec3 iceCol = mix(vec3(0.55, 0.82, 1.0), vec3(1.0, 0.86, 0.92), exp(-length(fp) * 9.0));
  iceCol = shiftHue(iceCol, uHueShift);
  col = mix(col, iceCol, crystalMask * 0.88);
  col += iceCol * reflMask * 0.36;
  col += vec3(0.75, 0.92, 1.0) * exp(-length(fp) * 14.0) * 0.55;

  // Soft falling snow crystals
  vec2 sGrid = vec2(uv.x * 54.0 * uAspect, (uv.y + uTime * 0.05) * 54.0);
  vec2 sCell = floor(sGrid);
  vec2 sFrac = fract(sGrid) - 0.5;
  float sf = hash(sCell);
  if (sf > 0.965) {
    float dotGlow = exp(-dot(sFrac, sFrac) * 18.0);
    col += vec3(0.82, 0.94, 1.0) * dotGlow * 0.75;
  }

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

      const loop = t % 16.37;
      const pct = Math.round(Math.min(1, Math.max(0, (loop - 0.6) / 1.6)) * 100);
      return { bloomPct: pct, lettersCount: 336, hudSecondLabel: "crystals" };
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
