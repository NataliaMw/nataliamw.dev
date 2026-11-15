const ANGLES = [0, 180, -35, 35, 215, 145, -70, 70, -110, 110, 270, 90];
const RADII = [20, 34, 56, 84];

function overlap(a, b, gap) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + gap;
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + gap;
  return w > 0 && h > 0 ? w * h : 0;
}

function rectFor(point, size, angleDeg, radius) {
  const a = (angleDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const ax = point.x + c * radius;
  const ay = point.y + s * radius;
  const x = c > 0.35 ? ax : c < -0.35 ? ax - size.w : ax - size.w / 2;
  const y = s > 0.35 ? ay : s < -0.35 ? ay - size.h : ay - size.h / 2;
  return { x, y, w: size.w, h: size.h };
}

function nearestOnRect(rect, p) {
  return { x: Math.min(rect.x + rect.w, Math.max(rect.x, p.x)), y: Math.min(rect.y + rect.h, Math.max(rect.y, p.y)) };
}

function outside(rect, bounds) {
  const dx = Math.max(0, bounds.x - rect.x) + Math.max(0, rect.x + rect.w - (bounds.x + bounds.w));
  const dy = Math.max(0, bounds.y - rect.y) + Math.max(0, rect.y + rect.h - (bounds.y + bounds.h));
  return (dx + dy) * 40;
}

export function placeLabels({ items, bounds, markRadius = 12, gap = 3, leaderFrom = 30 }) {
  const markRects = items.map((item) => ({ x: item.x - markRadius, y: item.y - markRadius, w: markRadius * 2, h: markRadius * 2 }));
  const placed = [];
  const result = {};
  const order = [...items].sort((p, q) => (p.priority ?? 0) - (q.priority ?? 0));
  for (const item of order) {
    let best = null;
    for (const radius of RADII) {
      for (const angle of ANGLES) {
        const rect = rectFor(item, item, angle, radius);
        let cost = outside(rect, bounds) + radius * 0.12 + (angle === 0 || angle === 180 ? 0 : 2);
        for (const other of placed) cost += overlap(rect, other, gap);
        markRects.forEach((m, i) => {
          if (items[i].id !== item.id) cost += overlap(rect, m, gap) * 2;
          else cost += overlap(rect, m, 0) * 2;
        });
        if (!best || cost < best.cost) best = { cost, rect, radius };
        if (cost < 1) break;
      }
      if (best && best.cost < 1) break;
    }
    placed.push(best.rect);
    const anchor = nearestOnRect(best.rect, item);
    const distance = Math.hypot(anchor.x - item.x, anchor.y - item.y);
    result[item.id] = {
      x: best.rect.x - item.x,
      y: best.rect.y - item.y,
      clear: best.cost < 1,
      leader: distance > leaderFrom ? { length: distance - markRadius * 0.8, angle: Math.atan2(anchor.y - item.y, anchor.x - item.x) } : null,
    };
  }
  return result;
}

export function estimateLabelSize(title, fontPx, flagged) {
  const chars = title.length + (flagged ? 3 : 0);
  return { w: Math.round(chars * fontPx * 0.44 + 4), h: Math.round(fontPx * 1.25 + 4) };
}

export function collisions(placements, items) {
  const rects = items.map((item) => ({ id: item.id, x: item.x + placements[item.id].x, y: item.y + placements[item.id].y, w: item.w, h: item.h }));
  const hits = [];
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) if (overlap(rects[i], rects[j], 0) > 0) hits.push([rects[i].id, rects[j].id]);
  }
  return hits;
}
