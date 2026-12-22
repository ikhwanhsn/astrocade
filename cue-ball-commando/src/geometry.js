export const TAU = Math.PI * 2;
export const ARENA = { l: 28, t: 118, r: 692, b: 992 };

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

export const CHALK_SIZE = 54;

function rotated(x, y, degrees, points) {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return points.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
}

export function outline(item) {
  if (item.t === 'wedge') return rotated(item.x, item.y, item.a || 0, [[0, 0], [item.s, 0], [0, item.s]]);
  const w = item.t === 'chalk' ? CHALK_SIZE : item.w;
  const h = item.t === 'chalk' ? CHALK_SIZE : item.h;
  return rotated(item.x, item.y, item.a || 0, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
}

export function buildShape(item) {
  if (item.t === 'pin') return { item, circle: true, x: item.x, y: item.y, r: item.r };
  const points = outline(item);
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const edges = points.map(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    const length = Math.hypot(bx - ax, by - ay);
    let nx = (by - ay) / length;
    let ny = -(bx - ax) / length;
    if ((cx - ax) * nx + (cy - ay) * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { ax, ay, bx, by, nx, ny, length };
  });
  return { item, circle: false, x: cx, y: cy, points, edges };
}

export function rayCircle(x, y, dx, dy, cx, cy, r) {
  const ox = x - cx;
  const oy = y - cy;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - r * r;
  if (c <= 0) return b < 0 ? 0 : Infinity;
  if (b >= 0) return Infinity;
  const disc = b * b - c;
  return disc < 0 ? Infinity : -b - Math.sqrt(disc);
}

// Finds the first cushion a ray meets. Edges only stop rays coming from outside.
export function castRay(shapes, x, y, dx, dy, pad = 0) {
  let t = Infinity;
  let nx = 0;
  let ny = 0;
  let shape = null;
  if (dx < 0) { const d = (ARENA.l + pad - x) / dx; if (d < t) { t = Math.max(0, d); nx = 1; ny = 0; } }
  if (dx > 0) { const d = (ARENA.r - pad - x) / dx; if (d < t) { t = Math.max(0, d); nx = -1; ny = 0; } }
  if (dy < 0) { const d = (ARENA.t + pad - y) / dy; if (d < t) { t = Math.max(0, d); nx = 0; ny = 1; } }
  if (dy > 0) { const d = (ARENA.b - pad - y) / dy; if (d < t) { t = Math.max(0, d); nx = 0; ny = -1; } }
  for (const s of shapes) {
    if (s.circle) {
      const d = rayCircle(x, y, dx, dy, s.x, s.y, s.r + pad);
      if (d < t) {
        t = d;
        const hx = x + dx * d - s.x;
        const hy = y + dy * d - s.y;
        const h = Math.hypot(hx, hy) || 1;
        nx = hx / h;
        ny = hy / h;
        shape = s;
      }
      continue;
    }
    for (const e of s.edges) {
      const facing = dx * e.nx + dy * e.ny;
      if (facing >= 0) continue;
      const d = ((e.ax - x) * e.nx + (e.ay - y) * e.ny + pad) / facing;
      if (d < -1e-6 || d >= t) continue;
      const along = ((x + dx * d - e.ax) * (e.bx - e.ax) + (y + dy * d - e.ay) * (e.by - e.ay)) / e.length;
      if (along < -pad || along > e.length + pad) continue;
      t = Math.max(0, d);
      nx = e.nx;
      ny = e.ny;
      shape = s;
    }
  }
  return { t, nx, ny, shape };
}

export function isClear(shapes, ax, ay, bx, by, pad = 0) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d < 1) return true;
  return castRay(shapes, ax, ay, (bx - ax) / d, (by - ay) / d, pad).t >= d;
}

// Follows a shot off the cushions. `targets` are circles; the walk stops at the first one it touches.
export function tracePath(shapes, x, y, angle, bounces, maxLength, targets = [], targetPad = 6, pad = 5) {
  let dx = Math.cos(angle);
  let dy = Math.sin(angle);
  let left = maxLength;
  const points = [[x, y]];
  for (let b = 0; ; b++) {
    const wall = castRay(shapes, x, y, dx, dy, pad);
    let reach = Math.min(wall.t, left);
    let target = null;
    for (const c of targets) {
      const d = rayCircle(x, y, dx, dy, c.x, c.y, c.r + targetPad);
      if (d < reach) {
        reach = d;
        target = c;
      }
    }
    x += dx * reach;
    y += dy * reach;
    left -= reach;
    points.push([x, y]);
    if (target) return { points, target, bounces: b, length: maxLength - left };
    if (b >= bounces || left <= 1 || wall.t > reach) return { points, target: null, bounces: b, length: maxLength - left };
    const dot = dx * wall.nx + dy * wall.ny;
    dx -= 2 * dot * wall.nx;
    dy -= 2 * dot * wall.ny;
    x += wall.nx * 0.05;
    y += wall.ny * 0.05;
  }
}

export function pushOut(shapes, body) {
  for (let pass = 0; pass < 2; pass++) {
    for (const s of shapes) {
      let px;
      let py;
      if (s.circle) {
        px = body.x - s.x;
        py = body.y - s.y;
        const d = Math.hypot(px, py) || 1;
        const overlap = s.r + body.r - d;
        if (overlap > 0) {
          body.x += (px / d) * overlap;
          body.y += (py / d) * overlap;
        }
        continue;
      }
      let inside = true;
      let nearest = Infinity;
      let shallow = null;
      let depth = -Infinity;
      for (const e of s.edges) {
        const side = (body.x - e.ax) * e.nx + (body.y - e.ay) * e.ny;
        if (side > 0) inside = false;
        if (side > depth) {
          depth = side;
          shallow = e;
        }
        const t = clamp(((body.x - e.ax) * (e.bx - e.ax) + (body.y - e.ay) * (e.by - e.ay)) / (e.length * e.length), 0, 1);
        const qx = body.x - (e.ax + (e.bx - e.ax) * t);
        const qy = body.y - (e.ay + (e.by - e.ay) * t);
        const d = Math.hypot(qx, qy);
        if (d < nearest) {
          nearest = d;
          px = qx;
          py = qy;
        }
      }
      if (inside) {
        body.x += shallow.nx * (body.r - depth);
        body.y += shallow.ny * (body.r - depth);
      } else if (nearest < body.r) {
        const d = nearest || 1;
        body.x += (px / d) * (body.r - nearest);
        body.y += (py / d) * (body.r - nearest);
      }
    }
    body.x = clamp(body.x, ARENA.l + body.r, ARENA.r - body.r);
    body.y = clamp(body.y, ARENA.t + body.r, ARENA.b - body.r);
  }
}

const CELL = 32;
const COLS = Math.floor((ARENA.r - ARENA.l) / CELL);
const ROWS = Math.floor((ARENA.b - ARENA.t) / CELL);
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// A coarse walkability grid the bots use to find their way round the cushions.
export class NavGrid {
  constructor(shapes, clearance = 28) {
    this.open = new Uint8Array(COLS * ROWS);
    this.from = new Int16Array(COLS * ROWS);
    for (let i = 0; i < this.open.length; i++) {
      const { x, y } = this.centre(i);
      const probe = { x, y, r: clearance };
      pushOut(shapes, probe);
      this.open[i] = Math.hypot(probe.x - x, probe.y - y) < 7 ? 1 : 0;
    }
  }

  centre(i) {
    return { x: ARENA.l + 12 + ((i % COLS) + 0.5) * CELL, y: ARENA.t + 5 + (Math.floor(i / COLS) + 0.5) * CELL };
  }

  index(x, y) {
    const c = clamp(Math.floor((x - ARENA.l - 12) / CELL), 0, COLS - 1);
    const r = clamp(Math.floor((y - ARENA.t - 5) / CELL), 0, ROWS - 1);
    return r * COLS + c;
  }

  isOpen(x, y) {
    return x > ARENA.l + 20 && x < ARENA.r - 20 && y > ARENA.t + 20 && y < ARENA.b - 20 && this.open[this.index(x, y)] === 1;
  }

  path(ax, ay, bx, by) {
    const start = this.index(ax, ay);
    const goal = this.index(bx, by);
    this.from.fill(-1);
    this.from[goal] = goal;
    const queue = [goal];
    for (let q = 0; q < queue.length && this.from[start] < 0; q++) {
      const i = queue[q];
      const c = i % COLS;
      const r = (i - c) / COLS;
      for (const [dc, dr] of NEIGHBOURS) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const n = nr * COLS + nc;
        if (this.from[n] >= 0 || (!this.open[n] && n !== start)) continue;
        if (dc && dr && (!this.open[r * COLS + nc] || !this.open[nr * COLS + c])) continue;
        this.from[n] = i;
        queue.push(n);
      }
    }
    if (this.from[start] < 0) return [];
    const steps = [];
    for (let i = start; i !== goal; ) {
      i = this.from[i];
      steps.push(this.centre(i));
    }
    return steps;
  }
}
