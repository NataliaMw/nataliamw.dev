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
  const geometry = new ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(0.6);
  return geometry;
}

export const MARK_PARTS = {
  buoy: () => [
    { geometry: lathe([[0.01, 0], [0.55, 0.0], [0.55, 0.18], [0.1, 0.3], [0.1, 1.0], [0.75, 1.05], [0.95, 1.45], [0.6, 1.95], [0.01, 2.1]]), tone: "ink" },
  ],
  beacon: () => [
    { geometry: lathe([[0.01, 0], [0.8, 0], [0.8, 0.14], [0.14, 0.24], [0.14, 3.0], [0.4, 3.0], [0.4, 3.25], [0.01, 3.3]]), tone: "ink" },
  ],
  light: () => [
    { geometry: lathe([[0.01, 0], [0.95, 0], [0.95, 0.3], [0.6, 0.45], [0.42, 2.7], [0.78, 2.78], [0.78, 2.98], [0.01, 3.0]]), tone: "ink" },
    { geometry: lathe([[0.01, 3.0], [0.5, 3.0], [0.5, 3.7], [0.01, 4.1]]), tone: "light" },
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
  hover: { color: COLORS.aqua, shadow: COLORS.aqua },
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
