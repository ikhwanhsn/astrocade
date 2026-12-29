// The scene: the seat, whoever sits on it, the friends made so far, the hand, the sparkles and the camera.
import * as T from '../vendor/three.js';
import { Animal, ease } from './animal.js';
import { PLACES } from './cast.js';
import { Hand } from './hand.js';
import { Kit, ring, spin } from './kit.js';
import { TOUCH, backdrop, dots, flat, press, shared, solid } from './shade.js';
import { LOOKS, build, rgb } from './scenery.js';

const MAX = 420; const SEATS = { 1: [[0, 0, 0, 1]], 2: [[-0.86, 0, 0, 0.83], [0.86, 0, 0, 0.83]], 3: [[-0.92, 0, 0.35, 0.74], [0, 1.42, -1.1, 0.8], [0.92, 0, 0.35, 0.74]] };
const HIGH = { 1: 5.5, 2: 5.9, 3: 6.3 }; export const HEARTS = [[1, 0.36, 0.5], [1, 0.55, 0.66], [1, 0.8, 0.86]]; export const CONFETTI = [[1, 0.36, 0.5], [1, 0.82, 0.25], [0.4, 0.8, 1], [0.6, 0.9, 0.45], [0.75, 0.5, 1]];
const v = new T.Vector3();

export class Stage {
  constructor(canvas) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.gl.outputColorSpace = T.LinearSRGBColorSpace; this.gl.toneMapping = T.NoToneMapping; this.gl.setPixelRatio(1); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 720 / 1280, 0.5, 60); this.k = 1; this.quality(1);
    this.back = new T.Mesh(new T.PlaneGeometry(2, 2), backdrop()); this.back.frustumCulled = false; this.back.renderOrder = -10; this.scene.add(this.back); this.props = new T.Mesh(new T.PlaneGeometry(1, 1), solid(press())); this.props.frustumCulled = false; this.scene.add(this.props); this.made = {};
    const seat = new Kit().add(spin([[0, -0.02], [0.92, 0], [1.02, -0.1], [1.02, -0.26], [0.92, -0.36], [0, -0.36]], 30), [1, 1, 1]).add(ring(1.0, 0.045, 7, 34), [1, 0.93, 0.7], { at: [0, -0.05, 0], turn: [Math.PI / 2, 0, 0] }).add(ring(1.0, 0.045, 7, 34), [1, 0.93, 0.7], { at: [0, -0.32, 0], turn: [Math.PI / 2, 0, 0] }).done(); const coil = new Kit(); const pts = []; for (let i = 0; i <= 60; i++) pts.push([Math.cos(i * 0.62) * 0.34, -i / 60, Math.sin(i * 0.62) * 0.34]); coil.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 110, 0.045, 6, false), [0.75, 0.78, 0.86]); const cg = coil.done();
    this.seats = [0, 1, 2].map(() => { const g = new T.Group(); const own = press(); own.uTintA.value = 1.6; const m = new T.Mesh(seat, solid(own)); m.frustumCulled = false; const c = new T.Mesh(cg, solid(press())); c.frustumCulled = false; c.position.y = -0.3; g.add(m); g.add(c); const sh = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), flat()); sh.frustumCulled = false; this.scene.add(sh); this.scene.add(g); return { g, m, c, own, sh, y: 0, v: 0, on: 0, at: [0, 0, 0, 1] }; });
    this.hand = new Hand(); this.scene.add(this.hand.root); this.here = new Map(); this.crowd = []; this.leaving = []; this.high = 5.5; this.mid = 1.0; this.shake = 0; this.zoom = 0; this.trail = []; this.last = null; this.touchZ = 1; this.dots_();
  }
  quality(k) { this.k = k; this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); this.sharp = k; }
  get shells() { return this.k > 0.85 ? 11 : this.k > 0.65 ? 8 : 6; }
  dots_() { const g = new T.BufferGeometry(); this.dp = new Float32Array(MAX * 3); this.dd = new Float32Array(MAX * 4); this.dc = new Float32Array(MAX * 3); g.setAttribute('position', new T.BufferAttribute(this.dp, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aD', new T.BufferAttribute(this.dd, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aC', new T.BufferAttribute(this.dc, 3).setUsage(T.DynamicDrawUsage)); this.points = new T.Points(g, dots()); this.points.frustumCulled = false; this.points.renderOrder = 9; this.scene.add(this.points); this.bits = []; }
  burst(p, n, { speed = 3, colors = [[1, 1, 1]], size = 0.2, life = 0.7, shape = 0, up = 1, drop = 5, drag = 1, spread = 0.2 } = {}) { for (let i = 0; i < n && this.bits.length < MAX; i++) { const a = Math.random() * 6.28; const e = Math.random(); const s = speed * (0.4 + Math.random() * 0.8); this.bits.push({ x: p.x + (Math.random() - 0.5) * spread, y: p.y + (Math.random() - 0.5) * spread, z: p.z + 0.1, vx: Math.cos(a) * s * 0.8, vy: Math.sin(a) * s * 0.7 + up * speed * 0.6, vz: e * s * 0.6, c: colors[Math.floor(Math.random() * colors.length)], size: size * (0.7 + Math.random() * 0.6), life: life * (0.7 + Math.random() * 0.6), t: 0, shape, r: Math.random() * 6.28, w: (Math.random() - 0.5) * 9 * (shape === 5 ? 0.12 : 1), drop, drag }); } }

  enter(place, lap = 0) {
    const L = LOOKS[PLACES[place % PLACES.length].id]; const u = this.back.material.uniforms; const set = (k, h) => u[k].value.set(...rgb(h)); set('uTop', L.top); set('uBot', L.bot); set('uHill', L.hill); set('uHill2', L.hill2); set('uGround', L.ground); set('uGround2', L.ground2); u.uKind.value = lap % 2 && L.kind < 2 ? 2 : L.kind; if (lap % 2 && L.kind < 2) { set('uTop', 0x1a1f52); set('uBot', 0x8a5aa8); } shared.uSunC.value.set(...L.sun); shared.uSky.value.set(...L.sky);
    const id = PLACES[place % PLACES.length].id; this.props.geometry = this.made[id] || (this.made[id] = build(id)); this.slide = 1; for (const s of this.seats) s.own.uTintC.value.set(...rgb(L.seat)); this.look = L; for (const a of this.crowd) { a.out = true; } this.leaving.push(...this.crowd); this.crowd = [];
  }
  clear() { for (const a of [...this.here.values(), ...this.crowd, ...this.leaving]) this.scene.remove(a.root); this.here.clear(); this.crowd = []; this.leaving = []; this.bits = []; }
  // A new set of visitors drops in
  beat(list, looks = {}, big = 1) {
    this.n = list.length; const spots = SEATS[this.n]; list.forEach((w, i) => { const a = new Animal(w.fool === 'toy' ? TOYS[w.uid % TOYS.length] : w.id, { fool: w.fool, gold: w.gold, over: looks[w.id] || null }); const s = spots[i]; a.full = s[3] * (w.boss ? 1.3 : 1) * (w.boss ? 1 + (big - 1) * 0.4 : big); a.size = a.full; a.seat = i; a.home = s; a.pos = [s[0], s[1] + 5.5, s[2]]; a.fall = 0; a.delay = i * 0.07; a.boss = w.boss; a.act(0.001, { mood: 'in', m: 0 }); this.scene.add(a.root); this.here.set(w.uid, a); this.seats[i].at = s; a.detail(Math.round(this.shells * (this.n === 1 ? 1 : this.n === 2 ? 0.68 : 0.5))); if (w.gold) a.own.uTintA.value = 0.72; });
    this.boss = list.some((w) => w.boss);
  }
  // The title opens with somebody already there
  settle() { this.slide = 0; for (const a of this.here.values()) { a.pos[1] = a.home[1] + 0.35; a.delay = 0; } }
  of(w) { return this.here.get(w.uid); }
  land(a, big) { const s = this.seats[a.seat]; s.v -= big ? 5 : 3; a.sq = -0.3; a.sqv = 0; if (big) this.shake = 1; }
  spring(w, dir) { const a = this.of(w); if (!a) return; const s = this.seats[a.seat]; s.v += 16; a.flung = true; a.vel = [dir * 3.4, 11, 1.5]; a.wspin = -dir * 11; }
  hopOff(w, dir) { const a = this.of(w); if (!a) return; a.vel = [dir * 3.6, 3.2, -0.6]; a.dir = dir; }
  // A new friend goes to sit at the back
  join(w) { const a = this.of(w); if (!a) return; this.here.delete(w.uid); a.from = a.pos.slice(); a.fromSize = a.size; a.fly = 0; const used = this.crowd.map((c) => c.place); let p = 0; while (used.includes(p)) p++; if (p > 5) { const old = this.crowd.shift(); p = old.place; old.out = true; this.leaving.push(old); } a.place = p; this.crowd.push(a); a.detail(3); a.slots = null; a.touch([]); }

  ray(px, py) { const x = (px / 720) * 2 - 1; const y = 1 - (py / 1280) * 2; v.set(x, y, 0.5).unproject(this.cam); this.dir = v.sub(this.cam.position).normalize().clone(); return this.dir; }
  pick(px, py, list) { const d = this.ray(px, py); let best = null; for (const w of list) { const a = this.of(w); if (!a) continue; const h = a.hit(this.cam.position, d); if (h && (!best || h.far < best.far)) best = { ...h, v: w.slot, w }; } return best; }
  at(x, y, z) { v.set(x, y, z).project(this.cam); return [(v.x * 0.5 + 0.5) * 720, (0.5 - v.y * 0.5) * 1280]; }
  topOf(w) { const a = this.of(w); return a ? this.at(a.pos[0] + 0.72 * a.size, a.pos[1] + (a.top - 0.18) * a.size, a.pos[2] + 0.2) : null; }

  // finger: { p: world point, w: visitor, vx, vy } while it is on fur; idle: where the hand waits
  draw(dt, { visitors = [], finger = null, idle = null, time = 0, hand = true, shades = false } = {}) {
    const real = Math.min(dt, 0.05); shared.uTime.value += real; const target = HIGH[this.n || 1] * (this.boss ? 1.1 : 1) - this.zoom * 0.7; this.high = ease(this.high, target, 5, real); this.mid = ease(this.mid, this.n === 3 ? 1.55 : this.boss ? 1.45 : 1.05, 5, real); this.zoom = Math.max(0, this.zoom - real * 1.5); this.shake = Math.max(0, this.shake - real * 2.4); this.slide = ease(this.slide || 0, 0, 5, real); const sh = this.shake * this.shake * 0.16; const t = shared.uTime.value; const far = this.high / 2 / Math.tan((13 * Math.PI) / 180);
    this.cam.position.set(Math.sin(t * 71) * sh, this.mid + 0.5 + Math.sin(t * 57) * sh, far); this.cam.lookAt(Math.sin(t * 71) * sh * 0.6, this.mid - 0.12, 0); this.cam.updateMatrixWorld(); this.back.material.uniforms.uSlide.value = this.slide * 1.2; this.props.position.x = this.slide * 7; this.props.position.y = -0.95;
    for (let i = 0; i < 3; i++) { const s = this.seats[i]; const on = i < (this.n || 1); s.on = ease(s.on, on ? 1 : 0, 12, real); s.v += (-s.y * 210 - s.v * 9) * real; s.y = Math.max(-0.3, Math.min(1.6, s.y + s.v * real)); const [x, y, z, k] = s.at; const sc = k * (this.boss ? 1.25 : 1); s.g.visible = s.on > 0.02; s.sh.visible = s.g.visible; s.g.position.set(x + this.slide * 5, y + s.y - (1 - s.on) * 1.6, z); s.g.scale.setScalar(sc); s.c.scale.y = Math.max(0.1, (y + s.y + 0.95 - 0.3 * sc) / sc); s.sh.position.set(x + this.slide * 5, -0.93, z); s.sh.scale.set(1.5 * sc, 1, 0.8 * sc); }
    // fur under the finger, and the strokes left behind
    if (finger) { const s = Math.min(1, real * 16); if (!this.last) this.last = { a: 0, p: finger.p.clone(), uid: finger.w.uid }; const l = this.last; if (l.p.distanceTo(finger.p) > 0.22 || l.uid !== finger.w.uid) { this.trail.unshift({ x: l.p.x, y: l.p.y, z: l.p.z, a: 0.95, dx: l.dx || 0, dy: l.dy || 0, uid: l.uid }); this.trail.length = Math.min(this.trail.length, TOUCH - 1); l.p.copy(finger.p); l.uid = finger.w.uid; } l.a += (1 - l.a) * s; const lim = (x) => Math.max(-0.5, Math.min(0.5, x * 0.075)); l.dx = ease(l.dx || 0, lim(finger.vx), 14, real); l.dy = ease(l.dy || 0, lim(finger.vy), 14, real); this.now = { x: finger.p.x, y: finger.p.y, z: finger.p.z, a: l.a, dx: l.dx, dy: l.dy, uid: finger.w.uid }; } else { this.last = null; if (this.now) { this.now.a *= Math.exp(-9 * real); if (this.now.a < 0.02) this.now = null; } } for (const r of this.trail) r.a *= Math.exp(-1.1 * real);
    for (const w of visitors) {
      const a = this.of(w); if (!a) continue; const s = a.home; const seatY = s[1] + this.seats[a.seat].y;
      if (w.mood === 'gone') { if (a.flung || a.dir) { this.here.delete(w.uid); this.leaving.push(a); } continue; }
      if (a.vel) { this.toss(a, real); } else if (a.delay > 0) a.delay -= real; else if (a.fall !== null) { a.fall += real; const y = s[1] + 5.5 - 30 * a.fall * a.fall; if (y <= seatY) { a.fall = null; a.pos[1] = seatY; this.land(a, w.boss); if (this.onLand) this.onLand(w); } else a.pos[1] = y; } else { a.pos[1] = seatY; }
      if (w.mood === 'melt') a.pos[1] = seatY + Math.abs(Math.sin(w.t * 9)) * 0.28 * (1 - Math.min(1, w.t / 0.95) * 0.4); const held = finger && finger.w === w; if (held) a.sq = ease(a.sq, -0.02 - Math.min(0.05, Math.hypot(finger.vx, finger.vy) * 0.004), 8, real);
      a.act(real, { mood: w.mood, m: w.t, warn: w.warn || 1, liked: held ? w.liked : 0, held: !!held && w.on > 0, hand: this.hand.root.position, g: w.g, love: w.love, dir: a.dir, flung: a.flung, shades }); a.touch(this.now && this.now.uid === w.uid ? [this.now, ...this.trail.filter((r) => r.uid === w.uid)] : [null, ...this.trail.filter((r) => r.uid === w.uid)]);
    }
    const mid = this.n > 1 ? 1.95 : 1.42; for (const a of this.crowd) { const side = a.place % 2 ? 1 : -1; const row = Math.floor(a.place / 2); const to = [side * (mid + row * 0.42 + (row === 1 ? 0.12 : 0)), -0.62 + row * 0.62, -1.5 - row * 0.75]; if (a.fly < 1) { a.fly = Math.min(1, a.fly + real * 1.9); const k = a.fly; for (let i = 0; i < 3; i++) a.pos[i] = a.from[i] + (to[i] - a.from[i]) * k; a.pos[1] += Math.sin(k * Math.PI) * 1.3; a.size = a.fromSize + (0.46 - a.fromSize) * k; a.spin = Math.sin(k * Math.PI) * side * -0.5; if (k === 1) { a.sq = -0.25; a.spin = 0; } } else { a.pos = [ease(a.pos[0], to[0], 5, real), to[1] + Math.abs(Math.sin(t * 2.6 + a.place)) * 0.05, to[2]]; } a.act(real, { mood: 'friend', m: 0, hand: this.hand.root.position, love: null }); }
    this.leaving = this.leaving.filter((a) => { if (a.out) { a.pos[0] -= real * 9; } else this.toss(a, real); a.act(real, { mood: a.out ? 'friend' : 'off', m: 0, dir: a.dir, flung: a.flung }); if (Math.abs(a.pos[0]) > 7 || a.pos[1] < -5) { this.scene.remove(a.root); return false; } return true; });
    const h = this.hand; if (hand) { h.root.visible = true; if (finger) h.move(real, [finger.p.x, finger.p.y + 0.04, finger.p.z + 0.16], { touch: true, vx: finger.vx, vy: finger.vy, turn: finger.turn || 0 }); else { const w = idle || [0.35, this.mid - this.high * 0.31, 1.5]; h.move(real, [w[0] + Math.sin(t * 1.6) * 0.05, w[1] + Math.sin(t * 2.3) * 0.05, w[2]]); } } else h.root.visible = false;
    if (this.help && this.of(this.help)) { if (!this.helper) { this.helper = new Hand('robot'); this.scene.add(this.helper.root); } const a = this.of(this.help); this.helper.root.visible = true; this.helper.move(real, [a.pos[0] - 0.92 * a.size + Math.sin(t * 7) * 0.1, a.pos[1] + 1.15 * a.size + Math.cos(t * 7) * 0.12, 0.75], { touch: true, vx: Math.cos(t * 7) * 2, size: 0.62, turn: -1.3 }); } else if (this.helper) this.helper.root.visible = false;
    const { bits } = this; let n = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= b.drop * dt; const q = Math.exp(-b.drag * dt); b.vx *= q; b.vy *= q; b.vz *= q; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt; } for (const b of bits) { this.dp.set([b.x, b.y, b.z], n * 3); const q = b.t / b.life; this.dd.set([Math.min(1, (1 - q) * 2.5), b.r, b.size * (b.shape === 1 || b.shape === 3 ? 0.5 + q : Math.min(1, b.t * 12)), b.shape], n * 4); this.dc.set(b.c, n * 3); n++; } const g = this.points.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = g.attributes.aC.needsUpdate = true; this.points.material.uniforms.uPx.value = (1280 * this.k) / 2 / Math.tan((13 * Math.PI) / 180);
    this.gl.render(this.scene, this.cam);
  }
  toss(a, dt) { a.vel[1] -= 22 * dt; for (let i = 0; i < 3; i++) a.pos[i] += a.vel[i] * dt; if (a.wspin) a.spin += a.wspin * dt; if (!a.flung && a.pos[1] < -0.8 && a.vel[1] < 0) { a.pos[1] = -0.8; a.vel[1] = 4.4; a.sq = -0.2; } }
  stop() { this.gl.dispose(); }
}
const TOYS = ['puppy', 'cat', 'bunny', 'bear', 'fox'];
