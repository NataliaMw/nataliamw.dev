import { sitesFor } from "./stations.mjs";

export function normaliseAzimuth(deg) {
  return ((deg % 360) + 360) % 360;
}

export function azimuthFromPointer(dx, dy) {
  return normaliseAzimuth((Math.atan2(dx, -dy) * 180) / Math.PI);
}

export function frameWeights(azimuthDeg) {
  const az = normaliseAzimuth(azimuthDeg);
  const weights = { w: 0, nw: 0, n: 0 };
  if (az >= 270 && az <= 360) {
    if (az <= 315) {
      const t = (az - 270) / 45;
      weights.w = 1 - t;
      weights.nw = t;
    } else {
      const t = (az - 315) / 45;
      weights.nw = 1 - t;
      weights.n = t;
    }
  } else if (az <= 180) {
    weights.n = 1;
  } else {
    weights.w = 1;
  }
  return weights;
}

export function nearestStationToLamp(azimuthDeg, viewName = "wide") {
  const az = (azimuthDeg * Math.PI) / 180;
  let best = 0;
  let bestScore = -Infinity;
  sitesFor(viewName).forEach((site, index) => {
    const x = (site.u - 0.5) * 90;
    const z = (site.v - 0.5) * 60;
    const score = x * Math.sin(az) - z * Math.cos(az);
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

export function stepAzimuth(current, target, ease) {
  const diff = ((target - current + 540) % 360) - 180;
  if (!ease || Math.abs(diff) < 0.05) return normaliseAzimuth(target);
  return normaliseAzimuth(current + diff * 0.22);
}
