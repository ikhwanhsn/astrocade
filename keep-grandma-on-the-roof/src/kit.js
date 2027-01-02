// Small modelling kit: painted primitives merged into one mesh. aG = (glow kind, takes tint, leg swing).
import * as T from '../vendor/three.js';

const m4 = new T.Matrix4(); const q = new T.Quaternion(); const e = new T.Euler(); const v = new T.Vector3(); const n3 = new T.Matrix3();
export const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }

  // paint is a hex colour, [r, g, b] or a function (x, y, z, normal) => [r, g, b]
  add(geo, paint, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, glow = 0, tint = 0, leg = 0 } = {}) {
    const s = Array.isArray(size) ? size : [size, size, size];
    m4.compose(v.set(...at), q.setFromEuler(e.set(...turn)), new T.Vector3(...s)); n3.getNormalMatrix(m4);
    const flat = geo.index ? geo.toNonIndexed() : geo;
    const pos = flat.attributes.position; const nor = flat.attributes.normal;
    const solid = typeof paint === 'number' ? hex(paint) : Array.isArray(paint) ? paint : null;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize(); const nn = [v.x, v.y, v.z];
      v.fromBufferAttribute(pos, i).applyMatrix4(m4);
      this.p.push(v.x, v.y, v.z); this.n.push(...nn); this.c.push(...(solid || paint(v.x, v.y, v.z, nn))); this.g.push(glow, tint, leg);
    }
    return this;
  }

  done() {
    const g = new T.BufferGeometry(); const seen = new Map(); const idx = []; const P = []; const N = []; const C = []; const G = [];
    for (let i = 0; i < this.p.length / 3; i++) {
      const k = i * 3; const row = [this.p[k], this.p[k + 1], this.p[k + 2], this.n[k], this.n[k + 1], this.n[k + 2], this.c[k], this.c[k + 1], this.c[k + 2], this.g[k], this.g[k + 1], this.g[k + 2]];
      const key = row.map((x) => Math.round(x * 200)).join();
      let j = seen.get(key);
      if (j === undefined) { j = P.length / 3; seen.set(key, j); P.push(...row.slice(0, 3)); N.push(...row.slice(3, 6)); C.push(...row.slice(6, 9)); G.push(...row.slice(9)); }
      idx.push(j);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aG', new T.Float32BufferAttribute(G, 3)); g.setIndex(idx);
    return g;
  }
}

export const ball = (a = 14, b = 10) => new T.SphereGeometry(1, a, b);
export const rod = (r1, r2, h, s = 8) => new T.CylinderGeometry(r1, r2, h, s);
export const cone = (r, h, s = 12) => new T.ConeGeometry(r, h, s);
export const pill = (r, h, s = 10) => new T.CapsuleGeometry(r, h, 4, s);
export const ring = (r, t, a = 6, b = 16, arc = Math.PI * 2) => new T.TorusGeometry(r, t, a, b, arc);
export const spin = (pts, s = 14) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), s);
export const tube = (pts, r, a = 20, b = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), a, r, b, false);

// A box with soft edges, by extruding a rounded rectangle.
export function box(w, h, d, r = 0.08) {
  const s = new T.Shape(); const x = w / 2 - r; const y = h / 2 - r;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: r > 0.045 ? 2 : 1, curveSegments: 1 });
  g.translate(0, 0, -(d / 2 - r));
  return g;
}

export function slab(pts, depth, r = 0.04, curve = 8) {
  const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(([x, y]) => new T.Vector2(x, y))); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return g;
}
