// The rules of Don't Pop It! — no drawing, no sound, no DOM.
// Hold to blow the bubble (it follows your thumb and swells); let go and it shrinks; touch things to swallow them;
// sharp things pop you while it is blown up; blow it past full and it bursts. Swallow the place's quota and the
// whole place gets gulped: the camera pulls back and the next place begins, one scale bigger.
import { PLACES, THINGS, gumById, rngFor } from './places.js';

export const W = 720, H = 1280;
export const FIELD = { x0: 84, x1: 636, y0: 300, y1: 1020 };
const R_MIN = 28, R_MAX = 152;
const VULN = 0.2;          // below this blow level the bubble is crumpled and safe from spikes
const OVER_T = 0.62;       // seconds you may sit at full size before it bursts
const COMBO_T = 2.1;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export class Sim {
  constructor(opts) {
    opts = opts || {};
    this.on = opts.on || function () {};
    this.tun = opts.tuning || {};
    this.gum = gumById(opts.gum || 'pink');
    this.cfg = opts.cfg || {};
    this.daily = opts.daily || null;      // {name, seed, grow, spd, pts}
    this.rng = rngFor(opts.seed || 20261231);
    this.run();
  }

  run() {
    this.time = 0; this.score = 0; this.combo = 0; this.comboT = 0;
    this.hearts = 3; this.placeMult = 1; this.swallowed = 0; this.golds = 0;
    this.blow = 0.0; this.over = 0; this.radius = R_MIN;
    this.bx = W / 2; this.by = 760; this.bvx = 0; this.bvy = 0; this.tx = W / 2; this.ty = 760;
    this.invuln = 0; this.squeeze = 0; this.bestCombo = 0; this.biggest = 0;
    this.phase = 'play'; this.phaseT = 0; this.popWhy = '';
    this.caught = []; this.items = []; this.hazards = []; this.pops = [];
    this.p = 0;
    this.setupPlace(true);
  }

  setupPlace(first) {
    const p = this.p;
    const def = PLACES[p % PLACES.length];
    this.def = def; this.lap = Math.floor(p / PLACES.length);
    const ed = (this.cfg && this.cfg.edit) || {}, pi = p % PLACES.length;
    this.itemPool = (ed.items && Array.isArray(ed.items[pi]) && ed.items[pi].length) ? ed.items[pi] : def.items;
    this.hardPool = (ed.hard && Array.isArray(ed.hard[pi]) && ed.hard[pi].length) ? ed.hard[pi] : def.hard;
    this.pins = (ed.pin && ed.pin[pi]) || {};
    this.goal = def.goal + this.lap * 2;
    this.done = 0; this.placeMult = 1; this.placeT = 0; this.goldT = 3.2 + this.rng() * 1.5; this.goldDone = false;
    this.items = []; this.hazards = [];
    const hs = (this.tun.hazards === undefined ? 1 : this.tun.hazards) * (1 + this.lap * 0.16) * (this.daily && this.daily.spd ? this.daily.spd : 1);
    this.hspd = def.hspd * hs * (1 + p * 0.03);
    this.hunt = p >= 2 ? 26 + p * 4 : 0;
    this.itemT = 0; this.hazT = 2.6;
    this.itemScale = Math.min(1.32, 0.92 + p * 0.035);
    this.maxItems = first ? 3 : 4;
    this.maxHaz = Math.min(5, 1 + Math.floor(p * 0.75) + this.lap);
    if (first) { this.bx = W / 2; this.by = 760; this.tx = W / 2; this.ty = 760; this.bvx = 0; this.bvy = 0; }
    for (let i = 0; i < this.maxItems; i++) this.spawnItem(true);
    for (const k in this.pins) if (this.itemPool.indexOf(k) >= 0) { const px = this.pins[k]; this.items.push({ kind: k, gold: false, r: THINGS[k].r * this.itemScale, x: px[0], y: px[1], vx: 0, vy: 0, age: 0, ph: this.rng() * 6.28, bob: 18, rot: 0, pull: 0, pinned: true }); }
    this.on('place', { p, def, lap: this.lap });
  }

  get grow() { return 0.40 * (this.gum.perk.grow || 1) * (this.tun.grow || 1) * (this.daily && this.daily.grow ? this.daily.grow : 1); }
  get leak() { return 1.15 * (this.gum.perk.leak || 1); }
  get ptsMul() { return (this.gum.perk.pts || 1) * (this.daily && this.daily.pts ? this.daily.pts : 1); }
  // the headline number: the bubble's diameter in metres right now
  get metres() { return this.def.base * (0.30 + 0.72 * this.blow) * (1 + this.lap * 3); }

  spawnItem(inside) {
    const rng = this.rng, kinds = this.itemPool;
    let kind = kinds[Math.floor(rng() * kinds.length)];
    if (this.pins && this.pins[kind] && !inside) kind = kinds[Math.floor(rng() * kinds.length)];
    const r2 = THINGS[kind].r * this.itemScale;
    let x, y, vx = 0, vy = 0, mode;
    if (inside) { mode = rng() < 0.6 ? 'cross' : 'bob'; }
    else mode = rng() < 0.66 ? 'cross' : 'bob';
    if (mode === 'cross') {
      const side = rng() < 0.5 ? -1 : 1;
      x = side < 0 ? -r2 * 2.2 : W + r2 * 2.2;
      y = FIELD.y0 + 30 + rng() * (FIELD.y1 - FIELD.y0 - 60);
      const spd = (74 + this.p * 4 + rng() * 44) * (this.daily && this.daily.spd ? this.daily.spd : 1);
      vx = -side * spd;
    } else {
      x = FIELD.x0 + 20 + rng() * (FIELD.x1 - FIELD.x0 - 40);
      y = FIELD.y0 + 20 + rng() * (FIELD.y1 - FIELD.y0 - 40);
      const a = rng() * Math.PI * 2, spd = 34 + rng() * 30;
      vx = Math.cos(a) * spd; vy = Math.sin(a) * spd * 0.7;
    }
    if (this.hazards.some((h) => dist2(h.x, h.y, x, y) < 150 * 150)) { x = x < W / 2 ? W - r2 * 2.4 : -r2 * 2.4; }
    this.items.push({ kind, gold: false, r: r2, x, y, vx, vy, age: 0, ph: rng() * 6.28, bob: 14 + rng() * 20, rot: (rng() - 0.5) * 0.5, pull: 0 });
  }
  spawnHazard() {
    const rng = this.rng, kinds = this.hardPool;
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const r = THINGS[kind].r * Math.min(1.1, this.itemScale);
    let x, y, vx = 0, vy = 0, mode;
    const roll = rng();
    mode = roll < 0.56 ? 'cross' : roll < 0.86 || this.p < 1 ? 'hover' : 'train';
    let tries = 0;
    do {
      if (mode === 'cross' || mode === 'train') {
        const side = rng() < 0.5 ? -1 : 1;
        x = side < 0 ? -r * 2.4 : W + r * 2.4;
        // most spikes head straight for the bubble's height so they must be answered
        y = rng() < 0.62 ? clamp(this.by + (rng() - 0.5) * 90, FIELD.y0 + 30, FIELD.y1 - 30) : FIELD.y0 + 40 + rng() * (FIELD.y1 - FIELD.y0 - 80);
        vx = -side * this.hspd * (0.8 + rng() * 0.35);
      } else {
        x = FIELD.x0 + 40 + rng() * (FIELD.x1 - FIELD.x0 - 80);
        y = FIELD.y0 + 40 + rng() * (FIELD.y1 - FIELD.y0 - 80);
      }
      tries++;
    } while (tries < 8 && dist2(x, y, this.bx, this.by) < 190 * 190);
    const h = { kind, r, x, y, vx, vy, mode, age: 0, ph: rng() * 6.28, life: mode === 'hover' ? 4.4 + rng() * 1.8 : 12, hitT: 0, rot: 0, bob: 10 + rng() * 26, leave: 0, hunt: (mode === 'cross' || mode === 'train') ? this.hunt : 0 };
    this.hazards.push(h);
    if (mode === 'train') {
      const dx = -Math.sign(vx) * 108;
      this.hazards.push({ kind: kinds[(kinds.indexOf(kind) + 1) % kinds.length], r: r * 0.92, x: x + dx, y: y + (rng() < 0.5 ? 46 : -46), vx, vy: 0, mode: 'cross', age: 0, ph: rng() * 6.28, life: 12, hitT: 0, rot: 0, bob: 0, leave: 0 });
    }
  }

  pop(why) {
    if (this.phase !== 'play' || this.invuln > 0) return;
    this.hearts--; this.popWhy = why; this.blow = 0; this.radius = R_MIN; this.over = 0;
    this.combo = 0; this.comboT = 0;
    this.caught.length = Math.max(0, this.caught.length - 2);
    this.hazards = [];
    this.on('pop', { x: this.bx, y: this.by, why, hearts: this.hearts });
    if (this.hearts <= 0) { this.phase = 'over'; this.phaseT = 0; this.on('over', { score: this.score, metres: this.metres, p: this.p }); }
    else { this.invuln = 1.7; this.phaseT = 0; }
  }

  startGulp() {
    this.phase = 'gulp'; this.phaseT = 0; this.gulpSaid = false;
    const next = PLACES[(this.p + 1) % PLACES.length];
    this.on('cleared', { p: this.p, def: this.def, next, lap: this.lap });
  }

  step(dt, inp) {
    if (dt <= 0) return;
    this.time += dt;
    if (this.phase === 'gulp') {
      this.phaseT += dt;
      if (!this.gulpSaid && this.phaseT > 0.72) { this.gulpSaid = true; this.on('gulpWorld', { p: this.p }); this.squeeze = 0.16; }
      if (this.phaseT > 1.35) {
        this.p++;
        if (this.hearts <= 1) this.hearts = 2;
        this.blow = 0.16; this.invuln = 1.0; this.combo = 0; this.comboT = 0;
        this.phase = 'play'; this.phaseT = 0;
        this.setupPlace(false);
      }
      this.squeeze *= Math.pow(0.02, dt);
      return;
    }
    if (this.phase === 'over') { this.phaseT += dt; this.squeeze *= Math.pow(0.02, dt); return; }

    if (this.invuln > 0) this.invuln -= dt;
    if (this.squeeze) this.squeeze *= Math.pow(0.05, dt);
    if (Math.abs(this.squeeze) < 0.002) this.squeeze = 0;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }

    // ---- blow and steer
    const held = !!(inp && inp.active);
    if (held) {
      this.blow += dt * this.grow;
      if (this.blow >= 1) {
        this.blow = 1; this.over += dt;
        if (this.over > OVER_T * (this.gum.perk.over || 1)) { this.pop('over'); }
      }
      this.tx = clamp(inp.x, FIELD.x0, FIELD.x1);
      this.ty = clamp(inp.y - 132, FIELD.y0, FIELD.y1);
    } else {
      this.blow -= dt * this.leak; if (this.blow < 0) this.blow = 0;
      this.over = 0;
    }
    const k = 72, d = 13;
    this.bvx += ((this.tx - this.bx) * k - this.bvx * d) * dt;
    this.bvy += ((this.ty - this.by) * k - this.bvy * d) * dt;
    this.bx += this.bvx * dt; this.by += this.bvy * dt;
    this.radius = R_MIN + (R_MAX - R_MIN) * this.blow;
    this.biggest = Math.max(this.biggest, this.metres);
    this.placeT += dt;

    // ---- the director: what shows up and when
    if (this.items.length < this.maxItems) {
      this.itemT -= dt;
      if (this.itemT <= 0) { this.spawnItem(false); this.itemT = Math.max(0.3, 0.95 - this.p * 0.04); }
    }
    if (this.placeT > 2.2 && !this.goldDone) {
      this.goldT -= dt;
      if (this.goldT <= 0 && this.items.length < this.maxItems + 1) { this.items.push(this.goldItem()); this.goldDone = true; }
    }
    if (this.placeT > 2.6 && this.hazards.length < this.maxHaz) {
      this.hazT -= dt;
      if (this.hazT <= 0) { this.spawnHazard(); this.hazT = Math.max(0.5, (1.9 - this.p * 0.12) * (this.daily && this.daily.spd ? 1 / this.daily.spd : 1)); }
    }

    // ---- things
    const rad = this.radius;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      if (it.pull > 0) {
        // being swallowed: slide into the bubble
        it.pull += dt * 5;
        const f = Math.min(1, it.pull);
        it.x += (this.bx - it.x) * Math.min(1, dt * 12 * f);
        it.y += (this.by - it.y) * Math.min(1, dt * 12 * f);
        if (f >= 1) { this.items.splice(i, 1); }
        continue;
      }
      it.x += it.vx * dt; it.y += it.vy * dt + Math.sin(this.time * 1.7 + it.ph) * it.bob * dt;
      it.rot += dt * 0.35 * (it.vx < 0 ? -1 : 1);
      if (it.vx === 0 && it.vy === 0) { /* static */ }
      if (it.vx !== 0 || it.vy !== 0) {
        if (it.x < FIELD.x0 - it.r) { if (it.vx < 0 && Math.abs(it.vx) < 60) { it.vx = -it.vx; it.x = FIELD.x0 - it.r; } }
        if (it.x > FIELD.x1 + it.r) { if (it.vx > 0 && Math.abs(it.vx) < 60) { it.vx = -it.vx; it.x = FIELD.x1 + it.r; } }
      }
      if (it.y < FIELD.y0) { it.vy = Math.abs(it.vy); it.y = FIELD.y0; }
      if (it.y > FIELD.y1) { it.vy = -Math.abs(it.vy); it.y = FIELD.y1; }
      // off screen (crossers that left): recycle
      if (it.x < -it.r * 3 - 120 || it.x > W + it.r * 3 + 120) { this.items.splice(i, 1); continue; }
      if (dist2(it.x, it.y, this.bx, this.by) < (rad + it.r * 0.22) * (rad + it.r * 0.22)) this.swallow(it);
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.age += dt; if (h.hitT > 0) h.hitT -= dt;
      if (h.mode === 'cross' || h.mode === 'train') {
        h.x += h.vx * dt;
        h.y += Math.sin(this.time * 2.1 + h.ph) * h.bob * dt;
        if (h.hunt) h.y += clamp(this.by - h.y, -1, 1) * h.hunt * dt;
        h.rot += dt * 0.6;
        if (h.x < -h.r * 3 - 160 || h.x > W + h.r * 3 + 160) { this.hazards.splice(i, 1); continue; }
      } else {
        // hover: drift in a small loop, then leave upwards/sideways
        if (h.age < h.life) { h.x += Math.cos(this.time * 1.3 + h.ph) * 26 * dt; h.y += Math.sin(this.time * 1.6 + h.ph) * 22 * dt; h.rot += dt * 0.4; }
        else { h.leave += dt; h.y -= (90 + h.leave * 260) * dt; h.x += (h.x < W / 2 ? -1 : 1) * 60 * dt; if (h.leave > 1.4) { this.hazards.splice(i, 1); continue; } }
      }
      const rr2 = rad * 0.94 + h.r * 0.46;
      if (dist2(h.x, h.y, this.bx, this.by) < rr2 * rr2) {
        if (this.blow > VULN && this.invuln <= 0) { this.pop('spike'); break; }
        else if (h.hitT <= 0) {
          h.hitT = 0.9;
          // nudge the spike away so it does not sit on the bubble
          const dx = h.x - this.bx, dy = h.y - this.by, dd = Math.sqrt(dx * dx + dy * dy) || 1;
          h.x += (dx / dd) * 26; h.y += (dy / dd) * 26;
          this.on('bounce', { x: h.x, y: h.y });
        }
      }
    }
    // caught things swirl inside the bubble
    for (const c of this.caught) { c.a += c.w * dt; }
  }

  goldItem() {
    const x = this.bx < W / 2 ? W + 70 : -70;
    const y = FIELD.y0 + 60 + this.rng() * (FIELD.y1 - FIELD.y0 - 120);
    return { kind: 'gold', gold: true, r: 40, x, y, vx: (x > W / 2 ? -1 : 1) * (58 + this.p * 2), vy: 0, age: 0, ph: this.rng() * 6.28, bob: 26, rot: 0, pull: 0 };
  }

  swallow(it) {
    it.pull = 0.001;
    this.swallowed++;
    this.done++;
    const base = THINGS[it.kind].pts || 10;
    this.combo = this.comboT > 0 ? Math.min(5, this.combo + 1) : 1;
    this.comboT = COMBO_T;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    let pts = Math.round(base * this.combo * this.placeMult * this.ptsMul);
    if (it.gold) {
      this.golds++;
      this.placeMult = Math.min(8, this.placeMult * 2);
      this.blow = Math.min(1, this.blow + 0.22);
      pts = Math.round(120 * this.placeMult * this.ptsMul);
      this.combo = Math.min(5, this.combo + 2);
      this.on('gold', { x: it.x, y: it.y, mult: this.placeMult });
    }
    this.score += pts;
    this.blow = Math.min(0.999, this.blow + 0.055);
    this.squeeze = -0.1;
    // keep a few trophies floating inside the bubble (oldest go first)
    if (this.caught.length >= 12) this.caught.shift();
    const a = this.rng() * 6.28, dd = 0.25 + this.rng() * 0.5;
    this.caught.push({ kind: it.kind, a, dd, w: (this.rng() < 0.5 ? -1 : 1) * (0.25 + this.rng() * 0.3), rot: (this.rng() - 0.5) * 0.7, r: it.r * 0.78, age: 0 });
    this.on('gulp', { x: it.x, y: it.y, kind: it.kind, pts, combo: this.combo, gold: !!it.gold, mult: this.placeMult });
    if (this.done >= this.goal) this.startGulp();
  }
}
