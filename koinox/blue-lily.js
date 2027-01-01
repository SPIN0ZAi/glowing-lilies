/**
 * Blue Spider Lily — "A meadow of blue spider lilies that only blooms in daylight."
 * WebGL2 port for Glowing Lilies & Bouquets.
 *
 * Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 * Source: https://github.com/koinoxlovesentropy/blue-lily
 */
(() => {
  "use strict";

  const SCENE_META = {
    id: "koinox-blue-lily",
    name: "Blue Spider Lily",
    subtitle: "Daylight meadow, sunbeams & golden arc (by koinox)",
    icon: "lily",
    uiPalette: "ice",
    eyebrow: "A meadow that only blooms in daylight",
    defaultQuestion: "{name}… a golden spark is about to wake a meadow of blue spider lilies. Watch the sunrise?",
    okayLabel: "Wake the meadow",
    noLines: [
      "(The sun is already rising behind the clouds)",
      "(Blue spider lilies only bloom when you say yes)",
      "(Click the glowing button to catch the sunrise)",
      "(A whole meadow is waiting for you)",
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
float fbm(vec2 p) {
  return 0.55 * vnoise(p) + 0.28 * vnoise(p * 2.05 + 1.7) + 0.17 * vnoise(p * 4.1 + 3.1);
}
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

// Distance to a recurved spider-lily petal arc
float petalShape(vec2 p, float ang, float len, float curl, float bloom) {
  float ca = cos(ang), sa = sin(ang);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = clamp(q.x / (len * (0.25 + 0.75 * bloom)), 0.0, 1.0);
  float bend = curl * t * t * bloom;
  float dy = abs(q.y - bend);
  float width = 0.015 * sin(t * 3.14159) * (0.65 + 0.35 * (1.0 - t));
  float mask = smoothstep(width + 0.004, width * 0.4, dy) * step(0.0, q.x) * step(q.x, len * (0.25 + 0.75 * bloom));
  return mask * (1.0 - 0.15 * t);
}

void main() {
  float loop = mod(uTime, 15.8);
  float sunrise = smoothstep(0.25, 3.6, loop) * (1.0 - smoothstep(11.6, 15.4, loop));
  float bloom = smoothstep(0.75, 4.2, loop) * (1.0 - smoothstep(11.2, 15.0, loop));
  float fieldBloom = smoothstep(2.8, 6.2, loop) * (1.0 - smoothstep(10.8, 14.4, loop));

  vec2 uv = vUv;
  float horizon = 0.40;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  float flowerX = uAspect >= 1.15 ? -0.22 : 0.0;
  vec2 fp = p - vec2(flowerX, 0.03);

  // Sun position behind the hero lily
  vec2 sunPos = vec2(flowerX + 0.08 * sin(loop * 0.25), -0.02 + 0.10 * sunrise);
  float sunDist = length(p - sunPos);

  // Sky gradient: starry midnight -> golden-azure daylight
  vec3 nightSky = mix(vec3(0.015, 0.02, 0.06), vec3(0.04, 0.06, 0.16), smoothstep(horizon, 1.0, uv.y));
  vec3 daySky = mix(vec3(0.98, 0.84, 0.60), vec3(0.14, 0.42, 0.86), smoothstep(horizon, 0.95, uv.y));
  vec3 sky = mix(nightSky, daySky, sunrise);

  // Clouds
  float cl = fbm(vec2(p.x * 2.2 + loop * 0.03, p.y * 4.5 + 1.2));
  float cloudMask = smoothstep(0.46, 0.72, cl) * smoothstep(horizon, horizon + 0.28, uv.y);
  vec3 cloudCol = mix(vec3(0.08, 0.11, 0.22), vec3(1.0, 0.93, 0.78), sunrise);
  sky = mix(sky, cloudCol, cloudMask * 0.55);

  // God rays from the sun
  float rayAng = atan(p.y - sunPos.y, p.x - sunPos.x);
  float rays = pow(0.5 + 0.5 * sin(rayAng * 18.0 + loop * 0.4), 3.0) * 0.65
             + pow(0.5 + 0.5 * cos(rayAng * 31.0 - loop * 0.25), 5.0) * 0.35;
  float sunGlow = exp(-sunDist * 4.5) * 0.95 + exp(-sunDist * 14.0) * 1.4;
  sky += vec3(1.0, 0.90, 0.62) * (sunGlow + rays * exp(-sunDist * 1.7) * 0.42) * sunrise;
  // Crisp solar disc
  sky += vec3(1.0, 0.96, 0.84) * smoothstep(0.065, 0.052, sunDist) * sunrise * 0.9;

  // Golden strike arc falling from night sky at loop start / end
  float arcVis = 1.0 - sunrise;
  float arcAng = -1.1 + loop * 0.9;
  vec2 arcP = vec2(flowerX + 0.45 * cos(arcAng), 0.25 + 0.32 * sin(arcAng));
  float arcD = length(p - arcP);
  sky += vec3(1.0, 0.84, 0.42) * exp(-arcD * 22.0) * (0.35 + 0.65 * arcVis);

  // Stars at night
  float starCell = hash(floor(uv * vec2(180.0 * uAspect, 180.0)));
  if (starCell > 0.992 && uv.y > horizon) {
    float tw = 0.5 + 0.5 * sin(uTime * 3.0 + starCell * 90.0);
    sky += vec3(0.85, 0.92, 1.0) * tw * (1.0 - sunrise * 0.92);
  }

  // Meadow grass & distant field of blue spider lilies
  vec3 col = sky;
  if (uv.y < horizon + 0.02) {
    float depth = clamp((horizon + 0.02 - uv.y) / (horizon + 0.02), 0.0, 1.0);
    vec3 grassNight = vec3(0.015, 0.04, 0.03);
    vec3 grassDay = mix(vec3(0.16, 0.34, 0.14), vec3(0.45, 0.56, 0.18), exp(-abs(p.x - sunPos.x) * 2.2));
    vec3 meadow = mix(grassNight, grassDay, sunrise);
    float blade = sin(p.x * 420.0 + sin(p.y * 55.0 + uTime * 2.4) * 1.8) * 0.5 + 0.5;
    float blade2 = sin(p.x * 710.0 - cos(p.y * 80.0 + uTime * 1.9) * 1.2) * 0.5 + 0.5;
    meadow *= 0.58 + 0.48 * blade * (0.65 + 0.35 * blade2);

    // Field blue lilies scattered by depth
    float gx = floor((p.x + 2.0) * 14.0 / (0.35 + depth));
    float gy = floor(depth * 11.0);
    float cellSeed = hash(vec2(gx, gy));
    if (cellSeed > 0.42 && depth > 0.06 && depth < 0.78) {
      vec2 center = vec2((gx + 0.5) / (14.0 / (0.35 + depth)) - 2.0, (horizon + 0.02) - (gy + 0.5) / 11.0 * (horizon + 0.02));
      vec2 lp = p - center;
      float sc = (0.28 + 0.72 * depth) * 0.075;
      float fl = smoothstep(sc, sc * 0.2, length(lp * vec2(0.85, 1.4)));
      vec3 fieldBlue = mix(vec3(0.12, 0.35, 0.95), vec3(0.65, 0.86, 1.0), fieldBloom);
      meadow = mix(meadow, fieldBlue, fl * (0.3 + 0.7 * fieldBloom));
    }
    col = mix(col, meadow, smoothstep(horizon + 0.02, horizon - 0.01, uv.y));
  }

  // Hero Blue Spider Lily stem
  float sway = 0.014 * sin(uTime * 1.4) * smoothstep(-0.5, 0.05, fp.y);
  float stemD = abs(fp.x - sway * (fp.y + 0.55));
  float stemMask = smoothstep(0.0085, 0.004, stemD) * step(fp.y, 0.02);
  vec3 stemCol = mix(vec3(0.04, 0.16, 0.09), vec3(0.14, 0.44, 0.20), sunrise);
  col = mix(col, stemCol, stemMask);

  // Hero petals (6 recurved blue petals with golden sunlit veins)
  float petalGlow = 0.0;
  float petalMask = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ang = -0.35 + fi * 1.0472 + 0.06 * sin(uTime * 1.1 + fi);
    float curl = (mod(fi, 2.0) < 0.5 ? 0.075 : -0.065);
    float pm = petalShape(fp - vec2(sway * 0.55, 0.02), ang, 0.22, curl, bloom);
    petalMask = max(petalMask, pm);
    petalGlow += pm * (0.5 + 0.5 * sin(length(fp) * 55.0));
  }

  // Sweeping long blue stamens with golden anthers
  float stamenMask = 0.0;
  float antherMask = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float a = 0.55 + (fi - 2.5) * 0.44 + 0.05 * sin(uTime * 1.5 + fi);
    float sLen = (0.26 + 0.06 * sin(fi * 2.1)) * (0.2 + 0.8 * bloom);
    vec2 dir = vec2(cos(a), sin(a));
    vec2 q = fp - vec2(sway * 0.55, 0.02);
    float proj = clamp(dot(q, dir), 0.0, sLen);
    float d = length(q - dir * proj);
    stamenMask = max(stamenMask, smoothstep(0.0032, 0.001, d));
    antherMask = max(antherMask, smoothstep(0.009, 0.004, length(q - dir * sLen)));
  }

  vec3 petalBlue = mix(vec3(0.08, 0.28, 0.88), vec3(0.32, 0.68, 1.0), 0.5 + 0.5 * sunrise);
  vec3 veinGold = vec3(1.0, 0.90, 0.55) * (0.35 + 0.65 * sunrise);
  vec3 heroCol = mix(petalBlue, veinGold, clamp(petalGlow * 0.45, 0.0, 0.65));
  heroCol = shiftHue(heroCol, uHueShift);

  col = mix(col, heroCol, petalMask);
  col = mix(col, shiftHue(vec3(0.45, 0.78, 1.0), uHueShift), stamenMask * 0.85);
  col = mix(col, vec3(1.0, 0.84, 0.32), antherMask);

  // Glowing recipient name overlay
  vec3 nameCol = texture(uNameTex, uv).rgb;
  float nameFade = min(1.0, uTime / 1.5) * (0.88 + 0.12 * sin(uTime * 1.4));
  col += nameCol * nameFade * 0.95;

  col = col / (1.0 + col * 0.16);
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

      const loop = t % 15.8;
      const bloomPct = Math.round(Math.max(0, Math.min(1, (loop - 0.75) / 3.45)) * (1 - Math.max(0, Math.min(1, (loop - 11.2) / 3.8))) * 100);
      return { bloomPct, lettersCount: 210, hudSecondLabel: "lilies" };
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
