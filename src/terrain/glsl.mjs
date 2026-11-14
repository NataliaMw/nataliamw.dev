import { PALETTE, hexToRgb01 } from "./palette.mjs";
import { DERIVED, SHADING } from "./shading.mjs";
import { REGION } from "./region.mjs";

const f = (value) => (Number.isInteger(value) ? `${value}.0` : String(value));
const vec3 = (rgb) => `vec3(${rgb.map((c) => f(Number(c.toFixed(6)))).join(", ")})`;

export const PALETTE_GLSL = `
const vec3 PAPER = ${vec3(hexToRgb01(PALETTE.paper))};
const vec3 INK = ${vec3(hexToRgb01(PALETTE.ink))};
const vec3 BLUE = ${vec3(hexToRgb01(PALETTE.blue))};
const vec3 AQUA = ${vec3(hexToRgb01(PALETTE.aqua))};
const vec3 SOIL = ${vec3(hexToRgb01(PALETTE.soil))};
const vec3 LIT_SLOPE = ${vec3(DERIVED.litSlope)};
const vec3 FLAT_GROUND = ${vec3(DERIVED.flatGround)};
const vec3 SHADOW_SLOPE = ${vec3(DERIVED.shadowSlope)};
const vec3 HAZE = ${vec3(DERIVED.haze)};
const vec3 WATER_PAPER = ${vec3(DERIVED.waterPaper)};
`;

export const RELIEF_GLSL = `
uniform vec3 uLamp;
vec3 reliefColour(vec3 n, float heightNorm, float dist) {
  float flatLight = sin(${f(Number(((SHADING.lampElevationDeg * Math.PI) / 180).toFixed(9)))});
  float t = dot(n, uLamp) - flatLight;
  float contrast = ${f(SHADING.contrastValley)} + (1.0 - ${f(SHADING.contrastValley)}) * heightNorm;
  float gain = t > 0.0 ? ${f(SHADING.gainLit)} : ${f(SHADING.gainShade)};
  float d = clamp(t * gain * contrast, -1.0, 1.0);
  vec3 colour = d > 0.0 ? mix(FLAT_GROUND, LIT_SLOPE, d) : mix(FLAT_GROUND, SHADOW_SLOPE, -d * 0.8);
  colour = mix(colour, PAPER, ${f(SHADING.lightnessWithHeight)} * heightNorm);
  float haze = ${f(SHADING.hazeStrength)} * smoothstep(${f(SHADING.hazeNear)}, 1.0, dist) * (1.0 - ${f(SHADING.hazeValleyBias)} * heightNorm);
  return mix(colour, HAZE, haze);
}
`;

export const HEIGHT_GLSL = `
uniform sampler2D uHeight;
const float GRID = ${f(REGION.gridSize)};
float heightTexel(ivec2 i) {
  return texelFetch(uHeight, clamp(i, ivec2(0), ivec2(${REGION.gridSize - 1})), 0).r;
}
float heightAt(vec2 uv) {
  vec2 s = uv * GRID - 0.5;
  vec2 i0 = floor(s);
  vec2 fr = s - i0;
  ivec2 b = ivec2(i0);
  return mix(mix(heightTexel(b), heightTexel(b + ivec2(1, 0)), fr.x), mix(heightTexel(b + ivec2(0, 1)), heightTexel(b + ivec2(1, 1)), fr.x), fr.y);
}
`;

export const TERRAIN_GLSL = `
uniform sampler2D uSlope;
uniform sampler2D uNoise;
uniform float uWaterline;
const float NOISE_SIZE = ${f(SHADING.noiseSize)};
vec2 slopeTexel(ivec2 i) {
  return texelFetch(uSlope, clamp(i, ivec2(0), ivec2(${REGION.gridSize - 1})), 0).rg;
}
float noiseTexel(ivec2 i) {
  ivec2 w = ivec2(mod(vec2(i), NOISE_SIZE));
  return texelFetch(uNoise, w, 0).r;
}
vec2 slopeAt(vec2 uv) {
  vec2 s = uv * GRID - 0.5;
  vec2 i0 = floor(s);
  vec2 fr = s - i0;
  ivec2 b = ivec2(i0);
  return mix(mix(slopeTexel(b), slopeTexel(b + ivec2(1, 0)), fr.x), mix(slopeTexel(b + ivec2(0, 1)), slopeTexel(b + ivec2(1, 1)), fr.x), fr.y);
}
float wobbleAt(vec2 uv) {
  vec2 s = uv * ${f(SHADING.wobbleFrequency)} - 0.5;
  vec2 i0 = floor(s);
  vec2 fr = s - i0;
  ivec2 b = ivec2(i0);
  return mix(mix(noiseTexel(b), noiseTexel(b + ivec2(1, 0)), fr.x), mix(noiseTexel(b + ivec2(0, 1)), noiseTexel(b + ivec2(1, 1)), fr.x), fr.y);
}
float contourCoverage(float height, float widthMetres, float step, float edgeLow, float edgeHigh) {
  float k = height / step;
  float distance = abs(k - floor(k + 0.5)) * step;
  float pixels = distance / max(widthMetres, 0.0001);
  return 1.0 - smoothstep(edgeLow, edgeHigh, pixels);
}
vec3 terrainColour(vec2 uv, vec2 fragPx, float dist) {
  float height = heightAt(uv);
  vec2 slope = slopeAt(uv);
  float widthMetres = fwidth(height);
  float heightNorm = clamp(height / ${f(SHADING.heightVisibleMax)}, 0.0, 1.0);
  float ex = ${f(SHADING.normalExaggeration)} * (${f(SHADING.flatDamping)} + (1.0 - ${f(SHADING.flatDamping)}) * smoothstep(0.0, ${f(SHADING.flatRamp)}, height));
  vec3 n = normalize(vec3(-slope.x * ex, 1.0, -slope.y * ex));
  vec3 colour = reliefColour(n, heightNorm, dist);

  float fadeLow = smoothstep(${f(SHADING.contourMinHeight - 2)}, ${f(SHADING.contourMinHeight + 4)}, height);
  float fine = contourCoverage(height, widthMetres, ${f(SHADING.contourStep)}, 0.4, 1.2) * fadeLow;
  float index = contourCoverage(height, widthMetres, ${f(SHADING.indexStep)}, 0.7, 1.8) * fadeLow;
  colour = mix(colour, mix(SOIL, INK, heightNorm), fine * 0.35);
  colour = mix(colour, BLUE, index * 0.7);

  float wobble = (wobbleAt(uv) - 0.5) * ${f(SHADING.wobbleMetres)};
  float above = (height + wobble - uWaterline) / max(widthMetres, 0.02);
  float waterCoverage = clamp(0.5 - above, 0.0, 1.0);
  float stripePhase = uv.y * ${f(SHADING.stripeCount)};
  float stripeWidth = max(fwidth(stripePhase), 0.001);
  float stripe = fract(stripePhase);
  float line = 1.0 - smoothstep(${f(SHADING.stripeHalfWidth)} - stripeWidth, ${f(SHADING.stripeHalfWidth)} + stripeWidth, abs(stripe - 0.5));
  vec3 water = mix(WATER_PAPER, AQUA, line * 0.85);
  float shore = 1.0 - smoothstep(0.5, 1.5, abs(above));
  colour = mix(colour, water, waterCoverage);
  colour = mix(colour, INK, shore * 0.45 * (1.0 - 0.5 * waterCoverage));

  ivec2 g = ivec2(mod(floor(fragPx), NOISE_SIZE));
  float grain = texelFetch(uNoise, g, 0).r;
  colour *= 1.0 + (grain - 0.5) * ${f(SHADING.grainAmount)};

  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  return mix(PAPER, colour, smoothstep(0.0, ${f(SHADING.edgeFade)}, edge));
}
`;
