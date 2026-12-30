// Ties the rules, the picture, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { makeStore, STORES, COUNT, rngFor } from './places.js';
import { Progress, dayNumber } from './progress.js';
import { Stage } from './render.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { TROLLEYS, trolleyById, drawTrolley } from './trolleys.js';
import { UI } from './ui.js';
import { say, storeName, comma, itemName, UPGRADES, upgName } from './words.js';
import { drawItem } from './items.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const FIRST_SEED = 20261230;

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig || {};
    this.tun = this.config.tuning || {};
    this.progress = new Progress();
    this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.ui.defs = STORES;
    this.stage = new Stage(document.getElementById('view'));
    this.sound = new Sound(this.tun.music);
    this.input = new Input(document.getElementById('view'), { down: () => this.onDown(), up: () => this.onUp() });
    this.state = 'load';
    this.pending = null; this.panelFrom = 'home'; this.offer = [];
    this.met = { steer: false };
    this.frame = this.frame.bind(this);
    this.last = performance.now();
    this.slow = 0;
  }

  get data() { return this.progress.data; }

  async start() {
    const fonts = Promise.race([document.fonts && document.fonts.load ? document.fonts.load("20px 'Titan One'") : Promise.resolve(), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
    await Promise.all([fonts, this.progress.load()]);
    if (this.gone) return;
    if (this.mode === 'edit') { this.state = 'edit'; this.editor = new Editor(this); this.hideWait(); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); return; }
    const m = window.lib.getAsset && window.lib.getAsset('music_main');
    if (m && m.url) this.sound.loadMusic(m.url);
    this.applySet();
    this.hideWait();
    if (!this.data.seen) { this.data.seen = true; this.data.store = 0; this.progress.save(); this.enter(0, { first: true }); }
    else this.home();
    this.vis = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.stop(); } else this.applySet(); };
    document.addEventListener('visibilitychange', this.vis);
    this.esc = (e) => {
      if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); }
    };
    window.addEventListener('keydown', this.esc);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  hideWait() { const w = document.getElementById('wait'); if (w) w.className = ''; }
  applySet() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit' && window.lib.haptics && window.lib.haptics.play) window.lib.haptics.play(e); }

  // ---------- screens
  home() {
    this.state = 'home'; this.pending = null; this.input.clear(); this.sound.skid(0);
    const d = this.data;
    this.ui.lap = 1; this.ui.stars = this.progress.starsTotal; this.ui.defs = STORES; this.ui.def = STORES[d.store % COUNT];
    this.ui.clearAll(); this.ui.home(d);
    // a static pretty store behind the home panel
    this.enterScene(0, { preview: true });
  }
  enterScene(n, opts) {
    opts = opts || {};
    const idx = n % COUNT;
    let seed;
    if (opts.daily) seed = this.day * 7919 + 13;
    else if (n === 0) seed = FIRST_SEED;
    else if (opts.preview) seed = 777 + idx * 31;
    else seed = (Math.random() * 1e9) | 0;
    const extra = (this.config.extra && this.config.extra[String(idx)]) || [];
    const map = makeStore(n, extra, seed, opts.mod);
    const sim = new Sim({ n, daily: !!opts.daily, mod: opts.mod || null, map, veh: trolleyById(this.data.pick), up: this.data.up, tuning: this.tun, on: (t, d) => this.happen(t, d, sim) });
    this.n = n; this.daily = !!opts.daily; this.mod = opts.mod || null; this.map = map;
    this.sim = sim; this.stage.enter(sim);
    return sim;
  }
  enter(n, opts) {
    opts = opts || {};
    this.panelFrom = 'home';
    const sim = this.enterScene(n, opts);
    this.state = 'play'; this.resultShown = false; this.clearedShown = false; this.bestBroken = false; this.slow = 0; this.unlocked = null; this.pending = null;
    this.ui.clearAll(); this.ui.clearPanel();
    this.ui.lap = Math.floor(n / COUNT) + 1;
    this.ui.hud(sim, n, 0, 0);
    this.ui.say(storeName(sim.map.def) + (sim.daily ? '<small> ' + say('daily') + '</small>' : ''), 1250, 'store');
    if (!this.met.steer) {
      this.ui.tip(say('steer'));
      const d = this.data; if (sim.items.length) { /* first item shown by arrows */ }
    }
    this.sound.start();
    if (this.sound.on) this.sound.tap();
  }
  enterDaily() {
    const day = dayNumber(); this.day = day;
    const n = day % COUNT;
    const mod = day % 2 === 0 ? 'slick' : 'fast';
    this.enter(n, { daily: true, mod });
  }

  onDown() {
    this.sound.start();
    if (this.state === 'home') { /* home panel covers canvas; nothing */ }
    if (this.state === 'play' && !this.met.steer) {
      // first drag: the guide goes away once the thumb actually moves
    }
  }
  onUp() { if (this.sound.skid) this.sound.skid(0); }

  // ---------- what each event looks, sounds and feels like
  happen(type, d, sim) {
    if (type === 'pick') {
      this.sound.pick(d.combo); this.buzz('tap');
      this.ui.hudPick(d.i);
      const [sx, sy] = this.toScreen(d.x, d.y);
      this.ui.pop('+' + d.pts + (d.combo > 1 ? ' <small>x' + d.combo + '</small>' : ''), sx, sy - 26, d.combo >= 3 ? 'gold' : '');
      if (d.combo === 3) this.ui.say(say('combo') + ' x3!', 700, 'gold sm');
    } else if (type === 'bump') {
      this.sound.bump(d.s); this.buzz(d.s > 0.55 ? 'thud' : 'tap');
      if (d.s > 0.75) { const [sx, sy] = this.toScreen(d.x, d.y); this.ui.pop('OOF!', sx, sy - 20, 'red'); }
    } else if (type === 'listDone') {
      this.sound.listDone(); this.buzz('success'); this.ui.say(say('listDone'), 1500, 'gold');
    } else if (type === 'turbo') {
      this.sound.turbo(); this.buzz('success'); this.ui.say(say('turbo'), 900, 'blue');
    } else if (type === 'cleared') {
      this.onCleared(d, sim);
    } else if (type === 'tip') {
      this.sound.tip(); this.buzz('error'); this.sound.skid(0); this.slow = 0.5;
    }
  }

  onCleared(d, sim) {
    const data = this.data, n = this.n;
    this.state = 'clearing'; this.pending = { kind: 'cleared', t: 0.75, d };
    const prevBest = data.best;
    data.streak += sim.score;
    if (data.streak > data.best) data.best = data.streak;
    this.bestBroken = data.streak > prevBest && data.streak > 0;
    if (this.daily) { data.dailyBest = Math.max(data.dailyBest, data.streak); }
    else {
      data.store = Math.max(data.store, n + 1);
      data.stars[n] = Math.max(data.stars[n] || 0, d.stars);
      data.fails = 0;
      // newly unlocked trolleys
      let unlocked = null; const total = this.progress.starsTotal;
      for (const tr of TROLLEYS) if (total >= tr.need && data.trolleys.indexOf(tr.id) < 0) { data.trolleys.push(tr.id); unlocked = tr; }
      this.unlocked = unlocked;
    }
    if (this.bestBroken && data.best > 0) this.submit(data.best);
    this.progress.save();
    this.sound.cash();
    // which upgrades are on offer
    const pool = UPGRADES.filter((u) => (data.up[u.id] || 0) < 3).map((u) => u.id);
    const rng = rngFor(((n + 1) * 9973 + Math.floor(data.streak)) | 0);
    this.offer = [];
    while (this.offer.length < 3 && pool.length) { const k = Math.floor(rng() * pool.length); this.offer.push(pool.splice(k, 1)[0]); }
  }

  showCleared(d) {
    if (this.clearedShown) return; this.clearedShown = true;
    this.state = 'cleared';
    this.ui.cleared({ stars: d.stars, score: this.sim.score, clean: d.clean, fast: d.fast, offer: this.offer, up: this.data.up, nextDef: STORES[(this.n + 1) % COUNT] });
    if (d.stars === 3) this.sound.win();
    if (this.unlocked) { this.ui.say(this.unlockedName(this.unlocked) + '!', 1600, 'gold'); }
    this.ui.tip('');
  }
  unlockedName(tr) { return (document.documentElement.lang === 'id' ? tr.idn : tr.en).toUpperCase(); }

  showTipped() {
    if (this.resultShown) return; this.resultShown = true;
    const data = this.data;
    const streak = data.streak;
    this.lastStreak = streak;
    this.state = 'tipped';
    if (streak > 0) this.submit(streak);
    data.streak = 0; data.fails = (data.fails || 0) + 1;
    this.progress.save();
    this.ui.tipped({ streak, best: data.best, record: this.bestBroken && streak > 0, pick: data.pick });
    this.ui.tip('');
  }

  submit(score) {
    try { Promise.resolve(window.lib.addPlayerScoreToLeaderboard(score)).catch(() => {}); } catch (e) { /* ignore */ }
  }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause'; this.panelFrom = 'pause'; this.input.clear(); this.sound.skid(0);
    this.ui.pause(this.data.set);
  }

  // ---------- buttons
  act(a, of) {
    this.sound.tap(); this.buzz('tick');
    const data = this.data, ui = this.ui;
    if (a === 'pause') { this.pause(); return; }
    if (a === 'resume') { ui.clearPanel(); if (this.sim && this.sim.state !== 'tipped') { this.state = 'play'; ui.say('', 1); } else this.home(); return; }
    if (a === 'flip') { data.set[of] = !data.set[of]; this.applySet(); this.progress.save(); ui.pause(data.set, this.state === 'menu'); return; }
    if (a === 'home') { this.progress.save(); this.home(); return; }
    if (a === 'play') { this.enter(data.store); return; }
    if (a === 'again') { this.sound.start(); if (this.daily) this.enterDaily(); else this.enter(this.n); return; }
    if (a === 'next') { this.enter(this.n + 1); return; }
    if (a === 'pick') {
      if (this.offer.indexOf(of) < 0) return;
      data.up[of] = (data.up[of] || 0) + 1; this.buzz('success'); this.sound.win();
      this.progress.save();
      if (this.daily) this.home(); else this.enter(this.n + 1);
      return;
    }
    if (a === 'go') { this.enter(Number(of)); return; }
    if (a === 'daily') { this.enterDaily(); return; }
    if (a === 'trolleys') { this.panelFrom = 'home'; this.state = 'menu'; ui.trolleys(data, this.progress.starsTotal); return; }
    if (a === 'stores') { this.panelFrom = 'home'; this.state = 'menu'; ui.stores(data.store, data.stars); return; }
    if (a === 'settings') { this.panelFrom = 'home'; this.state = 'menu'; ui.pause(data.set, true); return; }
    if (a === 'board') { this.panelFrom = 'home'; this.state = 'menu'; ui.board(null, null, data.best); this.fetchBoard(); return; }
    if (a === 'back') {
      if (this.panelFrom === 'pause') { this.pause(); } else { this.state = 'home'; ui.home(data); }
      return;
    }
    if (a === 'wear') { if (data.trolleys.indexOf(of) >= 0) { data.pick = of; this.progress.save(); ui.trolleys(data, this.progress.starsTotal); } return; }
    if (a === 'share') { this.share(); return; }
  }
  async fetchBoard() {
    const panel = this.ui.panelEl.firstChild && this.ui.panelEl.querySelector('.listp');
    let r = null;
    try { r = await window.lib.getTopNEntriesFromLeaderboard(10); } catch (e) { window.lib.log('board not read: ' + (e && e.message)); }
    if (this.state === 'menu' && this.ui.panelEl.querySelector('.listp') === panel) this.ui.board((r && r.entries) || [], r && r.userRank, this.data.best);
  }

  toScreen(wx, wy) { const m = this.map; return [wx * m.scale, m.offY + wy * m.scale]; }

  // ---------- the loop
  frame(now) {
    if (this.gone) return;
    this.raf = requestAnimationFrame(this.frame);
    const raw = Math.min(0.11, Math.max(0, (now - this.last) / 1000)); this.last = now;
    this.tick(raw);
  }
  tick(dt) {
    if (this.editor) { this.editor.tick(dt); return; }
    const { sim, stage, ui, input, sound } = this;
    if (this.state === 'play' || this.state === 'clearing') {
      let k = 1;
      if (sim.state === 'tipping') { this.slow = Math.max(0, this.slow - dt); k = 0.45; }
      const inp = sim.state === 'play' ? input.read() : { steer: 0, thr: 0 };
      if (this.state === 'play' && sim.state === 'play') {
        if (!this.met.steer && (Math.abs(inp.steer) > 0.35 || Math.abs(inp.thr) > 0.3)) { this.met.steer = true; ui.tip(''); }
        // skid and squeak
        const slide = Math.abs(sim.T.vl);
        sound.skid(slide > 80 && sim.T.sp > 170 ? clamp((slide - 60) / 180, 0, 1.6) : 0);
        if (Math.abs(sim.T.steer) > 0.55 && sim.T.sp > 170) sound.squeak(Math.abs(sim.T.steer));
        else if (sim.slideT > 0.1) sound.squeak(0.8);
      } else sound.skid(0);
      const st = dt * k;
      const steps = Math.max(1, Math.ceil(st / 0.017));
      for (let i = 0; i < steps; i++) sim.step(st / steps, inp);
      if (sim.state === 'tipped' && this.state === 'play' && !this.resultShown) this.showTipped();
      if (this.pending && this.pending.kind === 'cleared' && this.state === 'clearing') {
        this.pending.t -= dt;
        if (this.pending.t <= 0) { const pd = this.pending.d; this.pending = null; this.showCleared(pd); }
      }
      ui.hudTick(sim, this.state === 'clearing' ? this.data.streak + sim.score : this.data.streak + sim.score);
      stage.draw(st, {});
    } else {
      sound.skid(0);
      if (sim) stage.draw(dt * 0.4, {});
    }
  }

  // ---------- sharing a flip as a picture (the bottom stays clear for the PLAY button)
  share() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
    const x = c.getContext('2d');
    const def = this.map ? this.map.def : STORES[0];
    const veh = trolleyById(this.data.pick);
    x.fillStyle = def.wall; x.fillRect(0, 0, 720, 1080);
    // tiled floor
    for (let yy = 0; yy < 1080; yy += 90) for (let xx = 0; xx < 720; xx += 90) { x.fillStyle = ((xx / 90 + yy / 90) % 2 === 0) ? def.floor[0] : def.floor[1]; x.fillRect(xx, yy, 90, 90); }
    x.fillStyle = 'rgba(28,20,40,.35)'; x.fillRect(0, 0, 720, 1080);
    x.textAlign = 'center'; x.lineJoin = 'round';
    const line = (s, size, y, color, max) => {
      max = max || 640;
      do { x.font = size + "px 'Titan One', sans-serif"; size -= 2; } while (x.measureText(s).width > max && size > 20);
      x.lineWidth = size * 0.2; x.strokeStyle = '#2a1a30'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y);
    };
    line(say('tipped'), 92, 120, '#ffd23a', 660);
    // floor patch
    x.fillStyle = def.floor[1]; x.beginPath(); x.ellipse(360, 420, 250, 190, 0, 0, 6.2832); x.fill();
    x.strokeStyle = '#2a1a30'; x.lineWidth = 8; x.stroke();
    // trolley tipped over with eyes
    x.save(); x.translate(360, 420); x.scale(4.6, 4.6); x.rotate(1.1); drawTrolley(x, veh, { steer: 0.6, vl: 200, sp: 400, t: 1.3, boost: false, tip: 0.78, cargo: [], wob: 0 }); x.restore();
    // a few flying groceries
    const keys = ['milk', 'apple', 'soda', 'fish', 'bread', 'duck'];
    const pos = [[150, 270, 22], [575, 300, 20], [130, 560, 18], [600, 560, 22], [230, 640, 18], [500, 210, 16]];
    for (let i = 0; i < pos.length; i++) drawItem(x, keys[i], pos[i][0], pos[i][1], pos[i][2], (i - 2) * 0.4);
    line(say('streak'), 34, 700, '#fff4e0');
    line(comma(this.lastStreak || 0), 124, 792, '#ffd23a');
    line(storeName(def), 46, 862, '#fff4e0');
    try {
      Promise.resolve(window.lib.share && window.lib.share({
        image: c,
        title: say('shareTitle', { s: storeName(def) }).slice(0, 48),
        description: say('shareDesc'),
        text: say('shareText', { n: comma(this.lastStreak || 0) }).slice(0, 140),
      })).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  stop() {
    this.gone = true; cancelAnimationFrame(this.raf);
    this.input.stop(); this.input.clear(); this.ui.stop(); this.sound.stop(); if (this.editor) this.editor.close();
    document.removeEventListener('visibilitychange', this.vis); window.removeEventListener('keydown', this.esc);
    if (window.lib.haptics && window.lib.haptics.stop) window.lib.haptics.stop();
  }
}
