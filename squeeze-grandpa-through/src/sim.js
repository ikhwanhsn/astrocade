// The rules, without any drawing. y grows upwards. He is always either wedged in a hole, in the air, or in the last squeeze.
import { COUNT, PRESENTS, layout, randomizer } from './places.js';

export const CARDS = { beans: 2, butter: 3, eyes: 2, pants: 2, magnet: 3, duck: 2, plug: 3, chilli: 3 };
export const G = 1900;
const PULL = 220; const LOW = 480; const HIGH = 1500;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Sim {
  // o: { seed, cards, ease (1 or less after losses), first, daily, extra, tuning, on(type, data) }
  constructor(n, o = {}) {
    this.o = o; this.n = n; this.cards = o.cards || {}; this.rand = randomizer((o.seed || 1) + 9); const map = layout(n, o.seed || 1, { first: o.first, extra: o.extra, soon: !!o.ease && o.ease < 1 }); Object.assign(this, map); const tune = { power: 1, foam: 1, hole: 1, ...o.tuning }; this.tune = tune; this.wide = 1 + (1 - Math.min(1, o.ease || 1)) * 0.6;
    this.t = 0; this.g = G * (this.p.grav || 1) * (this.twist === 'floaty' ? 0.65 : 1); this.body = { x: 360, y: 0, vx: 0, vy: 0, a: 0 }; this.fat = this.twist === 'fatty' ? 0.6 : 0; this.stuck = this.holes[0]; this.last = this.stuck; this.stuckT = 0; this.free = null; this.pull = null; this.toots = this.maxToots; this.combo = 0; this.best = 0; this.points = 0; this.cleans = 0; this.falls = 0; this.pops = 0; this.high = 0; this.seen = new Set(); this.wearT = 0; this.burp = 0; this.state = 'play'; this.cram = null; this.golden = 0; this.eaten = 0; this.touch = null; this.butterT = 0; this.floatT = 0; this.drainT = 0;
    const speed = this.p.foam * (1 + this.lap * 0.3 + (this.lap ? 0.25 - (n % COUNT) * 0.02 : 0)) * tune.foam * (o.ease || 1) * (1 - 0.1 * (this.cards.plug || 0)); this.foam = { y: -760, v: o.first ? 12 : speed, base: speed }; this.ducks = (n < 2 ? 2 : n < 4 ? 1 : 0) + (this.cards.duck || 0) + Math.min(2, Math.floor((1 - (o.ease || 1)) / 0.13));
    if (n === 0 || o.first) this.foam.y = -1000;
  }
  get maxToots() { return 1 + (this.cards.beans || 0); }
  get r() { return 60 + 22 * this.fat; }
  get kind() { return this.lap ? 0.15 : Math.max(0.2, 1 - (this.n % COUNT) * 0.075); }
  get cleanW() { return 24 + 8 * (this.cards.butter || 0) + (this.n < 3 ? 6 : 0) + (this.butterT > 0 ? 44 : 0); }
  on(type, d) { if (this.o.on) this.o.on(type, d); }

  // ---- the thumb. Points are in the world.
  press(x, y) { this.touch = { x, y, ox: x, oy: y }; if (this.state !== 'play') return; if (this.cram) { this.cram.hold = this.cram.hold || 0.0001; return; } if (this.stuck) this.begin(); else if (!this.burp) this.toot(x, y); }
  begin() { if (this.touch && this.stuck && !this.stuck.k.cannon) { this.touch.ox = this.touch.x; this.touch.oy = this.touch.y; this.pull = { x: 0, y: 0, s: 0 }; } }
  drag(x, y) { const t = this.touch; if (!t) return; t.x = x; t.y = y; if (this.stuck && !this.pull && !this.cram && this.state === 'play') this.begin(); if (this.pull) { let dx = x - t.ox; let dy = y - t.oy; const l = Math.hypot(dx, dy) || 1; const k = Math.min(1, PULL / l); if (k < 1) { t.ox = x - dx * k; t.oy = y - dy * k; } this.pull = { x: dx * k, y: dy * k, s: Math.min(1, l / PULL) }; } }
  release() { this.touch = null; if (this.cram) { this.heave(); return; } const p = this.pull; this.pull = null; if (!p || !this.stuck || this.state !== 'play') return; const v = this.aim(p); if (!v) { this.on('slack'); return; } this.launch(v.x, v.y, p.s); }
  aim(p) { if (p.s < 0.14) return null; let a = Math.atan2(-p.x, -p.y); if (Math.abs(a) > 1.45) a = Math.sign(a) * 1.45; const v = (LOW + (HIGH - LOW) * p.s) * (1 + 0.06 * (this.cards.pants || 0)) * this.tune.power * (this.p.grav ? 0.5 + 0.5 * Math.sqrt(this.p.grav) : 1); return { x: Math.sin(a) * v, y: Math.cos(a) * v }; }
  launch(vx, vy, s = 1) { const h = this.stuck; const b = this.body; this.stuck = null; this.free = h; b.vx = this.steer(h, vx, vy); b.vy = vy; this.airT = 0; h.wobv += 9; this.pops++; this.on('pop', { h, s, vx, vy }); if (h.k.eat) { h.gone = true; this.points += 5; this.feed(0.12); this.on('ate', h); } if (h.k.wear) { this.wearT = 4; this.on('wear', h); } }
  // A shot that would only just miss is nudged in.
  steer(from, vx, vy) { if (this.lap || from.k.cannon) return vx; const b = this.body; const slack = 26 + 60 * this.kind; const px = (x) => { const w = this.r * 0.8; const m = 720 - 2 * w; let u = (x - w) % (2 * m); if (u < 0) u += 2 * m; return w + (u > m ? 2 * m - u : u); }; let pick = null; for (const h of this.holes) { if (h.gone || h.by <= from.by + 40) continue; const d = vy * vy - 2 * this.g * (h.y - b.y); if (d < 0) continue; const t = (vy + Math.sqrt(d)) / this.g; const end = b.x + vx * t; const miss = h.x - px(end); if (Math.abs(miss) < h.w) return vx; if (Math.abs(miss) < h.w + slack && end > 48 && end < 672) pick = { v: vx + (miss - Math.sign(miss) * h.w * 0.6) / t, y: h.y }; } return pick ? pick.v : vx; }
  toot(x, y) { if (this.toots <= 0) { this.on('empty'); return; } this.toots--; const b = this.body; b.vy = Math.max(b.vy, 0) * 0.35 + 830 * Math.sqrt(this.p.grav || 1); b.vx = clamp((x - b.x) * 1.9, -520, 520); this.free = null; this.on('toot', { x: b.x, y: b.y, vx: b.vx }); }

  feed(k) { this.fat = Math.min(1, this.fat + k * (this.twist === 'fatty' ? 1.2 : 1)); if (this.fat >= 1 && !this.burp && !this.cram) this.burpNow = true; }

  // ---- the last squeeze: hold to pull, let go in the gold
  heave() { const c = this.cram; if (!c || !c.hold || c.over) { if (c) c.hold = 0; return; } const h = c.hold; c.hold = 0; const good = h >= c.lo && h <= c.hi; if (h > c.hi) { c.back = 0.3; this.on('slip', c); c.done = Math.max(0, c.done - 0.5); return; } if (good) { c.done += 2; c.great++; this.points += 10; } else if (h > 0.25) c.done += 1; else { this.on('slack'); return; } this.on('heave', { good, c }); if (c.done >= c.need) { c.over = true; c.t = 0; } }

  capture(h, s, from) {
    const b = this.body; this.stuck = h; this.last = h; this.stuckT = 0; this.free = null; this.airT = 0; h.t = 0; const v = Math.hypot(b.vx, b.vy); h.wobv += clamp(v / 1100, 0.3, 1.2) * 9 * (s < 0 ? -1 : 1); b.vx = 0; b.vy = 0; b.fx = b.x - h.x; b.fy = b.y - h.y; const fresh = !this.seen.has(h.id); this.seen.add(h.id); this.combo = 0; this.toots = this.maxToots; if (fresh) this.points += 10; const drop = h.by < this.high - 250; if (drop) this.falls++; this.on('stuck', { h, v, fresh, drop, from });
    this.touch && this.begin();
  }
  clean(h) { const b = this.body; this.combo++; this.best = Math.max(this.best, this.combo); this.cleans++; this.seen.add(h.id); const pts = 20 * Math.min(10, this.combo); this.points += pts; const sp = Math.hypot(b.vx, b.vy); const want = Math.max(sp, 1180 * Math.sqrt(this.p.grav || 1)); b.vx = b.vx * 0.55 + Math.sin(h.a) * want * 0.25; b.vy = Math.sqrt(Math.max(1, want * want - b.vx * b.vx)); this.free = h; this.toots = this.maxToots; h.wobv += 7; this.on('clean', { h, n: this.combo, pts }); if (h.k.eat) { h.gone = true; this.feed(0.12); this.on('ate', h); } if (h.k.wear) { this.wearT = 4; this.on('wear', h); } if (this.cards.chilli && this.combo > 0 && this.combo % (5 - this.cards.chilli) === 0) this.startBurp(1.1, 'chilli'); }
  startBurp(sec, why) { this.burp = sec; this.stuck = null; this.pull = null; this.on('burp', why); }

  step(dt) {
    this.t += dt; const b = this.body; for (const h of this.holes) this.moveHole(h, dt); for (const m of this.bumps) { m.dx = Math.sin(this.t * m.sp + m.ph) * m.ax; m.hit = Math.max(0, m.hit - dt); }
    if (this.state === 'won') { this.winT += dt; b.y += b.vy * dt; b.vy = Math.max(700, b.vy - 300 * dt); return; } if (this.state === 'washed') { this.winT += dt; b.y += (this.foam.y + 30 - b.y) * Math.min(1, dt * 4); return; }
    this.rise(dt); if (this.cram) this.stepCram(dt); else if (this.burp) this.stepBurp(dt); else if (this.stuck) this.stepStuck(dt); else this.stepAir(dt); if (this.burpNow && !this.burp && !this.cram) { this.burpNow = false; this.startBurp(1.9, 'full'); }
    this.high = Math.max(this.high, b.y); if (this.state === 'play' && b.y - 30 < this.foam.y) this.drown();
  }
  moveHole(h, dt) {
    h.t += dt; h.wobv += (-h.wob * 260 - h.wobv * 9) * dt; h.wob += h.wobv * dt; const m = h.move; if (m) { const s = Math.sin(this.t * m.sp * (h.speed || 1) + h.ph); h.x = clamp(h.bx + (m.ax || 0) * s, 95, 625); h.y = h.by + (m.ay || 0) * Math.sin(this.t * m.sp * 1.3 * (h.speed || 1) + h.ph * 2); h.a = (m.at || 0) * s; }
    if (h.k.shut) { const c = (this.t * 0.42 + h.ph) % 1; h.open = this.stuck === h ? 1 : c < 0.7 ? 1 : 0; h.warn = c > 0.56 && c < 0.7; }
  }
  rise(dt) { const f = this.foam; this.butterT = Math.max(0, this.butterT - dt); this.floatT = Math.max(0, this.floatT - dt); this.drainT = Math.max(0, this.drainT - dt); for (const q of this.foods) if (q.fall) q.y -= q.fall * dt; if (this.drainT > 0) return; if (this.pops === 0 && this.o.first) return; const slow = this.cram ? 0.55 : this.burp ? 0 : 1; if (this.o.first && this.pops > 3) f.v = f.base; f.y += f.v * slow * dt; f.y = Math.max(f.y, this.high - 1150); }
  drown() { const b = this.body; const early = !this.graced && this.t < 14; if (this.ducks > 0 || early) { if (early) this.graced = true; else this.ducks--; this.stuck = null; this.pull = null; this.cram = null; b.vy = 1500 * Math.sqrt(this.p.grav || 1); b.vx = clamp((this.last.x - b.x) * 0.8, -300, 300); this.free = null; this.foam.y -= 330; this.toots = this.maxToots; this.on('duck'); return; } this.state = 'washed'; this.winT = 0; this.pull = null; this.on('washed'); }

  stepStuck(dt) {
    const h = this.stuck; const b = this.body; this.stuckT += dt; const k = Math.exp(-dt * 16); b.fx = (b.fx || 0) * k; b.fy = (b.fy || 0) * k; b.x = h.x + b.fx; b.y = h.y + b.fy; b.a = h.a;
    if (h.k.cannon && this.stuckT > 0.62) { const t = this.nextUp(h, 2); const v = this.solve(b, t, 520); this.launch(v.x, v.y, 1); this.free = h; this.shot = 1.2; this.on('shot', h); return; }
    if (h.k.crumble && this.stuckT > 2.4) { h.gone = true; this.stuck = null; this.pull = null; b.vx = 0; b.vy = 120; this.free = h; this.on('crumble', h); }
  }
  // The hole after next, or whichever is left above.
  nextUp(h, n = 1) { const up = this.holes.filter((q) => !q.gone && q.by > h.by + 40).sort((a, c) => a.by - c.by); return up[Math.min(up.length - 1, n - 1)] || { x: 360, y: this.top, move: null }; }
  // The launch that reaches t, still rising at vc when it gets there.
  solve(b, t, vc = 420) { const dy = Math.max(30, t.y - b.y); const vy = Math.sqrt(2 * this.g * dy + vc * vc); const time = (vy - vc) / this.g; return { x: (t.x - b.x) / time, y: vy, t: time }; }

  stepAir(dt) {
    const b = this.body; this.airT += dt; this.wearT = Math.max(0, this.wearT - dt); this.shot = Math.max(0, (this.shot || 0) - dt); const wind = this.p.wind && this.n % COUNT < 99 ? this.p.wind * Math.sin(this.t * 0.7) : 0; this.wind = wind; const px = b.x; const py = b.y; b.vx += wind * dt; b.vy -= this.g * (this.floatT > 0 ? 0.45 : 1) * dt; b.vy = Math.max(this.floatT > 0 ? -330 : -820, b.vy); if (b.vy < 0) this.help(dt); b.x += b.vx * dt; b.y += b.vy * dt; const side = this.r * 0.8;
    if (b.x < side) { b.x = side; b.vx = Math.abs(b.vx) * 0.75; this.on('wall', { side: -1, v: b.vx }); } if (b.x > 720 - side) { b.x = 720 - side; b.vx = -Math.abs(b.vx) * 0.75; this.on('wall', { side: 1, v: -b.vx }); }
    if (this.free) { const d = Math.hypot(b.x - this.free.x, b.y - this.free.y); if (d > 110 || b.vy < 0) this.free = null; }
    this.take(); for (const m of this.bumps) { const dx = b.x - m.x - (m.dx || 0); const dy = b.y - m.y; const d = Math.hypot(dx, dy) || 1; if (d < m.r + this.r * 0.8 && !m.hit) { m.hit = 0.5; const v = Math.max(520, Math.hypot(b.vx, b.vy) * 0.8); b.vx = (dx / d) * v * 0.8; b.vy = Math.max(360, (dy / d) * v); this.free = null; this.points += 3; this.on('bump', m); } }
    for (const h of this.holes) { if (h.gone || h === this.free) continue; if (this.cross(h, px, py)) return; }
    if (b.y > this.top - 40 && b.vy > 0) this.enterCram();
  }
  // He paddles towards a hole below him; less so the further he has come.
  help(dt) { const b = this.body; const k = 1700 * this.kind; if (k <= 0) return; let to = null; let near = 1e9; for (const h of this.holes) { if (h.gone || h === this.free) continue; const dy = b.y - h.y; const dx = Math.abs(h.x - b.x); if (dy > 10 && dy < 520 && dx < 230 && dy + dx < near) { near = dy + dx; to = h; } } if (to && Math.abs(to.x - b.x) > 20) b.vx += Math.sign(to.x - b.x) * k * dt; b.vx *= 1 - 0.9 * dt; }
  cross(h, px, py) {
    const b = this.body; const nx = Math.sin(h.a); const ny = Math.cos(h.a); const d1 = (b.x - h.x) * nx + (b.y - h.y) * ny; const d0 = (px - h.x) * nx + (py - h.y) * ny; if (d0 === 0 || d0 * d1 > 0) return false; const f = d0 / (d0 - d1); const x = px + (b.x - px) * f; const y = py + (b.y - py) * f; const s = (x - h.x) * ny - (y - h.y) * nx; const w = h.w * this.tune.hole * this.wide + (this.wearT > 0 ? 26 : 0); if (Math.abs(s) > w + 34) return false;
    const vn = b.vx * nx + b.vy * ny; if (Math.abs(s) < w && h.open) { if (vn > 330 && Math.abs(s) < this.cleanW && !this.shot && !(this.o.first && this.pops < 2)) { b.x = h.x + nx * 4; b.y = h.y + ny * 4; this.clean(h); return true; } this.capture(h, s, vn); return true; }
    // The rim: bounce off, away from the middle.
    const out = Math.sign(s) || 1; b.x = px; b.y = py; const v = -vn * 0.45; const slide = (b.vx * ny - b.vy * nx) * 0.7 + out * 170; b.vx = nx * v + ny * slide; b.vy = ny * v - nx * slide; h.wobv += 6 * out; this.combo = 0; this.free = h; this.on('rim', { h, shut: !h.open }); return true;
  }
  // A present: food rain, buttered holes, floating like a balloon, the foam running out, or a duck.
  open(g) { g.got = true; const what = this.o.present || PRESENTS[Math.floor(this.rand() * PRESENTS.length)]; const b = this.body; this.points += 20; if (what === 'rain') for (let i = 0; i < 22; i++) this.foods.push({ x: 60 + this.rand() * 600, y: b.y + 120 + this.rand() * 900, type: this.p.food, got: false, ph: i, fall: 90 + this.rand() * 60 }); if (what === 'butter') this.butterT = 9; if (what === 'float') this.floatT = 7; if (what === 'drain') { this.drainT = 7; this.foam.y -= 420; } if (what === 'duck') this.ducks++; b.vy = Math.max(b.vy, 520); this.on('present', { g, what }); }
  take() { const g0 = this.present; const b = this.body; if (g0 && !g0.got && Math.hypot(b.x - g0.x, b.y - g0.y) < 60 + this.r) this.open(g0); const pull = 40 + 55 * (this.cards.magnet || 0); for (const f of this.foods) { if (f.got) continue; if (Math.hypot(b.x - f.x, b.y - f.y) < this.r + pull - 12) { f.got = true; this.eaten++; this.points += 2; this.feed(0.075); this.on('food', f); } } for (const g of this.golds) if (!g.got && Math.hypot(b.x - g.x, b.y - g.y) < g.r + 34 + (this.cards.magnet || 0) * 12) { g.got = true; this.golden++; this.points += 50; this.feed(0.25); this.on('gold', g); } }
  stepBurp(dt) {
    const b = this.body; const was = b.y; this.burp -= dt; const up = this.nextUp({ by: b.y + 10 }, 1); b.vy = 1050; b.vx = (up.x - b.x) * 7; b.x += b.vx * dt; b.y += b.vy * dt; this.fat = Math.max(this.twist === 'fatty' ? 0.4 : 0, this.fat - dt * 0.55); this.take(); for (const h of this.holes) if (!h.gone && h.y > was && h.y <= b.y) { this.combo++; this.best = Math.max(this.best, this.combo); this.cleans++; const pts = 20 * Math.min(10, this.combo); this.points += pts; h.wobv += 9; this.on('clean', { h, n: this.combo, pts, burp: true }); this.burp = Math.max(this.burp, 0.12); }
    if (b.y > this.top - 40) { this.burp = 0; this.enterCram(); return; } if (this.burp <= 0) { this.burp = 0; b.vy = 700; b.vx *= 0.3; this.on('burpEnd'); }
  }
  enterCram() { const b = this.body; const lap = this.lap; const n = this.n % COUNT; const mid = 0.62 - Math.min(0.12, lap * 0.04); const half = clamp(0.17 - n * 0.006 - lap * 0.01, 0.085, 0.2); this.cram = { t: 0, need: this.p.need, done: 0, hold: 0, lo: mid - half, hi: mid + half, great: 0, back: 0, over: false }; this.pull = null; this.stuck = null; b.vx = 0; b.vy = 0; b.fx = b.x - 360; b.fy = b.y - this.top; this.high = this.top; this.toots = this.maxToots; if (this.touch) this.touch = null; this.on('cram', this.cram); }
  stepCram(dt) { const c = this.cram; const b = this.body; c.t += dt; const k = Math.exp(-dt * 12); b.fx *= k; b.fy *= k; b.x = 360 + b.fx; b.y = this.top + b.fy; c.back = Math.max(0, c.back - dt); if (c.over) { if (c.t > 0.28) { this.cram = null; this.state = 'won'; this.winT = 0; this.points += 30; b.vy = 1500; this.on('won', c); } return; } if (c.hold) { c.hold += dt * (1 + this.lap * 0.08); if (c.hold > 1.02) { c.hold = 1.02; this.heave(); } } }
}
