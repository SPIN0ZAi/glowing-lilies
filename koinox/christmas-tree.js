/**
 * Paris Christmas Tree — "A pixel art Christmas tree that grows at a window in Paris."
 * WebGL2 port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/christmas-tree
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-christmas-tree",
    name: "Paris Christmas Tree",
    subtitle: "Pixel-art Paris window, growing fir & midnight fireworks (by koinox)",
    icon: "sparkles",
    uiPalette: "gold",
    eyebrow: "Midnight at a window overlooking Paris",
    defaultQuestion: "{name}… ready to watch a glowing Christmas tree grow at a Paris window as the clock strikes twelve?",
    okayLabel: "Light the tree",
    noLines: [
      "(The clock in Paris is almost at midnight!)",
      "(Even the Eiffel Tower is waiting for you)",
      "(Click the glowing button to light the star)",
      "(Warm cocoa and fireworks are waiting)",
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
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  // Crisp pixel-art grid (matching 270x480 CELL=4 aesthetic)
  vec2 grid = vec2(floor(270.0 * uAspect / 0.5625), 480.0);
  vec2 uv = (floor(vUv * grid) + 0.5) / grid;
  float loop = mod(uTime, 17.83);
  float grow = smoothstep(0.4, 5.8, loop) * (1.0 - smoothstep(13.8, 17.4, loop));
  float midnight = smoothstep(6.0, 7.2, loop) * (1.0 - smoothstep(13.0, 15.0, loop));

  float x = (uv.x - (uAspect >= 1.15 ? 0.36 : 0.50)) * uAspect;
  float y = uv.y;

  // Deep starry Paris midnight sky
  vec3 col = mix(vec3(0.04, 0.05, 0.14), vec3(0.015, 0.02, 0.06), smoothstep(0.28, 0.95, y));
  float st = hash(floor(uv * grid));
  if (st > 0.992 && y > 0.35) {
    col += vec3(0.85, 0.9, 1.0) * (0.4 + 0.6 * sin(uTime * 3.0 + st * 80.0));
  }

  // Golden midnight willow fireworks behind the tree
  if (midnight > 0.01 && y > 0.30) {
    for (int f = 0; f < 3; f++) {
      float ff = float(f);
      float burstT = fract((loop - 6.0 - ff * 0.65) * 0.38);
      vec2 center = vec2((ff - 1.0) * 0.28, 0.68 + 0.08 * sin(ff * 2.1));
      vec2 d = vec2(x, y) - center;
      float r = length(d);
      float ang = atan(d.y, d.x);
      float rays = pow(0.5 + 0.5 * sin(ang * 26.0 + ff * 5.0), 6.0);
      float trail = exp(-abs(r - burstT * 0.36) * 24.0) * rays * (1.0 - burstT);
      float fall = exp(-abs(d.x) * 32.0) * smoothstep(center.y, center.y - 0.32, y) * burstT * (1.0 - burstT);
      col += vec3(1.0, 0.72, 0.22) * (trail * 1.4 + fall * 0.4) * midnight;
    }
  }

  // Paris skyline + Eiffel Tower silhouette + warm apartment windows
  float roof = 0.30 + 0.02 * step(0.5, fract(x * 7.0));
  float eiffel = step(abs(x + 0.34), 0.055 * pow(clamp(1.0 - (y - 0.30) / 0.40, 0.0, 1.0), 1.7)) * step(0.30, y) * step(y, 0.70);
  if (y < roof || eiffel > 0.5) {
    col = mix(col, vec3(0.05, 0.05, 0.11), 0.92);
    if (y > 0.24 && y < roof - 0.015) {
      float wx = fract(x * 28.0);
      float wy = fract(y * 54.0);
      if (wx > 0.3 && wx < 0.75 && wy > 0.3 && wy < 0.75 && hash(floor(vec2(x * 28.0, y * 54.0))) > 0.35) {
        col = vec3(1.0, 0.78, 0.32);
      }
    }
  }

  // Wooden windowsill & glossy reflection
  float sillY = 0.24;
  if (y < sillY) {
    float ry = sillY + (sillY - y) * 0.85;
    vec3 desk = vec3(0.09, 0.045, 0.04) * (0.65 + 0.35 * sin(uv.y * 180.0));
    float reflTree = step(abs(x), 0.16 * clamp((0.68 - ry) / 0.42, 0.0, 1.0)) * step(sillY, ry) * step(ry, 0.68);
    float shimmer = 0.5 + 0.5 * sin(uv.x * 90.0 + uTime * 2.0);
    col = desk + vec3(0.14, 0.38, 0.20) * reflTree * grow * 0.38 * shimmer;
    if (hash(vec2(floor(x * 80.0), floor(y * 120.0))) > 0.96) col += vec3(0.95, 0.62, 0.25) * grow * 0.4;
  }

  // Pot + growing fir tree
  float pot = step(abs(x), 0.065) * step(sillY, y) * step(y, sillY + 0.065);
  if (pot > 0.5) col = vec3(0.72, 0.16, 0.14);

  float treeTop = sillY + 0.06 + 0.42 * grow;
  float hNorm = clamp((treeTop - y) / max(0.01, treeTop - (sillY + 0.06)), 0.0, 1.0);
  float halfW = 0.17 * pow(hNorm, 0.88) * grow;
  float tier = 1.0 - 0.18 * fract(hNorm * 7.0);
  if (y > sillY + 0.06 && y < treeTop && abs(x) < halfW * tier) {
    float shade = 0.55 + 0.45 * (1.0 - abs(x) / max(0.01, halfW));
    col = vec3(0.08, 0.38, 0.20) * shade;
    // Ornaments & twinkling fairy lights
    vec2 cell = floor(vec2(x * 65.0, y * 65.0));
    float rnd = hash(cell);
    if (rnd > 0.91 && grow > 0.45) {
      float tw = 0.5 + 0.5 * sin(uTime * 4.5 + rnd * 60.0);
      vec3 bulb = rnd > 0.96 ? vec3(1.0, 0.25, 0.25) : (rnd > 0.935 ? vec3(1.0, 0.84, 0.28) : vec3(0.45, 0.82, 1.0));
      col = mix(col, shiftHue(bulb, uHueShift), 0.85 * tw);
    }
  }

  // Climbing spiral spark & crowning star
  float spU = clamp((loop - 0.6) / 5.2, 0.0, 1.0);
  vec2 spPos = vec2(0.16 * (1.0 - spU) * sin(spU * 28.0), sillY + 0.06 + 0.42 * spU);
  col += vec3(1.0, 0.88, 0.46) * exp(-length(vec2(x, y) - spPos) * 42.0) * grow;

  float starD = length(vec2(x, y) - vec2(0.0, treeTop + 0.02));
  col += vec3(1.0, 0.92, 0.52) * exp(-starD * 34.0) * (0.35 + 0.85 * midnight) * grow;

  // Window frame silhouette
  if (uv.x < 0.03 || uv.x > 0.97) col = vec3(0.05, 0.03, 0.04);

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

      const loop = t % 17.83;
      const pct = Math.round(Math.min(1, loop / 6.0) * 100);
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
