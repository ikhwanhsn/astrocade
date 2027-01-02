// The scene: puts what the rules say on screen, and adds wobble, light and crumbs.
import * as T from '../vendor/three.js';
import * as M from './models.js';
import * as S from './shade.js';
import { FIT, randomizer } from './sim.js';
import { GROW, KINDS, PLACES } from './places.js';

const { shared } = S;
// sky, low: light from above and below; sun; fog: the horizon; top: the sky overhead
const LIGHT = [
  { sky: [0.78, 0.74, 0.72], low: [0.5, 0.4, 0.46], sun: [0.46, 0.4, 0.28], fog: [1, 0.9, 0.7], top: [1, 0.68, 0.45] },
  { sky: [0.72, 0.8, 0.84], low: [0.36, 0.46, 0.42], sun: [0.5, 0.44, 0.28], fog: [0.8, 0.95, 0.98], top: [0.3, 0.7, 0.98] },
  { sky: [0.8, 0.72, 0.76], low: [0.5, 0.38, 0.46], sun: [0.5, 0.36, 0.2], fog: [1, 0.82, 0.66], top: [0.98, 0.5, 0.45] },
  { sky: [0.72, 0.8, 0.88], low: [0.38, 0.42, 0.52], sun: [0.5, 0.42, 0.26], fog: [0.8, 0.92, 1], top: [0.32, 0.62, 0.98] },
  { sky: [0.78, 0.7, 0.9], low: [0.44, 0.36, 0.6], sun: [0.48, 0.34, 0.2], fog: [1, 0.76, 0.78], top: [0.55, 0.42, 0.88] },
  { sky: [0.74, 0.84, 0.9], low: [0.34, 0.5, 0.6], sun: [0.52, 0.42, 0.24], fog: [0.86, 0.97, 1], top: [0.16, 0.62, 0.92] },
  { sky: [0.74, 0.7, 0.98], low: [0.4, 0.3, 0.62], sun: [0.44, 0.4, 0.36], fog: [0.36, 0.18, 0.56], top: [0.06, 0.04, 0.2] },
];
const PAINTS = [[1, 0.42, 0.36], [1, 0.78, 0.3], [0.36, 0.72, 1], [0.5, 0.86, 0.5], [1, 0.62, 0.78], [0.98, 0.95, 0.9], [0.7, 0.58, 1]];
export const CRUMBS = [[1, 0.82, 0.3], [1, 1, 1], [1, 0.5, 0.3], [0.5, 0.9, 0.5]];
const RED = [0.96, 0.12, 0.16]; const AQUA = [0.3, 0.75, 1];
const mix = (a, b, t) => a + (b - a) * t; const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);
const m4 = new T.Matrix4(); const qt = new T.Quaternion(); const eu = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3();
const NONE = {}; const KITS = [[1, 0.66, 0.3], [0.62, 0.68, 0.82], [1, 0.93, 0.8]];

// Many copies of a model in one draw call, refilled every frame with what is near.
class Flock {
  constructor(scene, geo, max, { material = null, shade = true, order = 5, line = false } = {}) {
    this.max = max; this.n = 0; this.scene = scene;
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.t = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t);
    this.mesh = new T.InstancedMesh(geo, material || Flock.toon, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
    this.a.setUsage(T.DynamicDrawUsage); this.t.setUsage(T.DynamicDrawUsage); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(this.mesh);
    if (shade) { this.dark = new T.InstancedMesh(geo, Flock.shadow, max); this.dark.instanceMatrix = this.mesh.instanceMatrix; this.dark.frustumCulled = false; this.dark.renderOrder = 2; scene.add(this.dark); }
    if (line) { this.hull = new T.InstancedMesh(geo, Flock.hull, max); this.hull.instanceMatrix = this.mesh.instanceMatrix; this.hull.frustumCulled = false; this.hull.renderOrder = order; scene.add(this.hull); }
  }
  add(x, y, z, face = 0, size = 1, { a = 0, b = 0, flash = 0, step = 0, tint = null, pitch = 0, roll = 0 } = NONE) {
    if (this.n >= this.max) return; const i = this.n++; if (typeof size === 'number') v2.set(size, size, size); else v2.set(size[0], size[1], size[2]);
    m4.compose(v1.set(x, y, z), qt.setFromEuler(eu.set(pitch, face, roll)), v2).toArray(this.mesh.instanceMatrix.array, i * 16);
    this.a.setXYZW(i, a, b, flash, step); if (tint) this.t.setXYZ(i, tint[0], tint[1], tint[2]); else this.t.setXYZ(i, 1, 1, 1);
  }
  flush() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true; if (this.dark) { this.dark.count = this.n; this.dark.visible = this.n > 0; } if (this.hull) { this.hull.count = this.n; this.hull.visible = this.n > 0; } this.n = 0; }
  swap(geo) { this.mesh.geometry.dispose(); geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t); this.mesh.geometry = geo; if (this.dark) this.dark.geometry = geo; if (this.hull) this.hull.geometry = geo; }
}

class Dots {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; const g = (this.g = new T.BufferGeometry());
    this.p = new T.BufferAttribute(new Float32Array(max * 3), 3); this.d = new T.BufferAttribute(new Float32Array(max * 4), 4); this.c = new T.BufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.p, this.d, this.c]) a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('aD', this.d); g.setAttribute('aC', this.c);
    this.mesh = new T.Points(g, S.dots(additive)); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh);
  }
  add(x, y, z, size, alpha, c, spin = 0) { if (this.n >= this.max) return; const i = this.n++; this.p.setXYZ(i, x, y, z); this.d.setXYZW(i, alpha, spin, size, 0); this.c.setXYZ(i, c[0], c[1], c[2]); }
  flush() { this.g.setDrawRange(0, this.n); this.p.needsUpdate = this.d.needsUpdate = this.c.needsUpdate = true; this.n = 0; }
}

// The parts of a cat, or of Grandma and all her vehicles, in one scene.
class Cast {
  constructor(scene, coat, shade = true) {
    this.scene = scene; this.shade = shade; this.made = {}; const g = M.cat(coat); const o = { shade, line: true };
    this.body = new Flock(scene, g.body, 4, o); this.head = new Flock(scene, g.head, 4, o); this.mouth = new Flock(scene, g.mouth, 4, { shade: false }); this.leg = new Flock(scene, g.leg, 16, o); this.bead = new Flock(scene, g.bead, 140, o); this.tail = g.tail;
    this.all = [this.body, this.head, this.mouth, this.leg, this.bead];
  }
  wear(coat) { const g = M.cat(coat); this.body.swap(g.body); this.head.swap(g.head); this.leg.swap(g.leg); this.tail = g.tail; }
  get(key, build, max = 3, more = {}) { if (!this.made[key]) { this.made[key] = new Flock(this.scene, build(), max, { shade: this.shade, line: true, ...more }); this.all.push(this.made[key]); } return this.made[key]; }
  flush() { for (const f of this.all) f.flush(); }

  // What the powers put on the cat. at(a, b) is a place beside and before it; the head is given by its place and tilt.
  wear_({ power: w, at, by, y, s, w: wide, h: tall, l: long, hx, hy, hz, hs, hf, hp, face, t, air, flash, clang }) {
    const get = (k, max = 3) => this.get('g' + k, () => M.gear(k), max); const on = (up, fore) => [hx + Math.sin(hf) * (fore * Math.cos(hp) + up * Math.sin(hp)) * hs, hy + (up * Math.cos(hp) - fore * Math.sin(hp)) * hs, hz + Math.cos(hf) * (fore * Math.cos(hp) + up * Math.sin(hp)) * hs];
    if (w.wings) { const beat = Math.sin(t * (air ? 24 : 7)) * (air ? 0.7 : 0.25) + 0.45; const k = s * (0.95 + w.wings * 0.28); for (const a of [1, -1]) { const [x, z] = at(a * 0.5 * wide, -0.12); get(a > 0 ? 'wing' : 'wingl').add(x, by + 0.42 * tall * s, z, face, k, { roll: a * beat, flash }); } }
    if (w.laser) { const [x, z] = [on(0.1, 0.6)[0], on(0.1, 0.6)[2]]; get('laser').add(x, on(0.1, 0.6)[1], z, hf, hs * (1 + w.laser * 0.06), { pitch: hp, flash }); }
    if (w.pan) { const [x, q, z] = on(0.56, -0.05); get('pan').add(x, q, z, hf, hs * (0.85 + w.pan * 0.1), { pitch: hp - 0.12, flash: clang ? 0.6 : flash }); }
    if (w.magnet) { const [x, z] = at(0, -0.3 * long); get('magnet').add(x, by + 0.68 * tall * s, z, face, s * (0.6 + w.magnet * 0.16), { flash }); }
    if (w.beans) for (let i = 0; i < Math.min(2, w.beans); i++) { const a = i ? -1 : 1; const [x, z] = at(a * 0.74 * wide, -0.1); get('beans', 4).add(x, by - 0.3 * s, z, face + a * 1.4, s * (0.6 + w.beans * 0.08), { flash }); }
    if (w.chili) { const [x, z] = at(Math.sin(t * 9 - 4.5) * 0.34, -0.78 * long - 0.55); get('flame').add(x, by + 1.1 * s, z, face, s * (0.7 + w.chili * 0.25) * (1 + Math.sin(t * 31) * 0.12), {}); }
  }

  // face: way it runs (0 is +z); fat 0..1; s: size, 1 is a radius of 0.8
  cat({ x, y = 0, z, face, look = 0, s = 1, fat = 0, t = 0, run = 1, open = 0, squash = 0, flash = 0, pitch = 0, roll = 0, box = false, air = false, power = NONE, clang = false }) {
    const c = Math.cos(face); const n = Math.sin(face); const w = (1 + fat * 0.5) * (1 + squash * 0.5); const h = (1 + fat * 0.3) * (1 - squash * 0.6); const l = (1 + fat * 0.2) * (1 + squash * 0.3);
    const at = (a, b) => [x + (a * c + b * n) * s, z + (-a * n + b * c) * s]; const o = { flash, pitch, roll }; const beat = t * 13; const bob = run && !air ? Math.abs(Math.sin(beat)) * 0.1 : Math.sin(t * 2.5) * 0.015; const by = y + (0.2 + 0.68 * h + bob) * s;
    const waddle = run ? Math.sin(beat) * (0.05 + fat * 0.09) : 0;
    this.body.add(x, by, z, face, [w * s, h * s, l * s], { ...o, roll: roll + waddle, pitch: pitch + (run ? Math.sin(beat) * 0.07 : 0) });
    for (const a of [1, -1]) for (const b of [1, -1]) { const [px, pz] = at(a * 0.4 * w, b * 0.46 * l); this.leg.add(px, y + 0.44 * s, pz, face, s * (1 + fat * 0.12), { flash, pitch: air ? b * -1.1 : run ? Math.sin(beat + (b > 0 ? 0 : 2.4) + a * 0.35) * 0.95 : 0 }); }
    for (let i = 0; i < 11; i++) { const k = i / 10; const sway = Math.sin(t * (run ? 9 : 3) - i * 0.45) * 0.34 * k; const [px, pz] = at(sway, -0.78 * l - Math.sin(k * 1.5) * 0.52); this.bead.add(px, by + (0.12 + k * k * 1.05 + k * 0.15) * s, pz, 0, (0.2 - k * 0.04) * s, { flash, tint: i > 8 ? this.tail[2] : i % 3 === 1 ? this.tail[1] : this.tail[0] }); }
    const [hx, hz] = at(0, 0.62 * l + 0.1); const hy = by + (0.5 * h + 0.06 + open * 0.06 + (box ? 0.3 : 0)) * s; const hs = s * (1.04 - fat * 0.04) * (1 + 0.13 * (power.mouth || 0)); const hf = face + look; const hp = pitch * 0.5 - 0.16 - open * 0.3;
    this.wear_({ power, at, by, y, s, w, h, l, hx, hy, hz, hs, hf, hp, face, t, air, flash, clang });
    if (box) { this.get('box', () => M.treat('box')).add(x, y + (0.25 + bob) * s, z, face, [s * 1.25 * w, s * 0.95, s * 1.35 * l]); }
    this.head.add(hx, hy, hz, hf, [hs, hs * (1 + open * 0.1), hs], { flash, pitch: hp, roll: roll + waddle * -0.7 });
    if (open > 0.05) { const q = 0.5 * hs; const y0 = -0.25 * hs; const cp = Math.cos(hp); const sp = Math.sin(hp); const f = q * cp + 0; this.mouth.add(hx + Math.sin(hf) * (f + y0 * sp * 1), hy + y0 * cp - q * sp, hz + Math.cos(hf) * (f + y0 * sp), hf, [hs * 1.05, hs * open * 1.05, hs], { pitch: hp }); }
  }

  gran({ type, x, y = 0, z, face, t, v = 1, s = 1, wave = 0, flash = 0, spin = 0, roll = 0, armed = true }) {
    const [up, back, k] = M.SEATS[type]; const foot = type === 'foot'; const f = face + spin; const c = Math.cos(f); const n = Math.sin(f);
    if (!foot) { this.get(type, () => M.ride(type)).add(x, y + (type === 'heli' ? 0 : 0), z, f, s, { flash, roll, step: t * 12 }); if (type === 'heli') this.get('rotor', () => M.ride('rotor')).add(x, y + 3.1 * s, z, t * 26, s, { flash }); }
    const px = x + back * n * s; const pz = z + back * c * s; const lift = y + (foot ? Math.abs(Math.sin(t * 11)) * 0.12 * v : up) * s; const q = k * s;
    this.get(foot ? 'gran' : 'sits', () => M.gran(foot), 2).add(px, lift - (foot ? 0 : 0.55 * q), pz, f, q, { flash, roll: roll + (foot ? Math.sin(t * 11) * 0.09 * v : 0), step: t * 11 * v, pitch: foot ? 0.1 * v : 0 });
    const arms = this.get('arm', () => M.arm(true), 2); const bare = this.get('hand', () => M.arm(false), 4); const base = lift + (foot ? 1.2 : 0.65) * q; const side = (a) => [px + a * 0.42 * c * q, pz - a * 0.42 * n * q];
    const [ax, az] = side(-1); const [bx, bz] = side(1); const shake = Math.sin(t * 16) * 0.18; (armed ? arms : bare).add(ax, base, az, f, q * 1.1, { flash, roll: 0.35, pitch: wave ? mix(-0.7, 1.5, wave) : shake - 0.1 });
    bare.add(bx, base, bz, f, q * 1.05, { flash, roll: foot ? -0.6 : -0.3, pitch: foot ? 0.7 + Math.sin(t * 11) * 0.8 * v : 1.35 });
  }
}

export class Stage {
  constructor(canvas) {
    const r = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', alpha: false }));
    r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; this.scale = 0; this.quality(1);
    this.cam = new T.PerspectiveCamera(38, 720 / 1280, 1, 220); this.cam2 = new T.PerspectiveCamera(30, 720 / 1280, 0.5, 60);
    const s = (this.scene = new T.Scene()); Flock.toon = S.toon(); Flock.shadow = S.shadow(); Flock.hull = S.hull();
    const back = (this.back = new T.Mesh(new T.PlaneGeometry(2, 2), S.sky())); back.frustumCulled = false; back.renderOrder = 0; s.add(back);
    const floor = new T.PlaneGeometry(80, 96, 30, 60); floor.rotateX(-Math.PI / 2); floor.translate(0, 0, -20); const g = new T.Mesh(floor, S.ground()); g.frustumCulled = false; g.renderOrder = 1; s.add(g);
    this.kinds = {}; this.cast = new Cast(s, 'oyen'); const flat = new T.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2); this.marks = new Flock(s, flat, 90, { material: S.mark(), shade: false, order: 3 });
    const tube = new T.CylinderGeometry(0.35, 1, 1, 24, 1, true); tube.translate(0, 0.5, 0); this.beams = new Flock(s, tube, 2, { material: S.beam(), shade: false, order: 7 });
    this.sandals = new Flock(s, M.sandal(), 12); this.glow = new Dots(s, 300, true); this.specks = new Dots(s, 900, false);
    // The comic strip and the mug shot are small scenes of their own.
    const s2 = (this.scene2 = new T.Scene()); this.card = new T.Mesh(new T.PlaneGeometry(2, 2), S.card()); this.card.frustumCulled = false; this.card.renderOrder = 0; s2.add(this.card); this.cast2 = new Cast(s2, 'oyen', false);
    this.bits = []; this.gulps = []; this.rings = []; this.rand = randomizer(9); this.t = 0; this.fx = 0; this.fz = 0; this.shake = 0; this.sq = 0; this.sqv = 0; this.open = 0; this.look = 0; this.zoom = 1; this.pull = 1; this.moods = LIGHT.map((l) => l); this.tone = null; this.coat = 'oyen'; this.rainbow = []; this.zaps = []; this.clang = 0;
  }

  quality(k) { if (k === this.scale) return; this.scale = k; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); }
  wear(coat) { if (coat === this.coat) return; this.coat = coat; this.cast.wear(coat); this.cast2.wear(coat); }
  kind(type) { return (this.kinds[type] ||= new Flock(this.scene, M.model(type), KINDS[type].r < 0.7 ? 230 : KINDS[type].r < 1.3 ? 90 : 50)); }

  enter(sim) { this.fx = sim.x; this.fz = sim.z; this.bits = []; this.gulps = []; this.rings = []; this.tub = null; this.rainbow = []; this.zaps = []; this.clang = 0; shared.uWas.value = -1; shared.uKind.value = sim.place; shared.uHue.value = sim.loop; this.tone = null; this.pull = 1; this.ready(sim.place); this.open = 0; this.sq = this.sqv = 0; }
  // Models for the next place are built a few at a time, so a move up never stalls.
  ready(place) { this.queue = []; for (const p of [place, place + 1]) if (PLACES[p]) { const P = PLACES[p]; for (const k of new Set([...P.s, ...P.m, ...P.l, ...P.xl, ...(p === 5 ? ['moon'] : [])])) if (!this.kinds[k]) { if (p === place) this.kind(k); else this.queue.push(k); } } }

  up(sim) {
    shared.uWas.value = shared.uKind.value; shared.uSpot.value.set(sim.x, sim.z); shared.uSpotWas.value.set(sim.x, sim.z); shared.uSpotR.value = 8.2; shared.uKind.value = sim.place; shared.uHue.value = sim.loop;
    this.pull = 1 / GROW; for (const b of [...this.bits, ...this.gulps]) { b.x = sim.x + (b.x - sim.x) / GROW; b.z = sim.z + (b.z - sim.z) / GROW; b.y /= GROW; if (b.size) b.size /= GROW; } this.fx = sim.x + (this.fx - sim.x) / GROW; this.fz = sim.z + (this.fz - sim.z) / GROW; this.ready(sim.place); this.ring(sim.x, sim.z, 16, [1, 1, 1], 0.8); this.open = 1.6; this.burp = 1;
  }

  spot(x, y, z) { const s = Math.max(0, shared.uF.value.y - z - S.FLAT); v1.set(x, y - (S.BEND / shared.uFar.value) * s * s, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280]; }
  ground(px, py) { const o = this.cam.position; v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(o).normalize(); let x = 0; let z = 0; let lift = 0; for (let i = 0; i < 6; i++) { const t = (-lift - o.y) / v1.y; x = o.x + v1.x * t; z = o.z + v1.z * t; const s = Math.max(0, shared.uF.value.y - z - S.FLAT); lift = (S.BEND / shared.uFar.value) * s * s; } return [x, z]; }

  burst(x, y, z, n, { speed = 5, colors = CRUMBS, size = 0.2, life = 0.8, spin = true, up = 1, drop = 13 } = {}) { for (let i = 0; i < n && this.bits.length < 600; i++) { const a = this.rand() * 6.283; const s = speed * (0.4 + this.rand() * 0.8); const c = colors[Math.floor(this.rand() * colors.length)]; this.bits.push({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: s * up * (0.6 + this.rand() * 0.8), c, size: size * (0.7 + this.rand() * 0.7), t: 0, life: life * (0.7 + this.rand() * 0.6), spin: spin ? this.rand() * 6 + 0.1 : 0, drop }); } }
  puff(x, z, n, size = 0.4, c = [1, 1, 1]) { this.burst(x, 0.2, z, n, { speed: 2.6, colors: [c], size, life: 0.55, spin: false, up: 0.4, drop: 1 }); }
  ring(x, z, r, c, life = 0.45) { this.rings.push({ x, z, r, c, t: 0, life }); }
  gulp(o, crumb, kit = null) { if (this.gulps.length < 40) this.gulps.push({ kit, type: o.type, x: o.x, y: 0, z: o.z, k: o.k, face: o.face, tint: this.tint(o), t: 0 }); if (kit) { this.puff(kit.x, kit.z, 3, 0.25); return; } this.open = Math.max(this.open, crumb ? 0.35 : 0.75 + o.big * 0.15); if (!crumb) { this.sqv += 2.2 + o.big * 1.6; if (o.big) this.burst(o.x, o.r * 0.6, o.z, 5 + o.big * 6, { speed: 3 + o.big, size: 0.15 + o.big * 0.05 }); } if (o.big > 1) this.shake = Math.max(this.shake, 0.4); }
  tint(o) { return PAINTS[Math.floor(o.hue * 53) % PAINTS.length]; }

  light(place, dt) {
    const L = LIGHT[place]; if (!this.tone) this.tone = JSON.parse(JSON.stringify(L)); const k = Math.min(1, dt * 2.2); for (const n in L) for (let i = 0; i < 3; i++) this.tone[n][i] += (L[n][i] - this.tone[n][i]) * k;
    const t = this.tone; shared.uSky.value.set(...t.sky); shared.uLow.value.set(...t.low); shared.uSunC.value.set(...t.sun); shared.uFog.value.set(...t.fog); this.back.material.uniforms.uTop.value.set(...t.top); const st = this.back.material.uniforms.uStars; st.value += ((place === 6 ? 1 : 0) - st.value) * k;
  }

  draw(sim, dt, { edit = false, pick = null, strip = null, mug = null, near = null } = {}) {
    if (this.queue?.length && !edit) this.kind(this.queue.shift());
    this.t += dt; shared.uTime.value = this.t; const { t } = this; this.light(sim.place, dt); const R = sim.R;
    // The camera never turns, so the thumb always means the same thing.
    this.pull += (1 - this.pull) * Math.min(1, dt * 2.6); const want = edit ? 1.05 : sim.grab ? 0.58 : near || mix(0.8, 1.16, sim.p); this.zoom += (want - this.zoom) * Math.min(1, dt * 3); const zz = this.zoom * this.pull * (sim.super ? 1.08 : 1); this.far = (this.far || 1) + ((sim.super && sim.flying ? 1.2 : 1) - (this.far || 1)) * Math.min(1, dt * 4); const Z = zz * this.far; shared.uFar.value = Math.max(0.5, Z);
    if (!edit) { const k = 1 - Math.exp(-dt * 6); if (sim.grab) { this.fx += (sim.x - this.fx) * k; this.fz += (sim.z - 1 - this.fz) * k; } else { this.fx += (sim.x + Math.cos(sim.h) * 1.7 - this.fx) * k; this.fz += (sim.z + Math.sin(sim.h) * 1.7 - this.fz) * k; } }
    this.shake = Math.max(0, this.shake - dt * 2.6); const sh = this.shake * this.shake * 0.7; const jx = Math.sin(t * 61) * sh; const jz = Math.cos(t * 53) * sh; const off = this.shift || 0;
    shared.uF.value.set(this.fx, this.fz); this.cam.position.set(this.fx + jx, 27.5 * Z, this.fz + 28 * Z + jz + off); this.cam.lookAt(this.fx + jx, 0, this.fz - 2.2 * Z + off); this.cam.updateMatrixWorld();
    const wide = 9.5 * Math.max(0.6, Z); const seen = (x, z, m) => { const d = this.fz - z; return Math.abs(x - this.fx) < wide + m + Math.max(0, d) * 0.3 && d > -14 * Z - m && d < 42 * Z; };

    for (const o of sim.things) {
      if (!seen(o.x, o.z, o.r)) continue; const ok = sim.zoom > 0 || sim.fits(o.r); if (ok && o.ok === false && !edit) { o.hop = t; } o.ok = ok;
      const age = sim.t - o.born; const grow = o.old || o.born < 0.1 || edit ? 1 : pop(age * 2.6 - 0.15); if (grow <= 0) continue;
      const hop = o.hop && t - o.hop < 0.5 ? Math.sin(((t - o.hop) / 0.5) * Math.PI) : 0; const near2 = ok && o.big < 2 ? Math.abs(Math.sin(t * 3.4 + o.hue * 9)) : 0; const knock = o.knock && sim.t - o.knock < 0.4 ? Math.sin((sim.t - o.knock) * 30) * (0.4 - (sim.t - o.knock)) * 0.4 : 0; const run = o.run && o.big < 2 ? Math.abs(Math.sin(t * (o.scared ? 17 : 8) + o.hue * 9)) * (o.scared ? 0.22 : 0.08) : 0;
      let y = hop * 0.7 + run * o.k + near2 * 0.05; let k = o.k * grow; if (o.type === 'moon') { const f = clamp(age / 1.1); y = 34 * (1 - f * f) + Math.abs(Math.sin(clamp((age - 1.1) / 0.6) * Math.PI)) * 1.5; k = o.r / KINDS.moon.r; this.glow.add(o.x, y + 1.6, o.z, 11, 0.5, [1, 0.9, 0.5]); }
      this.kind(o.type).add(o.x, y, o.z, o.run ? Math.PI / 2 - o.face : o.face, [k * (1 - hop * 0.1), k * (1 + hop * 0.2 + near2 * 0.03), k * (1 - hop * 0.1)], { flash: edit && pick === o ? 0.35 : hop * 0.35, tint: this.tint(o), roll: knock + (o.scared ? Math.sin(t * 20) * 0.1 : 0) });
    }
    for (const g of this.gulps) { g.t += dt; const k = clamp(g.t / 0.13); const x = mix(g.x, g.kit ? g.kit.x : sim.x + Math.cos(sim.h) * R * 0.8, k); const z = mix(g.z, g.kit ? g.kit.z : sim.z + Math.sin(sim.h) * R * 0.8, k); this.kind(g.type).add(x, sim.y + k * R * 1.2, z, g.face + k * 3, g.k * (1 - k * 0.75), { tint: g.tint }); }
    this.gulps = this.gulps.filter((g) => g.t < 0.13);
    if (!edit) { this.hero(sim, dt, R); this.hunters(sim, dt); this.snacks(sim); this.powers(sim, dt); }
    for (const r of this.rings) { r.t += dt; const k = clamp(r.t / r.life); this.marks.add(r.x, 0.08, r.z, 0, r.r * (1 - (1 - k) ** 3) + 0.1, { a: (1 - k) * 0.9, b: 3, tint: r.c }); } this.rings = this.rings.filter((r) => r.t < r.life);
    for (const b of this.bits) { b.t += dt; b.vy -= b.drop * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.06) { b.y = 0.06; b.vx *= 0.8; b.vz *= 0.8; b.vy *= -0.35; } const k = Math.min(1, (1 - b.t / b.life) * 2.5); if (k > 0) this.specks.add(b.x, b.y, b.z, b.size, k, b.c, b.spin ? b.spin + b.t * 7 : 0); } this.bits = this.bits.filter((b) => b.t < b.life);

    for (const k in this.kinds) this.kinds[k].flush(); this.cast.flush(); this.marks.flush(); this.beams.flush(); this.sandals.flush(); this.glow.flush(); this.specks.flush();
    this.gl.info.reset(); this.gl.info.autoReset = false; this.gl.clear(); this.gl.render(this.scene, this.cam);
    if (strip) this.strip(strip); if (mug) this.mug(mug);
  }

  hero(sim, dt, R) {
    if (this.tub) this.bath(sim, dt); if (sim.grab) return;
    const { t } = this; const s = R / 0.8; this.sqv += (-this.sq * 190 - this.sqv * 13) * dt; this.sq = clamp(this.sq + this.sqv * dt, -0.3, 0.45); this.open = Math.max(0, this.open - dt * (this.burp ? 1.4 : 5)); if (this.open <= 0) this.burp = 0;
    const face = Math.PI / 2 - sim.h; // looks back over a shoulder, so the face is nearly always in view
    let back = -face; while (back > Math.PI) back -= 6.28319; while (back < -Math.PI) back += 6.28319; const look = clamp(back, -1.8, 1.8) * (this.open > 0.9 ? 0.6 : 1); this.look += (look - this.look) * Math.min(1, dt * 7);
    const blink = sim.safe > 0 && sim.by && Math.sin(t * 30) > 0.2 ? 0.55 : 0; const air = sim.flying; const k = air ? 1 - sim.air / sim.airs : 0; const zoomy = sim.zoom > 0;
    if (zoomy || sim.super) { this.rainbow.push([sim.x, sim.y + R * 0.7, sim.z]); if (this.rainbow.length > 16) this.rainbow.shift(); } else if (this.rainbow.length) this.rainbow.shift();
    this.rainbow.forEach(([x, y, z], i) => { const h = i * 0.35 + t * 5; this.cast.bead.add(x, y, z, 0, R * 0.95 * ((i + 1) / this.rainbow.length) * 0.75, { flash: 0.25, tint: [0.6 + 0.4 * Math.sin(h), 0.6 + 0.4 * Math.sin(h + 2.1), 0.6 + 0.4 * Math.sin(h + 4.2)] }); });
    this.cast.cat({ x: sim.x, y: sim.y + (this.tub && air ? 3.4 * (1 - k) ** 3 : 0), z: sim.z, face, look: this.look, s, fat: sim.p, t: t * (zoomy ? 1.5 : 1), run: sim.speedNow > 0.5 || sim.speedNow === undefined ? 1 : 0, open: Math.min(1.3, this.open), squash: this.sq, flash: zoomy ? 0.12 + 0.12 * Math.sin(t * 24) : blink, pitch: air ? mix(-0.45, 0.4, k) : 0, box: sim.box > 0 && (sim.box > 1 || Math.sin(t * 26) > -0.2), air, power: sim.power, clang: this.clang > 0 });
    const f = sim.zoom > 0 ? sim.zoom / sim.zoomFor : sim.fizz; if (f > 0.02) this.marks.add(sim.x, 0.06, sim.z, 0, R * 1.5, { a: zoomy ? 0.8 : 0.25 + f * 0.6, b: 3, tint: zoomy ? [1, 0.4, 0.9] : [1, 0.85, 0.25] });
    if (sim.milk > 0) this.marks.add(sim.x, 0.07, sim.z, 0, (R + 5) * (1 - ((t * 1.3) % 1) * 0.8), { a: 0.7 * ((t * 1.3) % 1), b: 3, tint: [1, 1, 1] });
    if (!air && sim.speedNow > 2 && this.rand() < dt * (zoomy ? 30 : 9)) this.puff(sim.x - Math.cos(sim.h) * R, sim.z - Math.sin(sim.h) * R, 1, 0.32 * s);
  }

  // Caught: Grandma holds the cat over a bath. How high it hangs is how close it is to getting away.
  catch_(sim) { this.tub = { x: sim.x, z: sim.z, t: 0, y: 3 }; this.shake = 1; this.puff(sim.x, sim.z, 26, 1); this.puff(sim.gran.x, sim.gran.z, 14, 1); this.rainbow = []; }
  drip(sim, n) { this.burst(sim.x, 1.4, sim.z, n, { colors: [[0.5, 0.85, 1], [1, 1, 1], [0.8, 0.95, 1]], spin: false, size: 0.3, speed: n > 9 ? 6 : 3.5, up: 1.6 }); }
  escape(sim) { this.tub.out = 0.001; this.shake = 1; this.drip(sim, 60); this.ring(sim.x, sim.z, 8, [0.5, 0.85, 1], 0.6); }
  bath(sim, dt) {
    const { t, cast, tub } = this; const g = sim.grab; tub.t += dt; const s = pop(tub.t * 3.5 + 0.2); const { x, z } = tub; const out = !g; if (out) tub.out += dt; const gone = out ? clamp((tub.out - 1.9) / 0.3) : 0; if (gone >= 1) { this.tub = null; return; }
    const k = s * (1 - gone); cast.get('tub', () => M.treat('tub'), 1).add(x, 0, z, 0, [k * 1.08, k * (1 + (g ? g.kick * 0.05 : 0)), k * 1.08]); this.marks.add(x, 0.07, z, 0, 3.4, { a: 0.7 * k, b: 0, tint: [0.45, 0.8, 1] });
    if (out) { cast.gran({ type: 'foot', x, y: -0.35 + Math.abs(Math.sin(t * 7)) * 0.2, z, face: Math.sin(t * 9) * 0.5, t, v: 1, s: 1.35 * k, armed: false }); for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; this.glow.add(x + Math.cos(a), 3.4, z + Math.sin(a) * 0.6, 1, 1, [1, 0.8, 0.2]); } if (this.rand() < dt * 30) this.drip(tub, 1); return; }
    tub.y += (0.55 + g.lift * 2.9 - tub.y) * Math.min(1, dt * 10); const wild = 0.35 + g.kick * 0.65; const R = sim.R / 0.8; const c = Math.min(1.25, R);
    cast.gran({ type: 'foot', x, y: 0.75, z: z - 1.9, face: 0, t: t * 0.4, v: 0.3, s: 1.75, wave: 0.62, armed: false });
    cast.cat({ x: x + Math.sin(t * 23) * 0.12 * wild, y: tub.y, z: z + 0.15, face: Math.sin(t * 11) * 0.45 * wild, s: c, fat: sim.p * 0.6, t: t * (1.3 + g.kick), run: 1, open: 0.45 + 0.6 * g.kick, squash: g.kick * 0.12, pitch: -0.55, roll: Math.sin(t * 19) * 0.32 * wild, power: sim.power });
  }

  hunters(sim, dt) {
    if (this.tub) return; const { t } = this; const g = sim.gran; const cast = this.cast; const wait = g.type !== 'foot' && g.wait > 0;
    if (!wait) {
      const y0 = g.type === 'heli' ? 3 + Math.sin(t * 2) * 0.25 : g.type === 'ufo' ? 4 + Math.sin(t * 2) * 0.25 : g.type === 'robot' ? g.lift || 0 : 0; const fl = g.fling > 0 ? Math.sin(g.fling * Math.PI) * 5 : 0; const dizzy = g.daze > 0;
      const s = { foot: 1.3, bike: 1.25, scooter: 1.35, engine: 1.2, heli: 1.25, robot: 1.05, ufo: 1.15 }[g.type]; const near = sim.shots.find((q) => q.t < 0.25 && q.type === 'sandal');
      cast.gran({ type: g.type, x: g.x, y: y0 + fl, z: g.z, face: Math.PI / 2 - g.h, t, v: dizzy ? 0 : 1, s, wave: near ? clamp(near.t / 0.2) : 0, spin: fl ? t * 14 : dizzy ? Math.sin(t * 8) * 0.5 : g.lost ? Math.sin(t * 3) * 1.2 : 0, armed: !near });
      if (dizzy) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; this.glow.add(g.x + Math.cos(a) * 0.9, y0 + fl + 3, g.z + Math.sin(a) * 0.6, 1, 1, [1, 0.8, 0.2]); }
      if (g.v > 3 && !fl && this.rand() < dt * 14 && !g.air) this.puff(g.x - Math.cos(g.h) * 1.1, g.z - Math.sin(g.h) * 1.1, 1, 0.45, [0.95, 0.9, 0.84]);
      if (g.mood === 'jet') { const c = Math.cos(g.jh); const n = Math.sin(g.jh); if (g.aim > 0) this.marks.add(g.x + c * 7.6, 0.07, g.z + n * 7.6, Math.PI / 2 - g.jh, [0.9 + sim.R * 0.2, 1, 6.5], { a: 0.85, b: 2, flash: 1 - g.aim / 0.95, tint: RED }); else for (let i = 0; i < 26; i++) { const d = 1.2 + ((i * 0.5 + t * 26) % 13); this.cast.bead.add(g.x + c * d + (this.rand() - 0.5) * 0.4, 2 - (d / 14) * 1.6 + this.rand() * 0.2, g.z + n * d + (this.rand() - 0.5) * 0.4, 0, 0.28 + d * 0.04, { tint: i % 3 ? AQUA : [1, 1, 1], flash: 0.1 }); } }
    }
    for (const f of sim.pals) {
      const face = Math.PI / 2 - f.h; const air = { drone: 1.6 + Math.sin(t * 5 + f.t) * 0.2, plane: 1.4 }[f.type] || 0; const fl = f.fling > 0 ? Math.sin(f.fling * 3.14) * 5 : 0; const aim = f.mood === 'aim'; const s = { dog: 1.15, vacuum: 1.15, broom: 1.15, drone: 1.3, plane: 1, comet: 1.3 }[f.type] * pop(f.n ? 1 : f.t * 4 + 0.1 + (f.mood === 'dash' ? 1 : 0));
      cast.get('pal' + f.type, () => M.pal(f.type), 6).add(f.x, air + fl + (f.type === 'dog' && !aim ? Math.abs(Math.sin(t * 13)) * 0.25 : 0), f.z, face + (fl ? t * 15 : 0), s, { step: t * (aim ? 0 : 14), flash: aim ? 0.2 + 0.2 * Math.sin(t * 28) : 0, pitch: aim ? 0.12 : 0 });
      if (aim) this.marks.add(f.x + Math.cos(f.h) * 9, 0.07, f.z + Math.sin(f.h) * 9, face, [f.r * 0.85, 1, 9], { a: 0.8, b: 2, flash: clamp(f.t / 0.95), tint: RED }); if (f.mood === 'dash' && this.rand() < dt * 40) this.puff(f.x, f.z, 1, 0.5);
    }
    for (const s of sim.shots) {
      const k = clamp(s.t / s.wait); const [x0, z0] = s.from || [s.x, s.z];
      if (s.type === 'beam') { const on = s.t > s.wait; this.marks.add(s.x, 0.07, s.z, 0, s.r, { a: 0.9, b: 1, flash: k, tint: on ? [0.3, 1, 0.5] : RED }); this.beams.add(s.x, 0, s.z, 0, [s.r * (on ? 1 : 0.4), 4.6, s.r * (on ? 1 : 0.4)], { a: on ? 1.3 : 0.4 }); continue; }
      if (!s.done) this.marks.add(s.x, 0.07, s.z, 0, s.r, { a: 0.95, b: 1, flash: k * k, tint: RED });
      if (s.type === 'stomp') continue; const top = s.type === 'water' ? 3 : 1.6; const e = s.done ? 1 : k; const x = mix(x0, s.x, e); const z = mix(z0, s.z, e); const y = s.done ? 0.12 : mix(top, 0.2, e) + Math.sin(e * Math.PI) * (s.type === 'water' ? 0.6 : 4.2);
      if (s.type === 'water') { if (!s.done) cast.bead.add(x, y, z, 0, 0.55 + 0.05 * Math.sin(t * 20), { tint: AQUA, flash: 0.15 }); } else this.sandals.add(x, y, z, s.done ? s.id : t * 13, s.r * 0.8 * (s.t > s.life - 0.15 ? 0.6 : 1), { pitch: s.done ? -Math.PI / 2 : t * 9 });
    }
  }

  snacks(sim) { const { t } = this; for (const o of sim.treats) { const y = 0.25 + Math.abs(Math.sin(t * 3)) * 0.35; const s = pop(o.t * 3) * 1.15 * (o.t > 11 && Math.sin(t * 20) > 0.3 ? 0.8 : 1); this.cast.get('t' + o.type, () => M.treat(o.type), 3).add(o.x, y, o.z, t * 1.6, s, {}); this.marks.add(o.x, 0.07, o.z, 0, 1.5 + 0.15 * Math.sin(t * 5), { a: 0.95, b: 3, tint: [1, 1, 1] }); this.glow.add(o.x, 1, o.z, 4.5, 0.45, [1, 0.85, 0.4]); } }

  powers(sim, dt) {
    const { t, cast } = this; this.clang = Math.max(0, this.clang - dt);
    for (const o of sim.picks) { const s = pop(o.t * 3) * 1.5; const y = 0.7 + Math.sin(t * 3 + o.x) * 0.18; cast.get('g' + o.type, () => M.gear(o.type), 3).add(o.x, y, o.z, Math.sin(t * 1.8 + o.x) * 0.5, s, { pitch: 0.15, tint: KITS[0] }); this.marks.add(o.x, 0.08, o.z, 0, 1.75 + 0.12 * Math.sin(t * 6), { a: 1, b: 3, tint: [0.45, 1, 0.75] }); this.marks.add(o.x, 0.07, o.z, 0, 1.7, { a: 0.55, b: 0, tint: [0.3, 0.9, 0.65] }); this.glow.add(o.x, 1.2, o.z, 6, 0.55, [0.4, 1, 0.75]); }
    for (const k of sim.kits) cast.get('gkitten', () => M.gear('kitten'), 4).add(k.x, Math.abs(Math.sin(t * 12 + k.n)) * 0.16, k.z, Math.PI / 2 - k.h, 0.95 + sim.R * 0.2, { step: t * 17 + k.n, tint: KITS[k.n % 3] });
    for (const c of sim.clouds) { const k = clamp(c.t / 2); this.marks.add(c.x, 0.08, c.z, 0, c.r * 1.35 * pop(c.t * 5), { a: 0.9 * (1 - k * k), b: 0, tint: [0.45, 0.8, 0.15] }); for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.7; const d = c.r * (0.25 + 0.7 * ((i * 0.37) % 1)) * pop(c.t * 4); this.specks.add(c.x + Math.cos(a) * d, 0.5 + (i % 3) * 0.35 + k * 0.8, c.z + Math.sin(a) * d, 1.5 + (i % 3) * 0.4, 0.62 * (1 - k), i % 2 ? [0.62, 0.86, 0.3] : [0.78, 0.94, 0.42]); } }
    const eye = 1.25 * (sim.R / 0.8); for (const z of this.zaps) { z.t += dt; const o = z.o; const y = sim.y + eye + 0.3; for (let i = 0; i < 16; i++) { const k = (i + 0.5) / 16; for (const side of [-0.2, 0.2]) cast.bead.add(mix(sim.x + side, o.x + side, k), mix(y, z.r * 0.5, k), mix(sim.z, o.z, k), 0, 0.13, { flash: 0.15, tint: [1, 0.12, 0.2] }); } this.glow.add(o.x, 0.8, o.z, 5, 0.8, [1, 0.4, 0.3]); } this.zaps = this.zaps.filter((z) => z.t < 0.22);
  }
  zap(o) { this.zaps.push({ o, r: o.meat, t: 0 }); this.burst(o.x, o.meat * 0.8, o.z, 16, { speed: 5, colors: [[1, 0.3, 0.25], [1, 0.85, 0.3], [0.35, 0.3, 0.35]], size: 0.24 }); this.ring(o.x, o.z, o.meat + 0.8, [1, 0.35, 0.3]); }

  still(fn, cam, look) { const c = this.cam2; c.position.set(...cam); c.lookAt(...look); c.updateMatrixWorld(); const keep = shared.uF.value.clone(); const far = shared.uFar.value; shared.uF.value.set(0, 0); shared.uFar.value = 1; shared.uLine.value = 0.02; const old = ['uSky', 'uLow', 'uSunC'].map((k) => shared[k].value.clone()); shared.uSky.value.set(0.82, 0.82, 0.86); shared.uLow.value.set(0.5, 0.44, 0.52); shared.uSunC.value.set(0.42, 0.36, 0.26); fn(this.cast2); this.cast2.flush(); this.gl.clearDepth(); this.gl.render(this.scene2, c); shared.uF.value.copy(keep); shared.uFar.value = far; shared.uLine.value = 0.05; ['uSky', 'uLow', 'uSunC'].forEach((k, i) => shared[k].value.copy(old[i])); }

  // A slanted strip across the picture with whoever just turned up. k runs 0 to 1.
  strip({ type, k, pal, power }) {
    const open = Math.min(clamp(k * 7), clamp((1 - k) * 7)); const u = this.card.material.uniforms; u.uMode.value = 0; u.uOpen.value = open; u.uA.value.set(...(power ? [0.12, 0.62, 0.45] : pal ? [0.2, 0.55, 0.95] : [0.95, 0.2, 0.3])); u.uB.value.set(...(power ? [0.25, 0.78, 0.52] : pal ? [0.3, 0.68, 1] : [1, 0.42, 0.25])); if (open < 0.6) { this.still(() => {}, [0, 1, 9], [0, 1, 0]); return; }
    const slide = (1 - pop(clamp(k * 5 - 0.4))) * 5 + (k > 0.85 ? (k - 0.85) * -40 : 0); const big = { foot: 1.35, bike: 1.3, scooter: 1.4, engine: 0.82, heli: 0.95, robot: 0.66, ufo: 0.95, bath: 1.15 }[type] || 1.5; const low = { heli: -0.9, engine: -0.35, robot: -1.5 }[type] || 0; const t = this.t * 3 + k * 6;
    if (power) { this.still((c) => { if (type === 'kitten') for (let i = 0; i < power.kitten; i++) c.get('gkitten', () => M.gear('kitten'), 4).add(0.45 - slide + i * 0.8, -1.2, 1, 0.2, 1, { tint: KITS[i], step: t * 2 }); c.cat({ x: -1.05 - slide, y: -0.35, z: 0, face: 0.55, look: -0.25, s: 0.72, fat: 0.3, t: t, run: 0, power, air: type === 'wings', open: Math.max(0, Math.sin(k * 9)) * 0.8 }); }, [0, 2.4, 11.5], [0, 0.72, 0]); return; }
    this.still((c) => { if (pal) c.get('pal' + type, () => M.pal(type)).add(-0.9 - slide, 0.35, 0, 0.5, 1.75, { step: t }); else c.gran({ type: type === 'bath' ? 'foot' : type, x: -1.05 - slide, y: low, z: 0, face: 0.5, t: this.t + k, s: big, armed: type !== 'bath' }); }, [0, 2.4, 11.5], [0, 0.72, 0]);
  }

  // The cat against the police chart, for the poster.
  mug({ fat, power = NONE }) { const u = this.card.material.uniforms; u.uMode.value = 1; u.uOpen.value = 1; u.uA.value.set(0.98, 0.93, 0.82); u.uB.value.set(0.9, 0.83, 0.72); const t = this.t; this.still((c) => c.cat({ x: 0, z: 0, face: 0.45 + Math.sin(t * 0.9) * 0.12, look: -0.4 - Math.sin(t * 0.9) * 0.08, s: Object.keys(power).length ? 0.62 : 0.78, fat: 0.1 + fat * 0.9, t, run: 0, open: Math.max(0, Math.sin(t * 1.3) - 0.72) * 3, squash: Math.sin(t * 2.5) * 0.02, power }), [0, 1.8, 9.4], [0, 0.28, 0]); }
}
