// Small modelling kit: painted primitives merged into one mesh. aG = (glow, takes tint), aS = the direction a spot swells in.
import * as T from '../vendor/three.js';

const m4 = new T.Matrix4(); const q = new T.Quaternion(); const e = new T.Euler(); const v = new T.Vector3(); const n3 = new T.Matrix3();
export const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }

  // paint is a hex colour or a function (x, y, z, normal) => hex; places are in the model's own space
  add(geo, paint, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, glow = 0, tint = 0 } = {}) {
    const s = Array.isArray(size) ? size : [size, size, size];
    m4.compose(v.set(...at), q.setFromEuler(e.set(...turn)), new T.Vector3(...s)); n3.getNormalMatrix(m4);
    const flat = geo.index ? geo.toNonIndexed() : geo; const pos = flat.attributes.position; const nor = flat.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize(); const nn = [v.x, v.y, v.z]; v.fromBufferAttribute(pos, i).applyMatrix4(m4);
      this.p.push(v.x, v.y, v.z); this.n.push(...nn); this.c.push(...hex(typeof paint === 'number' ? paint : paint(v.x, v.y, v.z, nn))); this.g.push(glow, tint);
    }
    return this;
  }

  // fit = [width, height] shrinks or grows the model into that room and stands it on the floor
  done(fit) {
    if (fit) { const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9]; this.p.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const k = Math.min(fit[0] / Math.max(hi[0] - lo[0], hi[2] - lo[2]), fit[1] / (hi[1] - lo[1])); const o = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; this.p = this.p.map((x, i) => (x - o[i % 3]) * k); }
    const P = []; const N = []; const C = []; const G = []; const idx = []; const seen = new Map(); const sum = new Map(); const at = (i) => Math.round(this.p[i] * 300) + ',' + Math.round(this.p[i + 1] * 300) + ',' + Math.round(this.p[i + 2] * 300); const spots = [];
    let top = 0;
    for (let i = 0; i < this.p.length / 3; i++) {
      const k = i * 3; const here = at(k); const key = here + '|' + [this.n[k], this.n[k + 1], this.n[k + 2], this.c[k], this.c[k + 1], this.c[k + 2]].map((x) => Math.round(x * 60)).join() + this.g[i * 2] + this.g[i * 2 + 1];
      const s = sum.get(here) || [0, 0, 0]; s[0] += this.n[k]; s[1] += this.n[k + 1]; s[2] += this.n[k + 2]; sum.set(here, s);
      let j = seen.get(key); if (j === undefined) { j = P.length / 3; seen.set(key, j); P.push(...this.p.slice(k, k + 3)); N.push(...this.n.slice(k, k + 3)); C.push(...this.c.slice(k, k + 3)); G.push(this.g[i * 2], this.g[i * 2 + 1]); spots.push(here); top = Math.max(top, this.p[k + 1]); } idx.push(j);
    }
    const S = []; for (const h of spots) { const s = sum.get(h); const l = Math.hypot(...s) || 1; S.push(s[0] / l, s[1] / l, s[2] / l); }
    const g = new T.BufferGeometry(); const put = (name, a, n) => g.setAttribute(name, new T.Float32BufferAttribute(a, n)); put('position', P, 3); put('normal', N, 3); put('aC', C, 3); put('aG', G, 2); put('aS', S, 3); g.setIndex(idx); g.top = top;
    return g;
  }
}

export const ball = (a = 14, b = 10) => new T.SphereGeometry(1, a, b);
export const rod = (r1, r2, h, s = 10, k = 1) => new T.CylinderGeometry(r1, r2, h, s, k);
export const cone = (r, h, s = 12) => new T.ConeGeometry(r, h, s, 3);
export const pill = (r, h, s = 12) => new T.CapsuleGeometry(r, h, 5, s);
export const ring = (r, t, a = 8, b = 20, arc = Math.PI * 2) => new T.TorusGeometry(r, t, a, b, arc);
export const spin = (pts, s = 18) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), s);
export const tube = (pts, r, a = 20, b = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), a, r, b, false);

// A box with round edges and enough points to swell like a pillow.
export function box(w, h, d, r = 0.12, k = 4) {
  const g = new T.BoxGeometry(w, h, d, k, k, k); const p = g.attributes.position; const n = g.attributes.normal; r = Math.min(r, w / 2, h / 2, d / 2); const c = (x, m) => Math.max(-m, Math.min(m, x)); const snap = (x, s) => { const e = s / 2 - r; return Math.abs(x) >= s / 2 - 1e-4 ? x : c(x * 1.12, e); };
  for (let i = 0; i < p.count; i++) { const x = snap(p.getX(i), w); const y = snap(p.getY(i), h); const z = snap(p.getZ(i), d); const a = [c(x, w / 2 - r), c(y, h / 2 - r), c(z, d / 2 - r)]; const o = [x - a[0], y - a[1], z - a[2]]; const l = Math.hypot(...o) || 1; p.setXYZ(i, a[0] + o[0] / l * r, a[1] + o[1] / l * r, a[2] + o[2] / l * r); n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); }
  return g;
}
// A round biscuit; edge(angle) bends its outline.
export function plate(t = 0.14, edge = () => 1, s = 24) {
  const g = spin([[0, -t], [0.3, -t], [0.6, -t], [0.86, -t * 0.8], [1, 0], [0.86, t * 0.8], [0.6, t], [0.3, t], [0, t]], s); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); const k = edge(Math.atan2(z, x)); p.setXYZ(i, x * k, p.getY(i), z * k); } g.computeVertexNormals(); return g;
}
