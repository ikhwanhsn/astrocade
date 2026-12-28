// The rules, without any drawing: a baby on foot, a heavy thing on a rope, a place full of breakables and grown-ups who want him to nap.
import { KINDS, TOYS } from './kinds.js';
import { gap, randomizer } from './places.js';

const TAU = Math.PI * 2; const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const CARDS = { rope: 4, heavy: 6, feet: 4, sugar: 4, lungs: 4, whirl: 3, twins: 2, nappy: 3, bowl: 4 };
export const GROW = [1, 1.24, 1.52]; // size after nothing, a third and two thirds of the mess
export const SHARE = 0.72; // of everything's worth that has to go before the big one comes loose
const READY = 0.8; // seconds of running for a full swing
const WAKE = Number(globalThis.WAKE || 0.9); // how much the whole mess keeps him up, in full bars
const NAP = Number(globalThis.NAP || 0.6);
const HARD = Number(globalThis.HARD || 4.2);

export class Sim {
  // o: { toy, cards, tuning, seed, ease, on, daily, first }
  constructor(place, o = {}) {
    this.place = place; this.o = o; this.on = o.on || (() => {}); this.rand = randomizer(o.seed || 1); this.cards = o.cards || {}; this.t = 0; this.W = place.W; this.D = place.D; this.things = place.things; this.big = place.things.find((q) => q.big);
    this.twist = place.twist; const T = { speed: 1, power: 1, sleep: 1, ...(o.tuning || {}) }; const c = (id) => this.cards[id] || 0; this.lap = place.lap || 0;
    this.k = { rope: 1 + 0.13 * c('rope'), pow: (1 + 0.22 * c('heavy')) * T.power, speed: (1 + 0.08 * c('feet')) * T.speed, nap: (1 + 0.16 * c('sugar')) / T.sleep, lungs: 1 + 0.28 * c('lungs'), whirl: 0.45 * c('whirl'), twins: c('twins'), nappy: c('nappy'), bowl: 1 + 0.5 * c('bowl') };
    if (this.twist === 'fast') { this.k.speed *= 1.35; this.k.nap *= 0.8; } if (this.twist === 'twin') this.k.twins++; this.scale = this.twist === 'giant' ? 1.4 : 1;
    this.hard = place.hp * HARD * 1.45 ** Math.max(0, this.lap - 1) * (o.ease || 1); for (const q of this.things) q.hp *= this.hard;
    this.total = this.things.reduce((a, q) => a + (q.big ? 0 : this.worth(q)), 0); this.need = this.total * SHARE * (o.ease || 1); this.got = 0; this.money = 0; this.smashed = 0; this.chain = 0; this.chainT = 0; this.best = 0; this.step3 = 0; this.stage = 'mess';
    const [x, z] = place.start; this.baby = { x, z, vx: 0, vz: 0, face: -Math.PI / 2, run: 0, walk: 0, spin: null, hug: null, boost: 0, slow: 0, idle: 0 }; this.S = this.scale; this.wake = 1; this.tantrum = 0; this.rage = 0;
    this.toys = []; this.give(o.toy || 'duck', true); this.folk = []; this.flying = []; this.gifts = []; this.snacks = []; this.waves = []; this.rolls = []; this.clouds = []; this.shots = []; this.queue = []; this.gave = 0; this.eaten = {}; this.hits = 0; this.spins = 0; this.held = false; this.potty = null; this.done = 0; this.left = o.daily ? 60 : 0;
    for (const [skin, way, most, first] of place.who) { const most2 = most + (way === 'run' ? 0 : Math.min(2, this.lap) + (this.twist === 'crowd' ? 3 : 0)); for (let i = 0; i < most2; i++) this.folk.push({ skin, way, state: 'wait', wait: way === 'run' ? 0 : first * (this.lap ? 0.5 : 1) + i * 7, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: 0, walk: 0, tilt: 0, hits: 0, seed: this.rand(), tall: place.tall * (skin === 'bot' ? 2.6 : 1), hp: skin === 'bot' ? 5 : 1, act: 0 }); }
    for (const f of this.folk) if (!f.wait) { this.enter(f); f.x = (this.rand() - 0.5) * this.W * 1.6; f.z = -this.rand() * this.D * 0.8; }
  }

  worth(o) { return Math.sqrt(o.k.hp) * (o.k.stack || 1) ** 0.75 * 10 + 1; }
  get reach() { return 2.15 * this.S * this.k.rope; }
  get power() { return this.toys[0].kind.pow * this.k.pow * (this.S * (this.rage > 0 ? 1.3 : 1)) ** 1.5; }
  get charge() { return clamp(this.baby.run / READY); }

  give(type, quiet) {
    const kind = TOYS[type]; const b = this.baby; this.toy = type; this.toys = []; for (let i = 0; i <= (this.k.twins || 0); i++) { const a = b.face + Math.PI + i * (TAU / ((this.k.twins || 0) + 1)); this.toys.push({ type, kind, x: b.x + Math.cos(a) * 1.4, z: b.z + Math.sin(a) * 1.4, vx: 0, vz: 0, y: 0, a, big: 1, n: 0, roll: 0, i }); }
    if (!quiet) this.on('toy', { type });
  }
  toyR(t) { return t.kind.r * this.S * t.big * (this.rage > 0 ? 1.25 : 1) * (t.i ? 0.8 : 1); }

  // ---- every frame. dir: { x, z } or null; the swing comes when the thumb lets go
  step(dt, dir) {
    this.t += dt; const b = this.baby; const held = !!dir; const want = this.scale * GROW[this.step3] * (this.rage > 0 ? 1.22 : 1); this.S += (want - this.S) * (1 - Math.exp(-dt * 7));
    if (this.stage === 'won' || this.stage === 'nap') { this.done += dt; this.fly(dt); this.people(dt, true); this.toysMove(dt, null); this.fields(dt); return; }
    if (this.held && !held && !b.hug) this.whirl(); this.held = held; this.move(dt, dir); this.toysMove(dt, dir); this.people(dt); this.fly(dt); this.drive(dt); this.fields(dt);
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) { if (this.chain >= 5) this.on('chainEnd', { n: this.chain }); this.chain = 0; } }
    if (this.rage > 0) { this.rage -= dt; this.cry = (this.cry || 0) - dt; if (this.cry <= 0) { this.cry = 0.62; this.wave(b.x, b.z, 4.6 * this.S * Math.sqrt(this.k.lungs), this.power * 0.26 * this.k.lungs, 'cry'); this.on('cry', b); } if (this.rage <= 0) this.on('calm'); }
    if (this.o.daily) { this.left -= dt; if (this.left <= 0) { this.stage = 'won'; this.on('time'); } return; }
    // sleepiness
    const lull = b.lull ? 2.4 : 1; if (!this.o.calm && this.rage <= 0 && (this.hits > 0 || this.t > 6)) this.wake -= (dt * lull) / (NAP * this.place.nap * this.k.nap * (this.stage === 'big' ? 1.35 : 1) / (1 + 0.12 * this.lap)) / (this.o.first ? 0.72 : 1) * (this.o.first ? 0.72 * 0.72 : 1);
    if (this.wake < 0.25 && !this.yawned) { this.yawned = true; this.on('yawn'); } if (this.wake > 0.45) this.yawned = false;
    if (this.wake <= 0) { this.wake = 0; this.stage = 'nap'; this.done = 0; b.vx = b.vz = 0; b.spin = null; this.on('nap'); }
  }

  move(dt, dir) {
    const b = this.baby; const S = this.S; if (b.boost > 0) b.boost -= dt; if (b.slow > 0) b.slow -= dt; b.idle = this.chainT > 0 ? 0 : b.idle + dt; b.lull = false;
    if (b.hug) { b.hug.t -= dt; b.vx = b.vz = 0; if (b.hug.t <= 0) { const f = b.hug.f; b.hug = null; b.safe = 1.4; this.launch(f, b.face, 6 * S); this.on('free', f); } return; } if (b.safe > 0) b.safe -= dt;
    const v = 5.9 * S ** 0.85 * this.k.speed * (b.boost > 0 ? 1.4 : 1) * (this.rage > 0 ? 1.15 : 1) * (b.slow > 0 ? 0.55 : 1) * (b.spin ? 0.62 : 1); const tx = dir ? dir.x * v : 0; const tz = dir ? dir.z * v : 0; const f = 1 - Math.exp(-dt * (dir ? 13 : b.spin ? 2.2 : 9)); b.vx += (tx - b.vx) * f; b.vz += (tz - b.vz) * f;
    b.x += b.vx * dt; b.z += b.vz * dt; const go = Math.hypot(b.vx, b.vz); b.walk += (go * dt * 3.1) / S; if (dir && !b.spin) { b.face += wrap(Math.atan2(dir.z, dir.x) - b.face) * (1 - Math.exp(-dt * 16)); b.run += dt; }
    const R = 0.5 * S; b.x = clamp(b.x, -this.W + R, this.W - R); b.z = clamp(b.z, -this.D + R, this.D - R);
    for (const o of this.things) { if (o.state === 'gone' || o.state === 'fly' || o.y > 1) continue; const g = gap(o, b.x, b.z); if (g >= R) continue; const soft = o.hp <= this.power * 0.24 || o.state === 'rest'; let nx = b.x - o.x; let nz = b.z - o.z; if (o.w) { const ex = Math.abs(nx) - o.w / 2; const ez = Math.abs(nz) - o.d / 2; if (ex > ez) { nx = Math.sign(nx); nz = 0; } else { nz = Math.sign(nz); nx = 0; } } const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (soft && go > 1.5) { if (o.state === 'rest') { o.state = 'fly'; o.vx = -nx * go * 1.3; o.vz = -nz * go * 1.3; o.vy = 3; o.va = 6; this.flying.push(o); } else this.hurt(o, o.hp + 1, -nx, -nz, 0.55, 'body'); } else if (!soft) { b.x += nx * (R - g); b.z += nz * (R - g); if (go > 3 && !o.bump) { o.bump = 0.6; this.on('bump', o); } } }
    for (const o of this.things) if (o.bump > 0) o.bump -= dt;
    for (const g of this.gifts) if (g.y <= 0.2 && Math.hypot(g.x - b.x, g.z - b.z) < 0.9 * S + 0.7) this.open(g);
    for (const s of this.snacks) if (!s.eaten && s.t > 0.35 && Math.hypot(s.x - b.x, s.z - b.z) < 1.15 * S) { s.eaten = true; this.wake = Math.min(1, this.wake + 0.13); b.boost = Math.max(b.boost, 1.2); this.on('snack', s); }
    this.snacks = this.snacks.filter((s) => !s.eaten && s.t < 12);
  }

  whirl() {
    const b = this.baby; if (b.spin) return; const t = this.toys[0]; const c = this.charge; const rx = t.x - b.x; const rz = t.z - b.z; const cross = rx * t.vz - rz * t.vx; let way = Math.abs(cross) > 0.8 ? Math.sign(cross) : b.way || 1; b.way = way;
    b.spin = { left: TAU * (0.95 + 0.75 * c + this.k.whirl * (0.4 + 0.6 * c)), way, c, w: 0, hit: new Set() }; b.run = 0; this.spins++; for (const q of this.toys) q.a = Math.atan2(q.z - b.z, q.x - b.x); this.on('spin', b.spin);
  }

  toysMove(dt, dir) {
    const b = this.baby; const L = this.reach; const S = this.S; const sp = b.spin; const self = this.toys[0].kind.fx === 'self' && this.stage !== 'nap';
    if (sp) { sp.w += ((8.6 + 2.6 * sp.c) * (this.rage > 0 ? 1.15 : 1) - sp.w) * (1 - Math.exp(-dt * 16)); sp.left -= sp.w * dt; }
    for (const t of this.toys) {
      const R = this.toyR(t); const l0 = Math.max(L * (t.kind.r > 0.9 ? 1.1 : 1), R + 0.8 * S); let ox = t.x; let oz = t.z;
      if (sp) { const a0 = this.toys[0].a; t.a = t.i ? a0 + (t.i / this.toys.length) * TAU : t.a + sp.way * sp.w * dt; const now = Math.hypot(t.x - b.x, t.z - b.z); const l = now + (l0 * 1.18 - now) * (1 - Math.exp(-dt * 14)); t.x = b.x + Math.cos(t.a) * l; t.z = b.z + Math.sin(t.a) * l; t.vx = -Math.sin(t.a) * sp.way * sp.w * l + b.vx; t.vz = Math.cos(t.a) * sp.way * sp.w * l + b.vz; t.y += (0.55 * S - t.y) * (1 - Math.exp(-dt * 12)); }
      else {
        const f = Math.exp(-dt * (this.stage === 'nap' ? 5 : 1.1)); t.vx *= f; t.vz *= f; if (self && dir) { const rx = t.x - b.x; const rz = t.z - b.z; const l = Math.hypot(rx, rz) || 1; const way = b.way || 1; const v = Math.hypot(t.vx, t.vz); if (v < 13 * S) { t.vx += (-rz / l) * way * 46 * dt * S; t.vz += (rx / l) * way * 46 * dt * S; } }
        t.x += t.vx * dt; t.z += t.vz * dt; const rx = t.x - b.x; const rz = t.z - b.z; const l = Math.hypot(rx, rz) || 1; if (l > l0) { const nx = rx / l; const nz = rz / l; t.x = b.x + nx * l0; t.z = b.z + nz * l0; const out = (t.vx - b.vx) * nx + (t.vz - b.vz) * nz; if (out > 0) { t.vx -= nx * out; t.vz -= nz * out; } }
        const near = R + 0.45 * S; if (l < near && l > 0.01) { t.x = b.x + (rx / l) * near; t.z = b.z + (rz / l) * near; } t.y += (0 - t.y) * (1 - Math.exp(-dt * 9)); t.a = Math.atan2(t.z - b.z, t.x - b.x);
      }
      t.x = clamp(t.x, -this.W - 0.4, this.W + 0.4); t.z = clamp(t.z, -this.D - 0.4, this.D + 0.4); t.roll += Math.hypot(t.x - ox, t.z - oz) / R; const v = Math.hypot(t.vx, t.vz); if (this.stage === 'won' || this.stage === 'nap') continue; this.strike(t, R, v, sp);
      if (t.kind.fx === 'pull') { const q = 3.6 * S; for (const o of this.things) if (o.state === 'idle' && !o.big && o.k.fly && !o.k.stack && o.hp < this.power * 0.6) { const dx = t.x - o.x; const dz = t.z - o.z; const d = Math.hypot(dx, dz); if (d < q && d > R) { const p = (sp ? 7 : 3) * dt * (1 - d / q); o.x += (dx / d) * p; o.z += (dz / d) * p; } } }
    }
    if (sp) { const turn = sp.way * sp.w * dt; b.face += turn; if (sp.left <= 0) { b.spin = null; this.after(); } }
  }
  after() { if (this.k.nappy) { const b = this.baby; this.clouds.push({ x: b.x, z: b.z, r: (1.6 + 0.5 * this.k.nappy) * this.S, t: 0, life: 1.4 }); this.on('poot', b); } }

  strike(t, R, v, sp) {
    const S = this.S; if (v < 2.2 * S) return; const rate = clamp(v / (24 * S), 0.12, 1.35) * (sp ? 0.34 + 0.98 * sp.c : 0.62); const P = this.power * rate * (t.i ? 0.7 : 1); const nx = t.vx / v; const nz = t.vz / v;
    for (const o of this.things) { if (o.state === 'gone' || o.state === 'fly') continue; if (this.t - (o.struck ?? -9) < 0.3 || gap(o, t.x, t.z) > R) continue; o.struck = this.t; if (o.state === 'rest') { this.knock(o, nx, nz, v * 0.5); continue; }
      const broke = this.hurt(o, P, nx, nz, clamp(v / (15 * S), 0.4, 1.3), 'toy', t); if (broke) this.effect(t, o, nx, nz); else if (!sp) { t.vx *= -0.35; t.vz *= -0.35; } else sp.left -= 0.35; }
    for (const f of this.folk) { if (!['walk', 'lunge', 'flee', 'lull'].includes(f.state) || Math.hypot(f.x - t.x, f.z - t.z) > R + 0.35 * f.tall + (f.way === 'song' ? 0.4 : 0)) continue; if (this.t - (f.struck ?? -9) < 0.35) continue; f.struck = this.t; f.hp -= Math.max(0.6, rate) * (sp ? 1 : 0.7); if (f.hp > 0) { this.on('clang', f); continue; } this.launch(f, Math.atan2(nz, nx), 9 * S * clamp(rate + 0.3, 0.6, 1.4)); this.points(f, 12 + 6 * f.tall); this.effect(t, f, nx, nz); }
    if (this.potty && this.potty.state === 'idle' && Math.hypot(this.potty.x - t.x, this.potty.z - t.z) < R + 0.6 * S) this.jackpot();
  }
  jackpot() { const p = this.potty; p.state = 'gone'; this.potty = null; for (let i = 0; i < 6; i++) this.drop(p.x, p.z); this.tantrum = Math.min(1, this.tantrum + 0.2); this.wake = 1; this.money += this.bill * 0.12; this.smashed += 5; this.on('jackpot', p); this.poke(); }

  effect(t, o, nx, nz) {
    const { fx } = t.kind; const S = this.S; t.n++;
    if (fx === 'splash') this.wave(o.x, o.z, 1.9 * S, this.power * 0.35, 'splash'); if (fx === 'snack' && t.n % 6 === 0) this.drop(o.x, o.z); if (fx === 'sweets' && t.n % 4 === 0) { this.drop(o.x, o.z); this.drop(o.x, o.z); this.on('confetti', o); }
    if (fx === 'boom' && t.n % 4 === 0) this.boom(o.x, o.z, 2.7 * S, this.power * 0.8); if (fx === 'grow') { if (t.big < 2) { t.big = Math.min(2, t.big + 0.035); this.on('stick', { t, o }); } } if (fx === 'lift' && t.n % 3 === 0) this.wave(o.x, o.z, 2.2 * S, this.power * 0.4, 'thump');
  }
  drop(x, z) { const a = this.rand() * TAU; const v = 2 + this.rand() * 2.5; this.snacks.push({ x, z, y: 0.6, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 6, t: 0, hue: this.rand() }); }
  poke() { this.chain++; this.chainT = 1.1; this.best = Math.max(this.best, this.chain); this.on('chain', { n: this.chain }); }
  points(at, n) { this.got += n * 0.35; this.wake = Math.min(1, this.wake + 0.05); if (this.rage <= 0) this.tantrum += 0.015 * this.k.lungs; this.smashed++; this.hits++; this.money += this.bill * 0.004; this.poke(); }
  get bill() { return (this._bill ||= this.things.reduce((a, o) => a + o.k.v * (o.k.stack || 1), 0)); }

  // Returns true when it gives way.
  hurt(o, dmg, nx, nz, force, by, t) {
    if (o.big && this.stage !== 'big') { if (by !== 'chain') this.on('tok', o); o.shake = 0.3; return false; }
    if (o.big && by !== 'toy' && by !== 'cry' && by !== 'boom') return false; if (by === 'toy' || by === 'body') this.hits++; const max = o.k.hp * this.hard; o.hp -= dmg; o.shake = 0.3; if (o.hp > 0) { this.on('crack', { o, k: o.hp / max, by }); if (o.big) { this.wake = Math.min(1, this.wake + 0.05); this.poke(); } return false; }
    this.poke(); let v = o.k.v; const S = this.S; const last = o.floors <= 1; const w = this.worth(o) / (o.k.stack || 1); if (!o.counted) { this.got += o.big ? 0 : w; this.wake = Math.min(1, this.wake + (w / this.need) * WAKE); if (this.rage <= 0) this.tantrum = Math.min(1, this.tantrum + (w / this.need) * 0.8 * this.k.lungs); this.money += v * (1 + 0.5 * this.lap); this.smashed++; }
    const fx = Math.max(0.35, force) * (t && t.kind.fx === 'far' ? 1.5 : 1); const y0 = o.y;
    if (!last) { const over = -o.hp; o.floors--; o.hp = max; o.drop += o.k.h; if (o.k.fly) { const p = { ...o, stackPiece: true, floors: 1, counted: true, y: y0 + 0.1, hp: 0.1, big: false, r: o.k.half * 0.8, w: 0, drop: 0 }; this.things.push(p); this.knock(p, nx, nz, 7 * fx * S); } this.on('floor', { o, nx, nz }); if (over > 0.3 * max && !o.big && by !== 'chain') this.hurt(o, over, nx, nz, force, by, t); return true; }
    if (o.k.fx) this.special(o, nx, nz);
    if (o.k.fly) { o.counted = true; this.knock(o, nx, nz, (t && t.kind.fx === 'lift' ? 5 : 8) * fx * S, t && t.kind.fx === 'lift' ? 1.9 : 1); this.on('broke', { o, nx, nz, fly: true }); } else { o.state = 'gone'; this.on('broke', { o, nx, nz }); }
    if (o.big) this.win(o); return true;
  }
  knock(o, nx, nz, v, up = 1) { const j = (this.rand() - 0.5) * 0.5; const c = Math.cos(j); const s = Math.sin(j); o.state = 'fly'; const k = 1 / (0.75 + 0.22 * Math.min(4, o.k.half)); o.vx = (nx * c - nz * s) * v * k; o.vz = (nx * s + nz * c) * v * k; o.vy = (4.5 + v * 0.34) * up * (0.8 + this.rand() * 0.4); o.va = (5 + this.rand() * 9) * (this.rand() < 0.5 ? -1 : 1); o.ta = o.ta || 0; o.ty = o.ty || 0; o.ax = -nz; o.az = nx; o.hitN = 0; if (o.w) { o.r = o.k.half * 0.7; o.w = 0; } this.flying.push(o); }

  special(o, nx, nz) {
    const { fx } = o.k; const S = this.S; if (fx === 'boom') this.queue.push({ t: 0.09, go: () => this.boom(o.x, o.z, 2.6 * Math.max(1, S * 0.9), this.power * 0.9 + 0.5) }); if (fx === 'candy') for (let i = 0; i < 4; i++) this.drop(o.x, o.z);
    if (fx === 'geyser') this.clouds.push({ x: o.x, z: o.z, r: 1.7, t: 0, life: o.big ? 3 : 5, water: true, tick: 0 }); if (fx === 'note') this.on('note', o);
    if (fx === 'roll') this.rolls.push({ type: o.k.roll, x: o.x, z: o.z, vx: 0.6 * (this.rand() - 0.5), vz: 5.5, r: 2, t: 0 }); if (fx === 'launch') this.rolls.push({ type: o.type, up: true, x: o.x, z: o.z, vx: nx * 2, vz: nz * 2, vy: 0, y: 0, r: o.k.r, t: 0, s: o.big ? 1 : 1, big: o.big });
  }
  boom(x, z, r, p) { this.on('boom', { x, z, r }); this.wave(x, z, r, p, 'boom'); }
  wave(x, z, r, p, kind) { this.waves.push({ x, z, r, p, kind, t: 0, now: 0, seen: new Set() }); }
  win(o) { this.stage = 'won'; this.done = 0; this.wake = 1; this.on('won', o); }

  fly(dt) {
    const G = this.place.id === 'space' || this.twist === 'low' ? 8 : 21; for (const o of this.flying) {
      o.vy -= G * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.ta += o.va * dt; o.ty += o.va * 0.4 * dt; const { r } = o;
      if (Math.abs(o.x) > this.W - r * 0.5) { o.x = clamp(o.x, -this.W + r * 0.5, this.W - r * 0.5); o.vx *= -0.55; } if (Math.abs(o.z) > this.D - r * 0.5) { o.z = clamp(o.z, -this.D + r * 0.5, this.D - r * 0.5); o.vz *= -0.55; }
      const v = Math.hypot(o.vx, o.vz); if (v > 2.5 && o.hitN < 2 && this.t - (o.last || 0) > 0.12) { for (const q of this.things) { if (q === o || q.state !== 'idle' || q.big || o.y > q.k.h * q.floors + 0.2) continue; if (this.t - (q.struck ?? -9) < 0.25 || gap(q, o.x, o.z) > r * 0.8) continue; q.struck = this.t; o.last = this.t; o.hitN++; const nx = o.vx / v; const nz = o.vz / v; this.hurt(q, this.power * 0.11 * clamp(v / 9, 0.3, 1.2) * this.k.bowl * (0.7 + 0.3 * r), nx, nz, clamp(v / 14, 0.3, 1), 'chain'); o.vx *= 0.72; o.vz *= 0.72; break; }
        for (const f of this.folk) if (f.state === 'walk' || f.state === 'flee') if (Math.hypot(f.x - o.x, f.z - o.z) < r + 0.3 && o.y < 1.4) { this.launch(f, Math.atan2(o.vz, o.vx), v * 0.9); this.points(f, 12); break; } }
      if (o.y <= 0 && o.vy < 0) { o.y = 0; const hard = -o.vy; if (o.k.smash && !o.k.bounce) { o.state = 'gone'; this.on('shatter', o); continue; } if (hard > 3.5) { o.vy = hard * 0.38; o.vx *= 0.6; o.vz *= 0.6; o.va *= 0.6; this.on('land', { o, v: hard }); } else { o.state = 'rest'; o.vy = 0; } }
    }
    this.flying = this.flying.filter((o) => o.state === 'fly'); for (const o of this.things) { if (o.drop > 0 && o.state === 'idle') { o.dv = (o.dv || 0) + 30 * dt; o.drop -= o.dv * dt; if (o.drop <= 0) { o.drop = 0; o.dv = 0; this.on('thump', o); } } if (o.shake > 0) o.shake -= dt; }
    if (this.things.length > 420) this.things = this.things.filter((o) => o.state !== 'gone');
  }

  drive(dt) {
    for (const o of this.things) { if (!o.k.drive || o.state !== 'idle') continue; if (o.go === undefined) { o.go = o.w ? (o.turn ? 0 : Math.PI / 2) * (this.rand() < 0.5 ? 1 : -1) : this.rand() * TAU; o.think = 0; } o.think -= dt; let sp = o.k.drive * (o.k.gold ? this.S : 1); const b = this.baby; const pad = o.k.half + 0.1;
      if (o.k.gold) { o.life -= dt; const away = Math.atan2(o.z - b.z, o.x - b.x); const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < 4 * this.S) o.go += wrap(away - o.go) * dt * 3; else sp *= 0.35; o.y = Math.abs(Math.sin(this.t * 9)) * 0.35; if (o.life <= 0) { o.state = 'gone'; this.potty = null; this.on('pottyGone', o); continue; } }
      let x = o.x + Math.cos(o.go) * sp * dt; let z = o.z + Math.sin(o.go) * sp * dt; let bad = Math.abs(x) > this.W - pad || Math.abs(z) > this.D - pad; if (!bad && !o.k.gold) for (const q of this.things) if (q !== o && q.state === 'idle' && gap(q, x + Math.cos(o.go) * pad, z + Math.sin(o.go) * pad) < 0.1) { bad = true; break; }
      if (bad) { if (o.k.gold) { o.go = Math.atan2(-o.z + (this.rand() - 0.5) * 8, -o.x + (this.rand() - 0.5) * 8); } else if (o.think <= 0) { o.go += this.rand() < 0.5 ? 1.571 : -1.571; o.think = 0.25; } x = o.x; z = o.z; } o.x = x; o.z = z; o.yaw = Math.PI / 2 - o.go; if (o.w) { const side = Math.abs(Math.cos(o.go)) > 0.7; o.w = side ? o.k.d : o.k.w; o.d = side ? o.k.w : o.k.d; } }
  }

  fields(dt) {
    const b = this.baby; for (const q of this.queue) { q.t -= dt; if (q.t <= 0) q.go(); } this.queue = this.queue.filter((q) => q.t > 0);
    for (const w of this.waves) { w.t += dt; w.now = Math.min(w.r, w.t * w.r * (w.kind === 'boom' ? 6 : 3.6)); for (const o of this.things) { if (o.state !== 'idle' || w.seen.has(o)) continue; if (gap(o, w.x, w.z) > w.now) continue; w.seen.add(o); if (o.big && w.kind !== 'boom' && w.kind !== 'cry') continue; const dx = o.x - w.x; const dz = o.z - w.z; const l = Math.hypot(dx, dz) || 1; this.hurt(o, w.p, dx / l, dz / l, 0.8, w.kind === 'cry' || w.kind === 'boom' ? w.kind : 'chain'); }
      for (const f of this.folk) if (!w.seen.has(f) && ['walk', 'lunge', 'flee', 'lull'].includes(f.state) && Math.hypot(f.x - w.x, f.z - w.z) < w.now) { w.seen.add(f); f.hp -= 1; if (f.hp <= 0) { this.launch(f, Math.atan2(f.z - w.z, f.x - w.x), 8 * this.S); this.points(f, 10); } } }
    this.waves = this.waves.filter((w) => w.t < (w.kind === 'boom' ? 0.3 : 0.4));
    for (const c of this.clouds) { c.t += dt; if (c.water) { c.tick -= dt; if (c.tick <= 0) { c.tick = 0.7; for (const o of this.things) if (o.state === 'idle' && !o.big && o.k.fly && o.hp < 1.2 * this.hard && gap(o, c.x, c.z) < c.r) this.hurt(o, 0.5 * this.power, (o.x - c.x) || 1, (o.z - c.z), 0.3, 'chain'); } } for (const f of this.folk) if ((f.state === 'walk' || f.state === 'lunge' || f.state === 'flee') && f.skin !== 'bot' && Math.hypot(f.x - c.x, f.z - c.z) < c.r) { this.launch(f, Math.atan2(f.z - c.z, f.x - c.x), c.water ? 5 : 3); this.points(f, 6); if (!c.water) this.on('stink', f); } } this.clouds = this.clouds.filter((c) => c.t < c.life);
    for (const r of this.rolls) { r.t += dt; if (r.up) { if (r.t > 0.5) { r.vy += 16 * dt; r.y += r.vy * dt; r.x += r.vx * dt; r.z += r.vz * dt; } if (r.y > 16 && !r.big) { r.gone = true; const spot = this.things.filter((o) => o.state === 'idle' && !o.big); const q = spot[Math.floor(this.rand() * spot.length)]; if (q) this.queue.push({ t: 0.5, go: () => this.boom(q.x, q.z, 2.6 * this.S, this.power * 0.9) }); } if (r.y > 60) r.gone = true; continue; } r.x += r.vx * dt; r.z += r.vz * dt; if (Math.abs(r.x) > this.W - 1) r.vx *= -1; if (r.z > this.D + 6) r.gone = true; for (const o of this.things) if (o.state === 'idle' && gap(o, r.x, r.z) < 1.1) { const last = this.stage; this.hurt(o, 99, r.vx * 0.2 + (o.x > r.x ? 0.5 : -0.5), 1, 1, 'chain'); this.stage = last; } for (const f of this.folk) if (f.state !== 'fly' && f.state !== 'wait' && Math.hypot(f.x - r.x, f.z - r.z) < 1.6) this.launch(f, Math.atan2(1, f.x - r.x), 9); } this.rolls = this.rolls.filter((r) => !r.gone);
    for (const s of this.snacks) { s.t += dt; if (s.y > 0.25 || s.vy > 0) { s.vy -= 20 * dt; s.y = Math.max(0.25, s.y + s.vy * dt); s.x = clamp(s.x + s.vx * dt, -this.W + 0.5, this.W - 0.5); s.z = clamp(s.z + s.vz * dt, -this.D + 0.5, this.D - 0.5); } const d = Math.hypot(s.x - b.x, s.z - b.z); if (s.t > 0.4 && d < 2.4 * this.S) { s.x += ((b.x - s.x) / d) * dt * 8; s.z += ((b.z - s.z) / d) * dt * 8; } }
    for (const g of this.gifts) { g.t += dt; if (g.y > 0) { g.y = Math.max(0, g.y - 13 * dt); if (g.y === 0) { this.on('giftLand', g); this.wave(g.x, g.z, 1.6, this.power * 0.4, 'thump'); } } }
    if (this.stage === 'mess' || this.stage === 'big') this.pace();
  }

  // What the mess so far sets off.
  pace() {
    const p = this.got / this.need; const b = this.baby; const ahead = (d) => { const a = b.face + (this.rand() - 0.5) * 1.6; return [clamp(b.x + Math.cos(a) * d, -this.W + 1.5, this.W - 1.5), clamp(b.z + Math.sin(a) * d, -this.D + 1.5, this.D - 1.5)]; };
    const due = this.place.gifts.length > 1 ? [0.14, 0.5] : [0.16]; const own = this.o.gifts || this.place.gifts; if (!this.o.daily && this.gave < own.length && p > due[Math.min(this.gave, due.length - 1)]) { const [x, z] = ahead(3.4); this.gifts.push({ type: own[this.gave++], x, z, y: 11, t: 0 }); this.on('gift', this.gifts[this.gifts.length - 1]); }
    if (this.step3 < 2 && p > (this.step3 ? 0.66 : 0.33)) { this.step3++; this.wake = 1; this.wave(b.x, b.z, 2.6 * this.S, this.power * 0.4, 'thump'); this.on('grow', { n: this.step3 }); }
    if (this.pottyAt === undefined) this.pottyAt = this.o.daily ? 0.3 : 0.38 + this.rand() * 0.4; if (!this.pottied && (this.place.n > 0 || this.o.daily) && p > this.pottyAt) { this.pottied = true; const [x, z] = ahead(5.5); this.potty = { type: 'potty', k: KINDS.potty, x, z, y: 0, r: 0.6, yaw: 0, hue: 0, floors: 1, hp: 99, drop: 0, state: 'idle', life: 14 }; this.things.push(this.potty); this.on('potty', this.potty); }
    if (this.tantrum >= 1 && this.rage <= 0) { this.tantrum = 0; this.rage = 5.2; this.cry = 0; this.wake = 1; this.on('tantrum'); }
    if (this.stage === 'mess' && p >= 1 && !this.o.daily) { this.stage = 'big'; this.wake = 1; this.big.hp = this.big.k.hp * this.hard * 1.5; this.on('loose', this.big); }
  }
  open(g) { this.gifts = this.gifts.filter((q) => q !== g); this.give(g.type); this.wake = 1; this.baby.run = READY; this.wave(g.x, g.z, 2.4 * this.S, this.power * 0.5, 'thump'); }

  // ---- grown-ups
  enter(f) { const side = this.rand() * 4 | 0; const a = (this.rand() - 0.5) * 1.6; f.x = side === 0 ? -this.W : side === 1 ? this.W : a * this.W; f.z = side < 2 ? a * this.D : side === 2 ? -this.D + 0.5 : this.D; f.y = 0; f.state = f.way === 'song' ? 'lull' : 'walk'; f.hp = f.skin === 'bot' ? 5 * (1 + this.lap * 0.4) : f.way === 'song' ? 0.8 : 0.5; f.act = 2.2 + this.rand(); f.tilt = 0; if (f.way !== 'run') this.on('adult', f); }
  launch(f, a, v) { if (this.baby.hug && this.baby.hug.f === f) this.baby.hug = null; f.state = 'fly'; f.vx = Math.cos(a) * v; f.vz = Math.sin(a) * v; f.vy = 5 + v * 0.42; f.va = 6 + v * 0.7; f.y = Math.max(f.y, 0.1); f.hits++; this.on('bonk', { f, v }); }
  people(dt, over) {
    const b = this.baby; const S = this.S; for (const f of this.folk) {
      if (f.state === 'wait') { f.wait -= dt; if (f.wait <= 0 && !over && !this.o.calm) this.enter(f); continue; }
      if (f.state === 'fly') { f.vy -= 21 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; f.tilt += f.va * dt; if (Math.abs(f.x) > this.W) { f.x = clamp(f.x, -this.W, this.W); f.vx *= -0.6; } if (Math.abs(f.z) > this.D) { f.z = clamp(f.z, -this.D, this.D); f.vz *= -0.6; } if (f.y <= 0) { f.y = 0; if (f.vy < -5) { f.vy *= -0.42; f.vx *= 0.6; f.vz *= 0.6; f.va *= 0.6; this.on('flop', f); } else { f.state = 'down'; f.down = f.way === 'run' ? 2.4 : 3.2 + this.rand() * 1.4; f.tilt = Math.round((f.tilt - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; } } continue; }
      if (f.state === 'down') { f.vx = f.vz = 0; f.down -= dt; if (f.down <= 0 && !over) { f.state = f.way === 'song' ? 'lull' : 'walk'; f.hp = f.skin === 'bot' ? 5 : 0.5; f.act = 1.5; f.tilt = 0; this.on('up', f); } continue; }
      const dx = b.x - f.x; const dz = b.z - f.z; const d = Math.hypot(dx, dz) || 1; const to = Math.atan2(dz, dx); if (over) { f.face = to; f.cheer = this.stage === 'nap'; f.walk += dt * 6; continue; } f.act -= dt; const pace = (f.way === 'run' ? 2.5 : f.skin === 'cop' || f.skin === 'guard' ? 3.7 : 3.1) * Math.max(0.75, f.tall ** 0.35) * (1 + 0.08 * this.lap) * S ** 0.5;
      if (f.way === 'run') { const near = d < 4.5 * S; f.state = near ? 'flee' : 'walk'; if (near) f.face += wrap(to + Math.PI - f.face) * dt * 6; else if (f.act <= 0) { f.act = 1.5 + this.rand() * 2; f.face = this.rand() * TAU; } this.stroll(f, near ? pace * 1.15 : pace * 0.4, dt); continue; }
      if (f.way === 'song') { f.y = 1.5 + Math.sin(this.t * 3 + f.seed * 9) * 0.15; f.face = to; const near = 2.2 * S; if (d > near) { f.x += (dx / d) * 2.5 * dt * S ** 0.5; f.z += (dz / d) * 2.5 * dt * S ** 0.5; } f.lulls = d < 3.1 * S; if (f.lulls && this.rage <= 0) b.lull = true; continue; }
      if (f.way === 'throw') { f.face += wrap(to - f.face) * dt * 7; const far = 5 * S ** 0.7; if (d > far + 0.6) this.stroll(f, pace * 0.85, dt, to); else if (d < far - 1.4) this.stroll(f, pace * 0.6, dt, to + Math.PI); else f.still = true; if (f.act <= 0 && d < far + 2) { f.act = 2.9 + this.rand(); const lead = 0.6; this.shots.push({ x0: f.x, z0: f.z, x: clamp(b.x + b.vx * lead, -this.W, this.W), z: clamp(b.z + b.vz * lead, -this.D, this.D), t: 0, life: 1.05, r: 1 * S ** 0.5, skin: f.skin }); f.throwT = 0.4; this.on('throw', f); } if (f.throwT > 0) f.throwT -= dt; continue; }
      if (f.state === 'lunge') { f.lt -= dt; if (f.lt > 0.34) { f.face = f.aim; continue; } const v = 7.4 * S ** 0.6; f.x += Math.cos(f.aim) * v * dt; f.z += Math.sin(f.aim) * v * dt; if (d < 0.55 * S + 0.42 * f.tall && !b.hug && !(b.safe > 0) && this.rage <= 0 && !b.spin) { b.hug = { f, t: 0.75 }; b.run = 0; this.wake = Math.max(0.02, this.wake - 0.2); f.lt = 1; this.on('hug', f); } if (f.lt <= 0 && !b.hug) { f.state = 'walk'; f.act = 1.1; } continue; }
      f.face += wrap(to - f.face) * dt * 6; this.stroll(f, pace, dt); if (d < 2.5 * S && f.act <= 0 && !b.hug && !(b.safe > 0)) { f.state = 'lunge'; f.lt = 0.95; f.aim = to; this.on('lunge', f); }
    }
    for (const s of this.shots) { s.t += dt; if (s.t < s.life || s.done) continue; s.done = true; const hit = Math.hypot(b.x - s.x, b.z - s.z) < s.r + 0.3 * S && this.rage <= 0; if (hit && !over) { this.wake = Math.max(0.02, this.wake - 0.13); b.slow = 0.9; } this.on('splat', { s, hit }); } this.shots = this.shots.filter((s) => !s.done);
  }
  stroll(f, v, dt, dir = f.face) { f.still = false; let x = f.x + Math.cos(dir) * v * dt; let z = f.z + Math.sin(dir) * v * dt; const R = 0.32 * f.tall; if (!(this.odd = !this.odd) || true) for (const o of this.things) { if (o.state !== 'idle' || (o.k.hp < 0.45 && o.floors < 2)) continue; const g = gap(o, x, z); if (g < R) { const nx = x - o.x; const nz = z - o.z; const l = Math.hypot(nx, nz) || 1; if (o.w) { const side = Math.abs(nx) - o.w / 2 > Math.abs(nz) - o.d / 2; if (side) { x += Math.sign(nx) * (R - g); z += Math.sign(dir) * v * dt * 0.8; } else { z += Math.sign(nz) * (R - g); x += (Math.cos(dir) >= 0 ? 1 : -1) * v * dt * 0.8; } } else { x += (nx / l) * (R - g) - (nz / l) * v * dt * 0.7; z += (nz / l) * (R - g) + (nx / l) * v * dt * 0.7; } } } f.x = clamp(x, -this.W, this.W); f.z = clamp(z, -this.D, this.D); f.walk += (v * dt * 3.4) / f.tall; }

  // The nearest thing worth a visit, for the arrow and the test players.
  target() { const b = this.baby; if (this.stage === 'big') return this.big; let best = null; let bv = 1e9; for (const o of this.things) { if (o.state !== 'idle' || o.big) continue; const d = Math.hypot(o.x - b.x, o.z - b.z) / (0.6 + this.worth(o) * 0.02); if (d < bv) { bv = d; best = o; } } return best; }
}
