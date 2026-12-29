// Drawing helpers: every shape gets a fill, a shaded edge, a light edge and a thick ink line.
export const INK = '#2a1a30';
export const el = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 6.2832); return p; };
export const rr = (x, y, w, h, r) => { const p = new Path2D(); const q = Math.min(r, w / 2, h / 2); p.moveTo(x + q, y); p.arcTo(x + w, y, x + w, y + h, q); p.arcTo(x + w, y + h, x, y + h, q); p.arcTo(x, y + h, x, y, q); p.arcTo(x, y, x + w, y, q); p.closePath(); return p; };
export const svg = (d) => new Path2D(d);
export const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
export const star = (x, y, r, n = 5, k = 0.48, a = 0) => poly(Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r * k : r; const t = a - Math.PI / 2 + (i * Math.PI) / n; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }));
// A closed curve through the middle of each pair of points.
export const soft = (pts) => { const p = new Path2D(); const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i]; const b = pts[(i + 1) % n]; const mx = (a[0] + b[0]) / 2; const my = (a[1] + b[1]) / 2; if (!i) { const z = pts[n - 1]; p.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } p.quadraticCurveTo(a[0], a[1], mx, my); } p.closePath(); return p; };

export function S(c, path, color, o = {}) {
  const lw = o.lw ?? 7; c.lineJoin = c.lineCap = 'round'; c.fillStyle = color; c.fill(path, 'evenodd'); if (o.in) { c.save(); c.clip(path, 'evenodd'); o.in(c); c.restore(); }
  if (o.flat !== true) { const k = o.k || 9; for (const [dx, dy, col] of [[-k * 0.8, -k, 'rgba(70,10,70,.17)'], [k * 0.55, k * 0.65, 'rgba(255,255,255,.38)']]) { c.save(); c.clip(path, 'evenodd'); const q = new Path2D(); q.rect(-900, -900, 1800, 1800); q.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy])); c.fillStyle = col; c.fill(q, 'evenodd'); c.restore(); } }
  if (lw) { c.strokeStyle = o.ink || INK; c.lineWidth = lw; c.stroke(path); }
}
export function line(c, pts, color, w, ink = 7) { c.lineCap = c.lineJoin = 'round'; const go = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (pts.length === 2) c.lineTo(pts[1][0], pts[1][1]); else if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }; if (ink) { c.strokeStyle = INK; c.lineWidth = w + ink * 2; go(); } c.strokeStyle = color; c.lineWidth = w; go(); }
export const dot = (c, color, x, y, rx, ry = rx, rot = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 6.2832); c.fill(); };
export const box = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
export function eyes(c, x, y, r, gap, o = {}) { for (const s of [-1, 1]) { S(c, el(x + s * gap, y, r, r * 1.12), '#fff', { flat: true, lw: 5 }); dot(c, INK, x + s * gap + (o.dx || 0) * r, y + (o.dy ?? 0.1) * r, r * 0.52); dot(c, '#fff', x + s * gap + (o.dx || 0) * r + r * 0.16, y + (o.dy ?? 0.1) * r - r * 0.2, r * 0.17); } }
export function canvas(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
