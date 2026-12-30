// The picture: shelves, floors, hazards, groceries, the trolley itself and the sparks.
import { drawItem, ITEMS, rr, INK } from './items.js';
import { drawTrolley } from './trolleys.js';

const PRODUCE = ['#ff6b4a', '#33b6ff', '#ffd23a', '#57c95a', '#ff8fc8', '#fff4e0', '#8f6bff', '#ff9a2a'];

function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export class Stage {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.t = 0;
    this.q = 1;
  }
  enter(sim) { this.sim = sim; this.map = sim.map; this.t = 0; }

  draw(dt, opts) {
    opts = opts || {};
    const c = this.x, sim = this.sim, m = this.map;
    if (!sim) return;
    this.t += dt;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const wall = m.def.wall;
    c.fillStyle = '#1c1428';
    c.fillRect(0, 0, 720, 1280);
    const sh = sim.shake || 0;
    const ox = (Math.random() - 0.5) * sh * 16, oy = (Math.random() - 0.5) * sh * 16;
    const s = m.scale, padY = m.offY;
    c.save();
    c.translate(ox, padY + oy);
    c.scale(s, s);
    c.translate((Math.random() - 0.5) * sh * 20, (Math.random() - 0.5) * sh * 20);
    this.floor(c, m, sim);
    this.hazards(c, m, sim);
    this.checkout(c, m, sim);
    this.skids(c, sim);
    this.items(c, sim);
    this.guide(c, sim);
    this.shelves(c, m);
    this.parts(c, sim, false);
    this.trolley(c, sim);
    this.parts(c, sim, true);
    if (m.def.dark) this.night(c, m, sim);
    c.restore();
    // screen-space flashes and speed lines
    if (sim.boostT > 0) this.speed(c, sim);
    if (sim.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.65, sim.flash) + ')'; c.fillRect(0, 0, 720, 1280); }
  }

  floor(c, m, sim) {
    const d = m.def, T = 96;
    c.fillStyle = d.floor[0];
    c.fillRect(0, 0, m.W, m.H);
    c.fillStyle = d.floor[1];
    for (let y = 0; y < m.H; y += T) for (let x = 0; x < m.W; x += T) if (((x / T + y / T) | 0) % 2 === 0) c.fillRect(x, y, T, T);
    // wall frame
    c.lineJoin = 'miter';
    c.strokeStyle = d.wall; c.lineWidth = 44; c.strokeRect(0, 0, m.W, m.H);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 6; c.strokeRect(27, 27, m.W - 54, m.H - 54);
    // a few floor arrows like a real shop
    c.save(); c.globalAlpha = 0.16; c.fillStyle = d.wall;
    const lane = m.W / 2;
    for (let y = 260; y < m.H - 260; y += 330) {
      c.beginPath(); c.moveTo(lane - 34, y); c.lineTo(lane, y + 36); c.lineTo(lane + 34, y); c.lineTo(lane + 34, y + 18); c.lineTo(lane, y + 54); c.lineTo(lane - 34, y + 18); c.closePath(); c.fill();
    }
    c.restore();
  }

  hazards(c, m, sim) {
    for (const h of m.hazards) {
      c.save();
      c.translate(h.x, h.y); c.rotate((h.x % 7) * 0.3);
      if (h.kind === 'oil') {
        c.fillStyle = 'rgba(20,14,40,.78)';
        c.beginPath(); c.ellipse(0, 0, h.r, h.r * 0.78, 0, 0, 6.2832); c.fill();
        const g = c.createLinearGradient(-h.r, -h.r, h.r, h.r);
        g.addColorStop(0, 'rgba(120,255,220,.35)'); g.addColorStop(0.4, 'rgba(180,120,255,.38)'); g.addColorStop(0.75, 'rgba(255,150,200,.3)'); g.addColorStop(1, 'rgba(255,255,120,.25)');
        c.fillStyle = g; c.beginPath(); c.ellipse(-h.r * 0.1, -h.r * 0.06, h.r * 0.72, h.r * 0.5, 0.3, 0, 6.2832); c.fill();
      } else {
        c.fillStyle = 'rgba(80,180,255,.42)';
        c.beginPath(); c.ellipse(0, 0, h.r, h.r * 0.76, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.beginPath(); c.ellipse(-h.r * 0.25, -h.r * 0.2, h.r * 0.38, h.r * 0.16, -0.4, 0, 6.2832); c.fill();
      }
      c.restore();
    }
  }

  checkout(c, m, sim) {
    const k = m.checkout, d = m.def;
    const active = sim.listDone;
    c.save();
    if (active) {
      const p = 0.5 + 0.5 * Math.sin(this.t * 7);
      c.fillStyle = 'rgba(255,210,58,' + (0.22 + 0.25 * p) + ')';
      rr(c, k.x - 22 - p * 8, k.y - 22 - p * 8, k.w + 44 + p * 16, k.h + 44 + p * 16, 26); c.fill();
    }
    // mat
    c.fillStyle = '#2a1a30'; rr(c, k.x, k.y, k.w, k.h, 18); c.fill();
    c.fillStyle = active ? '#ffd23a' : '#6b5a78'; rr(c, k.x + 5, k.y + 5, k.w - 10, k.h - 10, 14); c.fill();
    // stripes
    c.save(); rr(c, k.x + 5, k.y + 5, k.w - 10, k.h - 10, 14); c.clip();
    c.fillStyle = active ? '#ff9a1f' : '#57486a';
    for (let i = -k.h; i < k.w; i += 26) { c.beginPath(); c.moveTo(k.x + i, k.y + k.h); c.lineTo(k.x + i + 13, k.y + k.h); c.lineTo(k.x + i + 13 + k.h, k.y); c.lineTo(k.x + i + k.h, k.y); c.closePath(); c.fill(); }
    c.restore();
    // register icon
    const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
    c.fillStyle = '#2a1a30'; rr(c, cx - 34, cy - 24, 68, 46, 8); c.fill();
    c.fillStyle = active ? '#fff4e0' : '#b8aec8'; rr(c, cx - 26, cy - 16, 52, 20, 4); c.fill();
    c.fillStyle = active ? '#57c95a' : '#7a6e8c'; rr(c, cx - 18, cy - 10, 12, 8, 2); c.fill(); rr(c, cx + 2, cy - 10, 16, 8, 2); c.fill();
    if (active) {
      // bouncing arrow
      const b = Math.abs(Math.sin(this.t * 6)) * 16;
      c.fillStyle = '#ffd23a'; c.strokeStyle = INK; c.lineWidth = 5;
      c.beginPath(); c.moveTo(cx, cy - 92 - b); c.lineTo(cx + 24, cy - 60 - b); c.lineTo(cx + 9, cy - 60 - b); c.lineTo(cx + 9, cy - 40 - b); c.lineTo(cx - 9, cy - 40 - b); c.lineTo(cx - 9, cy - 60 - b); c.lineTo(cx - 24, cy - 60 - b); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }

  shelves(c, m) {
    const d = m.def;
    for (let i = 0; i < m.shelves.length; i++) {
      const q = m.shelves[i];
      // shadow
      c.fillStyle = 'rgba(30,20,48,.28)'; rr(c, q.x + 9, q.y + 12, q.w, q.h, 12); c.fill();
      // body
      c.fillStyle = d.shelf[0]; rr(c, q.x, q.y, q.w, q.h, 10); c.fill();
      c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
      // top edge highlight
      c.fillStyle = d.shelf[1]; rr(c, q.x + 6, q.y + q.h - 18, q.w - 12, 12, 5); c.fill();
      // goods along the shelf
      const horizontal = q.w >= q.h;
      const len = horizontal ? q.w : q.h, cross = horizontal ? q.h : q.w;
      const step = 30;
      const n = Math.floor((len - 26) / step);
      const cols = Math.max(1, Math.min(3, Math.floor((cross - 16) / 26)));
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < cols; b++) {
          const hv = hash(i * 31 + a * 7 + b * 13);
          const col = PRODUCE[Math.floor(hv * PRODUCE.length)];
          const off = 13 + a * step + (len - 26 - n * step + step) / 2 - step / 2;
          const off2 = 12 + b * 26 + (cross - 16 - cols * 26) / 2;
          let x, y;
          if (horizontal) { x = q.x + off; y = q.y + off2; } else { x = q.x + off2; y = q.y + off; }
          c.fillStyle = col;
          rr(c, x, y, 18, 20, 5); c.fill();
          c.fillStyle = 'rgba(255,255,255,.45)'; rr(c, x + 3, y + 3, 6, 5, 2); c.fill();
          c.fillStyle = 'rgba(0,0,0,.16)'; rr(c, x, y + 15, 18, 5, 2); c.fill();
        }
      }
    }
  }

  skids(c, sim) {
    for (const s of sim.skids) {
      const a = (s.life / s.max) * 0.4;
      c.save(); c.translate(s.x, s.y); c.rotate(s.a);
      c.fillStyle = 'rgba(42,26,48,' + a + ')';
      rr(c, -6, -18, 12, 7, 3); c.fill();
      rr(c, -6, 11, 12, 7, 3); c.fill();
      c.restore();
    }
  }

  items(c, sim) {
    for (const it of sim.items) {
      if (it.got) continue;
      const bob = Math.sin(this.t * 3.4 + it.ph) * 4;
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 4 + it.ph);
      c.fillStyle = 'rgba(30,20,48,.22)';
      c.beginPath(); c.ellipse(it.x, it.y + 24, 22, 9, 0, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(it.x, it.y, 32 + pulse * 5, 0, 6.2832);
      c.fillStyle = it.extra ? 'rgba(143,107,255,.22)' : 'rgba(255,255,255,.55)'; c.fill();
      c.lineWidth = 5; c.strokeStyle = it.extra ? '#8f6bff' : '#ffd23a'; c.stroke();
      c.beginPath(); c.arc(it.x, it.y, 26, 0, 6.2832); c.fillStyle = '#fff7e6'; c.fill();
      drawItem(c, it.type, it.x, it.y - bob * 0.5, 16 * (1 + bob * 0.008));
    }
  }

  guide(c, sim) {
    if (sim.state !== 'play') return;
    const T = sim.T;
    let tx, ty;
    if (sim.listDone) { tx = sim.map.checkout.x + sim.map.checkout.w / 2; ty = sim.map.checkout.y + 50; }
    else {
      let best = 1e9; tx = tx0(); ty = ty0();
      for (const it of sim.items) { if (it.got) continue; const d = (it.x - T.x) * (it.x - T.x) + (it.y - T.y) * (it.y - T.y); if (d < best) { best = d; tx = it.x; ty = it.y; } }
      function tx0() { return T.x; } function ty0() { return T.y; }
    }
    const dx = tx - T.x, dy = ty - T.y, len = Math.hypot(dx, dy);
    if (len < 90) return;
    const ux = dx / len, uy = dy / len;
    c.save();
    c.fillStyle = sim.listDone ? 'rgba(255,210,58,.9)' : 'rgba(255,255,255,.65)';
    for (let i = 0; i < 3; i++) {
      const d = 74 + i * 34 + ((this.t * 40) % 24);
      if (d > len - 40) break;
      const px = T.x + ux * d, py = T.y + uy * d;
      c.save(); c.translate(px, py); c.rotate(Math.atan2(uy, ux));
      c.globalAlpha = 0.8 - i * 0.22;
      c.beginPath(); c.moveTo(-8, -11); c.lineTo(8, 0); c.lineTo(-8, 11); c.lineTo(-3, 0); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }

  trolley(c, sim) {
    const T = sim.T, def = sim.veh;
    const tip = T.tip || 0;
    const wob = Math.sin(T.wobPh) * (sim.wobble / Math.max(1, sim.wobbleMax)) * 0.2;
    c.save();
    c.translate(T.x, T.y);
    // shadow
    c.save(); c.rotate(T.ang);
    c.fillStyle = 'rgba(25,16,40,.3)';
    c.beginPath(); c.ellipse(4, 8, 36, 28, 0, 0, 6.2832); c.fill();
    c.restore();
    c.rotate(T.ang + wob + (tip > 0 ? tip * 2.2 : 0));
    if (tip > 0) c.translate(-tip * 16, tip * 8);
    c.scale(1.12, 1.12);
    const boost = sim.boostT > 0;
    drawTrolley(c, def, {
      steer: T.steer, vl: T.vl, sp: T.sp, t: this.t, boost: boost, tip: tip,
      cargo: sim.cargo, wob: sim.wobble / Math.max(1, sim.wobbleMax), parts: sim.parts, x: T.x, y: T.y, ang: T.ang,
    });
    c.restore();
  }

  parts(c, sim, front) {
    for (const p of sim.parts) {
      const isFront = p.kind === 'star' || p.kind === 'cargo';
      if (isFront !== front) continue;
      const a = Math.min(1, p.life / (p.max * 0.45));
      c.save(); c.globalAlpha = a;
      if (p.kind === 'cargo') {
        drawItem(c, p.type, p.x, p.y, p.size, p.rot);
      } else if (p.kind === 'star') {
        c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color;
        c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.size * 0.45 : p.size; const ang = (i / 10) * 6.2832; if (i) c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); else c.moveTo(Math.cos(ang) * r, Math.sin(ang) * r); } c.closePath(); c.fill();
      } else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 6.2832); c.fill(); }
      c.restore();
    }
  }

  night(c, m, sim) {
    c.save();
    c.fillStyle = 'rgba(16,10,44,.42)';
    c.fillRect(0, 0, m.W, m.H);
    // lantern glows
    for (let i = 0; i < 6; i++) {
      const x = 120 + (i % 3) * (m.W - 240) / 2, y = 240 + Math.floor(i / 3) * (m.H - 560);
      const g = c.createRadialGradient(x, y, 10, x, y, 190);
      g.addColorStop(0, 'rgba(255,210,120,.34)'); g.addColorStop(1, 'rgba(255,210,120,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 190, 0, 6.2832); c.fill();
    }
    // trolley lamp
    const T = sim.T;
    const g = c.createRadialGradient(T.x, T.y, 20, T.x, T.y, 250);
    g.addColorStop(0, 'rgba(255,244,210,.26)'); g.addColorStop(1, 'rgba(255,244,210,0)');
    c.fillStyle = g; c.beginPath(); c.arc(T.x, T.y, 250, 0, 6.2832); c.fill();
    c.restore();
  }

  speed(c, sim) {
    c.save();
    const T = sim.T, m = this.map;
    const sx = T.x * m.scale, sy = m.offY + T.y * m.scale;
    const ang = T.ang;
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = ang + Math.PI + (i - 4) * 0.16;
      const d = 100 + ((this.t * 900 + i * 173) % 220);
      const x1 = sx + Math.cos(a) * d, y1 = sy + Math.sin(a) * d;
      c.globalAlpha = 0.45;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(a) * 46, y1 + Math.sin(a) * 46); c.stroke();
    }
    c.restore();
  }
}
