// The scene: puts what the rules say on screen, and adds limbs, faces, pieces, dust and shaking.
import * as T from '../vendor/three.js';
import { KINDS, TINTS, TOYS } from './kinds.js';
import { hex } from './kit.js';
import * as M from './models.js';
import * as S from './shade.js';
import { randomizer } from './places.js';

const { shared } = S;
// light from above and below, the sun, what lies outside, and what runs round the edge
const LOOK = [
  { sky: [0.8, 0.76, 0.76], low: [0.5, 0.4, 0.48], sun: [0.44, 0.38, 0.26], out: [0.32, 0.62, 0.62], rim: 'wallplug' }, { sky: [0.8, 0.8, 0.84], low: [0.5, 0.46, 0.54], sun: [0.4, 0.36, 0.28], out: [0.36, 0.55, 0.85], rim: 'wallplug' }, { sky: [0.78, 0.82, 0.86], low: [0.44, 0.48, 0.48], sun: [0.5, 0.44, 0.3], out: [0.36, 0.66, 0.34], rim: 'hedge' }, { sky: [0.78, 0.78, 0.84], low: [0.48, 0.44, 0.54], sun: [0.48, 0.42, 0.3], out: [0.7, 0.68, 0.72], rim: 'houses' }, { sky: [0.8, 0.72, 0.8], low: [0.54, 0.4, 0.5], sun: [0.5, 0.38, 0.2], out: [0.93, 0.68, 0.5], rim: 'bunting' },
  { sky: [0.76, 0.74, 0.88], low: [0.46, 0.4, 0.58], sun: [0.44, 0.38, 0.28], out: [0.36, 0.28, 0.5], rim: 'wallplug' }, { sky: [0.76, 0.8, 0.88], low: [0.44, 0.46, 0.56], sun: [0.48, 0.42, 0.3], out: [0.2, 0.52, 0.72], rim: 'quay' }, { sky: [0.8, 0.74, 0.8], low: [0.5, 0.42, 0.56], sun: [0.52, 0.4, 0.24], out: [0.55, 0.74, 0.5], rim: 'treelet' }, { sky: [0.76, 0.78, 0.88], low: [0.48, 0.46, 0.58], sun: [0.46, 0.4, 0.3], out: [0.86, 0.68, 0.5], rim: 'mesh' }, { sky: [0.74, 0.7, 0.92], low: [0.42, 0.34, 0.6], sun: [0.6, 0.54, 0.44], out: [0.18, 0.12, 0.38], rim: 'comet' },
];
const PITCH = 0.9; const FOV = 34; export const WIDE = 9.7; const SKIN = [1, 0.79, 0.64]; const TAU = Math.PI * 2; const WHITE = [1, 1, 1];
const ROPE = [[0.94, 0.3, 0.3], [1, 0.82, 0.25], [0.3, 0.66, 0.95], [1, 1, 1]];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const mix = (a, b, t) => a + (b - a) * t; const cache = {};
const rgb = (h) => (typeof h === 'string' ? (cache[h] ||= hex(parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), 16))) : h);
const m1 = new T.Matrix4(); const m2 = new T.Matrix4(); const m3 = new T.Matrix4(); const q1 = new T.Quaternion(); const q2 = new T.Quaternion(); const e1 = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3(); const v3 = new T.Vector3(); const UP = new T.Vector3(0, 1, 0); const HANG = new T.Vector3(0, -1, 0);
const local = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => m2.compose(v1.set(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz)), v2.set(sx, sy, sz));
const NONE = {};

// Many copies of a model in one draw call, refilled every frame.
class Flock {
  constructor(scene, geo, max, { shade = true, line = false, material = null, order = 5 } = {}) {
    this.max = max; this.n = 0; const add = (m, o) => { const mesh = new T.InstancedMesh(geo, m, max); mesh.frustumCulled = false; mesh.renderOrder = o; scene.add(mesh); return mesh; };
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.t = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.a.setUsage(T.DynamicDrawUsage); this.t.setUsage(T.DynamicDrawUsage); geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t);
    this.mesh = add(material || Flock.toon, order); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.all = [this.mesh]; for (const [on, m, o] of [[shade, Flock.shadow, 2], [line, Flock.hull, order]]) if (on) { const x = add(m, o); x.instanceMatrix = this.mesh.instanceMatrix; this.all.push(x); }
  }
  put(m, tint, flash = 0, char = 0) { if (this.n >= this.max) return; const i = this.n++; m.toArray(this.mesh.instanceMatrix.array, i * 16); this.a.setXYZW(i, flash, char, 0, 0); if (tint) this.t.setXYZ(i, tint[0], tint[1], tint[2]); else this.t.setXYZ(i, 1, 1, 1); }
  paint(m, tint, a, b, c, d) { if (this.n >= this.max) return; const i = this.n; this.put(m, tint); this.a.setXYZW(i, a, b, c, d); }
  flush() { for (const m of this.all) { m.count = this.n; m.visible = this.n > 0; } if (this.n) this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true; this.n = 0; }
  drop(scene) { for (const m of this.all) scene.remove(m); this.mesh.geometry.dispose(); }
}

class Dots {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; const g = (this.g = new T.BufferGeometry()); const at = (n, k) => { const a = new T.BufferAttribute(new Float32Array(max * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.p = at(3, 'position'); this.d = at(4, 'aD'); this.c = at(3, 'aC'); this.mesh = new T.Points(g, S.dots(additive)); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh);
  }
  add(x, y, z, size, alpha, c, spin = 0, shape = 1) { if (this.n >= this.max) return; const i = this.n++; this.p.setXYZ(i, x, y, z); this.d.setXYZW(i, alpha, spin, size, shape); this.c.setXYZ(i, c[0], c[1], c[2]); }
  flush() { this.g.setDrawRange(0, this.n); this.p.needsUpdate = this.d.needsUpdate = this.c.needsUpdate = true; this.n = 0; }
}

// An arm or a leg: its end hangs, swings and trails behind on its own.
class Limb {
  constructor() { this.p = null; this.v = new T.Vector3(); }
  // want: where the end would like to be, or null to dangle
  move(x, y, z, len, want, dt, floor = 0.05, stiff = 22) {
    if (!this.p) this.p = new T.Vector3(x, y - len, z); const { p, v } = this; if (p.distanceToSquared(v3.set(x, y, z)) > 30) { p.set(x, y - len, z); v.set(0, 0, 0); } const ox = p.x; const oy = p.y; const oz = p.z;
    if (want) p.lerp(want, 1 - Math.exp(-dt * stiff)); else { v.multiplyScalar(Math.exp(-dt * 1.4)); v.y -= 20 * dt; p.addScaledVector(v, dt); }
    v3.set(p.x - x, p.y - y, p.z - z); const d = v3.length() || 1; v3.multiplyScalar(len / d); p.set(x + v3.x, Math.max(floor, y + v3.y), z + v3.z); if (dt > 0.001) { v.set((p.x - ox) / dt, (p.y - oy) / dt, (p.z - oz) / dt); if (v.lengthSq() > 500) v.setLength(22); }
  }
  matrix(x, y, z, yaw, s, stretch = 1) { v3.set(this.p.x - x, this.p.y - y, this.p.z - z).normalize(); q1.setFromUnitVectors(HANG, v3); q2.setFromAxisAngle(UP, yaw); q1.multiply(q2); return m2.compose(v1.set(x, y, z), q1, v2.set(s, s * stretch, s)); }
}

export class Stage {
  constructor(canvas) {
    const r = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', alpha: false })); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; this.scale = 0; this.quality(1);
    this.cam = new T.PerspectiveCamera(FOV, 720 / 1280, 1, 160); const s = (this.scene = new T.Scene()); Flock.toon = S.toon(); Flock.shadow = S.shadow(); Flock.hull = S.hull();
    const floor = new T.PlaneGeometry(120, 120); floor.rotateX(-Math.PI / 2); this.floor = new T.Mesh(floor, S.ground()); this.floor.renderOrder = 1; s.add(this.floor); this.kinds = {}; this.people = {}; this.parts = {};
    const flatFaces = ['open', 'shut', 'joy', 'brow', 'grin', 'wail', 'oh', 'dummy', 'bib']; const many = { bead: 60, chunk: 300, bottle: 12, pillow: 8, pie: 8, drone: 8, fist: 4, foot: 4, brow: 40, shut: 20, oh: 20 };
    for (const [id, g] of Object.entries(M.baby())) this.parts[id] = new Flock(s, g, many[id] || 3, { line: !flatFaces.includes(id) && id !== 'chunk', shade: !flatFaces.includes(id) });
    this.arm = new Flock(s, M.arm(), 40, { line: true }); this.leg = new Flock(s, M.leg(), 40, { line: true }); const flat = new T.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2); this.marks = new Flock(s, flat, 70, { material: S.mark(), shade: false, order: 3 });
    this.glow = new Dots(s, 240, true); this.specks = new Dots(s, 1100, false); this.rand = randomizer(5); this.t = 0; this.limbs = new Map(); this.reset();
  }
  reset() { this.bits = []; this.rings = []; this.chunks = []; this.shake = 0; this.zoom = 1; this.sq = 0; this.sqv = 0; this.near = 0; this.limbs.clear(); this.since = 9; }

  quality(k) { if (k === this.scale) return; this.scale = k; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); }
  kind(id, line = false) { const key = line ? id + '!' : id; return (this.kinds[key] ||= new Flock(this.scene, M.model(id), line ? 4 : { flat: 90, office: 80, towerfloor: 14, blocks: 40, cans: 64, auto: 34, container: 34, treelet: 90, rock: 60, rope: 30, balloon: 30, melon: 30, sweet: 60 }[id] || 40, { line })); }
  cast(who) { if (!this.people[who]) { const p = M.person(who); this.people[who] = { ...p, body: new Flock(this.scene, p.body, 9, { line: true }), head: new Flock(this.scene, p.head, 9, { line: true }) }; } return this.people[who]; }

  enter(sim) {
    const look = sim.place.n % 10; const L = LOOK[look]; const lap = Math.floor(sim.place.n / 10); const night = lap % 2 ? [0.62, 0.6, 0.86] : lap ? [1.05, 0.82, 0.72] : [1, 1, 1]; const keep = new Set(['gift', 'sweet', 'potty']);
    for (const o of sim.things) { keep.add(o.k.m); if (o.k.roof) keep.add(o.k.roof); if (o.k.roll) keep.add(o.k.roll); } keep.add(L.rim); for (const [id, f] of Object.entries(this.kinds)) if (!keep.has(id)) { f.drop(this.scene); delete this.kinds[id]; } for (const id of keep) this.kind(id); for (const f of sim.folk) if (f.skin !== 'drone') this.cast(f.skin);
    this.sim = sim; shared.uLook.value = look; shared.uRoom.value.set(sim.W, sim.D); for (const [u, k] of [[shared.uSky, 'sky'], [shared.uLow, 'low'], [shared.uSunC, 'sun']]) u.value.set(L[k][0] * night[0], L[k][1] * night[1], L[k][2] * night[2]); this.floor.material.uniforms.uEdge.value.set(...L.out);
    this.rims = []; const step = L.rim === 'treelet' ? 1.6 : L.rim === 'comet' ? 3.4 : 2.1; const tall = L.rim === 'houses' || L.rim === 'bunting'; const { W, D } = sim; const off = L.rim === 'houses' ? 0.85 : 0.3; for (let x = -W; x <= W + 0.1; x += step) { this.rims.push([x, -D - off, 0]); if (!tall) this.rims.push([x, D + off, 0]); } for (let z = -D + step / 2; z < D; z += step) this.rims.push([-W - off, z, Math.PI / 2], [W + off, z, Math.PI / 2]);
    this.reset(); this.fx = sim.baby.x * 0.5; this.fz = sim.baby.z - 1; this.wide = WIDE; this.fresh = 0.8;
  }

  spot(x, y, z) { v1.set(x, y, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280]; }
  ground(px, py) { const o = this.cam.position; v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(o).normalize(); const t = -o.y / v1.y; return [o.x + v1.x * t, o.z + v1.z * t]; }

  // ---- bits in the air. shape: 0 scrap, 1 puff, 2 drop, 3 bubble, 4 star
  bit(b) { if (this.bits.length < 900) this.bits.push({ t: 0, drop: 14, drag: 1, spin: 0, shape: 1, life: 0.7, size: 0.2, grow: 0, ...b }); }
  burst(x, y, z, n, { speed = 5, colors = [WHITE], size = 0.2, life = 0.8, shape = 0, up = 1, drop = 14, drag = 1 } = NONE) { for (let i = 0; i < n; i++) { const a = this.rand() * TAU; const s = speed * (0.3 + this.rand() * 0.9); this.bit({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: speed * up * (0.4 + this.rand() * 0.8), c: rgb(colors[Math.floor(this.rand() * colors.length)]), size: size * (0.6 + this.rand() * 0.8), life: life * (0.7 + this.rand() * 0.6), spin: this.rand() * 6 + 0.1, shape, drop, drag }); } }
  puff(x, z, n, size = 0.5, c = WHITE, speed = 2.6) { this.burst(x, 0.15, z, n, { speed, colors: [c], size, life: 0.55, shape: 1, up: 0.4, drop: 1, drag: 3 }); }
  ring(x, z, r, c, life = 0.4) { this.rings.push({ x, z, r, c, t: 0, life }); }
  // Solid pieces that tumble and settle.
  crumble(o, n, dir, force) { const cs = o.k.smash || ['#d8d2c4']; const { half } = o.k; const h = o.k.h * (o.big ? 1 : 1); for (let i = 0; i < n; i++) { const a = this.rand() * TAU; const s = force * (0.2 + this.rand() * 0.8); if (this.chunks.length > 280) this.chunks.shift(); const q = clamp(half * 0.34, 0.1, 0.6) * (0.5 + this.rand() * 0.9); this.chunks.push({ x: o.x + (this.rand() - 0.5) * half * 1.4, y: o.y + 0.1 + this.rand() * h * 0.9, z: o.z + (this.rand() - 0.5) * half * 1.2, vx: Math.cos(a) * s * 0.6 + dir[0] * force * 0.7, vz: Math.sin(a) * s * 0.6 + dir[1] * force * 0.7, vy: 2.5 + this.rand() * force * 0.8, a: this.rand() * 6, b: this.rand() * 6, w: (this.rand() - 0.5) * 18, c: this.tintOf(o, cs[Math.floor(this.rand() * cs.length)]), s: q, t: 0, life: 1.6 + this.rand() * 1.4 }); } }
  tintOf(o, c) { return o.k.tint && this.rand() < 0.4 ? this.hue(o) : rgb(c); }
  hue(o) { return o.k.tint === undefined ? null : TINTS[Math.floor(o.hue * TINTS.length)]; }
  smash(o, dir = [0, 0], force = 5) { const big = clamp(o.k.half, 0.3, 3); const h = o.y + o.k.h * 0.4; if (o.k.pop) { this.burst(o.x, o.y + o.k.h * 0.75, o.z, 8 + Math.round(big * 8), { speed: 4 + big, colors: [this.hue(o) || [1, 0.4, 0.4], ...(o.k.smash || [])], size: 0.2 + big * 0.1, life: 0.6 }); } this.crumble(o, o.k.burst || Math.round(4 + big * 6), dir, force); if (o.k.smash) this.burst(o.x, h, o.z, Math.round(5 + big * 6), { speed: 3.5 + big, colors: o.k.smash, size: 0.12 + big * 0.06, life: 0.9 }); this.puff(o.x, o.z, Math.round(3 + big * 5), 0.4 + big * 0.35, o.k.leaf ? [0.8, 0.95, 0.7] : [0.96, 0.93, 0.9], 2 + big); if (o.k.splat) this.burst(o.x, h, o.z, 12, { speed: 4, colors: [o.k.splat], size: 0.45, shape: 2, life: 0.7 }); }

  // ---- drawing
  inside(x, z, r = 1) { const back = this.fz - z; return z < this.fz + this.wide * 0.98 + r && back < this.wide * 1.75 + r && Math.abs(x - this.fx) < this.wide * (0.56 + Math.max(0, back) * 0.022) + r; }
  draw(sim, dt, { edit = false, pick = null, mug = null } = NONE) {
    this.t += dt; this.since += dt; shared.uTime.value = this.t; this.sim = sim; this.camera(sim, dt, edit, mug);
    for (const o of sim.things) if (o.state !== 'gone' && !(mug && o.z > sim.baby.z && Math.abs(o.x - sim.baby.x) < o.k.half + (o.z - sim.baby.z) * 0.5) && this.inside(o.x, o.z, o.k.half + 1.5)) this.thing(o, sim); const rim = this.kinds[LOOK[sim.place.n % 10].rim]; for (const [x, z, a] of this.rims) if (this.inside(x, z, 1.5)) { const q = Math.abs(Math.sin(x * 12.9 + z * 78.2)); rim.put(m1.compose(v1.set(x, LOOK[sim.place.n % 10].rim === 'comet' ? Math.sin(this.t + q * 9) * 0.2 : 0, z), q1.setFromAxisAngle(UP, a), v2.set(1, 0.9 + q * 0.25, 1)), TINTS[Math.floor(q * 7)].map((c) => 0.55 + c * 0.45)); }
    for (const f of sim.folk) if (f.state !== 'wait' && this.inside(f.x, f.z, 3)) (f.way === 'song' ? this.drone(f, sim) : this.person(f, sim, dt)); if (!edit) { this.baby(sim, dt); this.toys(sim, dt); } this.extras(sim, dt);
    if (pick) this.marks.paint(m2.compose(v1.set(pick.x, 0.05, pick.z), q1.identity(), v2.set(pick.k.half + 0.4, 1, pick.k.half + 0.4)), WHITE, 0.9, 1, 0.8, 0);
    this.effects(sim, dt); for (const f of Object.values(this.kinds)) f.flush(); for (const f of Object.values(this.people)) { f.body.flush(); f.head.flush(); } for (const f of Object.values(this.parts)) f.flush(); for (const f of [this.arm, this.leg, this.marks]) f.flush(); this.glow.flush(); this.specks.flush(); if (!this.quiet) this.gl.render(this.scene, this.cam);
  }

  thing(o, sim) {
    const { k } = o; const f = this.kind(k.m); const tint = this.hue(o); const hit = o.struck !== undefined && sim.t - o.struck < 0.09 ? 0.75 : 0; const jig = o.shake > 0 ? Math.sin(o.shake * 90) * 0.1 * o.shake * (o.big ? 2.5 : 3) : 0; const s = k.s; const yaw = o.w ? (o.k.drive ? o.yaw : o.turn ? Math.PI / 2 : 0) : o.yaw + (k.turn ? this.t * k.turn : 0); const face = k.w && !k.drive ? 0 : yaw;
    if (o.state === 'idle') {
      let flash = hit; if (o.big && sim.stage === 'big') flash = Math.max(flash, 0.12 + Math.sin(this.t * 7) * 0.12); if (o === this.hint) flash = Math.max(flash, 0.22 + Math.sin(this.t * 9) * 0.2); const hurt = o.big && sim.stage === 'big' ? 1 - o.hp / (k.hp * sim.hard * 1.5) : 0; const lean = hurt * 0.12 * Math.sin(this.t * 3);
      const grow = o.born !== undefined ? clamp((sim.t - o.born) * 4) : 1;
      // Whatever stands between him and the camera ducks, so he is never lost behind it.
      const top = k.h * o.floors; const back = o.z - sim.baby.z; const wide = (o.w || o.r * 2) / 2; const hides = !o.big && top > 1.5 && back > 0 && back < 0.6 + top * 0.8 && Math.abs(o.x - sim.baby.x) < wide + 0.5 * sim.S; o.dip = (o.dip === undefined ? 1 : o.dip) + ((hides ? 0.42 : 1) - (o.dip === undefined ? 1 : o.dip)) * 0.14; const dip = o.dip;
      for (let i = 0; i < o.floors; i++) { const wob = o.drop > 0 ? 0 : jig * (1 + i * 0.4); m1.compose(v1.set(o.x + wob, o.y + (o.drop + i * k.h) * dip, o.z), q1.setFromEuler(e1.set(0, k.w ? (k.drive ? yaw : o.turn ? Math.PI / 2 : 0) : face, jig * 0.4 + lean)), v2.set(s * grow, s * grow * dip, s * grow)); f.put(m1, tint, flash); }
      if (k.roof) { m1.compose(v1.set(o.x + jig * 2, (o.drop + o.floors * k.h) * dip, o.z), q1.identity(), v2.set(1, 1, 1)); this.kind(k.roof).put(m1, tint, flash); }
      if (k.gold) { for (let i = 0; i < 3; i++) { const a = this.t * 4 + i * 2.1; this.specks.add(o.x + Math.cos(a) * 0.9, o.y + 0.8 + Math.sin(a * 1.7) * 0.4, o.z + Math.sin(a) * 0.9, 0.36, 1, [1, 0.95, 0.55], this.t * 5, 4); } this.glow.add(o.x, 0.7, o.z, 4, 0.35, [1, 0.8, 0.2]); }
    } else { const c = (k.h * 0.5); const lie = o.state === 'rest'; m1.compose(v1.set(o.x, o.y + (lie ? Math.min(c, o.r) : c), o.z), q1.setFromAxisAngle(v3.set(o.ax || 1, 0, o.az || 0).normalize(), lie ? Math.round(o.ta / 1.571) * 1.571 : o.ta).multiply(q2.setFromAxisAngle(UP, face + (lie ? 0 : o.ty))), v2.set(s, s, s)); m3.makeTranslation(0, -c / s, 0); m1.multiply(m3); f.put(m1, tint, hit); }
  }

  limbsOf(p) { let s = this.limbs.get(p); if (!s) { s = [new Limb(), new Limb(), new Limb(), new Limb()]; this.limbs.set(p, s); } return s; }

  person(p, sim, dt) {
    const g = this.cast(p.skin); const S0 = p.tall; const yaw = Math.PI / 2 - p.face; const up = p.state !== 'fly' && p.state !== 'down'; const hugging = sim.baby.hug && sim.baby.hug.f === p; const walk = up && !p.still && !hugging && !(p.state === 'lunge' && p.lt > 0.34); const beat = p.walk; const lean = p.state === 'lunge' ? (p.lt > 0.34 ? -0.3 : 0.7) : walk ? 0.14 : 0;
    const cy = (up ? 0.8 + (walk ? Math.abs(Math.sin(beat)) * 0.08 : 0) + (p.cheer ? Math.abs(Math.sin(beat)) * 0.2 : 0) : 0.36 + 0.44 * Math.abs(Math.cos(p.tilt))) * S0 + p.y; const base = m1.compose(v1.set(p.x, cy, p.z), q1.setFromEuler(e1.set(up ? lean : -p.tilt, yaw, walk ? Math.sin(beat) * 0.07 : 0)), v2.set(S0, S0, S0)).clone();
    const hit = p.struck !== undefined && sim.t - p.struck < 0.1 ? 0.6 : 0; g.body.put(base, null, hit); const wob = up ? 0 : Math.sin(this.t * 13 + p.seed * 9) * 0.35; m3.multiplyMatrices(base, local(0, 0.46, 0, walk ? -0.1 : 0, 0, wob)); const head = m3.clone(); g.head.put(head, null, hit);
    if (!up || p.state === 'flee') { m3.multiplyMatrices(head, local(0, 0.03, -0.17, 0, 0, 0, 0.95)); this.parts.oh.put(m3); }
    const limbs = this.limbsOf(p); const c = Math.cos(yaw); const n = Math.sin(yaw); const len = 0.42 * S0;
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; const arm = i < 2; v1.set(s * (arm ? 0.27 : 0.13), arm ? 0.32 : -0.28, 0).applyMatrix4(base); const { x, y, z } = v1; let want = null; if (up) { let dx = 0; let dy = -1; let dz = 0; if (arm) { if (p.state === 'lunge' || hugging) { dx = s * (hugging ? 0.05 : 0.5); dy = 0.1; dz = 1; } else if (p.state === 'flee' || p.cheer || (p.throwT > 0)) { dx = s * 0.45; dy = 0.95 + Math.sin(this.t * 14 + i * 2) * 0.25; dz = 0.2; } else if (p.way === 'hug' && i === 1) { dx = 0.1; dy = 0.35 + Math.sin(beat * 2) * 0.12; dz = 0.9; } else { dx = s * 0.35; dz = walk ? Math.sin(beat + (i ? 0 : Math.PI)) * 0.8 : 0.1; } } else dz = walk ? Math.sin(beat + (i % 2 ? 0 : Math.PI)) * 0.85 : 0; want = v2.set(x + (dx * c + dz * n) * S0, y + dy * S0, z + (-dx * n + dz * c) * S0).clone(); }
      limbs[i].move(x, y, z, len, want, dt); const m = limbs[i].matrix(x, y, z, yaw, S0); (arm ? this.arm : this.leg).put(m, arm ? g.top : g.legs, hit); if (i === 1 && p.way === 'hug' && up) { m3.multiplyMatrices(m, new T.Matrix4().makeRotationX(Math.PI).setPosition(0, -0.42, 0)); this.parts.bottle.put(m3); } if (i === 1 && p.way === 'throw' && up && p.act < 1.2) { m3.multiplyMatrices(m, new T.Matrix4().makeTranslation(0, -0.6, 0.05)); this.missile(p.skin).put(m3); } }
    if (p.state === 'lunge' && p.lt > 0.34) { const k = 1 - (p.lt - 0.34) / 0.61; const L = 2.6 * sim.S ** 0.6; for (let i = 0; i < 4; i++) { const d = (0.4 + i * 0.7) * (L / 2.6); this.marks.paint(m2.compose(v1.set(p.x + Math.cos(p.aim) * d, 0.05, p.z + Math.sin(p.aim) * d), q1.identity(), v2.set(0.32 * S0 + 0.1, 1, 0.32 * S0 + 0.1)), [1, 0.35, 0.35], k * 4 > i ? 0.95 : 0.3, 0, 0, 0); } }
    if (p.state === 'down') for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.09; v1.set(0, 0.8, 0).applyMatrix4(base); this.specks.add(v1.x + Math.cos(a) * 0.45 * S0, v1.y + 0.45 * S0, v1.z + Math.sin(a) * 0.45 * S0, 0.34 * S0 ** 0.6, 1, [1, 0.85, 0.25], this.t * 4, 4); }
  }
  missile(skin) { return this.parts[{ aunt: 'pillow', clown: 'pie', cook: 'pie', boss: 'pillow' }[skin] || 'bottle']; }
  drone(f, sim) {
    const s = 0.95 * (0.7 + f.tall * 0.4); const up = f.state === 'lull'; m1.compose(v1.set(f.x, up ? f.y : f.y + 0.3, f.z), q1.setFromEuler(e1.set(up ? 0.1 : f.tilt, Math.PI / 2 - f.face, up ? Math.sin(this.t * 4) * 0.1 : 0.3)), v2.set(s, s, s)); this.parts.drone.put(m1, null, f.struck !== undefined && sim.t - f.struck < 0.1 ? 0.6 : 0);
    if (up) { const r = 3.1 * sim.S; this.marks.paint(m2.compose(v1.set(f.x, 0.04, f.z), q1.identity(), v2.set(r, 1, r)), [0.45, 0.5, 1], 0.5, 1, 0.93, 0); for (let i = 0; i < 2; i++) { const k = (this.t * 0.7 + i * 0.5) % 1; this.marks.paint(m2.compose(v1.set(f.x, 0.05, f.z), q1.identity(), v2.set(r * k, 1, r * k)), [0.6, 0.65, 1], 0.5 * (1 - k), 1, 0.8, 0); } if (this.rand() < 0.06) this.note(f.x, f.y + 0.6, f.z); }
  }
  note(x, y, z) { this.bit({ x, y, z, vx: (this.rand() - 0.5) * 1.6, vz: (this.rand() - 0.5) * 1.6, vy: 1.6, drop: -0.5, c: [0.8, 0.85, 1], size: 0.4, life: 1.2, shape: 3 }); }

  baby(sim, dt) {
    const b = sim.baby; const P = this.parts; const nap = sim.stage === 'nap'; const won = sim.stage === 'won'; const rage = sim.rage > 0; const spin = !!b.spin; const go = Math.hypot(b.vx, b.vz); const walk = go > 0.6 && !spin && !nap ? b.walk : 0; const tired = clamp((0.3 - sim.wake) / 0.3); this.sqv += (-this.sq * 260 - this.sqv * 14) * dt; this.sq = clamp(this.sq + this.sqv * dt, -0.4, 0.45); const { sq } = this; const s = sim.S * 0.98;
    const lying = nap ? clamp(sim.done * 2.2) : 0; const hop = won ? Math.abs(Math.sin(this.t * 8)) * 0.6 * s : 0; const idle = go < 0.5 && !spin && !b.hug && !nap; const toyA = sim.toys[0].a; const want = nap || won || (idle && b.idle > 0.8) ? Math.PI / 2 : spin ? toyA : b.face; this.face = this.face === undefined ? want : this.face + Math.atan2(Math.sin(want - this.face), Math.cos(want - this.face)) * (1 - Math.exp(-dt * (spin ? 40 : idle ? 7 : 20))); const yaw = Math.PI / 2 - this.face;
    const bob = walk ? Math.abs(Math.sin(walk)) * 0.09 : Math.sin(this.t * 2.4) * 0.015; const cy = (0.66 + bob - sq * 0.3 - lying * 0.34 - (tired * 0.05)) * s + hop; const lean = nap ? 0 : spin ? -0.34 : walk ? 0.16 : 0; const base = new T.Matrix4().compose(v1.set(b.x, cy, b.z), q1.setFromEuler(e1.set(lean - lying * 1.35, yaw + lying * 0.5, walk ? Math.sin(walk) * 0.13 : tired * Math.sin(this.t * 2.2) * 0.12)), v2.set(s * (1 + sq * 0.5), s * (1 - sq * 0.6), s * (1 + sq * 0.5)));
    const flash = b.safe > 0 && Math.sin(this.t * 32) > 0.5 ? 0.35 : 0; P.body.put(base, null, flash); m3.multiplyMatrices(base, local(0, 0, 0)); P.bib.put(m3, null, flash);
    const nod = lying * 0.3 + (spin ? 0.22 : rage ? -0.35 : idle || walk ? -0.12 : 0) + tired * (0.25 + Math.sin(this.t * 1.8) * 0.2) + (won ? -0.3 : 0); const head = new T.Matrix4().multiplyMatrices(base, local(0, 0.36, 0, nod, 0, Math.sin(walk || this.t * 1.7) * 0.05 + tired * Math.sin(this.t * 1.1) * 0.15, rage ? 1.12 : 1)); const on = (p, ...a) => { m3.multiplyMatrices(head, local(...a)); P[p].put(m3, null, flash); };
    P.head.put(head, rage ? [1, 0.5, 0.42] : SKIN, flash); on('curl'); const hat = this.hat || 'none'; if (hat !== 'none' && P[hat]) on(hat); const blink = Math.sin(this.t * 1.9) > 0.985; const joy = spin || won || this.glee > 0; if (this.glee > 0) this.glee -= dt;
    if (nap || blink) on('shut'); else if (rage || joy || (tired > 0.75 && Math.sin(this.t * 2) > 0.3)) on(rage || joy ? 'joy' : 'shut'); else on('open', 0, tired * 0.03, 0, 0, 0, 0, 1, 1 - tired * 0.25); for (const q of [-1, 1]) on('brow', q * 0.21, 0.79 + (joy ? 0.05 : 0) - tired * 0.03, 0.47, -0.3, 0, q * (rage ? -0.55 : b.hug ? -0.5 : tired > 0.3 ? -0.3 : 0.32));
    if (nap) on('dummy', 0, 0, Math.sin(this.t * 3) * 0.015); else if (rage || b.hug) on('wail', 0, 0, 0, 0, 0, 0, 1, 1 + Math.sin(this.t * 24) * 0.08); else if (tired > 0.5) on('oh', 0, 0, 0, 0, 0, 0, 1.2 + Math.sin(this.t * 1.8) * 0.8); else on('grin', 0, 0, 0, 0, 0, 0, joy ? 1.15 : 0.95);
    if (rage && this.rand() < 0.9) for (const q of [-1, 1]) { v1.set(q * 0.35, 0.55, 0.4).applyMatrix4(head); const a = this.face + q * (0.9 + this.rand() * 0.5); this.bit({ x: v1.x, y: v1.y, z: v1.z, vx: Math.cos(a) * 4 * s, vz: Math.sin(a) * 4 * s, vy: 4, c: [0.55, 0.85, 1], size: 0.22 * s, shape: 2, life: 0.7 }); }
    if (nap && this.rand() < 0.03) this.zed(b.x + 0.4 * s, cy + 0.9 * s, b.z);
    const limbs = this.limbsOf(b); const c = Math.cos(yaw); const n = Math.sin(yaw); const t = sim.toys[0]; const hold = !nap && !b.hug;
    for (let i = 0; i < 4; i++) { const q = i % 2 ? 1 : -1; const arm = i < 2; v1.set(q * (arm ? 0.34 : 0.19), arm ? 0.2 : -0.3, 0).applyMatrix4(base); const { x, y, z } = v1; let w = null; if (!lying || lying < 1) { let dx = q * 0.4; let dy = -0.8; let dz = 0; if (arm) { if (hold && (i === 1 || spin)) { const d = Math.hypot(t.x - x, t.z - z) || 1; w = v2.set(x + ((t.x - x) / d) * s, y + (spin ? 0.05 : 0.12) * s, z + ((t.z - z) / d) * s).clone(); } else if (won || rage || b.hug) { dx = q * 0.6; dy = 0.8 + Math.sin(this.t * 22 + i * 2) * 0.35; } else dz = Math.sin(walk + (i ? 0 : 3.14)) * 0.9; } else { dx = q * 0.12; dz = walk ? Math.sin(walk + (i % 2 ? 0 : 3.14)) : spin ? 0.6 * q : 0; dy = -1; } if (!w) w = v2.set(x + (dx * c + dz * n) * s, y + dy * s, z + (-dx * n + dz * c) * s).clone(); }
      limbs[i].move(x, y, z, (arm ? 0.4 : 0.36) * s, w, dt, 0.08 * s, 30); P[arm ? 'fist' : 'foot'].put(limbs[i].matrix(x, y, z, yaw, s), null, flash); if (i === 1) this.hand = [limbs[i].p.x, limbs[i].p.y, limbs[i].p.z]; }
    if (sim.stage !== 'nap' && !sim.o.calm) { const c0 = sim.charge; if (!spin && c0 > 0.12 && sim.held) { const r = sim.reach * 1.18 + sim.toyR(t); this.marks.paint(m2.compose(v1.set(b.x, 0.045, b.z), q1.identity(), v2.set(r, 1, r)), c0 >= 1 ? [1, 0.85, 0.25] : WHITE, c0 >= 1 ? 0.75 + Math.sin(this.t * 14) * 0.2 : 0.16 + c0 * 0.3, 1, c0 >= 1 ? 0.955 : 0.97, 0); } }
  }
  zed(x, y, z) { this.bit({ x, y, z, vx: 0.7, vz: -0.3, vy: 1.3, drop: 0, c: WHITE, size: 0.5, life: 1.6, shape: 3 }); }

  toys(sim, dt) {
    const b = sim.baby; const hand = this.hand || [b.x, 1, b.z]; for (const t of sim.toys) {
      const f = this.kind(t.kind.m, true); const R = sim.toyR(t); const k = (R / t.kind.r) * t.kind.s; const sp = b.spin; const v = Math.hypot(t.vx, t.vz); const mv = t.kind.fx === 'self' ? Math.atan2(t.vz, t.vx) : t.a; t.yaw = t.yaw === undefined ? mv : t.yaw + Math.atan2(Math.sin(mv - t.yaw), Math.cos(mv - t.yaw)) * (1 - Math.exp(-dt * 16)); const rock = clamp(v / (16 * sim.S)); const tilt = sp ? 0.5 : Math.sin(this.t * 11) * 0.12 * rock;
      const long = t.type === 'bus' || t.type === 'car'; q1.setFromEuler(e1.set(t.kind.fx === 'self' ? Math.PI / 2 : -tilt, Math.PI / 2 - t.yaw + (long ? 0 : t.kind.fx === 'self' ? 0 : Math.PI), t.type === 'moon' || t.type === 'gum' ? t.roll : Math.sin(this.t * 9) * 0.08 * rock)); const y = t.y + (t.type === 'magnet' ? 0.1 : 0); m1.compose(v1.set(t.x, y + (t.kind.fx === 'self' ? 0.7 * R : 0) + (sim.stage === 'won' ? hopOf(this.t) * 0.2 : 0), t.z), q1, v2.set(k, k, k)); f.put(m1, null, sim.rage > 0 ? 0.25 + Math.sin(this.t * 20) * 0.2 : 0);
      if (t.kind.fx === 'self' && v > 4) this.burst(t.x - (t.vx / v) * R * 1.6, y + R * 0.6, t.z - (t.vz / v) * R * 1.6, 2, { speed: 1.5, colors: [[1, 0.8, 0.25], [1, 0.5, 0.15], WHITE], size: 0.5 * sim.S, life: 0.35, shape: 1, drop: -1 });
      if (t.stuck) for (const q of t.stuck) { m3.compose(v1.set(t.x + q.x * R, y + R * (1 + q.y), t.z + q.z * R), q1.setFromEuler(e1.set(q.a, q.b, 0)), v2.set(q.s * R, q.s * R, q.s * R)); this.parts.chunk.put(m3, q.c); }
      const y1 = y + 0.55 * R; const dx = t.x - hand[0]; const dz = t.z - hand[2]; const d = Math.hypot(dx, dz) || 1; const end = Math.max(0, d - R * 0.7) / d; const sag = Math.max(0, sim.reach - d) * 0.35 + 0.05; const N = 11; for (let i = 1; i < N; i++) { const u = (i / N) * end; const yy = Math.max(0.1, mix(hand[1], y1, i / N) - Math.sin((i / N) * Math.PI) * sag); const z = 0.95 * sim.S ** 0.8; m3.compose(v1.set(hand[0] + dx * u, yy, hand[2] + dz * u), q1.identity(), v2.set(z, z, z)); this.parts.bead.put(m3, ROPE[i % 4]); }
      if (sp) { const r = Math.hypot(t.x - b.x, t.z - b.z) + R; m2.compose(v1.set(b.x, 0.07, b.z), q1.setFromAxisAngle(UP, -t.a + (sp.way > 0 ? 0 : Math.PI) + Math.PI), v2.set(r, 1, sp.way > 0 ? -r : r)); if (sp.way < 0) m2.compose(v1.set(b.x, 0.07, b.z), q1.setFromAxisAngle(UP, -t.a + Math.PI), v2.set(r, 1, r)); this.marks.paint(m2, sp.c > 0.95 ? [1, 0.88, 0.35] : WHITE, 0.85, 2, clamp(1 - (R * 2.1) / r), 0.62); }
    }
  }

  extras(sim, dt) {
    const g = this.kinds.gift; for (const q of sim.gifts) { const b = Math.sin(this.t * 6); g.put(m1.compose(v1.set(q.x, q.y + (q.y ? 0 : Math.abs(b) * 0.12), q.z), q1.setFromAxisAngle(UP, this.t * (q.y ? 5 : 0.8)), v2.set(1.05 + b * 0.04, 1.05 - b * 0.04, 1.05 + b * 0.04)), null, 0.08 + b * 0.08); this.marks.paint(m2.compose(v1.set(q.x, 0.05, q.z), q1.identity(), v2.set(1.5, 1, 1.5)), [1, 0.9, 0.4], 0.8, 1, 0.82 + b * 0.05, 0); this.glow.add(q.x, 0.8, q.z, 5, 0.3, [0.9, 0.6, 1]); }
    const sw = this.kinds.sweet; for (const q of sim.snacks) { const k = q.t > 9 && Math.sin(this.t * 20) > 0 ? 0 : 1.35 * sim.S ** 0.5; sw.put(m1.compose(v1.set(q.x, q.y + Math.abs(Math.sin(this.t * 5 + q.hue * 9)) * 0.2, q.z), q1.setFromAxisAngle(UP, this.t * 3 + q.hue * 6), v2.set(k, k, k)), TINTS[Math.floor(q.hue * 7)]); }
    for (const q of sim.shots) { const k = q.t / q.life; const x = mix(q.x0, q.x, k); const z = mix(q.z0, q.z, k); const y = 1 + Math.sin(k * Math.PI) * 3.4 * sim.S ** 0.5 - k; m1.compose(v1.set(x, y, z), q1.setFromEuler(e1.set(this.t * 9, this.t * 5, 0)), v2.set(1.3 * sim.S ** 0.4, 1.3 * sim.S ** 0.4, 1.3 * sim.S ** 0.4)); this.missile(q.skin).put(m1); this.marks.paint(m2.compose(v1.set(q.x, 0.05, q.z), q1.identity(), v2.set(q.r, 1, q.r)), [1, 0.35, 0.35], 0.9, 1, 0.84, 0); this.marks.paint(m2.compose(v1.set(q.x, 0.05, q.z), q1.identity(), v2.set(q.r * k, 1, q.r * k)), [1, 0.4, 0.4], 0.5, 1, 0, 0); }
    for (const q of sim.rolls) { if (q.up) { const k = KINDS[q.type]; m1.compose(v1.set(q.x + (q.t < 0.5 ? Math.sin(q.t * 80) * 0.05 : 0), q.y, q.z), q1.setFromEuler(e1.set(q.vz * 0.05, 0, -q.vx * 0.05)), v2.set(k.s, k.s, k.s)); this.kind(k.m).put(m1); for (let i = 0; i < (q.big ? 7 : 3); i++) this.bit({ x: q.x + (this.rand() - 0.5) * k.r, y: Math.max(0.2, q.y), z: q.z + (this.rand() - 0.5) * k.r, vx: (this.rand() - 0.5) * 7, vz: (this.rand() - 0.5) * 7, vy: -4, drop: 0, drag: 2, c: i % 2 ? [1, 0.75, 0.25] : WHITE, size: q.big ? 1.8 : 0.9, life: 0.7, grow: 1.5 }); continue; } const r = q.type === 'donut' ? 1.52 : 2.6; const drop = Math.max(0, (q.type === 'donut' ? 3.4 : 3.3) - 12 * q.t * q.t); const y = Math.max(r, drop); m1.compose(v1.set(q.x, y, q.z), q1.setFromEuler(e1.set(q.t * (5.5 / r), Math.PI / 2, 0, 'XYZ')), v2.set(1, 1, 1)); e1.order = 'YXZ'; this.kind(q.type).put(m1); if (this.rand() < 0.6) this.puff(q.x, q.z, 2, 0.8); }
    for (const c of sim.clouds) { if (c.water) { if (!this.inside(c.x, c.z, 3)) continue; const p = clamp((c.life - c.t) * 2) * clamp(c.t * 6); for (let i = 0; i < 4; i++) { const a = this.rand() * TAU; const v = this.rand() * 1.8; this.bit({ x: c.x, y: 0.4, z: c.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (8 + this.rand() * 4) * p, c: i % 2 ? [0.7, 0.93, 1] : WHITE, size: 0.45, shape: 2, life: 1 }); } } else for (let i = 0; i < 2; i++) { const a = this.rand() * TAU; const r = Math.sqrt(this.rand()) * c.r * clamp(c.t * 5); this.bit({ x: c.x + Math.cos(a) * r, y: 0.3 + this.rand() * 0.8, z: c.z + Math.sin(a) * r, vx: 0, vz: 0, vy: 0.7, drop: 0, c: i ? [0.66, 0.82, 0.3] : [0.8, 0.9, 0.45], size: 0.9, life: 0.7, soft: 0.75 }); } }
    for (const w of sim.waves) { const c = { cry: [0.55, 0.85, 1], splash: [0.6, 0.9, 1], boom: [1, 0.7, 0.25], thump: WHITE }[w.kind]; this.marks.paint(m2.compose(v1.set(w.x, 0.08, w.z), q1.identity(), v2.set(Math.max(0.1, w.now), 1, Math.max(0.1, w.now))), c, 1 - clamp(w.t / 0.45), 1, 0.72, 0); }
  }

  effects(sim, dt) {
    for (const b of this.bits) { b.t += dt; const f = Math.exp(-b.drag * dt); b.vx *= f; b.vz *= f; b.vy -= b.drop * dt; if (b.drag > 2) b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.06) { b.y = 0.06; b.vy = 0; if (!b.shape) { b.vx *= 0.8; b.vz *= 0.8; } } const k = 1 - b.t / b.life; if (k > 0) this.specks.add(b.x, b.y, b.z, b.size * (1 + b.grow * (1 - k)), Math.min(1, k * 2.2) * (b.soft || 1), b.c, b.shape === 1 || b.shape > 1 ? 0.001 : b.spin + b.t * 7, b.shape); } this.bits = this.bits.filter((b) => b.t < b.life);
    for (const c of this.chunks) { c.t += dt; if (c.y > 0 || c.vy > 0) { c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * 0.6 * dt; if (c.y <= c.s * 0.3) { c.y = c.s * 0.3; if (c.vy < -3) { c.vy *= -0.36; c.vx *= 0.55; c.vz *= 0.55; c.w *= 0.5; } else { c.vy = 0; c.vx = c.vz = 0; c.w = 0; c.y = 0; } } } const k = clamp((c.life - c.t) * 3); m1.compose(v1.set(c.x, c.y + c.s * 0.3, c.z), q1.setFromEuler(e1.set(c.a, c.b, 0)), v2.set(c.s * k, c.s * k, c.s * k)); this.parts.chunk.put(m1, c.c); } this.chunks = this.chunks.filter((c) => c.t < c.life);
    for (const r of this.rings) { r.t += dt; const k = r.t / r.life; if (k < 1) this.marks.paint(m2.compose(v1.set(r.x, 0.07, r.z), q1.identity(), v2.set(r.r * (0.2 + 0.8 * k), 1, r.r * (0.2 + 0.8 * k))), r.c, 1 - k, 1, 0.7 + k * 0.25, 0); } this.rings = this.rings.filter((r) => r.t < r.life);
  }

  camera(sim, dt, edit, mug) {
    const b = sim.baby; const k = 1 - Math.exp(-dt * 4.5); const lead = edit ? 0 : 1; let x = b.x + b.vx * 0.16 * lead; let z = b.z + b.vz * 0.16 * lead - 0.7 * sim.S; let w = WIDE * sim.S ** 0.94 * (sim.rage > 0 ? 1.08 : 1); if (sim.stage === 'nap') { w *= mix(1, 0.62, clamp(sim.done)); z = b.z + 0.4; x = b.x; } if (sim.stage === 'won' && sim.big && !sim.o.daily) { const q = clamp(sim.done * 2) * clamp(3.2 - sim.done); x = mix(x, (b.x + sim.big.x) / 2, q); z = mix(z, (b.z + sim.big.z) / 2 - 1, q); w = Math.max(w, 12); } if (mug) { x = b.x + (mug.x || 0); z = b.z + (mug.z || 0); w = mug.w; } if (edit) { x = this.ex; z = this.ez; w = 15; }
    const hx = Math.max(0, sim.W + 1.6 - w * 0.5); const hz = Math.max(0, sim.D + 1); if (!mug) { x = clamp(x, -hx, hx); z = clamp(z, -hz + w * 0.78, hz - w * 0.62); } if (this.fresh !== undefined && this.fresh > 0) { this.fresh -= dt; } this.fx += (x - this.fx) * (mug || edit ? 1 : k); this.fz += (z - this.fz) * (mug || edit ? 1 : k); this.wide += (w - this.wide) * (mug || edit ? 1 : 1 - Math.exp(-dt * 3.2)); this.shake = Math.max(0, this.shake - dt * 2.6); const q = this.shake * this.shake * 0.42 * sim.S;
    const D = this.wide / (2 * Math.tan((FOV * Math.PI) / 360) * 0.5625); const c = this.cam; const jx = Math.sin(this.t * 71) * q; const jy = Math.cos(this.t * 83) * q; const p = mug && mug.pitch ? mug.pitch : PITCH; c.position.set(this.fx + jx, Math.sin(p) * D + jy + 0.6, this.fz + Math.cos(p) * D); c.lookAt(this.fx + jx, (mug ? mug.y || 0.6 : 0.6) + jy, this.fz); c.near = Math.max(1, D * 0.25); c.far = D * 3; c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  // A small picture of a thing, a toy or a hat, for the buttons.
  icon(id) {
    this.icons = this.icons || {}; if (!this.icons[id]) {
      const [kind, name] = id.includes(':') ? id.split(':') : ['', id]; const scene = new T.Scene(); const flocks = []; const put = (geo, y = 0, tint = null, line = true) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { v1.set(p.getX(i), p.getY(i) + y, p.getZ(i)); lo.min(v1); hi.max(v1); } const f = new Flock(scene, geo, 1, { line, shade: false }); f.put(m1.makeTranslation(0, y, 0), tint); flocks.push(f); }; const lo = new T.Vector3(99, 99, 99); const hi = new T.Vector3(-99, -99, -99);
      if (kind === 'hat') { const parts = M.baby(); put(parts.head, 0, SKIN); for (const p of ['curl', 'open', 'grin']) put(parts[p], 0, null, false); if (parts[name] && name !== 'none') put(parts[name]); } else { const k = kind === 'toy' ? TOYS[name] : KINDS[name]; const floors = Math.min(4, k.stack || 1); for (let i = 0; i < floors; i++) put(M.model(k.m), i ? (i * k.h) / k.s : 0, k.tint === undefined ? null : TINTS[0]); if (k.roof) put(M.model(k.roof), floors * k.h); }
      for (const f of flocks) f.flush(); const c = lo.clone().add(hi).multiplyScalar(0.5); const r = hi.distanceTo(lo) * 0.5; const cam = new T.PerspectiveCamera(24, 720 / 1280, 0.1, 200); const a = kind === 'hat' ? 0.15 : kind === 'toy' ? 0.75 : 0.5; const d = r / Math.sin((24 * 0.5625 * Math.PI) / 360) * 0.86; cam.position.set(c.x + Math.sin(a) * Math.cos(0.4) * d, c.y + Math.sin(0.4) * d, c.z + Math.cos(a) * Math.cos(0.4) * d); cam.lookAt(c); const was = shared.uLine.value; shared.uLine.value = r * 0.028; const look = [shared.uSky, shared.uLow, shared.uSunC].map((u) => u.value.clone()); shared.uSky.value.set(0.8, 0.78, 0.8); shared.uLow.value.set(0.5, 0.44, 0.52); shared.uSunC.value.set(0.44, 0.38, 0.28);
      this.gl.setClearColor(0xffffff); this.gl.render(scene, cam); this.gl.setClearColor(0); const out = (this.icons[id] = document.createElement('canvas')); out.width = 200; out.height = 184; const g = this.gl.domElement; const q = g.width / 720; out.getContext('2d').drawImage(g, 0, (640 - 331) * q, 720 * q, 662 * q, 0, 0, 200, 184); shared.uLine.value = was; [shared.uSky, shared.uLow, shared.uSunC].forEach((u, i) => u.value.copy(look[i])); for (const f of flocks) f.drop(scene);
    }
    const src = this.icons[id]; const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c;
  }
  stop() { this.gl.dispose(); }
}
const hopOf = (t) => Math.abs(Math.sin(t * 8));
export { TOYS };
