// The rules of a run. Draws nothing and makes no sound, so simulated players can run it headless.
import { makeTown } from './town.js';
import { PERKS } from './perks.js';

export const TOWNS = 7;
const STEP = 0.3;
const WORTH = { house: 100, tree: 20, deer: 300, star: 200, grump: 150, roller: 200, giant: 250 };
const SIZE = { house: 1.45, deer: 0.9, tree: 0.55 };

export function randomizer(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const turn = (from, to) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Sim {
  constructor({ tuning, firstTown, seed = 1, taught = true, on = () => {} }) {
    this.tuning = tuning; this.firstTown = firstTown; this.on = on;
    this.rand = randomizer(seed);
    this.perks = {};
    this.score = 0; this.town = 0; this.deer = 1; this.wrapped = 0; this.houses = 0; this.best = 0; this.hits = 0; this.cuts = 0; this.close = 0;
    this.nightMax = 60; this.time = tuning.night; this.t = 0; this.over = false; this.won = false;
    this.calm = !taught;
    this.enter();
  }

  has(perk) { return this.perks[perk] || 0; }
  get speed() { return this.tuning.speed * (1 + 0.025 * Math.min(10, this.town)) * (1 + 0.09 * this.has('swift')); }
  get length() { return this.tuning.ribbon * (1 + 0.3 * this.has('long')); }
  get team() { return 1.9 + Math.ceil(this.deer / 2) * 1.35; }

  enter() {
    const plan = makeTown(this.town, this.rand, this.town === 0 ? this.firstTown : null, this.deer < 8);
    this.R = plan.R; this.look = plan.look;
    this.things = plan.things.map((o) => ({ ...o, lit: false, r: SIZE[o.type] || 0.8 }));
    this.foes = [];
    this.stars = [];
    this.x = 0; this.z = this.R - 6; this.h = -Math.PI / 2; this.spin = 0;
    this.head = 0; this.path = [];
    for (let d = -14; d <= 0; d += STEP) this.path.push({ x: 0, z: this.z - d, d });
    this.cut = 0;
    this.safe = 1.5; this.state = 'play'; this.starIn = 7 + this.rand() * 6; this.foeIn = 13;
    const n = Math.round(plan.foes * this.tuning.grumps);
    for (let i = 0; i < n; i++) this.spawn(i);
    this.on('town', { n: this.town });
  }

  spawn(i, edge) {
    const { town, rand } = this;
    const pool = ['grump', ...(town >= 2 ? ['roller'] : []), ...(town >= 4 ? ['giant'] : [])];
    const type = i !== undefined && i < pool.length && !edge ? pool[pool.length - 1 - i] : pool[Math.floor(rand() * pool.length)];
    let x = 0; let z = 0;
    for (let k = 0; k < 40; k++) {
      const a = rand() * 6.283; const r = edge ? this.R - 1 : rand() * (this.R - 4);
      x = Math.cos(a) * r; z = Math.sin(a) * r;
      if (Math.hypot(x - this.x, z - this.z) > 10 && this.things.every((o) => o.type === 'tree' || Math.hypot(o.x - x, o.z - z) > 3)) break;
    }
    const f = { type, x, z, h: rand() * 6.28, mood: 'walk', wait: 0, r: type === 'giant' ? 1.25 : 0.75, hp: type === 'giant' ? 2 : 1, goal: null, id: (this.ids = (this.ids || 0) + 1), born: this.t };
    this.foes.push(f);
    this.on('foe', f);
  }

  get left() { return this.things.filter((o) => !o.lit && o.type !== 'tree'); }

  take(perk) {
    this.perks[perk] = this.has(perk) + 1;
    if (perk === 'rest') this.time = Math.min(this.nightMax, this.time + 15);
  }

  next() { this.town++; this.enter(); }

  // dir is the way the thumb points, or null to carry straight on.
  step(dt, dir) {
    if (this.over || this.state !== 'play') return;
    this.t += dt;
    if (!this.calm) this.time -= dt * this.tuning.drain * (1 + 0.1 * this.town + 0.006 * this.town ** 2) * 0.9 ** this.has('slow');
    this.safe = Math.max(0, this.safe - dt);
    const want = dir ? Math.max(-3.7, Math.min(3.7, turn(this.h, Math.atan2(dir.z, dir.x)) * 9)) : 0;
    this.spin += (want - this.spin) * Math.min(1, dt * 16);
    this.h += this.spin * dt;
    const [px, pz] = [this.x, this.z];
    this.x += Math.cos(this.h) * this.speed * dt; this.z += Math.sin(this.h) * this.speed * dt;
    for (const o of this.things) if (o.type !== 'tree') this.slide(o.x, o.z, o.r, 1);
    const far = Math.hypot(this.x, this.z);
    if (far > this.R) { this.slide(0, 0, this.R, -1); }
    this.head += Math.hypot(this.x - px, this.z - pz);
    const last = this.path[this.path.length - 1];
    if (this.head - last.d >= STEP) this.path.push({ x: this.x, z: this.z, d: this.head });
    this.cut = Math.max(this.cut, this.head - this.team - this.length);
    const keep = Math.min(this.cut, this.head - this.team - 2) - STEP * 2;
    let drop = 0; while (this.path[drop + 1].d < keep) drop++;
    if (drop > 8) this.path.splice(0, drop);
    this.meet(dt);
    if (this.over) return;
    this.starry(dt);
    this.tie(px, pz);
    if (this.time <= 0) this.end();
  }

  // Straight on with no rules, for take-off and landing.
  coast(dt) {
    const v = this.speed * dt; this.x += Math.cos(this.h) * v; this.z += Math.sin(this.h) * v; this.spin *= 0.9;
    this.head += v; if (this.head - this.path[this.path.length - 1].d >= STEP) this.path.push({ x: this.x, z: this.z, d: this.head });
    if (this.path.length > 400) this.path.splice(0, 60);
    if (this.state !== 'play') this.cut = this.head;
  }

  // Glide round a circle: side 1 keeps the sleigh out, -1 keeps it in.
  slide(cx, cz, r, side) {
    const dx = this.x - cx; const dz = this.z - cz; const d = Math.hypot(dx, dz) || 0.001;
    if (side > 0 ? d >= r : d <= r) return;
    const nx = dx / d; const nz = dz / d;
    this.x = cx + nx * r; this.z = cz + nz * r;
    const into = (Math.cos(this.h) * nx + Math.sin(this.h) * nz) * side;
    if (into < 0) {
      const tx = -nz; const tz = nx; const k = Math.cos(this.h) * tx + Math.sin(this.h) * tz >= 0 ? 1 : -1;
      this.h += turn(this.h, Math.atan2(tz * k, tx * k)) * 0.35;
    }
  }

  // Has the lead reindeer come back to its own ribbon?
  tie(px, pz) {
    const { path } = this;
    const newest = this.head - Math.max(8, this.team + 1.5);
    let hit = -1;
    for (let i = 0; i < path.length - 1 && path[i].d < newest; i++) {
      if (path[i].d < this.cut) continue;
      const a = path[i]; const b = path[i + 1];
      if ((a.x - this.x) ** 2 + (a.z - this.z) ** 2 < 0.8 || cross(px, pz, this.x, this.z, a.x, a.z, b.x, b.z)) { hit = i; break; }
    }
    if (hit < 0) return;
    const loop = path.slice(hit).map((p) => [p.x, p.z]);
    loop.push([this.x, this.z]);
    this.cut = this.head;
    this.close_(loop);
  }

  close_(loop) {
    const reach = 0.45 + 0.9 * this.has('wide');
    const inside = (o) => within(loop, o.x, o.z) || near(loop, o.x, o.z) < reach;
    const got = [...this.things.filter((o) => !o.lit && inside(o)), ...this.stars.filter(inside), ...this.foes.filter((f) => within(loop, f.x, f.z))];
    if (!got.length) { this.on('empty', { loop }); return; }
    const many = Math.min(10, got.length);
    let points = 0; let time = 0;
    const fade = Math.max(0.35, 0.95 ** this.town);
    for (const o of got) {
      const tree = o.type === 'tree';
      points += WORTH[o.type] * (tree ? 1 + 2 * this.has('trees') : 1);
      time += tree ? 0.5 + 0.5 * this.has('trees') : o.type === 'house' ? 4.5 * fade + 1.5 * this.has('warm') : o.type === 'star' ? 8 * fade : o.type === 'deer' ? 5 : 3 * fade;
      if ('mood' in o) { o.hp--; if (o.hp > 0) { o.type = 'grump'; o.r = 0.75; o.mood = 'daze'; o.wait = 2.5; } else o.gone = true; }
      else if (o.type === 'star') o.gone = true;
      else { o.lit = true; o.litAt = this.t; }
      if (o.type === 'house') this.houses++;
      if (o.type === 'deer') this.deer++;
    }
    this.foes = this.foes.filter((f) => !f.gone); this.stars = this.stars.filter((s) => !s.gone);
    if (this.has('frost')) for (const f of this.foes) { f.mood = 'daze'; f.wait = Math.max(f.wait, 2 + this.has('frost')); }
    points *= many; time *= 1 + 0.06 * (many - 1);
    this.score += points; this.wrapped += got.length; this.best = Math.max(this.best, got.length);
    this.calm = false;
    this.time = Math.min(this.nightMax, this.time + time);
    this.on('wrap', { loop, got, points, time, many });
    if (!this.left.length) this.clear();
  }

  clear() {
    this.state = 'clear';
    const bonus = 250 * (this.town + 1);
    const all = this.things.every((o) => o.lit);
    this.score += bonus * (all ? 2 : 1);
    this.time = Math.min(this.nightMax, this.time + 8);
    const win = !this.won && this.deer >= 8;
    if (win) { this.won = true; this.score += 5000; }
    this.on('clear', { bonus: bonus * (all ? 2 : 1), all, win });
  }

  offer(open) {
    const pool = open.filter((k) => this.has(k) < PERKS[k].max);
    const out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]);
    return out;
  }

  starry(dt) {
    this.starIn -= dt;
    if (this.starIn <= 0 && !this.calm) {
      this.starIn = (17 + this.rand() * 8) * 0.65 ** this.has('stars');
      for (let k = 0; k < 20; k++) {
        const a = this.rand() * 6.283; const r = 5 + this.rand() * 6; const x = this.x + Math.cos(a) * r; const z = this.z + Math.sin(a) * r;
        if (Math.hypot(x, z) < this.R - 3 && this.things.every((o) => o.type === 'tree' || Math.hypot(o.x - x, o.z - z) > 2)) { const s = { type: 'star', x, z, life: 10, r: 0.6 }; this.stars.push(s); this.on('star', s); break; }
      }
    }
    for (const s of this.stars) s.life -= dt;
    this.stars = this.stars.filter((s) => s.life > 0);
  }

  meet(dt) {
    const { town, rand } = this;
    this.foeIn -= dt;
    if (this.foeIn <= 0 && town > 0) { this.foeIn = Math.max(9, 18 - town); if (this.foes.length < Math.min(7, 2 + town * 0.6) * this.tuning.grumps) this.spawn(undefined, true); }
    for (const f of this.foes) {
      f.wait = Math.max(0, f.wait - dt);
      let v = 0;
      if (f.mood === 'daze' || f.mood === 'chew') { if (!f.wait) f.mood = 'walk'; }
      else if (f.mood === 'aim') { if (!f.wait) { f.mood = 'dash'; f.wait = 1.1; } }
      else if (f.mood === 'dash') { v = 12; if (!f.wait || Math.hypot(f.x, f.z) > this.R - 0.5) { f.mood = 'daze'; f.wait = 2.2; } }
      else {
        const away = Math.hypot(f.x - this.x, f.z - this.z);
        let bit = null; let best = 5;
        for (let i = 0; i < this.path.length; i += 4) { const p = this.path[i]; if (p.d < this.cut || p.d > this.head - this.team - 2) continue; const d = Math.hypot(p.x - f.x, p.z - f.z); if (d < best) { best = d; bit = p; } }
        f.cool = Math.max(0, (f.cool || 1.5) - dt);
        if (f.type === 'roller' && away < 11 && !f.cool) { f.mood = 'aim'; f.wait = 0.95; f.cool = 3.5; f.h = Math.atan2(this.z - f.z, this.x - f.x); this.on('aim', f); continue; }
        if (!f.goal || Math.hypot(f.goal.x - f.x, f.goal.z - f.z) < 1 || rand() < dt * 0.12) { const a = rand() * 6.283; const r = Math.sqrt(rand()) * (this.R - 3); f.goal = { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
        const to = bit || f.goal;
        f.h += turn(f.h, Math.atan2(to.z - f.z, to.x - f.x)) * Math.min(1, dt * 3);
        v = (f.type === 'giant' ? 1.5 : 1.7 + 0.1 * Math.min(10, town)) * (bit ? 1.25 : 1);
      }
      f.v = v;
      if (v) {
        f.x += Math.cos(f.h) * v * dt; f.z += Math.sin(f.h) * v * dt;
        for (const o of this.things) if (o.type !== 'tree') { const d = Math.hypot(f.x - o.x, f.z - o.z) || 0.01; const m = o.r + f.r; if (d < m) { f.x = o.x + ((f.x - o.x) / d) * m; f.z = o.z + ((f.z - o.z) / d) * m; } }
        const d = Math.hypot(f.x, f.z); if (d > this.R) { f.x *= this.R / d; f.z *= this.R / d; }
      }
      if (f.mood === 'walk' || f.mood === 'dash') this.snip(f);
      const near = Math.hypot(f.x - this.x, f.z - this.z);
      if (near < f.r + 0.55 && f.mood !== 'daze' && !this.safe) this.bump(f);
      else if (near < f.r + 1.7 && f.mood !== 'daze' && !this.safe) f.brush = true;
      else if (f.brush && near > f.r + 2.3) { f.brush = false; if (f.mood !== 'daze' && !this.safe) { this.close++; this.score += 25; this.on('close', f); } }
    }
  }

  snip(f) {
    let at = null;
    for (const p of this.path) if (p.d >= this.cut && p.d < this.head - this.team && Math.hypot(p.x - f.x, p.z - f.z) < f.r) at = p;
    if (!at) return;
    if (this.has('strong') && this.t > (this.shield || 0)) {
      this.shield = this.t + 12 - 4 * this.has('strong'); f.mood = 'daze'; f.wait = 2.5;
      this.on('ping', f); return;
    }
    const bits = this.path.filter((p) => p.d >= this.cut && p.d <= at.d).map((p) => [p.x, p.z]);
    this.cut = at.d + STEP * 2; if (bits.length > 24) this.cuts++;
    if (f.mood !== 'dash') { f.mood = 'chew'; f.wait = 3.5; }
    this.on('snip', { f, bits });
  }

  bump(f) {
    f.brush = false; f.mood = 'daze'; f.wait = 2.5; this.safe = 2; this.hits++;
    const a = Math.atan2(f.z - this.z, f.x - this.x); f.x += Math.cos(a) * 1.4; f.z += Math.sin(a) * 1.4;
    const lost = Math.min(4, this.time); this.time -= 4;
    this.on('bump', { f, lost });
    if (this.time <= 0) this.end();
  }

  end() {
    if (this.has('dawn')) { this.perks.dawn = 0; this.time = 15; this.on('saved'); return; }
    this.time = 0; this.over = true; this.state = 'over'; this.on('over');
  }
}

function cross(ax, az, bx, bz, cx, cz, dx, dz) {
  const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0;
}

function within(loop, x, z) {
  let odd = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [xi, zi] = loop[i]; const [xj, zj] = loop[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) odd = !odd; }
  return odd;
}

function near(loop, x, z) { let m = 1e9; for (const [a, b] of loop) m = Math.min(m, Math.hypot(a - x, b - z)); return m; }
