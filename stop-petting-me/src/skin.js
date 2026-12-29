// Soft bodies from blended blobs: a signed distance field turned into one smooth skin (surface nets).
import * as T from '../vendor/three.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// A blob is a ball { p, r } with r a number or three radii, or a limb { a, b, r1, r2, flat }.
function far(o, x, y, z) {
  if (o.a) {
    const f = o.flat || 1; const ax = o.a[0]; const ay = o.a[1]; const az = o.a[2]; const bx = o.b[0] - ax; const by = o.b[1] - ay; const bz = o.b[2] - az; const px = x - ax; const py = y - ay; const pz = z - az; const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
    return (Math.hypot(px - bx * t, py - by * t, (pz - bz * t) / f) - (o.r1 + (o.r2 - o.r1) * t)) * (f < 1 ? Math.max(f, 0.45) : 1);
  }
  const [rx, ry, rz] = o.r; const px = x - o.p[0]; const py = y - o.p[1]; const pz = z - o.p[2]; const k0 = Math.hypot(px / rx, py / ry, pz / rz); const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz)); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
export function skin(blobs, { n = 26, k = 0.22, paint = null, part = '', fur = 1 } = {}) {
  n = Math.max(9, Math.round(n * 0.74)); const list = blobs.map((b) => ({ ...b, r: b.r === undefined ? null : Array.isArray(b.r) ? b.r : [b.r, b.r, b.r], f: b.f === undefined ? 1 : b.f, k: b.k || k }));
  const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9]; for (const b of list) for (let i = 0; i < 3; i++) { const ends = b.a ? [[b.a[i], b.r1], [b.b[i], b.r2]] : [[b.p[i], b.r[i]]]; for (const [c, r] of ends) { lo[i] = Math.min(lo[i], c - r); hi[i] = Math.max(hi[i], c + r); } }
  const cell = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / n; const N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 5); for (let i = 0; i < 3; i++) lo[i] -= cell * 2;
  const d = (x, y, z) => { let v = far(list[0], x, y, z); for (let i = 1; i < list.length; i++) v = smin(v, far(list[i], x, y, z), list[i].k); return v; };
  const [nx, ny, nz] = N; const g = new Float32Array(nx * ny * nz); const at = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[at(i, j, l)] = d(lo[0] + i * cell, lo[1] + j * cell, lo[2] + l * cell);
  const id = new Int32Array(nx * ny * nz).fill(-1); const P = []; const O = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]; const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = O.map(([a, b, c]) => g[at(i + a, j + b, l + c)]); let c = 0; const s = [0, 0, 0]; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let q = 0; q < 3; q++) s[q] += O[a][q] + (O[b][q] - O[a][q]) * t; c++; }
    if (c) { id[at(i, j, l)] = P.length / 3; P.push(lo[0] + (i + s[0] / c) * cell, lo[1] + (j + s[1] / c) * cell, lo[2] + (l + s[2] / c) * cell); }
  }
  const I = []; const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (flip) I.push(a, c, b, a, e, c); else I.push(a, b, c, a, c, e); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = g[at(i, j, l)] < 0; if (v !== g[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], !v);
    if (v !== g[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], !v);
    if (v !== g[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], !v);
  }
  const C = new Float32Array(P.length); const M = new Float32Array(P.length); const F = new Float32Array(P.length / 3); const h = cell * 0.4;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i]; const y = P[i + 1]; const z = P[i + 2]; let a = d(x + h, y, z) - d(x - h, y, z); let b = d(x, y + h, z) - d(x, y - h, z); let c = d(x, y, z + h) - d(x, y, z - h); const m = Math.hypot(a, b, c) || 1; M[i] = a / m; M[i + 1] = b / m; M[i + 2] = c / m;
    let w = 0; const col = [0, 0, 0]; let f = 0; for (const o of list) { const e = Math.exp(-Math.max(0, far(o, x, y, z)) * (o.hard || 26)) * (o.w || 1); const over = paint && !o.keep ? paint(x, y, z, part) : null; const q = over || o.c; w += e; f += o.f * e; col[0] += q[0] * e; col[1] += q[1] * e; col[2] += q[2] * e; }
    C[i] = col[0] / w; C[i + 1] = col[1] / w; C[i + 2] = col[2] / w; F[i / 3] = (f / w) * fur;
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(M, 3)); geo.setAttribute('aC', new T.BufferAttribute(C, 3)); geo.setAttribute('aF', new T.BufferAttribute(F, 1)); geo.setIndex(I); return geo;
}
