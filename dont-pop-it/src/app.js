// Ties the rules, the picture, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { PLACES, THINGS, GUMS, gumById, metres } from './places.js';
import { Progress, dayNumber } from './progress.js';
import { Stage } from './stage.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { say, comma, placeName, gumName } from './words.js';
import { drawBubble, drawThing, rgba } from './art.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig || {};
    this.tun = this.config.tuning || {};
    this.progress = new Progress();
    this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.stage = new Stage(document.getElementById('view'));
    this.sound = new Sound(this.tun.music);
    this.input = new Input(document.getElementById('view'), { down: () => this.onDown(), up: () => this.onUp() });
    this.state = 'load';
    this.met = { hold: false, spike: false, release: false };
    this.slow = 0; this.tipT = 0; this.resultIn = -1; this.daily = null;
    this.frame = this.frame.bind(this);
    this.last = performance.now();
  }

  get data() { return this.progress.data; }

  async start() {
    try {
      const fonts = Promise.race([document.fonts && document.fonts.load ? document.fonts.load("20px 'Titan One'") : Promise.resolve(), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
      await Promise.all([fonts, this.progress.load()]);
      if (this.gone) return;
      this.applySet();
      if (this.mode === 'edit') {
        this.state = 'edit'; this.ui.showHud(false); this.ui.closePanel();
        this.editor = new Editor(this); this.hideWait(); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); return;
      }
      const m = window.lib.getAsset && window.lib.getAsset('music_main');
      if (m && m.url) this.sound.loadMusic(m.url);
      this.hideWait();
      this.enterRun({});
      this.vis = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.stop(); } else if (!this.editor) { this.sound.apply(); if (this.state === 'play') this.sound.playMusic(); } };
      document.addEventListener('visibilitychange', this.vis);
      this.esc = (e) => {
        if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); }
      };
      window.addEventListener('keydown', this.esc);
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } catch (e) { window.lib.log('start failed: ' + (e && e.message)); }
  }
  hideWait() { const w = document.getElementById('wait'); if (w) w.className = ''; }
  applySet() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit' && window.lib.haptics && window.lib.haptics.play) { try { window.lib.haptics.play(e); } catch (err) { /* ignore */ } } }

  // ---------- a run
  enterRun(opts) {
    opts = opts || {};
    this.daily = opts.daily ? { name: say('daily'), grow: 1.12, spd: 1.3, pts: 2 } : null;
    const seed = opts.seed !== undefined ? opts.seed : ((Math.random() * 1e9) | 0);
    this.sim = new Sim({ gum: this.data.pick, tuning: this.tun, cfg: this.config, seed, daily: this.daily, on: (t, d) => this.happen(t, d) });
    this.state = 'play'; this.resultIn = -1; this.slow = 0; this.tipT = 0;
    this.met = { hold: false, spike: false, release: false };
    this.input.clear(); this.stage.parts.length = 0; this.stage.rings.length = 0; this.stage.shake = 0;
    this.ui.closePanel(); this.ui.showHud(true); this.ui.hudInit(this.sim);
    this.ui.tip(say('hold'), 'blow'); this.tipTitle = '';
    this.ui.say(placeName(this.sim.def), 1100, 'pink sm');
    this.sound.start(); this.sound.playMusic();
  }

  onDown() {
    this.sound.start();
    if (this.state === 'play' && this.sim.phase === 'play' && !this.met.hold) { this.met.hold = true; this.ui.tip(say('letgo'), ''); this.tipT = 3.2; }
  }
  onUp() {
    if (this.state === 'play' && this.sim.phase === 'play' && this.met.hold && !this.met.release) { this.met.release = true; }
  }

  // ---------- what each event looks, sounds and feels like
  happen(type, d) {
    const ui = this.ui, stage = this.stage, sim = this.sim, sound = this.sound;
    if (type === 'gulp') {
      sound.gulp(d.combo); this.buzz('tap');
      stage.burst(d.x, d.y, d.gold ? '#ffe14d' : (sim.gum.tint), d.combo > 3 ? 12 : 7, 170);
      ui.pop('+' + comma(d.pts) + (d.combo > 1 ? ' ×' + d.combo : ''), d.x, d.y - 20, d.combo >= 4 ? 'gold' : '');
      if (d.combo === 5) ui.say('COMBO ×5!', 700, 'sm gold');
    } else if (type === 'gold') {
      sound.gold(); this.buzz('success');
      stage.burst(d.x, d.y, '#ffe14d', 22, 320); stage.ring(d.x, d.y, 30, '#ffe14d');
      ui.say(say('x2'), 900, 'gold');
    } else if (type === 'bounce') {
      sound.bounce(); this.buzz({ intensity: 0.3, sharpness: 1 });
    } else if (type === 'pop') {
      sound.pop(); this.buzz('error'); this.slow = 0.24; stage.shake = 26;
      stage.burst(d.x, d.y, sim.gum.tint, 30, 420); stage.ring(d.x, d.y, 40, '#ffffff');
      ui.say(d.why === 'over' ? say('burst') : say('pop'), 800, 'pink');
    } else if (type === 'cleared') {
      this.buzz('success');
      ui.say(placeName(d.def).toUpperCase() + ' ' + say('gulpWorld'), 1250, 'gold sm');
      stage.ring(sim.bx, sim.by, 60, '#ffffff');
      // count it in the save and see if a gum flavour unlocked
      const data = this.data;
      data.cleared += 1;
      const fresh = this.progress.checkUnlocks();
      if (fresh) { this.unlockGum = fresh; }
      this.progress.save();
      this.tipT = Math.min(this.tipT, 0.01);
    } else if (type === 'gulpWorld') {
      sound.gulpWorld(); this.buzz('thud'); stage.burst(sim.bx, sim.by, '#ffffff', 26, 460); stage.shake = 14;
      if (this.unlockGum) { const g = this.unlockGum; this.unlockGum = null; ui.pop(gumName(g) + '!', 360, 300, 'gold'); sound.unlock(); }
    } else if (type === 'place') {
      if (d.p > 0) { ui.say(placeName(d.def), 1000, 'pink sm'); }
    } else if (type === 'over') {
      this.finishRun();
    }
  }

  finishRun() {
    const data = this.data, sim = this.sim;
    this.resultIn = 0.95;
    const prev = data.best;
    data.best = Math.max(data.best, sim.score);
    data.bestD = Math.max(data.bestD, sim.biggest);
    data.swallowed += sim.swallowed; data.runs += 1;
    if (this.daily) { data.day = dayNumber(); data.dailyBest = Math.max(data.dailyBest, sim.score); }
    const rec = sim.score > prev && sim.score > 0;
    this.progress.save();
    if (sim.score > 0 && (rec || (data.best === sim.score))) this.submit(sim.score);
    this.resultInfo = { score: sim.score, metres: Math.max(sim.metres, sim.biggest), best: data.best, record: rec, swallowed: sim.swallowed, cleared: data.cleared, biggest: sim.biggest };
    this.sound.over();
  }
  showResult() {
    this.resultIn = -1;
    this.state = 'over'; this.panelFrom = 'result';
    this.resultInfo.next = this.progress.nextGum();
    this.ui.result(this.resultInfo);
  }
  submit(score) { try { Promise.resolve(window.lib.addPlayerScoreToLeaderboard(score)).catch(() => {}); } catch (e) { /* ignore */ } }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause'; this.panelFrom = 'pause'; this.input.clear(); this.sound.blow(0, false);
    this.ui.pause(this.data.set); this.ui.showTip(false);
  }

  // ---------- buttons
  act(a, of) {
    this.sound.tap(); this.buzz('tick');
    const data = this.data, ui = this.ui;
    if (a === 'pause') { this.pause(); return; }
    if (a === 'resume') { ui.closePanel(); if (this.state === 'pause') { this.state = 'play'; this.sound.start(); this.sound.playMusic(); } return; }
    if (a === 'flip') { data.set[of] = !data.set[of]; this.applySet(); this.progress.save(); ui.pause(data.set); return; }
    if (a === 'home') { this.enterRun({}); return; }
    if (a === 'again') { this.enterRun({}); return; }
    if (a === 'share') { this.share(); return; }
    if (a === 'gums') { this.panelFrom = 'gums'; this.state = 'menu'; ui.showTip(false); ui.gums(data, GUMS); return; }
    if (a === 'wear') { if (data.gums.indexOf(of) >= 0) { data.pick = of; this.progress.save(); ui.gums(data, GUMS); } return; }
    if (a === 'board') { this.panelFrom = 'board'; this.state = 'menu'; ui.showTip(false); ui.board(null, null, data.best); this.fetchBoard(); return; }
    if (a === 'back') {
      if (this.panelFrom === 'gums' || this.panelFrom === 'board') { if (this.resultInfo && this.state !== 'play') { this.state = 'over'; ui.result(this.resultInfo); } else { ui.closePanel(); } }
      return;
    }
    if (a === 'daily') { this.enterRun({ daily: true }); return; }
  }
  async fetchBoard() {
    const panel = this.ui.layer.querySelector('.panel');
    let r = null;
    try { r = await window.lib.getTopNEntriesFromLeaderboard(10); } catch (e) { window.lib.log('board not read: ' + (e && e.message)); }
    if (this.ui.layer.querySelector('.panel') === panel) this.ui.board((r && r.entries) || [], r && r.userRank, this.data.best);
  }

  // ---------- the loop
  frame(now) {
    if (this.gone) return;
    this.raf = requestAnimationFrame(this.frame);
    const raw = Math.min(0.11, Math.max(0, (now - this.last) / 1000)); this.last = now;
    this.tick(raw);
  }
  tick(dt) {
    if (this.editor) { this.editor.tick(dt); return; }
    const { sim, stage, ui, sound, input } = this;
    if (!sim) return;
    if (stage.shake) stage.shake = stage.shake > 0.4 ? stage.shake * 0.84 : 0;
    if (this.state === 'play') {
      const inp = input.read(dt);
      let k = 1;
      if (this.slow > 0) { this.slow -= dt; k = 0.42; }
      const st = dt * k;
      if (sim.phase === 'play') {
        const steps = Math.max(1, Math.ceil(st / 0.017));
        for (let i = 0; i < steps; i++) sim.step(st / steps, inp);
        // the blowing voice follows the bubble
        if (inp.active) sound.blow(clamp(sim.blow, 0, 1), sim.over > 0);
        else sound.blow(0, false);
        if (sim.over > 0) { sound.warn(); }
        if (this.tipT > 0) { this.tipT -= dt; if (this.tipT <= 0) ui.showTip(false); }
        ui.hudTick(sim);
      } else {
        sound.blow(0, false);
        sim.step(dt, null);
        if (sim.phase === 'play') { /* just finished a gulp: fresh place */ ui.hudInit(sim); this.tipT = 0; }
      }
      if (!this.noDraw) stage.draw(sim, st, {});
      if (sim.phase === 'over' && this.resultIn > 0) { this.resultIn -= dt; if (this.resultIn <= 0) this.showResult(); }
    } else {
      sound.blow(0, false);
      if (!this.noDraw) stage.draw(sim, dt * 0.35, { gloom: 0.35 });
    }
  }

  // ---------- the bubble photo you share
  share() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
    const x = c.getContext('2d');
    const sim = this.sim, info = this.resultInfo || { score: sim.score, metres: sim.biggest, swallowed: sim.swallowed };
    const m = metres(info.metres || 0.1);
    const def = sim ? sim.def : PLACES[0];
    const sky = x.createLinearGradient(0, 0, 0, 1080);
    sky.addColorStop(0, def.sky[0]); sky.addColorStop(1, def.sky[1]);
    x.fillStyle = sky; x.fillRect(0, 0, 720, 1080);
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.1 + (i % 3) * 0.06) + ')'; x.beginPath(); x.arc((i * 97 + 50) % 720, (i * 53 + 30) % 900, 8 + (i % 4) * 5, 0, 6.2832); x.fill(); }
    // the bubble with its trophies
    const bx = 360, by = 560, R = 236;
    x.save(); x.beginPath(); x.arc(bx, by, R * 0.99, 0, 6.2832); x.clip();
    const kinds = [];
    if (sim) for (const k of sim.caught) kinds.push(k.kind);
    const pool = def.items.concat(['gold']);
    for (let i = kinds.length - 1; i > 0; i--) { const j = (i * 7 + 3) % (i + 1); const t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    for (let i = 0; kinds.length < 9 && i < 12; i++) kinds.push(pool[(i * 3 + 1) % pool.length]);
    for (let i = 0; i < Math.min(9, kinds.length); i++) {
      const a = (i / 9) * 6.2832 + 0.4, d = i === 0 ? 0 : 0.56;
      const px = bx + Math.cos(a) * R * d, py = by + Math.sin(a) * R * d;
      drawThing(x, kinds[i], px, py, i === 0 ? 84 : 62, a, 1.2, {});
    }
    x.restore();
    drawBubble(x, bx, by, R, { tint: (sim && sim.gum.tint) || '#ff7bb0', rainbow: sim && sim.gum.rainbow, t: 1.1 });
    x.textAlign = 'center'; x.lineJoin = 'round';
    const line = (s, size, y, color, max) => {
      max = max || 640;
      do { x.font = size + "px 'Titan One', sans-serif"; size -= 2; } while (x.measureText(s).width > max && size > 20);
      x.lineWidth = size * 0.2; x.strokeStyle = '#2a1a3a'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y);
    };
    line(say('biggest'), 42, 78, '#ffffff');
    line('Ø ' + m.v + ' ' + m.u, 126, 196, '#ffd23a', 660);
    line(comma(info.score) + ' pts  ·  ' + info.swallowed + ' gulps', 42, 262, '#ffffff', 640);
    line(say('title'), 58, 830, '#fff36a', 660);
    try {
      Promise.resolve(window.lib.share && window.lib.share({
        image: c,
        title: say('shareTitle', (def ? placeName(def) : 'world')).slice(0, 48),
        description: say('shareDesc').slice(0, 120),
        text: say('shareText', m.v + ' ' + m.u, info.swallowed).slice(0, 140),
      })).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  stop() {
    this.gone = true; cancelAnimationFrame(this.raf);
    this.input.stop(); this.ui.stop(); this.sound.stop(); this.progress.flush(); if (this.editor) this.editor.close();
    document.removeEventListener('visibilitychange', this.vis); window.removeEventListener('keydown', this.esc);
    if (window.lib.haptics && window.lib.haptics.stop) { try { window.lib.haptics.stop(); } catch (e) { /* ignore */ } }
  }
}
