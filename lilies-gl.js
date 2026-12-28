(() => {
  "use strict";

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reducedMotion = () => Boolean(reduceQuery && reduceQuery.matches);
  const motionScale = () => (reducedMotion() ? 0.15 : 1.0);
  const motionTime = (t) => t * motionScale();

  function createShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const err = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error(`Shader compile error:\n${err}\n${src}`);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = createShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const err = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error(`Program link error: ${err}`);
    }
    return prog;
  }

  function createFloatFBO(gl, w, h, numColorAttachments, withDepth) {
    const internalFormat = gl._fboInternalFormat || gl.RGBA16F;
    const texType = gl._fboType || gl.HALF_FLOAT;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const textures = [];
    const attachments = [];
    for (let i = 0; i < numColorAttachments; i++) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, texType, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
      textures.push(tex);
      attachments.push(gl.COLOR_ATTACHMENT0 + i);
    }
    let depthRb = null;
    if (withDepth) {
      depthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
    }
    gl.drawBuffers(attachments);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`FBO incomplete: 0x${status.toString(16)}`);
    }
    return { fbo, textures, depthRb, width: w, height: h };
  }

  function probeFloatFBO(gl) {
    const fbo = gl.createFramebuffer();
    const tex = gl.createTexture();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteTexture(tex);
    gl.deleteFramebuffer(fbo);
    return ok;
  }

  function createWebGLLiliesSimulation(canvas, viewportW, viewportH, mariamCanvas, hueShift = 0, sceneId = "lilies") {
    const D = window.LiliesData;
    const S = window.LiliesShaders;
    if (!D || !S) return null;

    const SD = window.ScenesData || null;
    const sceneMeta = SD ? SD.getSceneMeta(sceneId) : null;
    const isClassicLilies = !SD || !sceneMeta || sceneMeta.id === "lilies";
    const activeWords = sceneMeta && sceneMeta.words ? sceneMeta.words : D.WORD_LIST;

    const smokeColA = sceneMeta ? sceneMeta.smokeA : [218 / 255, 110 / 255, 132 / 255];
    const smokeColB = sceneMeta ? sceneMeta.smokeB : [240 / 255, 136 / 255, 182 / 255];
    const smokeCrest = sceneMeta ? sceneMeta.smokeCrest : [1.0, 214 / 255, 232 / 255];
    const neonGlow = sceneMeta ? sceneMeta.neonGlow : [255, 105, 170];
    const cornerStyle = sceneMeta ? (sceneMeta.cornerStyle | 0) : 0;
    const cornerHue = sceneMeta ? (sceneMeta.cornerHue || 0.0) : 0.0;
    const ribbonTypes = sceneMeta && sceneMeta.ribbonTypes && sceneMeta.ribbonTypes.length ? sceneMeta.ribbonTypes : ["heart"];
    const ribbonHue = sceneMeta ? (sceneMeta.ribbonHue || 0.0) : 0.0;
    const swayAmpDeg = sceneMeta && sceneMeta.swayAmpDeg !== undefined ? sceneMeta.swayAmpDeg : 16.0;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    }) || canvas.getContext("webgl2");
    if (!gl) return null;

    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("EXT_float_blend");

    if (probeFloatFBO(gl)) {
      gl._fboInternalFormat = gl.RGBA16F;
      gl._fboType = gl.HALF_FLOAT;
    } else {
      gl._fboInternalFormat = gl.RGBA8;
      gl._fboType = gl.UNSIGNED_BYTE;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    const aspect = outW / outH;
    const rows = aspect < 1 ? Math.round(248 * Math.min(1.22, (0.9 / Math.max(0.42, aspect)) * 0.62)) : 248;
    const cellAspect = 5.0 / 8.0;
    const worldSpanY = Math.max(1.82, 1.72 / aspect);
    const worldSpanX = worldSpanY * aspect;
    const cols = Math.max(120, Math.round(rows * (worldSpanX / worldSpanY) / cellAspect));
    const cellAreaWorld = (worldSpanX / cols) * (worldSpanY / rows);

    const hiCols = cols * 2;
    const hiRows = rows * 2;
    const hiCellArea = cellAreaWorld * 0.25;

    // ASCII Glyph Atlas covering all scene words, ramps, and directional edge glyphs
    const allGlyphSource = " " + D.RAMPS.join("") + activeWords.join("") + D.EDGE_GLYPHS;
    const charList = Array.from(new Set(allGlyphSource.split(""))).sort();
    const blankIdx = charList.indexOf(" ");
    const glyphW = 24;
    const glyphH = 38;
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = charList.length * glyphW;
    atlasCanvas.height = glyphH;
    const aCtx = atlasCanvas.getContext("2d");
    aCtx.fillStyle = "#000000";
    aCtx.fillRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    aCtx.font = 'bold 34px "JetBrains Mono", Consolas, monospace';
    aCtx.fillStyle = "#ffffff";
    aCtx.textAlign = "center";
    aCtx.textBaseline = "middle";
    for (let i = 0; i < charList.length; i++) {
      if (charList[i] !== " ") {
        aCtx.fillText(charList[i], i * glyphW + glyphW * 0.5, glyphH * 0.54);
      }
    }

    const atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const mariamTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, mariamTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mariamCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    // RAMPS lookup table (8x8 RGBA8)
    const rampTexData = new Uint8Array(8 * 8 * 4);
    for (let k = 0; k < 8; k++) {
      const ramp = D.RAMPS[k];
      for (let c = 0; c < 8; c++) {
        const idx = (k * 8 + c) * 4;
        const ch = c < ramp.length ? ramp[c] : ramp[ramp.length - 1];
        rampTexData[idx] = Math.max(0, charList.indexOf(ch));
        rampTexData[idx + 1] = ramp.length;
        rampTexData[idx + 2] = 0;
        rampTexData[idx + 3] = 255;
      }
    }
    const rampTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, rampTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, rampTexData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    // Scene WORDS lookup table (16x8 RGBA8)
    const wordTexData = new Uint8Array(16 * 8 * 4);
    for (let wRow = 0; wRow < activeWords.length && wRow < 8; wRow++) {
      const word = activeWords[wRow] || "*";
      for (let c = 0; c < 16; c++) {
        const idx = (wRow * 16 + c) * 4;
        const ch = word[c % word.length];
        wordTexData[idx] = Math.max(0, charList.indexOf(ch));
        wordTexData[idx + 1] = word.length;
        wordTexData[idx + 2] = 0;
        wordTexData[idx + 3] = 255;
      }
    }
    const wordTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, wordTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 16, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, wordTexData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const edgeIdxArr = new Int32Array(D.EDGE_GLYPHS.length);
    for (let i = 0; i < D.EDGE_GLYPHS.length; i++) {
      edgeIdxArr[i] = Math.max(0, charList.indexOf(D.EDGE_GLYPHS[i]));
    }

    // Build Corner Flowers (Peonies / Roses / Lotuses / Dahlias / Blossom Cups)
    const peonyScene = window.PeoniesModule ? window.PeoniesModule.buildPeonyCornerScene(aspect) : null;
    let peonyCurvesData = null;
    let peonyCurvesTex = null;
    let pCurveStride = 25;
    if (peonyScene) {
      pCurveStride = peonyScene.curveSteps + 1;
      const layerCount = peonyScene.layerCount;
      peonyCurvesData = new Float32Array(pCurveStride * layerCount * peonyScene.peonies.length * 4);
      peonyCurvesTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, peonyCurvesTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, pCurveStride, layerCount * peonyScene.peonies.length, 0, gl.RGBA, gl.FLOAT, peonyCurvesData);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }

    // Build Centerpiece 3D Geometry (Classic Lilies or any of the 11 new 3D Variations)
    const rng = D.makeRng(D.SEED);
    let flowers = [];
    let staticParts = [];
    let totalCurveRows = 4;
    let pivot = D.world(...D.FIBER_ROOT);
    let extraFloatingSparkles = [];
    let auraData = null;
    let glitterHomes = [];

    if (isClassicLilies) {
      const rawLilies = D.LILIES.map((spec, idx) => D.buildLilyData(spec, idx, rng));
      flowers = rawLilies.map((l, idx) => ({
        ...l,
        curveRowBase: idx * 2,
        profileCount: 2,
        delay: idx === 0 ? 0.0 : 0.9,
        isClassicLily: true,
      }));
      const bud = D.buildBudData(rng);
      const green = D.buildGreeneryData(rng, worldSpanY);
      staticParts = [
        { ...green, groupIdx: 2.0, swayAmp: 0.015 },
        { ...bud, groupIdx: 1.0, swayAmp: 0.0, isClassicBud: true },
      ];
      totalCurveRows = 4;
      pivot = D.world(...D.FIBER_ROOT);
      auraData = D.buildAuraTextureData(rawLilies, bud, peonyScene, worldSpanX, worldSpanY);
      glitterHomes = rawLilies.map((l) => l.center).concat([bud.base]);
    } else {
      const sg = SD.buildSceneGeometry(sceneMeta.id, worldSpanY);
      flowers = sg.flowers;
      staticParts = sg.staticParts;
      totalCurveRows = Math.max(4, sg.curveRows);
      pivot = sg.pivot;
      extraFloatingSparkles = sg.extraFloatingSparkles || [];
      auraData = SD.buildSceneAura(D, flowers, staticParts, peonyScene, worldSpanX, worldSpanY);
      glitterHomes = flowers.length > 0 ? flowers.map((f) => f.center) : [[0, 0, 0]];
    }

    const stride = D.CURVE_STEPS + 1;
    const curvesData = new Float32Array(stride * totalCurveRows * 4);
    const curvesTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, curvesTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, stride, totalCurveRows, 0, gl.RGBA, gl.FLOAT, curvesData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const auraTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, auraTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, auraData.width, auraData.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, auraData.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const emptyVAO = gl.createVertexArray();
    const allBuffers = [];
    const allVAOs = [emptyVAO];

    function makeBuf(data, loc, comps) {
      const b = gl.createBuffer();
      allBuffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
      return b;
    }

    function makePetalVAO(fl) {
      const vao = gl.createVertexArray();
      allVAOs.push(vao);
      gl.bindVertexArray(vao);
      makeBuf(fl.pAttr0, 0, 4);
      makeBuf(fl.pAttr1, 1, 4);
      makeBuf(fl.pColor, 2, 3);
      return vao;
    }

    function makeStaticVAO(pos, paint, sway) {
      const vao = gl.createVertexArray();
      allVAOs.push(vao);
      gl.bindVertexArray(vao);
      makeBuf(pos, 0, 3);
      makeBuf(paint, 1, 3);
      makeBuf(sway || new Float32Array(pos.length / 3), 2, 1);
      return vao;
    }

    function makeAntherVAO(fl) {
      if (!fl.antherKind || fl.antherKind.length === 0) return null;
      const vao = gl.createVertexArray();
      allVAOs.push(vao);
      gl.bindVertexArray(vao);
      makeBuf(fl.antherPos, 0, 3);
      makeBuf(fl.antherNrm, 1, 3);
      makeBuf(fl.antherKind, 2, 1);
      return vao;
    }

    // Build Floating 2x Silk-Ribbon Side Sculptures (Hearts, Butterflies, Sakura, Balloons, Stars, Wedding Rings)
    const HM = window.HeartsModule;
    const ribbonEntries = [];
    if (HM) {
      for (const rKey of ribbonTypes) {
        const mesh = HM.buildCanonicalRibbonShape ? HM.buildCanonicalRibbonShape(rKey) : HM.buildCanonicalRibbonHeart();
        if (!mesh) continue;
        const hl = mesh.haloLut;
        const haloTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, haloTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, hl.size, hl.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, hl.data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        const vao = gl.createVertexArray();
        allVAOs.push(vao);
        gl.bindVertexArray(vao);
        makeBuf(mesh.posSide, 0, 4);
        makeBuf(mesh.wave0, 1, 4);
        makeBuf(mesh.wave1, 2, 4);

        ribbonEntries.push({ key: rKey, mesh, haloTex, vao });
      }
    }
    const hasRibbons = ribbonEntries.length > 0;
    const heartInstances = HM && hasRibbons ? HM.buildFloatingHeartInstances(aspect) : [];
    const ribbonSlotOrder = [0, 1, 0, 0, 1, 1];

    // Programs
    const petalProg = createProgram(gl, S.PETAL_VS, S.SPLAT_FS);
    const staticProg = createProgram(gl, S.STATIC_VS, S.SPLAT_FS);
    const antherProg = createProgram(gl, S.ANTHER_VS, S.ANTHER_FS);
    const smokeProg = createProgram(gl, S.QUAD_VS, S.SMOKE_FS);
    const downsampleProg = createProgram(gl, S.QUAD_VS, S.DOWNSAMPLE_FS);
    const boxBlurProg = createProgram(gl, S.QUAD_VS, S.BOX_BLUR_FS);
    const toneProg = createProgram(gl, S.QUAD_VS, S.TONE_ANTHER_FS);
    const sparkProg = createProgram(gl, S.SPARK_VS, S.SPARK_FS);
    const emitProg = createProgram(gl, S.QUAD_VS, S.EMIT_FS);
    const glowSumProg = createProgram(gl, S.QUAD_VS, S.GLOW_SUM_FS);
    const finalProg = createProgram(gl, S.QUAD_VS, S.FINAL_FS);

    const peonyPetalProg = peonyScene ? createProgram(gl, S.PEONY_PETAL_VS, S.PEONY_PETAL_FS) : null;
    const peonyVeilProg = peonyScene ? createProgram(gl, S.PEONY_PETAL_VS, S.PEONY_VEIL_FS) : null;
    const peonyGreenProg = peonyScene ? createProgram(gl, S.PEONY_GREEN_VS, S.PEONY_GREEN_FS) : null;
    const peonyThreadProg = peonyScene ? createProgram(gl, S.PEONY_THREAD_VS, S.PEONY_THREAD_FS) : null;
    const peonyComposeProg = peonyScene ? createProgram(gl, S.QUAD_VS, S.PEONY_COMPOSE_FS) : null;

    const heartBgProg = hasRibbons ? createProgram(gl, S.HEART_BG_VS, S.HEART_BG_FS) : null;
    const heartSplatProg = hasRibbons ? createProgram(gl, S.HEART_SPLAT_VS, S.HEART_SPLAT_FS) : null;
    const heartComposeProg = hasRibbons ? createProgram(gl, S.QUAD_VS, S.HEART_COMPOSE_FS) : null;
    const auxMergeProg = createProgram(gl, S.QUAD_VS, S.AUX_MERGE_FS);

    // Framebuffers
    const hCols = Math.max(2, Math.floor(cols / 2));
    const hRows = Math.max(2, Math.floor(rows / 2));

    const splatFBO = createFloatFBO(gl, cols, rows, 2, false);
    const smoothTmpFBO = createFloatFBO(gl, cols, rows, 1, false);
    const smoothFBO = createFloatFBO(gl, cols, rows, 1, false);
    const antherFBO = createFloatFBO(gl, cols, rows, 1, true);
    const toneFBO = createFloatFBO(gl, cols, rows, 1, false);
    const mergedToneFBO = createFloatFBO(gl, cols, rows, 2, false);
    const sparkFBO = createFloatFBO(gl, cols, rows, 1, false);
    const emitFBO = createFloatFBO(gl, cols, rows, 2, false);

    const hiPetalFBO = createFloatFBO(gl, hiCols, hiRows, 2, true);
    const hiBlurTmpFBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiBlur2FBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiBlur6FBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiVeilFBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiGreenFBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiBehindFBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiFrontFBO = createFloatFBO(gl, hiCols, hiRows, 1, false);
    const hiFinalFBO = createFloatFBO(gl, hiCols, hiRows, 2, false);
    const hiCompFBO = createFloatFBO(gl, hiCols, hiRows, 2, false);

    const glow0A = createFloatFBO(gl, cols, rows, 1, false);
    const glow0B = createFloatFBO(gl, cols, rows, 1, false);
    const halfEmitFBO = createFloatFBO(gl, hCols, hRows, 1, false);
    const glowHalfA = createFloatFBO(gl, hCols, hRows, 1, false);
    const glowHalfB = createFloatFBO(gl, hCols, hRows, 1, false);
    const glowHalf7 = createFloatFBO(gl, hCols, hRows, 1, false);
    const glowHalf22 = createFloatFBO(gl, hCols, hRows, 1, false);
    const glowSumFBO = createFloatFBO(gl, cols, rows, 1, false);

    const flowerVAOs = flowers.map((fl) => ({
      petal: makePetalVAO(fl),
      line: fl.linePos && fl.linePos.length > 0 ? makeStaticVAO(fl.linePos, fl.lineColor, null) : null,
      lineCount: fl.linePos ? fl.linePos.length / 3 : 0,
      anther: makeAntherVAO(fl),
      antherCount: fl.antherKind ? fl.antherKind.length : 0,
    }));

    const staticPartVAOs = staticParts.map((sp) => ({
      vao: makeStaticVAO(sp.pos, sp.paint, sp.sway),
      part: sp,
    }));

    let peonyMeshVAOs = [];
    let peonyGreenVAO = null;
    let peonyThreadVAO = null;
    if (peonyScene) {
      peonyMeshVAOs = peonyScene.peonies.map((pe) => {
        const m = pe.mesh;
        const vao = gl.createVertexArray();
        allVAOs.push(vao);
        gl.bindVertexArray(vao);
        makeBuf(m.aP0, 0, 4);
        makeBuf(m.aP1, 1, 4);
        makeBuf(m.aP2, 2, 4);
        makeBuf(m.aP3, 3, 4);
        const ebo = gl.createBuffer();
        allBuffers.push(ebo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
        return { vao, indexCount: m.indexCount };
      });

      peonyGreenVAO = gl.createVertexArray();
      allVAOs.push(peonyGreenVAO);
      gl.bindVertexArray(peonyGreenVAO);
      makeBuf(peonyScene.greenery.pos, 0, 2);
      makeBuf(peonyScene.greenery.color, 1, 3);
      makeBuf(peonyScene.greenery.grow, 2, 1);
      makeBuf(peonyScene.greenery.owner, 3, 1);

      peonyThreadVAO = gl.createVertexArray();
      allVAOs.push(peonyThreadVAO);
      gl.bindVertexArray(peonyThreadVAO);
      makeBuf(peonyScene.threads.pos, 0, 2);
      makeBuf(peonyScene.threads.param, 1, 4);
      makeBuf(peonyScene.threads.meta, 2, 4);
    }

    // Unified Sparkles & Glitter
    const sparkleRng = D.makeRng(D.SEED + 31);
    const sparkleItems = [];
    if (flowers.length > 0) {
      const targetSparkles = D.SPARKLES * 2;
      for (let s = 0; s < targetSparkles; s++) {
        const li = sparkleRng.int(0, flowers.length);
        const fl = flowers[li];
        if (fl.count > 0) {
          sparkleItems.push({
            li,
            idx: sparkleRng.int(0, fl.count),
            phase: sparkleRng.uniform(0, D.TAU),
            speed: sparkleRng.uniform(1.6, 3.8),
          });
        }
      }
    }

    const dustRng = D.makeRng(D.SEED + 7);
    const glitterItems = [];
    for (let i = 0; i < D.GLITTER; i++) {
      const h = glitterHomes[dustRng.int(0, glitterHomes.length)];
      glitterItems.push({
        x: h[0] + dustRng.normal(0, D.GLITTER_SPREAD),
        y: h[1] + dustRng.normal(0, D.GLITTER_SPREAD * 1.2),
        z: h[2] + dustRng.normal(0, D.GLITTER_SPREAD * 0.3),
        phase: dustRng.uniform(0, D.TAU),
        speed: dustRng.uniform(1.0, 2.5),
        driftSpeed: dustRng.uniform(0.015, 0.045),
      });
    }
    for (let i = 0; i < 60; i++) {
      glitterItems.push({
        x: dustRng.uniform(-worldSpanX * 0.46, worldSpanX * 0.46),
        y: dustRng.uniform(-worldSpanY * 0.44, worldSpanY * 0.44),
        z: dustRng.uniform(-0.15, 0.15),
        phase: dustRng.uniform(0, D.TAU),
        speed: dustRng.uniform(0.7, 1.8),
        driftSpeed: dustRng.uniform(0.012, 0.035),
      });
    }

    const peonySparkles = peonyScene ? peonyScene.sparkles : [];
    let heartSparkleCount = 0;
    if (hasRibbons) {
      for (let hi = 0; hi < heartInstances.length; hi++) {
        const entry = ribbonEntries[ribbonSlotOrder[hi % 6] % ribbonEntries.length];
        heartSparkleCount += entry.mesh.sparkles.length;
      }
    }
    const totalStars =
      sparkleItems.length +
      glitterItems.length +
      extraFloatingSparkles.length +
      peonySparkles.length +
      heartSparkleCount;

    const starXYData = new Float32Array(Math.max(1, totalStars) * 2);
    const starLightData = new Float32Array(Math.max(1, totalStars));
    const starVAO = gl.createVertexArray();
    allVAOs.push(starVAO);
    gl.bindVertexArray(starVAO);
    const starXYBuf = gl.createBuffer();
    allBuffers.push(starXYBuf);
    gl.bindBuffer(gl.ARRAY_BUFFER, starXYBuf);
    gl.bufferData(gl.ARRAY_BUFFER, starXYData, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const starLightBuf = gl.createBuffer();
    allBuffers.push(starLightBuf);
    gl.bindBuffer(gl.ARRAY_BUFFER, starLightBuf);
    gl.bufferData(gl.ARRAY_BUFFER, starLightData, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);

    const blurTexLoc = gl.getUniformLocation(boxBlurProg, "uTex");
    const blurSizeLoc = gl.getUniformLocation(boxBlurProg, "uSize");
    const blurDirLoc = gl.getUniformLocation(boxBlurProg, "uDir");
    const blurRadLoc = gl.getUniformLocation(boxBlurProg, "uRadius");

    function runBoxBlur(srcTex, tmpFBO, dstFBO, radius, passes) {
      gl.useProgram(boxBlurProg);
      gl.bindVertexArray(emptyVAO);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.viewport(0, 0, dstFBO.width, dstFBO.height);
      gl.uniform2i(blurSizeLoc, dstFBO.width, dstFBO.height);
      gl.uniform1i(blurRadLoc, radius);

      let currentTex = srcTex;
      for (let p = 0; p < passes; p++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, tmpFBO.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, currentTex);
        gl.uniform1i(blurTexLoc, 0);
        gl.uniform2i(blurDirLoc, 1, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, dstFBO.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tmpFBO.textures[0]);
        gl.uniform1i(blurTexLoc, 0);
        gl.uniform2i(blurDirLoc, 0, 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        currentTex = dstFBO.textures[0];
      }
    }

    const worldHalf = [worldSpanX * 0.5, worldSpanY * 0.5];

    const uLoc = {
      smokeAura: gl.getUniformLocation(smokeProg, "uAuraTex"),
      smokeWorldHalf: gl.getUniformLocation(smokeProg, "uWorldHalf"),
      smokeTime: gl.getUniformLocation(smokeProg, "uTime"),
      smokeMotionScale: gl.getUniformLocation(smokeProg, "uMotionScale"),
      smokeColA: gl.getUniformLocation(smokeProg, "uSmokeColA"),
      smokeColB: gl.getUniformLocation(smokeProg, "uSmokeColB"),
      smokeCrest: gl.getUniformLocation(smokeProg, "uSmokeCrest"),

      downTex: gl.getUniformLocation(downsampleProg, "uTex"),
      downSrcSize: gl.getUniformLocation(downsampleProg, "uSrcSize"),

      staticMat: gl.getUniformLocation(staticProg, "uMat"),
      staticOrigin: gl.getUniformLocation(staticProg, "uOrigin"),
      staticScaleXYZ: gl.getUniformLocation(staticProg, "uScaleXYZ"),
      staticScalePaint: gl.getUniformLocation(staticProg, "uScalePaint"),
      staticCellArea: gl.getUniformLocation(staticProg, "uCellArea"),
      staticTime: gl.getUniformLocation(staticProg, "uTime"),
      staticMotionScale: gl.getUniformLocation(staticProg, "uMotionScale"),
      staticSwayAmp: gl.getUniformLocation(staticProg, "uSwayAmp"),
      staticWorldHalf: gl.getUniformLocation(staticProg, "uWorldHalf"),
      staticGroupIdx: gl.getUniformLocation(staticProg, "uGroupIdx"),

      petalCurves: gl.getUniformLocation(petalProg, "uCurvesTex"),
      petalCurveRowBase: gl.getUniformLocation(petalProg, "uCurveRowBase"),
      petalMat: gl.getUniformLocation(petalProg, "uMat"),
      petalOrigin: gl.getUniformLocation(petalProg, "uOrigin"),
      petalSize: gl.getUniformLocation(petalProg, "uSize"),
      petalWidthScale: gl.getUniformLocation(petalProg, "uWidthScale"),
      petalCellArea: gl.getUniformLocation(petalProg, "uCellArea"),
      petalCausticAngle: gl.getUniformLocation(petalProg, "uCausticAngle"),
      petalWorldHalf: gl.getUniformLocation(petalProg, "uWorldHalf"),
      petalGroupIdx: gl.getUniformLocation(petalProg, "uGroupIdx"),

      antherMat: gl.getUniformLocation(antherProg, "uMat"),
      antherOrigin: gl.getUniformLocation(antherProg, "uOrigin"),
      antherScaleXYZ: gl.getUniformLocation(antherProg, "uScaleXYZ"),
      antherWorldHalf: gl.getUniformLocation(antherProg, "uWorldHalf"),
      antherDark: gl.getUniformLocation(antherProg, "uAntherDark"),
      antherBright: gl.getUniformLocation(antherProg, "uAntherBright"),

      toneLight: gl.getUniformLocation(toneProg, "uLightTex"),
      toneSmooth: gl.getUniformLocation(toneProg, "uSmoothTex"),
      toneGroup: gl.getUniformLocation(toneProg, "uGroupTex"),
      toneAnther: gl.getUniformLocation(toneProg, "uAntherTex"),
      toneBloom: gl.getUniformLocation(toneProg, "uBloomFactor"),

      auxBase: gl.getUniformLocation(auxMergeProg, "uBaseToneTex"),
      auxCol: gl.getUniformLocation(auxMergeProg, "uAuxColTex"),
      auxMeta: gl.getUniformLocation(auxMergeProg, "uAuxMetaTex"),
      auxEdgeIdx: gl.getUniformLocation(auxMergeProg, "uEdgeIdx"),

      sparkWorldHalf: gl.getUniformLocation(sparkProg, "uWorldHalf"),

      emitTone: gl.getUniformLocation(emitProg, "uToneTex"),
      emitSpark: gl.getUniformLocation(emitProg, "uSparkTex"),
      emitNeonGlow: gl.getUniformLocation(emitProg, "uNeonGlow"),

      glow0: gl.getUniformLocation(glowSumProg, "uGlow0"),
      glow1: gl.getUniformLocation(glowSumProg, "uGlow1"),
      glow2: gl.getUniformLocation(glowSumProg, "uGlow2"),

      finalTone: gl.getUniformLocation(finalProg, "uToneTex"),
      finalEdge: gl.getUniformLocation(finalProg, "uEdgeTex"),
      finalGlow: gl.getUniformLocation(finalProg, "uGlowTex"),
      finalAtlas: gl.getUniformLocation(finalProg, "uAtlasTex"),
      finalRamp: gl.getUniformLocation(finalProg, "uRampTex"),
      finalWord: gl.getUniformLocation(finalProg, "uWordTex"),
      finalMariam: gl.getUniformLocation(finalProg, "uMariamTex"),
      finalGridSize: gl.getUniformLocation(finalProg, "uGridSize"),
      finalNumChars: gl.getUniformLocation(finalProg, "uNumChars"),
      finalBlankIdx: gl.getUniformLocation(finalProg, "uBlankIdx"),
      finalTime: gl.getUniformLocation(finalProg, "uTime"),
      finalMotionScale: gl.getUniformLocation(finalProg, "uMotionScale"),
      finalHueShift: gl.getUniformLocation(finalProg, "uHueShift"),
    };

    const pLoc = peonyScene ? {
      petalCurves: gl.getUniformLocation(peonyPetalProg, "uPeonyCurvesTex"),
      petalIdx: gl.getUniformLocation(peonyPetalProg, "uPeonyIdx"),
      petalCurveSteps: gl.getUniformLocation(peonyPetalProg, "uCurveSteps"),
      petalLayerCount: gl.getUniformLocation(peonyPetalProg, "uLayerCount"),
      petalFacing: gl.getUniformLocation(peonyPetalProg, "uFacingMat"),
      petalCenter: gl.getUniformLocation(peonyPetalProg, "uCenter"),
      petalSize: gl.getUniformLocation(peonyPetalProg, "uSize"),
      petalMirrorX: gl.getUniformLocation(peonyPetalProg, "uMirrorX"),
      petalLean: gl.getUniformLocation(peonyPetalProg, "uLean"),
      petalHalf: gl.getUniformLocation(peonyPetalProg, "uWorldHalf"),
      petalGlow: gl.getUniformLocation(peonyPetalProg, "uGlow"),
      petalRimAngle: gl.getUniformLocation(peonyPetalProg, "uRimAngle"),
      petalFill: gl.getUniformLocation(peonyPetalProg, "uColorFill"),
      petalCornerStyle: gl.getUniformLocation(peonyPetalProg, "uCornerStyle"),

      veilCurves: gl.getUniformLocation(peonyVeilProg, "uPeonyCurvesTex"),
      veilIdx: gl.getUniformLocation(peonyVeilProg, "uPeonyIdx"),
      veilCurveSteps: gl.getUniformLocation(peonyVeilProg, "uCurveSteps"),
      veilLayerCount: gl.getUniformLocation(peonyVeilProg, "uLayerCount"),
      veilFacing: gl.getUniformLocation(peonyVeilProg, "uFacingMat"),
      veilCenter: gl.getUniformLocation(peonyVeilProg, "uCenter"),
      veilSize: gl.getUniformLocation(peonyVeilProg, "uSize"),
      veilMirrorX: gl.getUniformLocation(peonyVeilProg, "uMirrorX"),
      veilLean: gl.getUniformLocation(peonyVeilProg, "uLean"),
      veilHalf: gl.getUniformLocation(peonyVeilProg, "uWorldHalf"),
      veilGlow: gl.getUniformLocation(peonyVeilProg, "uGlow"),
      veilRimAngle: gl.getUniformLocation(peonyVeilProg, "uRimAngle"),
      veilFill: gl.getUniformLocation(peonyVeilProg, "uColorFill"),
      veilCornerStyle: gl.getUniformLocation(peonyVeilProg, "uCornerStyle"),

      greenGrow: gl.getUniformLocation(peonyGreenProg, "uGrowProg"),
      greenTime: gl.getUniformLocation(peonyGreenProg, "uTime"),
      greenMotionScale: gl.getUniformLocation(peonyGreenProg, "uMotionScale"),
      greenCellArea: gl.getUniformLocation(peonyGreenProg, "uCellArea"),
      greenHalf: gl.getUniformLocation(peonyGreenProg, "uWorldHalf"),

      thGrow: gl.getUniformLocation(peonyThreadProg, "uGrowProg"),
      thBloom: gl.getUniformLocation(peonyThreadProg, "uBloomProg"),
      thFront: gl.getUniformLocation(peonyThreadProg, "uFrontFilter"),
      thTime: gl.getUniformLocation(peonyThreadProg, "uTime"),
      thMotionScale: gl.getUniformLocation(peonyThreadProg, "uMotionScale"),
      thHalf: gl.getUniformLocation(peonyThreadProg, "uWorldHalf"),
      thScale: gl.getUniformLocation(peonyThreadProg, "uThreadScale"),
      thShift0: gl.getUniformLocation(peonyThreadProg, "uCenterShift[0]"),
      thRest0: gl.getUniformLocation(peonyThreadProg, "uRestCenter[0]"),
      thScaleMod: gl.getUniformLocation(peonyThreadProg, "uScaleMod[0]"),

      compPetalCol: gl.getUniformLocation(peonyComposeProg, "uPetalColTex"),
      compPetalInfo: gl.getUniformLocation(peonyComposeProg, "uPetalInfoTex"),
      compBlur2: gl.getUniformLocation(peonyComposeProg, "uBlur2Tex"),
      compBlur6: gl.getUniformLocation(peonyComposeProg, "uBlur6Tex"),
      compVeil: gl.getUniformLocation(peonyComposeProg, "uVeilTex"),
      compGreen: gl.getUniformLocation(peonyComposeProg, "uGreenTex"),
      compBehind: gl.getUniformLocation(peonyComposeProg, "uBehindTex"),
      compFront: gl.getUniformLocation(peonyComposeProg, "uFrontTex"),
      compTime: gl.getUniformLocation(peonyComposeProg, "uTime"),
      compMotionScale: gl.getUniformLocation(peonyComposeProg, "uMotionScale"),
      compCornerHue: gl.getUniformLocation(peonyComposeProg, "uCornerHue"),
    } : null;

    const hLoc = hasRibbons ? {
      bgCenter: gl.getUniformLocation(heartBgProg, "uHeartCenter"),
      bgScale: gl.getUniformLocation(heartBgProg, "uHeartScale"),
      bgRot: gl.getUniformLocation(heartBgProg, "uHeartRot"),
      bgHalf: gl.getUniformLocation(heartBgProg, "uWorldHalf"),
      bgHalo: gl.getUniformLocation(heartBgProg, "uHaloTex"),
      bgFade: gl.getUniformLocation(heartBgProg, "uFadeIn"),
      bgPhase: gl.getUniformLocation(heartBgProg, "uPhase"),
      bgTime: gl.getUniformLocation(heartBgProg, "uTime"),
      bgMotionScale: gl.getUniformLocation(heartBgProg, "uMotionScale"),

      spCenter: gl.getUniformLocation(heartSplatProg, "uHeartCenter"),
      spScale: gl.getUniformLocation(heartSplatProg, "uHeartScale"),
      spRot: gl.getUniformLocation(heartSplatProg, "uHeartRot"),
      spSway: gl.getUniformLocation(heartSplatProg, "uSwayAngle"),
      spFlow: gl.getUniformLocation(heartSplatProg, "uFlowShift"),
      spFade: gl.getUniformLocation(heartSplatProg, "uFadeIn"),
      spTime: gl.getUniformLocation(heartSplatProg, "uTime"),
      spMotionScale: gl.getUniformLocation(heartSplatProg, "uMotionScale"),
      spWScale: gl.getUniformLocation(heartSplatProg, "uWeightScale"),
      spHalf: gl.getUniformLocation(heartSplatProg, "uWorldHalf"),

      compBg: gl.getUniformLocation(heartComposeProg, "uHeartBgTex"),
      compLight: gl.getUniformLocation(heartComposeProg, "uHeartLightTex"),
      compExCol: gl.getUniformLocation(heartComposeProg, "uExistingColTex"),
      compExMeta: gl.getUniformLocation(heartComposeProg, "uExistingMetaTex"),
      compRibbonHue: gl.getUniformLocation(heartComposeProg, "uRibbonHue"),
    } : null;

    function stepFrame(t) {
      const mScale = motionScale();
      const mt = motionTime(t);
      const blooms = new Array(flowers.length);
      let bloomSum = 0;

      for (let li = 0; li < flowers.length; li++) {
        const fl = flowers[li];
        const delaySec = (fl.delay || 0) * 0.55;
        const openDur = 4.8;
        const tRel = t - delaySec;
        const bOpen = D.easeOutCubic(tRel / openDur);
        const b = tRel < openDur ? bOpen : 0.955 + 0.045 * (0.5 + 0.5 * Math.cos((tRel - openDur) * 1.15 + li));
        blooms[li] = b;
        bloomSum += b;

        if (fl.isClassicLily) {
          D.computeCurvesForBloom(b, curvesData, fl.curveRowBase * stride * 4);
        } else {
          SD.computeFlowerCurves(b, fl.profiles, D.CURVE_STEPS, curvesData, fl.curveRowBase);
        }
      }

      const avgBloom = flowers.length > 0 ? bloomSum / flowers.length : D.easeOutCubic(t / 4.2);

      gl.bindTexture(gl.TEXTURE_2D, curvesTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, stride, totalCurveRows, gl.RGBA, gl.FLOAT, curvesData);

      const yawDeg = D.SWAY + swayAmpDeg * mScale * Math.sin(mt * 0.42);
      const pitchDeg = 4.5 * mScale * Math.sin(mt * 0.31 + 0.6);
      const rollDeg = D.ROLL + 2.8 * mScale * Math.cos(mt * 0.37);
      const rY = D.rotation([0, 1, 0], (yawDeg * Math.PI) / 180);
      const rX = D.rotation([1, 0, 0], (pitchDeg * Math.PI) / 180);
      const rZ = D.rotation([0, 0, 1], (rollDeg * Math.PI) / 180);
      const turn = D.mulMat3(D.mulMat3(rZ, rX), rY);
      const turnT = D.transpose3(turn);

      gl.bindFramebuffer(gl.FRAMEBUFFER, splatFBO.fbo);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);

      gl.useProgram(smokeProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, auraTex);
      gl.uniform1i(uLoc.smokeAura, 0);
      gl.uniform2f(uLoc.smokeWorldHalf, worldHalf[0], worldHalf[1]);
      gl.uniform1f(uLoc.smokeTime, t);
      gl.uniform1f(uLoc.smokeMotionScale, mScale);
      gl.uniform3f(uLoc.smokeColA, smokeColA[0], smokeColA[1], smokeColA[2]);
      gl.uniform3f(uLoc.smokeColB, smokeColB[0], smokeColB[1], smokeColB[2]);
      gl.uniform3f(uLoc.smokeCrest, smokeCrest[0], smokeCrest[1], smokeCrest[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);

      const pivX = pivot[0], pivY = pivot[1], pivZ = pivot[2];
      const negPivRotated = D.rowVecMulMat([-pivX, -pivY, -pivZ], turnT);
      const pivotOrigin = [negPivRotated[0] + pivX, negPivRotated[1] + pivY, negPivRotated[2] + pivZ];

      gl.useProgram(staticProg);
      gl.uniform1f(uLoc.staticCellArea, cellAreaWorld);
      gl.uniform1f(uLoc.staticTime, t);
      gl.uniform1f(uLoc.staticMotionScale, mScale);
      gl.uniform2f(uLoc.staticWorldHalf, worldHalf[0], worldHalf[1]);

      for (let si = 0; si < staticPartVAOs.length; si++) {
        const { vao, part } = staticPartVAOs[si];
        if (!part.count) continue;
        gl.bindVertexArray(vao);
        if (part.isClassicBud) {
          const budMat = D.mulMat3(part.nodMatT, turnT);
          const budOrigD = D.rowVecMulMat([part.base[0] - pivX, part.base[1] - pivY, part.base[2] - pivZ], turnT);
          const budOrig = [budOrigD[0] + pivX, budOrigD[1] + pivY, budOrigD[2] + pivZ];
          const budPulse = 0.96 + 0.05 * Math.sin(mt * 1.3);
          gl.uniformMatrix3fv(uLoc.staticMat, false, budMat);
          gl.uniform3fv(uLoc.staticOrigin, budOrig);
          gl.uniform3f(uLoc.staticScaleXYZ, budPulse, budPulse, budPulse);
          gl.uniform1f(uLoc.staticScalePaint, 1.0);
          gl.uniform1f(uLoc.staticSwayAmp, 0.0);
          gl.uniform1f(uLoc.staticGroupIdx, part.groupIdx);
        } else if (part.isFlame) {
          const flicker = 0.86 + 0.26 * Math.sin(mt * 13.5) * Math.cos(mt * 7.7);
          const dance = 0.015 + 0.010 * Math.sin(mt * 9.2);
          gl.uniformMatrix3fv(uLoc.staticMat, false, turnT);
          gl.uniform3fv(uLoc.staticOrigin, pivotOrigin);
          gl.uniform3f(uLoc.staticScaleXYZ, 1.0, 1.0, 1.0);
          gl.uniform1f(uLoc.staticScalePaint, flicker);
          gl.uniform1f(uLoc.staticSwayAmp, dance);
          gl.uniform1f(uLoc.staticGroupIdx, part.groupIdx);
        } else {
          gl.uniformMatrix3fv(uLoc.staticMat, false, turnT);
          gl.uniform3fv(uLoc.staticOrigin, pivotOrigin);
          gl.uniform3f(uLoc.staticScaleXYZ, 1.0, 1.0, 1.0);
          gl.uniform1f(uLoc.staticScalePaint, part.scalePaint !== undefined ? part.scalePaint : 1.0);
          gl.uniform1f(uLoc.staticSwayAmp, part.swayAmp !== undefined ? part.swayAmp : 0.015);
          gl.uniform1f(uLoc.staticGroupIdx, part.groupIdx !== undefined ? part.groupIdx : 2.0);
        }
        gl.drawArrays(gl.POINTS, 0, part.count);
      }

      const flowerPlacements = [];
      for (let li = 0; li < flowers.length; li++) {
        const l = flowers[li];
        const bloom = blooms[li];
        const widthScale = 0.55 + 0.45 * bloom;
        const mat = D.mulMat3(D.mulMat3(l.frame, l.nodMatT), turnT);
        const dOrig = D.rowVecMulMat([l.center[0] - pivX, l.center[1] - pivY, l.center[2] - pivZ], turnT);
        const origin = [dOrig[0] + pivX, dOrig[1] + pivY, dOrig[2] + pivZ];

        let stScaleXYZ;
        if (l.isClassicLily) {
          const grow = 0.28 + 0.72 * bloom;
          const stS = D.STAMEN_SCALE * l.size;
          stScaleXYZ = [grow * grow * stS, grow * stS, grow * grow * stS];
        } else if (l.species === "sunflower" || l.species === "daisy" || l.species === "orchid") {
          const cS = (0.78 + 0.22 * bloom) * l.size;
          stScaleXYZ = [cS, cS, cS];
        } else {
          const grow = 0.34 + 0.66 * bloom;
          stScaleXYZ = [grow * grow * l.size, grow * l.size, grow * grow * l.size];
        }

        flowerPlacements.push({ mat, origin, stScaleXYZ });

        gl.useProgram(petalProg);
        gl.bindVertexArray(flowerVAOs[li].petal);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, curvesTex);
        gl.uniform1i(uLoc.petalCurves, 0);
        gl.uniform1i(uLoc.petalCurveRowBase, l.curveRowBase);
        gl.uniformMatrix3fv(uLoc.petalMat, false, mat);
        gl.uniform3fv(uLoc.petalOrigin, origin);
        gl.uniform1f(uLoc.petalSize, l.size);
        gl.uniform1f(uLoc.petalWidthScale, widthScale);
        gl.uniform1f(uLoc.petalCellArea, cellAreaWorld);
        gl.uniform1f(uLoc.petalCausticAngle, D.CAUSTIC_ANGLE - mt * 0.55);
        gl.uniform2f(uLoc.petalWorldHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1f(uLoc.petalGroupIdx, 1.0);
        gl.drawArrays(gl.POINTS, 0, l.count);

        if (flowerVAOs[li].line && flowerVAOs[li].lineCount > 0) {
          gl.useProgram(staticProg);
          gl.bindVertexArray(flowerVAOs[li].line);
          gl.uniformMatrix3fv(uLoc.staticMat, false, mat);
          gl.uniform3fv(uLoc.staticOrigin, origin);
          gl.uniform3f(uLoc.staticScaleXYZ, stScaleXYZ[0], stScaleXYZ[1], stScaleXYZ[2]);
          gl.uniform1f(uLoc.staticScalePaint, 0.38 + 0.62 * bloom);
          gl.uniform1f(uLoc.staticSwayAmp, 0.0);
          gl.uniform1f(uLoc.staticGroupIdx, 3.0);
          gl.drawArrays(gl.POINTS, 0, flowerVAOs[li].lineCount);
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, antherFBO.fbo);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(antherProg);
      gl.uniform2f(uLoc.antherWorldHalf, worldHalf[0], worldHalf[1]);
      for (let li = 0; li < flowers.length; li++) {
        if (!flowerVAOs[li].anther || flowerVAOs[li].antherCount === 0) continue;
        const l = flowers[li];
        const { mat, origin, stScaleXYZ } = flowerPlacements[li];
        gl.bindVertexArray(flowerVAOs[li].anther);
        gl.uniformMatrix3fv(uLoc.antherMat, false, mat);
        gl.uniform3fv(uLoc.antherOrigin, origin);
        gl.uniform3f(uLoc.antherScaleXYZ, stScaleXYZ[0], stScaleXYZ[1], stScaleXYZ[2]);
        gl.uniform3fv(uLoc.antherDark, l.antherDark);
        gl.uniform3fv(uLoc.antherBright, l.antherBright);
        gl.drawArrays(gl.POINTS, 0, flowerVAOs[li].antherCount);
      }

      runBoxBlur(splatFBO.textures[0], smoothTmpFBO, smoothFBO, 1, 1);

      gl.bindFramebuffer(gl.FRAMEBUFFER, toneFBO.fbo);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(toneProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, splatFBO.textures[0]);
      gl.uniform1i(uLoc.toneLight, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, smoothFBO.textures[0]);
      gl.uniform1i(uLoc.toneSmooth, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, splatFBO.textures[1]);
      gl.uniform1i(uLoc.toneGroup, 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, antherFBO.textures[0]);
      gl.uniform1i(uLoc.toneAnther, 3);
      gl.uniform1f(uLoc.toneBloom, avgBloom);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, hiFinalFBO.fbo);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, hiCols, hiRows);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const peonyActivePos = [];
      const peonyGrows = [0, 0, 0];
      const peonyBlooms = [0, 0, 0];
      const centerShifts = new Float32Array(6);
      const restCenters = new Float32Array(6);
      const scaleMods = new Float32Array(3);

      if (peonyScene) {
        const peonies = peonyScene.peonies;
        const pLayerStride = pCurveStride * peonyScene.layerCount;
        for (let pi = 0; pi < peonies.length; pi++) {
          const pe = peonies[pi];
          const gT = D.clamp((t - pe.delay * 0.45) / 2.25, 0, 1);
          const gProg = D.easeOutCubic(gT);
          const oT = (t - 0.50 - pe.delay * 0.65) / 3.9;
          const bOpen = oT < 1.0 ? D.easeOutCubic(oT) : 0.94 + 0.06 * (0.5 + 0.5 * Math.cos((oT - 1.0) * 1.15 * Math.PI + pi));
          peonyGrows[pi] = gProg;
          peonyBlooms[pi] = bOpen;

          window.PeoniesModule.computePeonyCurves(
            bOpen,
            peonyCurvesData.subarray(pi * pLayerStride * 4, (pi + 1) * pLayerStride * 4),
            pCurveStride,
            cornerStyle
          );

          const startX = pe.stemRoot[0] * 0.35 + pe.center[0] * 0.65;
          const startY = pe.stemRoot[1] + 0.05;
          const curX = startX + (pe.center[0] - startX) * gProg;
          const curY = startY + (pe.center[1] - startY) * gProg;
          const sMod = 0.36 + 0.64 * D.smoothstep(0.05, 0.85, gProg);
          restCenters[pi * 2] = pe.center[0];
          restCenters[pi * 2 + 1] = pe.center[1];
          centerShifts[pi * 2] = curX - pe.center[0];
          centerShifts[pi * 2 + 1] = curY - pe.center[1];
          scaleMods[pi] = sMod;
          peonyActivePos.push({
            x: curX + 0.012 * Math.sin(mt * 1.1 + pe.id),
            y: curY + 0.005 * Math.cos(mt * 0.85 + pe.id),
            size: pe.sizeWorld * sMod,
            gProg,
            bOpen,
          });
        }

        gl.bindTexture(gl.TEXTURE_2D, peonyCurvesTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, pCurveStride, peonyScene.layerCount * peonies.length, gl.RGBA, gl.FLOAT, peonyCurvesData);

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiPetalFBO.fbo);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.useProgram(peonyPetalProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, peonyCurvesTex);
        gl.uniform1i(pLoc.petalCurves, 0);
        gl.uniform1i(pLoc.petalCurveSteps, peonyScene.curveSteps);
        gl.uniform1i(pLoc.petalLayerCount, peonyScene.layerCount);
        gl.uniform2f(pLoc.petalHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1i(pLoc.petalCornerStyle, cornerStyle);

        for (let pi = 0; pi < peonies.length; pi++) {
          const pe = peonies[pi];
          const act = peonyActivePos[pi];
          if (act.gProg < 0.03) continue;
          const colorFill = D.smoothstep(0.10, 0.90, act.bOpen);
          gl.bindVertexArray(peonyMeshVAOs[pi].vao);
          gl.uniform1i(pLoc.petalIdx, pi);
          gl.uniformMatrix3fv(pLoc.petalFacing, false, pe.facingMat);
          gl.uniform2f(pLoc.petalCenter, act.x, act.y);
          gl.uniform1f(pLoc.petalSize, act.size);
          gl.uniform1f(pLoc.petalMirrorX, pe.mirrorX ? -1.0 : 1.0);
          gl.uniform1f(pLoc.petalLean, pe.lean + 0.035 * Math.sin(mt * 0.75 + pe.swirl));
          gl.uniform1f(pLoc.petalGlow, pe.glow * (0.65 + 0.35 * act.bOpen));
          gl.uniform1f(pLoc.petalRimAngle, 1.1424 + mt * 0.35);
          gl.uniform1f(pLoc.petalFill, colorFill);
          gl.drawElements(gl.TRIANGLES, peonyMeshVAOs[pi].indexCount, gl.UNSIGNED_INT, 0);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiVeilFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(peonyVeilProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, peonyCurvesTex);
        gl.uniform1i(pLoc.veilCurves, 0);
        gl.uniform1i(pLoc.veilCurveSteps, peonyScene.curveSteps);
        gl.uniform1i(pLoc.veilLayerCount, peonyScene.layerCount);
        gl.uniform2f(pLoc.veilHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1i(pLoc.veilCornerStyle, cornerStyle);

        for (let pi = 0; pi < peonies.length; pi++) {
          const pe = peonies[pi];
          const act = peonyActivePos[pi];
          if (act.gProg < 0.03) continue;
          const colorFill = D.smoothstep(0.10, 0.90, act.bOpen);
          gl.bindVertexArray(peonyMeshVAOs[pi].vao);
          gl.uniform1i(pLoc.veilIdx, pi);
          gl.uniformMatrix3fv(pLoc.veilFacing, false, pe.facingMat);
          gl.uniform2f(pLoc.veilCenter, act.x, act.y);
          gl.uniform1f(pLoc.veilSize, act.size);
          gl.uniform1f(pLoc.veilMirrorX, pe.mirrorX ? -1.0 : 1.0);
          gl.uniform1f(pLoc.veilLean, pe.lean + 0.035 * Math.sin(mt * 0.75 + pe.swirl));
          gl.uniform1f(pLoc.veilGlow, pe.glow);
          gl.uniform1f(pLoc.veilRimAngle, 1.1424 + mt * 0.35);
          gl.uniform1f(pLoc.veilFill, colorFill);
          gl.drawElements(gl.TRIANGLES, peonyMeshVAOs[pi].indexCount, gl.UNSIGNED_INT, 0);
        }

        runBoxBlur(hiPetalFBO.textures[1], hiBlurTmpFBO, hiBlur2FBO, 2, 2);
        runBoxBlur(hiPetalFBO.textures[1], hiBlurTmpFBO, hiBlur6FBO, 6, 2);

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiGreenFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(peonyGreenProg);
        gl.bindVertexArray(peonyGreenVAO);
        gl.uniform3f(pLoc.greenGrow, peonyGrows[0], peonyGrows[1], peonyGrows[2]);
        gl.uniform1f(pLoc.greenTime, t);
        gl.uniform1f(pLoc.greenMotionScale, mScale);
        gl.uniform1f(pLoc.greenCellArea, hiCellArea);
        gl.uniform2f(pLoc.greenHalf, worldHalf[0], worldHalf[1]);
        gl.drawArrays(gl.POINTS, 0, peonyScene.greenery.count);

        const threadScale = (0.0016 * 0.0031) / hiCellArea;

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiBehindFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(peonyThreadProg);
        gl.bindVertexArray(peonyThreadVAO);
        gl.uniform3f(pLoc.thGrow, peonyGrows[0], peonyGrows[1], peonyGrows[2]);
        gl.uniform3f(pLoc.thBloom, peonyBlooms[0], peonyBlooms[1], peonyBlooms[2]);
        gl.uniform1f(pLoc.thFront, 0.0);
        gl.uniform1f(pLoc.thTime, t);
        gl.uniform1f(pLoc.thMotionScale, mScale);
        gl.uniform2f(pLoc.thHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1f(pLoc.thScale, threadScale);
        gl.uniform2fv(pLoc.thShift0, centerShifts);
        gl.uniform2fv(pLoc.thRest0, restCenters);
        gl.uniform1fv(pLoc.thScaleMod, scaleMods);
        gl.drawArrays(gl.POINTS, 0, peonyScene.threads.count);

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiFrontFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(peonyThreadProg);
        gl.bindVertexArray(peonyThreadVAO);
        gl.uniform1f(pLoc.thFront, 1.0);
        gl.drawArrays(gl.POINTS, 0, peonyScene.threads.count);

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiFinalFBO.fbo);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.useProgram(peonyComposeProg);
        gl.bindVertexArray(emptyVAO);
        const pTextures = [
          hiPetalFBO.textures[0], hiPetalFBO.textures[1], hiBlur2FBO.textures[0],
          hiBlur6FBO.textures[0], hiVeilFBO.textures[0], hiGreenFBO.textures[0],
          hiBehindFBO.textures[0], hiFrontFBO.textures[0],
        ];
        const pUniforms = [
          pLoc.compPetalCol, pLoc.compPetalInfo, pLoc.compBlur2,
          pLoc.compBlur6, pLoc.compVeil, pLoc.compGreen,
          pLoc.compBehind, pLoc.compFront,
        ];
        for (let k = 0; k < 8; k++) {
          gl.activeTexture(gl.TEXTURE0 + k);
          gl.bindTexture(gl.TEXTURE_2D, pTextures[k]);
          gl.uniform1i(pUniforms[k], k);
        }
        gl.uniform1f(pLoc.compTime, t);
        gl.uniform1f(pLoc.compMotionScale, mScale);
        gl.uniform1f(pLoc.compCornerHue, cornerHue);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      const activeHearts = [];
      if (hasRibbons && heartInstances.length > 0) {
        for (let hi = 0; hi < heartInstances.length; hi++) {
          const inst = heartInstances[hi];
          const entry = ribbonEntries[ribbonSlotOrder[hi % 6] % ribbonEntries.length];
          const fade = D.smoothstep(0.45, 2.2, t - inst.delay * 0.45);
          const hx = inst.x + inst.floatAmpX * Math.sin(mt * inst.floatSpeed * 0.72 + inst.phase);
          const hy = inst.y + inst.floatAmpY * Math.cos(mt * inst.floatSpeed + inst.phase);
          const rot = ((inst.tiltDeg * Math.PI) / 180) + 0.055 * Math.sin(mt * 0.68 + inst.phase);
          activeHearts.push({ ...inst, hx, hy, rot, fade, entry });
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiBlurTmpFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(heartBgProg);
        gl.bindVertexArray(emptyVAO);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(hLoc.bgHalo, 0);
        gl.uniform2f(hLoc.bgHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1f(hLoc.bgTime, t);
        gl.uniform1f(hLoc.bgMotionScale, mScale);
        for (const h of activeHearts) {
          if (h.fade < 0.01) continue;
          gl.bindTexture(gl.TEXTURE_2D, h.entry.haloTex);
          gl.uniform2f(hLoc.bgCenter, h.hx, h.hy);
          gl.uniform1f(hLoc.bgScale, h.scale);
          gl.uniform1f(hLoc.bgRot, h.rot);
          gl.uniform1f(hLoc.bgFade, h.fade);
          gl.uniform1f(hLoc.bgPhase, h.phase);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiFrontFBO.fbo);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(heartSplatProg);
        gl.uniform2f(hLoc.spHalf, worldHalf[0], worldHalf[1]);
        gl.uniform1f(hLoc.spTime, t);
        gl.uniform1f(hLoc.spMotionScale, mScale);
        for (const h of activeHearts) {
          if (h.fade < 0.01) continue;
          gl.bindVertexArray(h.entry.vao);
          const weightScale = (h.scale * h.scale) / hiCellArea;
          gl.uniform2f(hLoc.spCenter, h.hx, h.hy);
          gl.uniform1f(hLoc.spScale, h.scale);
          gl.uniform1f(hLoc.spRot, h.rot);
          gl.uniform1f(hLoc.spSway, 4.57 + 0.45 * Math.sin(mt * 0.85 + h.phase));
          gl.uniform1f(hLoc.spFlow, 1.14 + mt * 1.05 + h.phase);
          gl.uniform1f(hLoc.spFade, h.fade);
          gl.uniform1f(hLoc.spWScale, weightScale);
          gl.drawArrays(gl.POINTS, 0, h.entry.mesh.pointCount);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, hiCompFBO.fbo);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.viewport(0, 0, hiCols, hiRows);
        gl.disable(gl.BLEND);
        gl.useProgram(heartComposeProg);
        gl.bindVertexArray(emptyVAO);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, hiBlurTmpFBO.textures[0]);
        gl.uniform1i(hLoc.compBg, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, hiFrontFBO.textures[0]);
        gl.uniform1i(hLoc.compLight, 1);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, hiFinalFBO.textures[0]);
        gl.uniform1i(hLoc.compExCol, 2);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, hiFinalFBO.textures[1]);
        gl.uniform1i(hLoc.compExMeta, 3);
        gl.uniform1f(hLoc.compRibbonHue, ribbonHue);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      const finalAuxFBO = activeHearts.length > 0 ? hiCompFBO : hiFinalFBO;

      gl.bindFramebuffer(gl.FRAMEBUFFER, mergedToneFBO.fbo);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.useProgram(auxMergeProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, toneFBO.textures[0]);
      gl.uniform1i(uLoc.auxBase, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, finalAuxFBO.textures[0]);
      gl.uniform1i(uLoc.auxCol, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, finalAuxFBO.textures[1]);
      gl.uniform1i(uLoc.auxMeta, 2);
      gl.uniform1iv(uLoc.auxEdgeIdx, edgeIdxArr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      let sIdx = 0;
      for (let i = 0; i < sparkleItems.length; i++) {
        const sp = sparkleItems[i];
        const l = flowers[sp.li];
        const bloom = blooms[sp.li];
        const widthScale = 0.55 + 0.45 * bloom;
        const rowIdx = l.curveRowBase + l.pKind[sp.idx];
        const key = (rowIdx * stride + l.pStep[sp.idx]) * 4;
        const sn = curvesData[key], cs = curvesData[key + 1], rad = curvesData[key + 2], h = curvesData[key + 3];
        const lift = l.pLift[sp.idx];
        const radial = rad - lift * cs;
        const height = h + lift * sn;
        const across = l.pAcross[sp.idx] * widthScale;
        const cPhi = l.pCosPhi[sp.idx], sPhi = l.pSinPhi[sp.idx];
        const lx = (radial * cPhi - across * sPhi) * l.size;
        const ly = height * l.size;
        const lz = (radial * sPhi + across * cPhi) * l.size;
        const { mat, origin } = flowerPlacements[sp.li];
        const wp = D.rowVecMulMat([lx, ly, lz], mat);
        starXYData[sIdx * 2] = wp[0] + origin[0];
        starXYData[sIdx * 2 + 1] = wp[1] + origin[1];
        starLightData[sIdx] = D.smoothstep(0.6, 1.0, 0.5 + 0.5 * Math.sin(mt * sp.speed + sp.phase));
        sIdx++;
      }
      for (let i = 0; i < glitterItems.length; i++) {
        const glIt = glitterItems[i];
        const cycle = (mt * glIt.driftSpeed + glIt.phase) % 1.0;
        const dp = [
          glIt.x - pivX + 0.03 * Math.sin(mt * 0.7 + glIt.phase),
          glIt.y - pivY + cycle * 0.25,
          glIt.z - pivZ,
        ];
        const rp = D.rowVecMulMat(dp, turnT);
        starXYData[sIdx * 2] = rp[0] + pivX;
        starXYData[sIdx * 2 + 1] = rp[1] + pivY;
        const fade = Math.sin(Math.PI * cycle);
        starLightData[sIdx] = fade * D.smoothstep(0.55, 1.0, 0.5 + 0.5 * Math.sin(mt * glIt.speed + glIt.phase));
        sIdx++;
      }
      for (let i = 0; i < extraFloatingSparkles.length; i++) {
        const ex = extraFloatingSparkles[i];
        const dp = [ex.x - pivX, ex.y - pivY, ex.z - pivZ];
        const rp = D.rowVecMulMat(dp, turnT);
        starXYData[sIdx * 2] = rp[0] + pivX;
        starXYData[sIdx * 2 + 1] = rp[1] + pivY;
        starLightData[sIdx] = D.smoothstep(0.45, 1.0, 0.5 + 0.5 * Math.sin(mt * ex.speed + ex.phase));
        sIdx++;
      }
      if (peonyScene) {
        for (let i = 0; i < peonySparkles.length; i++) {
          const ps = peonySparkles[i];
          const act = peonyActivePos[ps.peonyIdx];
          const rest = peonyScene.peonies[ps.peonyIdx];
          const sc = act.size / rest.sizeWorld;
          starXYData[sIdx * 2] = act.x + (ps.x - rest.center[0]) * sc;
          starXYData[sIdx * 2 + 1] = act.y + (ps.y - rest.center[1]) * sc;
          starLightData[sIdx] = act.gProg * D.smoothstep(0.58, 1.0, 0.5 + 0.5 * Math.sin(mt * ps.speed + ps.phase));
          sIdx++;
        }
      }
      if (hasRibbons && activeHearts.length > 0) {
        for (const h of activeHearts) {
          const cr = Math.cos(h.rot);
          const sr = Math.sin(h.rot);
          for (const sp of h.entry.mesh.sparkles) {
            const rx = (cr * sp.x - sr * sp.y) * h.scale + h.hx;
            const ry = (sr * sp.x + cr * sp.y) * h.scale + h.hy;
            starXYData[sIdx * 2] = rx;
            starXYData[sIdx * 2 + 1] = ry;
            starLightData[sIdx] = h.fade * D.smoothstep(0.62, 1.0, 0.5 + 0.5 * Math.sin(mt * sp.speed + sp.phase + h.phase));
            sIdx++;
          }
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, sparkFBO.fbo);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (sIdx > 0) {
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(sparkProg);
        gl.bindVertexArray(starVAO);
        gl.bindBuffer(gl.ARRAY_BUFFER, starXYBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, starXYData);
        gl.bindBuffer(gl.ARRAY_BUFFER, starLightBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, starLightData);
        gl.uniform2f(uLoc.sparkWorldHalf, worldHalf[0], worldHalf[1]);
        gl.drawArrays(gl.POINTS, 0, sIdx);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, emitFBO.fbo);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.useProgram(emitProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mergedToneFBO.textures[0]);
      gl.uniform1i(uLoc.emitTone, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, sparkFBO.textures[0]);
      gl.uniform1i(uLoc.emitSpark, 1);
      gl.uniform3f(uLoc.emitNeonGlow, neonGlow[0], neonGlow[1], neonGlow[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, halfEmitFBO.fbo);
      gl.viewport(0, 0, hCols, hRows);
      gl.disable(gl.BLEND);
      gl.useProgram(downsampleProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, emitFBO.textures[1]);
      gl.uniform1i(uLoc.downTex, 0);
      gl.uniform2i(uLoc.downSrcSize, cols, rows);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      runBoxBlur(emitFBO.textures[1], glow0A, glow0B, 2, 2);
      runBoxBlur(halfEmitFBO.textures[0], glowHalfA, glowHalf7, 3, 2);
      runBoxBlur(halfEmitFBO.textures[0], glowHalfB, glowHalf22, 11, 2);

      gl.bindFramebuffer(gl.FRAMEBUFFER, glowSumFBO.fbo);
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.BLEND);
      gl.useProgram(glowSumProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glow0B.textures[0]);
      gl.uniform1i(uLoc.glow0, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glowHalf7.textures[0]);
      gl.uniform1i(uLoc.glow1, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, glowHalf22.textures[0]);
      gl.uniform1i(uLoc.glow2, 2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, outW, outH);
      gl.disable(gl.BLEND);
      gl.useProgram(finalProg);
      gl.bindVertexArray(emptyVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, emitFBO.textures[0]);
      gl.uniform1i(uLoc.finalTone, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mergedToneFBO.textures[1]);
      gl.uniform1i(uLoc.finalEdge, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, glowSumFBO.textures[0]);
      gl.uniform1i(uLoc.finalGlow, 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(uLoc.finalAtlas, 3);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, rampTex);
      gl.uniform1i(uLoc.finalRamp, 4);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, wordTex);
      gl.uniform1i(uLoc.finalWord, 5);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, mariamTex);
      gl.uniform1i(uLoc.finalMariam, 6);

      gl.uniform2i(uLoc.finalGridSize, cols, rows);
      gl.uniform1f(uLoc.finalNumChars, charList.length);
      gl.uniform1i(uLoc.finalBlankIdx, blankIdx);
      gl.uniform1f(uLoc.finalTime, t);
      gl.uniform1f(uLoc.finalMotionScale, mScale);
      gl.uniform1f(uLoc.finalHueShift, hueShift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const estLetters = Math.round((44000 + 18500 * avgBloom) * (cols / 705) * (rows / 248));
      return {
        bloomPct: Math.round(avgBloom * 100),
        lettersCount: estLetters,
      };
    }

    function destroy() {
      const allFBOs = [
        splatFBO, smoothTmpFBO, smoothFBO, antherFBO, toneFBO, mergedToneFBO, sparkFBO, emitFBO,
        hiPetalFBO, hiBlurTmpFBO, hiBlur2FBO, hiBlur6FBO, hiVeilFBO, hiGreenFBO, hiBehindFBO, hiFrontFBO, hiFinalFBO, hiCompFBO,
        glow0A, glow0B, halfEmitFBO, glowHalfA, glowHalfB, glowHalf7, glowHalf22, glowSumFBO,
      ];
      for (const f of allFBOs) {
        if (!f) continue;
        gl.deleteFramebuffer(f.fbo);
        for (const tx of f.textures) gl.deleteTexture(tx);
        if (f.depthRb) gl.deleteRenderbuffer(f.depthRb);
      }
      gl.deleteTexture(atlasTex);
      gl.deleteTexture(mariamTex);
      gl.deleteTexture(rampTex);
      gl.deleteTexture(wordTex);
      gl.deleteTexture(curvesTex);
      gl.deleteTexture(auraTex);
      if (peonyCurvesTex) gl.deleteTexture(peonyCurvesTex);
      for (const re of ribbonEntries) {
        if (re.haloTex) gl.deleteTexture(re.haloTex);
      }
      for (const v of allVAOs) {
        if (v) gl.deleteVertexArray(v);
      }
      for (const b of allBuffers) {
        if (b) gl.deleteBuffer(b);
      }
    }

    return {
      mode: "webgl2",
      width: outW,
      height: outH,
      cols,
      rows,
      stepFrame,
      destroy,
    };
  }

  window.GlowingLiliesGL = {
    createWebGLLiliesSimulation,
  };
})();
