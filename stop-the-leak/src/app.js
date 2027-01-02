// Stop the Leak! — state machine, input, effects and drawing.
import { Sim } from './sim.js';
import { TOOLS, VESSELS, vesselAt, vesselLabel, KINDS } from './data.js';
import * as art from './art.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { say, fmt, getLang } from './words.js';
import { Editor } from './editor.js';

const W = 720, H = 1280;
const FONT = '"Titan One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

function dayKey() {
  const d = new Date();
  const p = (n) => (n < 10 ? '0' + n : '' + n);
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
export function dailyIndex() {
  const k = dayKey();
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return h % VESSELS.length;
}

export class App {
  constructor(mode) {
    this.mode = mode || 'play';
    this.state = 'title';
    this.sim = null;
    this.t = 0;
    this.fx = [];
    this.texts = [];
    this.shake = 0;
    this.flash = 0;
    this.tut = 0;
    this.hintDone = false;
    this.last = 0;
    this.raf = 0;
    this.running = false;
  }

  async init() {
    this.canvas = document.getElementById('view');
    this.ctx = this.canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.dpr = dpr;
    this.canvas.width = W * dpr; this.canvas.height = H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ui = new UI(document.getElementById('ui'), (act, el) => this.onAction(act, el));
    this.sound = new Sound();
    this.save = { v: 1, best: 0, furthest: 0, runs: 0, set: { sound: true }, day: { d: '', best: 0 } };
    this.dailyIdx = dailyIndex();
    this.edit = Object.assign({ vessel: 1, dx: 0, dy: 0 }, (window.gameConfig && window.gameConfig.edit) || {});
    await this.loadSave();
    this.sound.on = this.save.set.sound !== false;
    this.sound.setOn(this.sound.on);
    this.ui.setSound(this.sound.on);
    this.bindInput();
    if (this.mode === 'edit') {
      this.editor = new Editor(this);
      this.state = 'edit';
      this.editor.open();
    } else {
      this.toTitle();
    }
    this.running = true;
    this.last = performance.now();
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.1, Math.max(0, (ts - this.last) / 1000));
      this.last = ts;
      this.frame(dt, ts / 1000);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); this.unbindInput(); }

  async loadSave() {
    try {
      if (window.lib && window.lib.getUserGameState) {
        const r = await window.lib.getUserGameState();
        if (r && r.state && typeof r.state === 'object') {
          const s = r.state;
          this.save.best = Number(s.best) || 0;
          this.save.furthest = Math.max(0, Math.min(Number(s.furthest) || 0, 999));
          this.save.runs = Number(s.runs) || 0;
          this.save.set = Object.assign({ sound: true }, s.set || {});
          this.save.day = Object.assign({ d: '', best: 0 }, s.day || {});
        }
      }
    } catch (e) { /* a fresh player */ }
  }

  persist() {
    try {
      if (window.lib && window.lib.saveUserGameState) {
        window.lib.saveUserGameState({
          v: 1, best: Math.round(this.save.best), furthest: this.save.furthest, runs: this.save.runs,
          set: this.save.set, day: this.save.day,
        });
      }
    } catch (e) { /* ignore */ }
  }

  toolsMap() {
    const m = {};
    for (const t of TOOLS) if (this.save.furthest >= t.at) m[t.key] = true;
    return m;
  }

  startVessel() {
    return Math.max(0, this.save.furthest - 1);
  }

  /* ---------------------------------------------------------------- input */
  bindInput() {
    this.handlers = [];
    const cv = this.canvas;
    const pos = (ev) => {
      const r = cv.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
    };
    const down = (ev) => {
      this.sound.unlock();
      if (this.state !== 'play' || !this.sim) return;
      if (this.sim.state === 'card' || this.sim.state === 'clear') { this.sim.skipCard(); return; }
      const p = pos(ev);
      this.sim.pointerDown(p.x, p.y);
      this.fingerOn = true;
      ev.preventDefault();
    };
    const move = (ev) => {
      if (this.state !== 'play' || !this.sim) return;
      const p = pos(ev);
      this.sim.pointerMove(p.x, p.y);
      ev.preventDefault();
    };
    const up = (ev) => {
      if (!this.sim) return;
      this.sim.pointerUp();
      this.fingerOn = false;
    };
    const key = (ev) => {
      if (ev.code === 'Space' || ev.key === ' ') {
        ev.preventDefault();
        if (this.state === 'play' && this.sim) { this.sim.pointerDown(360, 660); this.fingerOn = true; }
      }
    };
    const keyup = (ev) => {
      if (ev.code === 'Space' || ev.key === ' ') { if (this.sim) this.sim.pointerUp(); this.fingerOn = false; }
    };
    const add = (el, type, fn) => { el.addEventListener(type, fn, { passive: false }); this.handlers.push([el, type, fn]); };
    add(cv, 'pointerdown', down);
    add(cv, 'pointermove', move);
    add(window, 'pointerup', up);
    add(window, 'pointercancel', up);
    add(window, 'keydown', key);
    add(window, 'keyup', keyup);
  }
  unbindInput() { if (this.handlers) for (const [el, t, fn] of this.handlers) el.removeEventListener(t, fn); this.handlers = []; }

  onAction(act) {
    this.sound.unlock();
    this.sound.click();
    switch (act) {
      case 'play': this.startRun(); break;
      case 'pause': this.pause(); break;
      case 'resume': this.resume(); break;
      case 'restart': this.ui.show('pause', false); this.startRun(); break;
      case 'menu': this.ui.show('pause', false); this.ui.show('over', false); this.toTitle(); break;
      case 'sound': this.toggleSound(); break;
      case 'share': this.share(); break;
      case 'board': this.openBoard(); break;
      case 'closeboard': this.ui.show('board', false); break;
      case 'tools': this.ui.tools(this.save); break;
      case 'closetools': this.ui.show('tools', false); break;
    }
  }

  toggleSound() {
    const on = !this.sound.on;
    this.save.set.sound = on;
    this.sound.setOn(on);
    this.ui.setSound(on);
    this.persist();
  }

  toTitle() {
    this.state = 'title';
    this.sim = null;
    this.fingerOn = false;
    this.ui.hud({ on: false });
    this.ui.show('over', false); this.ui.show('pause', false);
    this.ui.title({
      best: this.save.best,
      dailyName: vesselLabel(this.dailyIdx, getLang()),
      startName: vesselLabel(this.startVessel(), getLang()),
    });
    this.sound.setHiss(0);
  }

  startRun() {
    this.ui.show('title', false); this.ui.show('over', false); this.ui.show('pause', false);
    this.ui.show('board', false); this.ui.show('tools', false);
    const tune = (window.gameConfig && window.gameConfig.tuning) || {};
    this.sim = new Sim({
      lang: getLang(),
      tools: this.toolsMap(),
      startVessel: this.startVessel(),
      tune: { pressure: Number(tune.pressure) || 1, speed: Number(tune.speed) || 1 },
    });
    this.sim.dailyDouble = (this.sim.vesselIndex % VESSELS.length) === this.dailyIdx;
    this.runBest = 0;
    this.state = 'play';
    this.fx = []; this.texts = [];
    this.shake = 0; this.flash = 0;
    this.tut = this.save.runs === 0 ? 0 : 99;
    this.save.runs += 1;
    this.persist();
    this.sound.unlock();
    this.sound.splash();
    this.hudTick();
  }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'paused';
    this.ui.pause();
    this.sound.setHiss(0);
  }
  resume() {
    this.ui.show('pause', false);
    this.state = 'play';
    this.last = performance.now();
  }

  hudTick() {
    const s = this.sim;
    if (!s) return;
    this.ui.hud({ on: true, hearts: s.hearts, maxHearts: s.maxHearts, score: s.score, vesselName: vesselLabel(s.vesselIndex, getLang()), total: s.total, done: s.done });
  }

  /* ---------------------------------------------------------------- events */
  events() {
    const s = this.sim;
    for (const e of s.events) {
      switch (e.type) {
        case 'plug': {
          this.sound.plug(e.combo);
          this.buzz('light');
          const l = e.leak;
          this.texts.push({ x: l.x, y: l.y - 30, vy: -70, life: 0.9, max: 0.9, text: '+' + fmt(e.gain), color: '#ffe14d', size: 46 });
          if (e.combo >= 3) this.texts.push({ x: l.x, y: l.y - 84, vy: -50, life: 0.8, max: 0.8, text: say('combo') + ' x' + e.combo, color: '#fff', size: 30 });
          this.burstFx(l.x, l.y, 14, '#bfefff', 1.1);
          this.shake = Math.max(this.shake, 5);
          this.tut = 99;
          this.hudTick();
          break;
        }
        case 'step': {
          this.sound.step();
          this.buzz('light');
          this.texts.push({ x: e.leak.x, y: e.leak.y - 30, vy: -60, life: 0.7, max: 0.7, text: '+' + fmt(e.gain), color: '#fff', size: 36 });
          this.burstFx(e.leak.x, e.leak.y, 7, '#bfefff', 0.8);
          this.hudTick();
          break;
        }
        case 'slip': this.sound.slip(); break;
        case 'critter': this.sound.squeak(); if ((this.save.set.tapHint || 0) < 4) { this.save.set.tapHint = (this.save.set.tapHint || 0) + 1; e.c.hint = 2.6; } break;
        case 'bonk': {
          this.sound.bonk();
          this.texts.push({ x: e.x, y: e.y - 30, vy: -60, life: 0.6, max: 0.6, text: '+' + fmt(e.gain), color: '#fff', size: 32 });
          this.burstFx(e.x, e.y, 8, '#ffd23a', 0.9);
          this.hudTick();
          break;
        }
        case 'burst': {
          this.sound.burst();
          this.buzz('heavy');
          this.shake = 26; this.flash = 1;
          this.texts.push({ x: 360, y: 470, vy: 0, life: 1.0, max: 1.0, text: say('burst'), color: '#ff6b7a', size: 116 });
          for (const l of e.leaks) this.burstFx(l.x, l.y, 26, '#9fe9ff', 1.6);
          this.hudTick();
          break;
        }
        case 'clear': {
          this.sound.clear();
          this.buzz('medium');
          this.hudTick();
          break;
        }
        case 'vessel': {
          this.save.furthest = Math.max(this.save.furthest, s.vesselIndex);
          const before = this.save.furthest;
          const t = TOOLS.find((x) => x.at === s.vesselIndex);
          if (t) {
            this.sound.tool();
            this.texts.push({ x: 360, y: 300, vy: -30, life: 1.8, max: 1.8, text: say('newTool') + ' ' + (say('toolName')[t.key] || t.en), color: '#7dffb0', size: 40 });
          }
          s.dailyDouble = (s.vesselIndex % VESSELS.length) === this.dailyIdx;
          this.persist();
          this.hudTick();
          void before;
          break;
        }
        case 'over': this.onOver(); break;
      }
    }
    s.events.length = 0;
  }

  onOver() {
    const s = this.sim;
    this.state = 'over';
    this.save.furthest = Math.max(this.save.furthest, s.vesselIndex);
    const score = Math.round(s.score);
    const newBest = score > this.save.best;
    if (newBest) this.save.best = score;
    if (this.save.day.d !== dayKey()) this.save.day = { d: dayKey(), best: 0 };
    this.save.day.best = Math.max(this.save.day.best || 0, score);
    this.persist();
    this.sound.setHiss(0);
    this.sound.over();
    try {
      if (window.lib && window.lib.addPlayerScoreToLeaderboard) window.lib.addPlayerScoreToLeaderboard(Math.round(this.save.best));
    } catch (e) { /* ignore */ }
    this.ui.hud({ on: false });
    this.ui.over({
      score, best: Math.round(this.save.best), newBest,
      vesselName: vesselLabel(s.vesselIndex, getLang()),
      startName: vesselLabel(this.startVessel(), getLang()),
    });
  }

  buzz(kind) {
    try {
      if (!window.lib || !window.lib.haptics || !window.lib.haptics.play) return;
      const map = { light: 'light', medium: 'medium', heavy: 'heavy' };
      window.lib.haptics.play(map[kind] || 'light');
    } catch (e) { /* ignore */ }
  }

  async openBoard() {
    let entries = [], myRank = null;
    try {
      if (window.lib && window.lib.getTopNEntriesFromLeaderboard) {
        const r = await window.lib.getTopNEntriesFromLeaderboard(8);
        entries = (r && r.entries ? r.entries : []).map((e) => ({ name: (e.username || '???').slice(0, 12), score: e.score }));
        myRank = r && r.userRank ? r.userRank : null;
      }
    } catch (e) { /* ignore */ }
    this.ui.board(entries, myRank);
  }

  burstFx(x, y, n, color, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832;
      const sp = (180 + Math.random() * 420) * (power || 1);
      this.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, life: 0.5 + Math.random() * 0.5, max: 1, r: 6 + Math.random() * 12, color });
    }
  }

  /* ---------------------------------------------------------------- frame */
  frame(dt, t) {
    this.t = t;
    const s = this.sim;
    if (this.state === 'play' && s) {
      s.update(dt);
      this.events();
      // hiss follows the number of live leaks
      let live = 0;
      for (const l of s.leaks) if (!l.sealed) live++;
      this.sound.setHiss(Math.min(1, live * 0.26) * (0.4 + s.pressure / 160));
      if (this.tut < 90) this.tut += dt;
      if (s.state === 'card' && s.stateT < 0.1 && s.vesselIndex > 0) this.ui.hud({ on: true, hearts: s.hearts, maxHearts: s.maxHearts, score: s.score, vesselName: vesselLabel(s.vesselIndex, getLang()), total: 0, done: 0 });
      else this.hudTick();
    }
    this.shake = Math.max(0, this.shake - dt * 60);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt;
      if (p.life <= 0) this.fx.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const p = this.texts[i];
      p.life -= dt; p.y += p.vy * dt;
      if (p.life <= 0) this.texts.splice(i, 1);
    }
    if (this.state === 'edit') { this.editor.frame(dt, t); }
    this.draw(t, dt);
  }

  draw(t, dt) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const s = this.sim;
    const ex = this.state === 'edit' ? this.edit.dx : 0;
    const ey = this.state === 'edit' ? this.edit.dy : 0;
    if (!s || this.state === 'title' || this.state === 'edit') {
      this.drawDemo(ctx, t);
      return;
    }
    let p01 = s.pressure / 100;
    // shake
    const sx = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    ctx.save();
    ctx.translate(sx + ex, sy + ey);
    let mood = 'calm';
    if (s.state === 'over') mood = 'dizzy';
    else if (s.state === 'clear') mood = 'happy';
    else if (s.state === 'card') mood = 'calm';
    else if (p01 > 0.62) mood = 'scared';
    else if (p01 > 0.34) mood = 'worried';
    if (s.state === 'play' && s.events.length === 0 && this.heldRecently > 0 && mood === 'calm') mood = 'happy';
    const look = this.sim.finger.down ? { x: s.finger.x, y: s.finger.y } : { x: 360, y: 640 };
    const artKey = s.v.art;
    const bob = (artKey === 'boat' || artKey === 'float' || artKey === 'sub' || artKey === 'whale') ? 5 : 0;
    art.drawVesselScene(ctx, artKey, t, { mood, look, bob, shake: 0 });

    // leaks
    for (const l of s.leaks) {
      if (!l.sealed) art.drawLeak(ctx, l, t, 360, 660, l.held);
    }
    // seals
    for (const l of s.leaks) if (l.sealed) art.drawSeal(ctx, l, t);
    // critters
    for (const c of s.critters) {
      art.drawCritter(ctx, c, t);
      if (c.hint > 0) {
        c.hint -= dt;
        const k = (t * 1.4) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - k * 0.7; ctx.strokeStyle = '#fff36b'; ctx.lineWidth = 9;
        art.circle(ctx, c.x, c.y, 52 + k * 26); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.font = '42px ' + FONT; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        ctx.lineWidth = 12; ctx.strokeStyle = '#2a2238'; ctx.strokeText(say('tapIt'), c.x, c.y - 74);
        ctx.fillStyle = '#fff36b'; ctx.fillText(say('tapIt'), c.x, c.y - 74);
        ctx.restore();
      }
    }
    // rings
    for (const l of s.leaks) if (!l.sealed && l.prog > 0.01) art.drawRing(ctx, l, t);
    // held leak marker
    if (s.state === 'play' && s.finger.down) {
      const f = s.finger;
      ctx.save();
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff';
      art.circle(ctx, f.x, f.y, s.grabRadius()); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore();
    }
    // tutorial ring
    if (s.state === 'play' && this.tut < 5 && s.leaks.length) {
      const l = s.leaks.find((x) => !x.sealed);
      if (l) {
        const k = (t * 1.2) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 10;
        art.circle(ctx, l.x, l.y, l.r + 20 + k * 70); ctx.stroke();
        ctx.restore();
        this.hand(ctx, l.x + l.r + 74, l.y + 30 + Math.sin(t * 5) * 10);
        ctx.save();
        ctx.font = '46px ' + FONT; ctx.textAlign = 'center';
        ctx.lineWidth = 12; ctx.strokeStyle = '#2a2238'; ctx.lineJoin = 'round';
        ctx.strokeText(say('holdHint'), 360, 300);
        ctx.fillStyle = '#fff36b'; ctx.fillText(say('holdHint'), 360, 300);
        ctx.restore();
      }
    }
    // particles
    for (const p of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      ctx.fillStyle = p.color;
      art.circle(ctx, p.x, p.y, p.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // popup text
    for (const p of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6));
      ctx.font = p.size + 'px ' + FONT; ctx.textAlign = 'center';
      ctx.lineWidth = 10; ctx.strokeStyle = '#2a2238'; ctx.lineJoin = 'round';
      ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
    ctx.restore();

    // pressure pipe gauge (screen space)
    if (s.state === 'play' || s.state === 'clear') this.gauge(ctx, p01, t);

    // cards
    if (s.state === 'card') this.card(ctx, vesselLabel(s.vesselIndex, getLang()), t, s);
    if (s.state === 'clear') this.clearCard(ctx, s, t);
    if (this.flash > 0) {
      ctx.save(); ctx.globalAlpha = this.flash * 0.55; ctx.fillStyle = '#bfeeff'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }

  hand(ctx, x, y) {
    // a small white glove pointing up, to show the gesture
    ctx.save(); ctx.translate(x, y); ctx.scale(0.82, 0.82);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2238'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    art.rr(ctx, -34, -10, 68, 74, 26); ctx.fill(); ctx.stroke();
    art.rr(ctx, -22, -70, 44, 80, 22); ctx.fill(); ctx.stroke();
    art.rr(ctx, 30, 6, 30, 46, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; art.rr(ctx, -24, -68, 48, 34, 20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, -40); ctx.lineTo(22, -40); ctx.stroke();
    ctx.restore();
  }

  gauge(ctx, p, t) {
    const x = 70, y = 152, w = 580, h = 50;
    ctx.save();
    art.rr(ctx, x, y, w, h, 25); ctx.fillStyle = '#1b2a44'; ctx.fill();
    ctx.strokeStyle = '#2a2238'; ctx.lineWidth = 8; ctx.stroke();
    const fill = Math.max(0.02, p) * (w - 14);
    ctx.save();
    art.rr(ctx, x + 7, y + 7, w - 14, h - 14, 18); ctx.clip();
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#5cff9d'); g.addColorStop(0.55, '#ffe14d'); g.addColorStop(0.8, '#ff9a3a'); g.addColorStop(1, '#ff3b3b');
    ctx.fillStyle = g; ctx.fillRect(x + 7, y + 7, fill, h - 14);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 7, y + 12, fill, 12);
    ctx.restore();
    if (p > 0.62) {
      const k = 0.5 + 0.5 * Math.sin(t * 14);
      ctx.globalAlpha = 0.55 * k + 0.25;
      ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 8;
      art.rr(ctx, x - 4, y - 4, w + 8, h + 8, 28); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = '44px ' + FONT; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = '#2a2238';
      ctx.strokeText('!', x + w - 6, y - 8); ctx.fillStyle = '#ff3b3b'; ctx.fillText('!', x + w - 6, y - 8);
    }
    ctx.restore();
  }

  card(ctx, name, t, s) {
    const k = Math.min(1, s.stateT / 0.25);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1.2 - s.stateT) / 0.2) * 0.85;
    ctx.fillStyle = '#0e1a30'; ctx.fillRect(0, 520, W, 220);
    ctx.globalAlpha = 1;
    ctx.translate(360, 630); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
    const size = name.length > 12 ? 66 : 88;
    ctx.font = size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 22; ctx.strokeStyle = '#2a2238'; ctx.strokeText(name, 0, 0);
    ctx.lineWidth = 10; ctx.strokeText(name, 0, 0);
    const g = ctx.createLinearGradient(0, -70, 0, 30); g.addColorStop(0, '#fff36b'); g.addColorStop(1, '#ffb03a');
    ctx.fillStyle = g; ctx.fillText(name, 0, 0);
    ctx.font = '34px ' + FONT; ctx.lineWidth = 8; ctx.strokeStyle = '#2a2238';
    ctx.strokeText(s.act ? '' : '', 0, 0);
    ctx.restore();
  }

  clearCard(ctx, s, t) {
    const k = Math.min(1, s.stateT / 0.2);
    ctx.save();
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.translate(360, 620); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    ctx.font = '104px ' + FONT;
    ctx.lineWidth = 24; ctx.strokeStyle = '#2a2238'; ctx.strokeText(say('saved'), 0, 0);
    ctx.fillStyle = '#7dffb0'; ctx.fillText(say('saved'), 0, 0);
    ctx.font = '52px ' + FONT; ctx.lineWidth = 14; ctx.strokeStyle = '#2a2238';
    ctx.strokeText('+' + fmt(Math.round(250 * (1 + s.vesselIndex * 0.5) * (s.dailyDouble ? 2 : 1))) + ' L', 0, 70);
    ctx.fillStyle = '#fff36b'; ctx.fillText('+' + fmt(Math.round(250 * (1 + s.vesselIndex * 0.5) * (s.dailyDouble ? 2 : 1))) + ' L', 0, 70);
    ctx.restore();
  }

  // A live little showcase behind the title: the bathtub with three leaks spraying.
  drawDemo(ctx, t) {
    const ev = this.edit || { vessel: 1 };
    const i = this.state === 'edit' ? (this.edit.vessel | 0) : (ev.vessel | 0);
    const v = VESSELS[((i % VESSELS.length) + VESSELS.length) % VESSELS.length];
    const p = 0.5 + Math.sin(t * 0.7) * 0.2;
    ctx.save();
    if (this.state === 'edit') ctx.translate(this.edit.dx || 0, this.edit.dy || 0);
    art.drawVesselScene(ctx, v.art, t, { mood: p > 0.55 ? 'worried' : 'calm', look: { x: 360, y: 640 }, bob: 4, shake: 0 });
    const z = v.zone;
    const pts = [
      { fx: 0.24, fy: 0.3, kind: 'spray', r: 34, wob: 1.2 },
      { fx: 0.74, fy: 0.62, kind: 'geyser', r: 48, wob: 2.4 },
      { fx: 0.5, fy: 0.82, kind: 'drip', r: 26, wob: 3.6 },
    ];
    for (const q of pts) {
      const l = { x: z.x0 + (z.x1 - z.x0) * q.fx, y: z.y0 + (z.y1 - z.y0) * q.fy, r: q.r, kind: q.kind, wob: q.wob, age: 1, prog: 0 };
      art.drawLeak(ctx, l, t, 360, 660, false);
    }
    ctx.restore();
  }

  async share() {
    const s = this.sim;
    if (!s) return;
    const score = Math.round(s.score);
    try {
      const c = document.createElement('canvas');
      c.width = 720; c.height = 1080;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 1080);
      g.addColorStop(0, '#1b6fd0'); g.addColorStop(1, '#0b2e5c');
      x.fillStyle = g; x.fillRect(0, 0, 720, 1080);
      for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.15 + (i % 3) * 0.12) + ')'; art.circle(x, (i * 173) % 720, (i * 97) % 1080, 3 + (i % 4) * 2); x.fill(); }
      x.save(); x.translate(0, 40); x.scale(0.74, 0.74);
      art.drawVesselScene(x, s.v.art, this.t, { mood: 'scared', look: { x: 360, y: 600 }, bob: 0, shake: 0 });
      x.restore();
      x.fillStyle = 'rgba(10,20,40,0.72)'; x.fillRect(0, 0, 720, 150);
      x.fillStyle = 'rgba(10,20,40,0.72)'; x.fillRect(0, 800, 720, 280);
      x.textAlign = 'center'; x.lineJoin = 'round';
      x.font = '64px ' + FONT; x.lineWidth = 16; x.strokeStyle = '#2a2238';
      x.strokeText('STOP THE LEAK!', 360, 96); x.fillStyle = '#fff36b'; x.fillText('STOP THE LEAK!', 360, 96);
      x.font = '150px ' + FONT; x.lineWidth = 26; x.strokeStyle = '#2a2238';
      x.strokeText(fmt(score) + ' L', 360, 930); x.fillStyle = '#7dffb0'; x.fillText(fmt(score) + ' L', 360, 930);
      x.font = '40px ' + FONT; x.lineWidth = 12; x.strokeStyle = '#2a2238';
      const reach = say('reached') + ': ' + vesselLabel(s.vesselIndex, getLang());
      x.strokeText(reach, 360, 1010); x.fillStyle = '#fff'; x.fillText(reach, 360, 1010);
      const text = say('shareText', fmt(score), vesselLabel(s.vesselIndex, getLang()));
      if (window.lib && window.lib.share) {
        window.lib.share({ image: c, title: say('shareTitle'), description: say('shareDesc'), text });
      }
    } catch (e) { /* ignore */ }
  }
}
