// Drawing helpers for the HUD and every screen panel, mixed into App.
import * as Art from './art.js';
import { t } from './words.js';
import { PLACES, KITES, FOES, DAILY_GOAL, DAILY_COINS } from './data.js';
import { ANCHOR, W, H } from './sim.js';

const rand = (a, b) => a + Math.random() * (b - a);

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export class UIMethods {
  text(ctx, str, x, y, size, color, stroke, align, weight) {
    ctx.font = (weight || 900) + ' ' + size + 'px system-ui, "Arial Black", Arial, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    if (stroke) {
      ctx.lineWidth = Math.max(4, size * 0.2);
      ctx.strokeStyle = stroke;
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  render() {
    const ctx = this.ctx || (this.ctx = document.getElementById('game').getContext('2d'));
    this.btns = [];
    const sim = this.sim;
    const placeIdx = sim.placeIdx;
    ctx.save();
    ctx.globalAlpha = 1;
    if (this.shake > 0.5) ctx.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake));
    ctx.drawImage(this.backdrop(placeIdx), 0, 0);
    Art.drawSkyMotion(ctx, PLACES[placeIdx % PLACES.length].id, this.t);
    Art.drawGround(ctx, PLACES[placeIdx % PLACES.length].id, this.t);

    // foe lines first
    for (const f of sim.foes) {
      if (f.dead || f.falling) continue;
      Art.drawFoeLine(ctx, f, FOES[f.kind], this.t);
    }
    const k = sim.kite;
    const moving = Math.hypot(k.vx, k.vy) > 120;
    if (k.state !== 'down') {
      const hot = moving && (sim.comboT > 0 || sim.foes.some((f) => !f.dead && !f.falling && this.nearBlade(f, k)));
      Art.drawPlayerLine(ctx, k, this.kiteDef.reach, moving, this.t, hot);
    }
    // foes
    for (const f of sim.foes) {
      if (f.dead) continue;
      this.drawFoe(ctx, f, sim.time);
    }
    // player
    if (k.state !== 'down') this.drawPlayer(ctx, k, sim.time);
    // particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - a) * 70, 0, 6.3);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // red flash when hurt
    if (this.flash > 0) {
      ctx.fillStyle = 'rgba(255,60,60,' + 0.28 * this.flash + ')';
      ctx.fillRect(0, 0, W, H);
    }

    for (const f of this.floats) {
      const a = Math.max(0, f.life / f.max);
      ctx.globalAlpha = Math.min(1, a * 1.6);
      const sc = 1 + (1 - a) * 0.25;
      this.text(ctx, f.text, f.x, f.y, f.size * sc, f.color, 'rgba(30,16,40,0.9)');
      ctx.globalAlpha = 1;
    }

    if (this.mode !== 'edit') this.drawHud(ctx);
    if (this.card) this.drawCard(ctx);
    if (this.handHint > 0 && this.state === 'play' && this.card == null) this.drawHand(ctx);
    if (this.state === 'pause') this.drawPause(ctx);
    if (this.state === 'collection') this.drawCollection(ctx);
    if (this.state === 'result') this.drawResult(ctx);
    if (this.mode === 'edit') this.drawEdit(ctx);
  }

  nearBlade(f, k) {
    return Math.hypot(f.x - k.x, f.y - k.y) < 320;
  }

  drawPlayer(ctx, k, time) {
    const def = this.kiteDef;
    const ang = Math.atan2(k.y - ANCHOR.y, k.x - ANCHOR.x) + Math.PI / 2 + Math.max(-0.5, Math.min(0.5, k.vx * 0.00045));
    ctx.save();
    if (k.invul > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    // glow when the blade is hot
    const hot = this.sim.combo >= 2;
    if (hot) {
      const g = ctx.createRadialGradient(k.x, k.y, 6, k.x, k.y, 92);
      g.addColorStop(0, 'rgba(255,214,102,0.5)');
      g.addColorStop(1, 'rgba(255,214,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(k.x, k.y, 92, 0, 6.3);
      ctx.fill();
    }
    Art.drawKite(ctx, def.shape, k.x, k.y, ang + k.spin, 1.75, def.color, def.color2, time, 0.7);
    ctx.restore();
  }

  drawFoe(ctx, f, time) {
    const def = FOES[f.kind];
    const ang = Math.atan2(f.y - f.anchorY, f.x - f.anchorX) + Math.PI / 2;
    ctx.save();
    if (f.falling) {
      const a = Math.min(1, f.fallT / 0.6);
      ctx.globalAlpha = Math.max(0, a);
    }
    if (f.inv > 0 && Math.floor(time * 20) % 2 === 0) ctx.globalAlpha = 0.4;
    if (f.kind === 'twin') {
      Art.drawKite(ctx, 'diamond', f.x - 44, f.y - 8, ang, 1.25, def.color, def.color2, time, f.ph);
      Art.drawKite(ctx, 'diamond', f.x + 44, f.y + 8, ang, 1.25, def.color, def.color2, time, f.ph + 1.7);
    } else if (f.kind === 'boss') {
      const s = 1 + 0.06 * Math.sin(time * 5);
      Art.drawKite(ctx, 'dragon', f.x, f.y, ang + f.spin, 2.9 * s, def.color, def.color2, time, f.ph);
      // hp pips
      for (let i = 0; i < f.maxHp; i++) {
        ctx.fillStyle = i < f.hp ? '#ffe066' : 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.arc(f.x - (f.maxHp - 1) * 12 + i * 24, f.y - 92, 9, 0, 6.3);
        ctx.fill();
      }
    } else if (f.kind === 'armor') {
      Art.drawKite(ctx, 'rect', f.x, f.y, ang + f.spin, 1.55, def.color, def.color2, time, f.ph);
    } else if (f.kind === 'gold') {
      Art.drawKite(ctx, 'star', f.x, f.y, ang + f.spin, 1.35, def.color, def.color2, time, f.ph);
      const g = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, 60);
      g.addColorStop(0, 'rgba(255,230,80,0.45)');
      g.addColorStop(1, 'rgba(255,230,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 60, 0, 6.3);
      ctx.fill();
    } else if (f.kind === 'hunter') {
      Art.drawKite(ctx, 'diamond', f.x, f.y, ang + f.spin, 1.55, def.color, def.color2, time, f.ph);
    } else {
      Art.drawKite(ctx, 'diamond', f.x, f.y, ang + f.spin, 1.45, def.color, def.color2, time, f.ph);
    }
    // wind-up warning for a dive
    if (f.kind === 'hunter' && f.diving && f.wind > 0) {
      const w = 1 - f.wind / 0.62;
      ctx.strokeStyle = 'rgba(255,80,70,' + (0.5 + 0.5 * Math.sin(time * 30)) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 50 + w * 46, 0, 6.3);
      ctx.stroke();
      this.text(ctx, '!', f.x, f.y - 54, 48, '#ff5f4d', 'rgba(30,16,40,0.9)');
    }
    ctx.restore();
  }

  drawHud(ctx) {
    const sim = this.sim;
    // hearts
    const slots = Math.max(3, sim.hearts);
    for (let i = 0; i < slots; i++) {
      const filled = i < sim.hearts;
      const hx = 44 + i * 46;
      const hy = 58;
      ctx.globalAlpha = filled ? 1 : 0.28;
      this.heart(ctx, hx, hy, 0.82);
      ctx.globalAlpha = 1;
    }
    // score
    this.text(ctx, String(sim.score), 360, 74, 62, '#ffffff', 'rgba(24,12,40,0.85)');
    // coins
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(560, 52, 16, 0, 6.3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,12,40,0.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    this.text(ctx, String(this.prog.data.coins + sim.coins), 584, 62, 30, '#ffe9a8', 'rgba(24,12,40,0.85)', 'left');
    // combo
    if (sim.combo >= 2) {
      const w = 220;
      const f = Math.max(0, sim.comboT / 2.4);
      roundRect(ctx, 360 - w / 2, 112, w, 30, 15);
      ctx.fillStyle = 'rgba(24,12,40,0.55)';
      ctx.fill();
      roundRect(ctx, 360 - w / 2 + 4, 116, (w - 8) * f, 22, 11);
      ctx.fillStyle = '#ff8a3d';
      ctx.fill();
      this.text(ctx, 'x' + sim.combo + ' ' + t(this.lang, 'combo'), 360, 180, 38, '#ffe066', 'rgba(24,12,40,0.9)');
    }
    // pause button
    const pb = { id: 'pause', x: 640, y: 126, w: 64, h: 64 };
    this.btns.push(pb);
    roundRect(ctx, pb.x, pb.y, pb.w, pb.h, 22);
    ctx.fillStyle = 'rgba(24,12,40,0.45)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pb.x + 22, pb.y + 16, 7, 32);
    ctx.fillRect(pb.x + 36, pb.y + 16, 7, 32);
  }

  heart(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.bezierCurveTo(-34, -2, -20, -30, 0, -12);
    ctx.bezierCurveTo(20, -30, 34, -2, 0, 22);
    ctx.closePath();
    ctx.fillStyle = '#ff4d6d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,12,40,0.75)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  drawCard(ctx) {
    const c = this.card;
    const pl = PLACES[c.place % PLACES.length];
    const a = Math.min(1, c.t / 0.2) * Math.min(1, Math.max(0, (2.2 - c.t) / 0.4));
    ctx.save();
    ctx.globalAlpha = a;
    if (c.kind === 'clear') {
      ctx.fillStyle = 'rgba(10,8,24,' + 0.42 * a + ')';
      ctx.fillRect(0, 0, W, H);
      const sc = 1 + Math.max(0, 0.3 - c.t) * 2;
      this.text(ctx, t(this.lang, 'clear'), 360, 560, 84 * sc, '#ffd166', 'rgba(24,12,40,0.9)');
      this.text(ctx, pl.name, 360, 660, 64, '#ffffff', 'rgba(24,12,40,0.9)');
      this.text(ctx, '+1', 360, 760, 52, '#ff6b8a', 'rgba(24,12,40,0.9)');
      const hx = 320;
      this.heart(ctx, hx + 40, 742, 1.0);
    } else {
      const y = 250;
      this.text(ctx, pl.name, 360, y, 92, '#ffffff', 'rgba(24,12,40,0.85)');
      this.text(ctx, (c.lap ? t(this.lang, 'lap') + ' ' + (c.lap + 1) + ' · ' : '') + pl.sub[this.lang], 360, y + 50, 32, '#ffe9a8', 'rgba(24,12,40,0.8)', 'center', 700);
    }
    ctx.restore();
  }

  drawHand(ctx) {
    const a = Math.min(1, this.handHint);
    ctx.save();
    ctx.globalAlpha = a;
    const px = 360 + Math.sin(this.t * 2.2) * 90;
    const py = 900 + Math.cos(this.t * 2.2) * 44;
    // soft ring where the finger should go
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(px, py, 46 + 6 * Math.sin(this.t * 6), 0, 6.3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, 6.3);
    ctx.fill();
    roundRect(ctx, 150, 1010, 420, 84, 26);
    ctx.fillStyle = 'rgba(20,12,40,0.66)';
    ctx.fill();
    this.text(ctx, t(this.lang, 'dragFly'), 360, 1068, 46, '#ffffff', null);
    ctx.restore();
  }

  panelButtons(ctx, list) {
    for (const b of list) {
      this.btns.push(b);
    }
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(8,6,20,0.62)';
    ctx.fillRect(0, 0, W, H);
    roundRect(ctx, 90, 250, 540, 660, 40);
    ctx.fillStyle = '#221a4a';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.stroke();
    this.text(ctx, t(this.lang, 'pause'), 360, 350, 62, '#ffffff', 'rgba(24,12,40,0.9)');
    const items = [
      { id: 'resume', label: t(this.lang, 'resume') },
      { id: 'sound', label: t(this.lang, 'sound') + ': ' + (this.sfx.on ? 'ON' : 'OFF') },
      { id: 'lang', label: t(this.lang, 'lang') + ': ' + t(this.lang, 'langName') },
    ];
    let y = 400;
    for (const it of items) {
      const b = { id: it.id, x: 130, y, w: 460, h: 120 };
      this.btns.push(b);
      roundRect(ctx, b.x, b.y, b.w, b.h, 30);
      ctx.fillStyle = it.id === 'resume' ? '#ffd166' : '#3b2f78';
      ctx.fill();
      this.text(ctx, it.label, 360, y + 78, 44, it.id === 'resume' ? '#221a4a' : '#ffffff', it.id === 'resume' ? null : 'rgba(24,12,40,0.7)');
      y += 140;
    }
  }

  drawCollection(ctx) {
    ctx.fillStyle = 'rgba(8,6,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    const p = this.prog.data;
    this.text(ctx, t(this.lang, 'kites'), 360, 130, 62, '#ffffff', 'rgba(24,12,40,0.9)');
    // coins
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(300, 186, 20, 0, 6.3);
    ctx.fill();
    this.text(ctx, String(p.coins), 332, 198, 40, '#ffe9a8', 'rgba(24,12,40,0.85)', 'left');
    // daily
    const daily = p.daily;
    const doneTxt = daily && daily.done ? t(this.lang, 'dailyDone') : t(this.lang, 'daily', { n: DAILY_GOAL }) + '  ' + Math.min(DAILY_GOAL, daily ? daily.count : 0) + '/' + DAILY_GOAL;
    this.text(ctx, doneTxt, 360, 248, 30, daily && daily.done ? '#7ee36b' : '#ffffff', 'rgba(24,12,40,0.8)', 'center', 700);
    // grid 2 x 4
    const cw = 300;
    const ch = 210;
    for (let i = 0; i < KITES.length; i++) {
      const k = KITES[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 40 + col * 320;
      const y = 280 + row * 222;
      const owned = p.owned.indexOf(k.id) >= 0;
      const on = p.equipped === k.id;
      const b = { id: 'kite:' + k.id, x, y, w: cw, h: ch };
      this.btns.push(b);
      roundRect(ctx, x, y, cw, ch, 28);
      ctx.fillStyle = on ? '#3d2f7a' : owned ? '#2a2258' : '#1b1740';
      ctx.fill();
      ctx.strokeStyle = on ? '#ffd166' : owned ? '#6a5bb5' : '#302a5c';
      ctx.lineWidth = on ? 6 : 4;
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha = owned ? 1 : 0.4;
      Art.drawKite(ctx, k.shape, x + 86, y + 100, -Math.PI / 2, 1.5, k.color, k.color2, this.t + i, i);
      ctx.restore();
      this.text(ctx, k.name, x + 160, y + 84, 30, owned ? '#ffffff' : '#8b84b8', 'rgba(24,12,40,0.8)', 'left');
      if (on) {
        this.text(ctx, t(this.lang, 'owned'), x + 160, y + 138, 28, '#ffd166', null, 'left');
      } else if (owned) {
        this.text(ctx, t(this.lang, 'use'), x + 160, y + 138, 28, '#7ef0ff', null, 'left');
      } else {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(x + 180, y + 132, 13, 0, 6.3);
        ctx.fill();
        this.text(ctx, String(k.price), x + 194, y + 140, 30, p.coins >= k.price ? '#ffe066' : '#8b84b8', null, 'left');
      }
      this.text(ctx, k.speed.toFixed(2) + 'x  ·  ' + k.reach, x + 160, y + 184, 24, '#a9a2d8', null, 'left', 700);
    }
    const close = { id: 'close', x: 210, y: 1180, w: 300, h: 96 };
    this.btns.push(close);
    roundRect(ctx, close.x, close.y, close.w, close.h, 30);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    this.text(ctx, t(this.lang, 'close'), 360, close.y + 64, 42, '#221a4a');
  }

  drawResult(ctx) {
    const r = this.result;
    if (!r) return;
    ctx.fillStyle = 'rgba(8,6,20,0.62)';
    ctx.fillRect(0, 0, W, H);
    roundRect(ctx, 60, 150, 600, 720, 40);
    ctx.fillStyle = '#221a4a';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.stroke();
    this.text(ctx, t(this.lang, 'gameOver'), 360, 240, 54, '#ffe9a8', 'rgba(24,12,40,0.9)');
    this.text(ctx, String(r.score), 360, 360, 108, '#ffffff', 'rgba(24,12,40,0.9)');
    this.text(ctx, t(this.lang, 'score'), 360, 400, 28, '#a9a2d8', null, 'center', 700);
    if (r.newBest) this.text(ctx, t(this.lang, 'newBest'), 360, 466, 44, '#7ee36b', 'rgba(24,12,40,0.9)');
    const pl = PLACES[r.place % PLACES.length];
    this.text(ctx, r.cuts + ' ' + t(this.lang, 'cutCount'), 360, 512, 34, '#ffffff', null, 'center', 700);
    this.text(ctx, pl.name + (r.lap ? '  ·  ' + t(this.lang, 'lap') + ' ' + (r.lap + 1) : ''), 360, 560, 34, '#ffe9a8', null, 'center', 700);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(280, 610, 20, 0, 6.3);
    ctx.fill();
    this.text(ctx, '+' + (r.coins + r.bonus), 306, 622, 40, '#ffe066', null, 'left');
    if (r.bonus) this.text(ctx, 'DAILY +' + r.bonus, 470, 622, 28, '#7ee36b', null, 'left', 700);
    // next kite
    const p = this.prog.data;
    let next = null;
    for (const k of KITES) if (p.owned.indexOf(k.id) < 0) { next = k; break; }
    if (next) {
      this.text(ctx, t(this.lang, 'next') + ': ' + next.name, 360, 690, 32, '#ffffff', null, 'center', 700);
      const w = 380;
      const f = Math.min(1, p.coins / next.price);
      roundRect(ctx, 360 - w / 2, 706, w, 26, 13);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fill();
      roundRect(ctx, 360 - w / 2 + 3, 709, Math.max(6, (w - 6) * f), 20, 10);
      ctx.fillStyle = '#7ef0ff';
      ctx.fill();
      this.text(ctx, p.coins + '/' + next.price, 360, 780, 30, '#a9a2d8', null, 'center', 700);
    }
    // buttons
    const restart = { id: 'restart', x: 110, y: 950, w: 500, h: 130 };
    this.btns.push(restart);
    roundRect(ctx, restart.x, restart.y, restart.w, restart.h, 40);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#221a4a';
    ctx.lineWidth = 6;
    ctx.stroke();
    this.text(ctx, t(this.lang, 'playAgain'), 360, restart.y + 84, 52, '#221a4a');
    const kites = { id: 'kites', x: 110, y: 1104, w: 240, h: 100 };
    const share = { id: 'share', x: 370, y: 1104, w: 240, h: 100 };
    this.btns.push(kites, share);
    roundRect(ctx, kites.x, kites.y, kites.w, kites.h, 30);
    ctx.fillStyle = '#3b2f78';
    ctx.fill();
    this.text(ctx, t(this.lang, 'kites'), 230, kites.y + 62, 32, '#ffffff');
    roundRect(ctx, share.x, share.y, share.w, share.h, 30);
    ctx.fillStyle = '#3b78c8';
    ctx.fill();
    this.text(ctx, t(this.lang, 'share'), 490, share.y + 64, 38, '#ffffff');
  }

  drawEdit(ctx) {
    ctx.fillStyle = 'rgba(8,6,20,0.5)';
    roundRect(ctx, 20, 20, 300, 62, 18);
    ctx.fill();
    this.text(ctx, 'EDIT · HOME', 42, 62, 30, '#ffd166', null, 'left', 700);
    const k = this.sim.kite;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(k.tx, k.ty, 34, 0, 6.3);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
