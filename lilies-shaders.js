(() => {
  "use strict";

  const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1.0,-1.0), vec2(1.0,-1.0), vec2(-1.0,1.0), vec2(1.0,1.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

  const PETAL_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aAttr0;
layout(location = 1) in vec4 aAttr1;
layout(location = 2) in vec3 aColor;

uniform sampler2D uCurvesTex;
uniform int uCurveRowBase;
uniform mat3 uMat;
uniform vec3 uOrigin;
uniform float uSize;
uniform float uWidthScale;
uniform float uCellArea;
uniform float uCausticAngle;
uniform vec2 uWorldHalf;
uniform float uGroupIdx;

out vec3 vPaint;
out float vGroup;

float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}

void main() {
  int kind = int(aAttr0.x + 0.5);
  int stepIdx = int(aAttr0.y + 0.5);
  vec4 curve = texelFetch(uCurvesTex, ivec2(stepIdx, uCurveRowBase + kind), 0);
  float sn = curve.x;
  float cs = curve.y;
  float rad = curve.z;
  float h = curve.w;

  float radial = rad - aAttr1.y * cs;
  float height = h + aAttr1.y * sn;
  float across = aAttr1.x * uWidthScale;
  float cPhi = aAttr0.z;
  float sPhi = aAttr0.w;

  vec3 local = vec3(radial * cPhi - across * sPhi, height, radial * sPhi + across * cPhi) * uSize;
  vec3 worldPos = uMat * local + uOrigin;

  float caustic = 1.0 + 1.3 * spike10(0.5 + 0.5 * cos(6.283185307 * 4.0 * aAttr1.z - uCausticAngle));
  float bloomShade = 0.52 + 0.48 * smoothstep(0.55, 1.0, uWidthScale);
  vPaint = aColor * (aAttr1.w * uWidthScale / uCellArea) * caustic * bloomShade;
  vGroup = uGroupIdx;

  gl_Position = vec4(worldPos.x / uWorldHalf.x, worldPos.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

  const STATIC_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aPaint;
layout(location = 2) in float aSway;

uniform mat3 uMat;
uniform vec3 uOrigin;
uniform vec3 uScaleXYZ;
uniform float uScalePaint;
uniform float uCellArea;
uniform float uTime;
uniform float uMotionScale;
uniform float uSwayAmp;
uniform vec2 uWorldHalf;
uniform float uGroupIdx;

out vec3 vPaint;
out float vGroup;

void main() {
  vec3 p = aPos * uScaleXYZ;
  vec3 worldPos = uMat * p + uOrigin;
  worldPos.x += uSwayAmp * uMotionScale * aSway * sin(uTime * uMotionScale * 1.45 + p.y * 3.5);
  vPaint = aPaint * (uScalePaint / uCellArea);
  vGroup = uGroupIdx;
  gl_Position = vec4(worldPos.x / uWorldHalf.x, worldPos.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

  const SPLAT_FS = `#version 300 es
precision highp float;
in vec3 vPaint;
in float vGroup;
layout(location = 0) out vec4 outLight;
layout(location = 1) out vec4 outGroup;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);
void main() {
  float lum = dot(vPaint, LUMA);
  outLight = vec4(vPaint, 0.0);
  int g = int(vGroup + 0.5);
  outGroup = vec4(
    g == 0 ? lum : 0.0,
    g == 1 ? lum : 0.0,
    g == 2 ? lum : 0.0,
    g == 3 ? lum : 0.0
  );
}`;

  const ANTHER_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in float aKind;

uniform mat3 uMat;
uniform vec3 uOrigin;
uniform vec3 uScaleXYZ;
uniform vec2 uWorldHalf;
uniform vec3 uAntherDark;
uniform vec3 uAntherBright;

out vec4 vColorKind;

const vec3 LIGHT_DIR = normalize(vec3(-0.30, 0.60, 0.74));
const vec3 STIGMA_COL = vec3(246.0, 214.0, 206.0);
const vec3 FILA_COL = vec3(255.0, 230.0, 222.0);
const vec3 PISTIL_COL = vec3(252.0, 238.0, 220.0);

void main() {
  vec3 local = aPos * uScaleXYZ;
  vec3 worldPos = uMat * local + uOrigin;
  float nLen = length(aNrm);
  vec3 nrm = nLen > 1e-5 ? normalize(uMat * aNrm) : vec3(0.0, 0.0, 1.0);
  float shade = 0.25 + 0.75 * clamp(dot(nrm, LIGHT_DIR), 0.0, 1.0);
  int k = int(aKind + 0.5);
  vec3 col;
  if (k == 5) {
    col = STIGMA_COL * (0.55 + 0.45 * shade);
  } else if (k == 3) {
    col = FILA_COL;
  } else if (k == 7) {
    col = PISTIL_COL;
  } else {
    col = mix(uAntherDark, uAntherBright, shade);
  }
  vColorKind = vec4(col, aKind);
  gl_Position = vec4(worldPos.x / uWorldHalf.x, worldPos.y / uWorldHalf.y, clamp(-worldPos.z * 0.4, -0.98, 0.98), 1.0);
  gl_PointSize = 1.0;
}`;

  const ANTHER_FS = `#version 300 es
precision highp float;
in vec4 vColorKind;
out vec4 outColor;
void main() {
  outColor = vColorKind;
}`;

  const SMOKE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uAuraTex;
uniform vec2 uWorldHalf;
uniform float uTime;
uniform float uMotionScale;
uniform vec3 uSmokeColA;
uniform vec3 uSmokeColB;
uniform vec3 uSmokeCrest;
layout(location = 0) out vec4 outLight;
layout(location = 1) out vec4 outGroup;

const float TAU = 6.283185307;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);

float valueNoise(vec2 p, float seed) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  float c00 = fract(sin(dot(i + vec2(0.0, 0.0), vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453);
  float c10 = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453);
  float c01 = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453);
  float c11 = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453);
  return mix(mix(c00, c10, u.x), mix(c01, c11, u.x), u.y);
}

float fbm(vec2 p, int octaves, float seed) {
  float total = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int k = 0; k < 5; k++) {
    if (k >= octaves) break;
    total += amp * valueNoise(p, seed + float(k));
    norm += amp;
    p = p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return total / norm;
}

float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}

void main() {
  float wx = (vUv.x * 2.0 - 1.0) * uWorldHalf.x;
  float wy = (vUv.y * 2.0 - 1.0) * uWorldHalf.y;
  float x = 0.52 + wx;
  float y = 0.96 - wy;

  float aura = texture(uAuraTex, vUv).r;
  float drift = uTime * uMotionScale * 0.024;
  float w1 = fbm(vec2(x * 1.6 + drift, y * 1.6 - drift * 0.6), 4, 21.0);
  float w2 = fbm(vec2(x * 1.6 + 5.2 - drift * 0.5, y * 1.6 + 1.3 + drift), 4, 23.0);
  float n0 = fbm(vec2(x * 1.8 + 1.4 * w1, y * 0.7 + 1.2 * w2), 5, 25.0);
  float n1 = fbm(vec2(x * 2.4 + 1.6 * w2, y * 0.55 - 0.8 * w1), 4, 29.0);
  float q1 = fbm(vec2(x * 2.0, y * 2.0), 3, 31.0) - 0.5;
  float q2 = fbm(vec2(x * 2.0 + 3.3, y * 2.0), 3, 37.0) - 0.5;
  float r0 = fbm(vec2(x * 3.0 + 2.0 * w2, y * 2.4), 3, 45.0);
  float r1 = fbm(vec2(x * 3.6, y * 3.0 + 2.0 * w1), 3, 47.0);

  float density = smoothstep(0.18, 0.58, fbm(vec2(x * 1.1 + 0.6 * w1, y * 0.8), 4, 41.0));
  float auraPow = aura > 1e-4 ? pow(aura, 0.8) : 0.0;
  float sideEnv = 0.30 * smoothstep(2.0, 0.25, abs(wx)) * smoothstep(1.90, 0.25, y);
  float envelope = max(1.8 * auraPow * smoothstep(1.95, 1.40, y) + 0.40 * smoothstep(0.50, 0.0, y), sideEnv);

  float tint = fbm(vec2(x * 2.0 + 9.0, y * 2.0), 3, 43.0);
  vec3 col = mix(uSmokeColA, uSmokeColB, smoothstep(0.35, 0.65, tint));
  vec3 crest = uSmokeCrest - col;

  float c = cos(1.7136);
  float s = sin(1.7136);
  float a = TAU * 4.0 * n0 + 1.2 * (q1 * c + q2 * s) - 1.7136;
  float b = TAU * 12.0 * n1 + 0.8 * (q2 * c - q1 * s) - 2.0 * 1.7136;
  float gateA = smoothstep(0.25, 0.95, 0.5 + 0.5 * cos(TAU * 2.0 * r0 + 1.7136));
  float gateB = smoothstep(0.25, 0.95, 0.5 + 0.5 * cos(TAU * 2.0 * r1 - 1.7136));
  float wave = 0.5 + 0.5 * cos(a);
  float veil = (0.5 + 0.5 * gateA) * smoothstep(0.50, 0.95, wave);
  float wd = (wave - 0.55) / 0.07;
  float edge = (0.3 + 0.7 * gateA) * exp(-(wd * wd));
  float wisp = (0.2 + 0.8 * veil) * gateB * spike10(0.5 + 0.5 * cos(b));
  float strength = 520.0 * density * envelope * (0.45 * veil + 0.9 * edge + 0.8 * wisp + 0.03);
  vec3 smokeRGB = (col + crest * min(0.8 * (edge + wisp), 0.6)) * strength;

  outLight = vec4(smokeRGB, 0.0);
  outGroup = vec4(dot(smokeRGB, LUMA), 0.0, 0.0, 0.0);
}`;

  const PEONY_PETAL_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP0;
layout(location = 1) in vec4 aP1;
layout(location = 2) in vec4 aP2;
layout(location = 3) in vec4 aP3;

uniform sampler2D uPeonyCurvesTex;
uniform int uPeonyIdx;
uniform int uCurveSteps;
uniform int uLayerCount;
uniform mat3 uFacingMat;
uniform vec2 uCenter;
uniform float uSize;
uniform float uMirrorX;
uniform float uLean;
uniform vec2 uWorldHalf;
uniform float uGlow;
uniform float uRimAngle;
uniform float uColorFill;
uniform int uCornerStyle;

out vec3 vPetalCol;
out vec4 vRimFar;
out float vDepth;

vec4 samplePeonyCurve(float s, int layerIdx) {
  float f = clamp(s, 0.0, 1.0) * float(uCurveSteps);
  int i0 = min(int(floor(f)), uCurveSteps - 1);
  int i1 = i0 + 1;
  float t = f - float(i0);
  int row = uPeonyIdx * uLayerCount + layerIdx;
  return mix(texelFetch(uPeonyCurvesTex, ivec2(i0, row), 0), texelFetch(uPeonyCurvesTex, ivec2(i1, row), 0), t);
}

vec3 evalPeonyLocal(float s, float v, int layerIdx, float layerVal, float size) {
  vec4 c = samplePeonyCurve(s, layerIdx);
  float lengthP = size * (0.46 + 0.54 * layerVal);
  float ripAmp = uCornerStyle == 2 ? 0.15 : (uCornerStyle == 1 ? 0.35 : (uCornerStyle == 3 ? 0.25 : 1.0));
  float ripple = (sin(4.6 * v + aP1.x) + 0.6 * sin(10.5 * v + aP1.y) + 0.35 * sin(19.0 * v + aP1.z)) * ripAmp;
  float bend = c.z + 0.10 * sin(5.0 * s + aP1.w) * s * ripAmp;
  float notchScale = 1.0 + 0.085 * ripple * (s * s * s) * 0.45;
  if (uCornerStyle == 4) {
    float cleft = exp(-pow(abs(v) / 0.24, 2.0)) * smoothstep(0.72, 1.0, s);
    notchScale *= (1.0 - 0.15 * cleft);
  }
  float outP = (0.05 + (c.x - 0.05) * notchScale) * size;
  float riseP = c.y * notchScale * size;
  float tip = uCornerStyle == 2
    ? pow(clamp(1.0 - (s - 0.45) / 0.55, 0.0, 1.0), 0.78)
    : (uCornerStyle == 3
        ? pow(clamp(1.0 - (s - 0.50) / 0.50, 0.0, 1.0), 0.68)
        : sqrt(clamp(1.0 - pow((s - 0.60) / 0.40, 2.0), 0.0, 1.0)));
  float baseW = 0.22 + 0.78 * pow(sin(1.5707963 * clamp(s / 0.60, 0.0, 1.0)), 1.1);
  float wMul = uCornerStyle == 3 ? 0.48 : (uCornerStyle == 1 ? 1.14 : (uCornerStyle == 2 ? 0.82 : (uCornerStyle == 4 ? 1.18 : 1.0)));
  float shapeS = uCornerStyle == 2 ? (s > 0.45 ? tip : baseW) : (uCornerStyle == 3 ? (s > 0.50 ? tip : baseW) : (s > 0.60 ? tip : baseW));
  float halfW = 0.47 * wMul * lengthP * (1.15 - 0.15 * layerVal) * shapeS;
  float edge = max(pow(abs(v), 2.4), 0.8 * pow(s, 5.0));
  float cupMul = uCornerStyle == 1 ? 1.95 : (uCornerStyle == 2 ? 1.35 : (uCornerStyle == 3 ? 0.65 : 1.0));
  float lift = halfW * 0.16 * cupMul * v * v * (1.6 - layerVal)
             + size * 0.058 * (0.7 + 0.5 * layerVal) * ripple * edge * s
             + 0.012 * size * sin(7.0 * v + 3.0 * s + aP2.x) * s * ripAmp;
  float rawX = outP - lift * cos(bend);
  float rawY = halfW * v;
  float rawZ = riseP + lift * sin(bend);
  float midX = 0.46 * lengthP;
  float yawAng = 0.62 * (1.0 - 0.6 * layerVal) * sin(aP2.y);
  float cy = cos(yawAng);
  float sy = sin(yawAng);
  float dx = rawX - midX;
  vec3 yawed = vec3(midX + cy * dx - sy * rawY, sy * dx + cy * rawY, rawZ);
  float turned = aP0.w + 0.24 * (1.3 - 0.8 * layerVal) * aP2.z;
  float ct = cos(turned);
  float st = sin(turned);
  return vec3(ct * yawed.x - st * yawed.y, st * yawed.x + ct * yawed.y, yawed.z);
}

void main() {
  float s = aP0.x;
  float v = aP0.y;
  int layerIdx = int(aP0.z + 0.5);
  float layerVal = aP3.z;
  float size = uSize * (1.0 + 0.13 * clamp(aP2.w, -1.4, 1.0));

  vec3 r0 = evalPeonyLocal(s, v, layerIdx, layerVal, size);
  vec3 rS = evalPeonyLocal(min(1.0, s + 0.035), v, layerIdx, layerVal, size);
  vec3 rV = evalPeonyLocal(s, min(1.0, v + 0.055), layerIdx, layerVal, size);

  vec3 p0 = uFacingMat * r0;
  vec3 pS = uFacingMat * rS;
  vec3 pV = uFacingMat * rV;

  p0.x *= uMirrorX;
  pS.x *= uMirrorX;
  pV.x *= uMirrorX;

  vec3 nrm = cross(pS - p0, pV - p0);
  float nLen = max(length(nrm), 1e-6);
  nrm /= nLen;
  if (nrm.z < 0.0) nrm = -nrm;

  vec3 lightDir = normalize(vec3(-0.45, -0.70, 0.42));
  float light = pow(clamp(0.50 + 0.62 * dot(nrm, lightDir), 0.0, 1.0), 1.2);
  light = clamp(light * (0.92 + 0.14 * aP3.y) * (0.55 + 0.45 * smoothstep(0.0, 0.6, s)), 0.0, 1.15);

  float core = exp(-(r0.x * r0.x + r0.y * r0.y) / (0.34 * size * 0.34 * size));
  float warm = clamp(1.15 - 1.5 * layerVal + 0.25 * sin(aP1.y), 0.0, 1.0);
  vec3 body = mix(vec3(250.0, 108.0, 150.0) / 255.0, vec3(255.0, 158.0, 128.0) / 255.0, 0.75 * warm);
  vec3 pale = mix(vec3(255.0, 178.0, 200.0) / 255.0, vec3(255.0, 220.0, 188.0) / 255.0, warm);
  vec3 baseDeep = vec3(196.0, 48.0, 104.0) / 255.0;
  vec3 col = mix(mix(baseDeep, body, 0.35 + 0.65 * warm), body, smoothstep(0.15, 0.75, s));
  col = mix(col, pale, 0.75 * smoothstep(0.55, 1.0, s) * smoothstep(0.35, 0.95, light));

  float vein = pow(abs(sin(3.14159265 * (5.5 * v + 0.6 * sin(2.5 * s + aP1.z) * v))), 10.0);
  col *= 1.0 + 0.22 * vein * smoothstep(0.1, 0.5, s) * smoothstep(1.0, 0.8, s);
  vec3 shade = mix(vec3(74.0, 12.0, 46.0) / 255.0, col, smoothstep(0.0, 0.85, light));
  vec3 petalRGB = shade * (0.42 + 0.78 * light) + 0.65 * (core * (0.4 + 0.6 * s)) * (vec3(255.0, 150.0, 96.0) / 255.0);

  float lengthP = size * (0.46 + 0.54 * layerVal);
  float tip = sqrt(clamp(1.0 - pow((s - 0.60) / 0.40, 2.0), 0.0, 1.0));
  float baseW = 0.22 + 0.78 * pow(sin(1.5707963 * clamp(s / 0.60, 0.0, 1.0)), 1.1);
  float halfW = 0.47 * lengthP * (1.15 - 0.15 * layerVal) * (s > 0.60 ? tip : baseW);
  float borderPx = min((1.0 - abs(v)) * halfW, (1.0 - s) * lengthP);
  float rimWidth = size * (2.6 / 196.0);
  float gleam = clamp(pow(0.5 + 0.5 * sin(2.3 * v + aP2.x), 2.0) * (0.55 + 0.45 * sin(5.1 * v + aP2.y)), 0.0, 1.0);
  float rim = exp(-pow(borderPx / max(rimWidth, 1e-5), 2.0)) * (0.28 + 1.15 * gleam) * smoothstep(0.12, 0.42, s);
  float far = length(p0.xy) / uSize;

  float fillMask = mix(0.18, 1.0, smoothstep(far - 0.36, far + 0.16, uColorFill * 1.48));
  float glowBoost = 1.0 + uGlow * (0.5 + 1.6 * exp(-(far * far) / (0.42 * 0.42)));

  vPetalCol = petalRGB * fillMask * glowBoost;
  vRimFar = vec4(rim, rim * cos(aP1.w + 2.4 * v - uRimAngle), far, s);
  vDepth = clamp(p0.z / max(uSize, 1e-4) + 1.0, 0.05, 2.5);

  vec2 leanP = vec2(p0.x + uLean * p0.y, p0.y - uLean * p0.x);
  vec2 worldXY = uCenter + vec2(leanP.x, -leanP.y);
  float ndcZ = clamp(-p0.z / (uSize * 1.6), -0.96, 0.96);
  gl_Position = vec4(worldXY.x / uWorldHalf.x, worldXY.y / uWorldHalf.y, ndcZ, 1.0);
}`;

  const PEONY_PETAL_FS = `#version 300 es
precision highp float;
in vec3 vPetalCol;
in vec4 vRimFar;
in float vDepth;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outInfo;
void main() {
  outColor = vec4(vPetalCol, 1.0);
  outInfo = vec4(vDepth, 1.0, vRimFar.x, vRimFar.y);
}`;

  const PEONY_VEIL_FS = `#version 300 es
precision highp float;
in vec4 vRimFar;
out vec4 outVeil;
void main() {
  if (vRimFar.x < 0.05) discard;
  outVeil = vec4(vRimFar.x * 0.085, 0.0, 0.0, 0.0);
}`;

  const PEONY_GREEN_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aCol;
layout(location = 2) in float aGrow;
layout(location = 3) in float aOwner;

uniform vec3 uGrowProg;
uniform float uTime;
uniform float uMotionScale;
uniform float uCellArea;
uniform vec2 uWorldHalf;
out vec3 vPaint;
void main() {
  int ow = int(aOwner + 0.5);
  float gProg = ow == 0 ? uGrowProg.x : (ow == 1 ? uGrowProg.y : uGrowProg.z);
  float vis = 1.0 - smoothstep(gProg - 0.06, gProg + 0.01, aGrow);
  if (vis <= 0.01) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 1.0;
    vPaint = vec3(0.0);
    return;
  }
  vec2 p = aPos;
  p.x += 0.010 * uMotionScale * aGrow * sin(uTime * uMotionScale * 1.15 + p.y * 2.5 + aOwner);
  vPaint = aCol * (vis / uCellArea) * 255.0;
  gl_Position = vec4(p.x / uWorldHalf.x, p.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

  const PEONY_GREEN_FS = `#version 300 es
precision highp float;
in vec3 vPaint;
out vec4 outColor;
void main() {
  outColor = vec4(vPaint, 0.0);
}`;

  const PEONY_THREAD_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec4 aParam;
layout(location = 2) in vec4 aMeta;

uniform vec3 uGrowProg;
uniform vec3 uBloomProg;
uniform float uFrontFilter;
uniform float uTime;
uniform float uMotionScale;
uniform vec2 uWorldHalf;
uniform float uThreadScale;
uniform vec2 uCenterShift[3];
uniform vec2 uRestCenter[3];
uniform float uScaleMod[3];

out vec2 vWarmCool;
const float TAU = 6.283185307;

void main() {
  if (abs(aParam.w - uFrontFilter) > 0.25) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 1.0;
    vWarmCool = vec2(0.0);
    return;
  }
  int ow = clamp(int(aMeta.x + 0.5), 0, 2);
  float gProg = ow == 0 ? uGrowProg.x : (ow == 1 ? uGrowProg.y : uGrowProg.z);
  float bProg = ow == 0 ? uBloomProg.x : (ow == 1 ? uBloomProg.y : uBloomProg.z);

  float u = aParam.x;
  float w = aParam.y;
  bool isCool = aParam.z > 0.5;
  bool isRiser = aMeta.w > 0.5;

  vec2 pos = aPos;
  float vis = 1.0;
  float waveMul = 1.0;

  if (isRiser) {
    vis = 1.0 - smoothstep(gProg - 0.05, gProg + 0.02, aMeta.z);
    pos.x += 0.010 * uMotionScale * aMeta.z * sin(uTime * uMotionScale * 1.15 + pos.y * 2.5 + aMeta.x);
    float rise = pow(0.5 + 0.5 * cos(TAU * (2.5 * u - uTime * uMotionScale * 0.42 + aMeta.y)), 8.0);
    waveMul = 0.7 + 2.4 * rise;
  } else {
    vis = smoothstep(0.15, 0.85, gProg) * (0.28 + 0.72 * smoothstep(0.0, 0.8, bProg));
    vec2 rel = (pos - uRestCenter[ow]) * uScaleMod[ow];
    pos = uRestCenter[ow] + rel + uCenterShift[ow];
    pos.x += 0.012 * uMotionScale * sin(uTime * uMotionScale * 1.1 + float(ow));
    float flow = pow(0.5 + 0.5 * cos(TAU * (1.2 * u + aMeta.y + 0.8182 - uTime * uMotionScale * 0.25)), 3.0);
    waveMul = 1.0 - 0.35 + 1.05 * flow;
  }

  float energy = w * vis * waveMul * uThreadScale;
  vWarmCool = isCool ? vec2(0.0, energy) : vec2(energy, 0.0);
  gl_Position = vec4(pos.x / uWorldHalf.x, pos.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

  const PEONY_THREAD_FS = `#version 300 es
precision highp float;
in vec2 vWarmCool;
out vec4 outWC;
void main() {
  outWC = vec4(vWarmCool, 0.0, 0.0);
}`;

  const PEONY_COMPOSE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPetalColTex;
uniform sampler2D uPetalInfoTex;
uniform sampler2D uBlur2Tex;
uniform sampler2D uBlur6Tex;
uniform sampler2D uVeilTex;
uniform sampler2D uGreenTex;
uniform sampler2D uBehindTex;
uniform sampler2D uFrontTex;
uniform float uTime;
uniform float uMotionScale;
uniform float uCornerHue;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outMeta;

vec3 shiftCornerHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle);
  float s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

vec3 ramp6(float l, vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4, vec3 c5) {
  float x = clamp(l, 0.0, 3.0);
  if (x < 0.20) return mix(c0, c1, x / 0.20);
  if (x < 0.55) return mix(c1, c2, (x - 0.20) / 0.35);
  if (x < 1.05) return mix(c2, c3, (x - 0.55) / 0.50);
  if (x < 1.80) return mix(c3, c4, (x - 1.05) / 0.75);
  return mix(c4, c5, (x - 1.80) / 1.20);
}

vec3 evalPinkThread(float l) {
  return ramp6(l, vec3(0.0), vec3(92,26,56)/255.0, vec3(206,82,130)/255.0, vec3(250,150,190)/255.0, vec3(255,208,228)/255.0, vec3(255,246,250)/255.0);
}
vec3 evalCoolThread(float l) {
  return ramp6(l, vec3(0.0), vec3(62,48,66)/255.0, vec3(158,132,160)/255.0, vec3(222,196,218)/255.0, vec3(246,232,244)/255.0, vec3(255,252,255)/255.0);
}

void main() {
  ivec2 coord = ivec2(gl_FragCoord.xy);
  ivec2 texSize = textureSize(uPetalColTex, 0);

  vec3 green = texelFetch(uGreenTex, coord, 0).rgb;
  float gMax = max(green.r, max(green.g, green.b));
  vec3 img = green;
  float alpha = gMax > 6.0 ? clamp(gMax / 26.0, 0.0, 1.0) : 0.0;
  float kind = gMax > 6.0 ? 2.0 : 0.0;

  vec2 bh = texelFetch(uBehindTex, coord, 0).rg;
  float bhLight = bh.r + bh.g;
  if (bhLight > 0.01) {
    vec3 thCol = shiftCornerHue(evalPinkThread(bh.r) + evalCoolThread(bh.g), uCornerHue) * 255.0;
    img = img * clamp(1.0 - 0.35 * bhLight, 0.35, 1.0) + thCol;
    alpha = max(alpha, clamp(bhLight * 2.5, 0.0, 1.0));
    if (bhLight > 0.10) kind = 4.0;
  }

  vec2 pixSize = 1.0 / vec2(texSize);
  vec2 swOff = vec2(
    2.2 * uMotionScale * sin(vUv.y * 42.0 + vUv.x * 16.0 + uTime * uMotionScale * 0.45),
    2.2 * uMotionScale * sin(vUv.x * 38.0 - vUv.y * 18.0 + uTime * uMotionScale * 0.35)
  ) * pixSize;
  vec2 sUv = clamp(vUv - swOff, vec2(0.0), vec2(1.0));
  vec4 pInfoRaw = texture(uPetalInfoTex, sUv);
  if (pInfoRaw.g < 0.35) {
    sUv = vUv;
    pInfoRaw = texelFetch(uPetalInfoTex, coord, 0);
  }

  if (pInfoRaw.g > 0.35) {
    vec3 pCol = texture(uPetalColTex, sUv).rgb * 255.0;
    vec2 b2 = texelFetch(uBlur2Tex, coord, 0).rg;
    vec2 b6 = texelFetch(uBlur6Tex, coord, 0).rg;
    float dSelf = pInfoRaw.r;
    float dSoft2 = b2.r / max(b2.g, 1e-3);
    float dSoft6 = b6.r / max(b6.g, 1e-3);
    float foldDark = clamp(0.65 * clamp((dSoft2 - dSelf) / 0.026, 0.0, 1.0) + 0.75 * clamp((dSoft6 - dSelf) / 0.072, 0.0, 1.0), 0.0, 1.0) * 0.94;
    pCol *= 1.0 - foldDark * vec3(0.78, 1.0, 0.86);

    float rim0 = pInfoRaw.b;
    float rimFlow = pInfoRaw.a;
    float rimEff = max(rim0 * (1.0 - 0.5 * 0.55) + 1.3 * 0.55 * rimFlow, 0.1 * rim0);
    float veil = texelFetch(uVeilTex, coord, 0).r;
    float lines = 1.24 * rimEff + 1.45 * veil;
    vec3 rimCol = vec3(255.0, 212.0, 226.0);
    vec3 flowerRGB = shiftCornerHue((pCol + lines * rimCol) / 255.0, uCornerHue) * 255.0;
    float pAlpha = pInfoRaw.g * 0.96;
    img = img * (1.0 - pAlpha) + flowerRGB;
    alpha = max(alpha, pAlpha);
    kind = 3.0;
  }

  vec2 fr = texelFetch(uFrontTex, coord, 0).rg;
  float frLight = fr.r + fr.g;
  if (frLight > 0.01) {
    vec3 thColF = shiftCornerHue(evalPinkThread(fr.r) + evalCoolThread(fr.g), uCornerHue) * 255.0;
    img = img * clamp(1.0 - 0.35 * frLight, 0.35, 1.0) + thColF;
    alpha = max(alpha, clamp(frLight * 3.0, 0.0, 1.0));
    if (frLight > 0.10) kind = 4.0;
  }

  if (alpha < 0.015) discard;
  outColor = vec4(img, alpha);
  outMeta = vec4(1.0, kind, 0.0, 0.0);
}`;

  const HEART_BG_VS = `#version 300 es
precision highp float;
const vec2 QUAD[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
uniform vec2 uHeartCenter;
uniform float uHeartScale;
uniform float uHeartRot;
uniform vec2 uWorldHalf;
out vec2 vLocal;
void main() {
  vec2 q = QUAD[gl_VertexID] * 0.72;
  vLocal = q;
  float c = cos(uHeartRot);
  float s = sin(uHeartRot);
  vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * uHeartScale + uHeartCenter;
  gl_Position = vec4(r.x / uWorldHalf.x, r.y / uWorldHalf.y, 0.0, 1.0);
}`;

  const HEART_BG_FS = `#version 300 es
precision highp float;
in vec2 vLocal;
uniform sampler2D uHaloTex;
uniform float uFadeIn;
uniform float uPhase;
uniform float uTime;
uniform float uMotionScale;
out vec4 outBg;

float hash2(vec2 p, float s) {
  return fract(sin(dot(p, vec2(127.1, 311.7)) + s * 74.7) * 43758.5453);
}
float vnoise(vec2 p, float s) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i, s), hash2(i + vec2(1.0, 0.0), s), u.x),
    mix(hash2(i + vec2(0.0, 1.0), s), hash2(i + vec2(1.0, 1.0), s), u.x),
    u.y
  );
}
float fbm3(vec2 p, float s) {
  return 0.571 * vnoise(p, s) + 0.286 * vnoise(p * 2.03 + 1.7, s + 1.0) + 0.143 * vnoise(p * 4.12 + 3.4, s + 2.0);
}

void main() {
  vec2 lutUv = vLocal / 1.44 + 0.5;
  vec2 ha = texture(uHaloTex, clamp(lutUv, 0.0, 1.0)).rg;
  float fill = ha.r;
  float aura = ha.g;
  if (aura < 0.01 && fill < 0.01) discard;

  vec2 uv = vLocal + vec2(0.5, 0.65);
  float dr = uTime * uMotionScale * 0.12 + uPhase;
  float n1 = fbm3(uv * 2.0 + dr * 0.15, 21.0);
  float n2 = fbm3(uv * 2.2 - dr * 0.12 + vec2(5.2, 1.3), 23.0);
  float wave = 0.5 + 0.5 * cos(18.0 * n1 + 1.6 * n2 - 4.57 + uTime * uMotionScale * 0.35);
  float veil = smoothstep(0.45, 0.95, wave);
  float wisp = pow(0.5 + 0.5 * cos(32.0 * n2 - 9.14), 4.0);
  float strength = 0.92 * pow(max(aura, 0.0), 0.75) * (0.48 * veil + 0.45 * wisp + 0.08);
  vec3 tint = mix(vec3(150, 34, 70) / 255.0, vec3(206, 74, 136) / 255.0, n1);
  vec3 haloCol = vec3(150, 22, 70) / 255.0;
  vec3 smoke = mix(tint, vec3(255, 176, 214) / 255.0, min(0.5 * wisp, 0.45)) * strength;
  vec3 total = (smoke + 0.34 * aura * haloCol + 0.22 * fill * haloCol) * uFadeIn;
  outBg = vec4(total, 1.0);
}`;

  const HEART_SPLAT_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPosSide;
layout(location = 1) in vec4 aWave0;
layout(location = 2) in vec4 aWave1;

uniform vec2 uHeartCenter;
uniform float uHeartScale;
uniform float uHeartRot;
uniform float uSwayAngle;
uniform float uFlowShift;
uniform float uFadeIn;
uniform float uTime;
uniform float uMotionScale;
uniform float uWeightScale;
uniform vec2 uWorldHalf;

out vec2 vRibFib;
const float TAU = 6.283185307;

void main() {
  int kf = int(aWave1.w + 0.5);
  vec2 pos = aPosSide.xy;
  float weight = aWave0.y * uFadeIn * uWeightScale;
  float share = aWave0.z;
  float bend = aWave0.w;

  if (kf == 0) {
    float twist = aWave1.x;
    float waverAmt = aWave1.y;
    float slim = 0.42 + (1.0 - 0.42) * abs(cos(0.5 * twist + 0.55 * sin(bend + uSwayAngle)));
    float waver = (3.2 / 740.0) * (0.35 + waverAmt) * sin(TAU * 1.1 * share + bend - uSwayAngle);
    pos += aPosSide.zw * (aWave0.x * slim + waver);
    float flow = pow(0.5 + 0.5 * cos(TAU * 1.4 * share + bend - uFlowShift), 3.0);
    float lightMod = 1.0 - 0.75 * 0.5 + 0.75 * 1.3 * flow + aWave1.z;
    vRibFib = vec2(weight * lightMod * 1.15, 0.0);
  } else if (kf == 1) {
    float rise = pow(0.5 + 0.5 * cos(TAU * (1.5 * share + bend) + 0.571 - uTime * uMotionScale * 0.9), 6.0);
    float sway = (5.0 / 740.0) * uMotionScale * sin(TAU * (share + bend) + 1.714 + uTime * uMotionScale * 0.8) * share * (1.0 - share) * 4.0;
    pos.x += sway;
    vRibFib = vec2(0.0, weight * (0.55 + 1.5 * rise) * 2.2);
  } else {
    vRibFib = vec2(weight * 1.75, 0.0);
  }

  float c = cos(uHeartRot);
  float s = sin(uHeartRot);
  vec2 wp = vec2(c * pos.x - s * pos.y, s * pos.x + c * pos.y) * uHeartScale + uHeartCenter;
  gl_Position = vec4(wp.x / uWorldHalf.x, wp.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

  const HEART_SPLAT_FS = `#version 300 es
precision highp float;
in vec2 vRibFib;
out vec4 outLight;
void main() {
  outLight = vec4(vRibFib, 0.0, 0.0);
}`;

  const HEART_COMPOSE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uHeartBgTex;
uniform sampler2D uHeartLightTex;
uniform sampler2D uExistingColTex;
uniform sampler2D uExistingMetaTex;
uniform float uRibbonHue;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outMeta;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);

vec3 shiftRibbonHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle);
  float s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

vec3 heartRamp(float l) {
  float x = clamp(l, 0.0, 3.0);
  vec3 c0 = vec3(0.0);
  vec3 c1 = vec3(104, 10, 52) / 255.0;
  vec3 c2 = vec3(214, 28, 116) / 255.0;
  vec3 c3 = vec3(250, 92, 172) / 255.0;
  vec3 c4 = vec3(255, 178, 222) / 255.0;
  vec3 c5 = vec3(255, 240, 250) / 255.0;
  if (x < 0.20) return mix(c0, c1, x / 0.20);
  if (x < 0.55) return mix(c1, c2, (x - 0.20) / 0.35);
  if (x < 1.05) return mix(c2, c3, (x - 0.55) / 0.50);
  if (x < 1.80) return mix(c3, c4, (x - 1.05) / 0.75);
  return mix(c4, c5, (x - 1.80) / 1.20);
}

void main() {
  ivec2 coord = ivec2(gl_FragCoord.xy);
  vec4 exCol = texelFetch(uExistingColTex, coord, 0);
  vec4 exMeta = texelFetch(uExistingMetaTex, coord, 0);

  vec3 bg = texelFetch(uHeartBgTex, coord, 0).rgb;
  vec2 rf = texelFetch(uHeartLightTex, coord, 0).rg;
  float ribbon = rf.r;
  float fiber = rf.g;
  float total = ribbon + fiber;

  vec3 col = shiftRibbonHue(bg * clamp(1.0 - 0.8 * total, 0.0, 1.0) + heartRamp(total), uRibbonHue);
  vec3 col255 = clamp(col * 255.0, 0.0, 255.0);
  float luma = dot(col255, LUMA);

  if (luma < 5.0 && exCol.a < 0.015) {
    outColor = vec4(0.0);
    outMeta = vec4(0.0);
    return;
  }

  if (luma >= 5.0) {
    float hKind = ribbon > 0.10 ? 5.0 : (fiber > 0.06 ? 3.0 : 4.0);
    float hAlpha = smoothstep(5.0, 28.0, luma);
    vec3 mergedRGB = exCol.a > 0.02 ? mix(exCol.rgb, col255, hAlpha) : col255;
    float mergedA = max(exCol.a, hAlpha);
    outColor = vec4(mergedRGB, mergedA);
    outMeta = hAlpha > 0.35 ? vec4(2.0, hKind, 0.0, 0.0) : exMeta;
  } else {
    outColor = exCol;
    outMeta = exMeta;
  }
}`;

  const AUX_MERGE_FS = `#version 300 es
precision highp float;
uniform sampler2D uBaseToneTex;
uniform sampler2D uAuxColTex;
uniform sampler2D uAuxMetaTex;
uniform int uEdgeIdx[13];

layout(location = 0) out vec4 outTone;
layout(location = 1) out vec4 outEdge;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec4 base = texelFetch(uBaseToneTex, cell, 0);
  ivec2 hc = cell * 2;
  ivec2 hiMax = textureSize(uAuxColTex, 0) - ivec2(1);

  vec4 c00 = texelFetch(uAuxColTex, clamp(hc + ivec2(0, 0), ivec2(0), hiMax), 0);
  vec4 c10 = texelFetch(uAuxColTex, clamp(hc + ivec2(1, 0), ivec2(0), hiMax), 0);
  vec4 c01 = texelFetch(uAuxColTex, clamp(hc + ivec2(0, 1), ivec2(0), hiMax), 0);
  vec4 c11 = texelFetch(uAuxColTex, clamp(hc + ivec2(1, 1), ivec2(0), hiMax), 0);

  float aAvg = 0.25 * (c00.a + c10.a + c01.a + c11.a);
  if (aAvg < 0.03) {
    outTone = base;
    outEdge = vec4(0.0);
    return;
  }

  vec4 mBest = c11.a >= c00.a ? texelFetch(uAuxMetaTex, clamp(hc + ivec2(1, 1), ivec2(0), hiMax), 0)
                               : texelFetch(uAuxMetaTex, clamp(hc + ivec2(0, 0), ivec2(0), hiMax), 0);
  if (mBest.r < 0.5) {
    mBest = c01.a >= c10.a ? texelFetch(uAuxMetaTex, clamp(hc + ivec2(0, 1), ivec2(0), hiMax), 0)
                           : texelFetch(uAuxMetaTex, clamp(hc + ivec2(1, 0), ivec2(0), hiMax), 0);
  }

  vec3 auxAvg = 0.25 * (c00.rgb + c10.rgb + c01.rgb + c11.rgb);
  float artType = mBest.r;
  float wordIdx = mBest.g;
  float baseKind = base.a;
  float packedKind = artType * 16.0 + wordIdx;

  float l00 = dot(c00.rgb, LUMA) / 255.0;
  float l10 = dot(c10.rgb, LUMA) / 255.0;
  float l01 = dot(c01.rgb, LUMA) / 255.0;
  float l11 = dot(c11.rgb, LUMA) / 255.0;
  float hi = max(max(l00, l10), max(l01, l11));
  float lo = min(min(l00, l10), min(l01, l11));
  float diff = hi - lo;

  vec3 merged = (baseKind < 0.5 && (wordIdx == 0.0 || wordIdx == 4.0))
    ? max(base.rgb, auxAvg)
    : mix(base.rgb, auxAvg, clamp(aAvg * 1.15, 0.0, 1.0));

  vec4 edgeOut = vec4(0.0);
  if (diff > max(0.09, 0.30 * hi)) {
    float p00 = (l00 - lo) / diff;
    float p10 = (l10 - lo) / diff;
    float p01 = (l01 - lo) / diff;
    float p11 = (l11 - lo) / diff;
    float gx = (p10 + p11) - (p00 + p01);
    float gy = (p01 + p11) - (p00 + p10);
    float diag = (p11 + p00) - (p01 + p10);

    int eSlot = 12;
    if (abs(diag) > 0.72) {
      eSlot = diag > 0.0 ? 0 : 1;
    } else if (abs(gx) > 1.35 * abs(gy)) {
      eSlot = abs(gx) > 1.6 ? 2 : (gx > 0.0 ? 8 : 7);
    } else if (abs(gy) > 1.35 * abs(gx)) {
      eSlot = gy > 0.0 ? 5 : 4;
    } else if (abs(gx) > 0.45 && abs(gy) > 0.45) {
      eSlot = (gx * gy > 0.0) ? 0 : 1;
    } else {
      eSlot = gy >= 0.0 ? 11 : 9;
    }

    float w00 = p00 * p00, w10 = p10 * p10, w01 = p01 * p01, w11 = p11 * p11;
    float b00 = (1.0 - p00) * (1.0 - p00), b10 = (1.0 - p10) * (1.0 - p10);
    float b01 = (1.0 - p01) * (1.0 - p01), b11 = (1.0 - p11) * (1.0 - p11);
    vec3 frontAux = (c00.rgb * w00 + c10.rgb * w10 + c01.rgb * w01 + c11.rgb * w11) / max(w00 + w10 + w01 + w11, 1e-4);
    vec3 backAux = (c00.rgb * b00 + c10.rgb * b10 + c01.rgb * b01 + c11.rgb * b11) / max(b00 + b10 + b01 + b11, 1e-4);
    backAux = backAux + (auxAvg - backAux) * 0.35;

    merged = mix(base.rgb, frontAux * 1.08, clamp(aAvg * 1.15, 0.0, 1.0));
    vec3 backFin = mix(base.rgb * 0.50, backAux * 0.54, clamp(aAvg * 1.15, 0.0, 1.0));
    edgeOut = vec4(float(uEdgeIdx[eSlot]) + 1.0, backFin);
  }

  outTone = vec4(merged, packedKind);
  outEdge = edgeOut;
}`;

  const DOWNSAMPLE_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform ivec2 uSrcSize;
out vec4 outColor;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2;
  ivec2 maxP = uSrcSize - ivec2(1);
  vec4 c00 = texelFetch(uTex, clamp(p, ivec2(0), maxP), 0);
  vec4 c10 = texelFetch(uTex, clamp(p + ivec2(1, 0), ivec2(0), maxP), 0);
  vec4 c01 = texelFetch(uTex, clamp(p + ivec2(0, 1), ivec2(0), maxP), 0);
  vec4 c11 = texelFetch(uTex, clamp(p + ivec2(1, 1), ivec2(0), maxP), 0);
  outColor = 0.25 * (c00 + c10 + c01 + c11);
}`;

  const BOX_BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform ivec2 uSize;
uniform ivec2 uDir;
uniform int uRadius;
out vec4 outColor;
void main() {
  ivec2 coord = ivec2(gl_FragCoord.xy);
  vec4 sum = vec4(0.0);
  for (int i = -16; i <= 16; i++) {
    if (i < -uRadius || i > uRadius) continue;
    ivec2 p = coord + uDir * i;
    if (p.x >= 0 && p.x < uSize.x && p.y >= 0 && p.y < uSize.y) {
      sum += texelFetch(uTex, p, 0);
    }
  }
  outColor = sum / float(2 * uRadius + 1);
}`;

  const TONE_ANTHER_FS = `#version 300 es
precision highp float;
uniform sampler2D uLightTex;
uniform sampler2D uSmoothTex;
uniform sampler2D uGroupTex;
uniform sampler2D uAntherTex;
uniform float uBloomFactor;

layout(location = 0) out vec4 outTone;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);

void main() {
  ivec2 coord = ivec2(gl_FragCoord.xy);
  vec3 raw = texelFetch(uLightTex, coord, 0).rgb;
  vec3 soft = texelFetch(uSmoothTex, coord, 0).rgb;
  vec3 light = raw + 0.6 * (soft - raw);

  float luma = dot(light, LUMA);
  float shown = 255.0 * (1.0 - exp(-luma * (1.0 / 255.0)));
  vec3 color = light * (shown / max(luma, 1e-3));
  float wt = 0.85 * smoothstep(520.0, 1800.0, luma);
  color = clamp(mix(color, vec3(shown), wt), 0.0, 255.0);

  vec4 g = texelFetch(uGroupTex, coord, 0);
  float best = g.x;
  int kind = 0;
  if (g.y > best) { best = g.y; kind = 1; }
  if (g.z > best) { best = g.z; kind = 2; }
  if (g.w > best) { kind = 3; }

  vec4 ant = texelFetch(uAntherTex, coord, 0);
  if (ant.w > 0.5) {
    int ak = int(ant.w + 0.5);
    float alpha = ((ak == 4 || ak == 5) ? 0.82 : 1.0) * (0.35 + 0.65 * uBloomFactor);
    float under = dot(color, LUMA);
    float sLuma = max(1.0, dot(ant.rgb, LUMA));
    float lift = (ak == 4) ? clamp(0.6 * under / sLuma, 1.0, 2.2) : 1.0;
    vec3 target = min(ant.rgb * lift, vec3(255.0));
    color = color + alpha * (target - color);
    if (alpha > 0.35) kind = ak;
  }

  outTone = vec4(color, float(kind));
}`;

  const SPARK_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aWorldXY;
layout(location = 1) in float aLight;
uniform vec2 uWorldHalf;
out float vLight;
void main() {
  vLight = aLight;
  gl_Position = vec4(aWorldXY.x / uWorldHalf.x, aWorldXY.y / uWorldHalf.y, 0.0, 1.0);
  gl_PointSize = 5.0;
}`;

  const SPARK_FS = `#version 300 es
precision highp float;
in float vLight;
out vec4 outColor;
void main() {
  ivec2 p = ivec2(floor(gl_PointCoord * 5.0)) - ivec2(2);
  if (p.x != 0 && p.y != 0) discard;
  int reach = abs(p.x) + abs(p.y);
  float weight = reach == 0 ? 1.0 : (reach == 1 ? 0.7 : 0.49);
  vec3 spark = vec3(255.0, 250.0, 255.0) * (weight * vLight);
  outColor = vec4(spark, 1.0);
}`;

  const EMIT_FS = `#version 300 es
precision highp float;
uniform sampler2D uToneTex;
uniform sampler2D uSparkTex;
uniform vec3 uNeonGlow;
layout(location = 0) out vec4 outToneFinal;
layout(location = 1) out vec4 outEmit;

const vec3 LUMA = vec3(0.30, 0.59, 0.11);
const float KIND_GLOW[8] = float[8](0.22, 0.65, 0.50, 0.55, 0.45, 0.20, 2.2, 0.5);

void main() {
  ivec2 coord = ivec2(gl_FragCoord.xy);
  vec4 t = texelFetch(uToneTex, coord, 0);
  vec3 color = t.rgb;
  int packed = int(t.a + 0.5);
  int art = packed / 16;
  int kind = clamp(packed - art * 16, 0, 7);

  vec4 sp = texelFetch(uSparkTex, coord, 0);
  if (sp.a > 0.5 && dot(sp.rgb, LUMA) > dot(color, LUMA)) {
    color = max(color, sp.rgb);
    kind = 6;
    packed = art * 16 + 6;
  }

  color = clamp(color * 1.22, 0.0, 255.0);
  float lumaNorm = dot(color, LUMA) / 255.0;
  vec3 neon = mix(color, uNeonGlow * lumaNorm, 0.45);
  float kg = art == 0 ? KIND_GLOW[kind] : (kind == 6 ? 2.2 : (kind == 0 || kind == 4 ? 0.34 : 0.78));

  outToneFinal = vec4(color, float(packed));
  outEmit = vec4(neon * kg, 1.0);
}`;

  const GLOW_SUM_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uGlow0;
uniform sampler2D uGlow1;
uniform sampler2D uGlow2;
out vec4 outGlow;
void main() {
  vec3 g0 = texture(uGlow0, vUv).rgb;
  vec3 g1 = texture(uGlow1, vUv).rgb;
  vec3 g2 = texture(uGlow2, vUv).rgb;
  outGlow = vec4((0.40 * g0 + 0.36 * g1 + 0.24 * g2) / 255.0, 1.0);
}`;

  const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uToneTex;
uniform sampler2D uEdgeTex;
uniform sampler2D uGlowTex;
uniform sampler2D uAtlasTex;
uniform sampler2D uRampTex;
uniform sampler2D uWordTex;
uniform sampler2D uMariamTex;
uniform ivec2 uGridSize;
uniform float uNumChars;
uniform int uBlankIdx;
uniform float uTime;
uniform float uMotionScale;
uniform float uHueShift;

out vec4 outFrag;
const vec3 LUMA = vec3(0.30, 0.59, 0.11);

vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle);
  float s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  vec2 gridPos = vUv * vec2(uGridSize);
  ivec2 cell = clamp(ivec2(floor(gridPos)), ivec2(0), uGridSize - ivec2(1));
  vec2 subUv = fract(gridPos);

  vec4 t = texelFetch(uToneTex, cell, 0);
  vec3 color = t.rgb;
  int packed = int(t.a + 0.5);
  int art = packed / 16;
  int kind = clamp(packed - art * 16, 0, 7);
  float luma = dot(color, LUMA);

  vec4 edgeInfo = texelFetch(uEdgeTex, cell, 0);
  vec3 charRGB = vec3(0.0);

  if (luma >= 7.0) {
    int charIdx = uBlankIdx;
    float fillRatio = 0.45;
    vec3 backColor = color * fillRatio;

    if (art == 0) {
      float level = clamp((luma / 255.0) * 1.0, 0.0, 0.999);
      float rLen = texelFetch(uRampTex, ivec2(0, kind), 0).g * 255.0;
      int stepIdx = clamp(int(floor(level * rLen)), 0, 7);
      charIdx = int(texelFetch(uRampTex, ivec2(stepIdx, kind), 0).r * 255.0 + 0.5);
    } else {
      fillRatio = 0.54;
      backColor = color * fillRatio;
      if (kind != 6 && edgeInfo.r >= 0.5) {
        charIdx = int(edgeInfo.r - 1.0 + 0.5);
        backColor = edgeInfo.gba;
      } else {
        int rowIdx = clamp(kind, 0, 6);
        int wLen = int(texelFetch(uWordTex, ivec2(0, rowIdx), 0).g * 255.0 + 0.5);
        int topDownRow = uGridSize.y - 1 - cell.y;
        int wCol = (cell.x + 5 * topDownRow) % max(wLen, 1);
        charIdx = int(texelFetch(uWordTex, ivec2(wCol, rowIdx), 0).r * 255.0 + 0.5);
      }
    }

    if (charIdx != uBlankIdx) {
      float u = (float(charIdx) + subUv.x) / uNumChars;
      float ink = smoothstep(0.08, 0.72, texture(uAtlasTex, vec2(u, subUv.y)).r);
      charRGB = mix(backColor, color, ink) / 255.0;
      // Shift flower/heart/petal hues while keeping green stems & leaves natural
      if (kind != 2) {
        charRGB = shiftHue(charRGB, uHueShift);
      }
    }
  }

  vec3 flowerGlow = shiftHue(texture(uGlowTex, vUv).rgb, uHueShift);
  float fadeIn = min(1.0, uTime / 1.4);
  float pulse = (0.86 + 0.14 * uMotionScale * sin(uTime * uMotionScale * 1.4)) * fadeIn;
  vec3 mariamSample = texture(uMariamTex, vUv).rgb * pulse;

  float fgSum = 0.0;
  for (int dy = -2; dy <= 2; dy++) {
    for (int dx = -2; dx <= 2; dx++) {
      ivec2 nc = clamp(cell + ivec2(dx, dy), ivec2(0), uGridSize - ivec2(1));
      vec4 nt = texelFetch(uToneTex, nc, 0);
      int np = int(nt.a + 0.5);
      int na = np / 16;
      int nk = clamp(np - na * 16, 0, 7);
      bool isFg = (na == 0 && nk >= 1 && nk != 6) || (na >= 1 && nk != 0 && nk != 4 && nk != 6);
      if (isFg) {
        fgSum += dot(nt.rgb, LUMA);
      }
    }
  }
  float fgLumaAvg = fgSum / 25.0;
  bool selfFg = (art == 0 && kind >= 1 && kind != 6) || (art >= 1 && kind != 0 && kind != 4 && kind != 6);
  float fgOcc = max(
    selfFg ? 0.94 * smoothstep(2.0, 18.0, luma) : 0.0,
    0.94 * smoothstep(2.0, 14.0, fgLumaAvg)
  );
  if (!selfFg && kind != 6) {
    fgOcc = max(fgOcc, 0.20 * smoothstep(28.0, 140.0, luma));
  }
  vec3 mariamBg = mariamSample * (1.0 - fgOcc);

  vec3 bg = vec3(4.0, 2.0, 3.0) / 255.0;
  vec3 bgAndGlow = bg + mariamBg + flowerGlow;
  vec3 finalCol = max(bgAndGlow, charRGB);
  outFrag = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}`;

  window.LiliesShaders = {
    QUAD_VS,
    PETAL_VS,
    STATIC_VS,
    SPLAT_FS,
    ANTHER_VS,
    ANTHER_FS,
    SMOKE_FS,
    PEONY_PETAL_VS,
    PEONY_PETAL_FS,
    PEONY_VEIL_FS,
    PEONY_GREEN_VS,
    PEONY_GREEN_FS,
    PEONY_THREAD_VS,
    PEONY_THREAD_FS,
    PEONY_COMPOSE_FS,
    HEART_BG_VS,
    HEART_BG_FS,
    HEART_SPLAT_VS,
    HEART_SPLAT_FS,
    HEART_COMPOSE_FS,
    AUX_MERGE_FS,
    DOWNSAMPLE_FS,
    BOX_BLUR_FS,
    TONE_ANTHER_FS,
    SPARK_VS,
    SPARK_FS,
    EMIT_FS,
    GLOW_SUM_FS,
    FINAL_FS,
  };
})();
