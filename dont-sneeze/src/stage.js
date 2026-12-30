// The scene: puts what the rules say on screen, and adds limbs, faces, spray and shaking.
import * as T from '../vendor/three.js';
import { Kit, hex } from './kit.js';
import { KINDS } from './kinds.js';
import * as M from './models.js';
import * as S from './shade.js';
import { decorate } from './decor.js';
import { BURST, PERFECT, randomizer } from './sim.js';

const { shared } = S;
// light from above and below, the sun, and what lies outside the room
const LIGHT = [
  { sky: [0.8, 0.76, 0.76], low: [0.5, 0.4, 0.48], sun: [0.44, 0.38, 0.26], out: [0.16, 0.34, 0.36] }, { sky: [0.82, 0.8, 0.84], low: [0.52, 0.46, 0.54], sun: [0.4, 0.36, 0.28], out: [0.72, 0.5, 0.5] }, { sky: [0.8, 0.78, 0.8], low: [0.48, 0.44, 0.52], sun: [0.42, 0.38, 0.28], out: [0.12, 0.22, 0.45] }, { sky: [0.78, 0.82, 0.86], low: [0.44, 0.48, 0.48], sun: [0.48, 0.42, 0.28], out: [0.3, 0.6, 0.32] }, { sky: [0.76, 0.72, 0.7], low: [0.48, 0.38, 0.42], sun: [0.44, 0.36, 0.22], out: [0.1, 0.2, 0.17] },
  { sky: [0.72, 0.6, 0.78], low: [0.52, 0.34, 0.46], sun: [0.46, 0.32, 0.16], out: [0.14, 0.1, 0.26] }, { sky: [0.78, 0.75, 0.88], low: [0.46, 0.4, 0.58], sun: [0.42, 0.38, 0.3], out: [0.17, 0.13, 0.3] }, { sky: [0.78, 0.66, 0.68], low: [0.46, 0.32, 0.42], sun: [0.5, 0.4, 0.24], out: [0.22, 0.04, 0.09] }, { sky: [0.8, 0.82, 0.88], low: [0.5, 0.5, 0.58], sun: [0.4, 0.38, 0.32], out: [0.32, 0.42, 0.56] }, { sky: [0.8, 0.78, 0.82], low: [0.52, 0.44, 0.5], sun: [0.5, 0.42, 0.28], out: [0.78, 0.5, 0.38] },
  { sky: [0.82, 0.84, 0.88], low: [0.52, 0.52, 0.6], sun: [0.4, 0.36, 0.3], out: [0.22, 0.45, 0.5] }, { sky: [0.66, 0.68, 0.86], low: [0.34, 0.32, 0.52], sun: [0.62, 0.58, 0.5], out: [0.04, 0.04, 0.11] },
];
const TINTS = { chair: [[1, 0.96, 0.92]], balloon: [[1, 0.45, 0.6], [1, 0.8, 0.3], [0.5, 0.8, 1], [1, 1, 1]], cart: [[1, 0.62, 0.3], [0.35, 0.75, 0.7], [0.95, 0.42, 0.5]], domino: [[1, 0.36, 0.36], [1, 0.62, 0.24], [1, 0.84, 0.3], [0.45, 0.82, 0.42], [0.32, 0.66, 0.98], [0.66, 0.46, 0.92]] };
const SPRAY = { none: [[0.92, 1, 1], [0.72, 0.95, 0.98], [1, 1, 1]], gold: [[1, 0.86, 0.3], [1, 0.96, 0.7], [1, 1, 1]], mega: [[0.35, 0.3, 0.36], [1, 1, 1], [0.8, 0.78, 0.84]], fire: [[1, 0.78, 0.2], [1, 0.45, 0.12], [0.95, 0.2, 0.1]], ice: [[0.7, 0.93, 1], [1, 1, 1], [0.45, 0.8, 1]], bubble: [[1, 0.6, 0.85], [0.75, 0.9, 1], [1, 0.8, 0.95]], toot: [[0.66, 0.9, 0.3], [0.86, 0.95, 0.5], [0.5, 0.76, 0.24]] };
export const S0 = 1.3; // the hero is a little larger than life
const PITCH = 0.93; const WIDE = 10; const FOV = 36;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const mix = (a, b, t) => a + (b - a) * t;
const rgb = (h) => (typeof h === 'string' ? hex(parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), 16)) : h);
const m1 = new T.Matrix4(); const m2 = new T.Matrix4(); const m3 = new T.Matrix4(); const q1 = new T.Quaternion(); const q2 = new T.Quaternion(); const e1 = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3(); const v3 = new T.Vector3(); const UP = new T.Vector3(0, 1, 0); const HANG = new T.Vector3(0, -1, 0);
const local = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => m2.compose(v1.set(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz)), v2.set(sx, sy, sz));
const NONE = {};
const PUDDLE = [[0, 0, 0.8], [0.6, 0.25, 0.4], [-0.55, 0.4, 0.45], [0.2, -0.55, 0.42]]; // blobs of one puddle: where and how large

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
  constructor(length) { this.l = length; this.p = null; this.v = new T.Vector3(); }
  // want: where the end would like to be, or null to dangle
  move(x, y, z, want, dt, floor = 0.05, stiff = 22) {
    if (!this.p) this.p = new T.Vector3(x, y - this.l, z); const { p, v } = this; if (p.distanceToSquared(v3.set(x, y, z)) > 9) { p.set(x, y - this.l, z); v.set(0, 0, 0); } const ox = p.x; const oy = p.y; const oz = p.z;
    if (want) p.lerp(want, 1 - Math.exp(-dt * stiff)); else { v.multiplyScalar(Math.exp(-dt * 1.6)); v.y -= 20 * dt; p.addScaledVector(v, dt); }
    v3.set(p.x - x, p.y - y, p.z - z); const d = v3.length() || 1; v3.multiplyScalar(this.l / d); p.set(x + v3.x, Math.max(floor, y + v3.y), z + v3.z); if (dt > 0.001) { v.set((p.x - ox) / dt, (p.y - oy) / dt, (p.z - oz) / dt); if (v.lengthSq() > 400) v.setLength(20); }
  }
  matrix(x, y, z, yaw, s) { v3.set(this.p.x - x, this.p.y - y, this.p.z - z).normalize(); q1.setFromUnitVectors(HANG, v3); q2.setFromAxisAngle(UP, yaw); q1.multiply(q2); return m2.compose(v1.set(x, y, z), q1, v2.set(s, s, s)); }
}

export class Stage {
  constructor(canvas) {
    const r = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', alpha: false })); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; this.scale = 0; this.quality(1);
    this.cam = new T.PerspectiveCamera(FOV, 720 / 1280, 1, 90); const s = (this.scene = new T.Scene()); Flock.toon = S.toon(); Flock.shadow = S.shadow(); Flock.hull = S.hull();
    const floor = new T.PlaneGeometry(60, 60); floor.rotateX(-Math.PI / 2); this.floor = new T.Mesh(floor, S.ground()); this.floor.renderOrder = 1; s.add(this.floor); this.walls = []; this.kinds = {}; this.people = {}; this.parts = {};
    for (const [id, g] of Object.entries(M.hero())) this.parts[id] = new Flock(s, g, id === 'sleeve' || id === 'shin' || id === 'open' ? 4 : 24, { line: !['open', 'wide', 'shut', 'brow', 'sad', 'mouth', 'drip', 'block'].includes(id), shade: !['open', 'wide', 'shut', 'brow', 'sad', 'mouth', 'drip'].includes(id) });
    this.arm = new Flock(s, M.arm(), 60, { line: true }); this.leg = new Flock(s, M.leg(), 60, { line: true }); const flat = new T.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2); this.marks = new Flock(s, flat, 60, { material: S.mark(), shade: false, order: 3 });
    const gasp = new Kit(); gasp.add(new T.SphereGeometry(1, 12, 8), 0x7a1626, { size: [0.09, 0.11, 0.04] }); this.gasp = new Flock(s, gasp.done(), 30, { shade: false });
    this.glow = new Dots(s, 240, true); this.specks = new Dots(s, 1100, false); this.bits = []; this.rings = []; this.waves = []; this.rand = randomizer(5); this.t = 0; this.shake = 0; this.zoom = 1; this.fx = 0; this.fz = 0; this.since = 9; this.sq = 0; this.sqv = 0; this.limbs = new Map(); this.focus = null;
  }

  quality(k) { if (k === this.scale) return; this.scale = k; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); }
  wear(id) { if (id === this.nose) return; this.nose = id; const old = this.parts.nose; if (old) for (const m of old.all) this.scene.remove(m); this.parts.nose = new Flock(this.scene, M.nose(id), 4, { line: true }); }
  kind(id) { return (this.kinds[id] ||= new Flock(this.scene, M.model(id), { card: 160, flat: 60, domino: 190, paper: 90, books: 150, plate: 90, glass: 50, bone: 40, roll: 90 }[id] || 40)); }
  cast(who) { if (!this.people[who]) { const p = M.person(who); this.people[who] = { ...p, body: new Flock(this.scene, p.body, 16, { line: true }), head: new Flock(this.scene, p.head, 16, { line: true }) }; } return this.people[who]; }

  enter(sim) {
    const { room } = sim; this.sim = sim; shared.uLook.value = room.look; shared.uRoom.value.set(sim.W, sim.D); const L = LIGHT[room.look]; shared.uSky.value.set(...L.sky); shared.uLow.value.set(...L.low); shared.uSunC.value.set(...L.sun); this.floor.material.uniforms.uEdge.value.set(...L.out); this.gl.setClearColor(L.out.reduce((a, c) => a * 256 + Math.round(Math.pow(c, 1 / 2.2) * 255), 0), 1); if (room.lap) { const k = room.lap % 3; const f = [[1, 1, 1], [0.8, 0.74, 1.02], [1.06, 0.84, 0.74]][k]; for (const u of [shared.uSky, shared.uLow, shared.uSunC]) u.value.set(u.value.x * f[0], u.value.y * f[1], u.value.z * f[2]); }
    for (const w of this.walls) { this.scene.remove(w); w.geometry.dispose(); w.material.dispose(); } this.walls = []; const H = [5, 9, 11].includes(room.look) ? 3.6 : 3.4; const { W, D } = sim;
    const put = (len, x, z, turn, side) => { const g = new T.PlaneGeometry(len, H); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len + (side ? 3 : 0), uv.getY(i) * H); g.translate(0, H / 2, 0); g.rotateY(turn); g.translate(x, 0, z); const m = new T.Mesh(g, S.wall()); m.material.uniforms.uSide.value = side ? 1 : 0; m.renderOrder = 1; this.scene.add(m); this.walls.push(m); }; put(W * 2, 0, -D, 0, false); put(D * 2 + 3, -W, 1.5, Math.PI / 2, true); put(D * 2 + 3, W, 1.5, -Math.PI / 2, true);
    this.trim?.all.forEach((m) => this.scene.remove(m)); const k = new Kit(); decorate(k, room.look, W, D, H); this.trim = new Flock(this.scene, k.done(), 1, { shade: false });
    for (const o of sim.things) { this.kind(o.type === 'bone' && o.look ? ['bone', 'ribs', 'leg'][o.look] : o.type); } for (const p of sim.folk) this.cast(p.who); this.bits = []; this.rings = []; this.waves = []; this.limbs.clear(); this.since = 9; this.fx = sim.hero.x * 0.4; this.fz = sim.hero.z * 0.25; this.focus = null; this.blowup = 0; this.photo = null;
  }

  spot(x, y, z) { v1.set(x, y, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280]; }
  ground(px, py) { const o = this.cam.position; v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(o).normalize(); const t = -o.y / v1.y; return [o.x + v1.x * t, o.z + v1.z * t]; }

  // ---- bits in the air. shape: 0 scrap, 1 puff, 2 drop, 3 bubble, 4 star
  bit(b) { if (this.bits.length < 900) this.bits.push({ t: 0, drop: 14, drag: 1, spin: 0, shape: 1, life: 0.7, size: 0.2, grow: 0, ...b }); }
  burst(x, y, z, n, { speed = 5, colors = [[1, 1, 1]], size = 0.2, life = 0.8, shape = 0, up = 1, drop = 14, drag = 1 } = NONE) { for (let i = 0; i < n; i++) { const a = this.rand() * 6.283; const s = speed * (0.3 + this.rand() * 0.9); this.bit({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: speed * up * (0.4 + this.rand() * 0.8), c: rgb(colors[Math.floor(this.rand() * colors.length)]), size: size * (0.6 + this.rand() * 0.8), life: life * (0.7 + this.rand() * 0.6), spin: this.rand() * 6 + 0.1, shape, drop, drag }); } }
  puff(x, z, n, size = 0.5, c = [1, 1, 1]) { this.burst(x, 0.15, z, n, { speed: 2.6, colors: [c], size, life: 0.55, shape: 1, up: 0.4, drop: 1, drag: 3 }); }
  ring(x, z, r, c, life = 0.4) { this.rings.push({ x, z, r, c, t: 0, life }); }
  smash(o, x, y, z) { const c = o.k.smash || ['#fff']; const big = clamp(o.r * 1.6, 0.4, 1.6); this.burst(x, y + 0.3, z, Math.round(8 + big * 9), { speed: 3.5 + big * 1.6, colors: c, size: 0.16 + big * 0.12, life: 1 }); if (o.k.splat) this.burst(x, y + 0.2, z, 10, { speed: 4, colors: [o.k.splat], size: 0.45, shape: 2, life: 0.7 }); }
  spray(g, perfect, small) {
    const colors = SPRAY[g.type || (perfect ? 'gold' : 'none')]; const n = Math.round((small ? 26 : 62) * (g.wide > 2 ? 1.6 : 1)); const y = g.type === 'toot' ? 0.95 : small ? 1.1 : 1.75;
    for (let i = 0; i < n; i++) { const a = g.a + (this.rand() + this.rand() - 1) * g.wide; const v = g.reach * (1.4 + this.rand() * 3.8); this.bit({ x: g.x + Math.cos(a) * 0.5, y: y - 0.25 + this.rand() * 0.3, z: g.z + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (this.rand() - 0.35) * 3, c: colors[i % colors.length], size: i % 3 ? 0.14 + this.rand() * 0.16 : 0.35 + this.rand() * 0.4, soft: i % 3 ? 1 : 0.55, shape: g.type === 'bubble' ? 3 : i % 3 ? 2 : 1, drag: 4, drop: i % 3 ? 6 : -1, life: 0.35 + this.rand() * 0.35, grow: i % 3 ? 0 : 0.9 }); }
    this.waves.push({ g, c: colors[0] });
  }

  // ---- drawing
  draw(sim, dt, { edit = false, pick = null } = NONE) {
    const h = sim.hero; const pace = h.holding ? 0.3 : 1; const wt = dt * pace; this.t += dt; shared.uTime.value = this.t; this.since += dt; this.sim = sim; this.breath = h.breath;
    for (const o of sim.things) this.thing(o, sim); for (const p of sim.folk) if (!p.wait) this.person(p, sim, wt); if (!edit || true) this.hero(h, sim, dt, wt); this.trim.put(m1.identity());
    if (pick) this.marks.paint(m2.compose(v1.set(pick.x, 0.05, pick.z), q1.identity(), v2.set(1.1, 1, 1.1)), [1, 1, 1], 0.9, 1, 0.8, 0);
    this.effects(sim, wt); this.camera(h, dt, edit); for (const f of Object.values(this.kinds)) f.flush(); for (const f of Object.values(this.people)) { f.body.flush(); f.head.flush(); } for (const f of Object.values(this.parts)) f.flush(); for (const f of [this.arm, this.leg, this.marks, this.gasp, this.trim]) f.flush(); this.glow.flush(); this.specks.flush(); if (!this.quiet) this.gl.render(this.scene, this.cam);
  }

  thing(o, sim) {
    if (o.state === 'gone') return; const f = this.kind(o.type === 'bone' && o.look ? ['bone', 'ribs', 'leg'][o.look] : o.type); const { k } = o; const tints = TINTS[o.type]; const tint = o.lit ? [1, 0.6, 0.3] : tints ? tints[o.type === 'domino' ? Math.floor(((o.x + 20) * 0.5 + (o.z + 20) * 0.35)) % 6 : Math.floor(o.hue * tints.length)] : null; const char = o.lit ? clamp(1 - o.lit / 1.4) * 0.8 : 0;
    const yaw = o.type === 'domino' ? -o.face : k.w ? (o.w >= o.d === k.w >= k.d ? 0 : Math.PI / 2) : o.yaw; let jig = 0; if (o.hitAt !== undefined) { const s = sim.t - o.hitAt; if (s < 0.5) jig = Math.sin(s * 60) * 0.09 * (1 - s * 2); } const push = o.k.load && o.state === 'idle' ? 1 + Math.sin(this.t * 5) * 0.08 : 1; let flash = 0; if (sim.idle > 2 && o === this.hint) flash = 0.2 + Math.sin(this.t * 8) * 0.2;
    if (o.tip) { const { x, z, a } = o.tip; const th = (o.type === 'domino' ? k.d : Math.min(o.w || o.r, o.d || o.r)) / 2; m1.makeTranslation(o.x + x * th, o.y, o.z + z * th); m3.makeRotationAxis(v3.set(z, 0, -x), a); m1.multiply(m3); m3.makeTranslation(-x * th, 0, -z * th); m1.multiply(m3); m3.makeRotationY(yaw); m1.multiply(m3); }
    else if (o.state === 'idle' || o.state === 'drop') { m1.compose(v1.set(o.x + jig, o.y + (o.k.load ? 0.12 + Math.sin(this.t * 3 + o.hue * 6) * 0.08 : 0), o.z), q1.setFromEuler(e1.set(0, yaw + (o.k.load ? this.t * 1.4 : 0), jig)), v2.set(push * (o.k.load ? 1.25 : 1), push * (o.k.load ? 1.25 : 1), push * (o.k.load ? 1.25 : 1))); if (o.lean) { m3.makeRotationZ(o.lean * -0.26); m1.multiply(m3); m3.makeRotationY(Math.PI / 2); m1.multiply(m3); } }
    else { const c = o.h / 2; m1.compose(v1.set(o.x, o.y + (o.state === 'rest' && Math.abs(Math.sin(o.b)) > 0.5 ? o.r * 0.7 : c), o.z), q1.setFromEuler(e1.set(o.b, yaw + o.a, 0)), v2.set(1, 1, 1)); m3.makeTranslation(0, -c, 0); m1.multiply(m3); }
    f.put(m1, tint, flash, char); if (o.k.load && o.state === 'idle') { const c = { mega: [1, 1, 1], fire: [1, 0.5, 0.2], bubble: [1, 0.6, 0.85], ice: [0.6, 0.9, 1] }[o.k.load]; this.marks.paint(m2.compose(v1.set(o.x, 0.04, o.z), q1.identity(), v2.set(0.95, 1, 0.95)), c, 0.75, 1, 0.78 + Math.sin(this.t * 5) * 0.06, 0); }
    if (o.bub > 0) this.specks.add(o.x, o.y + o.h / 2, o.z, 1 + o.r * 2, 0.9, [1, 0.75, 0.92], 0, 3); if (o.lit && this.rand() < 0.5) this.bit({ x: o.x + (this.rand() - 0.5) * o.r, y: o.y + o.h * 0.6, z: o.z + (this.rand() - 0.5) * o.r, vx: 0, vz: 0, vy: 3, drop: -4, c: SPRAY.fire[Math.floor(this.rand() * 3)], size: 0.4, life: 0.4 }); if (o.k.lift && o.state === 'fly') for (let i = 0; i < 4; i++) this.bit({ x: o.x + (this.rand() - 0.5) * 0.8, y: Math.max(0.2, o.y), z: o.z + (this.rand() - 0.5) * 0.8, vx: (this.rand() - 0.5) * 6, vz: (this.rand() - 0.5) * 6, vy: -7, drop: 0, drag: 2, c: i % 2 ? [1, 0.75, 0.25] : [1, 1, 1], size: 1.1, life: 0.7, grow: 2 });
  }

  limbsOf(p, n, l) { let s = this.limbs.get(p); if (!s) { s = []; for (let i = 0; i < 4; i++) s.push(new Limb(i < 2 ? l * n : l * 0.94 * n)); this.limbs.set(p, s); } return s; }

  person(p, sim, dt) {
    const g = this.cast(p.who); const h = sim.hero; const yaw = Math.PI / 2 - p.face; const up = p.state === 'up'; const walk = up && !p.sits && (sim.woken || p.job === 'pace') && !p.ice && !p.itch && !sim.won; const beat = p.step * 1.0; const bob = walk ? Math.abs(Math.sin(beat)) * 0.08 : Math.sin(this.t * 2 + p.seed * 9) * 0.012; const cos = Math.abs(Math.cos(p.tilt)); const sit = p.sits ? 0.04 : 0;
    const cy = p.y + (up ? 0.8 + bob - sit : 0.36 + 0.44 * cos); const tint = p.lit > 0 ? 0.6 : 0; const cheer = sim.won || sim.lost; const jump = up && cheer && p.job === 'chase' && sim.lost ? Math.abs(Math.sin(this.t * 9 + p.seed * 5)) * 0.35 : 0; const itch = p.itch > 0 ? clamp(1 - p.itch / 1.2) : 0;
    const base = m1.compose(v1.set(p.x, cy + jump, p.z), q1.setFromEuler(e1.set((up ? (walk ? 0.12 : 0) : p.tilt) - itch * 0.25, yaw, walk ? Math.sin(beat) * 0.06 : 0)), v2.set(1 + itch * 0.2, 1, 1 + itch * 0.2)).clone();
    g.body.put(base, null, 0, tint); const scare = !up || (p.job !== 'chase' && sim.woken && !p.sits); const wob = up ? 0 : Math.sin(this.t * 9 + p.seed * 9) * 0.2; m3.multiplyMatrices(base, local(0, 0.46, 0, (walk ? -0.1 : 0) - itch * 0.8, 0, walk ? Math.sin(beat) * -0.08 : wob)); const head = m3.clone(); g.head.put(head, null, 0, tint);
    if (scare || itch || (cheer && sim.lost)) { m3.multiplyMatrices(head, local(0, 0.2, 0.33, 0, 0, 0, 1 + itch * 0.4)); this.gasp.put(m3); } else { m3.multiplyMatrices(head, local(0, 0.21, 0.335, 0, 0, 0, p.job === 'chase' ? 1.2 : 0.8, p.job === 'chase' ? 0.35 : 0.22, 0.8)); this.gasp.put(m3); }
    if (p.job === 'chase' && up) for (const s of [-1, 1]) { m3.multiplyMatrices(head, local(s * 0.14, 0.555, 0.33, 0, 0, s * (sim.woken ? 0.45 : -0.2), 0.8)); this.parts.brow.put(m3); }
    const limbs = this.limbsOf(p, 1, 0.42); const c = Math.cos(yaw); const n = Math.sin(yaw);
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; const arm = i < 2; v1.set(s * (arm ? 0.27 : 0.13), arm ? 0.32 : -0.28, 0).applyMatrix4(base); const { x, y, z } = v1; let want = null; if (up) { let dx = 0; let dy = -1; let dz = 0; if (arm) { if (p.job === 'chase' && walk) { dx = s * 0.15; dy = 0.05 + Math.sin(beat * 2 + i) * 0.15; dz = 1; } else if (scare || cheer) { dx = s * 0.55; dy = 0.9 + Math.sin(this.t * 14 + i * 2) * 0.3; dz = 0.2; } else { dx = s * 0.35; dz = walk ? Math.sin(beat + (i ? 0 : Math.PI)) * 0.8 : 0.1; } } else if (p.sits) { dy = -0.5; dz = 0.9; } else dz = walk ? Math.sin(beat + (i % 2 ? 0 : Math.PI)) * 0.85 : 0; want = v2.set(x + dx * c + dz * n, y + dy, z - dx * n + dz * c).clone(); }
      limbs[i].move(x, y, z, want, dt); const m = limbs[i].matrix(x, y, z, yaw, 1); (arm ? this.arm : this.leg).put(m, arm ? g.top : g.legs, 0, tint); if (i === 1 && p.job === 'chase' && up) { m3.multiplyMatrices(m, new T.Matrix4().makeTranslation(0, -0.55, 0.05)); this.parts.tissue.put(m3); } }
    if (p.ice > 0) { m3.compose(v1.set(p.x, 0, p.z), q1.setFromEuler(e1.set(0, yaw, 0)), v2.set(1, 1, 1)); this.parts.block.put(m3, null, 0.1); } if (p.bub > 0 && p.state === 'fly') this.specks.add(p.x, cy, p.z, 2.7, 0.95, [1, 0.75, 0.92], 0, 3); if (p.lit > 0) this.bit({ x: p.x, y: cy + 0.3, z: p.z, vx: 0, vz: 0, vy: 2.4, drop: -3, c: SPRAY.fire[Math.floor(this.rand() * 3)], size: 0.45, life: 0.35 });
    if (p.state === 'down') for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.09; v1.set(0, 0.8, 0).applyMatrix4(base); this.specks.add(v1.x + Math.cos(a) * 0.45, v1.y + 0.45, v1.z + Math.sin(a) * 0.45, 0.3, 1, [1, 0.85, 0.25], this.t * 4, 4); }
  }

  hero(h, sim, dt, wt) {
    const P = this.parts; const b = h.holding ? clamp(h.breath / PERFECT[0]) : 0; const over = h.holding ? clamp((h.breath - PERFECT[1]) / (BURST - PERFECT[1])) : 0; const air = h.y > 0.05; const v = Math.hypot(h.vx, h.vz); const idle = !h.holding && !h.walking && !air && this.since > 0.5; const face = idle ? Math.PI / 2 + clamp(Math.cos(h.aim), -0.7, 0.7) * -0.9 : h.aim; this.face = this.face === undefined ? face : this.face + Math.atan2(Math.sin(face - this.face), Math.cos(face - this.face)) * (1 - Math.exp(-dt * (idle ? 7 : 26))); const yaw = Math.PI / 2 - this.face; const lost = sim.lost; this.blown = mix(this.blown || 0, b, 1 - Math.exp(-dt * 18));
    this.sqv += (-this.sq * 260 - this.sqv * 14) * dt; this.sq = clamp(this.sq + this.sqv * dt, -0.4, 0.45); const sq = this.sq; const walk = h.walking ? h.step || 0 : 0; const jit = b > 0.6 ? Math.sin(this.t * 70) * 0.02 * (b + over * 2) : 0; const s = S0; const tilt = air ? -clamp(v / 9, 0.3, 1.15) : h.dizzy ? Math.sin(this.t * 8) * 0.15 : 0; const big = this.blown;
    if (lost) return this.wrapped(h, sim, s);
    const cy = h.y + (0.78 - (air ? 0.1 : 0) - sq * 0.35 + (walk ? Math.abs(Math.sin(walk)) * 0.07 : 0)) * s; const base = new T.Matrix4().compose(v1.set(h.x + jit, cy, h.z), q1.setFromEuler(e1.set(tilt - big * 0.12, yaw, walk ? Math.sin(walk) * 0.08 : 0)), v2.set(s * (1 + sq * 0.5), s * (1 - sq * 0.6), s * (1 + sq * 0.5)));
    const flushed = [1, 0.82 - big * 0.28 - over * 0.25, 0.68 - big * 0.3 - over * 0.25]; const skin = h.load === 'fire' ? [1, 0.55, 0.4] : h.load === 'ice' ? [0.7, 0.88, 1] : flushed; const blink = !h.holding && !air && Math.sin(this.t * 1.7) > 0.985; const flash = h.safe > 0.4 && h.safe < 3 && sim.woken && Math.sin(this.t * 30) > 0.6 && !air ? 0.35 : 0;
    m3.multiplyMatrices(base, local(0, 0, 0, 0, 0, 0, 1 + big * 0.42, 1 + big * 0.08, 1 + big * 0.42)); P.body.put(m3, null, flash); m3.multiplyMatrices(base, local(0, 0.5, 0, 0, 0, 0, 1.05)); P.scarf.put(m3);
    const snap = Math.exp(-this.since * 5) * (this.since < 1 ? 1 : 0); this.lift = mix(this.lift || 0, idle || (h.walking && Math.sin(this.face) > 0) ? 0.42 : 0, 1 - Math.exp(-dt * 8)); const nod = -this.lift - big * 0.62 - over * 0.12 + snap * 0.75 - tilt * 0.55 + (sim.idle > 0 && !h.holding && !sim.woken ? Math.sin(this.t * 3) * 0.05 : 0); const head = new T.Matrix4().multiplyMatrices(base, local(0, 0.52, 0, nod, 0, (h.dizzy ? Math.sin(this.t * 11) * 0.3 : 0) + Math.sin(this.t * 2.2) * 0.03, 1 + big * 0.1, 1 + big * 0.06, 1 + big * 0.1)); const on = (part, ...a) => { m3.multiplyMatrices(head, local(...a)); P[part].put(m3, null, flash); };
    P.head.put(head, skin, flash); const sneezed = this.since < 0.28; const eyes = sneezed || blink || (h.holding && b > 0.35) ? 'shut' : air || h.dizzy ? 'wide' : 'open'; on(eyes, 0, 0, 0); const worry = h.holding ? 0.5 : air ? 0.35 : 0.3; for (const q of [-1, 1]) on('brow', q * 0.2, 0.84 + big * 0.08 + (air ? 0.06 : 0), 0.43, -0.2, 0, q * -worry);
    const itch = Math.sin(this.t * 26) * 0.07 * (h.holding ? 1 : Math.sin(this.t * 1.3) > 0.7 ? 0.8 : 0); on('nose', itch * 0.4, 0.44, 0.53, 0, 0, itch, (1.12 + big * 0.55 + over * 0.35) * (1 + itch)); if (!h.holding && !air && !sneezed) on('drip', 0.05, 0.36, 0.6, 0, 0, 0, 1, 1 + Math.sin(this.t * 2.4) * 0.35);
    if (h.holding) { const o = 0.35 + big * 0.95 + over * 0.2; on('mouth', 0, 0.18, 0.45, 0, 0, 0, o * 0.9, o, 1); } else if (sneezed) on('mouth', 0, 0.17, 0.47, 0, 0, 0, 1.35, 1.05, 1); else if (air || h.dizzy) on('mouth', 0, 0.18, 0.46, 0, 0, 0, 0.7, 0.85, 1); else on('sad', 0, 0.2, 0.49);
    const limbs = this.limbsOf(h, s, 0.5); const c = Math.cos(yaw); const n = Math.sin(yaw);
    for (let i = 0; i < 4; i++) { const q = i % 2 ? 1 : -1; const arm = i < 2; v1.set(q * (arm ? 0.34 + big * 0.12 : 0.18), arm ? 0.28 : -0.3, 0).applyMatrix4(base); const { x, y, z } = v1; let want = null; if (!air) { let dx = q * 0.35; let dy = -1; let dz = 0; if (arm && h.holding) { dx = q * (0.8 + big * 0.3); dy = 0.15 + big * 0.5 + Math.sin(this.t * 40 + i) * 0.1 * big; dz = -0.35; } else if (arm && walk) dz = Math.sin(walk + (i ? 0 : 3.14)) * 0.8; else if (!arm) { dx = q * (0.1 + big * 0.15); dz = walk ? Math.sin(walk + (i % 2 ? 0 : 3.14)) * 0.9 : 0; } want = v2.set(x + dx * c + dz * n, y + dy, z - dx * n + dz * c).clone(); } limbs[i].move(x, y, z, want, wt, 0.1); P[arm ? 'sleeve' : 'shin'].put(limbs[i].matrix(x, y, z, yaw, s), null, flash); }
    if (!this.ends) this.ends = [new Limb(0.55), new Limb(0.5)]; this.ends.forEach((l, i) => { v1.set(0.2 + i * 0.12, 0.48, -0.16 + i * 0.1).applyMatrix4(base); const { x, y, z } = v1; l.move(x, y, z, null, wt, 0.1); P.tail.put(l.matrix(x, y, z, yaw + i * 0.4, s * 1.1)); });
    if (h.holding) { const good = h.breath >= PERFECT[0] && h.breath <= PERFECT[1]; const col = good ? [1, 0.85, 0.2] : over ? [1, 0.3, 0.2] : [1, 1, 1]; const wide = h.load === 'mega' ? 3.2 : (0.42 + (good ? 1.3 : 0.3 + 0.6 * b) * 0.14) * sim.tune.width * Math.sqrt(sim.lungs); const p = good ? 1.3 : 0.3 + 0.6 * b; const r = (1 + (h.dry || 0) * 0.25) * (2.4 + p * 2.7) * sim.tune.reach * sim.lungs * (h.load === 'mega' ? 1.4 : 1); m2.compose(v1.set(h.x, 0.05, h.z), q1.setFromAxisAngle(UP, -h.aim), v2.set(r, 1, r)); this.marks.paint(m2, col, good ? 1 : 0.8, 2, 0, wide); const ringR = 1 + (1 - clamp(h.breath / ((PERFECT[0] + PERFECT[1]) / 2))) * 1.5; m2.compose(v1.set(h.x, 0.06, h.z), q1.identity(), v2.set(ringR, 1, ringR)); this.marks.paint(m2, col, 1, 1, 0.86, 0); if (good) this.glow.add(h.x, 1.7, h.z, 5, 0.35, [1, 0.8, 0.3]); }
    if (h.load && !h.holding && this.rand() < 0.4) this.bit({ x: h.x + (this.rand() - 0.5), y: 1.6 + this.rand(), z: h.z + 0.4, vx: 0, vz: 0, vy: 1.6, drop: -1, c: SPRAY[h.load][Math.floor(this.rand() * 3)], size: 0.28, life: 0.5, shape: h.load === 'bubble' ? 3 : 1 });
  }

  // Rolled up in tissue, only the nose sticks out, hopping crossly.
  wrapped(h, sim, s) { const hop = Math.abs(Math.sin(this.t * 7)); const base = new T.Matrix4().compose(v1.set(h.x, hop * 0.35, h.z), q1.setFromEuler(e1.set(0, Math.sin(this.t * 3) * 0.4, Math.sin(this.t * 7) * 0.16)), v2.set(s, s * (0.94 + hop * 0.12), s)); const P = this.parts; m3.multiplyMatrices(base, local(0, 0.12, 0, 0, 0, 0, 1.05)); P.roll.put(m3); const head = new T.Matrix4().multiplyMatrices(base, local(0, 0.95, 0)); P.head.put(head, [1, 0.72, 0.6]); const on = (p, ...a) => { m3.multiplyMatrices(head, local(...a)); P[p].put(m3); }; on('wide', 0, 0, 0); on('nose', 0, 0.44, 0.53, 0, 0, 0, 1.3); on('sad', 0, 0.2, 0.49, 0, 0, 0, 1.2); for (const q of [-1, 1]) on('brow', q * 0.2, 0.82, 0.43, -0.2, 0, q * -0.5); for (const q of [-1, 1]) { m3.multiplyMatrices(base, local(q * 0.2, 0.3, 0.05)); P.shin.put(m3); } }

  effects(sim, dt) {
    for (const b of this.bits) { b.t += dt; const f = Math.exp(-b.drag * dt); b.vx *= f; b.vz *= f; b.vy -= b.drop * dt; if (b.drag > 2) b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.06) { b.y = 0.06; b.vy = 0; if (!b.shape) { b.vx *= 0.8; b.vz *= 0.8; } } const k = 1 - b.t / b.life; if (k > 0) this.specks.add(b.x, b.y, b.z, b.size * (1 + b.grow * (1 - k)), Math.min(1, k * 2.2) * (b.soft || 1), b.c, b.shape === 1 || b.shape > 1 ? 0.001 : b.spin + b.t * 7, b.shape); } this.bits = this.bits.filter((b) => b.t < b.life);
    for (const r of this.rings) { r.t += dt; const k = r.t / r.life; if (k < 1) this.marks.paint(m2.compose(v1.set(r.x, 0.07, r.z), q1.identity(), v2.set(r.r * (0.2 + 0.8 * k), 1, r.r * (0.2 + 0.8 * k))), r.c, 1 - k, 1, 0.7 + k * 0.25, 0); } this.rings = this.rings.filter((r) => r.t < r.life);
    for (const w of this.waves) { const { g } = w; w.t = (w.t || 0) + dt; const k = clamp(w.t / 0.42); this.marks.paint(m2.compose(v1.set(g.x, 0.06, g.z), q1.setFromAxisAngle(UP, -g.a), v2.set(g.reach, 1, g.reach)), w.c, (1 - k) * 0.9, 3, Math.min(1.3, k * 2.2), Math.min(3.2, g.wide)); } this.waves = this.waves.filter((w) => w.t < 0.42);
    for (const f of sim.falling) { const k = clamp(1 - f.h / 18); this.marks.paint(m2.compose(v1.set(f.x, 0.05, f.z), q1.identity(), v2.set(f.r * (0.5 + k * 0.6), 1, f.r * (0.5 + k * 0.6))), [0.16, 0.08, 0.2], 0.25 + k * 0.45, 1, -0.1, 0); }
    for (const q of sim.puddles) { const k = Math.min(1, q.t * 1.5, (q.life - q.t) * 5); const r = q.r * (0.6 + 0.4 * k); for (const [x, z, n] of PUDDLE) { this.marks.paint(m2.compose(v1.set(q.x + x * r, 0.045, q.z + z * r), q1.identity(), v2.set(n * r, 1, n * r)), [0.5, 0.82, 0.32], 0.95 * k, 1, -0.1, 0); } this.marks.paint(m2.compose(v1.set(q.x - 0.25 * r, 0.05, q.z - 0.3 * r), q1.identity(), v2.set(0.3 * r, 1, 0.16 * r)), [0.88, 1, 0.75], 0.9 * k, 1, -0.1, 0); }
    for (const c of sim.clouds) if (this.rand() < 0.8) { const a = this.rand() * 6.28; const r = this.rand() * c.r; this.bit({ x: c.x + Math.cos(a) * r, y: 0.4 + this.rand() * 1.6, z: c.z + Math.sin(a) * r, vx: 0, vz: 0, vy: 0.4, drop: 0, c: this.rand() < 0.4 ? [0.3, 0.26, 0.3] : [0.86, 0.84, 0.88], size: 0.5 + this.rand() * 0.7, life: 0.6 }); }
  }

  camera(h, dt, edit) {
    const s = this.sim; const k = 1 - Math.exp(-dt * 5); const b = h.holding ? clamp(h.breath) : 0; const near = s.lost ? 1.6 : s.won ? 0.9 : 1 + b * 0.24; this.zoom += (near - this.zoom) * k; const after = this.since < 1 ? clamp(2 - this.since * 2) * 0.42 : 0; const hold = Math.max(b * 0.4, after) + (s.lost ? 0.75 : 0); const ahead = s.lost ? 0 : 1; const reach = s.W * 2 > 11.5 ? 0.5 : s.room.id === 'cards' ? 0.26 : 0.42; const x = edit ? this.ex || 0 : mix(clamp(h.x * reach, -2.4, 2.4), h.x + Math.cos(h.aim) * 2.4 * ahead, hold); const z = edit ? this.ez || 0 : mix(h.z * 0.35 - 0.7, h.z - 0.6 + Math.sin(h.aim) * 2 * ahead, hold); this.fx += (x - this.fx) * k; this.fz += (z - this.fz) * k; this.shake = Math.max(0, this.shake - dt * 2.4); const q = this.shake * this.shake * 0.5;
    const w = (edit ? WIDE * 1.35 : WIDE) / this.zoom; const D = w / (2 * Math.tan((FOV * Math.PI) / 360) * 0.5625); const c = this.cam; const jx = Math.sin(this.t * 71) * q; const jy = Math.cos(this.t * 83) * q; c.position.set(this.fx + jx, Math.sin(PITCH) * D + jy + 0.6, this.fz + Math.cos(PITCH) * D); c.lookAt(this.fx + jx, 0.6 + jy, this.fz); c.updateMatrixWorld();
  }
  stop() { this.gl.dispose(); }
}
