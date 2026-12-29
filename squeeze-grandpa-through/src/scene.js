// Draws a climb: the wall, the holes with him between their back and front, the foam below, and everything that flies about.
import { LOOK, WALL, wall } from './backs.js';
import { Grandpa } from './grandpa.js';
import { INK, S, box, dot, el, rr, star } from './pen.js';
import { COUNT, PLACES } from './places.js';
import { bump, forget, holeBack, holeFront, lid, small, warm } from './things.js';

const W = 720; const H = 1280; const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Scene {
  constructor(view) { this.view = view; this.scale = 1; this.c = view.getContext('2d', { alpha: false }); this.g = new Grandpa(); this.bits = []; this.cam = 0; this.zoom = 1; this.shake = 0; this.t = 0; this.camx = 0; }
  quality(s) { this.scale = s; this.view.width = Math.round(W * s); this.view.height = Math.round(H * s); }
  enter(sim) { this.sim = sim; this.bits = []; this.cam = sim.body.y; this.g.reset(); this.id = PLACES[sim.n % COUNT].id; const kinds = new Set(sim.holes.map((h) => h.kind)); kinds.add(sim.p.end); forget(kinds); warm(kinds, [sim.p.bump, 'gold', 'present'], [sim.p.food]); wall(this.id); this.pass = null; this.look = 0; this.ducky = 0; this.red = 0; this.mood = 'wave'; this.moodT = 1.2; this.zoom = 1; this.focus = 0; }
  // World to screen.
  sx(x) { return x; }
  sy(y) { return 800 - (y - this.cam); }
  toWorld(x, y) { const z = this.zoom; return [(x - 360) / z + 360, this.cam - ((y - 700) / z + 700 - 800)]; }
  spot(x, y) { const z = this.zoom; return [360 + (x - 360) * z, 700 + (this.sy(y) - 700) * z]; }
  feel(mood, t) { this.mood = mood; this.moodT = t; }

  burst(x, y, n, o = {}) { if (this.bits.length > 240) return; for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + (Math.random() - 0.5) * o.up : Math.random() * 6.283; const v = (o.speed || 400) * (0.35 + Math.random() * 0.8); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, r: (o.size || 9) * (0.6 + Math.random() * 0.7), color: o.colors ? o.colors[i % o.colors.length] : '#fff', life: (o.life || 0.8) * (0.7 + Math.random() * 0.6), t: 0, shape: o.shape || 'dot', g: o.g ?? 900, a: Math.random() * 6, va: (Math.random() - 0.5) * 14 }); } }
  ring(x, y, color = '#fff', r = 150) { this.bits.push({ x, y, vx: 0, vy: 0, r, color, life: 0.4, t: 0, shape: 'ring', g: 0, a: 0, va: 0 }); }

  draw(dt, o = {}) {
    const { sim, c } = this; this.t += dt; const b = sim.body; const k = this.scale; const z = (this.zoom += (1 + (this.focus ? 0.14 : 0) - this.zoom) * Math.min(1, dt * 7));
    const lead = sim.stuck || sim.cram ? 0 : clamp(b.vy * 0.05, -60, 70); let want = b.y + 60 + lead; if (sim.cram) want = b.y - 250; if (sim.state === 'washed') want = b.y + 120; this.cam += (want - this.cam) * Math.min(1, dt * (b.vy < -300 && !sim.stuck ? 9 : 6)); if (o.cam !== undefined) this.cam = o.cam; this.shake = Math.max(0, this.shake - dt * 2.6); const q = this.shake * this.shake * 16;
    c.setTransform(k, 0, 0, k, 0, 0); this.back(c, sim); c.translate(360, 700); c.scale(z, z); c.translate(-360 + (Math.random() - 0.5) * q, -700 + (Math.random() - 0.5) * q);
    const vis = (y, m = 260) => { const s = this.sy(y); return s > -m && s < H + m; }; this.wind(c, sim, dt);
    this.slab(c, sim, 0, true); this.slab(c, sim, sim.top, true);
    for (const h of sim.holes) if (vis(h.y)) this.hole(c, h, sim, false); this.endHole(c, sim, false);
    for (const g of sim.golds) if (!g.got && vis(g.y)) { c.save(); c.translate(g.x, this.sy(g.y)); c.scale(Math.cos(this.t * 2.6) * 0.35 + 0.75, 1); bump(c, 'gold'); c.restore(); }
    const gift = sim.present; if (gift && !gift.got && vis(gift.y)) { c.save(); c.translate(gift.x, this.sy(gift.y) + Math.sin(this.t * 2.4) * 9); c.rotate(Math.sin(this.t * 5) * 0.12); bump(c, 'present'); c.restore(); }
    for (const f of sim.foods) if (!f.got && vis(f.y)) { c.save(); c.translate(f.x, this.sy(f.y) + Math.sin(this.t * 3 + f.ph) * 7); c.rotate(Math.sin(this.t * 2 + f.ph) * 0.2); small(c, f.type); c.restore(); }
    for (const m of sim.bumps) if (vis(m.y)) { c.save(); c.translate(m.x + (m.dx || 0), this.sy(m.y) + Math.sin(this.t * 3 + m.ph) * 5); const s = 1 + m.hit * 0.8 * Math.sin(m.hit * 30); c.scale(Math.cos(this.t * m.sp + m.ph) * (m.ax > 30 ? 1 : 0) > 0 ? -s : s, 2 - s); bump(c, m.type); c.restore(); }
    if (o.dots) this.dots(c, o.dots); this.him(c, sim, dt, o); this.particles(c, dt, vis); this.foam(c, sim); c.setTransform(k, 0, 0, k, 0, 0); if (sim.cram && !o.quiet) this.gauge(c, sim);
  }
  back(c, sim) { const id = sim.state === 'won' && this.sy(sim.top) > H ? PLACES[(sim.n + 1) % COUNT].id : this.id; const l = LOOK[id]; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, l.b); g.addColorStop(1, l.a); box(c, g, 0, 0, W, H); const w = wall(id); let y = ((this.cam * 0.55) % WALL) - WALL; while (y < H) { c.drawImage(w, 0, Math.round(y)); y += WALL; } }
  wind(c, sim, dt) { if (!sim.p.wind || !sim.wind) return; const s = Math.sign(sim.wind); const f = Math.abs(sim.wind) / sim.p.wind; if (Math.random() < dt * 16 * f) this.bits.push({ x: s > 0 ? -60 : 780, y: this.cam + (Math.random() - 0.4) * 1100, vx: s * 900 * (0.5 + f), vy: 0, r: 40 + Math.random() * 50, color: 'rgba(255,255,255,.7)', life: 1.2, t: 0, shape: 'streak', g: 0, a: 0, va: 0 }); }
  // The floor he starts from and the ceiling he has to get through.
  slab(c, sim, y, back) { const s = this.sy(y); const top = y > 0; if (s < -200 || s > H + 200) return; const look = LOOK[this.id]; if (top) { const next = PLACES[(sim.n + 1) % COUNT].id; const l = LOOK[next]; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, l.b); g.addColorStop(1, l.a); box(c, g, -100, -300, 920, s + 280); if (s > 0) { c.save(); c.beginPath(); c.rect(-100, -300, 920, s + 280); c.clip(); const w = wall(next); let q = ((this.cam * 0.55) % WALL) - WALL; while (q < s) { c.drawImage(w, 0, Math.round(q)); q += WALL; } c.restore(); } } c.fillStyle = look.b; const p = rr(-60, s - 26, 840, top ? 92 : 700, 20); S(c, p, top ? '#fff3dc' : '#f6e7cc', { lw: 8, in: (q) => { q.fillStyle = 'rgba(160,110,60,.25)'; for (let i = -1; i < 9; i++) { q.beginPath(); q.moveTo(i * 100, s - 40); q.lineTo(i * 100 + 50, s - 40); q.lineTo(i * 100 - 40, s + 800); q.lineTo(i * 100 - 90, s + 800); q.fill(); } } }); if (!top) box(c, 'rgba(40,20,50,.18)', -60, s + 130, 840, 700); }
  hole(c, h, sim, front) { if (h.gone && !(h === sim.stuck)) return; if (h.kind === undefined) return; c.save(); let shx = 0; if (h.k.crumble && sim.stuck === h && sim.stuckT > 1.1) shx = Math.sin(this.t * 70) * (sim.stuckT - 1) * 5; c.translate(h.x + shx, this.sy(h.y)); c.rotate(h.a + h.wob * 0.16); const w = 1 + h.wob * 0.05; const sc = 0.82 + (h.w - 56) * 0.0036; c.scale(sc * w, sc / w); (front ? holeFront : holeBack)(c, h.kind); if (front && sim.butterT > 0 && h.y > sim.body.y - 60) { const w = 46 + Math.sin(this.t * 9) * 5; c.save(); c.translate(0, h.k.shape === 'barrel' ? -34 : 0); c.strokeStyle = '#ffd23a'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, w + 34, w * 0.5 + 4, 0, 0, 6.3); c.stroke(); c.restore(); } if (front && h.k.shut && sim.stuck !== h && (!h.open || h.warn)) { if (h.warn) { c.translate(0, -26 + Math.sin(this.t * 40) * 4); c.rotate(-0.3); } lid(c, h.kind); } c.restore(); }
  endHole(c, sim, front) { const s = this.sy(sim.top); if (s < -300 || s > H + 300) return; c.save(); const h = this.endWob || 0; c.translate(360, s + 8); c.rotate(h * 0.012); c.scale(1.12 + h * 0.016, 1.12 - h * 0.014); (front ? holeFront : holeBack)(c, sim.p.end); c.restore(); }

  him(c, sim, dt, o) {
    const b = sim.body; const h = sim.stuck; const g = this.g; const cram = sim.cram; const pull = sim.pull; const hold = cram && cram.hold ? clamp(cram.hold / cram.hi) : 0; this.moodT -= dt; let mood = this.mood; const s = pull ? pull.s : hold; this.red += ((cram ? 0.35 + hold * 0.65 : s) - this.red) * Math.min(1, dt * 9);
    if (pull && pull.s > 0.1) mood = 'strain'; else if (cram) mood = 'strain'; else if (sim.burp) mood = 'burp'; else if (this.moodT <= 0) mood = h ? (sim.stuckT > 5 ? 'wave' : 'ok') : b.vy > 0 ? 'pop' : 'fall'; if (sim.state === 'won') mood = 'joy'; if (sim.state === 'washed') mood = 'dizzy';
    this.endWob = (this.endWob || 0) * Math.exp(-dt * 8); const ps = this.pass; if (ps) { ps.t -= dt; if (ps.t <= 0) this.pass = null; }
    const y = this.sy(b.y); const pose = { x: b.x, y, vx: b.vx, vy: -b.vy, hole: !!(h || cram), a: h ? h.a : 0, barrel: h ? h.k.shape === 'barrel' : true, fat: sim.floatT > 0 ? 1.35 : sim.fat, mood, red: this.red, pull: pull ? { x: pull.x, y: -pull.y, s: pull.s } : cram ? { x: Math.sin(this.t * 60) * hold * 5, y: hold * 150, s: hold } : null, cram: cram ? clamp(cram.done / cram.need) : null, pass: ps ? { x: ps.x - b.x, y: this.sy(ps.y) - y } : null, lookx: o.lookx ?? (pull ? -pull.x / 100 : 0.2), looky: o.looky ?? -0.4 };
    g.over = sim.wearT > 0 ? 'sweater' : ''; g.step(dt, pose);
    const near = h || (ps && sim.holes.find((q) => q.id === ps.id)); g.body(c); const wall_ = cram || (sim.state === 'won' && sim.winT < 0.16);
    if (h) { g.top_(c); this.hole(c, h, sim, true); g.arms(c); } else if (wall_) { g.top_(c); this.front(c, sim); g.arms(c); } else { g.arms(c); g.top_(c); if (near) this.hole(c, near, sim, true); }
    for (const q of sim.holes) if (q !== near && Math.abs(this.sy(q.y) - 640) < 900) this.hole(c, q, sim, true); if (!wall_) this.front(c, sim); if (sim.state === 'washed') this.bubble(c, b.x, y);
  }
  front(c, sim) { this.endHole(c, sim, true); }
  bubble(c, x, y) { c.save(); c.translate(x, y - 20); c.strokeStyle = '#fff'; c.lineWidth = 9; c.fillStyle = 'rgba(200,240,255,.25)'; c.beginPath(); c.arc(0, 0, 165 + Math.sin(this.t * 7) * 6, 0, 6.3); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 135, 3.6, 4.5); c.stroke(); c.restore(); }
  dots(c, pts) { pts.forEach(([x, y], i) => { const r = 11 - i * 0.45; if (r < 3) return; dot(c, INK, x, this.sy(y), r + 4); dot(c, '#fff', x, this.sy(y), r); }); }
  foam(c, sim) {
    const y = this.sy(sim.foam.y); if (y > H + 120) return; const col = LOOK[this.id].foam; const t = this.t; for (const [dy, a, r, sp] of [[-34, 0.65, 54, 0.7], [0, 1, 62, -1]]) { c.globalAlpha = a; c.fillStyle = INK; for (const grow of [6, 0]) { if (!grow) c.fillStyle = col; c.beginPath(); for (let i = -1; i < 9; i++) { const x = i * 98 + Math.sin(t * sp + i * 2.2) * 16 + (dy ? 45 : 0); const yy = y + dy + Math.sin(t * 1.7 + i * 1.3) * 10 + 34; c.moveTo(x + r + grow, yy); c.arc(x, yy, r + (i % 3) * 9 + grow, 0, 6.3); } c.fill(); c.fillRect(-60, y + dy + 34, 840, H); } } c.globalAlpha = 1; for (let i = 0; i < 14; i++) { const x = (i * 157) % 720; const yy = y + 60 + ((i * 83) % 260); c.strokeStyle = 'rgba(120,170,220,.5)'; c.lineWidth = 5; c.beginPath(); c.arc(x + Math.sin(t + i) * 8, yy, 13 + (i % 4) * 6, 0, 6.3); c.stroke(); }
  }
  particles(c, dt, vis) { for (const p of this.bits) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (!vis(p.y, 60)) continue; const y = this.sy(p.y); const f = 1 - p.t / p.life; if (f <= 0) continue; if (p.shape === 'ring') { c.strokeStyle = p.color; c.globalAlpha = f; c.lineWidth = 16 * f; c.beginPath(); c.arc(p.x, y, p.r * (1 - f * 0.8), 0, 6.3); c.stroke(); c.globalAlpha = 1; continue; } if (p.shape === 'streak') { c.strokeStyle = p.color; c.globalAlpha = f * 0.7; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - Math.sign(p.vx) * p.r * 2, y); c.stroke(); c.globalAlpha = 1; continue; } if (p.shape === 'puff') { c.globalAlpha = f * 0.85; dot(c, p.color, p.x, y, p.r * (2 - f)); c.globalAlpha = 1; continue; } c.save(); c.translate(p.x, y); c.rotate(p.a); const r = p.r * Math.min(1, f * 2); if (p.shape === 'star') { c.fillStyle = INK; c.fill(star(0, 0, r + 4)); c.fillStyle = p.color; c.fill(star(0, 0, r)); } else if (p.shape === 'paper') box(c, p.color, -r, -r * 0.5, r * 2, r); else { dot(c, INK, 0, 0, r + 3); dot(c, p.color, 0, 0, r); } c.restore(); } this.bits = this.bits.filter((p) => p.t < p.life); }

  // The ring of the last squeeze: let go while it is in the gold.
  gauge(c, sim) {
    const m = sim.cram; const [x, y] = this.spot(360, sim.top); const cy = y + 395; if (m.over) return; const R = 104; const at = (v) => -Math.PI / 2 + v * 6.283; c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = 50; c.beginPath(); c.arc(x, cy, R, 0, 6.3); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 34; c.stroke(); c.strokeStyle = '#ffc21a'; c.beginPath(); c.arc(x, cy, R, at(m.lo), at(m.hi)); c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; for (const v of [m.lo, m.hi]) { c.beginPath(); c.moveTo(x + Math.cos(at(v)) * (R - 20), cy + Math.sin(at(v)) * (R - 20)); c.lineTo(x + Math.cos(at(v)) * (R + 20), cy + Math.sin(at(v)) * (R + 20)); c.stroke(); }
    const v = Math.min(1, m.hold); const gold = v >= m.lo && v <= m.hi; if (v > 0) { c.strokeStyle = v > m.hi ? '#ef3b4e' : gold ? '#2fae5c' : '#ff7a9a'; c.lineWidth = 18; c.beginPath(); c.arc(x, cy, R, at(0), at(v)); c.stroke(); } c.save(); c.translate(x + Math.cos(at(v)) * R, cy + Math.sin(at(v)) * R); S(c, el(0, 0, gold ? 27 : 21), gold ? '#7bf09a' : '#fff', { lw: 7, k: 4 }); c.restore();
    const n = m.need; for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 44; const on = m.done >= i + 0.9; S(c, el(px, cy + 178, 15), on ? '#2fae5c' : 'rgba(255,255,255,.75)', { lw: 6, k: 4 }); }
  }
}
