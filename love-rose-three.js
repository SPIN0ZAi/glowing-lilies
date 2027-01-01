/*
 * 143-Language Bloom & Zoom Rose — Three.js Cinematic Engine
 * ACES Filmic Tone Mapping · UnrealBloomPass HDR · Volumetric God Rays · 3D Bokeh Dust
 */
(() => {
  "use strict";

  const THREE_CDN = "https://esm.sh/three@0.170.0";
  const JSM_CDN = "https://esm.sh/three@0.170.0/examples/jsm";

  let threeModulesPromise = null;
  function loadThreeModules() {
    if (!threeModulesPromise) {
      threeModulesPromise = Promise.all([
        import(THREE_CDN),
        import(`${JSM_CDN}/postprocessing/EffectComposer.js`),
        import(`${JSM_CDN}/postprocessing/RenderPass.js`),
        import(`${JSM_CDN}/postprocessing/UnrealBloomPass.js`),
        import(`${JSM_CDN}/postprocessing/OutputPass.js`),
      ]).then(([THREE, EC, RP, UB, OP]) => ({
        THREE,
        EffectComposer: EC.EffectComposer,
        RenderPass: RP.RenderPass,
        UnrealBloomPass: UB.UnrealBloomPass,
        OutputPass: OP.OutputPass,
      }));
    }
    return threeModulesPromise;
  }

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mixScalar = (a, b, t) => a + (b - a) * t;

  async function createThreeRoseSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0, roseStyle = "stardust") {
    const shared = window.LoveRoseGL && window.LoveRoseGL._shared;
    if (!shared) return null;

    const { THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = await loadThreeModules();
    const ROSE_STYLE_ORDER = window.LoveRoseGL.ROSE_STYLE_ORDER || ["stardust", "smoke", "velvet"];
    let styleIdx = Math.max(0, ROSE_STYLE_ORDER.indexOf((roseStyle || "stardust").toLowerCase()));

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    renderer.setSize(outW, outH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = null;

    const aspect = outW / outH;
    const isPortrait = aspect < 0.88;
    const camera = new THREE.PerspectiveCamera(40, aspect, 0.03, 30.0);

    // Build shared rose geometry & textures
    const geomData = shared.buildRoseGeometry();
    const petalTex = new THREE.CanvasTexture(shared.getPetalCanvas());
    petalTex.flipY = false;
    petalTex.wrapS = THREE.RepeatWrapping;
    petalTex.wrapT = THREE.RepeatWrapping;
    petalTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    petalTex.needsUpdate = true;

    const leafTex = new THREE.CanvasTexture(shared.getLeafCanvas());
    leafTex.flipY = false;
    leafTex.wrapS = THREE.ClampToEdgeWrapping;
    leafTex.wrapT = THREE.ClampToEdgeWrapping;
    leafTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    leafTex.needsUpdate = true;

    const nameTex = new THREE.CanvasTexture(nameCanvas);
    nameTex.minFilter = THREE.LinearFilter;
    nameTex.magFilter = THREE.LinearFilter;
    nameTex.needsUpdate = true;

    // 1. Volumetric God-Ray & Cosmic Nebula Backdrop (world-space billboard behind rose)
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgMat = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: aspect },
        uHueShift: { value: hueShift },
        uStyleMode: { value: styleIdx },
        uMacroFade: { value: 0 },
        uNameTex: { value: nameTex },
        uNameFade: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform float uTime, uAspect, uHueShift, uMacroFade, uNameFade;
        uniform int uStyleMode;
        uniform sampler2D uNameTex;

        float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
        }
        float fbm(vec2 p) { return 0.55 * vn(p) + 0.30 * vn(p * 2.03 + 1.7) + 0.15 * vn(p * 4.1 + 3.4); }
        vec3 shiftHue(vec3 col, float angle) {
          if (abs(angle) < 0.001) return col;
          const vec3 k = vec3(0.577350269);
          float c = cos(angle), s = sin(angle);
          return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
        }

        void main() {
          vec2 ctr = uAspect >= 1.15 ? vec2(0.35, 0.68) : vec2(0.50, 0.66);
          vec2 d = (vUv - ctr) * vec2(uAspect, 1.0);
          float dist = length(d);
          float ang = atan(d.y, d.x);

          // Deep cosmic backdrop
          vec3 bg = mix(vec3(0.024, 0.006, 0.036), vec3(0.004, 0.001, 0.009), smoothstep(0.0, 0.95, dist));

          // Volumetric God Rays radiating directly from behind the rose blossom
          float rayNoise = fbm(vec2(ang * 4.5 + uTime * 0.05, dist * 1.6 - uTime * 0.04));
          float shafts = pow(clamp(0.5 + 0.5 * sin(ang * 9.0 + rayNoise * 4.2 - uTime * 0.18), 0.0, 1.0), 3.2);
          float halo = exp(-dist * dist * 5.2) * (0.30 + 0.70 * shafts) * (1.0 - 0.80 * uMacroFade);
          vec3 rayCol = shiftHue(mix(vec3(0.45, 0.07, 0.28), vec3(0.95, 0.32, 0.62), shafts), uHueShift);
          bg += rayCol * halo * 0.24;

          // Subtle silk nebula veil
          float neb = fbm(vUv * vec2(uAspect, 1.0) * 2.1 + vec2(uTime * 0.02, -uTime * 0.015));
          bg += shiftHue(vec3(0.22, 0.05, 0.28), uHueShift) * smoothstep(0.38, 0.85, neb) * 0.24 * (1.0 - 0.7 * uMacroFade);

          // Recipient name in HDR glow
          vec3 nameCol = texture2D(uNameTex, vUv).rgb;
          float fadeName = min(1.0, uTime / 1.4) * (0.90 + 0.10 * sin(uTime * 1.4)) * uNameFade;
          bg += nameCol * fadeName * 1.15;

          gl_FragColor = vec4(bg, 1.0);
        }
      `,
    });
    const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
    bgScene.add(bgMesh);

    // 2. Sculpted 143-Language Rose Petals Mesh
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("aPos", new THREE.BufferAttribute(geomData.aPos, 3));
    petalGeo.setAttribute("aUVMeta", new THREE.BufferAttribute(geomData.aUVMeta, 4));
    petalGeo.setAttribute("aParam", new THREE.BufferAttribute(geomData.aParam, 4));
    petalGeo.setAttribute("aOpen", new THREE.BufferAttribute(geomData.aOpen, 4));
    petalGeo.setAttribute("position", new THREE.BufferAttribute(geomData.aPos, 3));
    petalGeo.setIndex(new THREE.BufferAttribute(geomData.indices, 1));

    const petalMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0.04 },
        uCamEye: { value: new THREE.Vector3() },
        uMeshAlpha: { value: 1 },
        uMacroFade: { value: 0 },
        uHueShift: { value: hueShift },
        uStyleMode: { value: styleIdx },
        uPetalAtlas: { value: petalTex },
      },
      vertexShader: `
        attribute vec3 aPos;
        attribute vec4 aUVMeta;
        attribute vec4 aParam;
        attribute vec4 aOpen;

        uniform float uTime, uBloom;
        varying vec2 vTexUv;
        varying vec2 vLocalUV;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vTier;

        vec3 evalPetal(float u, float v, float tier, float yOff, float localBloom, float phi, float baseR, float H, float angSpan, float tiltOpen, float curlOpen, float pSeed) {
          float sv = v * 2.0 - 1.0;
          float shoulder = pow(max(0.0, cos(sv * 1.40)), 0.46);
          float gentleAsym = 0.012 * sin(sv * 1.8 + pSeed * 6.28318) * u;
          float softWave = 0.011 * cos(sv * 3.0 + pSeed * 6.28318) * u
                         + 0.005 * sin(sv * 4.5 + pSeed * 10.4) * u * u;
          float scallop = 1.0 + softWave + gentleAsym - 0.012 * exp(-sv * sv * 10.0) * u;
          float uEff = clamp(u * (0.34 + 0.66 * shoulder) * scallop, 0.0, 1.04);
          float u01 = clamp(uEff, 0.0, 1.0);

          float belly = sin(pow(u01, 0.76) * 2.62);
          float tipFlick = pow(max(0.0, u01 - 0.74) / 0.26, 2.0) * (0.016 + 0.022 * tier);
          float rClosed = baseR * 0.46 + (0.038 + 0.118 * pow(tier, 0.78)) * belly + tipFlick;
          float yClosed = 0.135 + yOff * 0.65 + uEff * H * (1.02 - 0.05 * tier);

          float cup = (0.082 - 0.020 * tier) * sin(u01 * 3.14159 * 0.88) * (1.0 - sv * sv);
          float lipReflex = curlOpen * pow(max(0.0, u01 - 0.48) / 0.52, 1.82);
          float effTilt = tiltOpen + lipReflex * 0.58;
          float rOpen = baseR + uEff * H * sin(effTilt) + cup * 0.54 + lipReflex * 0.098;
          float yOpen = 0.122 + yOff + uEff * H * cos(effTilt) - lipReflex * 0.118 * (0.4 + 0.6 * tier) - sv * sv * 0.024 * u01;

          float r = mix(rClosed, rOpen, localBloom);
          float y = mix(yClosed, yOpen, localBloom);

          float windWeight = pow(u01, 1.50);
          float wave = 0.012 * sin(uTime * 0.92 + phi * 2.0 + sv * 1.4) + 0.006 * cos(uTime * 1.45 + tier * 6.0);
          r += wave * windWeight * 0.58;
          y += wave * windWeight * 0.40;

          float widthEnv = pow(sin(clamp(u, 0.02, 1.0) * 3.14159 * 0.78), 0.56);
          float spanScale = mix(0.60 + 0.34 * widthEnv, 0.38 + 0.70 * widthEnv, localBloom);
          float gentleTwist = 0.020 * sin(uTime * 0.55 + pSeed * 6.28318) * windWeight;
          float theta = phi + gentleTwist + sv * angSpan * spanScale;

          return vec3(r * sin(theta), y, r * cos(theta));
        }

        void main() {
          float u = aUVMeta.x, v = aUVMeta.y;
          float tier = aPos.x, yOff = aPos.y, delay = aPos.z;
          float localBloom = smoothstep(delay * 0.75, 1.0 - (1.0 - tier) * 0.06, uBloom);
          float phi = aParam.x, baseR = aParam.y, H = aParam.z, angSpan = aParam.w;
          float sOffset = aOpen.x, tOffset = aOpen.y, tiltOpen = aOpen.z, curlOpen = aOpen.w;
          float pSeed = fract(sOffset * 3.71 + tier * 1.9);

          vec3 pos = evalPetal(u, v, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          float du = u < 0.96 ? 0.025 : -0.025;
          float dv = v < 0.96 ? 0.025 : -0.025;
          vec3 pU = evalPetal(u + du, v, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          vec3 pV = evalPetal(u, v + dv, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          vec3 n = normalize(cross((pV - pos) / dv, (pU - pos) / du));

          vec3 c0 = evalPetal(0.55, 0.50, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          vec3 cU = evalPetal(0.60, 0.50, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          vec3 cV = evalPetal(0.55, 0.55, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
          mat4 vp = projectionMatrix * modelViewMatrix;
          float screenDvX = (vp * vec4(cV - c0, 0.0)).x;
          float screenDuY = (vp * vec4(cU - c0, 0.0)).y;
          float vOriented = screenDvX >= 0.0 ? v : (1.0 - v);
          float uOriented = screenDuY >= 0.0 ? (1.0 - u) : u;
          float wScale = 0.28 + 0.72 * sin(clamp(u, 0.0, 1.0) * 2.50);

          vTexUv = vec2(sOffset + (vOriented - 0.5) * wScale * 0.85, tOffset + uOriented * 0.145);
          vLocalUV = vec2(u, v);
          vTier = tier;
          vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
          vNormal = normalize(mat3(modelMatrix) * n);
          gl_Position = vp * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vTexUv, vLocalUV;
        varying vec3 vWorldPos, vNormal;
        varying float vTier;

        uniform float uTime, uMeshAlpha, uMacroFade, uHueShift;
        uniform int uStyleMode;
        uniform vec3 uCamEye;
        uniform sampler2D uPetalAtlas;

        vec3 shiftHue(vec3 col, float angle) {
          if (abs(angle) < 0.001) return col;
          const vec3 k = vec3(0.577350269);
          float c = cos(angle), s = sin(angle);
          return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
        }

        void main() {
          vec2 uv = vTexUv;
          float u = vLocalUV.x, sv = vLocalUV.y * 2.0 - 1.0;
          vec3 tex = texture2D(uPetalAtlas, uv).rgb;
          float stroke = smoothstep(0.32, 0.62, tex.r);
          float halo = tex.b;
          float tierBright = tex.g;

          vec3 n = normalize(vNormal);
          if (!gl_FrontFacing) n = -n;
          vec3 viewDir = normalize(uCamEye - vWorldPos);
          vec3 lightDir = normalize(vec3(-0.35, 0.78, 0.55));
          vec3 backDir = normalize(vec3(0.25, 0.55, -0.80));
          vec3 halfV = normalize(lightDir + viewDir);

          float diff = max(dot(n, lightDir), 0.0);
          float wrap = max(0.0, (dot(n, lightDir) + 0.45) / 1.45);
          float sss = pow(clamp(dot(viewDir, -backDir + n * 0.48), 0.0, 1.0), 2.2) * smoothstep(0.12, 0.95, u);
          float fres = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.0);
          float spec = pow(max(dot(n, halfV), 0.0), 28.0);
          float ao = mix(0.28, 1.0, smoothstep(0.0, 0.50, u)) * mix(0.45, 1.0, vTier);

          // Rich deep ruby-crimson velvet base + backlit subsurface glow
          vec3 base = vec3(0.020, 0.002, 0.010)
                    + vec3(0.24, 0.022, 0.095) * wrap * ao
                    + vec3(0.52, 0.055, 0.20) * (sss * 0.68 + fres * 0.52) * ao
                    + vec3(1.0, 0.72, 0.85) * spec * 0.20 * ao;

          // Razor-sharp glowing 143-language calligraphy embroidery
          vec3 colW = vec3(0.88, 0.30, 0.56);
          vec3 colM = vec3(1.05, 0.65, 0.85);
          vec3 colH = vec3(1.22, 0.96, 1.08);
          vec3 pTint = tierBright > 0.75 ? mix(colM, colH, (tierBright - 0.75) / 0.25) : mix(colW, colM, clamp((tierBright - 0.25) / 0.50, 0.0, 1.0));
          vec3 textGlow = pTint * (stroke * 1.25 + halo * 0.48) * (0.85 + 0.32 * diff) * (0.52 + 0.48 * ao);

          // Luminous scalloped petal rim for UnrealBloomPass
          float pxRim = exp(-pow((1.0 - u) / 0.012, 2.0)) + 0.55 * exp(-pow((1.0 - abs(sv)) / 0.016, 2.0)) * smoothstep(0.22, 0.78, u);
          vec3 rimCol = vec3(1.25, 0.75, 0.98) * min(1.10, pxRim) * (0.65 + 0.40 * ao) * (1.0 - 0.30 * uMacroFade);

          vec3 lit = shiftHue(base + textGlow + rimCol, uHueShift);
          gl_FragColor = vec4(lit * uMeshAlpha, uMeshAlpha);
        }
      `,
    });
    const petalMesh = new THREE.Mesh(petalGeo, petalMat);
    petalMesh.frustumCulled = false;
    scene.add(petalMesh);

    // 3. Botanical Foliage (Stem, Thorns, Sepals, 3-Leaflet Serrated Sprays)
    const leafGeo = new THREE.BufferGeometry();
    leafGeo.setAttribute("aPos", new THREE.BufferAttribute(geomData.fPos, 3));
    leafGeo.setAttribute("aUV", new THREE.BufferAttribute(geomData.fUV, 4));
    leafGeo.setAttribute("aMeta", new THREE.BufferAttribute(geomData.fMeta, 4));
    leafGeo.setAttribute("position", new THREE.BufferAttribute(geomData.fPos, 3));
    leafGeo.setIndex(new THREE.BufferAttribute(geomData.fIndices, 1));

    const leafMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uCamEye: { value: new THREE.Vector3() },
        uMeshAlpha: { value: 1 },
        uOverheadFade: { value: 0 },
        uLeafPBR: { value: leafTex },
      },
      vertexShader: `
        attribute vec3 aPos;
        attribute vec4 aUV, aMeta;
        uniform float uTime;
        varying vec2 vUv;
        varying float vKind, vLocalU, vSv;
        varying vec3 vWorldPos, vNormal;
        void main() {
          vec3 p = aPos;
          float sway = sin(uTime * 1.1 + p.y * 2.5 + p.x * 2.0) * 0.008 * smoothstep(-0.2, -0.9, p.y);
          p.x += sway;
          vUv = aUV.xy; vKind = aUV.z; vLocalU = aUV.w; vSv = aMeta.x;
          vWorldPos = (modelMatrix * vec4(p, 1.0)).xyz;
          vNormal = normalize(mat3(modelMatrix) * aMeta.yzw);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        varying float vKind, vLocalU, vSv;
        varying vec3 vWorldPos, vNormal;
        uniform float uMeshAlpha, uOverheadFade;
        uniform vec3 uCamEye;
        uniform sampler2D uLeafPBR;
        void main() {
          vec3 viewDir = normalize(uCamEye - vWorldPos);
          vec3 n = normalize(vNormal);
          if (!gl_FrontFacing) n = -n;
          float diff = max(dot(n, normalize(vec3(-0.35, 0.78, 0.55))), 0.0);
          float fres = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.1);

          vec3 col;
          float alpha = uMeshAlpha * (1.0 - uOverheadFade);
          if (vKind < 0.5) {
            vec4 pbr = texture2D(uLeafPBR, vUv);
            if (pbr.a < 0.15) discard;
            alpha *= pbr.a;
            vec3 leafCol = mix(vec3(0.02, 0.16, 0.11), vec3(0.14, 0.58, 0.42), pbr.r * 0.8 + diff * 0.4);
            col = leafCol + vec3(0.32, 0.88, 0.68) * (pbr.g * 0.45 + fres * 0.55);
          } else {
            col = vec3(0.04, 0.28, 0.18) * (0.5 + 0.6 * diff) + vec3(0.28, 0.85, 0.62) * fres * 0.75;
          }
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    leafMesh.frustumCulled = false;
    scene.add(leafMesh);

    // 4. 3D Bokeh Stardust & Golden Pollen Vortex (THREE.Points with HDR cores)
    const dustGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(geomData.dustCount * 3);
    const dMeta = new Float32Array(geomData.dustCount);
    for (let i = 0; i < geomData.dustCount; i++) {
      dPos[i * 3] = geomData.dustData[i * 4];
      dPos[i * 3 + 1] = geomData.dustData[i * 4 + 1];
      dPos[i * 3 + 2] = geomData.dustData[i * 4 + 2];
      dMeta[i] = geomData.dustData[i * 4 + 3];
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute("aMeta", new THREE.BufferAttribute(dMeta, 1));

    const dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDpr: { value: dpr },
        uHueShift: { value: hueShift },
      },
      vertexShader: `
        attribute float aMeta;
        uniform float uTime, uDpr;
        varying float vKind, vTwinkle;
        void main() {
          float kind = floor(aMeta);
          float seed = fract(aMeta);
          vec3 p = position;
          float ang = uTime * (kind > 3.5 ? 0.35 : 0.12) + seed * 6.28318;
          if (kind > 3.5 || kind < 1.5) {
            float c = cos(ang * 0.25), s = sin(ang * 0.25);
            p.xz = mat2(c, -s, s, c) * p.xz;
            p.y += sin(uTime * 0.8 + seed * 12.0) * 0.05;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = kind > 3.5 ? 9.0 : (kind > 2.5 ? 11.0 : 5.5);
          gl_PointSize = clamp(sz * uDpr / max(0.4, -mv.z), 1.5, 22.0);
          vKind = kind;
          vTwinkle = 0.45 + 0.55 * sin(uTime * (2.2 + seed * 2.5) + seed * 20.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying float vKind, vTwinkle;
        uniform float uHueShift;
        vec3 shiftHue(vec3 col, float angle) {
          if (abs(angle) < 0.001) return col;
          const vec3 k = vec3(0.577350269);
          float c = cos(angle), s = sin(angle);
          return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
        }
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float bokeh = exp(-r * r * 14.0) + 0.25 * smoothstep(0.48, 0.26, r);
          vec3 col = vKind > 3.5 ? vec3(1.4, 0.95, 0.65) : (vKind > 2.5 ? vec3(1.25, 0.72, 1.05) : vec3(0.95, 0.88, 1.05));
          col = shiftHue(col, uHueShift);
          gl_FragColor = vec4(col * bokeh * vTwinkle, bokeh * vTwinkle);
        }
      `,
    });
    const dustPts = new THREE.Points(dustGeo, dustMat);
    dustPts.frustumCulled = false;
    scene.add(dustPts);

    // 5. EffectComposer with ACES Filmic + UnrealBloomPass
    const composer = new EffectComposer(renderer);
    const bgPass = new RenderPass(bgScene, bgCam);
    const rosePass = new RenderPass(scene, camera);
    rosePass.clear = false;
    rosePass.clearDepth = true;
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(outW, outH), 0.48, 0.52, 0.55);
    const outputPass = new OutputPass();
    composer.addPass(bgPass);
    composer.addPass(rosePass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    let autoTour = true;
    let userYaw = 0.25, userPitch = 0.0, userZoom = 1.0;
    let dragging = false, lastX = 0, lastY = 0;

    const onDown = (e) => { dragging = true; autoTour = false; lastX = e.clientX; lastY = e.clientY; };
    const onMove = (e) => {
      if (!dragging) return;
      userYaw -= (e.clientX - lastX) * 0.008;
      userPitch = clamp(userPitch + (e.clientY - lastY) * 0.006, -0.55, 1.05);
      lastX = e.clientX; lastY = e.clientY;
    };
    const onUp = () => { dragging = false; };
    const onWheel = (e) => {
      e.preventDefault();
      autoTour = false;
      userZoom = clamp(userZoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.55, 4.2);
    };
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    function stepFrame(t) {
      const cycle = t < 32.0 ? t : 6.0 + ((t - 32.0) % 26.0);
      const meshAlpha = t < 1.85 ? smoothstep(0.25, 1.45, t) : 1.0;
      const openWave = t < 1.0 ? 0.04 : t < 6.8 ? 0.04 + 0.94 * smoothstep(1.0, 6.6, t) : 0.96 + 0.04 * Math.sin(t * 0.65);

      let zoomDist, camPitch, camYaw, targetX = 0, targetY = 0, targetZ = 0, macroAmt = 0;
      if (autoTour) {
        const toOverhead = smoothstep(3.4, 11.2, cycle) * (1.0 - smoothstep(24.2, 29.8, cycle));
        const toMidZoom = smoothstep(10.0, 14.8, cycle) * (1.0 - smoothstep(24.4, 29.5, cycle));
        macroAmt = smoothstep(14.0, 17.8, cycle) * (1.0 - smoothstep(23.8, 27.2, cycle));
        const heroEnd = smoothstep(25.0, 30.2, cycle);
        camYaw = (0.36 * smoothstep(2.5, 10.5, cycle) + 0.95 * smoothstep(10.0, 24.5, cycle)) * (1.0 - 0.82 * heroEnd);
        camPitch = mixScalar(mixScalar(0.10 + 1.01 * toOverhead, 0.98, macroAmt), 0.34, heroEnd * (1.0 - macroAmt));
        targetY = mixScalar(mixScalar(isPortrait ? 0.06 : -0.10, 0.24, smoothstep(3.6, 10.6, cycle)), 0.16, macroAmt);
        const wideDist = isPortrait ? 2.75 : 2.38;
        zoomDist = mixScalar(mixScalar(wideDist, isPortrait ? 1.16 : 0.94, toMidZoom), isPortrait ? 0.56 : 0.46, macroAmt);
        targetX = 0.175 * macroAmt * Math.sin(camYaw);
        targetZ = 0.175 * macroAmt * Math.cos(camYaw);
      } else {
        zoomDist = (isPortrait ? 2.45 : 2.15) / userZoom;
        camYaw = userYaw + t * 0.04;
        camPitch = 0.34 + userPitch;
        targetY = userZoom > 1.8 ? 0.20 : (isPortrait ? 0.04 : -0.08);
        macroAmt = smoothstep(2.0, 4.5, userZoom);
      }

      const hideName = smoothstep(8.8, 12.2, cycle) * (1.0 - smoothstep(27.5, 31.0, cycle));
      const worldXShift = aspect >= 1.15 && autoTour ? 0.38 * (1.0 - hideName) * (1.0 - smoothstep(24.5, 27.5, cycle) * 0.35) : 0.0;

      camera.position.set(
        targetX + worldXShift + zoomDist * Math.cos(camPitch) * Math.sin(camYaw),
        targetY + zoomDist * Math.sin(camPitch),
        targetZ + zoomDist * Math.cos(camPitch) * Math.cos(camYaw)
      );
      camera.lookAt(targetX + worldXShift, targetY, targetZ);

      bgMat.uniforms.uTime.value = t;
      bgMat.uniforms.uMacroFade.value = macroAmt;
      bgMat.uniforms.uNameFade.value = autoTour ? 1.0 - hideName * 0.95 : 1.0 - macroAmt * 0.9;
      bgMat.uniforms.uStyleMode.value = styleIdx;

      petalMat.uniforms.uTime.value = t;
      petalMat.uniforms.uBloom.value = openWave;
      petalMat.uniforms.uCamEye.value.copy(camera.position);
      petalMat.uniforms.uMeshAlpha.value = meshAlpha;
      petalMat.uniforms.uMacroFade.value = macroAmt;
      petalMat.uniforms.uStyleMode.value = styleIdx;

      leafMat.uniforms.uTime.value = t;
      leafMat.uniforms.uCamEye.value.copy(camera.position);
      leafMat.uniforms.uMeshAlpha.value = meshAlpha;
      leafMat.uniforms.uOverheadFade.value = smoothstep(9.0, 14.0, cycle) * (1.0 - smoothstep(25.0, 29.0, cycle));

      dustMat.uniforms.uTime.value = t;

      composer.render();

      return {
        bloomPct: Math.min(100, Math.round(openWave * 100)),
        lettersCount: 143,
        hudSecondLabel: "languages",
      };
    }

    function destroy() {
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
      petalGeo.dispose(); petalMat.dispose();
      leafGeo.dispose(); leafMat.dispose();
      dustGeo.dispose(); dustMat.dispose();
      petalTex.dispose(); leafTex.dispose(); nameTex.dispose();
      composer.dispose();
      renderer.dispose();
    }

    return {
      mode: "threejs-rose",
      width: outW,
      height: outH,
      stepFrame,
      toggleTour: () => { autoTour = !autoTour; return autoTour; },
      toggleRoseStyle: () => { styleIdx = (styleIdx + 1) % ROSE_STYLE_ORDER.length; return ROSE_STYLE_ORDER[styleIdx]; },
      setRoseStyle: (next) => { const i = ROSE_STYLE_ORDER.indexOf((next || "").toLowerCase()); if (i >= 0) styleIdx = i; return ROSE_STYLE_ORDER[styleIdx]; },
      getRoseStyle: () => ROSE_STYLE_ORDER[styleIdx],
      destroy,
    };
  }

  window.LoveRoseThree = {
    createThreeRoseSimulation,
  };
})();
