// The scene: puts what the rules say on screen, and adds limbs, faces, flying riders, dust and the camera.
import * as T from '../vendor/three.js';
import { CAST } from './cast.js';
import { buildLand, wavy } from './ground.js';
import { HATS, model } from './hats.js';
import { Kit, ball, cone, pill, rod } from './kit.js';
import { lookOf } from './look.js';
import * as M from './models.js';
import { randomizer } from './road.js';
import * as S from './shade.js';
import { ROOF } from './sim.js';

const { shared } = S; const FOV = 52;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const mix = (a, b, t) => a + (b - a) * t; const ease = (t) => t * t * (3 - 2 * t);
const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const m1 = new T.Matrix4(); const m2 = new T.Matrix4(); const m3 = new T.Matrix4(); const m4 = new T.Matrix4(); const q1 = new T.Quaternion(); const e1 = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3(); const v3 = new T.Vector3(); const v4 = new T.Vector3(); const v5 = new T.Vector3(); const v6 = new T.Vector3(); const v7 = new T.Vector3(); const UP = new T.Vector3(0, 1, 0);
const pose = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, out = m2) => out.compose(v1.set(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz)), v2.set(sx, sy, sz));
const NONE = {}; const m5 = new T.Matrix4(); const HEAD = 0.62; const SHOWN = 9;
export const CONFETTI = [[1, 0.35, 0.48], [1, 0.8, 0.25], [0.4, 0.8, 1], [0.6, 0.45, 1], [0.45, 0.88, 0.5]];

// Many copies of a model in one draw call, refilled every frame.
class Flock {
  constructor(scene, geo, max, { shade = false, line = true, material = null, order = 5 } = {}) {
    this.max = max; this.n = 0; this.geo = geo; const add = (m, o) => { const mesh = new T.InstancedMesh(geo, m, max); mesh.frustumCulled = false; mesh.renderOrder = o; scene.add(mesh); return mesh; };
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.t = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.a.setUsage(T.DynamicDrawUsage); this.t.setUsage(T.DynamicDrawUsage); geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t);
    this.mesh = add(material || Flock.toon, order); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.all = [this.mesh]; for (const [on, m, o] of [[shade, Flock.shadow, 3], [line, Flock.hull, order]]) if (on) { const x = add(m, o); x.instanceMatrix = this.mesh.instanceMatrix; this.all.push(x); }
  }
  put(m, tint, flash = 0, gold = 0) { if (this.n >= this.max) return; const i = this.n++; m.toArray(this.mesh.instanceMatrix.array, i * 16); this.a.setXYZW(i, flash, gold, 0, 0); if (tint) this.t.setXYZ(i, tint[0], tint[1], tint[2]); else this.t.setXYZ(i, 1, 1, 1); }
  paint(m, tint, a, b, c) { if (this.n >= this.max) return; const i = this.n; this.put(m, tint); this.a.setXYZW(i, a, b, c, 0); }
  flush() { for (const m of this.all) { m.count = this.n; m.visible = this.n > 0; } if (this.n) this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true; this.n = 0; }
  drop(scene) { for (const m of this.all) scene.remove(m); this.geo.dispose(); }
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
  move(root, length, want, dt, stiff = 14) {
    if (!this.p) this.p = new T.Vector3(root.x, root.y - length, root.z); const { p, v } = this; if (p.distanceToSquared(root) > 16) { p.set(root.x, root.y - length, root.z); v.set(0, 0, 0); } const ox = p.x; const oy = p.y; const oz = p.z;
    if (want) p.lerp(want, 1 - Math.exp(-dt * stiff)); else { v.multiplyScalar(Math.exp(-dt * 1.3)); v.y -= 22 * dt; p.addScaledVector(v, dt); }
    v7.subVectors(p, root); const d = v7.length() || 1; if (d > length) { v7.multiplyScalar(length / d); p.addVectors(root, v7); } if (dt > 0.001) { v.set((p.x - ox) / dt, (p.y - oy) / dt, (p.z - oz) / dt); if (v.lengthSq() > 900) v.setLength(30); }
  }
}

export class Stage {
  constructor(canvas) {
    const r = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', alpha: false })); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; this.scale = 0; this.quality(1);
    this.cam = new T.PerspectiveCamera(FOV, 720 / 1280, 0.5, 420); const s = (this.scene = new T.Scene()); Flock.toon = S.toon(); Flock.shadow = S.shadow(); Flock.hull = S.hull();
    const under = new T.PlaneGeometry(800, 800, 1, 1); under.rotateX(-Math.PI / 2); this.under = new T.Mesh(under, S.depths()); this.under.frustumCulled = false; this.under.renderOrder = 1; s.add(this.under); this.sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), S.sky()); this.sky.frustumCulled = false; this.sky.renderOrder = 0; s.add(this.sky); this.landMat = S.land();
    const part = (f, max, o) => { const k = new Kit(); f(k); return new Flock(s, k.done(), max, o); }; const T1 = { tint: 1 };
    this.seg = part((k) => k.add(pill(1, 1, 7), 0xffffff, { ...T1 }), 160, { shade: true }); this.knob = part((k) => k.add(ball(9, 7), 0xffffff, T1), 120, { shade: false });
    this.white = part((k) => k.add(ball(12, 9), 0xffffff, { size: [1, 1, 0.6] }), 60, { line: false }); this.pupil = part((k) => k.add(ball(8, 6), 0x1e1626, { size: [1, 1, 0.5], glow: 1 }).add(ball(6, 5), 0xffffff, { at: [-0.3, 0.35, 0.42], size: 0.3, glow: 1 }), 60, { line: false }); this.lid = part((k) => k.add(ball(10, 7), 0xffffff, { size: [1.08, 0.5, 0.72], ...T1 }), 20, { line: false });
    this.smile = part((k) => { k.add(new T.SphereGeometry(1, 12, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), 0x8a1c34, { size: [1, 0.9, 0.42], glow: 1 }).add(ball(8, 6), 0xff7a90, { at: [0, -0.55, 0.12], size: [0.55, 0.28, 0.34], glow: 1 }); }, 30, { line: false }); this.gasp = part((k) => k.add(ball(12, 9), 0x7a1428, { size: [0.8, 1.15, 0.4], glow: 1 }).add(ball(8, 6), 0xff7a90, { at: [0, -0.6, 0.16], size: [0.5, 0.35, 0.3], glow: 1 }), 30, { line: false });
    const flat = new T.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2); this.marks = new Flock(s, flat, 120, { material: S.mark(), line: false, order: 2 });
    this.cloth = part((k) => { k.add(new T.BoxGeometry(0.34, 0.46, 0.03), 0xffffff, T1); }, 8, { line: true }); this.finger = part((k) => k.add(cone(0.55, 0.7, 14), 0xffc92e, { at: [0, 0.35, 0], turn: [Math.PI, 0, 0], glow: 1 }).add(rod(0.22, 0.22, 0.7, 12), 0xffc92e, { at: [0, 1, 0], glow: 1 }), 12); this.hats = {}; this.shine = part((k) => k.add(ball(20, 16), 0xffffff), 1, { line: false });
    this.people = {}; this.kinds = {}; this.cars = {}; this.views = new Map(); this.glow = new Dots(s, 200, true); this.specks = new Dots(s, 900, false); this.bits = []; this.dolls = []; this.scrap = []; this.loose = []; this.drop = 1; this.rand = randomizer(5); this.t = 0; this.shake = 0; this.zoom = 1; this.cp = new T.Vector3(); this.cl = new T.Vector3(); this.snap = true; this.jolt = 0; this.jv = 0; this.wheel = new Flock(s, M.wheel().done(), 8, { shade: true }); this.orbit = 0; this.over = null; this.fov = FOV; this.lift = 0;
  }
  quality(k) { if (k === this.scale) return; this.scale = k; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); }
  person(id) { if (!this.people[id]) { const p = CAST[id](); this.people[id] = { ...p, bodyF: new Flock(this.scene, p.body.done(), 8, { shade: true }), headF: new Flock(this.scene, p.head.done(), 8, { shade: true }), sleeve: rgb(p.sleeve), hand: rgb(p.hand), trouser: rgb(p.trouser), shoe: rgb(p.shoe) }; } return this.people[id]; }
  kind(id) { return (this.kinds[id] ||= new Flock(this.scene, M.make(M.THING[id]), id === 'coin' ? 60 : 20, { shade: false })); }
  car(id) { if (!this.cars[id]) { const c = M.CAR[id]; this.cars[id] = { ...c, f: new Flock(this.scene, c.make().done(), 1, { shade: true }) }; } return this.cars[id]; }

  enter(sim) {
    const { road } = sim; this.sim = sim; const look = (this.look = lookOf(road.world.id, road.lap)); const set = (u, a) => u.value.set(a[0], a[1], a[2]); set(shared.uFog, look.fog); set(shared.uTop, look.top); set(shared.uSky, look.light.sky); set(shared.uLow, look.light.low); set(shared.uSunC, look.light.sun); const L = this.landMat.uniforms; L.uStyle.value = look.style; set(L.uRoad, look.road[0]); set(L.uRoad2, look.road[1]); set(L.uPaint, look.paint); const U = this.under.material.uniforms; U.uKind.value = look.below[0]; set(U.uA, look.below[1]); set(U.uB, look.below[2]); const Y = this.sky.material.uniforms; set(Y.uHill, look.hill); set(Y.uHill2, look.hill2); Y.uSkyKind.value = look.sky; this.gl.setClearColor(0x88aacc, 1);
    if (this.land) { this.scene.remove(this.land); this.land.geometry.dispose(); } this.land = new T.Mesh(buildLand(road, look), this.landMat); this.land.frustumCulled = false; this.land.renderOrder = 1.5; this.scene.add(this.land);
    for (const id of Object.keys(this.kinds)) { this.kinds[id].drop(this.scene); delete this.kinds[id]; } for (const f of Object.values(this.side || {})) f.drop(this.scene); this.side = {}; const defs = M.SIDE[road.world.id]; for (const k in defs) if (defs[k]) this.side[k] = new Flock(this.scene, M.make(defs[k]), k === 'far' ? 14 : k === 'post' ? 90 : 60, { line: k !== 'far' }); if (this.sight) this.sight.drop(this.scene); this.sight = new Flock(this.scene, M.make(M.SIGHT[road.world.id]), 1, { line: true });
    this.scenery(road); for (const g of road.gates) { this.person(g.left); this.person(g.right); } for (const o of road.items) if (M.THING[o.type]) this.kind(o.type); this.fresh();
  }
  fresh() { this.bits = []; this.dolls = []; this.scrap = []; this.loose = []; this.drop = 1; this.views.clear(); this.snap = true; this.over = null; this.orbit = 0; this.shake = 0; this.party = 0; this.lift = 0; }
  scenery(road) {
    const list = (this.props = []); const r = randomizer(road.trip + 99); const p = {}; const [left, right] = road.world.sides; const defs = this.side;
    for (let s = -70; s < road.end + 200; s += 3) for (const d of [-1, 1]) {
      const kind = d < 0 ? left : right; if (road.inGap(s)) continue; const put = (type, out, y, scale, turn = r() * 6.28) => { road.at(s, 0, p); let x = p.w + out; if (p.k * d > 0.004) x = Math.min(x, 0.78 / Math.abs(p.k)); road.at(s, d * x, p); list.push({ s, type, x: p.x, y: p.y + y, z: p.z, scale, turn, a: p.a }); };
      const n = r(); if (kind !== 'wall' && defs.post && (kind === 'rail' ? s % 3 === 0 : s % 6 === 0)) put('post', 0.72, 0, 1, 'road');
      if (kind === 'flat') { if (defs.near && n < 0.3) put('near', 2 + r() * 2.5, 0, 0.8 + r() * 0.5, road.world.id === 'hills' ? 'side' : undefined); else if (defs.tall && n < 0.62) put('tall', 6 + r() * 12, 0, 0.9 + r() * 0.8); else if (defs.far && n < 0.64 && s > 20) put('far', 18 + r() * 14, 0, 1.2 + r() * 0.6); }
      if (kind === 'wall') { if (defs.near && n < 0.16) put('near', 0.9, 0, 0.6 + r() * 0.3); else if (defs.tall && n < 0.42) put('tall', 7 + r() * 5, 12.5, 1 + r() * 0.9); }
      if ((kind === 'drop' || kind === 'rail') && defs.far && n > 0.93) put('far', road.world.id === 'city' ? 16 + r() * 34 : 17 + r() * 34, road.world.id === 'sea' ? 0 : -4 - r() * 9 + (road.world.id === 'city' ? 2 : 0), 1 + r() * 0.8);
    }
  }

  spot(x, y, z) { v1.set(x, y, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280, v1.z]; }
  spotOn(s, x, y = 1) { const p = this.sim.road.at(s, x, (this.p9 ||= {})); return this.spot(p.x, p.y + y, p.z); }
  // Where a touch meets the road: metres along and metres to the right
  ground(px, py) { const o = this.cam.position; v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(o).normalize(); let best = [this.sim.s, 0]; let near = 1e9; const p = {}; for (let s = this.sim.s - 8; s < this.sim.s + 90; s += 0.5) { this.sim.road.at(s, 0, p); const t = (p.y - o.y) / v1.y; if (t < 0) continue; const x = o.x + v1.x * t - p.x; const z = o.z + v1.z * t - p.z; const along = x * Math.sin(p.a) - z * Math.cos(p.a); if (Math.abs(along) < near) { near = Math.abs(along); best = [s, x * Math.cos(p.a) + z * Math.sin(p.a)]; } } return best; }

  // ---- bits in the air. shape: 0 scrap, 1 puff, 2 drop, 3 ring, 4 star
  bit(b) { if (this.bits.length < 700) this.bits.push({ t: 0, drop: 14, drag: 1, spin: 0, shape: 1, life: 0.7, size: 0.2, grow: 0, soft: 1, ...b }); }
  burst(x, y, z, n, { speed = 5, colors = [[1, 1, 1]], size = 0.2, life = 0.8, shape = 0, up = 1, drop = 14, drag = 1, vx = 0, vz = 0, vy = 0, grow = 0, soft = 1 } = NONE) { for (let i = 0; i < n; i++) { const a = this.rand() * 6.283; const s = speed * (0.3 + this.rand() * 0.9); this.bit({ x, y, z, vx: Math.cos(a) * s + vx, vz: Math.sin(a) * s + vz, vy: speed * up * (0.4 + this.rand() * 0.8) + vy, c: colors[Math.floor(this.rand() * colors.length)], size: size * (0.6 + this.rand() * 0.8), life: life * (0.7 + this.rand() * 0.6), spin: this.rand() * 6 + 0.1, shape, drop, drag, grow, soft }); } }
  at(s, x, y = 0) { const p = this.sim.road.at(s, x); return [p.x, p.y + y, p.z]; }
  along(v) { const { a } = this.sim.r_ || this.sim.road.at(this.sim.s); return { vx: Math.sin(a) * v, vz: -Math.cos(a) * v }; }
  boom(o, n = 26, more = {}) { const [x, y, z] = this.at(o.s, o.x, 0.8 + (o.y || 0)); this.burst(x, y, z, n, { speed: 7, size: 0.34, ...this.along(this.sim.v * 0.7), ...more }); }
  // Something struck by the car tumbles away
  fling(o, hard = 1) { const f = this.kinds[o.type]; if (!f) return; const p = this.sim.road.at(o.s, o.x); const a = p.a; const side = Math.sign(o.x - this.sim.x) || 1; const v = this.sim.v * 1.25; this.scrap.push({ f, x: p.x, y: p.y + 0.6 + (o.y || 0), z: p.z, vx: Math.sin(a) * v + Math.cos(a) * side * 6 * hard, vz: -Math.cos(a) * v + Math.sin(a) * side * 6 * hard, vy: 9 + this.rand() * 5 * hard, a: -a, sx: this.rand() * 9, sz: this.rand() * 9 - 4, t: 0 }); }
  // A rider in the air, who will open a parachute
  doll(id, x, y, z, vx, vy, vz) { this.dolls.push({ id, x, y, z, vx, vy, vz, t: 0, rx: 0, rz: 0, ry: 0, sx: 5 + this.rand() * 4, sz: (this.rand() - 0.5) * 9, key: {} }); return this.dolls[this.dolls.length - 1]; }
  toss(id, u, h, side) { const { sim } = this; const p = sim.road.at(sim.s, sim.x + u); const a = p.a; const v = sim.v * 0.6; const w = (side || (this.rand() < 0.5 ? -1 : 1)) * (5 + this.rand() * 3); this.doll(id, p.x, sim.y + this.roof + h, p.z, Math.sin(a) * v + Math.cos(a) * w, 10 + this.rand() * 3, -Math.cos(a) * v + Math.sin(a) * w); }

  // ---- drawing
  draw(sim, dt, { hurry = 1, idle = false, edit = null } = NONE) {
    this.sim = sim; this.t += dt; shared.uTime.value = this.t; const { road } = sim; const r = road.at(sim.s, sim.x, (this.r = this.r || {})); this.roof = M.CAR[sim.carId].roof;
    this.sky.position.copy(this.cam.position); this.under.position.set(this.cam.position.x, r.y - 37, this.cam.position.z); const gap = road.inGap(sim.s); shared.uAt.value.set(r.x, r.y, r.z); shared.uUp.value.set(-Math.sin(r.a) * r.slope, 1, Math.cos(r.a) * r.slope).normalize(); shared.uShade.value = gap ? 0 : 0.3;
    this.vehicle(sim, r, dt); this.tower(sim, r, dt, idle); this.items(sim, dt); if (!edit) { this.gates(sim, dt); this.wished(sim); } this.flyers(dt); this.beside(sim); this.zones(sim, dt);
    if (edit) { const p = road.at(edit.s, edit.x); this.marks.paint(pose(p.x, p.y + 0.1, p.z, 0, 0, 0, 1.8), [1, 1, 1], 0.9, 1, 0.84); }
    this.air(dt); this.camera(sim, r, dt, hurry, idle, edit);
    for (const g of [this.people, this.cars]) for (const p of Object.values(g)) { if (p.f) p.f.flush(); else { p.bodyF.flush(); p.headF.flush(); } } for (const f of Object.values(this.kinds)) f.flush(); for (const f of Object.values(this.side)) f.flush(); for (const f of [this.seg, this.knob, this.white, this.pupil, this.lid, this.smile, this.gasp, this.marks, this.cloth, this.wheel, this.sight, this.shine, this.finger]) f.flush(); for (const f of Object.values(this.hats)) f.flush(); this.glow.flush(); this.specks.flush(); if (!this.quiet) this.gl.render(this.scene, this.cam);
  }

  vehicle(sim, r, dt) {
    const c = this.car(sim.carId); const turbo = sim.turbo > 0; const air = sim.y > r.y + 0.15; this.jv += (-120 * this.jolt - 11 * this.jv) * dt; this.jolt = clamp(this.jolt + this.jv * dt, -0.3, 0.3);
    const steer = clamp(sim.vx / Math.max(6, sim.v), -0.6, 0.6); const pitch = air ? clamp(sim.vy * 0.035, -0.35, 0.4) : Math.atan(r.slope); this.pitch = mix(this.pitch || 0, pitch, clamp(dt * 9)); this.yaw = mix(this.yaw || 0, steer, clamp(dt * 12)); const tip = sim.teeter * 0.42 * Math.sign(sim.x) + (sim.over_ && sim.why === 'edge' ? sim.spin : 0); this.roll = mix(this.roll || 0, clamp(sim.ax * 0.007, -0.16, 0.16), clamp(dt * 10));
    const shiver = sim.go && !sim.done ? Math.sin(this.t * 47) * 0.012 : Math.sin(this.t * 31) * 0.008; const bob = this.jolt + shiver + (sim.rub ? Math.sin(this.t * 60) * 0.04 : 0); pose(r.x, sim.y + Math.max(0, bob * 0.3), r.z, this.pitch, -r.a - this.yaw * 0.8, -tip - this.roll, 1, 1, 1, m1); this.carM = this.carM || new T.Matrix4(); this.carM.copy(m1);
    const sq = 1 - this.jolt * 0.5; m3.copy(m1).multiply(pose(0, bob * 0.5, 0, 0, 0, 0, 1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))); c.f.put(m3, null, turbo ? 0.12 + 0.1 * Math.sin(this.t * 30) : sim.safe > 0.1 && sim.hits && sim.go ? 0.25 * (Math.sin(this.t * 34) > 0 ? 1 : 0) : 0, turbo ? 0.65 : 0);
    this.turn = (this.turn || 0) + sim.v * dt; for (const [x, y, z, rad] of c.wheels) for (const d of [-1, 1]) { m3.copy(m1).multiply(pose(d * x, y, z, -(this.turn / rad) % 6.283, z < 0 ? -this.yaw * 0.9 : 0, 0, rad * (rad > 0.5 ? 0.9 : 0.75), rad, rad)); this.wheel.put(m3, null, 0, turbo ? 0.65 : 0); }
    if (sim.go && !air && !sim.over_ && this.rand() < 0.5 && !this.quiet) { const s = this.rand() < 0.5 ? -1 : 1; v3.set(s * 0.8, 0.15, 1.5).applyMatrix4(m1); const slide = Math.abs(sim.vx) > 4 || sim.grip < 0.5; const dust = this.look.style === 3 ? [1, 1, 1] : this.look.land[2]; this.bit({ x: v3.x, y: v3.y, z: v3.z, vx: (this.rand() - 0.5) * 2, vz: (this.rand() - 0.5) * 2, vy: 1 + this.rand(), c: slide ? [1, 1, 1] : dust, size: slide ? 0.55 : 0.3, soft: 0.6, life: 0.45, drop: -1, grow: 2 }); }
    if (turbo && !this.quiet) for (let i = 0; i < 3; i++) { v3.set((this.rand() - 0.5) * 1.5, 0.5 + this.rand() * 0.6, 1.7).applyMatrix4(m1); this.bit({ x: v3.x, y: v3.y, z: v3.z, vx: (this.rand() - 0.5) * 3, vz: (this.rand() - 0.5) * 3, vy: this.rand() * 2, c: [[1, 0.85, 0.3], [1, 0.5, 0.2], [1, 1, 0.8]][i], size: 0.7, life: 0.4, drop: -3, grow: -1, shape: i === 1 ? 4 : 1, spin: 1 }); }
  }

  view(key) { let v = this.views.get(key); if (!v) { v = { limbs: [new Limb(), new Limb(), new Limb(), new Limb()], hx: 0, hv: 0, hz: 0, hw: 0, px: 0, py: 0, seed: this.rand() * 9, seen: 0 }; this.views.set(key, v); } v.seen = this.t; return v; }
  // One rider. m places the seat; mood: 0 calm, 1 terrified, 2 thrilled
  rider(id, m, key, dt, { mood = 0, above = false, push = 0, gold = 0, flash = 0, hold = null, wave = false, size = 1 } = NONE) {
    const p = this.person(id); const v = this.view(key); const t = this.t + v.seed; p.bodyF.put(m, null, flash, gold);
    v.hv += (-70 * v.hx - 5 * v.hv - push * 1.4) * dt; v.hx = clamp(v.hx + v.hv * dt, -0.6, 0.6); v.hw += (-60 * v.hz - 5 * v.hw + (mood === 1 ? Math.sin(t * 19) * 14 : 0)) * dt; v.hz = clamp(v.hz + v.hw * dt, -0.4, 0.4); v.px += (clamp(-push * 0.05 + (mood ? 0 : Math.sin(t * 0.7) * 0.4), -1, 1) - v.px) * clamp(dt * 9); v.py += ((mood === 1 ? -0.4 : mood === 2 ? 0.5 : Math.cos(t * 0.9) * 0.2) - v.py) * clamp(dt * 7);
    m4.copy(m).multiply(pose(p.neck[0], p.neck[1], p.neck[2], v.hz + (p.sleepy && !mood ? 0.22 + Math.sin(t * 1.4) * 0.08 : 0), 0, v.hx + (mood === 2 ? Math.sin(t * 11) * 0.18 : 0))); p.headF.put(m4, null, flash, gold);
    const [ex, ey, ez, er] = p.eyes; const shut = Math.sin(t * 1.7) > 0.985 || (p.sleepy && !mood); const big = mood === 1 ? 1.32 : mood === 2 ? 1.12 : 1; for (const d of [-1, 1]) { m3.copy(m4).multiply(pose(d * ex, ey, ez, 0, d * 0.25, 0, er * big, er * big * (shut ? 0.16 : 1), er * big)); this.white.put(m3); if (!shut) { m3.copy(m4).multiply(pose(d * ex + v.px * er * 0.42 + d * er * 0.1, ey + v.py * er * 0.42, ez + er * 0.45, 0, d * 0.25, 0, er * (mood === 1 ? 0.42 : 0.6))); this.pupil.put(m3); } }
    if (p.mouth) { const [mx, my, mz, mw] = p.mouth; const s = mw * (mood ? 1.35 : 1); m3.copy(m4).multiply(pose(mx, my - (mood === 1 ? 0.03 : 0), mz, 0, 0, 0, s, s * (mood === 1 ? 1 + Math.sin(t * 26) * 0.14 : 1), s)); (mood === 1 ? this.gasp : this.smile).put(m3); }
    const thick = p.thick * size; for (let i = 0; i < 4; i++) {
      const arm = i < 2; const d = i % 2 ? 1 : -1; const at = arm ? p.arms[i] : p.legs[i - 2]; const len = (arm ? p.arm : p.leg) * size; v4.set(at[0], at[1], at[2]).applyMatrix4(m); let want = null; let stiff = 14;
      if (arm) { if (hold && i === 0) { want = v5.copy(hold); stiff = 40; } else if (mood === 1) want = v5.set(d * (0.75 + 0.3 * Math.sin(t * 23 + i * 2)), at[1] + 0.35 + 0.5 * Math.sin(t * 27 + i * 3), at[2] + 0.3 * Math.cos(t * 21 + i)).applyMatrix4(m); else if (mood === 2 || wave) want = v5.set(d * (0.5 + 0.18 * Math.sin(t * 9 + i * 1.5)), at[1] + 0.7, at[2] + 0.1).applyMatrix4(m); else if (above) want = v5.set(d * 0.5, at[1] + 0.62, 0.12).applyMatrix4(m); else if (id === 'grandma') want = v5.set(d * 0.62, 0.86, 0.5).applyMatrix4(m); if (p.up && i === 1) { want = v5.set(0.5, at[1] + 0.7, 0.1).applyMatrix4(m); } }
      const l = v.limbs[i]; l.move(v4, len, want, dt, stiff); const gap = len - v4.distanceTo(l.p); v5.addVectors(v4, l.p).multiplyScalar(0.5); if (gap > 0.02) { v6.set(d * (arm ? 1 : 0.5), arm ? -0.4 : 0.3, arm ? 0 : 0.7).transformDirection(m); v5.addScaledVector(v6, Math.min(0.3, gap * 0.8)); }
      const c = arm ? p.sleeve : p.trouser; this.bone(v4, v5, thick, c, flash, gold); this.bone(v5, l.p, thick * 0.92, c, flash, gold); m3.compose(l.p, q1.identity(), v2.setScalar(thick * (arm ? 1.3 : 1.5))); this.knob.put(m3, arm ? p.hand : p.shoe, flash, gold);
      if (p.up && i === 1) { ['b0', 'b1', 'b2'].forEach((_, n) => { v6.set(l.p.x + Math.sin(t * 2 + n * 2) * 0.35 + (n - 1) * 0.5, l.p.y + 1.35 + (n % 2) * 0.35, l.p.z + Math.cos(t * 1.7 + n) * 0.3); this.bone(l.p, v6, 0.015, [1, 1, 1], 0, 0); m3.compose(v6, q1.identity(), v2.set(0.4, 0.48, 0.4)); this.knob.put(m3, CONFETTI[n], 0, gold); }); }
      if (p.bar && i === 1) { v6.addVectors(v.limbs[0].p, v.limbs[1].p).multiplyScalar(0.5); }
    }
    return m4;
  }
  bone(a, b, r, c, flash, gold) { v7.subVectors(b, a); const l = v7.length(); if (l < 1e-3) return; q1.setFromUnitVectors(UP, v7.divideScalar(l)); m3.compose(v1.addVectors(a, b).multiplyScalar(0.5), q1, v2.set(r, l / 2.4, r)); this.seg.put(m3, c, flash, gold); }

  tower(sim, r, dt, idle) {
    if (sim.over_ && this.over) return; const st = sim.stack; const turbo = sim.turbo > 0; const gold = turbo ? 0.35 : 0; let y = this.roof; let prev = null; const yaw = -r.a - this.yaw * 0.4; const cos = Math.cos(-yaw); const sin = Math.sin(-yaw); const danger = sim.go && !sim.done && sim.lean > 0.66; const party = sim.done || this.party > 0; const push = sim.ax; const lift = this.roll * 0.4 + sim.teeter * 0.3 * Math.sign(sim.x);
    this.head = this.head || new T.Vector3();
    st.forEach((p, i) => {
      const up = st[i + 1]; const u = (prev ? prev.u : 0); const w = prev ? prev.w : 0; const nu = p.u; const h = p.h + p.g; const hop = party ? Math.abs(Math.sin(this.t * 7 + i * 0.8)) * 0.16 : 0; y += Math.max(-0.2, p.g) * 0.6 + hop; const tilt = clamp((nu - u) / h, -0.8, 0.8); const back = clamp((p.w - w) / h, -0.5, 0.5); const px = u * 0.55 + nu * 0.45 + lift * (y - this.roof) * 0.25; const pz = -(w * 0.55 + p.w * 0.45); const sq = clamp(1 + p.g * 0.35, 0.75, 1.25);
      let X = r.x + cos * px - sin * pz; let Y = sim.y + y + this.jolt * 0.3; let Z = r.z + sin * px + cos * pz; let spin = 0; let face = yaw;
      if (p.sit < 1) { const t = p.sit; const from = p.from; const f = sim.road.at(sim.s - (from.back || 0) * (1 - t) + (from.back ? 0 : 1.5 * (1 - t)), 0, (this.pf ||= {})); const fx = f.x + Math.cos(f.a) * from.x; const fz = f.z + Math.sin(f.a) * from.x; X = mix(fx, X, ease(t)); Z = mix(fz, Z, ease(t)); Y = mix(f.y + from.y, Y, t) + Math.sin(t * Math.PI) * 3.2; spin = -(1 - t) * 6.283; }
      pose(X, Y, Z, -back + spin, face, -tilt, 1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq), m1); const last = i === st.length - 1; const id = p.id; const mood = party || turbo ? 2 : danger && (last || i >= st.length - 2) ? 1 : 0; const head = this.rider(id, m1, p, dt, { mood: sim.over_ ? 1 : mood, above: !!up, push: push * (0.6 + i * 0.1), gold, wave: idle && last }); if (id === 'grandma') { this.head.setFromMatrixPosition(head); this.worn(sim, head, p, dt, idle ? 2 : SHOWN); }
      y += p.h - (hop > 0 ? 0 : 0); prev = p;
    });
    this.top = y;
    if (sim.mode === 'tow' && !sim.over_) this.towed(sim, dt);
  }
  hat(id) { return (this.hats[id] ||= new Flock(this.scene, model(id), 12)); }
  // The hats on her head: a tower of its own that whips about on every bend. Only the newest are drawn, the oldest at the bottom.
  worn(sim, head, key, dt, most = SHOWN) {
    const list = [...(sim.base ? [sim.base] : []), ...sim.hats].slice(-most); this.brim = 0; if (!list.length) return; this.drop = Math.min(1, this.drop + dt / 0.38); const v = this.view(key); v.hatv = (v.hatv || 0) + (-55 * (v.hat || 0) - 4.5 * (v.hatv || 0) - clamp(sim.ax, -22, 22) * 0.16) * dt; v.hat = clamp((v.hat || 0) + v.hatv * dt, -0.16, 0.16);
    m5.copy(head).multiply(pose(0, HEAD, -0.02)); list.forEach((id, i) => { const last = i === list.length - 1; const t = last ? this.drop : 1; const squash = last || i === list.length - 2 ? Math.sin(Math.min(1, this.drop) * Math.PI) * 0.12 : 0; m1.copy(m5).multiply(pose(0, (1 - t * t) * 5, 0, 0, Math.sin(i * 2.3) * 0.5 + (1 - t) * 9, 0, 1.12 + squash, 1.12 - squash, 1.12 + squash)); this.hat(id).put(m1); m5.multiply(pose(0, HATS[id].h * 1.12, 0, 0, 0, v.hat + Math.sin(this.t * 3 + i) * 0.012)); this.brim += HATS[id].h * 1.12; });
  }
  // She has let go: every hat goes its own way
  scatter(sim) { [...(sim.base ? [sim.base] : []), ...sim.hats].slice(-SHOWN).forEach((id, i) => { const a = this.rand() * 6.283; const f = this.along(sim.v * 0.5); this.loose.push({ id, x: this.head.x, y: this.head.y + 0.6 + i * 0.35, z: this.head.z, vx: f.vx + Math.cos(a) * (2 + this.rand() * 4), vz: f.vz + Math.sin(a) * (2 + this.rand() * 4), vy: 7 + i * 1.1 + this.rand() * 3, sx: this.rand() * 8 - 4, sz: this.rand() * 8 - 4, t: 0 }); }); }
  // Points at what she wants
  wished(sim) { const w = sim.whim; if (!w || sim.over_) return; let n = 0; const p = (this.pw ||= {}); for (const o of w.at) { if (o.hit || o.got || o.s < sim.s - 1 || n >= (w.kind === 'coins' ? 9 : 4)) continue; if (w.kind === 'coins' && n % 3) { n++; continue; } n++; sim.road.at(o.s, o.x, p); const up = o.up || { cow: 2.4, jump: 1.9, near: 2.8, edge: 0.6, coins: 1.6 }[w.kind] || 1.8; const near = clamp((o.s - sim.s) / 14, 0.35, 1); this.finger.put(pose(p.x, p.y + up + (o.y || 0) + Math.abs(Math.sin(this.t * 7)) * 0.5, p.z, 0, -p.a + this.t * 3, 0, 1.15 * near)); if (w.kind !== 'coins') this.marks.paint(pose(p.x, p.y + 0.09, p.z, Math.atan(p.slope), -p.a, 0, 1.7 + Math.sin(this.t * 7) * 0.2), [1, 0.8, 0.2], 0.9, 2, 0.85); } }
  // A sheet with one small picture of each hat, for the page that shows them all
  sheet(ids, cols, size) {
    const rows = Math.ceil(ids.length / cols); const scene = new T.Scene(); const cam = new T.PerspectiveCamera(16, 1, 0.5, 60); const out = document.createElement('canvas'); out.width = cols * size; out.height = rows * size; const x = out.getContext('2d'); const c = this.gl.domElement; const k = Math.min(c.width, c.height); shared.uAt.value.set(0, -99, 0); const shade = shared.uShade.value; shared.uShade.value = 0; this.gl.setClearColor(0xfff6dc, 1);
    ids.forEach((id, i) => { const f = new Flock(scene, model(id), 1); f.put(pose(0, 0, 0, 0, 0.45, 0)); f.flush(); cam.aspect = c.width / c.height; cam.position.set(0, 1.35, 5.6); cam.lookAt(0, HATS[id].h * 0.62, 0); cam.fov = 16 * (c.height / k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.gl.render(scene, cam); x.drawImage(c, (c.width - k) / 2, (c.height - k) / 2, k, k, (i % cols) * size, Math.floor(i / cols) * size, size, size); f.drop(scene); });
    shared.uShade.value = shade; this.gl.setClearColor(0x88aacc, 1); return out;
  }
  towed(sim, dt) {
    const w = sim.tow; const p = sim.road.at(sim.s - w.back, w.x, (this.p7 ||= {})); const gap = sim.road.inGap(sim.s - w.back); const y = Math.max(p.y, gap ? sim.y - 0.4 : -1e9) + w.y; const out = clamp((w.x - sim.x) * 0.3, -0.7, 0.7); pose(p.x, y + 0.12 + Math.abs(Math.sin(this.t * 21)) * 0.05, p.z, 0.16, -p.a + out * 0.6 + Math.sin(this.t * 2.4) * 0.25, out * 0.7, 1, 1, 1, m1); this.kind('tray').put(m1); m1.multiply(pose(0, 0.06, 0));
    v3.set(0, 1.0, 1.75).applyMatrix4(this.carM); const g = v3.clone(); const mid = new T.Vector3(p.x - Math.sin(-p.a) * 0.2, y + 1.25, p.z); mid.lerp(g, 0.09); const head = this.rider('grandma', m1, sim.top, dt, { mood: w.hold < 0.5 || Math.abs(w.x - sim.x) > 2.6 ? 1 : 2, hold: mid, push: w.vx }); this.head.setFromMatrixPosition(head); this.worn(sim, head, sim.top, dt);
    const n = 7; const a = new T.Vector3().copy(g); const b = new T.Vector3(); for (let i = 1; i <= n; i++) { const t = i / n; b.lerpVectors(g, mid, t); b.y += -Math.sin(t * Math.PI) * 0.35 + Math.sin(this.t * 24 + i) * 0.03; this.bone(a, b, 0.045, [1, 0.96, 0.85], 0, 0); if (i > 1 && i < n) { m3.compose(v1.set(b.x, b.y - 0.24, b.z), q1.setFromEuler(e1.set(Math.sin(this.t * 13 + i) * 0.7 + 0.5, -p.a + 1.57, 0)), v2.set(1, i % 2 ? 1 : 0.7, 1)); this.cloth.put(m3, CONFETTI[i % 5]); } a.copy(b); }
    if (!this.quiet && w.y < 0.1 && this.rand() < 0.8) this.bit({ x: p.x + (this.rand() - 0.5), y: y + 0.1, z: p.z, vx: (this.rand() - 0.5) * 4, vz: (this.rand() - 0.5) * 4, vy: 1 + this.rand() * 2, c: this.rand() < 0.4 ? [1, 0.8, 0.3] : [1, 1, 1], size: 0.35, soft: 0.8, life: 0.4, drop: 4, grow: 1 });
  }

  items(sim, dt) {
    const { road, s } = sim; const p = (this.pi ||= {}); for (const o of road.items) {
      if (o.s < s - 24) continue; if (o.s > s + 190) { if (o.s > s + 260) break; continue; } if (o.hit) continue; const f = this.kinds[o.type]; const st = o.type; road.at(o.s, o.x, p); let y = p.y; let rx = Math.atan(p.slope); let ry = -p.a; let rz = 0; let k = 1; const wide = o.wide;
      if (o.drop) { if (o.fell === undefined || o.fell < 0.95) { if (o.fell !== undefined || o.s < s + 60) { const g = o.fell === undefined ? 0.15 : clamp(o.fell / 0.95); this.marks.paint(pose(p.x, p.y + 0.08, p.z, rx, -p.a, 0, 1.3 + (1 - g) * 0.9), [1, 0.25, 0.2], o.fell === undefined ? 0.4 : 0.85, 2, g); } if (o.fell === undefined) continue; } y += o.y + (o.down ? 0.6 : 0.6); if (st === 'hay' || st === 'balloons') y -= 0.6; if (st === 'donut' && o.down) y -= 0.3; rx = o.down ? 0 : o.fell * 7; }
      else if (o.sweep) { ry += o.dir < 0 ? Math.PI : 0; if (st === 'taxi' || st === 'horse') ry += Math.PI / 2; if (st === 'tumble' || st === 'snowball' || st === 'boulder') { rz = -(o.x || 0) * 1.1 * (o.dir < 0 ? -1 : 1); y += 0.9; } else y += Math.abs(Math.sin((o.roll || 0) * 2.4)) * (st === 'raptor' || st === 'horse' ? 0.4 : 0.12); if (Math.abs(o.x) > 9.4) continue; }
      else if (o.go) { y += Math.abs(Math.sin(this.t * 14 + o.s)) * 0.06; if (st === 'plane') y += 0.5 + Math.sin(this.t * 3) * 0.15; if (st === 'horse' || st === 'trike' || st === 'crab') y += Math.abs(Math.sin(this.t * 7)) * 0.3; }
      else if (o.arc) { y += o.y; ry += o.dir < 0 ? Math.PI : 0; const t = clamp((o.x * o.dir + 16) / 32); rz = (0.5 - t) * 1.5 * (1); if (!o.off) continue; if (!this.quiet) this.burst(p.x, y, p.z, 2, { speed: 3, colors: [[0.75, 0.93, 1], [1, 1, 1]], size: 0.6, shape: 2 }); }
      else if (st === 'hoop') { y += 8.6; rx = 0; } else if (st === 'cow') { ry += o.walk > 0 ? 0.9 : -0.9; }
      if (st === 'cow') { pose(p.x, p.y + 0.5 + Math.abs(Math.sin(this.t * 5 + o.s)) * 0.12, p.z, 0, ry, 0, 1.05, 1.05, 1.05, m1); this.rider('cow', m1, o, dt, { push: 0, mood: s > o.s - 9 ? 1 : 0 }); this.blob(p, 1.1); continue; }
      if (!f) continue; if (st === 'bouncer') { const b = o.usedAt ? this.t - (o.seen || (o.seen = this.t)) : 9; k = 1; pose(p.x, y, p.z, rx, ry, 0, wide ? 2.6 : 1, b < 0.6 ? 1 + Math.sin(b * 22) * 0.4 * (1 - b / 0.6) : 1, 1); f.put(m2); continue; }
      if (st === 'ramp') { pose(p.x, y, p.z, rx, ry, 0, wide ? 3.1 : 1, o.huge ? 1.9 : o.big ? 1.35 : 1, 1); f.put(m2); continue; }
      if (st === 'geyser') { f.put(pose(p.x, y, p.z, rx, ry, 0, 1)); if (o.warn && !this.quiet && this.rand() < 0.5) this.bit({ x: p.x, y: y + 0.3, z: p.z, vx: (this.rand() - 0.5) * 2, vz: (this.rand() - 0.5) * 2, vy: 3, c: [1, 1, 1], size: 0.4, soft: 0.7, life: 0.5 }); if (o.blow > 0.2) for (let i = 0; i < 9; i++) this.specks.add(p.x + Math.sin(i * 2.4 + this.t * 9) * 0.22 * (1 + i * 0.12), y + i * 0.62 * o.blow + 0.2, p.z + Math.cos(i * 2.4) * 0.2, 1.1 + i * 0.12, 0.85, i % 2 ? [0.8, 0.95, 1] : [1, 1, 1], 0, 1); continue; }
      if (st === 'ufo' || st === 'balloonist') y += Math.sin(this.t * 3 + o.s) * 0.15 + 0.2; f.put(pose(p.x, y, p.z, rx, ry, rz, k)); if (!o.arc && st !== 'hoop' && st !== 'crater') this.blob(p, ({ log: 1.6, barrier: 1.4, truck: 2.2, slow: 1.7, whale: 0 }[st] ?? 1.15));
    }
    const cs = road.coins; const c = this.kind('coin'); for (let i = Math.max(0, sim.cn - 16); i < cs.length && cs[i].s < s + 95; i++) { const o = cs[i]; if (o.got) continue; road.at(o.s, o.x, p); c.put(pose(p.x, p.y + 0.75 + o.y + Math.sin(this.t * 4 + o.s) * 0.06, p.z, 0, -p.a + this.t * 3.4 + o.s * 0.3, 0, 1)); }
  }
  blob(p, k) { this.marks.paint(pose(p.x, p.y + 0.06, p.z, Math.atan(p.slope), -p.a, 0, k), [0.08, 0.05, 0.2], 0.3, 0, 0); }

  gates(sim, dt) {
    const { road, s } = sim; const p = (this.pg ||= {}); const sign = this.kind('sign'); road.gates.forEach((g, i) => { if (g.s < s - 12 || g.s > s + 150) return; for (const [side, id] of [[-1, g.left], [1, g.right]]) { road.at(g.s, side * g.x, p); const c = side < 0 ? [0.3, 0.75, 1] : [1, 0.55, 0.75]; const took = g.took && i < sim.gn; if (!took) { sign.put(pose(p.x, p.y, p.z, 0, -p.a, 0, 1), c); this.marks.paint(pose(p.x, p.y + 0.07, p.z, Math.atan(p.slope), -p.a, 0, 1.9), c, 0.8, 2, 0.8); } if (took && g.took === (side < 0 ? 'left' : 'right')) continue; if (g.s < s + 80) { pose(p.x, p.y + 0.55 + Math.abs(Math.sin(this.t * 6 + side)) * (took ? 0.1 : 0.42), p.z, 0, -p.a, 0, 1.2, 1.2, 1.2, m1); this.rider(id, m1, g[side < 0 ? 'kl' : 'kr'] || (g[side < 0 ? 'kl' : 'kr'] = {}), dt, { mood: took ? 0 : 2, size: 1.2 }); } } });
    this.fin = sim.done ? Math.max(0, (this.fin ?? 1) - dt * 3) : 1; if (road.end > s - 60 && road.end < s + 190) { road.at(road.end, 0, p); if (this.fin > 0) for (const x of [-1, 1]) { road.at(road.end, x * 2.4, p); sign.put(pose(p.x, p.y, p.z, 0, -p.a, 0, 1.12, 1.3 * this.fin, 1), [1, 0.8, 0.2]); } road.at(road.end + 50, 0, p); this.sight.put(pose(p.x, p.y, p.z, 0, -p.a, 0, 1.15)); }
  }

  flyers(dt) {
    for (const d of this.dolls) {
      d.t += dt; const open = d.t > 0.75 && d.vy < 1; d.vy -= (open ? 3 : 20) * dt; if (open) { d.vy = Math.max(-2.4, d.vy + 26 * dt * (d.vy < -2.4 ? 1 : 0)); d.vx *= 1 - dt * 1.3; d.vz *= 1 - dt * 1.3; d.rx += (0 - d.rx) * clamp(dt * 6); d.rz += (Math.sin(d.t * 2.4) * 0.25 - d.rz) * clamp(dt * 6); } else { d.rx += d.sx * dt; d.rz += d.sz * dt; } d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.floor !== undefined && d.y < d.floor) { d.y = d.floor; d.vy = 0; d.vx = d.vz = 0; d.sat = true; }
      const face = Math.atan2(this.cam.position.x - d.x, this.cam.position.z - d.z); d.ry += (face - d.ry) * (open ? clamp(dt * 5) : 1); const g = d.id === 'grandma'; pose(d.x, d.y, d.z, d.rx % 6.283, d.ry, d.rz, 1, 1, 1, m1); const head = this.rider(d.id, m1, d.key, dt, { mood: open ? 2 : 1 }); if (g) this.head.setFromMatrixPosition(head); if (open && !d.sat) { const pop = clamp((d.t - 0.75) * 5); m1.multiply(pose(0, g ? 1.1 : 0.7, 0, 0, 0, 0, pop * (g ? 1.35 : 1))); this.kind('chute').put(m1); }
    } this.dolls = this.dolls.filter((d) => d.t < 7);
    for (const o of this.loose) { o.t += dt; o.vy -= (o.vy < 0 ? 7 : 16) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; this.hat(o.id).put(pose(o.x, o.y, o.z, o.sx * o.t, o.t * 3, o.sz * o.t, 1.12)); } this.loose = this.loose.filter((o) => o.t < 5);
    for (const o of this.scrap) { o.t += dt; o.vy -= 20 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.f.put(pose(o.x, o.y, o.z, o.sx * o.t, o.a, o.sz * o.t)); } this.scrap = this.scrap.filter((o) => o.t < 1.7);
  }

  beside(sim) { const { s } = sim; for (const o of this.props) { if (o.s < s - 26) continue; if (o.s > s + (o.type === 'far' ? 185 : 125)) { if (o.s > s + 190) break; continue; } const f = this.side[o.type]; if (f) f.put(pose(o.x, o.y, o.z, 0, o.turn === 'road' ? -o.a : o.turn === 'side' ? -o.a + 1.57 : o.turn, 0, o.scale)); } }

  zones(sim, dt) {
    const { road, s } = sim; this.lift = this.lift || 0; let lift = 0; for (const z of road.zones) {
      if (z.s1 < s - 20 || z.s0 > s + 120) continue; const inside = s > z.s0 && s < z.s1; const p = (this.pz ||= {});
      if (z.type === 'ice') for (let q = z.s0; q < z.s1; q += 3.4) { if (q < s - 10 || q > s + 90) continue; road.at(q, 0, p); this.marks.paint(pose(p.x, p.y + 0.05, p.z, Math.atan(p.slope), -p.a, 0, p.w * 1.02, 1, 2.5), [0.72, 0.92, 1], 0.75, 0, 0); }
      if (z.type === 'wind' && !this.quiet) { for (let i = 0; i < 2; i++) { const q = s + this.rand() * 40; if (q > z.s0 && q < z.s1) { road.at(q, -z.dir * 8, p); this.bit({ x: p.x, y: p.y + 0.5 + this.rand() * 6, z: p.z, vx: Math.cos(p.a) * z.dir * 22, vz: Math.sin(p.a) * z.dir * 22, vy: 0, drop: 0, drag: 0, c: [1, 1, 1], size: 0.22 + this.rand() * 0.2, soft: 0.8, life: 0.8, shape: i ? 1 : 0, spin: 2 }); } } }
      if (z.id === 'snowball' && inside) { const t = (s - z.s0) / (z.s1 - z.s0); lift = 1; const back = 12.5 + Math.sin(this.t * 1.3) * 1.2 + (t > 0.85 ? (t - 0.85) * 90 : 0) + (t < 0.12 ? (0.12 - t) * 140 : 0); const k = 2.5 + t * 1.3; road.at(s - back, Math.sin(s * 0.06) * 1.2, p); this.kind('snowgiant').put(pose(p.x, p.y + k, p.z, -(s * 0.9) / k, -p.a, 0, k)); this.blob(p, k * 1.3); if (!this.quiet) this.burst(p.x, p.y + 0.3, p.z, 2, { speed: 5, size: 0.8, life: 0.5, shape: 1, drop: 3 }); }
      if (z.id === 'rex') { road.at(z.at, 0, p); this.kind('rex').put(pose(p.x, p.y + Math.abs(Math.sin(this.t * 2.2)) * 0.15, p.z, 0, -p.a + Math.PI, 0, 2.05, 1.7, 1.7)); }
      if (z.id === 'erupt' && !this.quiet && this.rand() < 0.7) { road.at(s + 30 + this.rand() * 50, (this.rand() - 0.5) * 60, p); this.bit({ x: p.x, y: p.y + 14 + this.rand() * 10, z: p.z, vx: 0, vz: 0, vy: -4, drop: 5, c: [1, 0.55, 0.15], size: 0.5, life: 1.4, shape: 1 }); }
      if (z.id === 'bridge' || z.id === 'canyon' || z.id === 'donut' || z.id === 'rainbow' || z.id === 'ufo') { if (inside && sim.air > 0.3) lift = 0.45; }
    } this.lift += (lift - this.lift) * clamp(dt * 2.2);
  }

  air(dt) {
    for (const b of this.bits) { b.t += dt; const d = Math.exp(-b.drag * dt); b.vx *= d; b.vz *= d; b.vy = b.vy * d - b.drop * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = b.t / b.life; if (k < 1) this.specks.add(b.x, b.y, b.z, b.size * (1 + b.grow * k) * (b.shape === 0 || b.shape === 4 ? 1 : 1), b.soft * (k > 0.6 ? (1 - k) / 0.4 : 1), b.c, b.spin * (1 + b.t * 3), b.shape); } this.bits = this.bits.filter((b) => b.t < b.life);
  }

  camera(sim, r, dt, hurry, idle, edit) {
    const { cam, cp, cl } = this; const tall = sim.tall + Math.min(3, this.brim || 0) * (idle ? 0 : 0.55); const k = this.snap ? 1 : 1 - Math.exp(-dt * 7); const tow = sim.mode === 'tow' ? 1 : 0; this.tw = this.snap ? tow : mix(this.tw || 0, tow, 1 - Math.exp(-dt * 2.6)); this.th = this.snap ? tall : mix(this.th || 0, tall, 1 - Math.exp(-dt * 2.2)); this.shake = Math.max(0, this.shake - dt * 2.2); const q = this.shake * this.shake * 0.55; const jx = Math.sin(this.t * 71) * q; const jy = Math.cos(this.t * 83) * q; const road = sim.road;
    let D = 10.6 + this.th * 0.72 + this.tw * 7.6 + this.lift * 9; let H = 6.6 + this.th * 0.95 + this.tw * 1.2 + this.lift * 8; const turbo = sim.turbo > 0 ? 1 : 0; this.tb = mix(this.tb || 0, turbo, 1 - Math.exp(-dt * 3)); D -= this.tb * 1.2;
    const g = this.over; const p = (this.pc ||= {}); if (idle) { D = 9.2; H = 3.6; } if (sim.done) { D = 9.5 + this.th * 2.1; H = 3.2 + this.th * 0.62; }
    road.at(sim.s - D, sim.x * 0.62, p); const face = r.a; v3.set(r.x - Math.sin(face) * D * 0.6 + (p.x - r.x) * 0.4, 0, r.z + Math.cos(face) * D * 0.6 + (p.z - r.z) * 0.4); v3.y = (edit ? r.y : mix(r.y, sim.y, 0.65)) + H; v4.set(r.x + Math.sin(face) * (idle ? 1 : 5.5), mix(r.y, sim.y, 0.75) + 0.9 + this.th * (sim.done ? 0.5 : 0.42) + (idle ? 1 : 0) + (sim.done ? 0.8 : 0) - this.tw * 0.6, r.z - Math.cos(face) * (idle ? 1 : 5.5)); v4.x = mix(v4.x, v4.x - Math.cos(face) * sim.x * 0.35, 1); v4.z -= Math.sin(face) * sim.x * 0.35;
    if (idle) { const a = Math.sin(this.t * 0.35) * 0.3 - 0.34; v5.subVectors(v3, v4); v3.set(v4.x + v5.x * Math.cos(a) - v5.z * Math.sin(a), v3.y, v4.z + v5.x * Math.sin(a) + v5.z * Math.cos(a)); }
    if (g) { v5.set(this.head.x, this.head.y, this.head.z); v4.lerp(v5, 0.92); v6.subVectors(cp, v5); v6.y = 0; v6.normalize(); v3.set(v5.x + v6.x * 6.5, v5.y + 1.6, v5.z + v6.z * 6.5); }
    const kk = g ? 1 - Math.exp(-dt * 3.5) : k; if (this.snap) { cp.copy(v3); cl.copy(v4); } else { if (!g && dt > 0) { const f = this.along(sim.v * dt * (sim.over_ ? 0.5 : 1)); cp.x += f.vx * (1 - kk); cp.z += f.vz * (1 - kk); cl.x += f.vx * (1 - kk); cl.z += f.vz * (1 - kk); } cp.lerp(v3, kk); cl.lerp(v4, g ? 1 - Math.exp(-dt * 6) : 1 - Math.exp(-dt * 10)); } this.snap = false;
    const floor = r.y + 1.2; if (cp.y < floor && !g) cp.y = floor; cam.position.set(cp.x + jx, cp.y + jy, cp.z); cam.lookAt(cl.x + jx * 0.5, cl.y + jy * 0.5, cl.z); const fov = FOV + this.tb * 11 + (sim.air > 0.4 ? 3 : 0) + clamp((sim.v - 12) * 0.5, 0, 4); this.fov = mix(this.fov, fov, 1 - Math.exp(-dt * 4)); if (Math.abs(cam.fov - this.fov) > 0.02) { cam.fov = this.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  }
  stop() { this.gl.dispose(); }
}
export { wavy, ROOF };
