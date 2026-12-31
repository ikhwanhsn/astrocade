// Draws the live game on the 720x1280 canvas: the place, the things, the spikes, the bubble and its trophies,
// plus the burst particles and the "the whole place gets gulped" moment.
import { drawBackdrop, drawThing, drawBubble, drawKid, rr, rgba } from './art.js';
import { W, H } from './sim.js';
import { PLACES } from './places.js';

const TAU = Math.PI * 2;

export class Stage {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.parts = [];
    this.rings = [];
    this.t = 0;
  }
  burst(x, y, col, n, speed) {
    for (let i = 0; i < (n || 10); i++) {
      const a = Math.random() * TAU, v = (speed || 220) * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 4 + Math.random() * 7, col: col || '#ffd23a' });
    }
  }
  ring(x, y, r, col) { this.rings.push({ x, y, r, life: 0.45, max: 0.45, col: col || '#ffffff' }); }
  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= 0.985; if (p.life <= 0) this.parts.splice(i, 1); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.life -= dt; if (r.life <= 0) this.rings.splice(i, 1); }
  }
  draw(sim, dt, opt) {
    opt = opt || {};
    const ctx = this.ctx;
    this.t += dt;
    this.update(dt);
    const t = this.t;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (sim.phase === 'gulp') this.drawGulp(sim, t);
    else this.drawWorld(sim, t, opt);
    if (opt.gloom) { ctx.fillStyle = 'rgba(30,12,40,' + opt.gloom + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  drawGulp(sim, t) {
    const ctx = this.ctx;
    const g = Math.min(1, sim.phaseT / 1.35);
    const nextDef = PLACES[(sim.p + 1) % PLACES.length];
    drawBackdrop(ctx, nextDef, t, W, H);
    // the place just swallowed shrinks into the bubble
    const e = g * g * (3 - 2 * g);
    const tx = sim.bx, ty = sim.by;
    const s = 1 - e * 0.9;
    const cx = 360 + (tx - 360) * e, cy = 640 + (ty - 640) * e;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, e - 0.72) / 0.28;
    ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-360, -640);
    drawBackdrop(ctx, sim.def, t, W, H);
    ctx.lineWidth = 14 / s; ctx.strokeStyle = '#ffffff'; ctx.strokeRect(0, 0, W, H);
    ctx.restore();
    // bubble on top, chewing and squashing as it swallows
    const chew = Math.sin(sim.phaseT * 26) * 0.07 * (1 - g);
    drawBubble(ctx, tx, ty, sim.radius * (1 + 0.25 * Math.sin(Math.min(1, g * 2.2) * Math.PI)), { tint: sim.gum.tint, rainbow: sim.gum.rainbow, t, squeeze: (sim.squeeze || 0) + chew });
    for (const r of this.rings) { ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 + (1 - r.life / r.max) * 3), 0, TAU); ctx.globalAlpha = r.life / r.max; ctx.lineWidth = 10; ctx.strokeStyle = r.col; ctx.stroke(); ctx.globalAlpha = 1; }
    this.drawParts(ctx);
    drawKid(ctx, 80, 1192, 54, 0.6 + chew * 2, 0.4, t);
  }

  drawWorld(sim, t, opt) {
    const ctx = this.ctx;
    drawBackdrop(ctx, sim.def, t, W, H);
    // things
    for (const it of sim.items) {
      ctx.save();
      if (it.gold) {
        ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 26;
        drawThing(ctx, it.kind, it.x, it.y, it.r * (1 + Math.sin(t * 6 + it.ph) * 0.06), it.rot, t);
        ctx.restore();
        // sparkle
        ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff'; this.star(ctx, it.x + it.r * 0.9, it.y - it.r * 0.8, it.r * 0.3, 4, t * 3); ctx.restore();
        continue;
      }
      ctx.restore();
      drawThing(ctx, it.kind, it.x, it.y, it.r, it.rot + Math.sin(t * 1.6 + it.ph) * 0.08, t);
    }
    // spikes
    for (const h of sim.hazards) {
      drawThing(ctx, h.kind, h.x, h.y, h.r, h.rot + Math.sin(t * 2 + h.ph) * 0.12, t);
      // warning glint so sharp things read as dangerous at a glance
      ctx.save(); ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(t * 5 + h.ph));
      ctx.fillStyle = '#fff'; this.star(ctx, h.x - h.r * 0.55, h.y - h.r * 0.62, h.r * 0.3, 4, 0.4); ctx.restore();
    }
    // the bubble with its trophies
    const bx = sim.bx, by = sim.by, R = sim.radius;
    if (sim.phase !== 'over') {
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, R * 0.995, 0, TAU); ctx.clip();
      for (const c of sim.caught) {
        const px = bx + Math.cos(c.a) * c.dd * R * 0.62, py = by + Math.sin(c.a) * c.dd * R * 0.62;
        drawThing(ctx, c.kind, px, py, Math.min(c.r, R * 0.34), c.rot + c.a * 0.6, t);
      }
      ctx.restore();
      ctx.save();
      if (sim.invuln > 0) ctx.globalAlpha = 0.5 + 0.45 * Math.abs(Math.sin(t * 22));
      drawBubble(ctx, bx, by, R, { tint: sim.gum.tint, rainbow: sim.gum.rainbow, t, squeeze: sim.squeeze || 0, warn: sim.over > 0 ? 1 : (sim.blow > 0.9 ? 0.5 : 0) });
      ctx.restore();
    }
    // particles
    this.drawParts(ctx);
    if (sim.phase === 'over') {
      ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = 'rgba(40,16,50,.25)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    // the kid blowing, bottom left
    const gl = opt.gulpKid || 0;
    drawKid(ctx, 86, 1186, 56, Math.min(1, sim.blow * 1.1), gl, t);
    // little air puffs from the kid to the bubble while blowing
    if (sim.blow > 0.02 && sim.phase === 'play') {
      ctx.save(); ctx.fillStyle = rgba(sim.gum.rainbow ? '#ffffff' : sim.gum.tint, 0.5);
      for (let i = 0; i < 3; i++) {
        const u = ((t * 1.8 + i / 3) % 1);
        const px = 130 + (bx - 130) * u, py = 1150 + (by - 1150) * u - Math.sin(u * Math.PI) * 60;
        ctx.globalAlpha = 0.5 * (1 - u) * (1 - u); ctx.beginPath(); ctx.arc(px, py, 7 + u * 12, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  drawParts(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * p.life / p.max), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 + (1 - r.life / r.max) * 3.4), 0, TAU);
      ctx.globalAlpha = r.life / r.max; ctx.lineWidth = 12; ctx.strokeStyle = r.col; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  star(ctx, x, y, r, n, rot) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU + rot, rad = i % 2 === 0 ? r : r * 0.32;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
  }
}
