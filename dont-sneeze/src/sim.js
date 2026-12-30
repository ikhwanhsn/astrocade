// The rules, without any drawing. x grows to the right, z towards the player, y up. An aim is an angle: 0 is right, a quarter turn is down.
import { KINDS, LOADS } from './kinds.js';
import { delivery } from './rooms.js';

const TAU = Math.PI * 2;
const SLOW = 0.3; // how fast the world goes while he breathes in
export const PERFECT = [0.8, 1.25]; // the breath that makes a perfect sneeze, wide enough for a thumb that lifts late
export const BURST = 1.5; // it comes out by itself
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turnTo = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export function randomizer(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Sim {
  // room: { w, d, hero: [x, z], goal, things: [{ type, x, z, y, face }], folk: [{ who, x, z, job }] }
  constructor(room, { tuning, seed = 1, on = () => {}, kit = {} }) {
    this.kit = kit; this.room = room; this.tune = tuning; this.on = on; this.rand = randomizer(seed); this.t = 0;
    this.gravity = 24 * (room.pull || 1); this.W = room.w / 2; this.D = room.d / 2;
    this.hero = { x: room.hero[0], z: room.hero[1], y: 0, vx: 0, vz: 0, vy: 0, aim: room.face ?? Math.PI / 2, breath: 0, holding: false, spin: 0, turn: 0, dizzy: 0, safe: 1.5, load: null, shots: 0 };
    this.hearts = tuning.hearts + (kit.soup || 0); this.puddles = []; this.hic = 1.5; this.money = 0; this.wrecked = 0; this.total = 0; this.chain = 0; this.chainT = 0; this.bill = {}; this.sneezes = 0; this.best = 0; this.won = false; this.lost = false; this.woken = false; this.idle = 0;
    this.gusts = []; this.clouds = []; this.later = [];
    this.things = room.things.map((o) => this.make(o)); this.folk = room.folk.map((o) => this.person(o)); this.wave = 0; this.waves = [...(room.waves || [])];
    this.grid = new Map(); for (const o of this.things) this.file(o);
    this.total = this.things.reduce((a, o) => a + o.worth, 0) || 1; this.goal = room.goal; this.brew();
    this.clear = false; this.round = 0; this.falling = []; this.need = 1; this.got = 0; this.safe = 0; this.dropped = 0;
  }

  make({ type, x, z, y = 0, face = 0, yaw = 0, look = 0, lean = 0 }) {
    const k = KINDS[type]; const side = Math.abs(Math.sin(face)) > 0.7;
    return { k, type, x, y, z, face, yaw, look, lean, r: k.r, h: k.h, m: k.m, v: k.v, worth: Math.pow(k.v, 0.42), w: k.w ? (side ? k.d : k.w) : 0, d: k.w ? (side ? k.w : k.d) : 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, wa: 0, wb: 0, state: 'idle', done: false, tough: k.tough || 0, lit: 0, bub: 0, tip: null, hue: this.rand() };
  }
  person({ who, x, z, job = 'guest', wait = 0, late = false, face = Math.PI / 2, sits = false }) {
    return { who, x, z, y: 0, job, wait, late, face, sits, vx: 0, vy: 0, vz: 0, r: 0.42, h: 1.8, m: 1.1, state: 'up', down: 0, tilt: 0, roll: 0, wt: 0, itch: 0, ice: 0, bub: 0, lit: 0, mad: job === 'chase' ? 0 : -1, roam: this.rand() * TAU, step: this.rand() * 9, done: false, seed: this.rand() };
  }

  // ---- finding things
  key(x, z) { return Math.floor(x / 1.5) * 1000 + Math.floor(z / 1.5); }
  file(o) { const k = this.key(o.x, o.z); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); o.cell = k; }
  unfile(o) { const l = this.grid.get(o.cell); if (l) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } o.cell = null; }
  near(x, z, r, each) { const n = Math.ceil((r + 1.5) / 1.5); const cx = Math.floor(x / 1.5); const cz = Math.floor(z / 1.5); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = this.grid.get((cx + i) * 1000 + cz + j); if (l) for (let q = l.length - 1; q >= 0; q--) if (l[q]) each(l[q]); } }
  gap(o, x, z) { if (!o.w) return Math.hypot(x - o.x, z - o.z) - o.r; return Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w / 2), Math.max(0, Math.abs(z - o.z) - o.d / 2)); }
  floorAt(x, z, y) { let top = 0; this.near(x, z, 0.1, (o) => { if (o.state === 'idle' && !o.tip && o.m >= 1 && o.y + o.h <= y + 0.12 && o.y + o.h > top && this.gap(o, x, z) <= 0) top = o.y + o.h; }); return top; }

  // ---- the encore: once a place is cleared, more keeps falling in, worth more each round (what was left of the place keeps its price). He can leave whenever he likes;
  // losing the last heart loses what the encore made, never the place.
  get rate() { return (this.room.rate || 1) * (this.round + 1); }
  get pot() { return this.clear ? this.money - this.safe : 0; }
  // how full the bar is
  get part() { return Math.min(1, this.clear ? this.got / (this.need * 0.75) : this.wrecked / (this.goal * this.total)); }
  open() { this.clear = true; this.safe = this.money; this.on('clear'); this.next(); }
  leave() { if (!this.clear || this.won || this.lost) return; this.won = true; this.on('won'); }
  next() {
    this.round++; this.got = 0; this.need = 0; this.rest = 0; const lots = delivery(this.room.n || 0, this.round, this.rand); const types = new Set(lots.flatMap((l) => l.things.map((o) => o.type)));
    // old wreckage makes room
    for (const o of this.things) if (o.state === 'rest' && (types.has(o.type) || this.things.length > 260)) o.state = 'gone'; this.things = this.things.filter((o) => o.state !== 'gone'); const spots = [];
    lots.forEach((lot, i) => {
      const { r } = lot; const [x, z] = this.spot(r, spots); spots.push({ x, z, r }); const sum = lot.things.reduce((a, o) => a + KINDS[o.type].v, 0); const price = lot.pick ? 1 : (this.safe * 0.02) / (this.room.rate || 1) / sum;
      const things = lot.things.map((t) => { const o = this.make({ ...t, x: x + t.x, z: z + t.z }); o.state = 'drop'; o.base = o.y; o.v = Math.max(1, Math.round(o.v * price)); if (!lot.pick) { o.round = this.round; this.need += o.worth; } return o; }); this.things.push(...things); this.falling.push({ things, x, z, r, h: 13 + i * 5, v: 9 });
    });
    const foes = this.folk.filter((p) => p.job === 'chase').length; const who = (this.room.folk.find((p) => p.job === 'chase') || { who: 'nurse' }).who; const more = Math.min(10 - foes, 1 + Math.floor(this.round / 2)); for (let i = 0; i < more; i++) { const side = this.rand() < 0.5 ? -1 : 1; this.folk.push(this.person({ who: i % 2 ? who : 'nurse', job: 'chase', late: true, x: side * (this.W - 0.7), z: (this.rand() < 0.5 ? -1 : 1) * (this.D - 0.8), wait: 1 + i * 1.5 })); }
    this.on('round', this.round);
  }
  // Somewhere free, near enough to sneeze at and not on his head
  spot(r, taken) {
    const h = this.hero; let best = [0, 0]; let top = -1e9; for (let i = 0; i < 40; i++) { const x = (this.rand() * 2 - 1) * (this.W - r - 0.4); const z = (this.rand() * 2 - 1) * (this.D - r - 0.6); const d = Math.hypot(x - h.x, z - h.z) - r; let s = d < 2 ? (d - 2) * 6 : -Math.max(0, d - 4.5); for (const q of taken) s -= Math.max(0, r + q.r + 0.3 - Math.hypot(x - q.x, z - q.z)) * 8; for (const o of this.things) if (o.state === 'idle' && o.m >= 1) s -= Math.max(0, r - this.gap(o, x, z)) * 3; if (s > top) { top = s; best = [x, z]; } } return best;
  }
  drops(dt) {
    for (const f of this.falling) {
      f.v += 26 * dt; f.h = Math.max(0, f.h - f.v * dt); for (const o of f.things) o.y = o.base + f.h; if (f.h > 0) continue; const h = this.hero;
      this.near(f.x, f.z, f.r + 0.4, (o) => { if (o.state === 'idle' && !o.tip && this.gap(o, f.x, f.z) < f.r) { const a = Math.atan2(o.z - f.z, o.x - f.x); this.wake(o, Math.cos(a) * 4, 4, Math.sin(a) * 4, null); } }); for (const o of this.things) if (o.state === 'rest' && Math.hypot(o.x - f.x, o.z - f.z) < f.r + 0.3) o.state = 'gone';
      for (const o of f.things) { o.state = 'idle'; this.file(o); } for (const p of this.folk) if (p.state === 'up' && !p.wait && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 0.4) { this.knock(p, (p.x - f.x) * 4, 5, (p.z - f.z) * 4, null); this.on('bonk', p); }
      const d = Math.hypot(h.x - f.x, h.z - f.z); if (d < f.r + 0.5 && !h.holding && h.y < 1) { const k = 7 / (d || 1); h.vx = (h.x - f.x) * k; h.vz = (h.z - f.z) * k; h.vy = 4; h.y = 0.05; h.air = true; h.safe = Math.max(h.safe, 0.6); } this.on('drop', f);
    }
    this.falling = this.falling.filter((f) => f.h > 0); if (!this.falling.length && this.part >= 1 && (this.rest += dt) > 0.45) this.next();
  }

  // ---- breaking things
  count(o, by) {
    if (o.done) return; o.done = true; this.chain++; this.chainT = 0.8; const twice = by && by.perfect ? 2 : 1; const price = o.v * twice * (o.round ? this.rate : this.room.rate || 1); if (o.round && o.round === this.round) this.got += o.worth;
    this.wrecked += o.worth; this.money += price; this.bill[o.type] = (this.bill[o.type] || 0) + 1; if (by) by.n = (by.n || 0) + 1; if (this.chain > this.best) this.best = this.chain; this.on('wreck', { o, price, n: this.chain, twice });
  }
  wake(o, vx, vy, vz, by, wait = 0) {
    if (o.state === 'gone') return; if (wait > 0) { if (o.due) return; o.due = true; this.later.push({ t: wait, run: () => { o.due = false; if (o.state === 'idle' && !o.tip) this.wake(o, vx, vy, vz, by); } }); return; }
    if (o.k.tip && !o.tip && o.y < 0.1 && o.state === 'idle' && !(o.tough > 1)) { this.topple(o, vx, vz, by); return; } if (o.tip) return;
    if (o.tough > 1 && o.state === 'idle') { if (this.t - (o.hitAt ?? -9) > 0.3) { o.hitAt = this.t; o.tough--; this.on('tough', o); } return; }
    const was = o.state === 'idle'; o.vx += vx; o.vy = Math.max(o.vy, vy); o.vz += vz; const v = Math.hypot(vx, vz) + Math.abs(vy); const spin = Math.min(14, (v * 1.6) / Math.max(0.3, o.r * 2)); o.wa = (this.rand() - 0.5) * spin * 2; o.wb = (this.rand() - 0.3) * spin; o.by = by;
    if (!was) return; o.state = 'fly'; if (o.cell !== null) this.unfile(o); this.count(o, by); if (o.k.load && !o.eaten) this.spill(o, by);
    // whatever stood on it comes down too
    const top = o.y + o.h; this.near(o.x, o.z, o.r, (q) => { if (q.state !== 'idle' || q.y < 0.05) return; const gap = this.gap(o, q.x, q.z); if (q.y > o.y + 0.02 && q.y <= top + 0.16 && gap < q.r * 0.5) this.wake(q, vx * 0.35 + (this.rand() - 0.5) * 1.5, vy * 0.3 + this.rand(), vz * 0.35 + (this.rand() - 0.5) * 1.5, by, 0.03 + this.rand() * 0.05); });
  }
  topple(o, vx, vz, by) {
    const f = o.w ? (o.w >= o.d ? Math.PI / 2 : 0) : Math.atan2(vz, vx); const nx = Math.cos(o.type === 'domino' ? o.face : f); const nz = Math.sin(o.type === 'domino' ? o.face : f); const s = vx * nx + vz * nz >= 0 ? 1 : -1;
    o.tip = { x: nx * s, z: nz * s, a: 0.02, w: o.type === 'domino' ? 3 : 0.9, by, hit: false }; this.count(o, by); this.on('tip', o);
  }
  slam(o) {
    const L = o.h * 0.6; const x = o.x + o.tip.x * L; const z = o.z + o.tip.z * L; const big = o.m > 2; this.on('slam', { x, z, big, o });
    this.near(x, z, o.h, (q) => { if (q !== o && q.state === 'idle' && !q.tip && q.y < 1 && this.gap(q, x, z) < o.h * 0.35) this.wake(q, o.tip.x * 3 + (this.rand() - 0.5) * 2, 3 + this.rand() * 2, o.tip.z * 3, o.tip.by); });
    if (big) for (const p of this.folk) if (p.state === 'up' && Math.hypot(p.x - x, p.z - z) < o.h * 0.5) this.knock(p, o.tip.x * 5, 5, o.tip.z * 5, o.tip.by);
    if (o.k.smash) { o.state = 'gone'; this.unfile(o); this.on('smash', { o, x, z, y: 0.3 }); }
  }
  tipping(o, dt) {
    const t = o.tip; if (t.a >= 1.5) return; const before = t.a; t.w += (13 / Math.sqrt(o.h)) * Math.sin(t.a + 0.08) * dt; t.a = Math.min(1.5, t.a + t.w * dt);
    if (o.k.levels && before < 0.3 && t.a >= 0.3) this.near(o.x, o.z, o.r, (q) => { if (q.state === 'idle' && q !== o && q.y > 0.05 && this.gap(o, q.x, q.z) < 0.2) this.wake(q, t.x * (2 + q.y * 1.6) + (this.rand() - 0.5) * 2, 1 + this.rand() * 2, t.z * (2 + q.y * 1.6), t.by); });
    const reach = Math.sin(t.a) * o.h; const x = o.x + t.x * reach; const z = o.z + t.z * reach; const top = Math.cos(t.a) * o.h;
    if (!t.hit) this.near(x, z, 0.5, (q) => { if (q === o || q.tip || q.state !== 'idle' || !q.k.tip || q.y > 0.1 || t.hit) return; if (this.gap(q, x, z) < 0.16 + q.d * 0.3 && top < q.h * 1.1) { this.topple(q, t.x, t.z, t.by); q.tip.w = Math.max(q.tip.w, t.w * 0.75); t.hit = true; } });
    if (t.a >= 1.5) this.slam(o);
  }

  // ---- things that change the sneeze
  spill(o, by) { const type = o.k.load; if (type === 'mega') { this.clouds.push({ x: o.x + o.vx * 0.12, z: o.z + o.vz * 0.12, r: 3.4, t: 1, by }); this.on('pepper', o); } }
  take(o) { o.eaten = true; o.state = 'gone'; if (o.cell !== null) this.unfile(o); this.wrecked += o.done ? 0 : o.worth; o.done = true; this.hero.load = o.k.load; this.hero.shots = LOADS[o.k.load]; this.on('take', o); }

  // ---- sneezing
  get lungs() { return 1 + (this.kit.lungs || 0) * 0.17; }
  blow(who, a, power, type, perfect) {
    const deep = who === this.hero ? this.lungs : 1; const wide = type === 'mega' ? Math.PI : (0.42 + power * 0.14) * this.tune.width * Math.sqrt(deep); const g = { x: who.x, z: who.z, a, wide, reach: (2.4 + power * 2.7) * (type === 'mega' ? 1.1 : 1) * this.tune.reach * deep, power, type, perfect, t: 0, front: 0, hit: new Set(), own: who === this.hero, who, n: 0 };
    this.gusts.push(g); return g;
  }
  sneeze(wild) {
    const h = this.hero; const c = h.breath; const perfect = !wild && c >= PERFECT[0] && c <= PERFECT[1]; const power = wild ? 1 : perfect ? 1.3 : c < PERFECT[0] ? 0.3 + 0.6 * (c / PERFECT[0]) : 0.85; const type = h.load;
    if (wild) { h.aim += (this.rand() - 0.5) * 2.2; h.dizzy = 0.7; } if (type && --h.shots <= 0) h.load = null; if (type === 'mega') this.on('mega');
    const g = this.blow(h, h.aim, type === 'mega' ? 1.5 : power, type, perfect); h.last = g; const help = 1 + (h.dry || 0) * 0.25; g.reach *= help; g.power *= help; const kick = ((4.5 + power * 7.5) * this.tune.recoil) / (help * help); h.vx = -Math.cos(h.aim) * kick; h.vz = -Math.sin(h.aim) * kick; h.vy = 3 + power * 2.2; h.y = 0.05; h.breath = 0; h.holding = false; h.air = true; h.by = g; h.safe = Math.max(h.safe, 0.35); this.sneezes++; this.woken = true;
    this.on('sneeze', { power, perfect, wild, type, g }); this.ail(g, power); this.brew();
  }
  // What his symptoms add to a sneeze. Extra blasts count double when the sneeze was perfect.
  ail(g, power) {
    const h = this.hero; const { double = 0, toot = 0, rubber = 0, slime = 0 } = this.kit; g.kin = [];
    if (rubber) { h.vx *= 1 + rubber * 0.14; h.vz *= 1 + rubber * 0.14; }
    if (toot) { const t = this.blow(h, g.a + Math.PI, 0.3 + toot * 0.22, 'toot', g.perfect); t.wide = 0.6 + toot * 0.1; g.kin.push(t); this.on('toot', t); }
    if (slime) { this.puddles.push({ x: h.x, z: h.z, r: 1 + slime * 0.25, t: 6 + slime * 2, life: 6 + slime * 2 }); if (this.puddles.length > 5) this.puddles.shift(); }
    for (let i = 1; i <= double; i++) this.later.push({ t: 0.3 * i, run: () => { if (this.won || this.lost) return; const e = this.blow(h, g.a, Math.max(0.35, power * 0.62), null, g.perfect); g.kin.push(e); if (!h.holding) { h.vx -= Math.cos(g.a) * 4; h.vz -= Math.sin(g.a) * 4; h.vy = Math.max(h.vy, 3); h.y = Math.max(h.y, 0.05); h.air = true; } this.on('echo', e); } });
  }
  // Fever, bubbles and shivers load every third sneeze, every second, then every one.
  brew() {
    const h = this.hero; if (h.load) return; const due = [['fever', 'fire'], ['bubbles', 'bubble'], ['shivers', 'ice']].filter(([id]) => this.kit[id] && this.sneezes % (4 - this.kit[id]) === 0); if (!due.length) return; h.load = due[this.sneezes % due.length][1]; h.shots = 1;
  }
  hiccup(dt) {
    const h = this.hero; const lv = this.kit.hiccup; if (!lv || !this.woken || this.won || this.lost || (this.hic -= dt) > 0) return; this.hic = 2.7 - lv * 0.45; const g = this.blow(h, h.aim, 0.3 + lv * 0.1, null, false); g.wide = Math.PI; g.reach = 1.8 + lv * 0.35; this.on('hic', g);
  }
  slip(dt) {
    for (const p of this.folk) if (p.slick > 0) p.slick -= dt; if (!this.puddles.length) return;
    for (const q of this.puddles) { q.t -= dt; for (const p of this.folk) if (p.job === 'chase' && p.state === 'up' && !p.wait && !p.ice && !(p.slick > 0) && Math.hypot(p.x - q.x, p.z - q.z) < q.r) { p.slick = 4.5; this.knock(p, Math.cos(p.face) * 4, 4.5, Math.sin(p.face) * 4, null); this.on('slip', p); } } this.puddles = this.puddles.filter((q) => q.t > 0);
  }
  gust(g, dt) {
    g.t += dt; const before = g.front; g.front = Math.min(g.reach, g.front + 30 * dt); if (before >= g.reach) { g.end = (g.end || 0) + dt; return; }
    const touch = (o, isPerson) => {
      if (g.hit.has(o)) return; const dx = o.x - g.x; const dz = o.z - g.z; const d = Math.hypot(dx, dz); const near = o.w ? this.gap(o, g.x, g.z) : d - o.r; if (near > g.front) return; const off = Math.abs(turnTo(g.a, Math.atan2(dz, dx))) - Math.atan2(o.r * 0.8, Math.max(0.3, d)); if (off > g.wide && d > 0.7) return;
      g.hit.add(o); const fall = 1 - 0.55 * (near / g.reach); const a = (d < 0.2 ? g.a : Math.atan2(dz, dx)) + (!isPerson && o.k.air > 2 ? (this.rand() - 0.5) * 2 : 0); const loose = !isPerson && o.k.air > 2; const push = (g.power * 11 * fall) /  Math.pow(isPerson ? 1.1 : Math.max(0.12, o.m), 0.45); if (push < 1.2) return; const v = Math.min(18, push) * (loose ? 0.35 + this.rand() * 0.75 : 1);
      const vx = Math.cos(a) * v * 0.6 + Math.cos(g.a) * v * 0.4; const vz = Math.sin(a) * v * 0.6 + Math.sin(g.a) * v * 0.4; const up = (2.5 + v * 0.38) * (0.8 + this.rand() * 0.5);
      if (isPerson) { if (g.type === 'ice') this.freeze(o, vx, vz); else this.knock(o, vx, up, vz, g); if (g.type === 'bubble') o.bub = 2.6; if (g.type === 'fire') o.lit = 1.8; } else { this.wake(o, vx, up, vz, g); if (g.type === 'bubble' && !o.tip) o.bub = 2 + this.rand(); if (g.type === 'fire') this.light(o, g); if (g.type === 'ice') o.icy = true; }
    };
    this.near(g.x, g.z, g.front, (o) => { if (o.state === 'idle' && !o.tip) touch(o, false); }); for (const o of this.things) if (o.state === 'fly' && Math.abs(o.x - g.x) < g.reach) touch(o, false);
    for (const p of this.folk) if (p !== g.who && !p.wait) touch(p, true); const h = this.hero; if (!g.own && !g.hit.has(h) && h.y < 0.5) { const dx = h.x - g.x; const dz = h.z - g.z; const d = Math.hypot(dx, dz); if (d < g.front && Math.abs(turnTo(g.a, Math.atan2(dz, dx))) < g.wide) { g.hit.add(h); h.vx += Math.cos(g.a) * 6; h.vz += Math.sin(g.a) * 6; h.vy = 3; h.air = true; h.safe = Math.max(h.safe, 0.5); } }
  }
  light(o, by) { if (o.lit || o.state === 'gone') return; o.lit = 1.2 + this.rand() * 0.8; o.litBy = by; }
  freeze(p, vx, vz) { p.ice = 4; p.state = 'up'; p.vx = vx * 1.1; p.vz = vz * 1.1; p.tilt = 0; this.praise(p, null); this.on('ice', p); }
  praise(p, by) { if (p.job === 'chase' && !p.late && !this.won) this.wrecked += this.total * 0.014; if (p.done) return; p.done = true; this.bill.people = (this.bill.people || 0) + 1; this.money += 100 * this.rate; if (by) by.n = (by.n || 0) + 1; }

  knock(p, vx, vy, vz, by) {
    if (p.ice > 0) { p.vx += vx; p.vz += vz; return; } const was = p.state; p.state = 'fly'; p.sits = false; p.vx = vx; p.vz = vz; p.vy = Math.max(3, vy); p.y = Math.max(p.y, 0.05); p.wt = (this.rand() < 0.5 ? -1 : 1) * (4 + Math.hypot(vx, vz) * 0.7); p.down = (p.job === 'chase' ? 2.1 : 1.6) * this.tune.daze; p.by = by; p.itch = 0; p.ill = by && (by.own ? this.room.catching || this.kit.germs : by.germs && this.rand() < 0.5); this.praise(p, by); if (was === 'up') this.on('knock', { p, v: Math.hypot(vx, vz) });
  }

  // ---- one step. hold: the thumb is down; aim: where it points, or null for the nearest thing worth sneezing at
  step(raw, hold, aim) {
    const h = this.hero; if (this.won || this.lost) hold = false; const charging = h.holding; const dt = raw * (charging ? SLOW : 1); this.t += dt; if (!this.woken) this.idle += raw;
    if (hold && !h.holding && !h.dizzy && h.y <= 0.02 && Math.hypot(h.vx, h.vz) < 5) { h.holding = true; h.dry = h.last && !h.last.n && !h.last.kin?.some((g) => g.n) ? Math.min(3, (h.dry || 0) + 1) : 0; h.breath = 0; h.vx = h.vz = 0; h.free = !aim; if (!aim) h.aim = this.suggest(); this.on('breathe'); }
    if (h.holding) { if (aim !== null && aim !== undefined) { h.free = false; h.aim = aim; } h.breath += raw / this.tune.breath; if (this.gentle) h.breath = Math.min(h.breath, (PERFECT[0] + PERFECT[1]) / 2); if (!hold) { if (h.breath > 0.1) this.sneeze(false); else { h.holding = false; h.breath = 0; } } else if (h.breath > BURST) this.sneeze(true); }
    this.moveHero(dt); this.hiccup(dt); this.slip(dt);
    for (const l of this.later) l.t -= dt; if (this.later.length) { const now = this.later.filter((l) => l.t <= 0); this.later = this.later.filter((l) => l.t > 0); for (const l of now) l.run(); }
    for (const g of this.gusts) this.gust(g, dt); this.gusts = this.gusts.filter((g) => !(g.end > 0.35)); for (const c of this.clouds) { c.t -= dt; if (!c.used) { c.used = true; for (const p of this.folk) if (p.state === 'up' && !p.wait && Math.hypot(p.x - c.x, p.z - c.z) < c.r) p.itch = 0.7 + this.rand() * 0.9; if (!h.load && Math.hypot(h.x - c.x, h.z - c.z) < 1.6) { h.load = 'mega'; h.shots = 1; this.on('take', { type: 'pepper', x: h.x, z: h.z }); } } } this.clouds = this.clouds.filter((c) => c.t > 0);
    for (const o of this.things) { if (o.lit > 0) this.burn(o, dt); if (o.state === 'fly') this.fly(o, dt); else if (o.tip) this.tipping(o, dt); }
    for (const p of this.folk) this.live(p, dt);
    if (this.chainT > 0 && (this.chainT -= dt) <= 0) { this.on('chain', this.chain); this.chain = 0; }
    // the room is over once enough is broken and the last chain has run out
    if (this.clear) { if (!this.won && !this.lost) this.drops(dt); } else if (!this.won && !this.lost && this.wrecked >= this.goal * this.total) { this.settle = (this.settle || 0) + dt; if ((this.chain === 0 && h.y === 0) || this.settle > 2.5) { if (this.room.encore) this.open(); else { this.won = true; this.on('won'); } } }
  }

  // The direction with most still standing in it
  suggest() { const h = this.hero; let best = 0; let to = h.aim; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; let v = 0; this.near(h.x, h.z, 6, (o) => { if (o.state !== 'idle' || o.done) return; const dx = o.x - h.x; const dz = o.z - h.z; const d = Math.hypot(dx, dz); if (d - o.r < 5 && Math.abs(turnTo(a, Math.atan2(dz, dx))) < 0.6) v += Math.sqrt(o.v) / (1 + d * 0.25); }); for (const p of this.folk) if (p.job === 'chase' && p.state === 'up') { const dx = p.x - h.x; const dz = p.z - h.z; if (Math.hypot(dx, dz) < 4 && Math.abs(turnTo(a, Math.atan2(dz, dx))) < 0.6) v += 40; } if (v > best) { best = v; to = a; } } return to; }

  // Sneezes that hit nothing make the next one reach further and kick back less (dry), so no place drags on.
  // With nothing left within reach he strolls to the nearest thing that still stands.
  stroll(dt) {
    const h = this.hero; h.walking = false; if (h.y > 0 || h.dizzy || h.holding || !this.woken || this.won || this.lost || Math.hypot(h.vx, h.vz) > 0.8) return;
    h.look = (h.look || 0) - dt; if (h.look <= 0) { h.look = 0.25; h.to = null; let best = 1e9; for (const o of this.things) if (o.state === 'idle' && !o.done && !o.k.load && !o.tip) { const d = this.gap(o, h.x, h.z) - Math.min(1.5, o.worth * 0.05); if (d < best) { best = d; h.to = o; } } if (best < 2.3) h.to = null; }
    if (!h.to) return; const a = Math.atan2(h.to.z - h.z, h.to.x - h.x); h.walking = true; h.aim += clamp(turnTo(h.aim, a), -dt * 8, dt * 8); h.x += Math.cos(a) * 3.6 * dt; h.z += Math.sin(a) * 3.6 * dt; h.step = (h.step || 0) + dt * 9;
  }

  moveHero(dt) {
    this.stroll(dt); const h = this.hero; h.safe = Math.max(0, h.safe - dt); h.dizzy = Math.max(0, h.dizzy - dt); if (h.holding) return; const v = Math.hypot(h.vx, h.vz); h.x += h.vx * dt; h.z += h.vz * dt; h.vy -= this.gravity * dt; h.y = h.y + h.vy * dt; if (h.y <= 0) { if (h.air) { h.air = false; this.on('land', v); } h.y = 0; h.vy = 0; } const soft = this.kit.rubber || 0; const f = Math.exp(-dt * (h.y > 0 ? 1.1 : 4.2 - (v > 3 ? soft * 0.9 : 0))); if (h.y > 0 && h.vy < -3 && this.room.pull && h.y < 3) h.vy -= 10 * dt; h.vx *= f; h.vz *= f; if (h.y === 0 && v < 0.4) h.vx = h.vz = 0;
    const W = this.W - 0.5; const D = this.D - 0.5; if (Math.abs(h.x) > W) { h.x = clamp(h.x, -W, W); h.vx *= soft ? -0.85 : -0.5; if (v > 4) this.on('wall', v); } if (Math.abs(h.z) > D) { h.z = clamp(h.z, -D, D); h.vz *= soft ? -0.85 : -0.5; if (v > 4) this.on('wall', v); }
    this.near(h.x, h.z, 1.2, (o) => {
      if (o.state !== 'idle' || o.tip || o.y > h.y + 1.6) return; const gap = this.gap(o, h.x, h.z) - 0.45; if (o.k.load && gap < 0.9) { this.take(o); return; } if (gap > 0) return; const now = Math.hypot(h.vx, h.vz);
      if (now > 2.2) { const give = now / Math.pow(o.m + 0.6, 0.5); this.wake(o, h.vx * 0.9 / Math.sqrt(o.m + 0.5), 2 + give * 0.4, h.vz * 0.9 / Math.sqrt(o.m + 0.5), h.by); const lose = clamp(1 - (o.m * 0.07) / (1 + soft), 0.25, 1); h.vx *= lose; h.vz *= lose; if (o.m > 1.5) this.on('bump', { o, v: now }); }
      else { const dx = h.x - o.x || 0.01; const dz = h.z - o.z; const d = Math.hypot(dx, dz) || 1; h.x += (dx / d) * 0.05; h.z += (dz / d) * 0.05; }
    });
    for (const p of this.folk) if (!p.wait && p.state === 'up' && !p.ice && v > 4 && h.y < 1.4 && Math.hypot(p.x - h.x, p.z - h.z) < 0.95) { this.knock(p, h.vx * 1.1, 5, h.vz * 1.1, h.by); h.vx *= 0.7; h.vz *= 0.7; this.on('bonk', p); }
  }

  burn(o, dt) { o.lit -= dt; if (o.lit < 0.6 && !o.spread) { o.spread = true; this.near(o.x, o.z, 1.3, (q) => { if (q !== o && q.state === 'idle' && q.m < 6 && this.gap(q, o.x, o.z) < 0.9 && this.rand() < 0.8) { this.light(q, o.litBy); if (!q.k.tip) this.count(q, o.litBy); else if (!q.tip) this.topple(q, q.x - o.x, q.z - o.z, o.litBy); } }); } if (o.lit <= 0) { o.lit = 0; if (o.state !== 'gone' && o.m < 6) { if (o.cell !== null) this.unfile(o); o.state = 'gone'; this.on('ash', o); } } }

  fly(o, dt) {
    if (o.bub > 0) { o.bub -= dt; o.vy += (1.6 - o.vy) * dt * 3; o.vx *= Math.exp(-dt * 1.5); o.vz *= Math.exp(-dt * 1.5); o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.a += dt; this.walls(o); if (o.bub <= 0) { this.on('pop', o); o.vy = 0; } return; }
    if (o.k.lift) { o.vy += 11 * dt; o.y += o.vy * dt; if (o.y > 30) o.state = 'gone'; return; }
    const air = o.k.air || 0; if (air < 0) o.vy += (3 - o.vy) * dt; else { o.vy -= this.gravity * dt; if (air) { o.vy *= Math.exp(-dt * air * (o.vy < 0 ? 1.6 : 0.5)); const f = Math.exp(-dt * air * 0.5); o.vx *= f; o.vz *= f; if (o.vy < 0) { o.vx += Math.sin(this.t * 5 + o.hue * 40) * dt * 9; o.vz += Math.cos(this.t * 4 + o.hue * 60) * dt * 9; } } }
    o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.wa * dt; o.b += o.wb * dt; const hard = this.walls(o); const v = Math.hypot(o.vx, o.vz); if (o.y > 26) { o.state = 'gone'; return; }
    if (v > 3 && o.m > 0.09) this.strike(o, v);
    if (hard > 5 && o.k.smash) { this.break(o); return; }
    const floor = o.vy <= 0 && o.y < 3.4 ? this.floorAt(o.x, o.z, o.y - o.vy * dt) : 0; if (o.y > floor) return;
    const down = -o.vy; o.y = floor; if (down > 2.5) this.on('hit', { o, v: down }); if (o.k.smash && (down > 4 || v > 6)) { this.break(o); return; } const slip = o.icy ? 0.95 : 0.6; o.vy = down > 3 && !air ? down * 0.32 : 0; o.vx *= slip; o.vz *= slip; o.wa *= 0.5; o.wb *= 0.5;
    if (o.vy === 0 && Math.hypot(o.vx, o.vz) < 1.2) { o.state = 'rest'; o.vx = o.vz = 0; o.b = Math.round(o.b / (Math.PI / 2)) * (Math.PI / 2); o.a = 0; } }
  walls(o) { let hard = 0; const W = this.W - 0.25; if (Math.abs(o.x) > W) { hard = Math.abs(o.vx); o.x = clamp(o.x, -W, W); o.vx *= -0.4; } if (o.z < -this.D + 0.25) { hard = Math.max(hard, Math.abs(o.vz)); o.z = -this.D + 0.25; o.vz *= -0.4; } if (o.z > this.D + 3) { o.state === 'fly' && (o.vz *= -0.3); o.z = this.D + 3; } return hard; }
  break(o) { o.state = 'gone'; this.on('smash', { o, x: o.x, y: o.y, z: o.z }); }

  // Something in the air knocks over what it meets
  strike(o, v) {
    this.near(o.x, o.z, o.r, (q) => { if (q.state !== 'idle' || q.tip || q.y > o.y + o.h || q.y + q.h < o.y) return; if (this.gap(q, o.x, o.z) > o.r * 0.8) return; const push = (o.m * v) / (o.m + q.m); if (push < 1.6 || v < 4.5) { if (q.m > o.m * 3) { o.vx *= -0.3; o.vz *= -0.3; if (o.k.smash && v > 5) this.break(o); } return; } this.wake(q, (o.vx * push * 0.85) / v + (this.rand() - 0.5), 1.2 + push * 0.4, (o.vz * push * 0.85) / v + (this.rand() - 0.5), o.by); const keep = o.m / (o.m + q.m * 0.8); o.vx *= keep; o.vz *= keep; });
    if (o.m >= 0.3) for (const p of this.folk) if (p.state === 'up' && !p.wait && !p.ice && o.y < 1.7 && Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.4 && o.m * v > 2.6) { this.knock(p, o.vx * 0.6, 4, o.vz * 0.6, o.by); this.on('bonk', p); o.vx *= 0.3; o.vz *= 0.3; if (o.k.smash) this.break(o); return; }
  }

  // ---- people
  live(p, dt) {
    const h = this.hero; if (p.wait > 0) { if (this.woken) { p.wait = Math.max(0, p.wait - dt); if (!p.wait) this.on('enter', p); } return; }
    if (p.lit > 0) p.lit -= dt;
    if (p.bub > 0 && p.state === 'fly') { p.bub -= dt; p.vy += (1.4 - p.vy) * dt * 3; p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.exp(-dt * 1.5); p.vz *= Math.exp(-dt * 1.5); p.tilt += dt * 1.4; this.walls(p); if (p.bub <= 0) this.on('pop', p); return; }
    if (p.ice > 0) { p.ice -= dt; const f = Math.exp(-dt * 0.5); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.z += p.vz * dt; const was = [p.vx, p.vz]; const hard = this.walls(p); if (hard > 1) { if (p.vx !== was[0]) p.vx = -was[0] * 0.8; if (p.vz !== was[1]) p.vz = -was[1] * 0.8; } if (p.z > this.D - 0.4) { p.z = this.D - 0.4; p.vz = -Math.abs(p.vz) * 0.8; } const v = Math.hypot(p.vx, p.vz); if (v > 1.5) this.strike({ x: p.x, y: 0, z: p.z, h: 1.8, r: 0.6, m: 2.4, vx: p.vx, vz: p.vz, by: null, k: {} }, v); if (p.ice <= 0) { this.on('thaw', p); p.vx = p.vz = 0; this.knock(p, 0, 3, 0, null); } return; }
    if (p.state === 'fly') {
      p.x += p.vx * dt; p.z += p.vz * dt; p.vy -= this.gravity * dt; p.y += p.vy * dt; p.tilt += p.wt * dt; const v = Math.hypot(p.vx, p.vz); const hard = this.walls(p); if (hard > 5) this.on('splat', { p, v: hard }); if (p.z > this.D) { p.z = this.D; p.vz *= -0.3; } if (v > 3) this.strike({ x: p.x, y: p.y, z: p.z, h: 0.8, r: 0.45, m: 1.1, get vx() { return p.vx; }, set vx(n) { p.vx = n; }, get vz() { return p.vz; }, set vz(n) { p.vz = n; }, by: p.by, k: {} }, v);
      if (p.y <= 0) { p.y = 0; if (p.vy < -5) { this.on('thud', { p, v: -p.vy }); p.vy *= -0.35; p.wt *= 0.6; p.vx *= 0.7; p.vz *= 0.7; } else { p.vy = 0; p.state = 'down'; } } return;
    }
    if (p.state === 'down') { const f = Math.exp(-dt * 4); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.z += p.vz * dt; const flat = Math.round((p.tilt - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; p.tilt += (flat - p.tilt) * Math.min(1, dt * 14); p.down -= dt; if (p.down <= 0) { p.state = 'rise'; p.up = 0; p.from = p.tilt - Math.round(p.tilt / TAU) * TAU; } return; }
    if (p.state === 'rise') { p.up += dt / 0.4; p.tilt = p.from * (1 - Math.min(1, p.up)); if (p.up >= 1) { p.state = 'up'; p.tilt = 0; if (p.ill) { p.ill = false; p.itch = 0.8 + this.rand() * 0.5; } } return; }
    if (p.itch > 0) { p.itch -= dt; if (p.itch <= 0) { const a = this.rand() * TAU; p.face = a; const g = this.blow(p, a, 0.85 + (this.kit.germs || 0) * 0.12, null, false); g.germs = this.kit.germs > 1; this.on('atchoo', { p, g }); this.knock(p, -Math.cos(a) * 8, 5, -Math.sin(a) * 8, g); } return; }
    if (!this.woken && p.job !== 'pace') return; if (this.lost || this.won) { p.step += dt * 9; return; }
    const dx = h.x - p.x; const dz = h.z - p.z; const d = Math.hypot(dx, dz) || 1; let go; let speed;
    if (p.job === 'chase') { if (p.mad < 0.5) { p.mad += dt; p.face = Math.atan2(dz, dx); return; } go = Math.atan2(dz, dx); speed = this.tune.chase * (this.room.speed || 1) * (1 + this.round * 0.07 + Math.max(0, this.round - 4) ** 2 * 0.025) * (0.92 + p.seed * 0.16); if (d < 0.95 && h.y < 0.6 && !h.safe && Math.hypot(h.vx, h.vz) < 4) { this.caught(p); return; } }
    else { if (p.sits && d > 5) return; p.sits = false; p.think = (p.think || 0) - dt; if (p.think <= 0) { p.think = 0.5 + p.seed; p.roam = d < 4 ? Math.atan2(-dz, -dx) + (this.rand() - 0.5) * 1.6 : this.rand() * TAU; } go = p.roam; speed = 2.7; }
    let ax = Math.cos(go); let az = Math.sin(go); this.near(p.x, p.z, 1, (o) => { if (o.state !== 'idle' || o.tip || o.y > 1.2 || o.m < 0.25) return; const gap = this.gap(o, p.x, p.z); if (gap < 0.75) { const ox = p.x - o.x; const oz = p.z - o.z; const l = Math.hypot(ox, oz) || 1; const k = (0.75 - gap) * 1.6; ax += (ox / l) * k - (oz / l) * k * 0.8; az += (oz / l) * k + (ox / l) * k * 0.8; } });
    for (const q of this.folk) if (q !== p && !q.wait && q.state === 'up') { const ox = p.x - q.x; const oz = p.z - q.z; const l = Math.hypot(ox, oz); if (l < 0.95 && l > 0.01) { ax += (ox / l) * 0.9; az += (oz / l) * 0.9; } }
    const l = Math.hypot(ax, az) || 1; p.x += (ax / l) * speed * dt; p.z += (az / l) * speed * dt; p.face += clamp(turnTo(p.face, Math.atan2(az, ax)), -dt * 9, dt * 9); p.step += speed * dt * 3.4; p.moving = true; p.x = clamp(p.x, -this.W + 0.5, this.W - 0.5); p.z = clamp(p.z, -this.D + 0.5, this.D - 0.4);
  }

  // A tissue over the nose: he sneezes in panic, which at least clears the space around him.
  caught(p) {
    const h = this.hero; this.hearts--; h.holding = false; h.breath = 0; this.on('caught', p); if (this.hearts <= 0) { this.lost = true; if (this.clear) { this.dropped = this.pot; this.money = this.safe; } this.on('lost', p); return; } h.safe = 2; const a = Math.atan2(p.z - h.z, p.x - h.x); const g = this.blow(h, a, 0.55, null, false); g.wide = Math.PI; h.vx = -Math.cos(a) * 5; h.vz = -Math.sin(a) * 5; h.vy = 4; h.y = 0.05; h.air = true; h.by = g; h.aim = a;
  }

  // The last sneeze of a room takes everything that is left.
  finish() { const h = this.hero; const g = this.blow(h, h.aim, 1.6, null, false); g.wide = Math.PI; g.reach = 24; h.vy = 26; h.y = 0.1; h.air = true; this.hearts = Math.max(1, this.hearts); return g; }
}
