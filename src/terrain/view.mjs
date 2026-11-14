import { REGION } from "./region.mjs";

export const VIEWS = {
  wide: { aspect: 1.9, elevationDeg: 47, vfovDeg: 23, targetZ: 5, targetY: 0.6, fit: 1.0, depthSpread: 36 },
  tall: { aspect: 1.45, elevationDeg: 58, vfovDeg: 23, targetZ: 1.0, targetY: 0.6, fit: 1.05, depthSpread: 36 },
};

export function cameraFor(name) {
  const view = VIEWS[name];
  const vfov = (view.vfovDeg * Math.PI) / 180;
  const el = (view.elevationDeg * Math.PI) / 180;
  const distance = (REGION.widthKm * view.fit) / 2 / (Math.tan(vfov / 2) * view.aspect);
  const target = [0, view.targetY, view.targetZ];
  const eye = [target[0], target[1] + Math.sin(el) * distance, target[2] + Math.cos(el) * distance];
  return { ...view, name, distance, target, eye, vfov, near: distance * 0.3, far: distance * 2 };
}

function normalise(v) {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function viewMatrix(camera) {
  const f = normalise([camera.target[0] - camera.eye[0], camera.target[1] - camera.eye[1], camera.target[2] - camera.eye[2]]);
  const s = normalise(cross(f, [0, 1, 0]));
  const u = cross(s, f);
  const e = camera.eye;
  return [
    s[0], u[0], -f[0], 0,
    s[1], u[1], -f[1], 0,
    s[2], u[2], -f[2], 0,
    -(s[0] * e[0] + s[1] * e[1] + s[2] * e[2]),
    -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]),
    f[0] * e[0] + f[1] * e[1] + f[2] * e[2],
    1,
  ];
}

export function projectionMatrix(camera) {
  const f = 1 / Math.tan(camera.vfov / 2);
  const { near, far, aspect } = camera;
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
}

export function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

export function uvToWorld(u, v, heightMetres) {
  return [(u - 0.5) * REGION.widthKm, (heightMetres / 1000) * REGION.exaggeration, (v - 0.5) * REGION.depthKm];
}

export function clipPoint(matrix, point) {
  const [x, y, z] = point;
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
    matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15],
  ];
}

export function viewDepth(camera, point) {
  const vm = viewMatrix(camera);
  return -(vm[2] * point[0] + vm[6] * point[1] + vm[10] * point[2] + vm[14]);
}

export function depthToHaze(camera, depth) {
  const spread = camera.depthSpread;
  return Math.min(1, Math.max(0, (depth - (camera.distance - spread)) / (2 * spread)));
}

export function projectToFrame(camera, point) {
  const matrix = multiply(projectionMatrix(camera), viewMatrix(camera));
  const [cx, cy, , cw] = clipPoint(matrix, point);
  return { x: (cx / cw) * 0.5 + 0.5, y: 0.5 - (cy / cw) * 0.5 };
}
