// The boulder every tower stands on: unpacks the scan and measures the ledge the physics uses.
import { ROCKS } from './rocks.js';

const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

const tilted = (list) => {
  const c = Math.cos(TILT);
  const s = Math.sin(TILT);
  for (let i = 0; i < list.length; i += 3) [list[i], list[i + 1]] = [list[i] * c - list[i + 1] * s, list[i] * s + list[i + 1] * c];
  return list;
};

export function unpack(name) {
  const r = ROCKS[name];
  const level = name === 'plinth' ? tilted : (list) => list;
  return {
    position: level(Float32Array.from(new Int16Array(bytes(r.pos)), (v) => v / 32767)),
    normal: level(Float32Array.from(new Int8Array(bytes(r.nor)), (v) => v / 127)),
    uv: Float32Array.from(new Uint16Array(bytes(r.uv)), (v) => v / 65535),
    index: new Uint16Array(bytes(r.idx)),
  };
}

export const PLINTH_SCALE = 1.8;
const TILT = 0.155;

let ledge = null;

// Highest rock point along x, close to the plane the tower stands in. Highest point is y = 0.
export function plinthLedge() {
  if (ledge) return ledge;
  const { position, index } = unpack('plinth');
  const s = PLINTH_SCALE;
  const at = (i) => [position[i * 3] * s, position[i * 3 + 1] * s, position[i * 3 + 2] * s];
  const xs = Array.from({ length: 41 }, (_, i) => -2 + i * 0.1);
  const top = xs.map(() => -Infinity);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])];
    if (Math.min(a[2], b[2], c[2]) > 0.3 || Math.max(a[2], b[2], c[2]) < -0.3) continue;
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const lo = Math.min(a[0], b[0], c[0]);
    const hi = Math.max(a[0], b[0], c[0]);
    xs.forEach((x, i) => {
      if (x < lo || x > hi) return;
      for (const z of [-0.2, 0, 0.2]) {
        const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
        const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
        if (u >= 0 && v >= 0 && u + v <= 1) top[i] = Math.max(top[i], u * a[1] + v * b[1] + (1 - u - v) * c[1]);
      }
    });
  }
  const peak = Math.max(...top);
  const points = xs.map((x, i) => [x, top[i] - peak]).filter((p) => p[1] > -0.8);
  ledge = { points, peak };
  return ledge;
}
