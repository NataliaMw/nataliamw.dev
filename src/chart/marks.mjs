import { ExtrudeGeometry, LatheGeometry, Shape, ShaderMaterial, Vector2, Vector3 } from "three";
import { COLORS } from "./config.mjs";

const SEGMENTS = 12;

function lathe(points) {
  return new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), SEGMENTS);
}

function hullGeometry() {
  const shape = new Shape();
  const outline = [
    [-1.55, -0.1],
    [-0.9, 0.5],
    [0.9, 0.55],
    [1.5, 0.3],
    [1.5, -0.3],
    [0.9, -0.55],
    [-0.9, -0.5],
  ];
  shape.moveTo(outline[0][0], outline[0][1]);
  for (const [x, y] of outline.slice(1)) shape.lineTo(x, y);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(0.6);
  return geometry;
}

function disc(radius, y = 0) {
  return lathe([[0.01, y], [radius, y], [radius, y + 0.08], [0.01, y + 0.08]]);
}

export const MARK_PARTS = {
  buoy: () => [
    { geometry: disc(0.5), tone: "ink" },
    { geometry: lathe([[0.01, 0.08], [0.07, 0.08], [0.07, 1.2], [0.01, 1.2]]), tone: "ink" },
    { geometry: lathe([[0.01, 1.1], [0.35, 1.2], [0.58, 1.55], [0.58, 1.85], [0.35, 2.2], [0.01, 2.3]]), tone: "ink" },
  ],
  beacon: () => [
    { geometry: disc(0.5), tone: "ink" },
    { geometry: lathe([[0.01, 0.08], [0.09, 0.08], [0.09, 3.6], [0.01, 3.6]]), tone: "ink" },
    { geometry: lathe([[0.01, 3.5], [0.55, 3.5], [0.01, 4.5]]), tone: "ink" },
  ],
  light: () => [
    { geometry: disc(0.7), tone: "ink" },
    { geometry: lathe([[0.01, 0.08], [0.32, 0.08], [0.16, 4.0], [0.01, 4.0]]), tone: "ink" },
    { geometry: lathe([[0.01, 3.9], [0.4, 3.9], [0.4, 4.6], [0.01, 4.9]]), tone: "light" },
  ],
  wreck: () => [{ geometry: hullGeometry(), tone: "hull" }],
};

export function triangleCount(geometry) {
  return (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
}

export function markTriangles(kind) {
  return MARK_PARTS[kind]().reduce((sum, part) => sum + triangleCount(part.geometry), 0);
}

const markVertex = `
varying vec3 vNormal;
void main() {
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const markFragment = `
precision highp float;
uniform vec3 uColor;
uniform vec3 uShadow;
varying vec3 vNormal;
void main() {
  vec3 L = normalize(vec3(-0.62, 0.64, -0.46));
  float d = dot(normalize(vNormal), L);
  float band = d > 0.35 ? 1.0 : (d > -0.1 ? 0.55 : 0.0);
  gl_FragColor = vec4(mix(uShadow, uColor, band), 1.0);
}
`;

const LANTERN = COLORS.red;

export const TONES = {
  ink: { color: COLORS.ink, shadow: COLORS.deep },
  hull: { color: COLORS.ink, shadow: COLORS.deep },
  light: { color: LANTERN, shadow: LANTERN },
  hover: { color: COLORS.ink, shadow: COLORS.ink },
  covered: { color: COLORS.mid, shadow: COLORS.deep },
};

export function rawRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function markMaterial(toneName) {
  const tone = TONES[toneName];
  const to = (hex) => new Vector3(...rawRgb(hex));
  return new ShaderMaterial({
    vertexShader: markVertex,
    fragmentShader: markFragment,
    uniforms: { uColor: { value: to(tone.color) }, uShadow: { value: to(tone.shadow) } },
  });
}

export function setMaterialTone(material, toneName) {
  const tone = TONES[toneName];
  material.uniforms.uColor.value.set(...rawRgb(tone.color));
  material.uniforms.uShadow.value.set(...rawRgb(tone.shadow));
}
