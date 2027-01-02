/*
 * WebGL2 Renderer & On-Demand Loader for ascii-magic-art@1.1.0 (MIT License, Copyright (c) 2026 ASCII Magic).
 * Upstream NOTICE exception: pieces/ocean-sunset.js and pieces/starry-ridge.js contain halftone image data
 * under the Unsplash License (not MIT). See THIRD_PARTY_NOTICES.md.
 */
(() => {
  "use strict";

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const motionScale = () => (reduceQuery && reduceQuery.matches ? 0.15 : 1.0);

  const LOCAL_VENDOR_BASE = (() => {
    try {
      return new URL("./vendor/ascii-magic-art/", window.location.href).href;
    } catch (_) {
      return "vendor/ascii-magic-art/";
    }
  })();

  const CDN_BASES = [
    LOCAL_VENDOR_BASE,
    "https://cdn.jsdelivr.net/npm/ascii-magic-art@1.1.0/",
    "https://unpkg.com/ascii-magic-art@1.1.0/",
  ];

  let runtimeCache = null;

  async function loadRuntime() {
    if (runtimeCache) return runtimeCache;
    let lastErr = null;
    for (const base of CDN_BASES) {
      try {
        const [canvasMod, glyphsMod] = await Promise.all([
          import(`${base}runtime/canvas.js`),
          import(`${base}runtime/glyphs.js`),
        ]);
        runtimeCache = { base, canvasMod, glyphsMod };
        return runtimeCache;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Unable to load ascii-magic-art runtime from CDN");
  }

  async function loadPiece(slug) {
    const clean = String(slug || "aurora-curtains").replace(/[^a-z0-9-]/gi, "").toLowerCase();
    const rt = await loadRuntime();
    let lastErr = null;
    for (const base of [rt.base, ...CDN_BASES.filter((b) => b !== rt.base)]) {
      try {
        const mod = await import(`${base}pieces/${clean}.js`);
        if (mod && mod.meta && typeof mod.default === "function") {
          return { mod, rt };
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Could not load piece "${clean}"`);
  }

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  async function createAsciiLibrarySimulation(canvas, viewportW, viewportH, nameCanvas, slug, hueShift = 0, initialStyle = "glow", lookName = "original") {
    const { mod, rt } = await loadPiece(slug);
    const { paint, renderMode, cellAspect, CELL_W, GlyphAtlas } = rt.canvasMod;
    const { withLook } = rt.glyphsMod;

    const meta = mod.meta || { cols: 80, rows: 30, fps: 15, name: slug };
    const lookOpts = {};
    if (lookName && lookName !== "original") {
      lookOpts.look = lookName;
    }
    if (meta.cell === "square" && lookOpts.lift === undefined) {
      lookOpts.lift = false;
    }
    if (meta.dots) {
      for (const k of Object.keys(meta.dots)) {
        if (lookOpts[k] === undefined) lookOpts[k] = meta.dots[k];
      }
    }
    const mode = renderMode(meta, lookOpts);
    const drawFn = mode === "text" ? withLook(mod.default(), meta.palette, lookOpts) : mod.default();

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    // Offscreen canvas to rasterize ascii-magic-art frames at crisp native geometry
    const aspect = cellAspect(meta);
    const cols = Math.max(12, meta.cols || 80);
    const rows = Math.max(8, meta.rows || 24);
    const pxFont = cols > 140 ? 9 : (cols > 95 ? 12 : 15);
    const cw = pxFont * CELL_W;
    const ch = cw * aspect;
    const srcCanvas = document.createElement("canvas");
    const srcW = Math.min(1800, Math.max(360, Math.ceil(cols * cw)));
    const srcH = Math.min(1400, Math.max(240, Math.ceil(rows * ch)));
    srcCanvas.width = srcW;
    srcCanvas.height = srcH;
    const srcCtx = srcCanvas.getContext("2d");
    const atlas = new GlyphAtlas();

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(err + "\n" + src);
      }
      return s;
    }
    function link(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    function makeFBO(w, h) {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      return { fbo, tex, width: w, height: h };
    }

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

    const PREP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPieceTex;
uniform vec2 uOutSize;
uniform vec2 uSrcSize;
uniform int uGlowMode;
uniform float uTime;
uniform float uHueShift;
out vec4 outFrag;

vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  // Fit artwork cleanly in left-center on desktop so recipient name glows in clear right space
  float dstAspect = uOutSize.x / max(1.0, uOutSize.y);
  float srcAspect = uSrcSize.x / max(1.0, uSrcSize.y);
  vec2 boxScale = vec2(0.86, 0.72);
  vec2 center = vec2(0.5, 0.56);
  if (dstAspect >= 1.15) {
    boxScale = vec2(0.56, 0.78);
    center = vec2(0.34, 0.50);
  }

  vec2 rel = (vUv - center) / boxScale;
  float corr = dstAspect / srcAspect;
  if (corr > 1.0) rel.x *= corr; else rel.y /= corr;

  vec2 suv = rel + 0.5;
  if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) {
    outFrag = vec4(0.0);
    return;
  }

  vec4 samp = texture(uPieceTex, suv);
  vec3 c = samp.rgb * samp.a;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));

  // Edge feather so frame borders blend seamlessly into dark void
  float edgeX = smoothstep(0.0, 0.035, suv.x) * smoothstep(1.0, 0.965, suv.x);
  float edgeY = smoothstep(0.0, 0.035, suv.y) * smoothstep(1.0, 0.965, suv.y);
  float mask = edgeX * edgeY;

  if (uGlowMode == 1) {
    c = shiftHue(c, uHueShift);
    float boost = 0.88 + 0.24 * smoothstep(0.15, 0.85, lum) + 0.08 * sin(uTime * 1.6);
    c *= boost * mask;
  } else {
    c = shiftHue(c, uHueShift) * mask;
  }

  outFrag = vec4(c, samp.a * mask);
}`;

    const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uThresh;
out vec4 outFrag;
void main() {
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float fi = float(i);
    float w = exp(-(fi * fi) / 6.2);
    vec3 s = texture(uTex, clamp(vUv + uStep * fi, 0.0, 1.0)).rgb;
    if (uThresh > 0.0) {
      float lum = dot(s, vec3(0.3, 0.59, 0.11));
      s *= smoothstep(uThresh, uThresh + 0.30, lum);
    }
    acc += s * w;
    wSum += w;
  }
  outFrag = vec4(acc / wSum, 1.0);
}`;

    const SPARK_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aStar;
uniform float uTime;
out float vLight;
void main() {
  vec2 pos = aStar.xy;
  pos.y += fract(uTime * 0.02 + aStar.z) * 0.14 - 0.07;
  pos.x += 0.02 * sin(uTime * 0.8 + aStar.w);
  vLight = pow(0.5 + 0.5 * sin(uTime * (1.4 + aStar.z * 2.0) + aStar.w), 3.0);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 4.5 + 3.5 * step(0.82, aStar.z);
}`;

    const SPARK_FS = `#version 300 es
precision highp float;
in float vLight;
out vec4 outFrag;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float crossG = exp(-abs(q.x) * 6.0) * exp(-abs(q.y) * 1.4) + exp(-abs(q.y) * 6.0) * exp(-abs(q.x) * 1.4);
  vec3 c = vec3(1.0, 0.92, 0.98) * crossG * vLight * 0.72;
  if (crossG < 0.03) discard;
  outFrag = vec4(c, crossG);
}`;

    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPrepTex;
uniform sampler2D uGlowTex;
uniform sampler2D uSparkTex;
uniform sampler2D uNameTex;
uniform int uGlowMode;
uniform float uTime;
out vec4 outFrag;

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}

void main() {
  vec4 prep = texture(uPrepTex, vUv);
  vec3 glow = texture(uGlowTex, vUv).rgb;
  vec3 spark = texture(uSparkTex, vUv).rgb;
  vec3 nameCol = texture(uNameTex, vUv).rgb;

  // Atmospheric dark neon mist backdrop
  float n = vnoise(vUv * 4.5 + vec2(uTime * 0.04, -uTime * 0.03));
  vec3 bg = vec3(4.0, 2.0, 3.0) / 255.0 + vec3(0.038, 0.014, 0.034) * n * (1.0 - length(vUv - 0.5));

  float fadeName = min(1.0, uTime / 1.5) * (0.86 + 0.14 * sin(uTime * 1.4));
  float lum = dot(prep.rgb, vec3(0.3, 0.59, 0.11));
  float occ = smoothstep(0.04, 0.25, lum);

  vec3 col = bg + nameCol * fadeName * (1.0 - occ * 0.94);
  if (uGlowMode == 1) {
    col += spark * (1.0 - occ * 0.4) + glow * 0.46;
    col = max(col, prep.rgb * 0.96 + glow * 0.16);
    col = col / (1.0 + col * 0.16);
  } else {
    col = mix(col, prep.rgb, prep.a);
  }
  outFrag = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

    const prepProg = link(QUAD_VS, PREP_FS);
    const blurProg = link(QUAD_VS, BLUR_FS);
    const sparkProg = link(SPARK_VS, SPARK_FS);
    const finalProg = link(QUAD_VS, FINAL_FS);

    const pieceTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, pieceTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, srcW, srcH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    // 90 ambient cosmic sparkles
    const rng = createRng(9911);
    const starCount = 90;
    const starArr = new Float32Array(starCount * 4);
    for (let i = 0; i < starCount; i++) {
      starArr[i * 4] = rng();
      starArr[i * 4 + 1] = rng();
      starArr[i * 4 + 2] = rng();
      starArr[i * 4 + 3] = rng() * Math.PI * 2;
    }
    const quadVAO = gl.createVertexArray();
    const starVAO = gl.createVertexArray();
    gl.bindVertexArray(starVAO);
    const starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, starArr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const prepFBO = makeFBO(outW, outH);
    const gw = Math.max(120, Math.round(outW / 2));
    const gh = Math.max(120, Math.round(outH / 2));
    const glowA = makeFBO(gw, gh);
    const glowB = makeFBO(gw, gh);
    const sparkFBO = makeFBO(gw, gh);

    let glowMode = initialStyle === "native" ? 0 : 1;
    let lastDrawT = -1;
    const fps = Math.max(5, Math.min(30, meta.fps || 15));
    const stepInterval = 1.0 / fps;

    const uP = {
      tex: gl.getUniformLocation(prepProg, "uPieceTex"),
      outSz: gl.getUniformLocation(prepProg, "uOutSize"),
      srcSz: gl.getUniformLocation(prepProg, "uSrcSize"),
      glow: gl.getUniformLocation(prepProg, "uGlowMode"),
      time: gl.getUniformLocation(prepProg, "uTime"),
      hue: gl.getUniformLocation(prepProg, "uHueShift"),
    };
    const uB = {
      tex: gl.getUniformLocation(blurProg, "uTex"),
      step: gl.getUniformLocation(blurProg, "uStep"),
      thresh: gl.getUniformLocation(blurProg, "uThresh"),
    };
    const uS = { time: gl.getUniformLocation(sparkProg, "uTime") };
    const uF = {
      prep: gl.getUniformLocation(finalProg, "uPrepTex"),
      glow: gl.getUniformLocation(finalProg, "uGlowTex"),
      spark: gl.getUniformLocation(finalProg, "uSparkTex"),
      name: gl.getUniformLocation(finalProg, "uNameTex"),
      glowMode: gl.getUniformLocation(finalProg, "uGlowMode"),
      time: gl.getUniformLocation(finalProg, "uTime"),
    };

    function stepFrame(t) {
      const mScale = motionScale();
      const mt = t < 1.5 ? t : 1.5 + (t - 1.5) * mScale;
      if (lastDrawT < 0 || t < lastDrawT || t - lastDrawT >= stepInterval) {
        lastDrawT = t;
        const frame = drawFn(mt);
        const pal = (typeof frame === "object" && frame.palette) || meta.palette || {};
        srcCtx.clearRect(0, 0, srcW, srcH);
        paint(srcCtx, frame, pal, {
          ...lookOpts,
          cw,
          ch,
          mode,
          ink: "#f8dce8",
          atlas,
          dpr: 1,
        });
        gl.bindTexture(gl.TEXTURE_2D, pieceTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      }

      // 1. Fit & Prepare Piece
      gl.bindFramebuffer(gl.FRAMEBUFFER, prepFBO.fbo);
      gl.viewport(0, 0, outW, outH);
      gl.disable(gl.BLEND);
      gl.useProgram(prepProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pieceTex);
      gl.uniform1i(uP.tex, 0);
      gl.uniform2f(uP.outSz, outW, outH);
      gl.uniform2f(uP.srcSz, srcW, srcH);
      gl.uniform1i(uP.glow, glowMode);
      gl.uniform1f(uP.time, mt);
      gl.uniform1f(uP.hue, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (glowMode === 1) {
        // 2. Bloom Pyramid + Sparkles
        gl.useProgram(blurProg);
        gl.bindFramebuffer(gl.FRAMEBUFFER, glowA.fbo);
        gl.viewport(0, 0, gw, gh);
        gl.bindTexture(gl.TEXTURE_2D, prepFBO.tex);
        gl.uniform1i(uB.tex, 0);
        gl.uniform2f(uB.step, 2.4 / gw, 0);
        gl.uniform1f(uB.thresh, 0.14);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, glowB.fbo);
        gl.bindTexture(gl.TEXTURE_2D, glowA.tex);
        gl.uniform2f(uB.step, 0, 2.4 / gh);
        gl.uniform1f(uB.thresh, 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, glowA.fbo);
        gl.bindTexture(gl.TEXTURE_2D, glowB.tex);
        gl.uniform2f(uB.step, 5.5 / gw, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, glowB.fbo);
        gl.bindTexture(gl.TEXTURE_2D, glowA.tex);
        gl.uniform2f(uB.step, 0, 5.5 / gh);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, sparkFBO.fbo);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(sparkProg);
        gl.bindVertexArray(starVAO);
        gl.uniform1f(uS.time, mt);
        gl.drawArrays(gl.POINTS, 0, starCount);
        gl.disable(gl.BLEND);
      }

      // 3. Final Composite
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, outW, outH);
      gl.useProgram(finalProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, prepFBO.tex);
      gl.uniform1i(uF.prep, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glowB.tex);
      gl.uniform1i(uF.glow, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, sparkFBO.tex);
      gl.uniform1i(uF.spark, 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(uF.name, 3);
      gl.uniform1i(uF.glowMode, glowMode);
      gl.uniform1f(uF.time, mt);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(Math.min(1, t / 1.5) * 100),
        lettersCount: cols * rows,
      };
    }

    function toggleGlowStyle() {
      glowMode = glowMode === 1 ? 0 : 1;
      return glowMode === 1 ? "glow" : "native";
    }

    function destroy() {
      for (const f of [prepFBO, glowA, glowB, sparkFBO]) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
      }
      gl.deleteTexture(pieceTex);
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(quadVAO);
      gl.deleteVertexArray(starVAO);
      gl.deleteBuffer(starBuf);
    }

    return {
      mode: "webgl2-library",
      width: outW,
      height: outH,
      meta,
      stepFrame,
      toggleGlowStyle,
      destroy,
    };
  }

  window.AsciiLibraryGL = {
    createAsciiLibrarySimulation,
    loadPiece,
  };
})();
