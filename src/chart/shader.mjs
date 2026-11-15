import { COLORS, HEIGHT } from "./config.mjs";
import { PLATES, CONTOURS_METRES, glslNumber } from "./bands.mjs";
import { PLANE, RELIEF_Y, HEIGHT_CAP_METRES } from "./camera.mjs";

function rgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  const parts = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((part) => (part / 255).toFixed(4));
  return `vec3(${parts.join(", ")})`;
}

export const SOUNDING_CELLS = 30;
export const GRID = 256;

export const vertexShader = `
uniform sampler2D uHeight;
uniform float uRelief;
varying vec2 vUv;
void main() {
  vUv = vec2(uv.x, 1.0 - uv.y);
  float h = texture2D(uHeight, vUv).r;
  vec3 p = position;
  p.y = min(h, ${glslNumber(HEIGHT_CAP_METRES)}) * ${glslNumber(RELIEF_Y)} * uRelief;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const levels = CONTOURS_METRES.map((level) => glslNumber(level)).join(", ");

export const fragmentShader = `
precision highp float;
uniform sampler2D uHeight;
uniform sampler2D uGrain;
uniform sampler2D uAtlas;
uniform float uTide;
uniform float uRelief;
uniform float uShade;
uniform float uPx;
uniform float uSoundings;
uniform float uContourW;
uniform vec2 uMisregAqua;
uniform vec2 uMisregMid;
uniform vec2 uMisregDeep;
varying vec2 vUv;

#define PAPER ${rgb(COLORS.paper)}
#define SHADE ${rgb(COLORS.paperShade)}
#define INK ${rgb(COLORS.ink)}
#define AQUA ${rgb(COLORS.aqua)}
#define MID ${rgb(COLORS.mid)}
#define DEEP ${rgb(COLORS.deep)}
#define GRID ${glslNumber(GRID)}
#define CELL ${glslNumber(PLANE / GRID)}
#define SOUND_N ${glslNumber(SOUNDING_CELLS)}
#define AQUA_FROM ${glslNumber(PLATES.aqua.from)}
#define AQUA_TO ${glslNumber(PLATES.aqua.to)}
#define MID_FROM ${glslNumber(PLATES.mid.from)}
#define DEEP_FROM ${glslNumber(PLATES.deep.from)}
#define RELIEF_Y ${glslNumber(RELIEF_Y)}
#define HEIGHT_CAP ${glslNumber(HEIGHT_CAP_METRES)}

vec4 cubicWeights(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x;
  float y = s.y - 4.0 * s.x;
  float z = s.z - 4.0 * s.y + 6.0 * s.x;
  float w = 6.0 - x - y - z;
  return vec4(x, y, z, w) * (1.0 / 6.0);
}

float heightAt(vec2 uv) {
  vec2 size = vec2(GRID);
  vec2 coord = uv * size - 0.5;
  vec2 f = fract(coord);
  coord -= f;
  vec4 xc = cubicWeights(f.x);
  vec4 yc = cubicWeights(f.y);
  vec4 c = vec4(coord.x - 0.5, coord.x + 1.5, coord.y - 0.5, coord.y + 1.5);
  vec4 s = vec4(xc.x + xc.y, xc.z + xc.w, yc.x + yc.y, yc.z + yc.w);
  vec4 o = c + vec4(xc.y, xc.w, yc.y, yc.w) / s;
  o /= vec4(size.x, size.x, size.y, size.y);
  float s0 = texture2D(uHeight, vec2(o.x, o.z)).r;
  float s1 = texture2D(uHeight, vec2(o.y, o.z)).r;
  float s2 = texture2D(uHeight, vec2(o.x, o.w)).r;
  float s3 = texture2D(uHeight, vec2(o.y, o.w)).r;
  float sx = s.x / (s.x + s.y);
  float sy = s.z / (s.z + s.w);
  return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float coverage(float depth, float from, float to) {
  float aa = max(fwidth(depth) * 0.8, 0.0008);
  float inside = smoothstep(from - aa, from + aa, depth);
  float outside = 1.0 - smoothstep(to - aa, to + aa, depth);
  return inside * outside;
}

float contourLine(float z, float level, float w) {
  float width = uContourW * uPx * 0.5;
  float d = abs(z - level) / max(w, 1e-5);
  float steep = smoothstep(0.0015, 0.012, w);
  return (1.0 - smoothstep(width, width + 1.0, d)) * steep;
}

float glyph(float digit, vec2 p) {
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
  return texture2D(uAtlas, vec2((digit + p.x) / 10.0, 1.0 - p.y)).r;
}

float soundingMask(vec2 uv, float tide, out float onDeep) {
  vec2 g = uv * SOUND_N;
  vec2 cell = floor(g);
  vec2 jitter = vec2(hash(cell + 1.7), hash(cell + 9.2)) * 0.36 - 0.18;
  vec2 centre = cell + 0.5 + jitter;
  float zc = heightAt(centre / SOUND_N);
  float depth = tide - zc;
  float keep = step(0.5, depth) * step(hash(cell), 0.66) * uSoundings;
  onDeep = step(DEEP_FROM, depth);
  float n = floor(depth * 10.0 + 0.5);
  float tens = floor(n / 100.0);
  float ones = floor(mod(floor(n / 10.0), 10.0));
  float tenth = mod(n, 10.0);
  vec2 p = g - centre;
  float gw = 0.26;
  float gh = 0.4;
  float mask = 0.0;
  float x0 = -0.30;
  if (tens > 0.0) {
    mask = max(mask, glyph(tens, vec2((p.x - x0) / gw, (p.y + gh * 0.5) / gh)));
    x0 += gw * 0.92;
  }
  mask = max(mask, glyph(ones, vec2((p.x - x0) / gw, (p.y + gh * 0.5) / gh)));
  x0 += gw * 0.92;
  mask = max(mask, glyph(tenth, vec2((p.x - x0) / (gw * 0.62), (p.y - gh * 0.04) / (gh * 0.62))));
  return mask * keep;
}

void main() {
  vec2 uv = vUv;
  float texel = 1.0 / GRID;
  float z = heightAt(uv);
  float zE = heightAt(uv + vec2(texel, 0.0));
  float zW = heightAt(uv - vec2(texel, 0.0));
  float zS = heightAt(uv + vec2(0.0, texel));
  float zN = heightAt(uv - vec2(0.0, texel));
  float scale = RELIEF_Y * uRelief / (2.0 * CELL);
  float gx = (min(zE, HEIGHT_CAP) - min(zW, HEIGHT_CAP)) * scale;
  float gz = (min(zS, HEIGHT_CAP) - min(zN, HEIGHT_CAP)) * scale;
  vec3 n = normalize(vec3(-gx, 1.0, -gz));
  vec3 L = normalize(vec3(-0.62, 0.64, -0.46));
  float shade = dot(n, L) - L.y;
  float lit = smoothstep(0.02, 0.4, shade) * uShade;
  float shadow = smoothstep(0.02, 0.5, -shade) * uShade;

  float depth = uTide - z;
  float aaDepth = max(fwidth(depth) * 0.8, 0.0008);
  float wet = smoothstep(-aaDepth, aaDepth, depth);

  float flats = 1.0 - smoothstep(3.7, 4.0, z);
  vec3 ground = mix(PAPER, SHADE, flats);
  vec2 stippleCell = floor(uv * 360.0);
  float stipple = step(0.84, hash(stippleCell)) * flats * (1.0 - wet);
  vec2 stippleP = fract(uv * 360.0) - 0.5;
  ground = mix(ground, INK, stipple * (1.0 - smoothstep(0.18, 0.3, length(stippleP))) * 0.28);

  float hatchCoord = (gl_FragCoord.x + gl_FragCoord.y) / (6.5 * uPx);
  float hatchLine = 1.0 - smoothstep(0.1, 0.1 + fwidth(hatchCoord) * 1.2, abs(fract(hatchCoord) - 0.5) * 2.0 - 0.8);
  float landMask = smoothstep(3.9, 4.4, z) * (1.0 - wet);
  ground = mix(ground, INK, hatchLine * landMask * (0.13 + 0.12 * shadow));

  vec3 c = mix(ground, PAPER, wet);

  float depthAqua = uTide - heightAt(uv + uMisregAqua);
  float depthMid = uTide - heightAt(uv + uMisregMid);
  float depthDeep = uTide - heightAt(uv + uMisregDeep);
  float aquaCov = coverage(depthAqua, AQUA_FROM, AQUA_TO);
  float midCov = coverage(depthMid, MID_FROM, 1000.0);
  float deepCov = coverage(depthDeep, DEEP_FROM, 1000.0);
  vec3 aquaTint = mix(vec3(1.0), AQUA, 0.6);
  vec3 midTint = MID / PAPER;
  vec3 deepTint = DEEP / MID;
  c *= mix(vec3(1.0), aquaTint, aquaCov);
  c *= mix(vec3(1.0), midTint, midCov);
  c *= mix(vec3(1.0), deepTint, deepCov);

  c = mix(c, PAPER, lit * 0.32 * (1.0 - wet * 0.6));
  c *= mix(vec3(1.0), vec3(0.66, 0.7, 0.9), shadow * 0.7);

  vec2 hp = gl_FragCoord.xy / (uPx * 5.2);
  vec2 rp = vec2(hp.x + hp.y, hp.y - hp.x) * 0.7071;
  vec2 hc = fract(rp) - 0.5;
  float radius = sqrt(clamp(shadow, 0.0, 1.0)) * 0.46;
  float dotMask = (1.0 - smoothstep(radius - 0.08, radius + 0.08, length(hc))) * step(0.1, shadow);
  c = mix(c, INK, dotMask * 0.3);

  float w = fwidth(z);
  float lines = 0.0;
  float levels[${CONTOURS_METRES.length}] = float[${CONTOURS_METRES.length}](${levels});
  for (int i = 0; i < ${CONTOURS_METRES.length}; i++) {
    float strength = levels[i] == 0.0 ? 0.85 : (levels[i] < 0.0 ? 0.5 : 0.3);
    lines = max(lines, contourLine(z, levels[i], w) * strength);
  }
  lines = max(lines, contourLine(z, uTide, w) * 0.95);
  c = mix(c, INK, lines);

  float onDeep;
  float sound = soundingMask(uv, uTide, onDeep);
  c = mix(c, mix(INK, PAPER, onDeep), sound);

  float grain = texture2D(uGrain, gl_FragCoord.xy / (256.0 * uPx * 0.7)).r;
  c *= 0.965 + 0.07 * grain;

  float edge = min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y));
  c = mix(c, INK, (1.0 - smoothstep(0.0012, 0.0024, edge)) * 0.9);

  gl_FragColor = vec4(c, 1.0);
}
`;

export const HEIGHT_RANGE = HEIGHT;
