import {
  DataTexture,
  DataUtils,
  CanvasTexture,
  ClampToEdgeWrapping,
  Color,
  LinearSRGBColorSpace,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  WebGLRenderer,
} from "three";
import { COLORS, REGION } from "./config.mjs";
import { cameraAt, layoutFor, lonLatToWorld, PLANE, projectPoint, projectionMatrix, RELIEF_Y } from "./camera.mjs";
import { FEATURES, symbolFor, WRECK_DRYING_HEIGHT_METRES } from "./features.mjs";
import { MARK_PARTS, markMaterial, setMaterialTone } from "./marks.mjs";
import { fragmentShader, GRID, vertexShader } from "./shader.mjs";
import { reliefProgress } from "./tide.mjs";
import { dequantiseHeight } from "./height.mjs";
import { decodeGray16 } from "./png16.mjs";

const REFERENCE_WIDTH = { desktop: 1080, phone: 390 };
const MESH_FROM_PROGRESS = 0.2;
const MISREG_PX = { aqua: [0, 0], mid: [1.0, -0.7], deep: [-1.3, 1.1] };

export async function loadHeights(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`heightmap ${response.status}`);
  const { width, samples } = await decodeGray16(new Uint8Array(await response.arrayBuffer()));
  if (width !== GRID) throw new Error("unexpected heightmap size");
  const metres = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) metres[i] = dequantiseHeight(samples[i]);
  return metres;
}

export function heightAtLonLat(heights, lon, lat) {
  const u = ((lon - REGION.west) / (REGION.east - REGION.west)) * GRID - 0.5;
  const v = ((REGION.north - lat) / (REGION.north - REGION.south)) * GRID - 0.5;
  const x0 = Math.max(0, Math.min(GRID - 2, Math.floor(u)));
  const y0 = Math.max(0, Math.min(GRID - 2, Math.floor(v)));
  const tx = Math.min(1, Math.max(0, u - x0));
  const ty = Math.min(1, Math.max(0, v - y0));
  const at = (x, y) => heights[y * GRID + x];
  return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
}

function heightTexture(heights) {
  const half = new Uint16Array(heights.length);
  for (let i = 0; i < heights.length; i += 1) half[i] = DataUtils.toHalfFloat(heights[i]);
  const texture = new DataTexture(half, GRID, GRID, RedFormat, HalfFloatType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function grainTexture() {
  const size = 256;
  const data = new Uint8Array(size * size);
  let seed = 90210;
  for (let i = 0; i < data.length; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const a = (seed >>> 8) & 255;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = Math.round((a + ((seed >>> 8) & 255)) / 2);
  }
  const texture = new DataTexture(data, size, size, RedFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function numeralAtlas(fontFamily) {
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = cell * 10;
  canvas.height = cell;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${Math.round(cell * 0.86)}px ${fontFamily}`;
  ctx.fontVariantNumeric = "tabular-nums";
  for (let d = 0; d < 10; d += 1) ctx.fillText(String(d), d * cell + cell / 2, cell * 0.82);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function toRaw(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return new Color(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

export function createChartScene({ canvas, heights, mode = "desktop", fontFamily = "serif", preserveDrawingBuffer = false, soundings = mode !== "phone", plan = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  const scene = new Scene();
  scene.background = toRaw(COLORS.paper);
  const camera = new PerspectiveCamera(30, 1.6, 1, 600);
  const layout = layoutFor(mode);

  const uniforms = {
    uHeight: { value: heightTexture(heights) },
    uGrain: { value: grainTexture() },
    uAtlas: { value: numeralAtlas(fontFamily) },
    uTide: { value: 3.6 },
    uRelief: { value: 0 },
    uShade: { value: 0 },
    uPx: { value: 1 },
    uSoundings: { value: soundings ? 1 : 0 },
    uContourW: { value: mode === "phone" ? 2.1 : 1.15 },
    uMisregAqua: { value: new Vector2() },
    uMisregMid: { value: new Vector2() },
    uMisregDeep: { value: new Vector2() },
  };
  const terrain = new Mesh(
    new PlaneGeometry(PLANE, PLANE, GRID - 1, GRID - 1).rotateX(-Math.PI / 2),
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms }),
  );
  scene.add(terrain);

  const marks = FEATURES.map((feature) => {
    const kind = symbolFor(feature);
    const parts = MARK_PARTS[kind]().map((part) => {
      const material = markMaterial(part.tone);
      const mesh = new Mesh(part.geometry, material);
      mesh.scale.setScalar(2.1);
      scene.add(mesh);
      return { mesh, material, tone: part.tone };
    });
    const z = heightAtLonLat(heights, feature.lon, feature.lat);
    return { feature, kind, parts, z };
  });

  const state = { tide: 3.6, progress: 0, hover: null, width: 1, height: 1, dpr: 1 };

  function applyTone(entry) {
    for (const part of entry.parts) {
      let tone = part.tone;
      if (entry.feature.slug === state.hover) tone = "hover";
      else if (entry.kind === "wreck" && state.tide > entry.z + 0.1 + WRECK_DRYING_HEIGHT_METRES * 0) tone = "covered";
      setMaterialTone(part.material, tone);
    }
  }

  function update() {
    const p = plan ? 0 : reliefProgress(state.tide);
    state.progress = p;
    uniforms.uTide.value = state.tide;
    uniforms.uRelief.value = p;
    uniforms.uShade.value = Math.min(1, Math.max(0, (p - 0.08) / 0.7));
    const cam = cameraAt(p, mode);
    camera.position.set(...cam.position);
    camera.up.set(...cam.up);
    camera.lookAt(...cam.target);
    camera.updateMatrixWorld();
    const aspect = state.width / state.height;
    camera.projectionMatrix.fromArray(projectionMatrix(cam, aspect));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const mapWidthShare = layout.mapHeight / layout.aspect;
    const perPx = 1 / (REFERENCE_WIDTH[mode] * mapWidthShare);
    uniforms.uMisregAqua.value.set(MISREG_PX.aqua[0] * perPx, MISREG_PX.aqua[1] * perPx);
    uniforms.uMisregMid.value.set(MISREG_PX.mid[0] * perPx, MISREG_PX.mid[1] * perPx);
    uniforms.uMisregDeep.value.set(MISREG_PX.deep[0] * perPx, MISREG_PX.deep[1] * perPx);
    for (const entry of marks) {
      const world = lonLatToWorld(entry.feature.lon, entry.feature.lat, REGION, entry.z, p);
      for (const part of entry.parts) {
        part.mesh.visible = p > MESH_FROM_PROGRESS;
        part.mesh.position.set(world[0], world[1], world[2]);
      }
      applyTone(entry);
    }
  }

  return {
    mode,
    get progress() {
      return state.progress;
    },
    setSize(width, height, dpr) {
      state.width = width;
      state.height = height;
      state.dpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      uniforms.uPx.value = (width * dpr) / REFERENCE_WIDTH[mode];
      update();
    },
    setTide(metres) {
      state.tide = metres;
      update();
    },
    setHover(slug) {
      state.hover = slug;
      for (const entry of marks) applyTone(entry);
    },
    render() {
      renderer.render(scene, camera);
    },
    project(slug) {
      const entry = marks.find((m) => m.feature.slug === slug);
      const cam = cameraAt(state.progress, mode);
      const world = lonLatToWorld(entry.feature.lon, entry.feature.lat, REGION, entry.z, state.progress);
      world[1] += 1.2;
      return projectPoint(cam, world, state.width / state.height);
    },
    projectAll() {
      return Object.fromEntries(marks.map((entry) => [entry.feature.slug, this.project(entry.feature.slug)]));
    },
    contextLost() {
      return renderer.getContext().isContextLost();
    },
    dispose() {
      renderer.dispose();
      terrain.geometry.dispose();
      terrain.material.dispose();
      uniforms.uHeight.value.dispose();
      uniforms.uGrain.value.dispose();
      uniforms.uAtlas.value.dispose();
      for (const entry of marks) for (const part of entry.parts) {
        part.mesh.geometry.dispose();
        part.material.dispose();
      }
    },
  };
}

export { RELIEF_Y };
