/**
 * Required Notice: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)
 *
 * Blue Spider Lily — "A meadow of blue spider lilies that only blooms in daylight."
 * Faithful WebGL2 (#version 300 es) port of koinoxlovesentropy/blue-lily.
 * Source: https://github.com/koinoxlovesentropy/blue-lily
 *
 * License: PolyForm Noncommercial License 1.0.0 (NOT MIT)
 * Terms: https://polyformproject.org/licenses/noncommercial/1.0.0
 * Full license text: ./LICENSE-POLYFORM-NC-1.0.0.txt
 * Release status: EXCLUDED from MIT release builds by default (scripts/build-release.mjs).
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

  // Exact timeline & constants from blue_lily.py
  const FPS = 60;
  const FRAMES = 948;
  const T_END = 982 / FPS; // 16.3667 s
  const BEAT = T_END / 18;
  const T_HIT = 0.36;
  const BEATS = [T_HIT + 4 * BEAT, T_HIT + 6 * BEAT, T_HIT + 8 * BEAT];
  const WAKE = 0.78;
  const SLEEP = 11.55;
  const DUSK = 10.55;
  const LILIES = 90;
  const HERO_GRAINS = 14000;
  const GRASS = 18000;

  const EYE_Y = 0.95;
  const DIST = 2.8;
  const TAN = 0.36;
  const SHIFT = -0.12;
  const FAR = 45.0;
  const SCALE = 0.068;
  const SPOT = [-0.296, 0.963, -0.3];
  const DISC = 0.043;

  const SWING = [
    [-5, 1020], [-1.1, 226], [-0.85, 185], [-0.62, 148], [-0.4, 85],
    [-0.2, 20], [0, -20], [0.1, -32], [T_HIT, -60], [0.62, -76], [1.3, -84],
  ];

  function createRng(seed) {
    let s = seed >>> 0;
    const rand = () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      rand,
      uniform(a, b) { return a + (b - a) * rand(); },
      normal(mu, sig) {
        const u = Math.max(1e-6, rand());
        const v = rand();
        return mu + sig * Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * v);
      },
      beta(a, b) {
        // Johnk / Gamma approximation for beta(1.7, 1.2)
        const ga = Math.pow(Math.max(1e-6, rand()), 1 / a);
        const gb = Math.pow(Math.max(1e-6, rand()), 1 / b);
        return ga / (ga + gb + 1e-9);
      },
    };
  }

  function ease(a, b, x) {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  }

  function curve(t, kv) {
    if (t <= kv[0][0]) return kv[0][1];
    if (t >= kv[kv.length - 1][0]) return kv[kv.length - 1][1];
    const n = kv.length;
    const h = [];
    const d = [];
    for (let i = 0; i < n - 1; i++) {
      h.push(kv[i + 1][0] - kv[i][0]);
      d.push((kv[i + 1][1] - kv[i][1]) / h[i]);
    }
    const m = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) {
      const p = d[i - 1] * d[i];
      if (p > 0) m[i] = (2 * p) / (d[i - 1] + d[i]);
    }
    let idx = 0;
    for (let i = 0; i < n - 1; i++) {
      if (t <= kv[i + 1][0]) { idx = i; break; }
    }
    const s = (t - kv[idx][0]) / h[idx];
    const u = m[idx] * h[idx];
    const v = m[idx + 1] * h[idx];
    const e = kv[idx + 1][1] - kv[idx][1];
    const r = u + v - 2 * e;
    return kv[idx][1] + s * (u + s * (e - u - r + s * r));
  }

  function computeMoments() {
    const b = FRAMES / FPS / 20;
    const x = [0, T_HIT, T_HIT + 4 * b, T_HIT + 6 * b, T_HIT + 8 * b, T_HIT + 12 * b, FRAMES / FPS];
    const y = [0, T_HIT, BEATS[0], BEATS[1], BEATS[2], DUSK, T_END];
    const m = [];
    const h = [];
    for (let i = 0; i < x.length - 1; i++) {
      h.push(x[i + 1] - x[i]);
      m.push((y[i + 1] - y[i]) / h[i]);
    }
    const g = [1];
    for (let i = 0; i < m.length - 1; i++) g.push(2 / (1 / m[i + 1] + 1 / m[i]));
    g.push(1);
    const out = new Float32Array(FRAMES);
    for (let f = 0; f < FRAMES; f++) {
      const t = f / FPS;
      let i = 0;
      while (i < x.length - 2 && t >= x[i + 1]) i++;
      const u = (t - x[i]) / h[i];
      out[f] =
        y[i] * (1 + 2 * u) * (1 - u) * (1 - u) +
        h[i] * g[i] * u * (1 - u) * (1 - u) +
        y[i + 1] * u * u * (3 - 2 * u) -
        h[i] * g[i + 1] * u * u * (1 - u);
    }
    return out;
  }

  function sun(t) {
    const x = -0.10 + 0.0171 * (t - T_HIT);
    const y = curve(t, [[0.3, -0.045], [1.2, -0.018], [4, 0.046], [7.63, 0.134], [10.9, 0.040], [12.2, -0.052]]);
    return [x, y];
  }

  function sunlight(depth) {
    const far = Math.log(depth / DIST) / Math.log(FAR / DIST);
    return [BEATS[0] + 1.5 * (1 - far), DUSK + 1.0 * far];
  }

  function rise(depth) {
    const k = Math.max(0, Math.min(1, (depth - 3) / (FAR - 3)));
    return 0.5 * k * k * (3 - 2 * k);
  }

  function arcPoint(t) {
    const turn = (curve(t, SWING) * Math.PI) / 180;
    const k = ease(-0.35, 0.30, t);
    const size = 0.27 + 0.83 * k;
    const hit = (-60 * Math.PI) / 180;
    const x = (SPOT[0] - 1.1 * Math.cos(hit)) * k;
    const top = SPOT[1] - 1.1 * Math.sin(hit);
    const y = 1.47 + (top - 1.47) * k;
    const z = 0.1 * Math.sin(turn + 1) * (1 - k) + SPOT[2] * k;
    return [x + size * Math.cos(turn), y + size * Math.sin(turn), z];
  }

  function makeField(spread = 1) {
    const g = createRng(12);
    const lilies = [];
    const target = Math.round(LILIES * spread);
    let guard = 0;
    while (lilies.length < target && guard++ < 8000 * spread) {
      const depth = 4.6 * Math.pow(FAR / 4.6, g.rand());
      const x = g.uniform(-1, 1) * (0.22 * depth + 0.2) * spread;
      const size = g.uniform(0.40, 0.56);
      const gap = 0.40 + 0.010 * depth;
      if (lilies.every((q) => Math.hypot(x - q[0], depth - q[1]) > gap)) {
        lilies.push([x, depth, size]);
      }
    }
    lilies.sort((a, b) => a[1] - b[1]);

    // 12 floats per lily packed as 3 RGBA32F texels wide x (1 + lilies.length) rows tall
    const count = 1 + lilies.length;
    const data = new Float32Array(count * 12);
    data.set([0, 0, 1.12, SCALE, 0.30, 0.37, WAKE, SLEEP, 0, DIST, 1, 0], 0);
    for (let i = 0; i < lilies.length; i++) {
      const [x, depth, size] = lilies[i];
      const [comes, leaves] = sunlight(depth);
      data.set(
        [
          x, DIST - depth, g.uniform(0.34, 0.64), SCALE * size,
          g.uniform(0, 6.28), g.rand(), comes + g.uniform(0.0, 0.3), leaves + g.uniform(-0.1, 0.25),
          rise(depth), depth, g.uniform(0.80, 1.04), 0,
        ],
        (i + 1) * 12
      );
    }
    return { data, count };
  }

  function makeGrains(fieldData, fieldCount) {
    const g = createRng(3);
    const chunks = [];
    let total = 0;
    for (let i = 0; i < fieldCount; i++) {
      const depth = fieldData[i * 12 + 9];
      const n = i === 0 ? HERO_GRAINS : Math.max(90, Math.min(2200, Math.floor(2200 * Math.pow(5 / depth, 1.5))));
      const arr = new Float32Array(n * 8);
      for (let k = 0; k < n; k++) {
        const isThread = g.rand() < 0.22;
        const s = isThread ? g.uniform(0.5, 1.0) : g.beta(1.7, 1.2);
        const part = isThread ? 36 + Math.floor(g.rand() * 42) : Math.floor(g.rand() * 36);
        arr[k * 8] = i;
        arr[k * 8 + 1] = part;
        arr[k * 8 + 2] = s;
        arr[k * 8 + 3] = g.uniform(-1, 1);
        arr[k * 8 + 4] = g.rand();
        arr[k * 8 + 5] = g.rand();
        arr[k * 8 + 6] = g.rand();
        arr[k * 8 + 7] = g.rand();
      }
      chunks.push(arr);
      total += n;
    }
    const out = new Float32Array(total * 8);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return { data: out, count: total };
  }

  function makeGrass(spread = 1) {
    const g = createRng(5);
    const count = Math.round(GRASS * spread);
    const out = new Float32Array(count * 8);
    for (let i = 0; i < count; i++) {
      const d = 1.5 * Math.pow(FAR / 1.5, Math.pow(g.rand(), 0.8));
      const x = g.uniform(-1, 1) * (0.23 * d + 0.15) * spread;
      const clump = 0.62 + 0.38 * Math.sin(x * 5.1 + 1.7 * Math.sin(d * 3.1)) * Math.sin(d * 4.3 + x * 2.0);
      const h = g.uniform(0.09, 0.26) * clump * (1 + d / 28);
      out[i * 8] = x;
      out[i * 8 + 1] = DIST - d;
      out[i * 8 + 2] = h;
      out[i * 8 + 3] = g.rand();
      out[i * 8 + 4] = rise(d);
      out[i * 8 + 5] = g.normal(0, 0.35);
      out[i * 8 + 6] = g.normal(0, 0.35);
      out[i * 8 + 7] = d;
    }
    return { data: out, count };
  }

  function buildPathTable() {
    const wideN = 1152;
    const raw = [[], [], []];
    for (let i = 0; i < wideN; i++) {
      const x = -5.4 + (7.2 * i) / (wideN - 1);
      const p = arcPoint(x);
      raw[0].push(p[0]); raw[1].push(p[1]); raw[2].push(p[2]);
    }
    const bell = [];
    let bSum = 0;
    for (let k = -40; k <= 40; k++) { const w = Math.exp(-0.5 * Math.pow(k / 13, 2)); bell.push(w); bSum += w; }
    const table = new Float32Array(1024 * 4);
    for (let ch = 0; ch < 3; ch++) {
      const conv = new Float64Array(wideN);
      for (let i = 0; i < wideN; i++) {
        let acc = 0;
        for (let k = -40; k <= 40; k++) {
          const idx = Math.max(0, Math.min(wideN - 1, i + k));
          acc += raw[ch][idx] * (bell[k + 40] / bSum);
        }
        conv[i] = acc;
      }
      for (let i = 0; i < 1024; i++) {
        const x = -5.0 + (6.4 * i) / 1023;
        const fIdx = ((x + 5.4) / 7.2) * (wideN - 1);
        const k0 = Math.max(0, Math.min(wideN - 2, Math.floor(fIdx)));
        const frac = fIdx - k0;
        table[i * 4 + ch] = conv[k0] + (conv[k0 + 1] - conv[k0]) * frac;
      }
    }
    return table;
  }

  function grid(rows, cols) {
    const verts = new Float32Array((rows + 1) * (cols + 1) * 2);
    let vp = 0;
    for (let i = 0; i <= rows; i++) {
      const s = i / rows;
      for (let j = 0; j <= cols; j++) {
        verts[vp++] = s;
        verts[vp++] = -1 + (2 * j) / cols;
      }
    }
    const idx = new Uint32Array(rows * cols * 6);
    let ip = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const k = i * (cols + 1) + j;
        idx[ip++] = k; idx[ip++] = k + 1; idx[ip++] = k + cols + 1;
        idx[ip++] = k + 1; idx[ip++] = k + cols + 2; idx[ip++] = k + cols + 1;
      }
    }
    return { verts, idx };
  }

  function createSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      depth: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    const extFloat = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    const W = Math.max(360, Math.round(viewportW * dpr));
    const H = Math.max(360, Math.round(viewportH * dpr));
    canvas.width = W;
    canvas.height = H;

    const fill = {
      "@LOOP@": T_END.toFixed(7),
      "@B1@": BEATS[0].toFixed(5),
      "@B2@": BEATS[1].toFixed(5),
      "@DUSK@": String(DUSK),
      "@DISC@": String(DISC),
    };
    const sub = (s) => {
      let out = s;
      for (const [k, v] of Object.entries(fill)) out = out.split(k).join(v);
      return out;
    };

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 uv;
void main() {
  vec2 p = POS[gl_VertexID];
  uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

    const COMMON = sub(`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;

uniform float T, FOC, ASP, SHY, LI, SI, D, HEART, VEIN, VI, DEW, LINE, SPREAD;
uniform vec2 S;
uniform vec3 EYE, LP, SC;
uniform sampler2D uFieldTex, uPathTex;

const float PI = 3.14159265, LOOP = @LOOP@;
const vec3 GOLD = vec3(1.0, 0.62, 0.20), PALE = vec3(1.0, 0.80, 0.46);

vec4 getFA(int l) { return texelFetch(uFieldTex, ivec2(0, l), 0); }
vec4 getFB(int l) { return texelFetch(uFieldTex, ivec2(1, l), 0); }
vec4 getFC(int l) { return texelFetch(uFieldTex, ivec2(2, l), 0); }

float h1(float x) { x = fract(x * 0.1031); x *= x + 33.33; x *= x + x; return fract(x); }
float h2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return vn(p) * 0.52 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.7) * 0.14 + vn(p * 8.3 + 1.9) * 0.07; }

vec4 lens(vec3 p) {
  vec3 q = p - EYE;
  float z = -q.z;
  return vec4(q.x * FOC / ASP, q.y * FOC + SHY * z, z * (60.05 / 59.95) - 6.0 / 59.95, z);
}
vec2 pixel(vec3 p) { vec4 c = lens(p); return c.xy / c.w * vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)}); }
vec3 sundir() { return normalize(vec3(S.x, S.y + 0.02, -1.0)); }
float hill(float depth) { return 0.5 * smoothstep(3.0, 45.0, depth); }

float lit(vec3 p) {
  float depth = EYE.z - p.z, far = clamp(log(max(depth, 1.0) / 2.8) / log(45.0 / 2.8), 0.0, 1.0);
  float tall = smoothstep(0.55, 1.0, p.y - hill(depth));
  float a = mix(@B1@ + 1.5 * (1.0 - far), 0.70, tall), b = mix(@DUSK@ + 1.0 * far, 11.75, tall);
  return smoothstep(-0.45, 0.65, T - a) * (1.0 - smoothstep(-0.55, 0.55, T - b));
}
float gust(vec2 p, float t) {
  float q = t - @B2@ + 0.05, c = q * 3.7 - 1.5 - 0.08 * (2.8 - p.y);
  return q < 0.0 ? 0.0 : exp(-(p.x - c) * (p.x - c) * 0.9) * exp(-q * 0.55) * smoothstep(0.0, 0.45, q);
}
vec3 breeze(vec2 p, float t) {
  float w = 2.0 * PI * t / LOOP;
  vec3 b = vec3(sin(w * 3.0 + p.x * 1.3 + p.y * 0.7) + 0.5 * sin(w * 7.0 + p.x * 2.9), 0.0, 0.6 * sin(w * 4.0 + p.y * 1.1 + p.x)) * 0.016;
  float q = t - @B2@ - 0.3 - p.x * 0.19;
  return b + vec3(gust(p, t) * 0.065 - (q > 0.0 ? 0.020 * exp(-q * 1.3) * sin(q * 6.0) : 0.0), 0.0, 0.0);
}

float seedof(int l, int i) { return h1(getFB(l).y * 913.7 + float(i) * 17.31); }
float awake(int l, float t) { vec4 fb = getFB(l); return smoothstep(-0.5, 1.5, t - fb.z) * (1.0 - smoothstep(0.2, 2.6, t - fb.w)); }
float opening(int l, int f, float t, float late, float soft) {
  bool hero = l == 0;
  vec4 fb = getFB(l), fc = getFC(l);
  float x = (t - fb.z - (hero ? 0.22 : 0.07) * float(f) - late) / (hero ? 1.30 : 1.15);
  float y = x <= 0.0 ? 0.0 : smoothstep(0.0, 0.36, x) * (1.0 - exp(-soft * x) * cos(5.0 * x));
  float z = clamp((t - fb.w - (hero ? 0.13 : 0.06) * float(5 - f) + late) / (hero ? 1.75 : 1.35), 0.0, 1.0);
  return y * fc.z * (1.0 - z * z * z * (z * (6.0 * z - 15.0) + 10.0));
}
vec3 stem(int l, float s, float t) {
  vec4 a = getFA(l), fb = getFB(l), fc = getFC(l);
  vec3 b = breeze(a.xy, t) * (0.5 + a.z);
  float r = h1(fb.y * 77.0) - 0.5, nod = 1.0 - awake(l, t);
  b += vec3(r, 0.0, 0.0) * 0.10 * a.z + vec3((r > 0.0 ? 1.0 : -1.0) * 0.045, -0.030, 0.02) * nod * a.z;
  return vec3(a.x, fc.x + a.z * s, a.y) + b * s * s;
}
struct Floret { vec3 o, a, t, v; float open, ped; };
Floret floret(int l, int f, float t, float late, float soft) {
  Floret r;
  vec4 fa = getFA(l), fb = getFB(l);
  r.open = opening(l, f, t, 0.0, 4.4);
  float k = clamp(r.open, 0.0, 1.08), phi = fb.x + float(f) * PI / 3.0 + (seedof(l, f) - 0.5) * 0.30;
  float el = mix(1.36, mix(-0.02, 0.42, seedof(l, f + 9)), smoothstep(0.0, 1.0, k * 1.2));
  r.t = vec3(-sin(phi), 0.0, cos(phi));
  r.a = cos(el) * vec3(cos(phi), 0.0, sin(phi)) + vec3(0.0, sin(el), 0.0);
  r.v = cross(r.a, r.t);
  r.ped = mix(0.55, 1.75, k) * fa.w;
  r.o = stem(l, 1.0, t) + r.a * r.ped;
  r.open = opening(l, f, t, late, soft);
  return r;
}
vec3 bract(int l, int part, float s, float u, float t) {
  float sc = getFA(l).w, phi = getFB(l).x + 0.4 + float(part - 36) * 2.6;
  vec3 r = vec3(cos(phi), 0.0, sin(phi)), b = vec3(-sin(phi), 0.0, cos(phi)), p = stem(l, 1.0, t) - vec3(0.0, 0.10 * sc, 0.0);
  float len = mix(1.5, 2.1, seedof(l, part)) * sc, ds = s / 10.0;
  for (int i = 0; i < 10; i++) {
    float a = 0.75 + 2.0 * pow((float(i) + 0.5) * ds, 0.8);
    p += (cos(a) * vec3(0.0, 1.0, 0.0) + sin(a) * r) * ds * len;
  }
  float w = 0.30 * sc * pow(s + 1e-5, 0.25) * pow(max(1.0 - s, 0.0), 0.8) * 1.3;
  return p + b * u * w + vec3(0.0, 0.5, 0.0) * u * u * w + r * w * 0.25 * sin(s * 17.0 + u * 2.0);
}
vec3 petal(int l, int part, float s, float u, float t) {
  if (part >= 36) return bract(l, part, s, u, t);
  int f = part / 6, k = part % 6;
  float sc = getFA(l).w, r1 = seedof(l, part + 30), r2 = seedof(l, part + 70), r3 = seedof(l, part + 110);
  Floret q = floret(l, f, t, 0.0, 4.4);
  float o = q.open, c = clamp(o, 0.0, 1.0);
  float beta = float(k) * PI / 3.0 + seedof(l, f + 20) * 6.28 + (r1 - 0.5) * 0.24;
  vec3 e = cos(beta) * q.t + sin(beta) * q.v, B = cross(q.a, e);
  float psi0 = mix(0.34, 0.55, o), curl = mix(-0.86, 2.75, o) * mix(0.86, 1.12, r2);
  float len = mix(2.7, 4.6, c) * mix(0.92, 1.08, r3) * sc;
  float wide = mix(0.34, 0.37, c) * sc * pow(s + 1e-5, 0.42) * pow(max(1.0 - s, 0.0), 0.55) * 1.93;
  vec3 p = q.o;
  float ds = s / 14.0;
  for (int i = 0; i < 14; i++) {
    float a = psi0 + curl * pow((float(i) + 0.5) * ds, 1.6);
    p += (cos(a) * q.a + sin(a) * e) * ds * len;
  }
  float a = psi0 + curl * pow(s + 1e-5, 1.6), tw = (r1 - 0.5) * 1.1 * c * s;
  vec3 d = cos(a) * q.a + sin(a) * e, n = cross(d, B), B2 = cos(tw) * B + sin(tw) * n, n2 = cos(tw) * n - sin(tw) * B;
  float edge = pow(abs(u) + 1e-5, 1.5) * smoothstep(0.0, 0.3, s) * mix(0.01, 0.125, c) * sc;
  float ruffle = edge * sin(2.0 * PI * 2.6 * s + r2 * 6.28 + 1.6 * u);
  if (l == 0) ruffle += edge * 0.30 * sin(2.0 * PI * 7.3 * s + r3 * 6.28 + (u > 0.0 ? 2.0 : 0.0)) * abs(u);
  return p + B2 * wide * u + n2 * (ruffle - 0.30 * wide * u * u);
}
vec3 thread(int l, int part, float s, float t) {
  int f = part / 7, k = part % 7;
  float r1 = seedof(l, part + 150), r2 = seedof(l, part + 190), sc = getFA(l).w;
  Floret q = floret(l, f, t, 0.12, 2.8);
  float o = q.open, c = clamp(o, 0.0, 1.0), beta = (float(k) + 0.5) * PI / 3.0 + seedof(l, f + 20) * 6.28 + (r1 - 0.5) * 0.3;
  vec3 e = cos(beta) * q.t + sin(beta) * q.v;
  if (k == 6) e *= 0.2;
  vec3 a = normalize(cos(0.30) * q.a + sin(0.30) * e);
  vec3 b = normalize(vec3(0.0, 0.95, 0.0) + 0.62 * q.a + mix(0.35, 0.65, r2) * e);
  float len = mix(1.2, k == 6 ? 7.0 : 6.6, smoothstep(0.0, 1.0, c)) * mix(0.88, 1.08, r1) * sc, ds = s / 12.0;
  vec3 p = q.o;
  for (int i = 0; i < 12; i++)
    p += normalize(mix(a, b, clamp(pow((float(i) + 0.5) * ds, 1.2) * o, 0.0, 1.25))) * ds * len;
  return p;
}
float cut(float x, float a, float w) { return smoothstep(a - w, a + w, x); }
vec3 way(float x) {
  float i = clamp((x + 5.0) / 6.4, 0.0, 1.0) * 1023.0;
  int k = min(int(i), 1022);
  return mix(texelFetch(uPathTex, ivec2(k, 0), 0).xyz, texelFetch(uPathTex, ivec2(k + 1, 0), 0).xyz, i - float(k));
}
vec3 mist(vec3 c, vec3 p) {
  float depth = EYE.z - p.z, high = p.y - hill(depth);
  vec2 q = (p.xy - EYE.xy) / max(depth, 0.1) - S;
  float near = exp(-length(q * vec2(0.7, 1.0)) / 0.085);
  vec3 air = vec3(0.0022, 0.0062, 0.019) + D * (vec3(0.010, 0.060, 0.150) + SC * (0.030 + 0.42 * near * SI));
  float k = 1.0 - exp(-max(depth - 4.5, 0.0) / mix(60.0, 46.0, D));
  k = max(k, 0.42 * D * exp(-max(high, 0.0) / 0.16) * smoothstep(5.0, 24.0, depth) * (0.55 + 0.9 * vn(vec2(p.x * 0.5 + T * 0.05, depth * 0.35))));
  return mix(c, air, clamp(k, 0.0, 0.9));
}
`);

    const SHADE = `
uniform sampler2DShadow SHADOW;
vec3 fromsun(vec3 p) {
  vec3 l = sundir(), r = normalize(cross(vec3(0, 1, 0), l)), u = cross(l, r), q = p - vec3(0, 1.17, 0);
  return vec3(dot(q, r), dot(q, u), -dot(q, l)) / vec3(0.62, 0.62, 1.3);
}
float shadow(vec3 p) {
  vec3 q = fromsun(p) * 0.5 + 0.5;
  float a = 0.0;
  for (int i = 0; i < 9; i++) a += texture(SHADOW, vec3(q.xy + (vec2(i % 3, i / 3) - 1.0) * 0.0011, q.z - 0.0045));
  return a / 9.0;
}
`;

    const PETAL_VS = COMMON + `
layout(location = 0) in vec2 st;
uniform int BASE;
out vec3 P, N, A;
out vec2 ab;
flat out ivec2 id;
out float back;
void main() {
  int l = BASE + gl_InstanceID / 38, part = gl_InstanceID % 38;
  float s = st.x, u = st.y;
  P = petal(l, part, s, u, T);
  vec3 E = petal(l, part, min(s + 0.02, 1.0), u * 0.98, T) - petal(l, part, max(s - 0.02, 0.0), u * 0.98, T);
  float m = clamp(s, 0.03, 0.97);
  A = petal(l, part, m, min(u + 0.12, 1.0), T) - petal(l, part, m, max(u - 0.12, -1.0), T);
  N = normalize(cross(E, A) + 1e-9);
  A = normalize(A + 1e-9);
  vec3 c = stem(l, 1.0, T);
  back = dot(P - c, normalize(EYE - c)) / getFA(l).w;
  ab = st;
  id = ivec2(l, part);
  gl_Position = lens(P);
}`;

    const PETAL_FS = COMMON + SHADE + `
in vec3 P, N, A;
in vec2 ab;
flat in ivec2 id;
in float back;
out vec4 o;
void main() {
  int l = id.x;
  bool leaf = id.y >= 36, hero = l == 0;
  float s = clamp(ab.x, 0.0, 1.0), u = min(abs(ab.y), 1.0), depth = EYE.z - P.z, seed = seedof(l, id.y + 300);
  float px = fwidth(ab.y) + 1e-4;
  vec3 v = normalize(EYE - P), n = normalize(N + 1e-9), L = sundir();
  n *= dot(n, v) < 0.0 ? -1.0 : 1.0;
  float nv = clamp(dot(n, v), 0.0, 1.0), open = clamp(opening(l, min(id.y, 35) / 6, T, 0.0, 4.4), 0.0, 1.0);
  float sun = lit(P) * SI, sh = hero ? shadow(P + n * 0.004) : mix(0.25, 1.0, smoothstep(2.2, -1.5, back));
  float wob = (vn(vec2(s * 6.0 + seed * 40.0, ab.y * 1.5)) - 0.5) * 0.16;

  float ao = smoothstep(-3.4, 2.0, back) * 0.6 + 0.4 * smoothstep(0.02, 0.34, s);
  float key = (dot(n, normalize(vec3(-0.55, 0.62, 0.60))) * 0.5 + 0.5) * mix(0.62, 1.0, ao) + wob;
  float w = fwidth(key) * 0.8 + 0.006;
  vec3 shade = mix(vec3(0.0006, 0.0060, 0.062), vec3(0.0008, 0.0120, 0.165), D);
  vec3 body = mix(vec3(0.0010, 0.0240, 0.235), vec3(0.0010, 0.0480, 0.500), D);
  vec3 light = mix(vec3(0.0040, 0.0850, 0.560), vec3(0.0100, 0.1450, 0.880), D);
  if (seed > 0.6) body *= vec3(1.0, 1.18, 1.08);
  if (leaf) { shade = vec3(0.012, 0.012, 0.010); body = vec3(0.036, 0.030, 0.014); light = vec3(0.110, 0.075, 0.026); }
  vec3 c = mix(shade, body, cut(key, 0.43, w));
  c = mix(c, light, cut(key, 0.80, w) * (1.0 - 0.55 * D));
  float ray = sh * (0.42 + 0.75 * abs(dot(n, L))) + wob * 0.7, rw = fwidth(ray) * 0.8 + 0.01;
  c = mix(c, light, cut(ray, 0.62, rw) * min(sun * 1.2, 1.0));
  c = mix(c, mix(shade, body, 0.35), (1.0 - cut(ray, 0.34, rw)) * min(sun, 1.0) * 0.75);
  c *= mix(0.80, 1.14, s);
  if (!hero) c *= mix(0.92, 0.74, smoothstep(6.0, 30.0, depth));

  float y = ab.y * (seed > 0.5 ? 1.0 : -1.0), band = min(min(y - 0.22 - 0.10 * sin(s * 9.0 + seed * 20.0), 0.62 - y) * 3.0, min(s - 0.34, 0.74 - s) * 5.0);
  if (hero && !leaf) c = mix(c, mix(vec3(0.030, 0.26, 0.95), vec3(0.10, 0.42, 1.15), D), cut(band, 0.12, fwidth(band) + 0.01) * ao * (0.45 + 0.40 * max(cut(key, 0.60, w), sun * sh)));

  float core = leaf ? 0.0 : (hero ? 1.0 : 0.55) * HEART * exp(-s * 8.5) * (0.15 + 0.85 * open) * (1.0 - 0.35 * u * u), cw = fwidth(core) + 0.012;
  c = mix(c, vec3(0.62, 0.30, 0.055), cut(core, 0.30, cw) * 0.85);
  c = mix(c, vec3(1.15, 0.78, 0.30), cut(core, 0.56, cw));
  vec3 q = LP - P;
  float lamp = LI / (1.0 + 22.0 * dot(q, q));
  c *= 1.0 + 1.8 * lamp;

  float mid = 1.0 - smoothstep(0.55, 1.55, u / px / mix(1.7, 0.7, s)), run = VI * exp(-(s - VEIN) * (s - VEIN) / 0.18 * (s > VEIN ? 9.0 : 1.0));
  mid *= smoothstep(0.88, 0.74, s) * clamp(0.10 / px, 0.0, 1.0);
  float two = (1.0 - smoothstep(0.45, 1.4, abs(u - 0.46 + 0.12 * s) / px)) * smoothstep(0.12, 0.2, s) * smoothstep(0.62, 0.48, s) * clamp(0.05 / px, 0.0, 1.0);
  float vein = max(mid, two * 0.75);
  c = mix(c, shade * 0.8, vein * 0.75);
  c = mix(c, vec3(1.35, 0.85, 0.28), vein * min(run * 1.2, 1.0) * (hero ? 1.0 : 0.22));

  if (hero && !leaf && DEW > 0.01) {
    vec2 dc = vec2(s * 17.0, ab.y * 1.35 + seed * 9.0), di = floor(dc), df = fract(dc) - 0.5;
    vec2 w2 = (df - (vec2(h2(di + 3.0), h2(di + 9.0)) - 0.5) * 0.35) / ((0.14 + 0.17 * h2(di + seed * 31.0)) * DEW + 1e-4);
    float m = length(w2), keep = step(0.66, h2(di * 1.7 + seed * 53.0)) * smoothstep(0.14, 0.25, s) * smoothstep(0.94, 0.85, u);
    c = mix(c, shade, keep * (1.0 - smoothstep(0.95, 1.15, m)));
    c = mix(c, mix(body, light, 0.8) + GOLD * lamp * 0.5, keep * (1.0 - smoothstep(0.68, 0.88, m)));
    c = mix(c, vec3(0.75, 0.95, 1.25) * (0.5 + 0.6 * D), keep * (1.0 - smoothstep(0.22, 0.36, length(w2 - vec2(0.28, -0.25)))));
  }

  float line = hero ? mix(3.1, 1.7, s) * (0.85 + 0.4 * vn(vec2(s * 5.0, seed * 50.0))) : mix(1.5, 0.75, smoothstep(5.0, 26.0, depth));
  float edge = (1.0 - u) / px, ink = 1.0 - smoothstep(line - 0.75, line + 0.55, edge);
  if (hero) ink = max(ink, (1.0 - smoothstep(0.6, 1.7, nv / (fwidth(nv) + 1e-4))) * smoothstep(0.05, 0.12, s) * 0.9);
  if (!hero) ink *= mix(0.85, 0.40, smoothstep(6.0, 30.0, depth));
  vec2 to = S - (P.xy - EYE.xy) / depth;
  float faces = dot(normalize((A * sign(ab.y)).xy + 1e-5), normalize(to + 1e-5));
  float gilt = (1.0 - smoothstep(line + 1.6, line + 2.9, edge)) * smoothstep(-0.05, 0.25, faces) * min(sun * 1.15, 1.0) * mix(0.35, 1.0, sh) * smoothstep(0.04, 0.16, s);
  if (!hero) gilt *= 0.30 * smoothstep(22.0, 6.0, depth);
  c = mix(c, mix(SC, PALE, 0.35) * 1.35, gilt);
  float glint = (1.0 - smoothstep(line + 1.0, line + 2.2, edge)) * lamp;
  c += GOLD * glint * 0.55;
  c = mix(c, mix(vec3(0.0006, 0.0026, 0.018), SC * 0.30, gilt * 0.55), ink);
  o = vec4(clamp(mist(c, P), 0.0, 3.0), 0.0);
  if (any(isnan(o))) o = vec4(0.0);
}`;

    const SHADOW_VS = COMMON + SHADE + `
layout(location = 0) in vec2 st;
void main() { gl_Position = vec4(fromsun(petal(0, gl_InstanceID % 38, st.x, st.y, T)), 1.0); }`;
    const SHADOW_FS = `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(1.0); }`;

    const STRAND_VS = COMMON + `
layout(location = 0) in vec2 st;
uniform int BASE;
out vec3 P;
out vec4 q;
flat out ivec2 id;
flat out int kind;
out float thin, back;
vec3 at(int l, int i, float s) {
  if (i == 0) return stem(l, s, T);
  if (i < 7) { Floret f = floret(l, i - 1, T, 0.0, 4.4); return mix(stem(l, 1.0, T), f.o + f.a * getFA(l).w * 0.10, s); }
  if (i < 49) return thread(l, i - 7, s, T);
  int j = i - 49;
  vec3 tip = thread(l, j, 1.0, T), d = normalize(tip - thread(l, j, 0.93, T) + 1e-6);
  if (j % 7 == 6) return tip + d * (s - 0.3) * 0.16 * getFA(l).w;
  float r = seedof(l, j + 400) * 6.28 + 0.5 * sin(2.0 * PI * T / LOOP * 5.0 + float(j));
  vec3 a = normalize(cross(d, vec3(cos(r), 0.3, sin(r))) + d * 0.35), k = vec3(0.0, -1.0, 0.0);
  float x = s - 0.5;
  return tip + (a * x * 0.50 + k * x * x * 0.36) * getFA(l).w;
}
void main() {
  int l = BASE + gl_InstanceID / 91, i = gl_InstanceID % 91;
  float s = st.x, sc = getFA(l).w;
  kind = i == 0 ? 0 : i < 7 ? 1 : i < 49 ? 2 : 3;
  int j = i < 49 ? i - 7 : i - 49;
  bool pistil = kind >= 2 && j % 7 == 6;
  float op = kind >= 2 ? opening(l, j / 7, T, 0.12, 2.8) : 1.0;
  bool dead = kind >= 2 && (l > 0 && (j % 2 == 1 || pistil) || op <= 0.0);
  P = at(l, i, s);
  vec2 a = pixel(at(l, i, max(s - 0.03, 0.0))), b = pixel(at(l, i, min(s + 0.03, 1.0))), d = b - a;
  d = length(d) > 1e-4 ? normalize(d) : vec2(0.0, 1.0);
  float w = kind == 0 ? mix(0.17, 0.125, s) * (1.0 + 0.5 * smoothstep(0.985, 1.0, s))
      : kind == 1 ? mix(0.085, 0.115, s) + 0.075 * exp(-(s - 0.86) * (s - 0.86) * 70.0)
      : kind == 2 ? mix(0.027, 0.015, s)
      : (pistil ? 0.040 : 0.068) * pow(max(4.0 * s * (1.0 - s), 0.0) + 1e-6, 0.38);
  if (kind >= 2) w *= smoothstep(0.0, 0.35, op);
  float depth = EYE.z - P.z, hw = w * sc * FOC * ${(H / 2).toFixed(1)} / depth, use = max(hw, kind == 3 ? hw : 0.62);
  thin = hw / max(use, 1e-4);
  vec4 c = lens(P);
  c.xy += vec2(-d.y, d.x) * st.y * use / vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)}) * c.w;
  q = vec4(s, st.y, -d.y, d.x);
  back = dot(P - stem(l, 1.0, T), normalize(EYE - P)) / sc;
  id = ivec2(l, i);
  if (dead) c = vec4(2.0, 2.0, 2.0, 1.0);
  gl_Position = c;
}`;

    const STRAND_FS = COMMON + SHADE + `
in vec3 P;
in vec4 q;
flat in ivec2 id;
flat in int kind;
in float thin, back;
out vec4 o;
void main() {
  float s = q.x, depth = EYE.z - P.z, y = clamp(q.y, -1.0, 1.0), py = fwidth(q.y) + 1e-4, edge = (1.0 - abs(y)) / py;
  bool hero = id.x == 0;
  vec3 l = LP - P;
  float sun = lit(P) * SI * (hero ? mix(0.4, 1.0, shadow(P)) : 1.0), near = LI / (1.0 + 22.0 * dot(l, l)), ao = smoothstep(-4.0, 3.0, back);
  vec2 toward = normalize(S - (P.xy - EYE.xy) / depth + 1e-5);
  float side = dot(q.zw, toward) * y;
  vec3 ink = vec3(0.0008, 0.0034, 0.014), c;
  float line = hero ? 2.0 : 1.1, wide = clamp((1.0 / py - line) / 2.0, 0.0, 1.0);
  if (kind < 2) {
    vec3 shade = mix(vec3(0.0020, 0.0085, 0.0100), vec3(0.0030, 0.0190, 0.0150), D), body = mix(vec3(0.0050, 0.0250, 0.0240), vec3(0.0110, 0.0680, 0.0300), D);
    float half_ = cut(-q.z * y * 0.8 + 0.10 + 0.12 * sin(s * 23.0) * float(kind == 0), 0.0, py);
    c = mix(shade, body, half_);
    if (kind == 1) c = mix(c, body * 1.5, cut(exp(-(s - 0.86) * (s - 0.86) * 70.0), 0.5, 0.05) * half_);
    if (kind == 0) c *= mix(0.35, 1.0, smoothstep(0.25, 0.9, s));
    c += GOLD * near * 0.10 * half_;
    c = mix(c, mix(SC, PALE, 0.3) * 1.25, cut(side, 0.52, py) * min(sun, 1.0) * 0.95);
    c = mix(c, ink, (1.0 - smoothstep(line - 0.7, line + 0.6, edge)) * wide * 0.9);
  } else if (kind == 2) {
    c = mix(vec3(0.0015, 0.020, 0.26), mix(vec3(0.010, 0.100, 0.70), vec3(0.004, 0.070, 0.62), D), cut(s, 0.22, 0.1)) * mix(0.45, 1.0, ao);
    c = mix(c, vec3(0.03, 0.30, 1.1), 0.55 * cut(s, 0.72, 0.04) * ao);
    c = mix(c, GOLD, clamp(HEART * exp(-s * 11.0) * 0.8, 0.0, 1.0));
    c += GOLD * near * 0.10;
    c = mix(c, vec3(1.2, 0.8, 0.3), min(VI, 1.0) * 0.8 * exp(-(s - VEIN * 1.2) * (s - VEIN * 1.2) / 0.02));
  } else {
    vec3 body = vec3(0.80, 0.40, 0.070) * mix(0.42, 1.0, D * 0.7 + 0.3 * ao), shade = vec3(0.30, 0.110, 0.022) * mix(0.45, 1.0, D);
    c = mix(shade, body, cut(q.w * y * 0.6 - q.z * y * 0.6 + 0.18, 0.0, py));
    c = mix(c, vec3(1.3, 0.95, 0.42), cut(side, 0.30, py) * min(sun + VI * 0.6, 1.0));
    c += GOLD * near * 0.25;
    if (!hero) c *= mix(1.0, 0.55, smoothstep(5.0, 12.0, depth));
    c = mix(c, vec3(0.050, 0.020, 0.010), (1.0 - smoothstep(line - 0.8, line + 0.3, edge)) * wide * (hero ? 0.95 : 0.3));
  }
  c *= thin;
  o = vec4(clamp(mist(c, P), 0.0, 3.0), 0.0);
  if (any(isnan(o))) o = vec4(0.0);
}`;

    const GRASS_VS = COMMON + `
layout(location = 0) in vec2 st;
layout(location = 1) in vec4 a;
layout(location = 2) in vec4 b;
out vec3 col;
void main() {
  float s = st.x, depth = b.w, w = 2.0 * PI * T / LOOP;
  bool ear = a.w > 0.982 && depth > 3.4;
  float wind = gust(a.xy, T), tall = a.z * (ear ? 1.55 : 1.0);
  vec2 lean = b.yz * (ear ? 0.5 : 1.0) + vec2(sin(w * 3.0 + a.x * 1.3 + a.y * 0.7) + 0.5 * sin(w * 8.0 + a.x * 3.1 + a.w * 6.0), 0.5 * sin(w * 4.0 + a.y)) * 0.13;
  lean += vec2(0.66, 0.10) * wind * (0.6 + 0.6 * a.w);
  vec3 p = vec3(a.x, b.x, a.y) + vec3(lean.x * s * s, s * (1.0 - 0.16 * dot(lean, lean)), lean.y * s * s) * tall;
  float shape = ear ? mix(0.45, 1.5 * pow(max(sin(PI * clamp((s - 0.60) / 0.40, 0.0, 1.0)), 0.0) + 1e-5, 0.7), step(0.63, s)) + 0.12 : (1.0 - s * 0.92) * (0.7 + 0.6 * h1(a.w * 731.0));
  float hw = 0.0052 * shape * FOC * ${(H / 2).toFixed(1)} / depth, use = max(hw, 0.62);
  vec4 c = lens(p);
  c.x += st.y * use / ${(W / 2).toFixed(1)} * c.w;
  vec3 l = LP - p;
  float sun = lit(p + vec3(0.0, 0.1, 0.0)) * SI, tone = h1(a.w * 377.0 + 3.0);
  float patch_ = vn(a.xy * vec2(1.1, 0.55) + 3.0) * 0.65 + tone * 0.45, t1 = smoothstep(0.50, 0.54, patch_), t2 = smoothstep(0.74, 0.78, patch_);
  vec3 dark = mix(vec3(0.0005, 0.0016, 0.0036), mix(vec3(0.0012, 0.0044, 0.0080), vec3(0.0024, 0.0085, 0.0125), t1), smoothstep(0.1, 0.5, s));
  vec3 day = mix(vec3(0.0010, 0.0070, 0.0085), mix(vec3(0.0030, 0.0210, 0.0170), vec3(0.0095, 0.0420, 0.0170), t1), smoothstep(0.1, 0.5, s));
  vec3 k = mix(dark, day, D);
  vec2 to = (p.xy - EYE.xy) / depth - S;
  float ahead = exp(-abs(to.x) / 0.10), tip = smoothstep(0.40, 0.62, s);
  k = mix(k, SC * mix(0.13, 0.62, ahead) * (ear ? 1.3 : 1.0), min(sun, 1.0) * tip * t2 * mix(0.3, 1.0, smoothstep(1.8, 7.0, depth)) * (0.35 + 0.65 * ahead));
  k = mix(k, SC * 0.34, smoothstep(0.62, 0.98, wind) * tip * (0.15 + 0.85 * t1) * (0.25 + 0.75 * min(sun, 1.0)) * 0.75);
  k += GOLD * tip * (LI * 0.13 / (1.0 + 7.0 * dot(l, l)) * (0.2 + 0.8 * t2) + LINE * 0.030 * smoothstep(9.0, 42.0, depth) * exp(-abs(to.x) / (0.02 + SPREAD * 0.5)) * t1);
  float drop = step(0.965, h1(a.w * 911.0)) * smoothstep(0.90, 1.0, s) * DEW * step(depth, 9.0) * smoothstep(1.8, 3.5, depth);
  k += (vec3(0.10, 0.16, 0.30) + SC * lit(p) * 2.0) * drop * (0.6 + 0.4 * sin(w * 8.0 + a.w * 90.0));
  col = mist(k * mix(0.5, 1.0, hw / use), p);
  gl_Position = c;
}`;
    const GRASS_FS = `#version 300 es
precision highp float;
in vec3 col;
out vec4 o;
void main() { o = vec4(clamp(col, 0.0, 3.0), 0.0); }`;

    const SKY_FS = COMMON + `
in vec2 uv;
uniform float GLOW;
out vec4 o;
float lumps(vec2 p) {
  float a = 0.0;
  vec2 i = floor(p), f = fract(p);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 g = vec2(x, y), h = vec2(h2(i + g + 11.0), h2(i + g + 47.0)), q = g + 0.12 + 0.76 * h - f;
    a += exp(-dot(q, q) * 7.5);
  }
  return clamp(1.0 + log(a + 1e-5) / 7.5 * 1.5, 0.0, 1.2);
}
float tower(vec2 p, float lay, float fine) {
  vec2 q = vec2(p.x + lay * 0.37 + T * (0.0011 + 0.0008 * lay), p.y);
  float open = smoothstep(0.02, 0.19, abs(p.x - 0.012)), hump = vn(vec2(q.x * 15.0 + lay * 9.0 + 4.0, 2.0));
  float top = 0.010 + 0.016 * lay + (0.030 + 0.105 * open * (1.0 - 0.30 * lay)) * (0.25 + 1.05 * hump) * smoothstep(0.05, 0.85, D);
  float b = lumps(q * vec2(26.0, 30.0) + lay * 5.0) * 0.62 + lumps(q * vec2(58.0, 66.0) + 3.0) * (0.10 + 0.17 * fine) + fine * lumps(q * vec2(130.0, 150.0) + 8.0) * 0.11;
  return (top - p.y) * 17.0 + (b - 0.70) * 1.55;
}
void main() {
  vec2 s = uv * 2.0 - 1.0;
  vec2 p = vec2(s.x * ASP / FOC, (s.y - SHY) / FOC - 0.0035);
  if (p.y < -0.03) { o = vec4(mix(vec3(0.0006, 0.0015, 0.0035), vec3(0.002, 0.012, 0.012), D), 0.0); return; }
  float e = max(p.y, 0.0), d = length(p - S), dx = p.x - S.x, unit = fwidth(p.x) + 1e-5;
  vec3 c = mix(vec3(0.0014, 0.0070, 0.0260), vec3(0.0004, 0.0016, 0.0090), smoothstep(0.0, 0.26, e));
  c *= 1.0 - 0.6 * exp(-e / 0.045) * min(LINE, 1.0);
  float drift = T < 8.0 ? T : T - LOOP, dark = 1.0 - smoothstep(0.05, 0.45, D);
  if (dark > 0.0) {
    vec2 w = p + vec2(drift * 0.0011, -drift * 0.0004);
    float milky = exp(-pow(abs(w.x * 0.80 + w.y * 0.6 - 0.13) / 0.065, 2.0)) * fbm(w * 16.0);
    c += vec3(0.0030, 0.0095, 0.0230) * (smoothstep(0.30, 0.36, milky) * 0.5 + smoothstep(0.46, 0.52, milky) * 0.5) * dark;
    for (int i = 0; i < 3; i++) {
      float n = i == 0 ? 24.0 : i == 1 ? 80.0 : 210.0;
      vec2 g = w * n + float(i) * 17.0, j = floor(g), f = fract(g) - 0.5;
      float h = h2(j + 7.0), lim = i == 0 ? 0.86 : i == 1 ? 0.93 : 0.91 - 0.10 * milky;
      if (h < lim) continue;
      f -= (vec2(h2(j + 31.0), h2(j + 57.0)) - 0.5) * 0.5;
      float blink = 0.60 + 0.40 * sin(drift * (1.5 + 2.5 * h2(j + 5.0)) + h * 90.0);
      float star = i == 0 ? (exp(-abs(f.x) * 85.0 - abs(f.y) * 12.0) + exp(-abs(f.y) * 85.0 - abs(f.x) * 12.0)) * blink * 1.1 + exp(-dot(f, f) * 900.0) * 1.3
          : exp(-dot(f, f) * (i == 1 ? 150.0 : 26.0)) * h2(j + 91.0) * (i == 1 ? 0.8 : 0.10);
      c += mix(vec3(0.50, 0.72, 1.0), vec3(1.0, 0.82, 0.55), step(0.75, h2(j + 77.0))) * star * smoothstep(0.015, 0.10, e) * dark;
    }
  }
  vec3 day = mix(vec3(0.022, 0.200, 0.430), vec3(0.0015, 0.044, 0.180), smoothstep(0.03, 0.29, e));
  day = mix(day, vec3(0.34, 0.36, 0.30), exp(-e * e / 0.0042) * 0.75);
  day = mix(day, vec3(0.86, 0.46, 0.115), exp(-e / 0.026) * 0.90);
  day = mix(day, mix(SC * vec3(1.0, 1.16, 1.30) * 0.95, vec3(0.52, 0.80, 0.66), smoothstep(0.05, 0.17, d)), clamp((exp(-d / 0.046) * 1.0 + exp(-d / 0.10) * 0.26) * SI, 0.0, 0.95));
  c = mix(c, day, D);
  c += GOLD * LINE * exp(-e / 0.0032) * exp(-abs(dx) / (0.004 + SPREAD));
  c += vec3(1.0, 0.52, 0.11) * GLOW * exp(-e / (0.014 + 0.012 * exp(-dx * dx / 0.01))) * exp(-abs(dx) / (0.03 + SPREAD * 0.7)) * 0.55;
  float disc = 1.0 - smoothstep(${DISC} - unit, ${DISC} + unit, d), ring = 1.0 - smoothstep(${DISC} * 1.36 - unit * 2.0, ${DISC} * 1.36 + unit * 2.0, d);
  c = mix(c, mix(c, SC * 1.5, 0.42), ring * smoothstep(0.0, 0.4, SI));
  c = mix(c, mix(vec3(1.7, 1.02, 0.36), vec3(2.1, 1.75, 1.05), smoothstep(-0.02, 0.08, S.y)), disc * smoothstep(0.0, 0.12, SI));
  float cover = 0.0, grow = smoothstep(0.06, 0.32, D);
  if (grow > 0.0 && e < 0.33) for (int k = 1; k >= 0; k--) {
    float lay = float(k), a = tower(p, lay, 1.0), w = fwidth(a) * 0.8 + 0.01, in_ = cut(a, 0.0, w) * grow;
    if (in_ <= 0.0) continue;
    vec2 to = normalize(S - p + 1e-5);
    vec2 up = normalize(to + vec2(0.0, 0.55));
    float a0 = tower(p, lay, 0.0), da = a0 - tower(p + up * 0.0125, lay, 0.0), db = a0 - tower(p + to * 0.0040, lay, 0.0), glow = exp(-d / 0.15), thinness = exp(-max(a, 0.0) * 1.1);
    vec3 shade = mix(vec3(0.062, 0.160, 0.350), vec3(0.100, 0.215, 0.400), lay), body = mix(vec3(0.115, 0.235, 0.430), vec3(0.190, 0.290, 0.430), lay);
    body = mix(body, vec3(0.66, 0.43, 0.20), 0.75 * glow + 0.35 * exp(-e / 0.05));
    shade = mix(shade, vec3(0.36, 0.25, 0.17), 0.55 * exp(-e / 0.035) + 0.30 * glow);
    vec3 light = mix(vec3(1.05, 0.74, 0.38), vec3(1.45, 1.10, 0.62), glow);
    vec3 m = mix(shade, body, cut(da * 0.45 + thinness * 0.42, -0.10, 0.05));
    m = mix(m, light, cut(da * 0.50 + thinness * 0.52, 0.40, 0.035) * (0.35 + 0.65 * SI));
    m = mix(m, light * 1.25, cut(db + thinness * 0.30, 0.36, 0.02) * SI * (0.4 + 0.6 * glow));
    m = mix(m, day, mix(0.10, 0.42, lay) + 0.35 * exp(-e / 0.012));
    c = mix(c, mix(c, m, smoothstep(0.05, 0.5, D)), in_);
    cover = max(cover, in_);
  }
  float st = fbm(vec2(p.x * 7.0 + p.y * 9.0 + T * 0.02, p.y * 95.0 - p.x * 22.0)), zone = smoothstep(0.12, 0.17, e) * smoothstep(0.33, 0.24, e);
  c = mix(c, mix(vec3(0.10, 0.26, 0.50), SC * vec3(1.0, 1.15, 1.5), exp(-d / 0.16)), smoothstep(0.60, 0.66, st) * zone * 0.42 * D * (1.0 - cover) * sin(PI * T / LOOP));
  o = vec4(c, ((disc * 1.0 + 0.38 * exp(-d / 0.030)) * SI * (1.0 - 0.45 * cover)) + 0.004 * (1.0 - 0.5 * cover));
}`;

    const GRAIN_VS = COMMON + `
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
out vec3 col;
flat out int star;
vec3 trail(float x, float q, vec3 r, float stop, out float loose) {
  float lag = mix(0.92, 0.60, smoothstep(-0.6, 0.0, x)), y = x - q * lag, d = 0.08;
  float z = y < stop - d ? y : stop - d * exp(-(y - stop + d) / d);
  loose = max(y - stop, 0.0);
  float f = r.y * 6.2832, w = sqrt(-2.0 * log(max(r.z, 1e-3)));
  float wide = 0.0012 + 0.014 * q * q + 0.040 * pow(q, 6.0) + 0.013 * (1.0 - exp(-loose * 2.2));
  return way(z) + vec3(cos(f), sin(f), sin(f * 3.0 + 1.0)) * w * wide;
}
float smoother(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (6.0 * x - 15.0) + 10.0); }
void main() {
  int l = int(a.x + 0.5), part = int(a.y + 0.5);
  float s = a.z, u = a.w, q = pow(b.x, 1.9), size = 1.0, light = 0.0, loose, free = 1.0, big = 1.0;
  bool petals = part < 36;
  vec3 p = vec3(0.0), r = b.yzw, tone = GOLD;
  vec4 fb = getFB(l);
  float born = fb.z, shut = fb.w, k = h1(b.y * 931.0 + b.z * 77.0);
  float stop = l == 0 ? -0.30 + 0.66 * b.y : min(-0.20 + 1.6 * b.y, 0.36);
  float tb = shut + (petals ? 0.15 + 0.95 * (1.0 - s) : 0.0 + 0.35 * b.y) + 0.55 * b.w;
  if (T < 6.6 && T < born + (l == 0 ? 2.6 : 0.5)) {
    p = trail(T, q, r, stop, loose);
    float e;
    if (l == 0) {
      float t1 = 0.75 + 1.3 * k, x = clamp((T - t1) / (0.9 + 0.3 * b.w), 0.0, 1.0);
      e = x * x * (1.35 - 0.35 * x);
      Floret h = floret(0, (part % 36) / 6, T, 0.0, 4.4);
      p += vec3(0.05 * sin(b.y * 50.0 + T), -0.045, 0.03) * loose * loose * 0.35 * (1.0 - e);
      p = mix(p, h.o + h.a * getFA(0).w * b.z * 0.8, e);
      p += vec3(cos(b.z * 6.28 + e * 7.0), 0.6 * sin(b.z * 6.28 + e * 7.0) + 0.5, sin(b.y * 6.28 + e * 7.0)) * sin(PI * e) * (0.02 + 0.16 * b.w * h1(b.x * 517.0));
      light = (1.0 - smoothstep(0.80, 1.0, x)) * mix(1.0, 0.16, sqrt(e));
    } else {
      vec3 far = vec3((b.z * 2.0 - 1.0) * 9.2, 0.50 + 0.22 + 0.55 * b.w * b.w * b.w, -41.0);
      float t1 = 0.42 + 0.35 * k, e1 = smoother((T - t1) / (0.75 + 0.10 * abs(far.x + 4.4) + 0.4 * b.w));
      float t2 = born + 0.12 + 0.3 * b.w, t0 = min(t2 - 1.0, 3.3 + 0.6 * k), x = clamp((T - t0) / (t2 - t0), 0.0, 1.0);
      e = x * x * (1.35 - 0.35 * x);
      p = mix(p, far, e1);
      vec3 goal = stem(l, 1.0, T) + vec3(cos(b.y * 40.0), 1.2 + 2.0 * b.z, sin(b.y * 40.0)) * getFA(l).w * 0.5;
      p = mix(p, goal, e) + vec3(0.5 * sin(b.w * 40.0 + e * 5.0), 0.16 + 0.25 * b.x, 0.0) * sin(PI * e) * (0.4 + 0.5 * b.z);
      light = (1.0 - smoothstep(0.85, 1.0, x)) * mix(mix(1.0, 0.55, e1), 1.0, e);
      light *= mix(1.0, 0.9 + 1.6 * sin(b.x * 60.0 + T * 4.0) * sin(b.x * 60.0 + T * 4.0), e1);
      e = max(e1 * 0.8, e);
    }
    light *= mix(1.25, 1.9, smoothstep(0.0, 0.5, loose)) * (1.0 + 1.6 * exp(-q * 14.0) * (1.0 - smoothstep(0.0, 0.3, loose)));
    tone = mix(PALE, GOLD, smoothstep(0.0, 0.25, q + loose));
    free = e;
  } else if (T < tb) {
    float i = fract(b.x * 13.0 + T * (0.05 + 0.05 * b.w)), on = smoothstep(born + 0.9, born + 2.2, T) * (1.0 - smoothstep(tb - 0.7, tb - 0.1, T));
    if (b.y > (l == 0 ? 0.030 : 0.10) || on <= 0.0) light = 0.0;
    else {
      float w = 2.0 * PI * T / LOOP;
      p = stem(l, 1.0, T) + vec3((b.z - 0.5) * (l == 0 ? 1.1 : 0.9) + 0.05 * sin(w * 5.0 + b.w * 40.0), -0.22 + 0.75 * i, (b.w - 0.5) * 0.9);
      p.x += gust(p.xz, T) * 0.30;
      vec2 to = (p.xy - EYE.xy) / (EYE.z - p.z) - S;
      light = on * sin(PI * i) * lit(p) * (0.05 + 1.9 * exp(-length(to) / 0.06)) * (0.6 + 0.4 * sin(T * 5.0 + b.z * 60.0));
      tone = SC; big = 0.55;
    }
  } else {
    float age = T - tb;
    p = petals ? petal(l, part, s, u, tb) : thread(l, part - 36, s, tb);
    float grow = getFA(l).w / 0.068, up = 0.09 * age + 0.070 * age * age, w = 1.1 * age + b.y * 1.3;
    p += vec3(0.050 * sin(p.y * 7.0 + w * 1.7 + p.x * 2.0) + 0.07 * age * (b.y - 0.45), up * (0.55 + 0.9 * b.z), 0.06 * sin(p.x * 6.0 + w * 1.3))
        * min(age * 1.4, 1.0) * mix(0.7, 1.0, grow);
    float t1 = max(12.05 + 0.9 * b.w + 0.35 * b.z, tb + 0.35), t2 = 14.05 + 1.3 * b.y;
    float e = smoother((T - t1) / (t2 - t1)), turn = e * 8.0 + float(l) * 0.7 + b.z * 0.9;
    vec3 goal = trail(T - LOOP, q, r, stop, loose);
    p = mix(p, goal, e) + vec3(cos(turn), 0.7 * sin(turn), sin(turn)) * sin(PI * e) * (0.07 + 0.12 * b.x);
    float ember = (0.9 * exp(-age / 0.35) + 0.40) * (0.72 + 0.28 * sin(b.y * 40.0 + T * (3.0 + 4.0 * b.z)));
    float whole = mix(1.25, 1.9, smoothstep(0.0, 0.5, loose)) * (1.0 + 1.6 * exp(-q * 14.0) * (1.0 - smoothstep(0.0, 0.3, loose)));
    light = mix(ember, whole, smoothstep(0.5, 1.0, e)) * min(1.0, age * 6.0);
    tone = mix(mix(GOLD, vec3(1.0, 0.50, 0.12), b.y * 0.6), mix(PALE, GOLD, smoothstep(0.0, 0.25, q + loose)), e);
    free = 1.0 - e;
  }
  if (fract(b.z * 19.0 + b.w * 7.0) > 0.66) light = 0.0;
  if (light <= 0.0) { star = 0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; col = vec3(0.0); return; }
  vec4 c = lens(p);
  float depth = max(c.w, 0.3);
  size = mix(0.0010, 0.0021 * (0.6 + 1.6 * pow(b.z, 5.0)), free) * big * FOC * ${(H / 2).toFixed(1)} / depth;
  star = fract(b.w * 37.0 + b.x * 11.0) > 0.965 && light > 0.02 ? 1 : 0;
  size *= 1.25;
  float px = max(size, 1.15);
  light *= min(size / px, 1.0) * min(size / px, 1.0) * mix(0.06, 0.68, free);
  if (l > 0) light *= mix(1.0, 1.9, free);
  col = tone * light * smoothstep(0.35, 0.9, c.w);
  gl_Position = c;
  if (star == 1) { px = max(px, 2.2) * 3.6 * (0.55 + 0.45 * sin(T * 2.0 * PI * 18.0 / LOOP + b.z * 50.0)); col = tone * (0.20 + 0.75 * free) * min(light * 30.0, 1.0) * smoothstep(0.35, 0.9, c.w); }
  gl_PointSize = px * 2.6;
}`;

    const GRAIN_FS = `#version 300 es
precision highp float;
precision highp int;
in vec3 col;
flat in int star;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  float a = star == 1 ? (exp(-abs(q.x) * 22.0 - abs(q.y) * 3.6) + exp(-abs(q.y) * 22.0 - abs(q.x) * 3.6) + exp(-d * 60.0)) * (1.0 - d) * 1.2 : smoothstep(0.62, 0.22, d) * 1.05;
  o = vec4(col * a, 0.0);
}`;

    const RIBBON_VS = COMMON + sub(`
layout(location = 0) in vec2 st;
uniform int MODE;
out vec2 q;
flat out float power;
vec3 at(float s, int i) {
  if (MODE == 0) {
    float x = T < 8.0 ? T : T - LOOP, lag = mix(0.92, 0.60, smoothstep(-0.6, 0.0, x));
    return way(min(x - s * 0.72 * lag, 0.36));
  }
  float f = float(i), head = (T - @B2@ + 0.15 - 0.16 * f) * 2.3 - 1.25 - 0.10 * f, x = head - s * (0.75 + 0.25 * h1(f + 3.0)), z = -0.25 - 0.55 * f;
  float turn = 2.0 * PI * smoothstep(-0.26, 0.26, x - (h1(f + 8.0) - 0.5) * 0.9), r = i % 2 == 0 ? 0.070 + 0.012 * f : 0.0;
  return vec3(x - r * sin(turn), 0.98 + 0.15 * f * (i % 2 == 0 ? 1.0 : -0.30) + 0.035 * sin(x * 2.6 + f * 2.0) + r * (1.0 - cos(turn)), z);
}
void main() {
  float s = st.x;
  int i = gl_InstanceID;
  vec3 p = at(s, i);
  vec2 a = pixel(at(max(s - 0.012, 0.0), i)), b = pixel(at(min(s + 0.012, 1.0), i)), d = b - a;
  d = length(d) > 0.02 ? normalize(d) : vec2(1.0, 0.0);
  float x = T < 8.0 ? T : T - LOOP, wide;
  if (MODE == 0) {
    wide = 8.5 * pow(s + 1e-5, 0.45) * pow(max(1.0 - s, 0.0), 0.9) * 1.5;
    power = smoothstep(-2.3, -1.1, x) * (1.0 - smoothstep(0.42, 0.80, x));
  } else {
    float t = T - @B2@ + 0.15 - 0.16 * float(i);
    wide = 1.5 * pow(max(4.0 * s * (1.0 - s), 0.0) + 1e-6, 0.7);
    power = smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.75, 1.35, t)) * 0.42;
  }
  vec4 c = lens(p);
  c.xy += vec2(-d.y, d.x) * st.y * wide / vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)}) * c.w;
  q = st;
  if (power <= 0.0) c = vec4(2.0, 2.0, 2.0, 1.0);
  gl_Position = c;
}`);
    const RIBBON_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 q;
flat in float power;
uniform int MODE;
out vec4 o;
void main() {
  float y = abs(q.y), s = q.x;
  if (MODE == 1) { o = vec4(vec3(0.62, 0.78, 0.92) * power, 0.0); return; }
  vec3 c = mix(vec3(1.0, 0.52, 0.10) * 0.55, vec3(1.5, 1.15, 0.55), 1.0 - smoothstep(0.40, 0.55, y + s * 0.45));
  o = vec4(c * power * (1.0 - smoothstep(0.55, 1.0, s)), 0.0);
}`;

    const DOWN_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = texture(S, uv) * 4.0;
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * vec2(i & 1, i >> 1) * 2.0 - t);
  for (int i = 0; i < 4; i++) c += texture(S, uv + t * (vec2(i & 1, i >> 1) * 4.0 - 2.0)) * 0.5;
  o = c / 10.0;
}`;

    const UP_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S, B;
uniform float K;
out vec4 o;
void main() {
  vec2 t = 1.0 / vec2(textureSize(S, 0));
  vec4 c = vec4(0.0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++)
    c += texture(S, uv + t * vec2(x, y)) * float((2 - abs(x)) * (2 - abs(y)));
  o = texture(B, uv) + c / 16.0 * K;
}`;

    const RAYS_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S;
uniform vec2 AT;
out vec4 o;
void main() {
  float a = 0.0, w = 1.0, all = 0.0, j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 d = (AT - uv) / 64.0;
  for (int i = 0; i < 64; i++) {
    a += textureLod(S, uv + d * (float(i) + j), 0.0).a * w;
    all += w;
    w *= 0.983;
  }
  o = vec4(a / all);
}`;

    const FINAL_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D S, B, R, uNameTex;
uniform vec3 FLASH, SC;
uniform float RAY, D, HIT, DRIFT, uNameFade, uHueShift, uAspect;
uniform vec2 AT;
out vec4 o;
float h1(float n) { return fract(sin(n * 78.233) * 43758.5453); }
vec3 shiftHue(vec3 col, float a) {
  if (abs(a) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(a), s = sin(a);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}
vec2 shafts(float turn, float n, float move, float len, float seed) {
  float x = turn * n + move, i = floor(x), k = mod(i, n) + seed;
  float a = h1(k + 1.0), b = h1(k + n + 7.0), d = h1(k + 2.0 * n + 13.0), wide = mix(0.16, 0.40, b);
  float y = (x - i - 0.5 - (a - 0.5) * 0.20) / wide, lit = smoothstep(0.22, 0.55, d) * (0.72 + 0.28 * sin(DRIFT * (5.0 + 6.0 * a) + b * 40.0));
  float reach = mix(0.60, 1.70, h1(k + 3.0 * n + 19.0)), fade = smoothstep(reach, reach * 0.18, len);
  float body = smoothstep(-1.0, -0.55, y) * smoothstep(1.0, 0.10, y), core = smoothstep(-0.62, -0.50, y) * smoothstep(0.12, -0.10, y);
  return vec2(body, core * smoothstep(reach * 0.75, reach * 0.10, len)) * lit * fade;
}
void main() {
  vec3 c = texture(S, uv).rgb * 1.30 + texture(B, uv).rgb * vec3(1.05, 0.96, 0.92) * mix(0.12, 0.095, D);
  vec2 t = 1.5 / vec2(textureSize(R, 0));
  float ray = 0.0;
  for (int i = 0; i < 9; i++) ray += texture(R, uv + (vec2(i % 3, i / 3) - 1.0) * t).r / 9.0;
  ray = pow(ray, 1.5);
  vec2 a = (uv - AT) * vec2(uAspect, 1.0);
  float len = length(a), turn = atan(a.y, a.x) / 6.2831853 + 0.5, mark = texture(S, uv).a / 0.004;
  c += vec3(1.0, 0.56, 0.14) * ray * RAY * exp(-len * 3.2);
  vec2 fan = shafts(turn, 17.0, DRIFT * 0.5, len * 0.8, 3.0) * vec2(0.62, 0.30)
           + shafts(turn, 31.0, -DRIFT, len, 11.0) * vec2(0.66, 0.55)
           + shafts(turn, 83.0, DRIFT * 1.9, len * 1.3, 29.0) * vec2(0.16, 0.30);
  fan = min(fan, vec2(1.0));
  float open = mix(0.62, 1.0, clamp(pow(max(ray, 0.0), 0.6667) * len / 0.075, 0.0, 1.0)) * min(RAY * 1.35, 1.25) * smoothstep(0.11, 0.22, len);
  float air = smoothstep(0.75, 1.0, mark), cloud = smoothstep(0.2, 0.5, mark) * (1.0 - air), solid = 1.0 - smoothstep(0.0, 0.4, mark);
  float land = smoothstep(0.03, -0.06, a.y + max(AT.y - 0.525, 0.0));
  float power = open * (fan.x * 0.66 + fan.y * 0.46);
  float warm = exp(-len * len / mix(0.085, 0.150, D));
  vec3 far_ = c * 2.1 + mix(vec3(0.010, 0.034, 0.058), vec3(0.055, 0.135, 0.165), D), near_ = mix(vec3(1.02, 0.98, 0.46), vec3(1.65, 1.10, 0.42), warm);
  vec3 glow = mix(far_, max(c, near_), smoothstep(0.0, 0.75, warm));
  c = mix(c, glow, clamp(power, 0.0, 0.86) * (air + 0.30 * cloud));
  c *= 1.0 - 0.10 * air * open * (1.0 - fan.x) * exp(-len * 2.2);
  c *= 1.0 + cloud * power * 0.22 * vec3(1.0, 0.9, 0.6);
  c *= 1.0 + solid * power * mix(vec3(0.20, 0.22, 0.16), vec3(2.3, 1.65, 0.55) * exp(-len * 0.9), land);
  for (int i = 0; i < 2; i++) {
    float n = i == 0 ? 30.0 : 52.0;
    vec2 g = uv * vec2(uAspect, 1.0) * n + vec2(DRIFT * (1.1 - 0.5 * float(i)), -DRIFT * 1.4) * (1.0 + float(i) * 0.6) + float(i) * 31.0, q = floor(g);
    float k = h1(q.x * 1.37 + q.y * 57.31 + float(i) * 9.0), m = h1(k * 91.0 + 3.0), z = h1(k * 37.0 + 5.0);
    vec2 w2 = (fract(g) - 0.5 - (vec2(m, z) - 0.5) * 0.6) * 1080.0 / n;
    float dot_ = exp(-dot(w2, w2) / mix(1.6, 5.5, m * m)) * step(0.62, k) * (0.55 + 0.45 * sin(DRIFT * 22.0 * (0.5 + m) + z * 40.0));
    c += vec3(1.35, 0.86, 0.26) * dot_ * min(power * 1.8, 1.0) * mix(smoothstep(0.62, 0.22, len), exp(-len * 1.1), land) * (1.0 - 0.75 * cloud) * mix(1.0, 0.5, solid);
  }
  vec2 f = (uv - FLASH.xy) * vec2(uAspect, 1.0);
  float r2 = dot(f, f);
  c += (vec3(1.0, 0.82, 0.50) * exp(-r2 / 0.0012) * 1.6 + vec3(1.0, 0.62, 0.22) * (exp(-sqrt(r2) / 0.085) * 0.42 + exp(-abs(f.y) / 0.006 - abs(f.x) / 0.22) * 0.55)) * FLASH.z;
  if (HIT > 0.0 && HIT < 1.0) {
    float an = atan(f.y, f.x) * 19.0, k = floor(an), rd = sqrt(r2), rnd = fract(sin(k * 78.233) * 43758.5453), far = 0.10 + 0.55 * HIT + 0.30 * rnd;
    float needle = smoothstep(far, far + 0.45, rd) * (0.05 + 0.13 * rnd), side = abs(fract(an) - 0.5 - 0.22 * (rnd - 0.5));
    c += vec3(1.0, 0.74, 0.36) * smoothstep(needle, needle * 0.55, side) * step(0.46, rnd) * step(far, rd) * (1.0 - HIT) * (1.0 - HIT) * 0.34;
  }
  float m = max(c.r, max(c.g, c.b));
  vec2 v = uv - 0.5;
  vec3 x = 1.0 - exp(-1.45 * c);
  vec3 h = c / max(m, 1e-4) * (1.0 - exp(-1.45 * m));
  c = mix(x, h, 0.55);
  c += vec3(0.0004, 0.0011, 0.0036) * (1.0 - 0.8 * dot(v, v));
  c *= 1.0 - 0.32 * dot(v, v);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.14 + 0.20 * D);
  c.g = mix(c.g, max(c.g, min(c.r, c.b)), 0.85);
  c = max(mix(vec3(dot(c, vec3(0.30, 0.59, 0.11))), c, 1.10 + 0.14 * D), 0.0);
  c = shiftHue(c, uHueShift);

  vec3 nameCol = texture(uNameTex, uv).rgb;
  c = mix(c, c + nameCol * 0.92, uNameFade);
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function link(vsSrc, fsSrc) {
      const p = gl.createProgram();
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return p;
    }

    const pPetal = link(PETAL_VS, PETAL_FS);
    const pStrand = link(STRAND_VS, STRAND_FS);
    const pShadow = link(SHADOW_VS, SHADOW_FS);
    const pRibbon = link(RIBBON_VS, RIBBON_FS);
    const pGrass = link(GRASS_VS, GRASS_FS);
    const pGrain = link(GRAIN_VS, GRAIN_FS);
    const pSky = link(QUAD_VS, SKY_FS);
    const pDown = link(QUAD_VS, DOWN_FS);
    const pUp = link(QUAD_VS, UP_FS);
    const pRays = link(QUAD_VS, RAYS_FS);
    const pFinal = link(QUAD_VS, FINAL_FS);

    const scenePrograms = [pPetal, pStrand, pShadow, pGrass, pGrain, pRibbon, pSky];

    const spread = Math.min(3.3, Math.max(1.0, (W / H) / (9 / 16)));
    const field = makeField(spread);
    const pathTable = buildPathTable();
    const times = computeMoments();
    const grass = makeGrass(spread);
    const grassData = grass.data;
    const grassCount = grass.count;
    const grains = makeGrains(field.data, field.count);

    function makeFloatTex(wTex, hTex, data) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, wTex, hTex, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    const fieldTex = makeFloatTex(3, field.count, field.data);
    const pathTex = makeFloatTex(1024, 1, pathTable);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const bufs = [];
    function makeStrip(rows, cols, extraFn) {
      const g = grid(rows, cols);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vb = gl.createBuffer(); bufs.push(vb);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, g.verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      if (extraFn) extraFn();
      const eb = gl.createBuffer(); bufs.push(eb);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
      return { vao, count: g.idx.length };
    }

    let nearCount = 0;
    for (let i = 0; i < field.count; i++) if (field.data[i * 12 + 9] < 12) nearCount++;

    const groups = [
      { first: 0, n: 1, petal: makeStrip(48, 12), strand: makeStrip(36, 2) },
      { first: 1, n: Math.max(0, nearCount - 1), petal: makeStrip(18, 4), strand: makeStrip(16, 2) },
      { first: nearCount, n: Math.max(0, field.count - nearCount), petal: makeStrip(10, 2), strand: makeStrip(9, 1) },
    ];
    const vShadow = makeStrip(32, 6);
    const vRibbon = makeStrip(180, 2);
    const vGrass = makeStrip(6, 1, () => {
      const gb = gl.createBuffer(); bufs.push(gb);
      gl.bindBuffer(gl.ARRAY_BUFFER, gb);
      gl.bufferData(gl.ARRAY_BUFFER, grassData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
      gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
      gl.vertexAttribDivisor(2, 1);
    });

    const grainVAO = gl.createVertexArray();
    gl.bindVertexArray(grainVAO);
    const grB = gl.createBuffer(); bufs.push(grB);
    gl.bindBuffer(gl.ARRAY_BUFFER, grB);
    gl.bufferData(gl.ARRAY_BUFFER, grains.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    const quadVAO = gl.createVertexArray();
    gl.bindVertexArray(null);

    function makeFBO(fw, fh, withDepth) {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (extFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let rb = null;
      if (withDepth) {
        rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, fw, fh);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fbo, tex, rb, w: fw, h: fh };
    }

    const fHdr = makeFBO(W, H, true);
    const fRay = makeFBO(Math.max(120, W >> 1), Math.max(120, H >> 1), false);
    const mip = [];
    const blur = [];
    for (let i = 1; i <= 7; i++) mip.push(makeFBO(Math.max(8, W >> i), Math.max(8, H >> i), false));
    for (let i = 1; i <= 6; i++) blur.push(makeFBO(Math.max(8, W >> i), Math.max(8, H >> i), false));

    const shadeTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1024, 1024, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fShade = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fShade);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    function setUniforms(prog, obj) {
      for (const [k, v] of Object.entries(obj)) {
        const loc = gl.getUniformLocation(prog, k);
        if (!loc) continue;
        if (typeof v === "number") gl.uniform1f(loc, v);
        else if (Array.isArray(v) && v.length === 2) gl.uniform2f(loc, v[0], v[1]);
        else if (Array.isArray(v) && v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
      }
    }

    function stepFrame(realT) {
      const fIdx = Math.floor((realT % (FRAMES / FPS)) * FPS) % FRAMES;
      const t = times[fIdx];
      const turn = (2 * Math.PI * t) / T_END;
      const eye = [0.10 * Math.sin(turn), EYE_Y + 0.012 * Math.sin(2 * turn), DIST - 0.10 * (1 - Math.cos(turn))];

      let [sx, sy] = sun(t);
      const [x0, y0] = sun(t - T_END);
      const back = ease(12.6, 15.8, t);
      sx = sx + (x0 - sx) * back;
      sy = sy + (y0 - sy) * back;
      const low = 1 - ease(-0.01, 0.07, sy);
      const shine = curve(t, [[0.40, 0], [0.95, 0.42], [2.4, 0.72], [4.0, 0.95], [7.63, 1.0], [10.6, 0.92], [11.6, 0.5], [12.3, 0]]);
      const colour = [1.0, 0.63 * (1 - low) + 0.50 * low, 0.21 * (1 - low) + 0.13 * low];
      const day = curve(t, [[0.36, 0], [1.2, 0.10], [2.5, 0.30], [4.0, 0.52], [5.8, 0.78], [7.63, 0.90], [9.4, 0.84], [10.9, 0.52], [12.0, 0.24], [13.3, 0.05], [14.4, 0]]);
      const line = curve(t, [[0, 0.14], [0.34, 0.14], [0.55, 1.7], [2.2, 1.2], [4.2, 0.7], [9.4, 0.6], [11.2, 1.3], [12.4, 0.9], [14, 0.22], [15.2, 0.14]]);
      const glow = curve(t, [[0, 0.05], [0.34, 0.05], [0.6, 0.75], [2.4, 0.70], [4.4, 0.40], [9.4, 0.45], [11.3, 0.95], [12.5, 0.60], [14, 0.10], [15.2, 0.05]]);
      let spread = t > 0.36 ? curve(t, [[0.34, 0.30], [0.36, 0.012], [1.7, 0.40], [3, 0.8], [12, 0.8], [14.5, 0.30]]) : 0.30;
      spread = 0.30 + (spread - 0.30) * ease(0.36, 0.44, t);

      const x = t < 8 ? t : t - T_END;
      const head = arcPoint(Math.min(x, T_HIT + 0.02));
      const q = t - T_HIT;
      const lamp = curve(x, [[-3.6, 0], [-1.6, 0.55], [-0.6, 0.8], [0, 1.1], [T_HIT - 0.08, 1.5], [T_HIT + 0.3, 0.7], [1.6, 0]]);
      const flash = q > -0.05 && q < 1.8 ? Math.exp(-q / 0.16) * ease(-0.05, 0.02, q) : 0;

      let beat = 0;
      const bAmps = [0.5, 0.4, 0.8];
      for (let i = 0; i < 3; i++) beat += bAmps[i] * ease(0, 0.12, t - BEATS[i]) * Math.exp(-Math.max(t - BEATS[i], 0) / 0.65);
      const heart = curve(t, [[0.8, 0], [1.7, 1.15], [3.4, 0.60], [9.8, 0.55], [11.6, 1.0], [13.3, 0]]) + 0.6 * beat;
      const s = t - BEATS[2];
      const vein = s > 0 ? -0.25 + 1.45 * ease(0, 1.25, s) : -0.3;
      const veins = curve(s, [[-0.02, 0], [0.15, 1], [1.0, 0.9], [2.0, 0.30], [3.4, 0]]);
      const dew = curve(t, [[0, 1], [3.6, 1], [6.4, 0], [13.6, 0], [15.4, 1]]);
      const ray = curve(t, [[0.5, 0], [1.4, 0.50], [4.0, 0.75], [7.63, 1.15], [8.8, 1.05], [10.9, 0.75], [12.1, 0]]) + 0.35 * beat * (t > 4 ? 1 : 0);

      const asp = W / H;
      const commonU = {
        T: t, EYE: eye, FOC: 1 / TAN, ASP: asp, SHY: SHIFT, LP: head, LI: lamp,
        S: [sx, sy], SI: shine, SC: colour, D: day, HEART: heart, VEIN: vein, VI: veins,
        DEW: dew, LINE: line, GLOW: glow, SPREAD: spread,
      };

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pathTex);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, shadeTex);

      for (const prog of scenePrograms) {
        gl.useProgram(prog);
        setUniforms(prog, commonU);
        gl.uniform1i(gl.getUniformLocation(prog, "uFieldTex"), 0);
        gl.uniform1i(gl.getUniformLocation(prog, "uPathTex"), 1);
        const shLoc = gl.getUniformLocation(prog, "SHADOW");
        if (shLoc) gl.uniform1i(shLoc, 3);
      }

      // 1. Shadow pass
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fShade);
      gl.viewport(0, 0, 1024, 1024);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (t > 0.3 && t < 12.6) {
        gl.useProgram(pShadow);
        gl.bindVertexArray(vShadow.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, vShadow.count, gl.UNSIGNED_INT, 0, 38);
      }

      // 2. Main HDR pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, fHdr.fbo);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pSky);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.DEPTH_TEST);
      for (const g of groups) {
        if (g.n <= 0) continue;
        gl.useProgram(pPetal);
        gl.uniform1i(gl.getUniformLocation(pPetal, "BASE"), g.first);
        gl.bindVertexArray(g.petal.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, g.petal.count, gl.UNSIGNED_INT, 0, g.n * 38);

        gl.useProgram(pStrand);
        gl.uniform1i(gl.getUniformLocation(pStrand, "BASE"), g.first);
        gl.bindVertexArray(g.strand.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, g.strand.count, gl.UNSIGNED_INT, 0, g.n * 91);
      }

      gl.useProgram(pGrass);
      gl.bindVertexArray(vGrass.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, vGrass.count, gl.UNSIGNED_INT, 0, grassCount);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.useProgram(pGrain);
      gl.bindVertexArray(grainVAO);
      gl.drawArrays(gl.POINTS, 0, grains.count);

      gl.useProgram(pRibbon);
      gl.bindVertexArray(vRibbon.vao);
      gl.uniform1i(gl.getUniformLocation(pRibbon, "MODE"), 0);
      gl.drawElementsInstanced(gl.TRIANGLES, vRibbon.count, gl.UNSIGNED_INT, 0, 1);
      gl.uniform1i(gl.getUniformLocation(pRibbon, "MODE"), 1);
      gl.drawElementsInstanced(gl.TRIANGLES, vRibbon.count, gl.UNSIGNED_INT, 0, 5);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);

      // 3. Downsample + Light Shafts + Bloom Upsample
      gl.bindVertexArray(quadVAO);
      gl.useProgram(pDown);
      let srcTex = fHdr.tex;
      for (const fb of mip) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb.fbo);
        gl.viewport(0, 0, fb.w, fb.h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, srcTex);
        gl.uniform1i(gl.getUniformLocation(pDown, "S"), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = fb.tex;
      }

      const screenPos = (px, py) => [0.5 + px / TAN / asp / 2, 0.5 + ((py + 0.0035) / TAN + SHIFT) / 2];
      const sunScr = screenPos(sx, sy);
      const flScr = screenPos(-0.10, 0.0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fRay.fbo);
      gl.viewport(0, 0, fRay.w, fRay.h);
      gl.useProgram(pRays);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mip[1].tex);
      gl.uniform1i(gl.getUniformLocation(pRays, "S"), 0);
      gl.uniform2f(gl.getUniformLocation(pRays, "AT"), sunScr[0], sunScr[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(pUp);
      let blurSrc = mip[6].tex;
      for (let i = 5; i >= 0; i--) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, blur[i].fbo);
        gl.viewport(0, 0, blur[i].w, blur[i].h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, blurSrc);
        gl.uniform1i(gl.getUniformLocation(pUp, "S"), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, mip[i].tex);
        gl.uniform1i(gl.getUniformLocation(pUp, "B"), 1);
        gl.uniform1f(gl.getUniformLocation(pUp, "K"), 0.62);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        blurSrc = blur[i].tex;
      }

      // 4. Final Tone Mapping + Recipient Name
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fHdr.tex);
      gl.uniform1i(gl.getUniformLocation(pFinal, "S"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, blur[0].tex);
      gl.uniform1i(gl.getUniformLocation(pFinal, "B"), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, fRay.tex);
      gl.uniform1i(gl.getUniformLocation(pFinal, "R"), 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(gl.getUniformLocation(pFinal, "uNameTex"), 3);

      gl.uniform2f(gl.getUniformLocation(pFinal, "AT"), sunScr[0], sunScr[1]);
      gl.uniform3f(gl.getUniformLocation(pFinal, "FLASH"), flScr[0], flScr[1], flash);
      gl.uniform3f(gl.getUniformLocation(pFinal, "SC"), colour[0], colour[1], colour[2]);
      gl.uniform1f(gl.getUniformLocation(pFinal, "RAY"), ray * 1.4);
      gl.uniform1f(gl.getUniformLocation(pFinal, "D"), day);
      gl.uniform1f(gl.getUniformLocation(pFinal, "HIT"), q / 0.34);
      gl.uniform1f(gl.getUniformLocation(pFinal, "DRIFT"), t * 0.16);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uNameFade"), Math.min(1, realT / 1.5) * (0.88 + 0.12 * Math.sin(realT * 1.4)));
      gl.uniform1f(gl.getUniformLocation(pFinal, "uHueShift"), hueShift);
      gl.uniform1f(gl.getUniformLocation(pFinal, "uAspect"), asp);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const bloomPct = Math.round(Math.max(0, Math.min(1, (t - WAKE) / 2.2)) * (1 - Math.max(0, Math.min(1, (t - SLEEP) / 2.5))) * 100);
      return { bloomPct, lettersCount: grains.count, hudSecondLabel: "grains" };
    }

    function destroy() {
      for (const b of bufs) gl.deleteBuffer(b);
      for (const g of groups) { gl.deleteVertexArray(g.petal.vao); gl.deleteVertexArray(g.strand.vao); }
      gl.deleteVertexArray(vShadow.vao);
      gl.deleteVertexArray(vRibbon.vao);
      gl.deleteVertexArray(vGrass.vao);
      gl.deleteVertexArray(grainVAO);
      gl.deleteVertexArray(quadVAO);
      for (const f of [fHdr, fRay, ...mip, ...blur]) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
        if (f.rb) gl.deleteRenderbuffer(f.rb);
      }
      gl.deleteFramebuffer(fShade);
      gl.deleteTexture(shadeTex);
      gl.deleteTexture(fieldTex);
      gl.deleteTexture(pathTex);
      gl.deleteTexture(nameTex);
      for (const p of [...scenePrograms, pDown, pUp, pRays, pFinal]) gl.deleteProgram(p);
    }

    return { mode: "webgl2-koinox", width: W, height: H, stepFrame, destroy };
  }

  window.KoinoxScenes = window.KoinoxScenes || {};
  window.KoinoxScenes[SCENE_META.id] = { meta: SCENE_META, createSimulation };
})();
