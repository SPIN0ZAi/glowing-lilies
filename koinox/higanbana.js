/**
 * Higanbana — "until we meet again"
 * Additive WebGL2 fibrous point-cloud red spider lily + 47-language word sphere + blooming field.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/higanbana
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-higanbana",
    name: "Higanbana",
    subtitle: "Red spider lily point-cloud & 47-language sphere (by koinox)",
    icon: "lily",
    uiPalette: "ruby",
    eyebrow: "Looking forward to the day we meet again",
    defaultQuestion: "{name}… until we meet again, may I show you a glowing crimson Higanbana woven from thousands of points?",
    okayLabel: "Let it bloom",
    noLines: [
      "(47 languages are already swirling into a bud)",
      "(The red spider lily refuses to stay hidden)",
      "(Click the ruby button to watch it open)",
      "(Just one click—until we meet again)",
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

    // Build fibrous 3D point cloud:
    // kind 0 = crimson spider lily petals (6 recurved ruffled petals)
    // kind 1 = sweeping stamens & golden anthers
    // kind 2 = emerald-mint stem
    // kind 3 = 47-language floating word sphere + ring burst
    const count = 34000;
    const posData = new Float32Array(count * 4); // x, y, z, kind
    const metaData = new Float32Array(count * 4); // u, v, seed, petalIdx

    let s = 918273;
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    let ptr = 0;
    // 1. 6 Recurved spider lily petals (20,000 fibrous points)
    for (let i = 0; i < 20000; i++) {
      const pi = i % 6;
      const u = Math.pow(rand(), 0.78);
      const v = rand() * 2 - 1;
      posData[ptr * 4] = u;
      posData[ptr * 4 + 1] = v;
      posData[ptr * 4 + 2] = pi;
      posData[ptr * 4 + 3] = 0.0;
      metaData[ptr * 4] = u;
      metaData[ptr * 4 + 1] = v;
      metaData[ptr * 4 + 2] = rand();
      metaData[ptr * 4 + 3] = pi;
      ptr++;
    }
    // 2. 36 sweeping stamens + anthers (5,500 points)
    for (let i = 0; i < 5500; i++) {
      const si = i % 12;
      const u = rand();
      posData[ptr * 4] = u;
      posData[ptr * 4 + 1] = (rand() - 0.5) * 0.04;
      posData[ptr * 4 + 2] = si;
      posData[ptr * 4 + 3] = 1.0;
      metaData[ptr * 4] = u;
      metaData[ptr * 4 + 1] = 0.0;
      metaData[ptr * 4 + 2] = rand();
      metaData[ptr * 4 + 3] = si;
      ptr++;
    }
    // 3. Stem (4,500 points)
    for (let i = 0; i < 4500; i++) {
      const u = rand();
      const ang = rand() * Math.PI * 2;
      posData[ptr * 4] = Math.cos(ang) * 0.016;
      posData[ptr * 4 + 1] = -u * 0.95;
      posData[ptr * 4 + 2] = Math.sin(ang) * 0.016;
      posData[ptr * 4 + 3] = 2.0;
      metaData[ptr * 4] = u;
      metaData[ptr * 4 + 1] = ang;
      metaData[ptr * 4 + 2] = rand();
      metaData[ptr * 4 + 3] = 0.0;
      ptr++;
    }
    // 4. Swirling word sphere & light ring (4,000 points)
    for (let i = 0; i < 4000; i++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(rand() * 2 - 1);
      posData[ptr * 4] = Math.sin(ph) * Math.cos(th);
      posData[ptr * 4 + 1] = Math.cos(ph);
      posData[ptr * 4 + 2] = Math.sin(ph) * Math.sin(th);
      posData[ptr * 4 + 3] = 3.0;
      metaData[ptr * 4] = th;
      metaData[ptr * 4 + 1] = ph;
      metaData[ptr * 4 + 2] = rand();
      metaData[ptr * 4 + 3] = 0.0;
      ptr++;
    }

    const PTS_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aMeta;
uniform float uTime;
uniform float uAspect;
uniform float uDpr;
out vec3 vCol;
out float vAlpha;

void main() {
  float kind = aPos.w;
  float seed = aMeta.z;
  float loop = mod(uTime, 16.4);
  float bloom = smoothstep(2.2, 6.2, loop);
  float ring = smoothstep(9.8, 12.6, loop);

  vec3 p = vec3(0.0);
  if (kind < 0.5) {
    float u = aPos.x;
    float v = aPos.y;
    float pi = aPos.z;
    float phi = pi * 1.0471975 + uTime * 0.14;
    float openAng = mix(0.18, 1.85, bloom);
    float bend = openAng * pow(u, 1.15);
    float ruffle = 0.025 * sin(u * 22.0 + seed * 4.0) * v;
    float rad = 0.03 + 0.34 * sin(bend) + ruffle;
    float yy = 0.14 + 0.34 * cos(bend) - 0.16 * pow(u, 2.2) * bloom;
    float wEnv = sin(u * 3.14159) * 0.034;
    float th = phi + v * wEnv / max(0.08, rad);
    p = vec3(rad * sin(th), yy, rad * cos(th));
    vec3 deep = vec3(0.80, 0.05, 0.13);
    vec3 mid = vec3(1.00, 0.16, 0.26);
    vec3 tip = vec3(1.00, 0.42, 0.55);
    vCol = u < 0.5 ? mix(deep, mid, u * 2.0) : mix(mid, tip, (u - 0.5) * 2.0);
    vAlpha = (0.35 + 0.45 * abs(v)) * smoothstep(0.0, 1.4, loop);
  } else if (kind < 1.5) {
    float u = aPos.x;
    float si = aPos.z;
    float phi = si * 0.5236 + uTime * 0.14;
    float reach = (0.12 + 0.46 * bloom) * u;
    float arcY = 0.14 + 0.42 * pow(u, 0.85) * (0.4 + 0.6 * bloom) - 0.12 * u * u;
    p = vec3(reach * sin(phi), arcY, reach * cos(phi));
    vCol = u > 0.94 ? vec3(1.0, 0.78, 0.36) : vec3(1.0, 0.24, 0.34);
    vAlpha = (u > 0.94 ? 0.95 : 0.48) * smoothstep(0.8, 2.5, loop);
  } else if (kind < 2.5) {
    float rise = smoothstep(0.0, 3.0, loop);
    p = vec3(aPos.x + 0.015 * sin(uTime * 1.1 + aPos.y * 2.0), aPos.y + 0.14 - (1.0 - rise) * 0.5, aPos.z);
    vCol = vec3(0.20, 0.88, 0.62);
    vAlpha = 0.38 * rise;
  } else {
    float sphR = mix(0.62, 0.05, smoothstep(6.8, 10.2, loop)) + ring * 1.45;
    float rot = uTime * 0.35;
    float ca = cos(rot), sa = sin(rot);
    vec3 sp = aPos.xyz * sphR;
    p = vec3(sp.x * ca - sp.z * sa, sp.y + 0.16, sp.x * sa + sp.z * ca);
    vCol = seed > 0.5 ? vec3(0.35, 1.0, 0.78) : vec3(1.0, 0.45, 0.75);
    vAlpha = smoothstep(1.2, 3.5, loop) * (1.0 - smoothstep(12.2, 15.8, loop)) * 0.55;
  }

  float xOff = uAspect >= 1.15 ? -0.22 : 0.0;
  vec2 proj = vec2((p.x) / (1.55 - p.z * 0.35) / uAspect + xOff, (p.y - 0.02) / (1.55 - p.z * 0.35));
  gl_Position = vec4(proj, 0.0, 1.0);
  gl_PointSize = (kind > 2.5 ? 2.6 : 2.1) * uDpr;
}`;

    const PTS_FS = `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
uniform float uHueShift;
out vec4 outFrag;
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float g = exp(-r2 * 3.8);
  vec3 c = shiftHue(vCol, uHueShift);
  outFrag = vec4(c * g * vAlpha, g * vAlpha);
}`;

    const NAME_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() { vec2 p = POS[gl_VertexID]; vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

    const NAME_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uNameTex;
uniform float uTime;
out vec4 outFrag;
void main() {
  vec3 n = texture(uNameTex, vUv).rgb;
  float f = min(1.0, uTime / 1.5) * (0.88 + 0.12 * sin(uTime * 1.4));
  outFrag = vec4(n * f * 0.95, 1.0);
}`;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    function link(vsSrc, fsSrc) {
      const p = gl.createProgram();
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return p;
    }

    const ptsProg = link(PTS_VS, PTS_FS);
    const nameProg = link(NAME_VS, NAME_FS);

    const ptsVAO = gl.createVertexArray();
    gl.bindVertexArray(ptsVAO);
    const b0 = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b0);
    gl.bufferData(gl.ARRAY_BUFFER, posData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const b1 = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b1);
    gl.bufferData(gl.ARRAY_BUFFER, metaData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

    const quadVAO = gl.createVertexArray();
    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const uP = {
      time: gl.getUniformLocation(ptsProg, "uTime"),
      aspect: gl.getUniformLocation(ptsProg, "uAspect"),
      dpr: gl.getUniformLocation(ptsProg, "uDpr"),
      hue: gl.getUniformLocation(ptsProg, "uHueShift"),
    };
    const uN = {
      tex: gl.getUniformLocation(nameProg, "uNameTex"),
      time: gl.getUniformLocation(nameProg, "uTime"),
    };

    function stepFrame(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.015, 0.004, 0.008, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      gl.useProgram(nameProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(uN.tex, 0);
      gl.uniform1f(uN.time, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(ptsProg);
      gl.bindVertexArray(ptsVAO);
      gl.uniform1f(uP.time, t);
      gl.uniform1f(uP.aspect, w / h);
      gl.uniform1f(uP.dpr, dpr);
      gl.uniform1f(uP.hue, hueShift);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);

      const loop = t % 16.4;
      const pct = Math.round(Math.min(1, Math.max(0, (loop - 2.2) / 4.0)) * 100);
      return { bloomPct: pct, lettersCount: count, hudSecondLabel: "points" };
    }

    function destroy() {
      gl.deleteBuffer(b0);
      gl.deleteBuffer(b1);
      gl.deleteVertexArray(ptsVAO);
      gl.deleteVertexArray(quadVAO);
      gl.deleteTexture(nameTex);
      gl.deleteProgram(ptsProg);
      gl.deleteProgram(nameProg);
    }

    return { mode: "webgl2-koinox", width: w, height: h, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
