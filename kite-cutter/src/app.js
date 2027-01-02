// App: screens, input, drawing and the run/meta loop on top of the rules in sim.js.
import { Sim, W, H, ANCHOR, SKY, HOVER } from './sim.js';
import { PLACES, KITES, FOES, DAILY_GOAL, DAILY_COINS } from './data.js';
import { t, detectLang } from './words.js';
import { Progress, jakartaDate } from './progress.js';
import * as Art from './art.js';
import { Sfx } from './sound.js';
import { UIMethods } from './ui.js';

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

export class App extends UIMethods {
  constructor(lib, mode) {
    super();
    this.lib = lib || {};
    this.mode = mode === 'edit' ? 'edit' : 'play';
    this.lang = detectLang();
    this.prog = new Progress(this.lib);
    this.sfx = new Sfx();
    this.sim = new Sim();
    this.state = 'play';
    this.t = 0;
    this.btns = [];
    this.particles = [];
    this.floats = [];
    this.shake = 0;
    this.slowT = 0;
    this.slowK = 1;
    this.flash = 0;
    this.card = null;
    this.overAt = -1;
    this.result = null;
    this.backdrops = {};
    this.log = [];
    this.raf = false;
    this.manual = false;
    this.pulse = 0;
    this.handHint = 0;
    this.teach = 0;
  }

  // ---------- boot ----------
  boot() {
    this.kiteDef = this.equipDef();
    this.haptic = !!(this.lib.haptics && this.lib.haptics.supported);
    this.sfx.on = this.prog.data.sound !== false;
    this.sim.kiteDef = this.kiteDef;
    this.sim.newRun();
    if (this.mode === 'edit') this.enterEdit();
    else this.state = 'play';
    this.handHint = this.prog.data.tut < 2 ? 1 : 0;
    const p = this.prog.load().then(() => {
      this.kiteDef = this.equipDef();
      this.sim.kiteDef = this.kiteDef;
      this.sfx.on = this.prog.data.sound !== false;
      if (this.prog.data.lang) this.lang = this.prog.data.lang;
      this.refreshDaily();
    });
    return p;
  }

  equipDef() {
    const id = this.prog.data.equipped || 'jangkrik';
    for (const k of KITES) if (k.id === id) return k;
    return KITES[0];
  }

  enterEdit() {
    this.state = 'edit';
    this.sim.phase = 'play';
    this.sim.waveGap = 99999;
    this.sim.pending = [];
    this.sim.foes = [];
  }

  refreshDaily() {
    const today = jakartaDate();
    const d = this.prog.data.daily;
    if (!d || d.date !== today) {
      this.prog.data.daily = { date: today, count: 0, done: false };
    }
  }

  backdrop(placeIdx) {
    const id = PLACES[placeIdx % PLACES.length].id;
    if (!this.backdrops[id]) this.backdrops[id] = Art.buildBackdrop(id);
    return this.backdrops[id];
  }

  // ---------- run ----------
  startRun() {
    this.kiteDef = this.equipDef();
    this.sim.kiteDef = this.kiteDef;
    this.sim.newRun();
    this.state = 'play';
    this.overAt = -1;
    this.result = null;
    this.particles.length = 0;
    this.floats.length = 0;
    this.card = null;
    this.shake = 0;
    this.slowT = 0;
    this.slowK = 1;
    this.sfx.resume();
    this.sfx.start();
    this.mark('run');
  }

  finishRun() {
    const s = this.sim;
    const p = this.prog.data;
    this.refreshDaily();
    const todayBefore = p.daily.count;
    const newBest = s.score > p.best;
    p.coins += s.coins;
    p.cuts += s.cuts;
    if (newBest) p.best = s.score;
    if (s.placeIdx > p.bestPlace || s.lap > p.bestLap) {
      p.bestPlace = Math.max(p.bestPlace, s.placeIdx);
      p.bestLap = Math.max(p.bestLap, s.lap);
    }
    if (s.cuts > p.bestCuts) p.bestCuts = s.cuts;
    p.daily.count += s.cuts;
    let bonus = 0;
    if (!p.daily.done && p.daily.count >= DAILY_GOAL) {
      p.daily.done = true;
      bonus = DAILY_COINS;
      p.coins += DAILY_COINS;
    }
    p.plays = (p.plays || 0) + 1;
    p.tut = 2;
    this.prog.save();
    this.result = {
      score: s.score, cuts: s.cuts, coins: s.coins, bonus,
      best: p.best, newBest, place: s.placeIdx, lap: s.lap,
      combo: s.bestCombo, todayBefore,
    };
    this.state = 'result';
    this.overAt = -1;
    try {
      if (this.lib.addPlayerScoreToLeaderboard) this.lib.addPlayerScoreToLeaderboard(s.score);
    } catch (e) {}
    this.mark('result', s.score);
  }

  // ---------- input ----------
  pointerDown(x, y) {
    if (this.mode === 'edit') {
      this.sim.pointerDown(x, y);
      return;
    }
    if (this.state === 'play') {
      const b = this.hitBtn(x, y);
      if (b) {
        this.pressBtn(b);
        return;
      }
      this.sfx.resume();
      this.sim.pointerDown(x, y);
      if (this.prog.data.tut === 0) {
        this.prog.data.tut = 1;
        this.prog.save();
      }
      return;
    }
    const b = this.hitBtn(x, y);
    if (b) this.pressBtn(b);
  }

  pointerMove(x, y) {
    if (this.state === 'play' || this.state === 'edit') this.sim.pointerMove(x, y);
  }

  pointerUp() {
    if (this.mode === 'edit') {
      this.sim.pointerUp();
      try {
        if (window.gameConfig) {
          window.gameConfig.home = window.gameConfig.home || {};
          window.gameConfig.home.x = Math.round(this.sim.kite.tx);
          window.gameConfig.home.y = Math.round(this.sim.kite.ty);
        }
      } catch (e) {}
      this.mark('editHome', Math.round(this.sim.kite.tx), Math.round(this.sim.kite.ty));
      return;
    }
    if (this.state === 'play') this.sim.pointerUp();
  }

  hitBtn(x, y) {
    for (const b of this.btns) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }

  pressBtn(b) {
    this.sfx.resume();
    if (b.id === 'pause') {
      this.state = 'pause';
      this.mark('pause');
      return;
    }
    if (b.id === 'resume') {
      this.state = 'play';
      this.mark('resume');
      return;
    }
    if (b.id === 'sound') {
      this.prog.data.sound = !this.sfx.on;
      this.sfx.setOn(!this.sfx.on);
      this.prog.save();
      this.mark('sound', this.sfx.on ? 'on' : 'off');
      return;
    }
    if (b.id === 'lang') {
      this.lang = this.lang === 'en' ? 'id' : 'en';
      this.prog.data.lang = this.lang;
      this.prog.save();
      this.mark('lang', this.lang);
      return;
    }
    if (b.id === 'restart') {
      this.startRun();
      return;
    }
    if (b.id === 'kites') {
      this.state = 'collection';
      this.mark('collection');
      return;
    }
    if (b.id === 'close') {
      this.state = 'result';
      return;
    }
    if (b.id === 'share') {
      this.doShare();
      return;
    }
    if (b.id && b.id.indexOf('kite:') === 0) {
      const id = b.id.slice(5);
      const k = KITES.filter((q) => q.id === id)[0];
      if (!k) return;
      const p = this.prog.data;
      if (p.owned.indexOf(id) >= 0) {
        p.equipped = id;
        this.kiteDef = k;
        this.sim.kiteDef = k;
        this.sfx.unlock();
        this.prog.save();
        this.mark('equip', id);
      } else if (p.coins >= k.price) {
        p.coins -= k.price;
        p.owned.push(id);
        p.equipped = id;
        this.kiteDef = k;
        this.sim.kiteDef = k;
        this.sfx.unlock();
        this.prog.save();
        this.mark('buy', id);
        this.burst(360, 520, '#ffd166', 26);
      } else {
        this.sfx.clang();
      }
    }
  }

  async doShare() {
    const r = this.result;
    if (!r) return;
    try {
      const c = this.shareCanvas(r);
      const opts = {
        image: c,
        title: t(this.lang, 'title'),
        description: t(this.lang, 'shareDesc'),
        text: t(this.lang, 'shareMsg', { n: r.cuts }),
      };
      if (this.lib.share) await this.lib.share(opts);
      this.mark('share');
    } catch (e) {}
  }

  shareCanvas(r) {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const ctx = c.getContext('2d');
    const place = r.place >= 0 ? r.place : 0;
    try {
      ctx.drawImage(this.backdrop(place), 0, -120);
    } catch (e) {
      ctx.fillStyle = '#1d2f6b';
      ctx.fillRect(0, 0, 720, 1080);
    }
    const def = FOES.novice;
    Art.drawKite(ctx, this.kiteDef.shape, 360, 330, Math.sin(0.4) * 0.5 - Math.PI / 2, 2.4, this.kiteDef.color, this.kiteDef.color2, 0.6, 0);
    Art.drawKite(ctx, 'diamond', 200, 470, 1.4, 1.2, def.color, def.color2, 1.1, 1);
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    roundRect(ctx, 40, 560, 640, 330, 34);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '900 64px system-ui, Arial Black, sans-serif';
    ctx.fillText(t(this.lang, 'title'), 360, 650);
    ctx.font = '900 104px system-ui, Arial Black, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(r.score), 360, 770);
    ctx.font = '700 40px system-ui, Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(r.cuts + ' ' + t(this.lang, 'cutCount'), 360, 840);
    return c;
  }

  // ---------- simulation tick ----------
  tick(dt) {
    this.t += dt;
    this.pulse += dt;
    if (this.state === 'play') {
      const sd = this.slowT > 0 ? dt * this.slowK : dt;
      if (this.slowT > 0) this.slowT -= dt;
      this.sim.tick(sd);
      this.drain();
      if (this.overAt > 0 && this.t >= this.overAt) this.finishRun();
    } else if (this.state === 'edit') {
      this.sim.tick(dt);
      this.sim.events.length = 0;
    }
    // particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = (p.rot || 0) + (p.spin || 0) * dt;
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 70 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 46);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.6);
    if (this.card) {
      this.card.t += dt;
      if (this.card.t > 2.2) this.card = null;
    }
    if (this.handHint > 0) this.handHint -= dt;
    this.sfx.music(dt, this.state === 'play' && this.sim.phase === 'play');
  }

  drain() {
    const evs = this.sim.events.splice(0);
    for (const e of evs) this.onEvent(e);
  }

  onEvent(e) {
    if (e.type === 'cut' || e.type === 'bossdown') {
      this.sfx.cut(e.combo);
      this.burst(e.x, e.y, e.kind === 'gold' ? '#ffe066' : '#fff2b0', e.type === 'bossdown' ? 34 : 14);
      this.floats.push({ x: e.x, y: e.y - 20, text: '+' + e.pts, life: 0.9, max: 0.9, color: e.kind === 'gold' ? '#ffe066' : '#ffffff', size: e.type === 'bossdown' ? 56 : 42 });
      if (e.combo >= 2) {
        this.floats.push({ x: e.x, y: e.y - 74, text: 'x' + e.combo, life: 0.9, max: 0.9, color: '#ff8a3d', size: 44 });
        this.mark('combo', e.combo);
      }
      this.shake = Math.max(this.shake, e.type === 'bossdown' ? 18 : 7);
      if (this.haptic) this.lib.haptics.play(e.type === 'bossdown' ? 'success' : 'tap');
      if (e.type === 'bossdown' || e.combo >= 3) {
        this.slowT = e.type === 'bossdown' ? 0.5 : 0.16;
        this.slowK = e.type === 'bossdown' ? 0.25 : 0.45;
      }
      this.mark('cut', e.kind, e.combo);
    } else if (e.type === 'clang') {
      this.sfx.clang();
      this.burst(e.x, e.y, '#dfe9f5', 8);
      this.floats.push({ x: e.x, y: e.y - 40, text: 'BONK', life: 0.6, max: 0.6, color: '#dfe9f5', size: 34 });
      this.mark('clang');
    } else if (e.type === 'catch') {
      this.sfx.catchIt();
      this.floats.push({ x: e.x, y: e.y - 20, text: t(this.lang, 'caught') + ' +' + e.pts, life: 1.0, max: 1.0, color: '#7ef0ff', size: 40 });
      this.burst(e.x, e.y, '#7ef0ff', 16);
      this.mark('catch', e.pts);
    } else if (e.type === 'hurt') {
      this.sfx.hurt();
      this.shake = 22;
      this.flash = 0.7;
      this.burst(e.x, e.y, '#ff5f4d', 22);
      this.floats.push({ x: e.x, y: e.y - 30, text: t(this.lang, 'ouch'), life: 0.8, max: 0.8, color: '#ff5f4d', size: 54 });
      if (this.haptic) this.lib.haptics.play('error');
      this.slowT = 0.22;
      this.slowK = 0.4;
      this.mark('hurt', e.kind);
    } else if (e.type === 'dive') {
      this.sfx.dive();
      this.ring(e.x, e.y, '#ff6a5a');
    } else if (e.type === 'clear') {
      this.sfx.placeClear();
      this.card = { kind: 'clear', place: e.place, t: 0 };
      this.burst(360, 380, '#ffd166', 40);
      if (this.haptic) this.lib.haptics.play('success');
      this.mark('clear', e.place);
    } else if (e.type === 'place') {
      this.card = { kind: 'place', place: e.place, t: 0, lap: e.lap };
      this.mark('place', e.place, e.lap);
    } else if (e.type === 'over') {
      this.sfx.over();
      this.overAt = this.t + 0.9;
      this.mark('over');
    } else if (e.type === 'escape') {
      this.sfx.escape();
    } else if (e.type === 'newfoe') {
      this.mark('newfoe', e.kind);
    }
  }

  mark(e, a, b) {
    this.log.push({ t: Math.round(this.t * 100) / 100, e, a: a === undefined ? '' : a, b: b === undefined ? '' : b });
    if (this.log.length > 800) this.log.splice(0, 200);
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(90, 520);
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.7), max: 0.7,
        size: rand(3, 9), color, g: 520, rot: rand(0, 6), spin: rand(-9, 9), kind: 'spark',
      });
    }
  }

  ring(x, y, color) {
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 12, color, kind: 'ring' });
  }

  // ---------- drawing ----------
}

export function createApp(lib, mode) {
  return new App(lib, mode);
}
