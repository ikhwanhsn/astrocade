import { W, H, INK } from './config.js';
import { World } from './world.js';
import { Effects } from './effects.js';
import { contains, dist } from './geometry.js';
import { SWEATERS, hemPoint, giantBox } from './sweaters.js';
import { backdrop, giant, headTop, label, sprite, thread } from './draw.js';

const WOOL = ['#fff6e0', '#ffe9c4', '#ffffff'];
const GOLD = ['#ffd84d', '#fff2a8', '#ffb52e'];

// One run: owns the rules, turns their events into sound, haptics and
// particles, and draws the scene.
export class Play {
  constructor(app) {
    this.app = app;
    this.config = app.config;
    this.time = 0;
    this.fx = new Effects();
    this.mouse = headTop(this.config);
    this.finger = null;
    this.shown = 0;
    this.yarnShown = this.config.yarn.start;
    this.awake = 0;
    this.warn = 0;
    this.tick = 0;
    this.newSweater = 0;
    this.newBest = false;
    this.world = new World(this.config, (name, data) => this[`on_${name}`]?.(data));
  }

  get design() {
    return SWEATERS[(this.app.save.wear + this.world.level) % SWEATERS.length];
  }

  get box() {
    return giantBox(this.config.giant.x, this.config.giant.y);
  }

  down(p) {
    if (this.world.over) return;
    this.finger = p;
    this.world.startThread(p);
    this.app.lib.haptics.play('tick');
  }

  move(p) {
    if (!this.finger) return;
    this.finger = p;
    this.world.moveThread(p);
  }

  up() {
    this.finger = null;
    this.world.endThread();
  }

  on_loop({ loop, sheep, moths, points }) {
    const { sound, lib } = this.app;
    this.fx.loop(loop, this.design.colors[0]);
    if (!points) return;
    const x = loop.reduce((s, p) => s + p.x, 0) / loop.length;
    const y = loop.reduce((s, p) => s + p.y, 0) / loop.length;
    for (const s of sheep) this.fx.burst(s.x, s.y, s.gold ? GOLD : WOOL, 9);
    for (const m of moths) this.fx.burst(m.x, m.y, ['#d4324d', '#ff9f6b'], 10);
    this.fx.text(`+${points}`, x, y, Math.min(92, 46 + sheep.length * 9), sheep.length >= 4 ? '#ffe45c' : '#fff');
    if (sheep.length) sound.play('sfx_catch');
    sound.note(this.world.streak + 2, 0.3);
    lib.haptics.play(sheep.length >= 3 ? 'success' : 'thud');
    this.app.markTaught();
  }

  on_snap({ path, reason, at }) {
    this.fx.scrap(path, this.design.colors[0]);
    if (reason === 'slack') {
      this.app.sound.note(0, 0.2, 0.08);
      this.app.lib.haptics.play('tap');
      return;
    }
    this.fx.shake = 14;
    this.fx.burst(at.x, at.y, reason === 'bite' ? ['#d4324d', '#fff'] : ['#3fae8c', '#d8fff0'], 14);
    this.app.sound.play('sfx_snip');
    this.app.lib.haptics.play('error');
  }

  on_knit(wool) {
    const hem = hemPoint(this.box, this.world.yarn / 100);
    this.fx.burst(hem.x, hem.y, wool.gold ? GOLD : WOOL, 4, 130);
    this.app.sound.note(5 + (this.tick++ % 6), 0.12, 0.08);
    this.app.lib.haptics.play('tick');
  }

  on_sweater({ level, points }) {
    this.newSweater = 1;
    this.yarnShown = 100;
    this.fx.burst(this.config.giant.x, this.config.giant.y + 20, this.design.colors, 40, 520);
    this.fx.text(`+${points}`, this.config.giant.x, this.config.giant.y - 300, 84, '#ffe45c');
    this.app.sound.play('sfx_newsweater');
    this.app.lib.haptics.play('success');
    this.app.unlock((this.app.save.wear + level) % SWEATERS.length);
  }

  on_over() {
    this.finger = null;
    this.overAt = this.time;
    this.fx.scrap(this.world.path, this.design.colors[0]);
    this.world.path = [];
    this.app.sound.play('sfx_sneeze');
    this.app.lib.haptics.play([{ intensity: 0.4, duration: 500 }, { intensity: 1, sharpness: 0.1, duration: 600, delay: 700 }]);
    this.newBest = this.app.finish(this.world.score);
  }

  update(dt) {
    this.time += dt;
    this.world.update(dt);
    this.fx.update(dt);
    this.newSweater = Math.max(0, this.newSweater - dt * 1.4);
    this.shown += (this.world.score - this.shown) * Math.min(1, dt * 9);
    this.yarnShown += (this.world.yarnLeft - this.yarnShown) * Math.min(1, dt * 14);
    const rest = headTop(this.config);
    const goal = this.finger ?? { x: rest.x, y: rest.y };
    const pull = Math.min(1, dt * (this.finger ? 40 : 7));
    this.mouse.x += (goal.x - this.mouse.x) * pull;
    this.mouse.y += (goal.y - this.mouse.y) * pull;
    if (this.world.over) this.updateSneeze(dt);
    else this.updateWarning(dt);
  }

  updateWarning(dt) {
    this.warn -= dt;
    if (this.world.yarnLeft < 22 && this.warn <= 0) {
      this.warn = 1.3;
      this.app.lib.haptics.play('warning');
    }
  }

  updateSneeze(dt) {
    const t = this.time - this.overAt;
    this.awake = Math.min(1, this.awake + dt * 3);
    if (t < 1.2) return;
    if (!this.sneezed) {
      this.sneezed = true;
      this.fx.shake = 34;
      this.fx.burst(this.config.giant.x, this.config.giant.y - 110, ['#dff4ff', '#9fdcff', '#fff'], 60, 1100);
    }
    const o = { x: this.config.giant.x, y: this.config.giant.y - 110 };
    for (const thing of [...this.world.sheep, ...this.world.moths, ...this.world.hogs, this.mouse]) {
      const d = Math.max(1, dist(thing, o));
      thing.x += ((thing.x - o.x) / d) * 1500 * dt;
      thing.y += ((thing.y - o.y) / d) * 1500 * dt - 200 * dt;
      thing.spin = (thing.spin ?? 0) + dt * 9;
    }
    if (t > 2.1) this.app.show('over');
  }

  draw(ctx) {
    const { images } = this.app;
    const { world, time } = this;
    const cold = world.over ? 1 - this.awake * 0.6 : Math.max(0, (24 - world.yarnLeft) / 24);
    const color = this.design.colors[0];
    ctx.save();
    if (this.fx.shake) ctx.translate(Math.sin(time * 71) * this.fx.shake, Math.cos(time * 83) * this.fx.shake);
    backdrop(ctx, images.bg);
    const fraction = world.over ? 0 : this.yarnShown / 100;
    const pulse = 1 + Math.sin(this.newSweater * Math.PI) * 0.06;
    const box = giant(ctx, images.giant, this.design, fraction, { ...this.config.giant, scale: pulse, time, cold, awake: this.awake, look: this.mouse });

    if (this.newSweater > 0) {
      ctx.globalAlpha = this.newSweater * 0.5;
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.arc(this.config.giant.x, this.config.giant.y + 30, 420 * (1.1 - this.newSweater), 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (!world.over && cold === 0) this.drawSnore(ctx, box);
    this.drawHogs(ctx, images);
    this.drawSheep(ctx, images);
    if (world.path.length > 1) this.drawThread(ctx, hemPoint(box, fraction), color);
    this.drawMoths(ctx, images);
    this.drawWool(ctx, hemPoint(box, world.yarn / 100));
    if (!this.app.save.taught && !world.over) this.drawLesson(ctx, color);
    const lift = this.finger ? -48 : 0;
    sprite(ctx, images.mouse, this.mouse.x, this.mouse.y + lift, 66, { rotate: (this.mouse.spin ?? 0) + (this.finger ? Math.sin(time * 18) * 0.1 : 0) });
    this.fx.draw(ctx);
    if (cold > 0) this.drawFrost(ctx, cold);
    ctx.restore();
    if (this.app.screen === 'play') this.drawHud(ctx);
  }

  drawSnore(ctx, box) {
    for (let i = 0; i < 3; i++) {
      const k = (this.time * 0.35 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
      label(ctx, 'z', box.x + box.w * 0.72 + k * 60 + Math.sin(k * 8) * 12, box.y + box.h * 0.2 - k * 90, 26 + k * 26, '#dbe6ff');
    }
    ctx.globalAlpha = 1;
  }

  drawSheep(ctx, images) {
    const { path } = this.world;
    const aiming = path.length > 14 ? path : null;
    for (const s of this.world.sheep) {
      const held = aiming && contains(aiming, s);
      const bob = Math.sin(this.time * 2.4 + s.phase);
      const size = (s.gold ? 104 : 112) * (held ? 1.14 : 1);
      if (s.gold) {
        const glow = ctx.createRadialGradient(s.x, s.y, 30, s.x, s.y, 96);
        glow.addColorStop(0, 'rgba(255,216,77,.75)');
        glow.addColorStop(1, 'rgba(255,216,77,0)');
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.8 + bob * 0.2;
        ctx.fillRect(s.x - 96, s.y - 96, 192, 192);
        ctx.globalAlpha = 1;
      }
      sprite(ctx, images[s.gold ? 'goldsheep' : 'sheep'], s.x, s.y + bob * 6, size, { flip: s.face < 0, rotate: bob * 0.06 + (s.spin ?? 0), sy: 1 + bob * 0.03 });
    }
  }

  drawHogs(ctx, images) {
    for (const h of this.world.hogs) {
      ctx.beginPath();
      ctx.moveTo(h.home, -10);
      ctx.lineTo(h.x, h.y - 40);
      ctx.strokeStyle = 'rgba(225,235,255,.6)';
      ctx.lineWidth = 4;
      ctx.stroke();
      const pop = 1 + Math.sin(h.pop * Math.PI) * 0.35;
      sprite(ctx, images.hedgehog, h.x, h.y, 104 * pop, { rotate: Math.sin(this.time + h.phase) * 0.12 + (h.spin ?? 0) });
    }
  }

  drawMoths(ctx, images) {
    for (const m of this.world.moths) {
      const flap = 0.72 + Math.abs(Math.sin(this.time * 13 + m.phase)) * 0.28;
      sprite(ctx, images.moth, m.x, m.y, 104, { sx: flap, rotate: Math.sin(this.time * 3 + m.phase) * 0.15 + (m.spin ?? 0) });
    }
  }

  drawThread(ctx, hem, color) {
    const { path } = this.world;
    const start = path[0];
    ctx.beginPath();
    ctx.moveTo(hem.x, hem.y);
    ctx.quadraticCurveTo((hem.x + start.x) / 2, Math.max(hem.y, start.y) + 30, start.x, start.y);
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;
    const loop = this.world.closingLoop();
    if (loop) {
      const end = path[path.length - 1];
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(loop[0].x, loop[0].y);
      ctx.setLineDash([4, 14]);
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    thread(ctx, path, color);
  }

  drawWool(ctx, hem) {
    for (const w of this.world.wool) {
      if (w.t < 0) continue;
      const k = w.t * w.t;
      const x = w.sx + (hem.x - w.sx) * k;
      const y = w.sy + (hem.y - w.sy) * k - Math.sin(w.t * Math.PI) * 110;
      const r = 24 - 8 * k;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = w.gold ? '#ffd84d' : '#fff3da';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = w.gold ? '#c98912' : '#d9b98a';
      for (const turn of [0, 1.1, 2.2]) {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.75, r * 0.3, turn + w.t * 9, 0, 7);
        ctx.stroke();
      }
    }
  }

  // Until the first catch, a ghost hand circles the nearest pair of sheep.
  drawLesson(ctx, color) {
    if (this.finger) return;
    const target = this.world.sheep.find((s) => s.x > 130 && s.x < W - 130 && s.y > 280);
    if (!target) return;
    const k = (this.time * 0.55) % 1.25;
    const turn = Math.min(1, k) * Math.PI * 2;
    const at = (a) => ({ x: target.x + Math.cos(a - 1.57) * 118, y: target.y + Math.sin(a - 1.57) * 112 });
    const ring = [];
    for (let a = 0; a <= turn; a += 0.15) ring.push(at(a));
    ctx.globalAlpha = 0.85;
    thread(ctx, ring, color);
    ctx.globalAlpha = 1;
    const hand = at(turn);
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, 34, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, 20, 0, 7);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  drawFrost(ctx, cold) {
    const beat = 0.75 + Math.sin(this.time * 6) * 0.25;
    const g = ctx.createRadialGradient(W / 2, H / 2, 330, W / 2, H / 2, 780);
    g.addColorStop(0, 'rgba(160,220,255,0)');
    g.addColorStop(1, `rgba(190,235,255,${0.75 * cold * beat})`);
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, W + 80, H + 80);
  }

  drawHud(ctx) {
    label(ctx, String(Math.round(this.shown)), W / 2, 84, 84);
    if (this.world.multiplier > 1) label(ctx, `×${this.world.multiplier}`, W / 2, 156, 48, '#ffe45c');
  }
}
