// Builds one trip: a winding ribbon sampled every two metres and everything that waits on it.
import { RIDERS } from './riders.js';
import { WORLDS, lapOf, worldOf } from './worlds.js';

export const DS = 2;
export const BACK = 80;
const AFTER = 220;
export function randomizer(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const bump = (t) => Math.sin(Math.PI * clamp(t, 0, 1)) ** 2;

export class Road {
  // extra: things a creator added in edit mode, as { type, s, x }
  constructor(trip, { seed = 1, extra = [], known = null } = {}) {
    this.trip = trip; this.world = worldOf(trip); this.lap = lapOf(trip); this.rand = randomizer(seed * 7919 + trip * 104729 + 13);
    this.K = []; this.W = []; this.H = []; this.items = []; this.coins = []; this.gates = []; this.gaps = []; this.zones = []; this.marks = []; this.plan = [];
    this.half = 4.6; this.heading = 0; this.known = known; this.offered = 0;
    this.hard = clamp(0.35 + trip * 0.055, 0.35, 1.15);
    this.pad(BACK); for (const b of this.beats()) this.beat(b);
    this.end = this.s; this.pad(AFTER); for (const e of extra) if (e.s < this.end) this.put(e.type, e.s, e.x);
    this.items.sort((a, b) => a.s - b.s); this.coins.sort((a, b) => a.s - b.s); this.trace();
  }

  get s() { return this.K.length * DS - BACK; }
  beats() {
    const list = this.world.beats.split(' '); if (!this.lap) return list;
    const more = 'OtfSRLzjoew'.split(''); const out = [];
    list.forEach((b, i) => { out.push(b); if (i % 4 === 2 && b !== 'g') out.push(more[Math.floor(this.rand() * more.length)]); }); return out;
  }

  // Adds road: k(t) curvature, h(t) extra height, w half width
  pad(len, k = () => 0, h = () => 0, w = null) { const n = Math.round(len / DS); for (let i = 0; i < n; i++) { const t = i / n; this.K.push(k(t)); this.H.push(h(t)); this.W.push(w ? w(t) : this.half); } }
  turn(len, r, dir) { const lean = this.heading * dir > 0.75 ? -dir : dir; const k = (lean / r) * 1; this.pad(len, (t) => k * bump(t)); this.heading += (k * len) / 2; return lean; }
  drift(len) { const dir = this.heading > 0.25 ? -1 : this.heading < -0.25 ? 1 : this.rand() < 0.5 ? -1 : 1; const k = dir / (95 + this.rand() * 60); this.pad(len, (t) => k * bump(t)); this.heading += (k * len) / 2; }
  put(type, s, x, more = {}) { const o = { type, s, x, y: 0, at0: x, ...more }; this.items.push(o); return o; }
  line(s, x0, x1, n, { step = 2.6, y = () => 0 } = {}) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; const e = t * t * (3 - 2 * t); this.coins.push({ s: s + i * step, x: x0 + (x1 - x0) * e, y: y(t) }); } }
  side() { return this.rand() < 0.5 ? -1 : 1; }

  beat(b) {
    const s = this.s; this.plan.push({ b, s }); const { rand, half } = this; const { hard, soft, fall, sweep, truck } = this.world; const d = this.side(); const h = this.hard; const lane = () => (rand() * 2 - 1) * (half - 1.4);
    if (b === 's') { this.drift(44); this.line(s + 12, 0, d * 2.2, 9); }
    if (b === 'l' || b === 'r') { const dir = this.turn(58, 46 - h * 8, b === 'l' ? -1 : 1); this.line(s + 14, dir * 1, dir * 2.4, 10); }
    if (b === 'L' || b === 'R') { const dir = this.turn(66, 34 - h * 8, b === 'L' ? -1 : 1); this.line(s + 16, -dir * 1.6, dir * 2.6, 12); this.marks.push({ s: s - 14, x: dir * -1, type: dir > 0 ? 'right' : 'left' }); }
    if (b === 'z') { const r = 38 - h * 8; const dir = this.turn(46, r, d); this.turn(46, r, -dir); this.line(s + 10, dir * 2, -dir * 2, 14, { step: 5 }); }
    if (b === 'g') { this.drift(52); this.gate(s + 30); }
    if (b === 'h') { this.drift(46); for (let i = 0; i < 5; i++) if (i !== 2 + d * 2) this.put(soft, s + 22 + (i % 2) * 4, (i - 2) * 1.7); this.line(s + 8, 0, d * 3.4, 12); }
    if (b === 'o') { this.drift(40); this.put(hard, s + 24, d * 2.1); this.line(s + 14, -d * 2, -d * 2, 7); }
    if (b === 'O') { const n = 2 + (h > 0.6 ? 1 : 0); this.drift(26 + n * 23); for (let i = 0; i < n; i++) { const e = i % 2 ? -d : d; this.put(hard, s + 24 + i * 23, e * 2.4); if (h > 0.5) this.put(hard, s + 24 + i * 23, e * 0.7); this.line(s + 20 + i * 23, -e * 2, -e * 2, 4); } }
    if (b === 'c') { this.drift(50); for (let i = 0; i < 3; i++) this.put('cow', s + 22 + i * 9, d * (i === 1 ? -2.4 : 2 - i * 0.5), { walk: i === 1 ? 0.7 * d : -0.5 * d }); this.line(s + 18, 0, -d * 0.4, 9); }
    if (b === 't') { this.drift(78); this.put(truck, s + 62, -2.3, { go: -9 }); this.put(truck, s + 100, 2.3, { go: -9, late: true }); this.line(s + 20, 2.4, 2.4, 7); this.line(s + 46, -2.2, -2.2, 7); }
    if (b === 'v') { this.drift(80); this.put('slow', s + 26, d * 1.9, { go: 6 }); this.line(s + 34, -d * 2.6, -d * 2.6, 10); }
    if (b === 'j') { this.drift(64); const x = lane() * 0.6; this.put('ramp', s + 22, x); this.air(s + 25, x); }
    if (b === 'J') { this.drift(76); this.put('ramp', s + 28, 0, { wide: true }); this.gaps.push([s + 31, s + 39]); this.air(s + 31, 0); }
    if (b === 'f') { this.drift(74); for (let i = 0; i < 4; i++) this.put(fall, s + 22 + i * 13, lane(), { drop: true }); }
    if (b === 'w') { const dir = d; this.drift(64); this.zones.push({ type: 'wind', s0: s + 8, s1: s + 58, dir }); this.line(s + 16, -dir * 2, -dir * 2.4, 12); }
    if (b === 'i') { const dir = this.turn(62, 48, d); this.zones.push({ type: 'ice', s0: s + 12, s1: s + 48 }); this.line(s + 14, dir * 1.4, dir * 2, 9); }
    if (b === 'n') { this.pad(54, () => 0, () => 0, (t) => half - 1.7 * Math.min(1, Math.min(t, 1 - t) * 5)); this.line(s + 12, 0, 0, 12); }
    if (b === 'e') { this.drift(64); for (let i = 0; i < 3; i++) this.put('geyser', s + 20 + i * 15, (i % 2 ? -d : d) * (1.2 + rand()), { beat: rand() * 2 }); }
    if (b === 'b') { this.pad(78, () => 0, (t) => 2.1 * Math.sin(t * Math.PI * 3) ** 2); for (let i = 0; i < 3; i++) this.line(s + 11 + i * 26, 0, 0, 4, { y: () => 0.4 }); }
    if (b === 'S') { this.drift(72); for (let i = 0; i < 3; i++) this.put(sweep, s + 26 + i * 16, d * (i % 2 ? -1 : 1) * 7.5, { sweep: true, dir: i % 2 ? 1 * d : -1 * d }); }
    if (b === 'B') { this.drift(70); for (let i = 0; i < 3; i++) { const x = (i - 1) * d * 1.8; this.put('bouncer', s + 18 + i * 20, x); this.air(s + 20 + i * 20, x, 5, 2.2); } }
    if (b === 'X') this.big(s, d);
  }
  air(s, x, n = 7, y = 3) { this.line(s, x, x, n, { step: 2, y: (t) => 0.9 + y * 4 * t * (1 - t) * 0.8 }); }

  // The moment each place is remembered for
  big(s, d) {
    const { rand, half, world: { id, fall, sweep, truck, hard } } = this; const lane = () => (rand() * 2 - 1) * (half - 1.3);
    if (id === 'hills' || id === 'pass') { this.drift(110); this.zones.push({ type: 'big', id: 'rocks', s0: s, s1: s + 100 }); for (let i = 0; i < 7; i++) this.put(fall, s + 24 + i * 11, lane(), { drop: true }); }
    if (id === 'jungle') { this.pad(116); this.zones.push({ type: 'big', id: 'bridge', s0: s, s1: s + 110 }); this.put('ramp', s + 24, 0, { wide: true }); this.gaps.push([s + 27, s + 36]); this.air(s + 27, 0); this.put('ramp', s + 72, 0, { wide: true, big: true }); this.gaps.push([s + 75, s + 90]); this.air(s + 75, 0, 9, 4); }
    if (id === 'desert') { this.pad(130); this.zones.push({ type: 'big', id: 'canyon', s0: s, s1: s + 124 }); this.line(s + 8, 0, 0, 9); this.put('ramp', s + 40, 0, { wide: true, huge: true }); this.gaps.push([s + 44, s + 76]); this.air(s + 44, 0, 17, 9); }
    if (id === 'snow') { this.turn(60, 60, d); this.turn(60, 60, -d); this.zones.push({ type: 'chase', id: 'snowball', s0: s, s1: s + 116 }); for (let i = 0; i < 4; i++) { this.put('snowman', s + 34 + i * 20, lane() * 0.8); this.line(s + 26 + i * 20, 0, 0, 3); } }
    if (id === 'volcano') { this.drift(120); this.zones.push({ type: 'big', id: 'erupt', s0: s, s1: s + 112 }); for (let i = 0; i < 9; i++) this.put(i % 3 === 2 ? 'geyser' : fall, s + 24 + i * 9.5, lane(), i % 3 === 2 ? { beat: rand() * 2 } : { drop: true }); }
    if (id === 'city') { this.pad(120); this.zones.push({ type: 'big', id: 'donut', s0: s, s1: s + 116 }); this.line(s + 8, 0, 0, 9); this.put('ramp', s + 40, 0, { wide: true, huge: true }); this.put('hoop', s + 60, 0); this.gaps.push([s + 44, s + 74]); this.air(s + 44, 0, 17, 9); }
    if (id === 'park') { this.pad(150, (t) => (d / 60) * Math.sin(t * Math.PI * 4), (t) => 7 * Math.sin(t * Math.PI * 2) ** 2); this.zones.push({ type: 'big', id: 'coaster', s0: s, s1: s + 146 }); for (let i = 0; i < 6; i++) this.line(s + 10 + i * 23, 0, 0, 5, { y: () => 0.5 }); }
    if (id === 'dino') { this.drift(128); this.zones.push({ type: 'big', id: 'rex', s0: s, s1: s + 118, at: s + 70 }); this.put('rexleg', s + 70, 2.75); this.put('rexleg', s + 70, -2.75); this.put('fern', s + 34, d * 2); this.put('fern', s + 46, -d * 2); this.line(s + 40, 0, 0, 14); this.put('raptor', s + 104, 7.5 * d, { sweep: true, dir: -d }); }
    if (id === 'sea') { this.drift(110); this.zones.push({ type: 'big', id: 'whale', s0: s, s1: s + 100 }); this.put('whale', s + 48, -16 * d, { arc: true, dir: d }); this.line(s + 24, 0, 0, 14); this.put(sweep, s + 78, 7.5 * d, { sweep: true, dir: -d }); }
    if (id === 'sky') { this.pad(130); this.zones.push({ type: 'big', id: 'rainbow', s0: s, s1: s + 126 }); for (let i = 0; i < 3; i++) { this.put('bouncer', s + 22 + i * 34, 0, { wide: true }); this.gaps.push([s + 27 + i * 34, s + 40 + i * 34]); this.air(s + 24 + i * 34, 0, 9, 4); } }
    if (id === 'moon') { this.pad(140); this.zones.push({ type: 'big', id: 'ufo', s0: s, s1: s + 130 }); this.line(s + 8, 0, 0, 7); this.put('ramp', s + 34, 0, { wide: true, big: true }); this.gaps.push([s + 38, s + 66]); this.air(s + 38, 0, 17, 5); for (let i = 0; i < 3; i++) this.put(fall, s + 86 + i * 14, lane(), { drop: true }); this.put(truck, s + 150, d * 2.2, { go: -5, late: true }); }
  }

  gate(s) {
    const at = this.trip % WORLDS.length; const open = Object.keys(RIDERS).filter((k) => RIDERS[k].from <= (this.lap ? 99 : at) && k !== 'cow'); const fresh = open.filter((k) => RIDERS[k].from === at && !this.lap);
    const pool = open.slice(); const take = (list) => { const i = Math.floor(this.rand() * list.length); return list[i]; };
    let a = this.offered < 2 && fresh.length > this.offered ? fresh[this.offered] : take(pool); let b = a; for (let i = 0; b === a && i < 40; i++) b = this.trip === 0 && this.offered === 0 ? 'grandpa' : take(pool); if (a === b) b = 'grandpa'; if (this.trip === 0 && this.offered === 0) a = 'hen';
    this.offered++; if (this.rand() < 0.5) [a, b] = [b, a]; this.gates.push({ s, left: a, right: b, x: 2.3 });
  }

  trace() {
    const n = this.K.length; this.X = new Float32Array(n); this.Y = new Float32Array(n); this.Z = new Float32Array(n); this.A = new Float32Array(n); let x = 0; let z = 0; let a = 0; const slope = { hills: -0.03, pass: 0.06, jungle: -0.03, desert: -0.02, snow: -0.08, volcano: 0.06, city: 0, park: 0, dino: 0.03, sea: 0, sky: 0.05, moon: 0 }[this.world.id];
    // one pass of smoothing takes the corners off humps
    const H = this.H.map((h, i) => (h + (this.H[i - 1] ?? h) + (this.H[i + 1] ?? h)) / 3);
    for (let i = 0; i < n; i++) { this.X[i] = x; this.Z[i] = z; this.A[i] = a; this.Y[i] = H[i] + slope * i * DS; a += this.K[i] * DS; x += Math.sin(a) * DS; z -= Math.cos(a) * DS; }
    this.n = n;
  }
  // Point on the road, x metres to the right of the middle
  at(s, x = 0, out = {}) {
    const f = clamp((s + BACK) / DS, 0, this.n - 2); const i = Math.floor(f); const t = f - i; const mix = (A) => A[i] + (A[i + 1] - A[i]) * t; const a = mix(this.A);
    out.a = a; out.x = mix(this.X) + Math.cos(a) * x; out.z = mix(this.Z) + Math.sin(a) * x; out.y = mix(this.Y); out.k = mix(this.K); out.w = mix(this.W); out.slope = (this.Y[i + 1] - this.Y[i]) / DS; return out;
  }
  inGap(s) { for (const g of this.gaps) if (s > g[0] && s < g[1]) return g; return null; }
}
