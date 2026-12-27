// The rules, with nothing drawn: a round wok seen from above, things floating in it, and one ladle.
import { SNACKS, SPECIALS, stageOf } from './menu.js';

const TAU = Math.PI * 2;
export const randomizer = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const PALE = 0.9; // seconds from puffing to golden
export const LEVELS = { ladle: 8, pour: 10, spice: 999 };
export const price = (k, n) => Math.round({ ladle: 26, pour: 22, spice: 30 }[k] * 1.9 ** n);

export class Sim {
  constructor({ stage = 0, ups = {}, coins = 0, tuning = {}, seed = 1, on = () => {} } = {}) {
    this.rnd = randomizer(seed); this.on = on; this.ups = { ladle: 0, pour: 0, spice: 0, ...ups }; this.coins = coins; this.earned = 0;
    this.tune = { heat: 1, goal: 1, puff: 1, ...tuning }; this.t = 0; this.id = 0; this.enter(stage);
  }

  get R() { return 5; }
  get reach() { return 0.86 + this.ups.ladle * 0.09; }
  get handful() { return 15 + this.ups.pour * 1.8; }
  get worth() { return 1 + this.ups.spice * 0.3; }

  enter(stage) {
    this.stage = stage; this.spec = stageOf(stage); this.things = []; this.smoke = 0; this.combo = 0; this.best = 0; this.since = 9; this.served = 0; this.alarm = 0; this.stun = 0; this.whirl = 0; this.rich = 0; this.hole = 0;
    this.goal = Math.round(this.spec.goal * this.tune.goal); this.phase = 'fry'; this.clock = 0; this.idle = 0; this.next = 3.2; this.giant = null; this.shown = false; this.falls = [];
    this.lx = 0; this.lz = 2; this.vx = 0; this.vz = 0; this.pour(this.handful);
  }

  put(type, x, z, more = {}) { const o = { id: ++this.id, type, x, z, vx: 0, vz: 0, r: 0.5, y: 0, drop: 0, puff: 0, cook: 0, dunk: 0, spin: this.rnd() * TAU, seed: this.rnd(), ...more }; this.things.push(o); return o; }
  spot(k = 0.86) { const a = this.rnd() * TAU; const d = Math.sqrt(this.rnd()) * this.R * k; return [Math.cos(a) * d, Math.sin(a) * d]; }

  pour(n) {
    const { spec } = this; const s = SNACKS[spec.snack]; n = Math.round(n);
    for (let i = 0; i < n; i++) { const [x, z] = this.spot(); this.put(spec.snack, x, z, { kind: 'snack', r: s.r * (0.9 + this.rnd() * 0.2), drop: 0.35 + i * 0.03, tint: s.tints[Math.floor(this.rnd() * s.tints.length)] }); }
    this.on('pour', n);
  }

  // Specials: a new one shows up a third of the way into its stage, and known ones keep turning up.
  special(type) {
    const [x, z] = this.spot(0.62); const p = SPECIALS[type]; const o = this.put(type, x, z, { kind: type, r: p.r, drop: 0.5, life: p.life || 1e9 }); this.on('special', o); return o;
  }
  offer(dt) {
    const { spec } = this; const k = this.served / this.goal;
    if (spec.special && !this.shown && (k > 0.28 || this.clock > 9)) { this.shown = true; this.next = 6; this.special(spec.special); return; }
    this.next -= dt; if (this.next > 0 || k > 0.92) return; this.next = 4.2 + this.rnd() * 3; const pool = spec.pool; if (!pool.length || this.things.some((o) => o.kind !== 'snack' && o.kind !== 'corn')) return; this.special(pool[Math.floor(this.rnd() * pool.length)]);
  }

  steer(x, z) { this.wx = x; this.wz = z; }

  step(dt) {
    this.t += dt; this.clock += dt; if (this.phase === 'rest') return;
    // the ladle follows the thumb, quickly but not instantly
    const { R } = this; let tx = this.wx; let tz = this.wz; if (tx === undefined || this.stun > 0) { tx = this.lx; tz = this.lz; } const far = Math.hypot(tx, tz); const lim = R + 0.55; if (far > lim) { tx *= lim / far; tz *= lim / far; }
    const k = 1 - Math.exp(-dt * 26); const ox = this.lx; const oz = this.lz; this.lx += (tx - ox) * k; this.lz += (tz - oz) * k; this.vx = (this.lx - ox) / dt; this.vz = (this.lz - oz) / dt; const speed = Math.hypot(this.vx, this.vz);
    this.idle = speed > 0.4 ? 0 : this.idle + dt; if (this.stun > 0) this.stun -= dt; this.since += dt; if (this.since > 1.5 && this.combo) { if (this.combo >= 8) this.on('streak', this.combo); this.combo = 0; } this.smoke = Math.max(0, this.smoke - dt * 0.12);
    if (this.whirl > 0) this.whirl -= dt; if (this.rich > 0) this.rich -= dt; if (this.hole > 0) { this.hole -= dt; if (this.hole <= 0) this.gulp(); }
    if (this.phase === 'giant') this.rub(dt, speed);
    if (this.alarm > 0) { this.alarm -= dt; if (this.alarm <= 0) { this.smoke = 0; this.on('dry'); this.pour(this.handful); } return; }
    this.move(dt, speed);
    if (this.phase === 'fry') {
      this.offer(dt); const raw = this.things.filter((o) => o.kind === 'snack' && !o.puff).length; let full = 0; for (const o of this.things) if (o.puff) full += o.r * o.r;
      if (raw < this.handful * 0.34 && full < R * R * 0.62) this.pour(this.handful - raw);
      if (this.served >= this.goal) this.call();
    }
  }

  move(dt, speed) {
    const { R, reach, things } = this; const drag = Math.exp(-dt * 2.6); const heat = this.spec.heat * this.tune.heat;
    for (const o of things) {
      if (o.drop > 0) { o.drop -= dt; if (o.drop <= 0) { this.on('plop', o); } continue; }
      if (o.kind !== 'snack' && o.kind !== 'corn' && o.kind !== 'giant') { o.life -= dt; if (o.kind === 'bang' && o.lit) { o.fuse -= dt; if (o.fuse <= 0) this.bang(o); } if (o.life <= 0) o.gone = true; }
      if (o.puff) { o.age += dt; if (o.puff < 1) o.puff = Math.min(1, o.puff + dt * 7); o.r = o.r0 + (o.r1 - o.r0) * o.puff; const was = o.cook; o.cook += dt * heat; const E = Sim.TIMES; if (was < PALE && o.cook >= PALE) this.on('gold', o); if (was < E.brown && o.cook >= E.brown) this.on('brown', o); if (was < E.burnt && o.cook >= E.burnt) this.burn(o); }
      if (o.kind === 'baby') { this.stomp(o, dt); continue; } if (this.hole > 0) { const l = Math.hypot(o.x, o.z) + 0.4; o.vx += (-o.x / l * 13 - o.z / l * 7 - o.vx) * dt * 5; o.vz += (-o.z / l * 13 + o.x / l * 7 - o.vz) * dt * 5; }
      // the ladle
      const dx = o.x - this.lx; const dz = o.z - this.lz; const d = Math.hypot(dx, dz) || 0.001; const touch = o.r + reach;
      if (d < touch && this.stun <= 0 && this.wx !== undefined) {
        const nx = dx / d; const nz = dz / d; if (!o.puff && o.kind !== 'giant') { this.poke(o); if (o.gone) continue; }
        if (o.puff || o.kind === 'bang' || o.kind === 'ice' || o.kind === 'dough' || o.kind === 'egg') { const push = Math.max(0, this.vx * nx + this.vz * nz); const v = o.vx * nx + o.vz * nz; const want = push * 1.05 + 1.2; if (v < want) { o.vx += nx * (want - v); o.vz += nz * (want - v); } o.vx += (this.vx - o.vx) * Math.min(1, dt * 9); o.vz += (this.vz - o.vz) * Math.min(1, dt * 9); const out = (touch - d) * 0.5; o.x += nx * out; o.z += nz * out; }
      }
      if (this.whirl > 0) { const l = Math.hypot(o.x, o.z) + 0.01; o.vx += (-o.z / l * 9 - o.vx) * dt * 3; o.vz += (o.x / l * 9 - o.vz) * dt * 3; o.vx += o.x / l * dt * 14; o.vz += o.z / l * dt * 14; }
      o.vx += Math.cos(this.t * 0.7 + o.seed * 9) * dt * 0.5; o.vz += Math.sin(this.t * 0.8 + o.seed * 7) * dt * 0.5; o.vx *= drag; o.vz *= drag; o.x += o.vx * dt; o.z += o.vz * dt; o.spin += (o.vx - o.vz) * dt * 0.3;
    }
    // crowding: everything afloat pushes its neighbours, which is why a puff shoves the whole wok
    for (let i = 0; i < things.length; i++) { const a = things[i]; if (a.drop > 0 || a.gone) continue; for (let j = i + 1; j < things.length; j++) { const b = things[j]; if (b.drop > 0 || b.gone) continue; const dx = b.x - a.x; const dz = b.z - a.z; const m = (a.r + b.r) * 0.92; const q = dx * dx + dz * dz; if (q >= m * m) continue; const d = Math.sqrt(q) || 0.001; const p = (m - d) * 0.5; const wa = b.r * b.r / (a.r * a.r + b.r * b.r); const nx = dx / d; const nz = dz / d; a.x -= nx * p * 2 * wa * 0.6; a.z -= nz * p * 2 * wa * 0.6; b.x += nx * p * 2 * (1 - wa) * 0.6; b.z += nz * p * 2 * (1 - wa) * 0.6; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { a.vx += nx * v * wa * 0.9; a.vz += nz * v * wa * 0.9; b.vx -= nx * v * (1 - wa) * 0.9; b.vz -= nz * v * (1 - wa) * 0.9; } } }
    for (const o of things) {
      if (o.drop > 0 || o.gone) continue; const d = Math.hypot(o.x, o.z); const free = (o.puff && o.cook >= PALE) || (o.kind === 'bang' && o.lit); const edge = R - o.r * (free ? 0.45 : 1); if (d <= edge) continue;
      const nx = o.x / d; const nz = o.z / d; const v = o.vx * nx + o.vz * nz;
      if (free && (v > 0.9 || d > R)) { this.serve(o); continue; }
      o.x = nx * edge; o.z = nz * edge; if (v > 0) { o.vx -= nx * v * 1.5; o.vz -= nz * v * 1.5; }
    }
    if (things.some((o) => o.gone)) this.things = things.filter((o) => !o.gone);
  }

  poke(o) {
    if (o.kind === 'snack') return this.pop(o);
    if (o.kind === 'gold') { this.pop(o); return; }
    if (o.kind === 'chilli') { o.gone = true; this.on('chilli', o); for (const p of this.things) if (p.kind === 'snack' && !p.puff && p.drop <= 0.2) { p.drop = 0; this.pop(p, true); p.cook = PALE * 0.7; } return; }
    if (o.kind === 'cob') { o.gone = true; this.on('cob', o); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + this.rnd(); const c = this.put('corn', o.x + Math.cos(a) * 0.5, o.z + Math.sin(a) * 0.5, { kind: 'corn', r: 0.25, vx: Math.cos(a) * (3 + this.rnd() * 5), vz: Math.sin(a) * (3 + this.rnd() * 5) }); this.pop(c, true); c.cook = PALE * 0.5; } return; }
    if (o.kind === 'ice') { o.gone = true; this.stun = 0.7; this.combo = 0; for (const p of this.things) { const dx = p.x - o.x; const dz = p.z - o.z; const d = Math.hypot(dx, dz) + 0.3; p.vx += (dx / d) * 11; p.vz += (dz / d) * 11; } this.on('splash', o); return; }
    if (o.kind === 'whisk') { o.gone = true; this.whirl = 3.2; this.on('whirl', o); return; }
    if (o.kind === 'bang') { if (!o.lit) { o.lit = true; o.fuse = 2.6; o.life = 9; this.on('lit', o); } return; }
    if (o.kind === 'cheese') { o.gone = true; this.rich = 7; this.on('rich', o); return; }
    if (o.kind === 'mirror') { o.gone = true; this.on('double', o); for (const p of this.things.filter((q) => q.kind === 'snack' && q.drop <= 0 && !q.burnt).slice(0, 26)) { if (!p.puff) this.pop(p, true); const a = this.rnd() * TAU; this.put(p.type, p.x + Math.cos(a) * 0.4, p.z + Math.sin(a) * 0.4, { ...p, id: ++this.id, seed: this.rnd(), vx: Math.cos(a) * 5, vz: Math.sin(a) * 5 }); } return; }
    if (o.kind === 'hole') { o.gone = true; this.hole = 1.7; this.on('hole', o); return; }
    if (o.kind === 'egg') { if (this.t - (o.hit || -9) < 0.28) return; o.hit = this.t; o.n = (o.n || 0) + 1; this.on('knead', o); if (o.n >= 3) { o.gone = true; this.on('hatch', o); this.put('baby', o.x, o.z, { kind: 'baby', r: 0.8, life: 7, a: Math.atan2(o.z, o.x) }); } return; }
    if (o.kind === 'dough') { if (this.t - (o.hit || -9) < 0.28) return; o.hit = this.t; o.n = (o.n || 0) + 1; o.r = Math.min(1.75, o.r + 0.24); this.on('knead', o); if (o.n >= 5) { o.r1x = 2.1; this.pop(o); o.cook = PALE * 0.6; } }
  }

  // The baby dinosaur runs round the wok: raw things puff under its feet, golden ones it kicks to the crowd.
  stomp(o, dt) { o.a += dt * 3.1; const r = 3.3 + Math.sin(this.t * 2.6) * 1.1; o.x += (Math.cos(o.a) * r - o.x) * Math.min(1, dt * 8); o.z += (Math.sin(o.a) * r - o.z) * Math.min(1, dt * 8); for (const p of this.things) { if (p === o || p.gone || p.drop > 0 || Math.hypot(p.x - o.x, p.z - o.z) > p.r + 0.85) continue; if (p.kind === 'snack' && !p.puff) this.pop(p); else if (p.puff && p.cook >= PALE) this.serve(p); } }
  // The black hole spits everything out, cooked.
  gulp() { this.on('blast'); for (const p of this.things) { if (p.kind !== 'snack' && p.kind !== 'corn') continue; if (!p.puff) this.pop(p, true); p.drop = 0; if (!p.burnt) p.cook = Math.max(PALE, Math.min(p.cook, 3)); const l = Math.hypot(p.x, p.z) + 0.05; const a = Math.atan2(p.z, p.x) + (l < 0.6 ? this.rnd() * TAU : 0); p.vx = Math.cos(a) * 24; p.vz = Math.sin(a) * 24; } }

  pop(o, quiet) { const s = SNACKS[o.type]; o.puff = 0.01; o.age = 0; o.r0 = o.r; o.r1 = (o.r1x || o.r * (s ? s.grow : o.kind === 'corn' ? 2 : 1.9)) * this.tune.puff; this.on('pop', { o, quiet }); }

  burn(o) { o.burnt = true; o.r1 = o.r * 0.72; o.r0 = o.r1; this.smoke += 1; this.on('burn', o); if (this.smoke >= 6) { this.alarm = 2.2; this.combo = 0; for (const p of this.things) p.gone = true; this.on('alarm', this.things.slice()); this.things = []; } }

  serve(o) {
    o.gone = true;
    if (o.kind === 'bang') { this.on('firework', o); this.pay(o, 12); return; }
    if (o.burnt) { this.combo = 0; this.on('yuck', o); return; }
    this.combo++; this.since = 0; this.best = Math.max(this.best, this.combo); const n = o.kind === 'dough' ? 6 : 1; if (this.phase === 'fry') this.served = Math.min(this.goal, this.served + n);
    this.pay(o, o.kind === 'gold' ? 25 : o.kind === 'dough' ? 14 : o.kind === 'corn' ? 1 : SNACKS[o.type].pay);
  }
  pay(o, base) { const c = Math.max(1, Math.round(base * (this.rich > 0 ? 3 : 1) * this.worth * this.spec.pay * (1 + Math.min(40, this.combo) * 0.05))); this.coins += c; this.earned += c; this.on('serve', { o, coins: c, combo: this.combo }); }
  bang(o) { o.gone = true; this.combo = 0; for (const p of this.things) { const dx = p.x - o.x; const dz = p.z - o.z; const d = Math.hypot(dx, dz) + 0.3; if (d < 3 && p.puff) p.cook = Math.max(p.cook, Sim.TIMES.brown); p.vx += (dx / d) * 9; p.vz += (dz / d) * 9; } this.on('bang', o); }

  // The crowd is fed, so the big one arrives.
  call() {
    this.phase = 'giant'; this.clock = 0; const left = this.things; this.things = []; for (const o of left) if (o.puff && !o.burnt && o.drop <= 0) { this.combo++; this.pay(o, 1); } const type = this.spec.giant; this.giant = { type, k: 0, drop: 0.75, x: 0, z: 0, step: 0, vx: 0, vz: 0 }; this.since = 0; this.on('giant', this.giant);
  }
  rub(dt, speed) {
    const g = this.giant; if (!g) return; if (g.drop > 0) { g.drop -= dt; if (g.drop <= 0) this.on('dunk', g); return; }
    if (g.k >= 1) { g.done += dt; if (g.done > 0.55) { this.phase = 'rest'; const c = Math.round((14 + this.stage * 5) * this.worth * this.spec.pay); this.coins += c; this.earned += c; this.on('launch', { g, coins: c }); } return; }
    const near = Math.hypot(this.lx - g.x, this.lz - g.z) < 2.6 + this.reach + g.k * 1.5; if (near && this.wx !== undefined) { g.k = Math.min(1, g.k + Math.min(speed, 18) * dt * 0.03); g.hot = 1; } else g.hot = 0;
    const s = Math.floor(g.k * 5); if (s > g.step) { g.step = s; this.on('swell', g); } if (g.k >= 1) { g.done = 0; this.on('ready', g); }
  }

  buy(k) { const n = this.ups[k]; const c = price(k, n); if (n >= LEVELS[k] || this.coins < c) return false; this.coins -= c; this.ups[k]++; this.on('buy', k); return true; }
}
Sim.TIMES = { brown: PALE + 5.2, burnt: PALE + 7.4 };
