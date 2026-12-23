// Turns a stone outline into a smooth 3D body. The slice at z = 0 is the physics outline, so contacts look right.
import { BufferAttribute, BufferGeometry } from '../vendor/three.js';
import { reach, seeded } from './shapes.js';

export const AROUND = 72;
const RINGS = 15;
// Front half of the stone fills the left square of its texture, back half the right one.
const ISLAND = 0.47;

export function makeBody(shape) {
  const { outline, depth, seed } = shape;
  const random = seeded(seed ^ 0x5bd1e995);
  const raw = Array.from({ length: AROUND }, (_, i) => reach(outline, (i / AROUND) * Math.PI * 2));
  const radius = raw.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = -3; k <= 3; k++) {
      const w = Math.exp(-k * k * 0.32);
      sum += raw[(i + k + AROUND) % AROUND] * w;
      weight += w;
    }
    return sum / weight;
  });
  const lumps = Array.from({ length: 5 }, () => [(random() - 0.5) * 2.4, (random() - 0.5) * 2.4, random() * 6.28, 0.5 + random() * 0.5]);
  const bulge = 0.62 + random() * 0.2;
  const point = (i, ring, side) => {
    const a = ((i % AROUND) / AROUND) * Math.PI * 2;
    const f = (ring / RINGS) * (Math.PI / 2);
    const r = radius[i % AROUND] * Math.cos(f) ** bulge;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const inside = Math.sin(f);
    let swell = 0;
    for (const [kx, ky, phase, gain] of lumps) swell += Math.sin((x * kx) / depth + (y * ky) / depth + phase + side) * gain;
    return [x, y, side * depth * inside ** 0.86 * (1 + swell * 0.055 * inside)];
  };

  const position = [];
  const uv = [];
  const index = [];
  const welded = [];
  for (const side of [1, -1]) {
    const start = position.length / 3;
    for (let ring = 0; ring <= RINGS; ring++) {
      for (let i = 0; i <= AROUND; i++) {
        position.push(...point(i, ring, side));
        const t = 1 - ring / RINGS;
        const a = (i / AROUND) * Math.PI * 2;
        uv.push((side > 0 ? 0.25 : 0.75) + Math.cos(a) * t * ISLAND * 0.5, 0.5 + Math.sin(a) * t * ISLAND);
        welded.push(ring === RINGS ? `tip${side}` : ring === 0 ? `rim${i % AROUND}` : `${side}:${ring}:${i % AROUND}`);
        if (ring < RINGS && i < AROUND) {
          const a0 = start + ring * (AROUND + 1) + i;
          const b0 = a0 + AROUND + 1;
          if (side > 0) index.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1);
          else index.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
        }
      }
    }
  }

  const sums = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]].map((v) => position.slice(v * 3, v * 3 + 3));
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (let k = 0; k < 3; k++) {
      const key = welded[index[t + k]];
      const s = sums.get(key) || [0, 0, 0];
      s[0] += n[0];
      s[1] += n[1];
      s[2] += n[2];
      sums.set(key, s);
    }
  }
  const normal = welded.flatMap((key) => {
    const s = sums.get(key);
    const l = Math.hypot(...s) || 1;
    return s.map((v) => v / l);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}
