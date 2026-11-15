export const PLANE = 100;
export const RELIEF_Y = 0.13;
export const HEIGHT_CAP_METRES = 5;
export const VERTICAL_EXAGGERATION = 29;

const LAYOUTS = {
  desktop: { aspect: 1.16, mapHeight: 0.88, shiftX: 0, shiftY: 0, fov: 30 },
  phone: { aspect: 1, mapHeight: 0.9, shiftX: 0, shiftY: 0, fov: 30 },
};

export function layoutFor(mode) {
  return LAYOUTS[mode] ?? LAYOUTS.desktop;
}

const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (deg) => (deg * Math.PI) / 180;

export const YAW_LIMIT_DEG = 18;

export function cameraAt(progress, mode = "desktop") {
  const layout = layoutFor(mode);
  const p = Math.min(1, Math.max(0, progress));
  const elevation = rad(lerp(84, 54, ease(p)));
  const yaw = rad(lerp(0, -YAW_LIMIT_DEG + 4, ease(p)));
  const visibleHeight = PLANE / layout.mapHeight;
  const distance = (visibleHeight / (2 * Math.tan(rad(layout.fov) / 2))) * lerp(1, 1.14, ease(p));
  const target = [0, 0, lerp(0, 6, ease(p))];
  const position = [
    target[0] + distance * Math.cos(elevation) * Math.sin(-yaw),
    target[1] + distance * Math.sin(elevation),
    target[2] + distance * Math.cos(elevation) * Math.cos(yaw),
  ];
  return { position, target, up: [0, 1, 0], fov: layout.fov, near: 1, far: 600, shiftX: layout.shiftX, shiftY: layout.shiftY, aspect: layout.aspect };
}

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function normalise(a) {
  const length = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / length, a[1] / length, a[2] / length];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function viewMatrix(camera) {
  const forward = normalise(sub(camera.target, camera.position));
  const right = normalise(cross(forward, camera.up));
  const up = cross(right, forward);
  return [
    right[0], up[0], -forward[0], 0,
    right[1], up[1], -forward[1], 0,
    right[2], up[2], -forward[2], 0,
    -dot(right, camera.position), -dot(up, camera.position), dot(forward, camera.position), 1,
  ];
}

export function projectionMatrix(camera, aspect = camera.aspect) {
  const f = 1 / Math.tan(rad(camera.fov) / 2);
  const { near, far } = camera;
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    camera.shiftX, camera.shiftY, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
}

function multiplyPoint(m, p) {
  const [x, y, z] = p;
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
    m[3] * x + m[7] * y + m[11] * z + m[15],
  ];
}

export function projectPoint(camera, world, aspect = camera.aspect) {
  const view = multiplyPoint(viewMatrix(camera), world);
  const clip = multiplyPoint(projectionMatrix(camera, aspect), view);
  const ndcX = clip[0] / clip[3];
  const ndcY = clip[1] / clip[3];
  return { x: (ndcX + 1) / 2, y: (1 - ndcY) / 2, behind: clip[3] <= 0 };
}

export function lonLatToWorld(lon, lat, region, heightMetres = 0, progress = 1) {
  const u = (lon - region.west) / (region.east - region.west);
  const v = (region.north - lat) / (region.north - region.south);
  const capped = Math.min(HEIGHT_CAP_METRES, heightMetres);
  return [(u - 0.5) * PLANE, capped * RELIEF_Y * progress, (v - 0.5) * PLANE];
}

export function worldHeightScale(progress) {
  return RELIEF_Y * Math.min(1, Math.max(0, progress));
}
