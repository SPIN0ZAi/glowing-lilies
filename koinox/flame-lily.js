/**
 * Flame Lily Bouquet — "Two sparks weave a pixel-art bouquet that burns back into two sparks."
 * WebGL2 port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/flame-lily
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-flame-lily",
    name: "Flame Lily Bouquet",
    subtitle: "Two sparks weave a pixel-art bouquet & burn into embers (by koinox)",
    icon: "bouquet",
    uiPalette: "gold",
    eyebrow: "Two sparks, one bouquet of fire & light",
    defaultQuestion: "{name}… two sparks are about to weave a glowing pixel-art bouquet for you. Watch them collide?",
    okayLabel: "Ignite the bouquet",
    noLines: [
      "(The sparks are already circling each other!)",
      "(You can't put out this bouquet with that button)",
      "(Click the glowing button to watch them bloom)",
      "(Fire and flowers are waiting for you)",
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
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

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
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

float lilyPetal(vec2 p, float ang, float len, float wid) {
  float ca = cos(ang), sa = sin(ang);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = clamp(q.x / len, 0.0, 1.0);
  float w = wid * sin(pow(t, 0.65) * 3.14159);
  return smoothstep(w + 0.006, w * 0.6, abs(q.y)) * step(0.0, q.x) * step(q.x, len);
}

void main() {
  // 16-bit arcade pixel grid
  vec2 grid = vec2(floor(270.0 * uAspect / 0.5625), 480.0);
  vec2 uv = (floor(vUv * grid) + 0.5) / grid;
  float loop = mod(uTime, 14.82);

  float rise = smoothstep(0.32, 3.6, loop);
  float burn = smoothstep(9.21, 13.4, loop);
  float fadeOut = 1.0 - smoothstep(13.2, 14.6, loop);
  float beat1 = exp(-pow((loop - 7.73) / 0.22, 2.0));
  float beat2 = exp(-pow((loop - 8.47) / 0.22, 2.0));
  float heartbeat = 1.0 + 0.65 * (beat1 + beat2);

  vec2 center = vec2(uAspect >= 1.15 ? -0.22 : 0.0, 0.0);
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) - center;

  vec3 col = vec3(0.015, 0.008, 0.008);

  // Stems & satin ribbon tie
  float stemBundle = smoothstep(0.045, 0.025, abs(p.x - 0.02 * sin(p.y * 6.0))) * step(-0.42, p.y) * step(p.y, -0.02);
  float ribbon = smoothstep(0.018, 0.008, abs(p.y + 0.26)) * step(abs(p.x), 0.055);
  float mask = 0.0;
  vec3 bCol = vec3(0.0);

  if (stemBundle > 0.1) {
    mask = stemBundle;
    bCol = vec3(0.10, 0.44, 0.24) * (0.7 + 0.3 * sin(p.x * 160.0));
  }
  if (ribbon > 0.1) {
    mask = 1.0;
    bCol = vec3(0.82, 0.24, 0.46);
  }

  // Crimson rose beneath hero lily
  vec2 rp = p - vec2(0.0, -0.14);
  float rDist = length(rp);
  if (rDist < 0.09) {
    float sw = sin(atan(rp.y, rp.x) * 3.0 + rDist * 95.0);
    mask = 1.0;
    bCol = mix(vec3(0.55, 0.08, 0.22), vec3(0.95, 0.32, 0.46), 0.5 + 0.5 * sw);
  }

  // Hero Flame Lily (6 vibrant flame-orange petals + golden rim + anthers)
  vec2 lp = p - vec2(0.0, 0.07);
  float heroP = 0.0;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + 0.2 + 0.04 * sin(uTime * 1.3 + float(i));
    heroP = max(heroP, lilyPetal(lp, a, 0.20, 0.058));
  }
  if (heroP > 0.1) {
    mask = 1.0;
    float r = length(lp);
    float edge = smoothstep(0.14, 0.20, r);
    float midrib = exp(-abs(sin(atan(lp.y, lp.x) * 3.0)) * 9.0) * (1.0 - r * 3.5);
    float freckle = step(0.86, hash(floor(lp * 140.0))) * step(r, 0.13);
    bCol = mix(vec3(0.98, 0.28, 0.06), vec3(1.0, 0.88, 0.38), clamp(edge * 0.72 + midrib * 0.55, 0.0, 1.0));
    bCol = mix(bCol, vec3(0.45, 0.05, 0.04), freckle * 0.75);
    bCol *= heartbeat;
  }
  // Upper accent lilies
  for (int j = 0; j < 2; j++) {
    vec2 up = p - vec2(j == 0 ? -0.14 : 0.15, 0.26);
    float subP = 0.0;
    for (int i = 0; i < 5; i++) subP = max(subP, lilyPetal(up, float(i) * 1.256 + float(j), 0.11, 0.034));
    if (subP > 0.1) {
      mask = 1.0;
      bCol = vec3(0.92, 0.26, 0.18);
    }
  }

  // Burn front & spark weaving mask
  float weaveY = -0.45 + 0.90 * rise;
  float woven = step(p.y, weaveY);
  float distFromHero = length(lp);
  float burnWave = burn * 0.85 - distFromHero + 0.06 * vnoise(p * 18.0);
  float alive = woven * (1.0 - smoothstep(0.0, 0.04, burnWave)) * fadeOut;
  float fireEdge = smoothstep(-0.02, 0.01, burnWave) * (1.0 - smoothstep(0.01, 0.07, burnWave)) * step(0.01, burn);

  col += shiftHue(bCol, uHueShift) * mask * alive;
  col += vec3(1.0, 0.58, 0.12) * fireEdge * mask * 2.2;

  // Twin climbing sparks + rising glowing ash
  float spAng = loop * 7.0;
  float rad = 0.20 * (1.0 - rise * 0.7);
  vec2 sp1 = vec2(rad * cos(spAng), weaveY);
  vec2 sp2 = vec2(-rad * cos(spAng), weaveY);
  float sparksVis = (1.0 - smoothstep(3.6, 4.1, loop)) + smoothstep(12.5, 13.8, loop);
  col += vec3(1.0, 0.82, 0.32) * (exp(-length(p - sp1) * 32.0) + exp(-length(p - sp2) * 32.0)) * sparksVis;

  if (hash(floor(uv * grid) + floor(uTime * 12.0)) > 0.975 && burn > 0.05) {
    col += vec3(1.0, 0.45, 0.12) * burn * fadeOut;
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

      const loop = t % 14.82;
      const pct = Math.round(Math.min(1, loop / 3.95) * (1 - Math.max(0, Math.min(1, (loop - 9.2) / 4.2))) * 100);
      return { bloomPct: pct, lettersCount: 129600, hudSecondLabel: "pixels" };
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
