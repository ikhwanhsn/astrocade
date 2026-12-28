import { W, H, INK } from './config.js';
import { label, thread } from './draw.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class Effects {
  constructor() {
    this.puffs = [];
    this.texts = [];
    this.loops = [];
    this.scraps = [];
    this.bolts = [];
    this.shake = 0;
  }

  burst(x, y, colors, count = 12, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, 6.28);
      const v = rand(speed * 0.3, speed);
      this.puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rand(6, 16), t: 0, life: rand(0.4, 0.9), color: colors[i % colors.length] });
    }
  }

  text(text, x, y, size, color) {
    this.texts.push({ text, x: Math.max(130, Math.min(W - 130, x)), y: Math.max(200, y), size, color, t: 0 });
  }

  loop(points, color) {
    this.loops.push({ points, color, t: 0 });
  }

  bolt(from, to) {
    const n = 7;
    const points = [from];
    for (let i = 1; i < n; i++) points.push({ x: from.x + ((to.x - from.x) * i) / n + rand(-22, 22), y: from.y + ((to.y - from.y) * i) / n + rand(-22, 22) });
    this.bolts.push({ points: [...points, to], t: 0 });
  }

  scrap(points, color) {
    for (let i = 0; i < points.length - 1; i += 7) {
      this.scraps.push({ points: points.slice(i, i + 8), color, x: 0, y: 0, vx: rand(-60, 60), vy: rand(-120, 20), t: 0 });
    }
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 40);
    for (const p of this.puffs) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.vx *= 1 - dt * 1.5;
    }
    for (const s of this.scraps) {
      s.t += dt;
      s.vy += 700 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    for (const list of [this.texts, this.loops, this.bolts]) for (const item of list) item.t += dt;
    this.puffs = this.puffs.filter((p) => p.t < p.life);
    this.texts = this.texts.filter((t) => t.t < 1.1);
    this.loops = this.loops.filter((l) => l.t < 0.35);
    this.bolts = this.bolts.filter((b) => b.t < 0.4);
    this.scraps = this.scraps.filter((s) => s.t < 0.9 && s.y < H);
  }

  draw(ctx) {
    for (const l of this.loops) {
      const k = l.t / 0.35;
      const cx = l.points.reduce((s, p) => s + p.x, 0) / l.points.length;
      const cy = l.points.reduce((s, p) => s + p.y, 0) / l.points.length;
      const shrink = 1 - k * k;
      const ring = l.points.map((p) => ({ x: cx + (p.x - cx) * shrink, y: cy + (p.y - cy) * shrink }));
      ring.push(ring[0]);
      ctx.beginPath();
      ring.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`;
      ctx.fill();
      thread(ctx, ring, l.color);
    }
    for (const s of this.scraps) {
      ctx.save();
      ctx.globalAlpha = 1 - s.t / 0.9;
      ctx.translate(s.x, s.y);
      thread(ctx, s.points, s.color);
      ctx.restore();
    }
    for (const b of this.bolts) {
      ctx.globalAlpha = 1 - b.t / 0.4;
      ctx.beginPath();
      b.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffd62e';
      ctx.lineWidth = 16;
      ctx.stroke();
      ctx.strokeStyle = '#fffbe0';
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    for (const p of this.puffs) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 7);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const pop = Math.min(1, t.t * 7);
      ctx.globalAlpha = Math.min(1, (1.1 - t.t) * 3);
      label(ctx, t.text, t.x, t.y - t.t * 70, t.size * (1.3 - 0.3 * pop), t.color, { strokeColor: INK });
    }
    ctx.globalAlpha = 1;
  }
}
