// The ribbon of road and the land on both sides of it, as one mesh for the whole trip.
import * as T from '../vendor/three.js';
import { BACK, DS } from './road.js';

const mix = (a, b, t) => a + (b - a) * t;
const hash = (a, b) => { const v = Math.sin(a * 41.3 + b * 89.1) * 4375.85; return v - Math.floor(v); };
export const wavy = (x, y) => { const i = Math.floor(x); const j = Math.floor(y); let f = x - i; let g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
// Steps outward from the edge of the road: [metres out, metres up]
const SHAPE = {
  flat: (n, m) => [[1.6, -0.05], [4, 0.1 + n * 0.5], [9, n * 1.6], [18, n * 3.4 - 0.4], [38, m * 6 - 1], [95, m * 9 - 3]],
  wall: (n, m) => [[1.1, 0.25], [1.9, 2.6 + n], [3.2, 6 + n * 2.4], [5.4, 10 + m * 5], [12, 13 + m * 8], [44, 17 + m * 14]],
  drop: (n, m) => [[1.05, -0.15], [1.3, -1.6 - n], [2.1, -6 - n * 2], [4, -14 - m * 3], [9, -24 - m * 6], [26, -40]],
  rail: () => [[1.02, 0], [1.04, -0.9], [0.4, -1.3], [-1.5, -1.5], [-3, -1.5], [-4, -1.5]],
};

export function buildLand(road, look) {
  const n = road.n; const [left, right] = road.world.sides; const COLS = 17; const P = []; const C = []; const U = []; const K = []; const N = new Float32Array(n * COLS * 3); const idx = [];
  for (let i = 0; i < n; i++) {
    const s = i * DS - BACK; const w = road.W[i]; const k = road.K[i]; const ca = Math.cos(road.A[i]); const sa = Math.sin(road.A[i]); const gap = road.inGap(s); const y0 = road.Y[i]; const row = [];
    for (const [side, kind] of [[-1, left], [1, right]]) {
      const a = wavy(s * 0.13 + side * 40, 3.5); const b = wavy(s * 0.045 + side * 20, 9.5); const pts = SHAPE[kind](a, b).map(([o, h]) => { let far = w + o; if (k * side > 0.004 && kind !== 'rail') far = Math.min(far, 0.82 / Math.abs(k)); return [side * far, h]; }); if (side < 0) pts.reverse(); row.push(pts);
    }
    const all = [...row[0], [-w - 0.75, 0], [-w, 0], [0, 0], [w, 0], [w + 0.75, 0], ...row[1]];
    all.forEach(([x, h], j) => {
      const inner = j >= 6 && j <= 10; const side = j < 8 ? left : right; const deep = gap ? (inner || side !== 'wall' ? -34 : 0) : 0; const yy = y0 + h + deep; P.push(road.X[i] + ca * x, yy, road.Z[i] + sa * x); U.push(x, s, w); K.push(j >= 7 && j <= 9 && !gap ? 1 : 0);
      const steep = side === 'wall' ? (h > 1 && h < 12 ? 1 : 0) : side === 'drop' ? (h < -0.6 ? 1 : 0) : 0; const t = hash(i, j); const base = side === 'rail' ? look.cliff : steep || gap ? look.cliff : look.land[Math.floor(wavy(s * 0.08 + j, j * 0.7) * 2.99)]; const shade = gap ? 0.8 : side === 'drop' && steep ? Math.max(0.62, 1 + h * 0.012) : 0.96 + t * 0.08; C.push(base[0] * shade, base[1] * shade, base[2] * shade);
    });
    if (i) for (let j = 0; j < COLS - 1; j++) { const a = (i - 1) * COLS + j; const b = i * COLS + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const pos = new Float32Array(P); const e1 = [0, 0, 0]; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]; const ux = pos[b] - pos[a]; const uy = pos[b + 1] - pos[a + 1]; const uz = pos[b + 2] - pos[a + 2]; const vx = pos[c] - pos[a]; const vy = pos[c + 1] - pos[a + 1]; const vz = pos[c + 2] - pos[a + 2]; e1[0] = uy * vz - uz * vy; e1[1] = uz * vx - ux * vz; e1[2] = ux * vy - uy * vx; for (const q of [a, b, c]) for (let d = 0; d < 3; d++) N[q + d] += e1[d]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(U, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 1)); g.setIndex(idx); return g;
}
