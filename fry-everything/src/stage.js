// The scene: puts what the rules say on screen and adds wobble, steam, crumbs and the tower.
import * as T from '../vendor/three.js';
import * as M from './models.js';
import * as S from './shade.js';
import { SNACKS, STAGES } from './menu.js';
import { PALE, Sim } from './sim.js';

const { shared } = S; const TAU = Math.PI * 2;
const LIGHT = [
  { sky: [0.74, 0.68, 0.78], low: [0.5, 0.38, 0.5], sun: [0.52, 0.42, 0.26], fog: [1, 0.68, 0.5], top: [0.4, 0.26, 0.6], a: [0.86, 0.56, 0.5], b: [0.93, 0.66, 0.54], oil: [1, 0.72, 0.2] },
  { sky: [0.74, 0.82, 0.88], low: [0.5, 0.48, 0.5], sun: [0.5, 0.42, 0.26], fog: [0.76, 0.95, 1], top: [0.2, 0.64, 0.96], a: [1, 0.86, 0.6], b: [1, 0.92, 0.72], oil: [1, 0.76, 0.22] },
  { sky: [0.78, 0.74, 0.88], low: [0.46, 0.42, 0.6], sun: [0.48, 0.38, 0.26], fog: [1, 0.78, 0.8], top: [0.46, 0.46, 0.92], a: [0.62, 0.64, 0.82], b: [0.7, 0.71, 0.88], oil: [1, 0.72, 0.2] },
  { sky: [0.72, 0.8, 0.76], low: [0.4, 0.46, 0.4], sun: [0.5, 0.44, 0.26], fog: [0.86, 0.96, 0.72], top: [0.3, 0.74, 0.74], a: [0.5, 0.76, 0.38], b: [0.62, 0.84, 0.42], oil: [1, 0.6, 0.16] },
  { sky: [0.8, 0.76, 0.96], low: [0.44, 0.36, 0.66], sun: [0.46, 0.42, 0.4], fog: [0.42, 0.22, 0.6], top: [0.06, 0.04, 0.22], a: [0.62, 0.52, 0.84], b: [0.74, 0.64, 0.94], oil: [1, 0.72, 0.3], stars: 1 },
];
const SHIRTS = [[1, 0.36, 0.42], [0.3, 0.72, 0.9], [1, 0.78, 0.26], [0.5, 0.82, 0.46], [0.74, 0.52, 0.96], [1, 0.56, 0.76]];
const SEATS = [[-3.1, -7], [3.1, -7], [-5.2, -5.9], [5.2, -5.9], [-6.6, -3.6], [6.6, -3.6]];
const FLOOR = -2.6; const BASE = FLOOR + 6.8; const TOWER = -12.5; const COOK = [0, -7.6];
const mix = (a, b, t) => a + (b - a) * t; const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const ease = (t) => t * t * (3 - 2 * t); const rand = (a, b) => a + Math.random() * (b - a);
const m4 = new T.Matrix4(); const qt = new T.Quaternion(); const eu = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3(); const NONE = {};
export const browning = (cook) => (cook < PALE ? (cook / PALE) * 0.6 : cook < Sim.TIMES.brown ? 1 : cook < Sim.TIMES.burnt ? 1.06 + ((cook - Sim.TIMES.brown) / (Sim.TIMES.burnt - Sim.TIMES.brown)) * 0.94 : 3);

// Many copies of a model in one draw call, refilled every frame.
class Flock {
  constructor(scene, geo, max, { material = null, thin = false, food = false, order = 5, line = true } = {}) {
    this.max = max; this.n = 0; this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.t = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t);
    this.mesh = new T.InstancedMesh(geo, material || (thin ? Flock.thin : food ? Flock.food : Flock.toon), max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; for (const x of [this.a, this.t, this.mesh.instanceMatrix]) x.setUsage(T.DynamicDrawUsage); scene.add(this.mesh); this.top = geo.top;
    if (line && !material) { this.hull = new T.InstancedMesh(geo, thin ? Flock.thinHull : Flock.hull, max); this.hull.instanceMatrix = this.mesh.instanceMatrix; this.hull.frustumCulled = false; this.hull.renderOrder = order; scene.add(this.hull); }
  }
  add(x, y, z, size = 1, { face = 0, pitch = 0, roll = 0, puff = 0, cook = 0, flash = 0, seed = 0, tint = null } = NONE) {
    if (this.n >= this.max) return; const i = this.n++; if (typeof size === 'number') v2.set(size, size, size); else v2.set(size[0], size[1], size[2]);
    m4.compose(v1.set(x, y, z), qt.setFromEuler(eu.set(pitch, face, roll)), v2).toArray(this.mesh.instanceMatrix.array, i * 16); this.a.setXYZW(i, puff, cook, flash, seed); if (tint) this.t.setXYZ(i, tint[0], tint[1], tint[2]); else this.t.setXYZ(i, 1, 1, 1);
  }
  flush() { const on = this.n > 0; this.mesh.count = this.n; this.mesh.visible = on; if (on) this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true; if (this.hull) { this.hull.count = this.n; this.hull.visible = on; } this.n = 0; }
}

class Dots {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; const g = (this.g = new T.BufferGeometry()); this.p = new T.BufferAttribute(new Float32Array(max * 3), 3); this.d = new T.BufferAttribute(new Float32Array(max * 4), 4); this.c = new T.BufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.p, this.d, this.c]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aD', this.d); g.setAttribute('aC', this.c); this.mesh = new T.Points(g, S.dots(additive)); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh);
  }
  add(x, y, z, size, alpha, c, spin = 0) { if (this.n >= this.max) return; const i = this.n++; this.p.setXYZ(i, x, y, z); this.d.setXYZW(i, alpha, spin, size, 0); this.c.setXYZ(i, c[0], c[1], c[2]); }
  flush() { this.g.setDrawRange(0, this.n); this.p.needsUpdate = this.d.needsUpdate = this.c.needsUpdate = true; this.n = 0; }
}

export class Stage {
  constructor(canvas) {
    const gl = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.autoClear = false; this.quality(1);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 720 / 1280, 1, 700); Flock.toon = S.toon(); Flock.thin = S.toon(true, 0.62); Flock.food = S.toon(false, 0.62); Flock.hull = S.hull(); Flock.thinHull = S.hull(true);
    this.made = {}; this.world = []; this.bits = []; this.flights = []; this.rings = []; this.shake = 0; this.k = 0; this.t = 0; this.guests = SEATS.map(([x, z], i) => ({ x, z, open: 0, fat: 0, hop: 0, joy: 0, chew: 0, tint: SHIRTS[i], yuck: 0, seed: i * 1.7 })); this.look = { lean: 0, shock: 0, joy: 0, soot: 0, head: 0 }; this.squash = 0; this.sv = 0; this.count = 0; this.wave = -1;
    const back = new T.Mesh(new T.PlaneGeometry(2, 2), S.sky()); back.frustumCulled = false; back.renderOrder = 0; this.scene.add(back);
    const floor = new T.Mesh(new T.PlaneGeometry(700, 500, 1, 1), S.floor()); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, -100); floor.renderOrder = 1; floor.frustumCulled = false; this.scene.add(floor);
    const pan = new T.CylinderGeometry(5.03, 5.03, 0.02, 48); const oil = new T.Mesh(pan, S.oil()); oil.position.y = -0.2; oil.renderOrder = 4; this.scene.add(oil);
    this.raysM = S.rays(); this.rays = new T.Mesh(new T.PlaneGeometry(2, 2), this.raysM); this.rays.renderOrder = 2; this.scene.add(this.rays);
    this.marks = new Flock(this.scene, new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 150, { material: S.mark(), order: 6 }); this.low = new Flock(this.scene, new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 30, { material: S.mark(), order: 3 });
    this.dots = new Dots(this.scene, 420, false); this.glow = new Dots(this.scene, 160, true);
    for (const p of ['body', 'head', 'stache', 'mouth']) this.get('cook_' + p, () => M.cookPart(p), 1); for (const p of ['eye', 'pupil', 'brow', 'hand']) this.get('cook_' + p, () => M.cookPart(p), 2, { line: p === 'hand' }); this.get('face_eyes', () => M.faceModel('eyes'), 6, { line: false }); for (const p of ['mouth', 'smile']) this.get('face_' + p, () => M.faceModel(p), 6, { line: false }); this.get('skimmer', () => M.toolModel('skimmer'), 1); this.get('handle', () => M.toolModel('handle'), 1); this.get('stand', () => M.bitModel('stand'), 1); this.get('shelf', () => M.bitModel('shelf'), 1); this.get('bottle', () => M.bitModel('bottle'), 9); this.get('bowl', () => M.bitModel('bowl'), 9);
    this.place = -1;
  }

  quality(s) { this.scale = s; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * s), Math.round(1280 * s), false); if (this.dots) this.dots.mesh.material.uniforms.uPx.value = this.glow.mesh.material.uniforms.uPx.value = 1760 * s; }
  get(key, build, max = 4, more = {}) { return (this.made[key] ||= new Flock(this.scene, build(), max, more)); }
  snack(n) { return this.get('snack_' + n, () => M.snackModel(n), 90, SNACKS[n] && SNACKS[n].flat ? { thin: true } : { food: true }); }
  special(n) { return this.get('special_' + n, () => M.specialModel(n), 3); }
  giant(n) { return this.get('giant_' + n, () => M.giantModel(n), 6); }

  // What stands on the tower, from the ground up.
  tower(count) { const from = Math.max(0, count - 24); let y = BASE; const l = []; for (let i = from; i < count; i++) { const type = STAGES[i % STAGES.length].giant; const s = 1.02 + (i % STAGES.length) * 0.055; l.push({ type, y, s, face: Math.sin(i * 2.4) * 0.35, x: Math.sin(i * 1.7) * 0.22, seed: (i * 0.37) % 1 }); y += this.giant(type).top * s * 1.02; } l.top = y; return l; }

  enter(sim, count) {
    const p = sim.spec.place; this.count = count; this.stack = this.tower(count); this.flights = []; this.landing = null; for (const g of this.guests) { g.fat *= 0.4; g.open = 0; g.yuck = 0; }
    if (p !== this.place) { this.place = p; const L = LIGHT[p]; const set = (u, a) => u.value.set(...a); set(shared.uSky, L.sky); set(shared.uLow, L.low); set(shared.uSunC, L.sun); set(shared.uFog, L.fog); set(shared.uTop, L.top); set(shared.uFloorA, L.a); set(shared.uFloorB, L.b); set(shared.uOil, L.oil); shared.uPlace.value = p; shared.uStars.value = L.stars || 0; }
  }

  // Bits of crust, oil and smoke
  burst(x, y, z, n, { colors = [[1, 0.8, 0.35], [1, 0.93, 0.7], [0.9, 0.55, 0.2]], speed = 4, up = 5, size = 0.22, life = 0.7, g = 16, spin = true } = NONE) { for (let i = 0; i < n && this.bits.length < 380; i++) { const a = Math.random() * TAU; const s = speed * rand(0.3, 1); this.bits.push({ x, y, z, vx: Math.cos(a) * s, vy: up * rand(0.4, 1.1), vz: Math.sin(a) * s, c: colors[i % colors.length], size: size * rand(0.6, 1.3), life: life * rand(0.7, 1.2), t: 0, g, spin: spin ? rand(1, 6) : 0 }); } }
  smoke(x, y, z, n, c = [1, 1, 1], size = 0.9, life = 0.9) { for (let i = 0; i < n && this.bits.length < 380; i++) this.bits.push({ x: x + rand(-0.3, 0.3), y, z: z + rand(-0.3, 0.3), vx: rand(-0.8, 0.8), vy: rand(1.4, 3), vz: rand(-0.6, 0.6), c, size: size * rand(0.6, 1.2), life: life * rand(0.7, 1.3), t: 0, g: 0, spin: 0, soft: true }); }
  ring(x, z, r, c = [1, 1, 1], life = 0.35, y = 0.05) { this.rings.push({ x, y, z, r, c, life, t: 0 }); }

  // A served piece goes to whoever has the emptiest mouth.
  fly(o, hit) { const near = this.guests.map((g, i) => [Math.hypot(g.x - o.x * 1.1, g.z - o.z) + (g.due || 0) * 1.6 + Math.random() * 2, i]).sort((a, b) => a[0] - b[0])[0][1]; const g = this.guests[near]; g.due = (g.due || 0) + 1; this.flights.push({ o, g, t: 0, len: 0.42 + Math.random() * 0.12, hit, x: o.x, z: o.z, r: o.r }); }
  spot(x, y, z) { v1.set(x, y, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280]; }
  ground(px, py, y = 0) { v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(this.cam.position); const t = (y - this.cam.position.y) / v1.y; return [this.cam.position.x + v1.x * t, this.cam.position.z + v1.z * t]; }

  // The big one leaves the wok, then drops on the tower. done() is called when it lands.
  launch(type, done) { this.landing = { type, t: 0, done, s: 1.02 + (this.count % STAGES.length) * 0.055, y: this.stack.top }; }

  camera(dt, view) {
    const want = view === 'tower' ? 1 : 0; this.k += clamp(want - this.k, -dt * 1.9, dt * 1.9); const k = ease(clamp(this.k)); const cam = this.cam;
    const top = Math.max(this.stack.top, this.landing ? this.landing.y + 3.4 : 0) - FLOOR; this.high = this.high ? mix(this.high, top, 1 - Math.exp(-dt * 4)) : top; const px = (Math.max(9.5, this.high) + 1) / 690; const far = (px * 640) / Math.tan(0.349);
    const a = [0, 20.6, 19.9, 0, 0, -2.5]; const cy = FLOOR + Math.max(9.5, this.high) + 1.5 - px * 350; const b = [Math.sin(this.t * 0.25) * 2, cy + far * 0.05, TOWER + far, 0, cy, TOWER]; const c = a.map((x, i) => mix(x, b[i], k)); const s = this.shake * 0.3;
    cam.position.set(c[0] + rand(-s, s), c[1] + rand(-s, s), c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateMatrixWorld(); v1.set(cam.position.x, cam.position.y, cam.position.z - 5000).project(cam); shared.uRim.value = clamp(v1.y * 0.5 + 0.5, 0, 1.4); shared.uFar.value = mix(28, Math.max(28, far), k); this.shake = Math.max(0, this.shake - dt * 3);
  }

  cook(dt, sim, giant) {
    const l = this.look; const px = clamp(sim.lx * 0.22, -1, 1); l.lean += (px - l.lean) * Math.min(1, dt * 9); l.shock = Math.max(giant ? 0.35 + giant.k * 0.65 : 0, l.shock - dt * 1.4); l.joy = Math.max(0, l.joy - dt); l.soot = Math.max(0, l.soot - dt * 0.25);
    const [cx, cz] = COOK; const y0 = FLOOR + 0.9; const s = 1.5; const t = this.t; const jig = giant ? Math.sin(t * 34) * 0.05 * (0.3 + giant.k) : 0; const hop = l.joy > 0 ? Math.abs(Math.sin(t * 11)) * 0.5 : Math.abs(Math.sin(t * 4.2)) * 0.07; const x = cx + l.lean * 0.8 + jig; const y = y0 + hop; const tilt = -l.lean * 0.12; const soot = l.soot > 0 ? [0.35, 0.3, 0.32] : null; const m = this.made; const tip = -0.5;
    m.cook_body.add(x, y, cz, [s, s * (1 + Math.sin(t * 4.2) * 0.02), s], { roll: tilt, pitch: -0.12 });
    const hx = x + l.lean * 0.35; const hy = y + 2.62 * s; const hz = cz + 0.1; const hr = tilt - l.lean * 0.1; const hs = 1.32; const cp = Math.cos(tip); const sp = Math.sin(tip); const at = (a, b, c) => { const yy = b * cp - c * sp; const zz = b * sp + c * cp; return [hx + a * hs, hy + yy * hs, hz + zz * hs]; }; const o = { pitch: tip, roll: hr, tint: soot };
    m.cook_head.add(hx, hy, hz, hs, { ...o, flash: 0 }); const wide = 1 + l.shock * 0.55; const gx = clamp((sim.lx - x) * 0.022, -0.09, 0.09);
    for (const q of [-1, 1]) { m.cook_eye.add(...at(q * 0.31, 0.2, 0.83), [hs * wide, hs * wide, hs], o); m.cook_pupil.add(...at(q * 0.31 + gx, 0.16 - 0.03 * wide, 0.95), hs * (1 - l.shock * 0.3), o); m.cook_brow.add(...at(q * 0.34, 0.52 + l.shock * 0.17, 0.88), hs, { ...o, roll: hr + q * (l.shock > 0.2 ? -0.25 : -0.1) }); }
    const open = clamp(l.shock * 1.15 + (l.joy > 0 ? 0.7 : 0), 0.12, 1.2); m.cook_mouth.add(...at(0, -0.5 - open * 0.08, 0.72), [hs * (0.75 + open * 0.3), hs * open, hs], o); m.cook_stache.add(...at(0, -0.25 + l.shock * 0.05, 0.97), [hs, hs * (1 + l.shock * 0.3) * (l.joy > 0 ? 1.15 : 1), hs], { ...o, roll: hr + Math.sin(t * 9) * 0.04 });
    // both hands on the pole
    const top = [x + 0.5 + l.lean * 0.3, y + 2.7, cz + 2.1]; const end = [sim.lx, 0.35, sim.lz]; const d = [top[0] - end[0], top[1] - end[1], top[2] - end[2]]; const len = Math.hypot(...d); this.pole = { end, d, len };
    m.handle.add(end[0], end[1], end[2], [1.15, len + 0.8, 1.15], { pitch: Math.acos(d[1] / len), face: Math.atan2(d[0], d[2]) }); m.cook_hand.add(top[0], top[1], top[2], 1.25); m.cook_hand.add(mix(top[0], end[0], 0.17), mix(top[1], end[1], 0.17), mix(top[2], end[2], 0.17), 1.25, { face: Math.PI });
    const dip = sim.stun > 0 ? Math.sin(t * 40) * 0.12 : 0; m.skimmer.add(sim.lx + dip, 0.22, sim.lz, [sim.reach, 1, sim.reach], { roll: clamp(-sim.vx * 0.012, -0.35, 0.35), pitch: clamp(sim.vz * 0.012, -0.35, 0.35), flash: sim.stun > 0 ? 0.4 : 0 });
  }

  crowd(dt, sleepy) {
    const fl = [0, 1, 2].map((n) => (this.place < 2 ? this.get('guest_' + this.place + n, () => M.guestModel(this.place, n), 3) : this.get('guest_' + this.place, () => M.guestModel(this.place), 6))); const m = this.made; const t = this.t;
    this.guests.forEach((g, i) => { const f = fl[(i * 2 + (i >> 1)) % 3];
      const want = this.flights.some((q) => q.g === g) ? 1 : g.joy > 0 ? 0.7 : 0.16; g.open += (want - g.open) * Math.min(1, dt * 16); g.hop = Math.max(0, g.hop - dt * 4); g.joy = Math.max(0, g.joy - dt); g.chew = Math.max(0, g.chew - dt); g.yuck = Math.max(0, g.yuck - dt); g.fat = Math.min(1, g.fat);
      const hop = (g.joy > 0 ? Math.abs(Math.sin(t * 9 + g.seed)) * 0.8 : Math.abs(Math.sin(t * 3 + g.seed)) * 0.06); const w = 1.15 * (1 + g.fat * 0.75) + g.hop * 0.12; const h = 1.28 * (1 + g.fat * 0.12) - g.hop * 0.12 + (g.chew > 0 ? Math.sin(t * 30) * 0.03 : 0); const y = -1 + 0.72 * g.fat * 0.2 + hop; const face = -g.x * 0.045; const pitch = -0.42; const tint = g.yuck > 0 ? [0.55, 0.85, 0.35] : g.tint; const c = Math.cos(pitch); const n = Math.sin(pitch); const roll = sleepy ? Math.sin(t + g.seed) * 0.06 : Math.sin(t * 2.2 + g.seed) * 0.03;
      f.add(g.x, y, g.z, [w, h, w], { pitch, face, roll, tint, seed: g.seed }); const put = (b, d) => { const zz = d * w; const yy = b * h; const q = yy * n + zz * c; return [g.x + Math.sin(face) * q, y + yy * c - zz * n, g.z + Math.cos(face) * q]; }; const e = { pitch, face, roll }; const box = this.place === 2 ? 0.66 : this.place === 4 ? 0.74 : 0.69;
      m.face_eyes.add(...put(this.place === 4 ? 0.62 : 0.48, box), [w * 0.9, 1.15 * (sleepy ? 0.18 : 1 + g.open * 0.15), 1], e); if (g.open < 0.3 && g.chew <= 0) m.face_smile.add(...put(this.place === 4 ? 0.04 : 0, box), [w * 0.8, 1, 1], g.yuck > 0 ? { ...e, roll: roll + Math.PI } : e); else m.face_mouth.add(...put(this.place === 4 ? 0.02 : -0.02 - g.open * 0.1, box), [w * (0.6 + g.open * 0.35), g.open * 1.2 + (g.chew > 0 ? Math.abs(Math.sin(t * 16)) * 0.12 : 0), 1], e);
    });
  }

  draw(sim, dt, { view = 'play', mood = '', quiet = false } = NONE) {
    this.t += dt; shared.uTime.value = this.t % 1000; const { t, made: m, marks } = this; this.camera(dt, view); const giant = sim.phase === 'giant' ? sim.giant : null;
    this.get('wok_' + this.place, () => M.wokModel(this.place), 1).add(0, 0, 0, 1); this.get('scene_' + this.place, () => M.sceneModel(this.place), 1).add(0, FLOOR, 0, 1); m.stand.add(0, FLOOR, TOWER, [1.1, 1.19, 1]); m.shelf.add(0, 0, 0, 1); const { ups } = sim; for (let i = 0; i < Math.min(9, 1 + (ups.pour >> 1)); i++) m.bowl.add(-4.7 + (i % 4) * 1.35 + (i > 3 ? 0.6 : 0), -0.75 + (i > 3 ? 0.65 : 0), 7.05, 0.85, { face: i }); for (let i = 0; i < Math.min(9, 1 + ups.spice); i++) m.bottle.add(5 - i * 0.62 , -0.75, 7.1 + (i % 2) * 0.15, 0.95, { tint: SHIRTS[(i * 5) % 6], face: i });
    this.low.add(0, FLOOR + 0.02, 0, 8, { puff: 0.5, tint: [0.2, 0.08, 0.2] }); this.low.add(0, FLOOR + 0.03, COOK[1], 3, { puff: 0.4, tint: [0.2, 0.08, 0.2] }); for (const g of this.guests) this.low.add(g.x, FLOOR + 0.03, g.z, 2, { puff: 0.4, tint: [0.2, 0.08, 0.2] });
    // what is in the wok
    let fry = 0;
    for (const o of sim.things) {
      const d = Math.max(0, o.drop); const y = d > 0 ? d * d * 34 + d * 6 : Math.sin(t * 3 + o.seed * 20) * 0.04; const snack = o.kind === 'snack' || o.kind === 'corn';
      if (snack) { const cook = o.puff ? browning(o.cook) : 0; const warn = cook > 1.05 && cook < 2.1; const pop = o.puff > 0 && o.age < 0.32 ? Math.sin((o.age / 0.32) * Math.PI) * 0.55 : 0; const s = o.r * (1 + pop * 0.35); const j = warn ? Math.sin(t * 45 + o.seed * 9) * 0.05 : 0; if (o.puff) fry++;
        this.snack(o.kind === 'corn' ? 'corn' : o.type).add(o.x + j, y + (o.puff ? 0.12 + pop * 1.4 : -0.12), o.z, s, { face: o.spin, puff: o.puff, cook, seed: o.seed, tint: tone(o.tint), roll: Math.sin(t * 2 + o.seed * 30) * 0.12, pitch: Math.cos(t * 2.3 + o.seed * 21) * 0.12, flash: pop * 0.7 });
        if (d <= 0) marks.add(o.x, -0.12, o.z, o.r * (o.puff ? 1.5 : 1.55), { puff: o.puff ? 0.85 : 0.5, cook: 1, seed: o.seed, tint: [1, 0.95, 0.75] }); if (warn && Math.random() < dt * 7) this.smoke(o.x, 0.7, o.z, 1, [0.5, 0.42, 0.4], 0.8); if (cook >= 3 && Math.random() < dt * 5) this.smoke(o.x, 0.6, o.z, 1, [0.22, 0.2, 0.24], 1); if (cook === 1 && o.cook < PALE + 0.25) this.glow.add(o.x, 0.9, o.z, 2.6 * o.r * 2 * (1 - (o.cook - PALE) / 0.25), 0.9, [1, 0.85, 0.4]);
      } else { const spin = o.kind === 'baby' ? -o.a : o.kind === 'gold' ? t * 2 : o.kind === 'ice' || o.kind === 'dough' || o.kind === 'egg' || o.kind === 'cheese' ? Math.sin(t * 2) * 0.25 : t * 0.6 + o.seed * 6; const cook = o.puff ? browning(o.cook) : 0; const bump = o.hit && sim.t - o.hit < 0.25 ? Math.sin(((sim.t - o.hit) / 0.25) * Math.PI) * 0.22 : 0; const s = o.r * 1.15; const lit = o.lit ? (Math.sin(t * 30) > 0 ? 0.6 : 0) : 0; const hop = Math.abs(Math.sin(t * (o.kind === 'baby' ? 12 : 5))) * (o.kind === 'baby' ? 0.5 : 0.16) + (o.kind === 'baby' || o.kind === 'egg' ? 0.5 : 0);
        this.special(o.type).add(o.x, y + 0.3 + (o.puff ? 0 : hop), o.z, [s * (1 + bump), s * (1 - bump), s * (1 + bump)], { face: spin, pitch: o.kind === 'ice' || o.kind === 'dough' || o.kind === 'egg' ? -0.55 : 0, puff: o.puff, cook, seed: o.seed, flash: lit }); if (d <= 0) { marks.add(o.x, -0.1, o.z, o.r * 1.5, { puff: 0.7, cook: 1, seed: o.seed, tint: o.kind === 'ice' ? [0.7, 0.92, 1] : [1, 0.95, 0.75] }); if (!o.puff && o.kind !== 'baby') { const p = 1 + Math.sin(t * 7) * 0.12; marks.add(o.x, 0.02, o.z, o.r * 1.8 * p, { puff: 0.75, cook: 2, tint: o.kind === 'ice' ? [0.4, 0.8, 1] : [1, 1, 1] }); } }
        if (o.kind === 'bang' && o.lit) this.glow.add(o.x + 0.2, 1.4, o.z - 0.4, 1.4, 1, [1, 0.7, 0.3]); }
    }
    shared.uHeat.value = giant ? 0.5 + giant.k : clamp(fry / 18, 0, 1);
    if (sim.rich > 0) this.glow.add(0, 0.6, 0, 15, Math.min(1, sim.rich) * 0.4, [1, 0.8, 0.2]);
    if (sim.hole > 0) { const k = 1.7 - sim.hole; this.special('hole').add(0, 0.9, 0, Math.min(1, k * 4) * (1.6 + Math.sin(t * 20) * 0.08), { face: t * 9 }); this.ring(0, 0, 5 - (k * 7) % 3.4, [0.5, 0.3, 0.9], 0.18); }
    if (giant) this.big(giant, dt);
    // food in the air
    for (const f of this.flights) { f.t += dt / f.len; const k = Math.min(1, f.t); const y = 0.4 + Math.sin(k * Math.PI) * 4.2 + k * 0.4; const s = f.r * (1 - k * 0.25); const x = mix(f.x, f.g.x, k); const z = mix(f.z, f.g.z + 1, k); const o = f.o; const c = { face: f.t * 9, pitch: f.t * 7, puff: 1, cook: browning(o.cook || 9), seed: o.seed, tint: tone(o.tint) }; if (o.kind === 'snack' || o.kind === 'corn') this.snack(o.kind === 'corn' ? 'corn' : o.type).add(x, y, z, s, c); else this.special(o.type).add(x, y, z, s, c); if (f.t >= 1) { f.gone = true; f.g.due--; f.hit(f.g); } } this.flights = this.flights.filter((f) => !f.gone);
    if (view !== 'tower' || this.k < 0.98) this.cook(dt, sim, giant); else this.cook(dt, { ...sim, lx: 2, lz: 0, reach: sim.reach, vx: 0, vz: 0 }, null);
    this.crowd(dt, mood === 'sleepy'); this.pile(dt, quiet);
    // steam, splashes and rings
    if (Math.random() < dt * (3 + fry * 0.4)) { const a = Math.random() * TAU; const r = Math.random() * 4.6; this.bits.push({ x: Math.cos(a) * r, y: 0.2, z: Math.sin(a) * r, vx: rand(-0.3, 0.3), vy: rand(1.2, 2.4), vz: -0.2, c: [1, 0.95, 0.85], size: rand(0.8, 1.6), life: rand(1, 1.8), t: 0, g: 0, spin: 0, steam: true }); }
    for (const b of this.bits) { b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = 1 - b.t / b.life; if (k <= 0) continue; if (b.steam) this.glow.add(b.x, b.y, b.z, b.size * (1.6 - k * 0.6), Math.sin(k * Math.PI) * 0.13, b.c); else this.dots.add(b.x, b.y, b.z, b.size * (b.soft ? 1.7 - k * 0.7 : Math.min(1, k * 2.5)), b.soft ? k * 0.55 : 1, b.c, b.spin && b.spin + b.t * 9); } this.bits = this.bits.filter((b) => b.t < b.life);
    for (const r of this.rings) { r.t += dt; const k = r.t / r.life; if (k < 1) marks.add(r.x, r.y, r.z, r.r * (0.3 + 0.7 * Math.sqrt(k)), { puff: (1 - k) * 0.9, cook: 2, tint: r.c }); } this.rings = this.rings.filter((r) => r.t < r.life);
    for (const k in m) m[k].flush(); marks.flush(); this.low.flush(); this.dots.flush(); this.glow.flush(); this.gl.clear(); this.gl.render(this.scene, this.cam);
  }

  big(g, dt) {
    const f = this.giant(g.type); const d = Math.max(0, g.drop); const y = d > 0 ? d * d * 30 + d * 3 : Math.sin(this.t * 3) * 0.12; const last = g.k >= 1 ? 1 + Math.sin(this.t * 60) * 0.03 + g.done * 0.35 : 1; this.gs = this.gs || 1; const want = (1.35 + g.k * 0.55) * last; this.gv = (this.gv || 0) + ((want - this.gs) * 260 - (this.gv || 0) * 13) * dt; this.gs = clamp(this.gs + this.gv * dt, 0.5, 3); const s = this.gs; const shake = g.hot ? Math.sin(this.t * 38) * 0.06 : 0;
    f.add(g.x + shake, y - 0.55 * (1 - g.k * 0.6), 0.6, [s, s * (1 + Math.sin(this.t * 6) * 0.03), s], { face: Math.sin(this.t * 1.3) * 0.3, pitch: -0.3, puff: d > 0 ? 0 : g.k, cook: g.k, seed: 0.3, flash: g.k >= 1 ? 0.25 + Math.sin(this.t * 40) * 0.25 : 0, roll: shake });
    if (d <= 0) { this.marks.add(0, -0.1, 0.4, 2.8 * s, { puff: 0.95, cook: 1, flash: 2, seed: 0.4, tint: [1, 0.95, 0.75] }); if (Math.random() < dt * (g.hot ? 40 : 6)) { const a = Math.random() * TAU; this.burst(Math.cos(a) * 1.8 * s, 0.2, 0.4 + Math.sin(a) * 1.8 * s, 2, { colors: [[1, 0.85, 0.4], [1, 0.95, 0.7]], spin: false, size: 0.18, up: 6, speed: 2 }); } this.glow.add(0, 1.5, 0.4, 9 * g.k * s, 0.35 * g.k, [1, 0.7, 0.25]); }
  }

  pile(dt, quiet) {
    this.sv += (-this.squash * 190 - this.sv * 9) * dt; this.squash = clamp(this.squash + this.sv * dt, -0.3, 0.3); if (this.wave >= 0) { this.wave += dt * 26; if (this.wave > 60) this.wave = -1; }
    const n = this.stack.length; this.stack.forEach((q, i) => { const up = (q.y - FLOOR) * 0.012; const sway = Math.sin(this.t * 1.1 + i * 0.16) * up * up * 6; const down = this.wave >= 0 ? Math.max(0, 1 - Math.abs(n - i - this.wave) / 3) * 0.16 : 0; const sq = this.squash * (0.3 + (i / n) * 0.7) + down; this.giant(q.type).add(q.x + sway, q.y - (q.y - FLOOR) * this.squash * 0.12, TOWER, [q.s * (1 + sq * 0.7), q.s * (1 - sq), q.s * (1 + sq * 0.7)], { face: q.face + Math.sin(this.t * 0.8 + i) * 0.05, puff: 1, cook: 1, seed: q.seed, roll: sway * 0.06 }); });
    const L = this.landing; const last = this.stack[n - 1]; let ry = last ? last.y + 1.6 : BASE + 1.4; this.raysM.uniforms.uK.value = this.k * (quiet ? 0.5 : 0.9);
    if (L) { L.t += dt; const f = this.giant(L.type); if (L.t < 0.55) { const k = L.t / 0.55; this.gs = 0; f.add(0, k * k * 26, 0.6 - k * 4, 2 - k * 0.4, { face: k * 5, pitch: -0.3, puff: 1, cook: 1, seed: 0.3 }); } else if (L.t < 1.05) { /* out of the picture */ } else { const k = Math.min(1, (L.t - 1.05) / 0.4); const y = L.y + (1 - k * k) * 16; f.add(0, y, TOWER, L.s, { face: (1 - k) * 4 + Math.sin(this.count * 2.4) * 0.35, puff: 1, cook: 1, seed: (this.count * 0.37) % 1 }); ry = y + 1.6; if (k >= 1) { const { done } = L; this.landing = null; this.count++; this.stack = this.tower(this.count); this.squash = 0.2; this.wave = 0; this.shake = 1.2; const w = this.stack[this.stack.length - 1]; this.burst(0, w.y, TOWER + 1, 40, { speed: 11, up: 7, size: 0.6, life: 1 }); this.smoke(0, w.y, TOWER + 1, 6, [1, 0.95, 0.85], 1.6); done(); } } }
    this.rays.visible = this.k > 0.02; const r = 12 + this.high * 0.5; this.rays.scale.set(r, r, 1); this.rays.position.set(0, ry, TOWER - 4);
  }
}
const tones = {}; const tone = (h) => (h === undefined ? null : (tones[h] ||= [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]));
