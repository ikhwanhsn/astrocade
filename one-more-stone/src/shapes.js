// Stone shapes: a convex outline for the physics and a depth for the 3D body.
// 1 unit is 10 cm. The outline is centred on its centre of mass.

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// w and h are size ranges. foot and crown are how much of the width is a flat face below and above,
// tilt is how far the upper face leans, rough is outline jitter.
const FORMS = {
  slab: { w: [1.75, 2.25], h: [0.52, 0.7], foot: 0.66, crown: 0.6, tilt: 0.03, rough: 0.05 },
  loaf: { w: [1.45, 1.85], h: [0.72, 0.95], foot: 0.56, crown: 0.46, tilt: 0.05, rough: 0.05 },
  block: { w: [1.0, 1.35], h: [0.85, 1.1], foot: 0.62, crown: 0.56, tilt: 0.06, rough: 0.05 },
  wedge: { w: [1.45, 1.9], h: [0.75, 1.0], foot: 0.62, crown: 0.52, tilt: 0.19, rough: 0.05 },
  egg: { w: [1.2, 1.5], h: [0.85, 1.05], foot: 0.36, crown: 0.28, tilt: 0.06, rough: 0.03 },
  shard: { w: [1.35, 1.75], h: [0.95, 1.25], foot: 0.7, crown: 0.24, tilt: 0.1, rough: 0.05 },
};

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 1e-4) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
}

function centroid(poly) {
  let area = 0;
  let x = 0;
  let y = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const k = a[0] * b[1] - b[0] * a[1];
    area += k / 2;
    x += ((a[0] + b[0]) * k) / 6;
    y += ((a[1] + b[1]) * k) / 6;
  });
  return { area, x: x / area, y: y / area };
}

export function makeShape(form, seed, scale = 1) {
  const f = FORMS[form];
  const random = seeded(seed);
  const span = ([a, b]) => (a + (b - a) * random()) * scale;
  const w = span(f.w) / 2;
  const h = span(f.h) / 2;
  const near = (v, by = f.rough) => v * (1 + (random() - 0.5) * 2 * by);
  const side = random() < 0.5 ? -1 : 1;
  const shift = (random() - 0.5) * 0.24 * w;
  const lean = side * near(f.tilt, 0.4);
  const upper = (x) => h + (x - shift) * lean;
  const foot = near(f.foot, 0.12) * w;
  const crown = near(f.crown, 0.15) * w;
  const waist = (random() - 0.5) * 0.3 * h;
  const points = [
    [-foot, -h], [foot, -h * near(1, 0.02)],
    [-crown + shift, upper(-crown + shift)], [crown + shift, upper(crown + shift)],
    [-near(w), waist], [near(w), -waist],
  ];
  for (const s of [-1, 1]) {
    points.push([s * near(w * 0.9), waist * -s - h * near(0.5, 0.12)]);
    points.push([s * near(w * 0.9) * (0.55 + 0.45 * Math.min(1, f.crown * 1.8)), waist * -s * 0.5 + h * near(0.56, 0.12)]);
  }
  const poly = hull(points);
  const c = centroid(poly);
  const outline = poly.map(([x, y]) => [x - c.x, y - c.y]);
  return { form, seed, outline, area: c.area, depth: (0.62 + random() * 0.2) * Math.min(w, h * 1.7), size: w * 2 };
}

// Distance from the centre to the outline in a direction.
export function reach(outline, angle) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = (a[0] * ey - a[1] * ex) / det;
    const u = (a[0] * dy - a[1] * dx) / det;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) return t;
  }
  return 0.5;
}

export function bounds(outline, angle, x = 0, y = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
  for (const [px, py] of outline) {
    const qx = x + px * c - py * s;
    const qy = y + px * s + py * c;
    box.left = Math.min(box.left, qx);
    box.right = Math.max(box.right, qx);
    box.bottom = Math.min(box.bottom, qy);
    box.top = Math.max(box.top, qy);
  }
  return box;
}
