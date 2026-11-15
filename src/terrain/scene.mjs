import {
  BufferGeometry,
  DataTexture,
  FloatType,
  Float32BufferAttribute,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  RGFormat,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  PerspectiveCamera,
  Uint32BufferAttribute,
  Vector3,
  WebGLRenderer,
  Color,
} from "three";
import { HEIGHT_GLSL, PALETTE_GLSL, RELIEF_GLSL, TERRAIN_GLSL } from "./glsl.mjs";
import { PALETTE } from "./palette.mjs";
import { REGION } from "./region.mjs";
import { PILLAR, pillarGeometry, sitesFor } from "./stations.mjs";
import { SHADING, createNoise, heightsFromSamples, lampVector, sobelSlopes } from "./shading.mjs";
import { cameraFor, multiply, projectionMatrix, uvToWorld, viewMatrix } from "./view.mjs";

const TERRAIN_VERTEX = `
${HEIGHT_GLSL}
uniform float uWaterline;
uniform float uExaggeration;
uniform float uDepthCentre;
uniform float uDepthSpread;
varying vec2 vUv;
varying float vDist;
void main() {
  vec2 mapUv = vec2(uv.x, 1.0 - uv.y);
  float h = max(heightAt(mapUv), uWaterline);
  vec3 p = vec3(position.x, h / 1000.0 * uExaggeration, position.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDist = clamp((-mv.z - (uDepthCentre - uDepthSpread)) / (2.0 * uDepthSpread), 0.0, 1.0);
  vUv = mapUv;
  gl_Position = projectionMatrix * mv;
}
`;

const TERRAIN_FRAGMENT = `
${PALETTE_GLSL}
${RELIEF_GLSL}
${HEIGHT_GLSL}
${TERRAIN_GLSL}
varying vec2 vUv;
varying float vDist;
void main() {
  gl_FragColor = vec4(terrainColour(vUv, gl_FragCoord.xy, vDist), 1.0);
}
`;

const FLAT_VERTEX = `
varying vec2 vUv;
varying float vDist;
void main() {
  vUv = vec2(uv.x, 1.0 - uv.y);
  vDist = vUv.y;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

const PILLAR_VERTEX = `
uniform float uDepthCentre;
uniform float uDepthSpread;
varying vec3 vNormal;
varying float vDist;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDist = clamp((-mv.z - (uDepthCentre - uDepthSpread)) / (2.0 * uDepthSpread), 0.0, 1.0);
  vNormal = normal;
  gl_Position = projectionMatrix * mv;
}
`;

const PILLAR_FRAGMENT = `
${PALETTE_GLSL}
${RELIEF_GLSL}
uniform float uHighlight;
varying vec3 vNormal;
varying float vDist;
void main() {
  vec3 colour = reliefColour(normalize(vNormal), ${PILLAR.heightNorm}, vDist);
  colour = mix(colour, PAPER, uHighlight * ${PILLAR.highlightMix});
  gl_FragColor = vec4(colour, 1.0);
}
`;

function dataTextures(samples) {
  const heights = heightsFromSamples(samples);
  const slopes = sobelSlopes(heights);
  const n = REGION.gridSize;
  const height = new DataTexture(heights, n, n, RedFormat, FloatType);
  const slope = new DataTexture(slopes, n, n, RGFormat, FloatType);
  const noiseSize = SHADING.noiseSize;
  const noise = new DataTexture(createNoise(), noiseSize, noiseSize, RedFormat, UnsignedByteType);
  for (const texture of [height, slope, noise]) {
    texture.minFilter = NearestFilter;
    texture.magFilter = NearestFilter;
    texture.needsUpdate = true;
  }
  noise.wrapS = RepeatWrapping;
  noise.wrapT = RepeatWrapping;
  return { heights, height, slope, noise };
}

function sharedUniforms(textures, camera, waterline, azimuthDeg) {
  return {
    uHeight: { value: textures.height },
    uSlope: { value: textures.slope },
    uNoise: { value: textures.noise },
    uWaterline: { value: waterline },
    uLamp: { value: new Vector3(...lampVector(azimuthDeg)) },
    uExaggeration: { value: REGION.exaggeration },
    uDepthCentre: { value: camera.distance },
    uDepthSpread: { value: camera.depthSpread },
  };
}

export function createFlatRenderer({ canvas, samples, azimuthDeg, waterline }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  const textures = dataTextures(samples);
  const camera = cameraFor("wide");
  const uniforms = sharedUniforms(textures, camera, waterline, azimuthDeg);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: FLAT_VERTEX,
    fragmentShader: TERRAIN_FRAGMENT,
  });
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(1, 1), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const view = new PerspectiveCamera();
  return {
    render() {
      renderer.setPixelRatio(1);
      renderer.render(scene, view);
    },
    renderer,
  };
}

export function createRelief({ canvas, viewName, azimuthDeg, waterline, samples, grid, pixelRatioCap = 1.5, onContextLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power", alpha: false });
  renderer.setClearColor(new Color(PALETTE.paper), 1);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (onContextLost) onContextLost();
  });
  const textures = dataTextures(samples);
  let camera = cameraFor(viewName);
  const uniforms = sharedUniforms(textures, camera, waterline, azimuthDeg);
  const scene = new Scene();
  const threeCamera = new PerspectiveCamera();
  threeCamera.matrixAutoUpdate = false;
  threeCamera.matrixWorldAutoUpdate = false;

  const planeGeometry = new PlaneGeometry(REGION.widthKm, REGION.depthKm, grid, grid);
  planeGeometry.rotateX(-Math.PI / 2);
  const terrain = new Mesh(
    planeGeometry,
    new ShaderMaterial({ uniforms, vertexShader: TERRAIN_VERTEX, fragmentShader: TERRAIN_FRAGMENT }),
  );
  terrain.frustumCulled = false;
  scene.add(terrain);

  const pillarData = pillarGeometry();
  const pillars = sitesFor(viewName).map(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(pillarData.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(pillarData.normals, 3));
    geometry.setIndex(new Uint32BufferAttribute(pillarData.indices, 1));
    const material = new ShaderMaterial({
      uniforms: { ...uniforms, uHighlight: { value: 0 } },
      vertexShader: PILLAR_VERTEX,
      fragmentShader: PILLAR_FRAGMENT,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  function placePillars(name) {
    const n = REGION.gridSize;
    sitesFor(name).forEach((site, index) => {
      const px = Math.min(n - 1, Math.max(0, Math.floor(site.u * n)));
      const py = Math.min(n - 1, Math.max(0, Math.floor(site.v * n)));
      const base = uvToWorld(site.u, site.v, Math.max(textures.heights[py * n + px], uniforms.uWaterline.value));
      pillars[index].position.set(base[0], base[1], base[2]);
    });
  }
  placePillars(viewName);

  function applyCamera() {
    threeCamera.matrixWorldInverse.fromArray(viewMatrix(camera));
    threeCamera.projectionMatrix.fromArray(projectionMatrix(camera));
    threeCamera.projectionMatrixInverse.copy(threeCamera.projectionMatrix).invert();
    uniforms.uDepthCentre.value = camera.distance;
    uniforms.uDepthSpread.value = camera.depthSpread;
  }
  applyCamera();

  return {
    setLamp(deg) {
      uniforms.uLamp.value.set(...lampVector(deg));
    },
    setWaterline(metres) {
      uniforms.uWaterline.value = metres;
    },
    setHighlight(index) {
      pillars.forEach((mesh, i) => {
        mesh.material.uniforms.uHighlight.value = i === index ? 1 : 0;
      });
    },
    setView(name) {
      camera = cameraFor(name);
      applyCamera();
      placePillars(name);
    },
    resize(width, height) {
      renderer.setPixelRatio(pixelRatioCap);
      renderer.setSize(width, height, false);
    },
    render() {
      renderer.render(scene, threeCamera);
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
    multiplyForTests: multiply,
  };
}
