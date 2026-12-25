// Geometry kit for the model builder: shapes in, one welded, shaded, packed mesh out.
import * as T from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptSimplifier } from 'meshoptimizer';
import { REGIONS, SIZE } from '../../src/atlas.js';

export const K = { matte: 0, paint: 1, glass: 2, head: 3, tail: 4, left: 5, right: 6, neon: 7, metal: 8, cloth: 9, lamp: 10 };
export const P = { none: 0, legL: 1, legR: 2, armL: 3, armR: 4, flutter: 5, sway: 6 };
const V = (a) => new T.Vector3(...a);

export class Model {
  constructor(name, { edge = 0.7, reach = 1.2, ground = true, ao = 0.85, crease = 0.86, low = 1 } = {}) {
    Object.assign(this, { name, edge, reach, ground, ao, crease, low, parts: [], stack: [new T.Matrix4()] });
  }

  at(pos, rot, fn, scale = 1) {
    const m = new T.Matrix4().compose(V(pos), new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), Array.isArray(scale) ? V(scale) : new T.Vector3(scale, scale, scale));
    this.stack.push(this.top.clone().multiply(m));
    fn();
    this.stack.pop();
    return this;
  }

  get top() { return this.stack[this.stack.length - 1]; }

  both(fn) { fn(1); fn(-1); return this; }

  add(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, kind = 0, part = 0, region, warp, flat = false, crease } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (warp) {
      const p = g.attributes.position;
      const v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); warp(v); p.setXYZ(i, v.x, v.y, v.z); }
    }
    const m = new T.Matrix4().compose(V(pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), Array.isArray(scale) ? V(scale) : new T.Vector3(scale, scale, scale));
    m.premultiply(this.top);
    g.applyMatrix4(m);
    if (m.determinant() < 0) for (const k of Object.keys(g.attributes)) {
      const a = g.attributes[k];
      const n = a.itemSize;
      for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = a.array[(i + 1) * n + j]; a.array[(i + 1) * n + j] = a.array[(i + 2) * n + j]; a.array[(i + 2) * n + j] = t; }
    }
    g.deleteAttribute('normal');
    g = toCreasedNormals(g, flat ? 0.01 : crease ?? this.crease);
    const c = new T.Color();
    c.setStyle(color, T.LinearSRGBColorSpace);
    this.parts.push({ g, c, kind, part, region: region && REGIONS[region] });
    return this;
  }

  n(x, least) { return Math.max(least, Math.round(x * this.low)); }

  box(w, h, d, color, o = {}) { return this.add(rounded(w, h, d, o.r ?? Math.min(0.04, Math.min(w, h, d) * 0.3), o.seg), color, o); }
  cyl(r, h, color, o = {}) { return this.add(new T.CylinderGeometry(o.r2 ?? r, r, h, this.n(o.n ?? 12, 5), o.rows ?? 1, !!o.open), color, o); }
  sph(r, color, o = {}) { return this.add(new T.SphereGeometry(r, this.n(o.n ?? 14, 6), this.n(o.rows ?? 10, 4), 0, Math.PI * 2, o.from ?? 0, o.sweep ?? Math.PI), color, o); }
  lathe(points, color, o = {}) { return this.add(new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), o.n === 4 ? 4 : this.n(o.n ?? 16, 8)), color, o); }
  tube(points, r, color, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V), false, 'catmullrom', o.tension ?? 0.4), this.n(o.steps ?? points.length * 3, 3), r, this.n(o.n ?? 7, 3)), color, o); }
  limb(a, b, r, color, o = {}) {
    const [p, q] = [V(a), V(b)];
    const d = q.clone().sub(p);
    const g = new T.CapsuleGeometry(r, d.length(), this.low < 1 ? 2 : 3, this.n(o.n ?? 9, 4));
    if (o.r2) { const at = g.attributes.position; for (let i = 0; i < at.count; i++) { const k = 1 + (o.r2 / r - 1) * Math.min(1, Math.max(0, at.getY(i) / d.length() + 0.5)); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k); } }
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
    return this.add(g, color, o);
  }

  // A side view [[z, y], ...] given width along x.
  side(points, width, color, o = {}) {
    const b = o.bevel ?? 0.05;
    const s = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)));
    const g = new T.ExtrudeGeometry(s, { depth: width - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: o.seg ?? 2, curveSegments: 6 });
    g.translate(0, 0, -(width - b * 2) / 2);
    g.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    for (const k of Object.keys(g.attributes)) {
      const a = g.attributes[k];
      const n = a.itemSize;
      for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = a.array[(i + 1) * n + j]; a.array[(i + 1) * n + j] = a.array[(i + 2) * n + j]; a.array[(i + 2) * n + j] = t; }
    }
    return this.add(g, color, o);
  }

  quad(a, b, c, d) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    return g;
  }

  rock(r) {
    const g = new T.IcosahedronGeometry(r, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.09 * Math.sin(p.getX(i) * 7 / r + 1) * Math.cos(p.getZ(i) * 6 / r) + 0.06 * Math.sin(p.getY(i) * 9 / r); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    return g;
  }

  disc() { return T.CircleGeometry; }
  ring() { return T.TorusGeometry; }

  // A flat printed panel facing +z before rotation.
  print(w, h, region, o = {}) { return this.add(new T.PlaneGeometry(w, h, o.sx ?? 1, o.sy ?? 1), o.color ?? '#ffffff', { ...o, region, flat: true }); }

  pack() {
    const pos = []; const nor = []; const col = []; const uv = []; const meta = [];
    for (const { g, c, kind, part, region } of this.parts) {
      const [p, n, t] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
      const put = (v) => {
        pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); col.push(c.r, c.g, c.b);
        const r = region || REGIONS.white;
        if (region) uv.push((r[0] + 1 + v.t.x * (r[2] - 2)) / SIZE, (r[1] + 1 + (1 - v.t.y) * (r[3] - 2)) / SIZE);
        else uv.push((r[0] + r[2] / 2) / SIZE, (r[1] + r[3] / 2) / SIZE);
        meta.push(kind, part);
      };
      const mid = (a, b) => ({ p: a.p.clone().add(b.p).multiplyScalar(0.5), n: a.n.clone().add(b.n).normalize(), t: a.t.clone().add(b.t).multiplyScalar(0.5) });
      const cut = (a, b, d, depth) => {
        const [x, y, z] = [a.p.distanceTo(b.p), b.p.distanceTo(d.p), d.p.distanceTo(a.p)];
        const m = Math.max(x, y, z);
        if (m < this.edge || depth > 9 || kind === K.glass) { put(a); put(b); put(d); return; }
        if (m === x) { const q = mid(a, b); cut(a, q, d, depth + 1); cut(q, b, d, depth + 1); }
        else if (m === y) { const q = mid(b, d); cut(a, b, q, depth + 1); cut(a, q, d, depth + 1); }
        else { const q = mid(d, a); cut(a, b, q, depth + 1); cut(q, b, d, depth + 1); }
      };
      for (let i = 0; i < p.count; i += 3) {
        const v = [0, 1, 2].map((j) => ({ p: new T.Vector3().fromBufferAttribute(p, i + j), n: new T.Vector3().fromBufferAttribute(n, i + j), t: t ? new T.Vector2().fromBufferAttribute(t, i + j) : new T.Vector2() }));
        const area = v[1].p.clone().sub(v[0].p).cross(v[2].p.clone().sub(v[0].p)).length();
        if (area < 1e-7) continue;
        cut(...v, 0);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('meta', new T.Float32BufferAttribute(meta, 2));
    g = mergeVertices(g, 1e-4);
    const { shade, open } = this.occlusion(g);
    // Triangles nobody can see, buried in other parts, go.
    const kept = [];
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) if (open[ix[i]] + open[ix[i + 1]] + open[ix[i + 2]] > 0.03) kept.push(ix[i], ix[i + 1], ix[i + 2]);
    const map = new Map();
    const order = [];
    for (const v of kept) if (!map.has(v)) { map.set(v, order.length); order.push(v); }
    const out = new T.BufferGeometry();
    for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; const n = a.itemSize; const f = new Float32Array(order.length * n); order.forEach((v, j) => { for (let q = 0; q < n; q++) f[j * n + q] = a.array[v * n + q]; }); out.setAttribute(k, new T.BufferAttribute(f, n)); }
    out.setIndex(kept.map((v) => map.get(v)));
    return { name: this.name, g: out, shade: order.map((v) => shade[v]) };
  }

  occlusion(g) {
    const solid = new T.BufferGeometry();
    solid.setAttribute('position', g.attributes.position.clone());
    solid.setIndex(g.index.clone());
    // Printed panels and cloth lie on other surfaces, so they must not shade them.
    const bvh = new MeshBVH(solid);
    const n = g.attributes.position.count;
    const out = new Float32Array(n);
    const open = new Float32Array(n);
    const ray = new T.Ray();
    const [p, d, q, up] = [new T.Vector3(), new T.Vector3(), new T.Quaternion(), new T.Vector3(0, 0, 1)];
    const rays = 56;
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      const nn = new T.Vector3().fromBufferAttribute(g.attributes.normal, i);
      q.setFromUnitVectors(up, nn);
      let lost = 0;
      let free = 0;
      for (let k = 0; k < rays; k++) {
        const u = (k + 0.5) / rays;
        const a = k * 2.399963;
        d.set(Math.sqrt(u) * Math.cos(a), Math.sqrt(u) * Math.sin(a), Math.sqrt(1 - u)).applyQuaternion(q);
        ray.origin.copy(p).addScaledVector(nn, 0.006).addScaledVector(d, 0.004);
        ray.direction.copy(d);
        const hit = bvh.raycastFirst(ray, T.DoubleSide);
        let far = hit ? hit.distance : Infinity;
        if (this.ground && d.y < -0.01) far = Math.min(far, Math.max(0, p.y) / -d.y * 1.6);
        if (!hit || hit.distance > 0.25) free++;
        if (far < this.reach) lost += 1 - (far / this.reach) ** 1.5;
      }
      open[i] = free / rays;
      out[i] = Math.max(0.12, 1 - this.ao * (lost / rays));
    }
    return { shade: out, open };
  }
}

function rounded(w, h, d, r, seg = 1) {
  const g = new T.BoxGeometry(w, h, d, 1, 1, 1);
  if (r < 0.02) return g;
  if (seg === 1) return chamfer(w / 2, h / 2, d / 2, r);
  const n = seg * 2;
  const b = new T.BoxGeometry(1, 1, 1, n + 1, n + 1, n + 1);
  const p = b.attributes.position;
  const v = new T.Vector3();
  const e = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const spread = (x, half) => { const i = Math.round((x + 0.5) * (n + 1)); return i <= n / 2 ? [-half, Math.tan(((i / (n / 2 || 1)) - 1) * Math.PI / 4)] : [half, Math.tan((((i - (n + 1)) / (n / 2 || 1)) + 1) * Math.PI / 4)]; };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const s = [spread(v.x, e.x), spread(v.y, e.y), spread(v.z, e.z)];
    const o = new T.Vector3(s[0][1], s[1][1], s[2][1]);
    const top = [Math.abs(v.x) > 0.499, Math.abs(v.y) > 0.499, Math.abs(v.z) > 0.499];
    if (top[0]) o.x = Math.sign(v.x); if (top[1]) o.y = Math.sign(v.y); if (top[2]) o.z = Math.sign(v.z);
    o.normalize().multiplyScalar(r);
    p.setXYZ(i, s[0][0] + o.x, s[1][0] + o.y, s[2][0] + o.z);
  }
  return b;
}

// 44 triangles: six faces, twelve bevels, eight corners.
function chamfer(x, y, z, r) {
  const out = [];
  const tri = (a, b, c) => {
    const n = [0, 1, 2].map((i) => (b[(i + 1) % 3] - a[(i + 1) % 3]) * (c[(i + 2) % 3] - a[(i + 2) % 3]) - (b[(i + 2) % 3] - a[(i + 2) % 3]) * (c[(i + 1) % 3] - a[(i + 1) % 3]));
    const mid = [0, 1, 2].map((i) => a[i] + b[i] + c[i]);
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) out.push(...a, ...c, ...b); else out.push(...a, ...b, ...c);
  };
  const s = [x, y, z];
  // Corner point pushed out along one axis.
  const p = (sign, axis) => sign.map((q, i) => q * (s[i] - (i === axis ? 0 : r)));
  for (let a = 0; a < 3; a++) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3];
    for (const q of [-1, 1]) {
      const at = (u, v) => { const g = [0, 0, 0]; g[a] = q; g[b] = u; g[c] = v; return g; };
      const [k, l, m, n] = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)].map((g) => p(g, a));
      tri(k, l, m); tri(k, m, n);
      for (const u of [-1, 1]) {
        const [e, f] = [at(u, -1), at(u, 1)];
        if (a < b || (a === 2 && b === 0)) { tri(p(e, a), p(f, a), p(f, b)); tri(p(e, a), p(f, b), p(e, b)); }
      }
    }
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) tri(p([i, j, k], 0), p([i, j, k], 1), p([i, j, k], 2));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(out, 3));
  return g;
}

// All models in one buffer. Per corner: int16 position, int8 normal, uint8 shade, uint8 into a list of paints
// (colour, kind and part). Printed corners also carry a uv.
export async function packAll(models) {
  await MeshoptSimplifier.ready;
  const head = [];
  const chunks = [];
  let at = 0;
  const push = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); const pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return o; };
  const plain = (REGIONS.white[0] + REGIONS.white[2] / 2) / SIZE;
  for (const m of models) {
    const { g, shade } = m.pack();
    const n = g.attributes.position.count;
    if (n > 65535) throw new Error(m.name + ' is too big');
    const p = g.attributes.position.array;
    let s = 0;
    for (const x of p) s = Math.max(s, Math.abs(x));
    const pos = new Int16Array(n * 3); const look = new Uint8Array(n * 5); const uv = [];
    const paints = new Map();
    // Nothing finer than a millimetre: rounder numbers download faster.
    const grain = Math.max(1, Math.round(0.001 / s * 32767));
    const { normal, color, uv: t, meta } = g.attributes;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) { pos[i * 3 + j] = Math.max(-32767, Math.min(32767, Math.round(p[i * 3 + j] / s * 32767 / grain) * grain)); look[i * 5 + j] = (Math.round(normal.array[i * 3 + j] * 15) * 8) & 255; }
      const key = [0, 1, 2].map((j) => Math.round(color.array[i * 3 + j] * 255)).join() + ',' + (meta.array[i * 2 + 1] * 16 + meta.array[i * 2]);
      if (!paints.has(key)) paints.set(key, paints.size);
      look[i * 5 + 3] = Math.round(shade[i] * 31) * 8;
      look[i * 5 + 4] = paints.get(key);
      if (Math.abs(t.array[i * 2] - plain) > 1e-4 || Math.abs(t.array[i * 2 + 1] - plain) > 1e-4) uv.push(i, Math.round(t.array[i * 2] * 65535), Math.round(t.array[i * 2 + 1] * 65535));
    }
    if (paints.size > 255) throw new Error(m.name + ' has too many paints');
    const idx = Uint16Array.from(g.index.array);
    // Beyond 34 m a lighter set of triangles over the same corners.
    let far = null;
    if (idx.length > 1500) {
      const [ix] = MeshoptSimplifier.simplify(Uint32Array.from(idx), Float32Array.from(p), 3, Math.floor(idx.length * 0.09) * 3, 0.06, ['Permissive']);
      far = Uint16Array.from(ix);
    }
    head.push([m.name, n, idx.length, +s.toFixed(5), push(pos), push(look), push(Uint8Array.from([...paints.keys()].flatMap((k) => k.split(',').map(Number)))), uv.length / 3, push(Uint16Array.from(uv)), push(idx), far ? far.length : 0, far ? push(far) : 0]);
  }
  return { head, data: Buffer.concat(chunks) };
}
