// Decodes the packed models and draws many copies of each with one call.
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, DynamicDrawUsage } from '../vendor/three.js';
import { REGIONS, SIZE } from './atlas.js';
import { DATA, HEAD } from './models.js';

const PLAIN = Math.round(((REGIONS.white[0] + REGIONS.white[2] / 2) / SIZE) * 65535);

const shapes = {};
export const count = {};

export function unpack() {
  if (shapes.mpv) return;
  const text = atob(DATA);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  const { buffer } = bytes;
  for (const [name, n, ix, size, p, l, k, prints, t, i, fx, f] of HEAD) {
    const raw = new Int16Array(buffer, p, n * 3);
    const look = new Uint8Array(buffer, l, n * 5);
    const paint = new Uint8Array(buffer, k);
    const pos = new Float32Array(n * 3); const norm = new Int8Array(n * 4); const ink = new Uint8Array(n * 4); const uv = new Uint16Array(n * 2).fill(PLAIN);
    for (let v = 0; v < n; v++) {
      const c = look[v * 5 + 4] * 4;
      for (let j = 0; j < 3; j++) { pos[v * 3 + j] = (raw[v * 3 + j] / 32767) * size; norm[v * 4 + j] = look[v * 5 + j]; ink[v * 4 + j] = paint[c + j]; }
      norm[v * 4 + 3] = paint[c + 3] - 64; ink[v * 4 + 3] = look[v * 5 + 3];
    }
    const print = new Uint16Array(buffer, t, prints * 3);
    for (let v = 0; v < print.length; v += 3) { uv[print[v] * 2] = print[v + 1]; uv[print[v] * 2 + 1] = print[v + 2]; }
    shapes[name] = {
      position: new BufferAttribute(pos, 3), norm: new BufferAttribute(norm, 4), ink: new BufferAttribute(ink, 4, true), uv: new BufferAttribute(uv, 2, true),
      index: new BufferAttribute(new Uint16Array(buffer, i, ix), 1), far: fx ? new BufferAttribute(new Uint16Array(buffer, f, fx), 1) : null,
    };
    count[name] = ix / 3;
  }
  mint();
}

// A coin standing on the road, made here because it is only a few rings: rim, raised face, and a star pressed into it.
function mint() {
  const N = 20;
  const [pos, norm, ink, ix] = [[], [], [], []];
  const dot = (x, y, z, n, c) => { pos.push(x, y, z); norm.push(...n.map((v) => Math.round(v * 127)), 1 - 64); ink.push(c, c, c, 255); return pos.length / 3 - 1; };
  const ring = (at, n, c) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const [r, z] = at(i); return dot(Math.cos(a) * r, Math.sin(a) * r, z, n(a), c); });
  const join = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; ix.push(a[i], b[i], b[j], a[i], b[j], a[j]); } };
  for (const f of [1, -1]) {
    const flat = () => [0, 0, f];
    join(ring(() => [0.38, 0.05 * f], flat, 255), ring(() => [0.3, 0.05 * f], flat, 255));
    join(ring(() => [0.3, 0.03 * f], flat, 190), ring((i) => [[0.2, 0.15, 0.1, 0.15][i % 4], 0.03 * f], flat, 190));
    const star = ring((i) => [[0.2, 0.15, 0.1, 0.15][i % 4], 0.045 * f], flat, 255);
    const mid = dot(0, 0, 0.045 * f, [0, 0, f], 255);
    for (let i = 0; i < N; i++) ix.push(mid, star[i], star[(i + 1) % N]);
  }
  const edge = (a) => [Math.cos(a), Math.sin(a), 0];
  join(ring(() => [0.38, 0.05], edge, 225), ring(() => [0.38, -0.05], edge, 225));
  shapes.koin = {
    position: new BufferAttribute(new Float32Array(pos), 3), norm: new BufferAttribute(new Int8Array(norm), 4), ink: new BufferAttribute(new Uint8Array(ink), 4, true),
    uv: new BufferAttribute(new Uint16Array((pos.length / 3) * 2).fill(PLAIN), 2, true), index: new BufferAttribute(new Uint16Array(ix), 1), far: null,
  };
  count.koin = ix.length / 3;
}

function dress(g, name, far) {
  const s = shapes[name];
  for (const k of ['position', 'norm', 'ink', 'uv']) g.setAttribute(k, s[k]);
  g.setIndex((far && s.far) || s.index);
  return g;
}

export const shape = (name) => dress(new BufferGeometry(), name);

// One buffer of copies: near ones in full, far ones in fewer triangles, and the near ones again as shadow or reflection.
class Copies {
  constructor(name, far, max, material, order, scene) {
    this.max = max;
    this.n = 0;
    const g = dress(new InstancedBufferGeometry(), name, far);
    this.data = ['iPos', 'iInk', 'iLean'].map((k) => { const a = new InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(DynamicDrawUsage); g.setAttribute(k, a); return a; });
    this.g = g;
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = order;
    scene.add(this.mesh);
  }

  put(x, y, z, yaw, ink, bits, roll, pitch, size, phase) {
    if (this.n >= this.max) return;
    const o = this.n++ * 4;
    const [a, b, c] = this.data;
    a.array[o] = x; a.array[o + 1] = y; a.array[o + 2] = z; a.array[o + 3] = yaw;
    b.array[o] = ink.r; b.array[o + 1] = ink.g; b.array[o + 2] = ink.b; b.array[o + 3] = bits;
    c.array[o] = roll; c.array[o + 1] = pitch; c.array[o + 2] = size; c.array[o + 3] = phase;
  }

  done() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) for (const a of this.data) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
    this.n = 0;
  }
}

const NEAR = -34;
const ECHO = -48;

export class Flock {
  constructor(name, max, [main, mirror, shade], scene, echo = true) {
    this.near = new Copies(name, false, max, main, 2, scene);
    this.far = shapes[name].far ? new Copies(name, true, max, main, 2, scene) : this.near;
    this.echo = echo && new Copies(name, true, max, mirror, 0, scene);
    this.looks = [mirror, shade];
  }

  put(x, y, z, yaw, ink, bits = 0, roll = 0, pitch = 0, size = 1, phase = 0) {
    (z > NEAR ? this.near : this.far).put(x, y, z, yaw, ink, bits, roll, pitch, size, phase);
    if (this.echo && z > ECHO) this.echo.put(x, y, z, yaw, ink, bits, roll, pitch, size, phase);
  }

  // Mirror on wet roads, shadow on dry ones.
  done(mirror, shade) {
    this.near.done();
    if (this.far !== this.near) this.far.done();
    if (!this.echo) return;
    if (!mirror && !shade) this.echo.n = 0;
    this.echo.mesh.material = this.looks[mirror ? 0 : 1];
    this.echo.mesh.renderOrder = mirror ? 0 : 5;
    this.echo.done();
  }
}

// Flat quads: contact shade, lights, rain, dust.
export class Quads {
  constructor(max, material, scene, order, names = ['iPos', 'iSize']) {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.max = max;
    this.n = 0;
    this.data = names.map((k) => { const a = new InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(DynamicDrawUsage); g.setAttribute(k, a); return a; });
    this.g = g;
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    scene.add(this.mesh);
  }

  put(a, b, c, d, e, f, g, h) {
    if (this.n >= this.max) return;
    const o = this.n++ * 4;
    const [p, q] = this.data;
    p.array[o] = a; p.array[o + 1] = b; p.array[o + 2] = c; p.array[o + 3] = d;
    if (q) { q.array[o] = e; q.array[o + 1] = f; q.array[o + 2] = g; q.array[o + 3] = h; }
  }

  done() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) for (const a of this.data) a.needsUpdate = true;
    this.n = 0;
  }
}
