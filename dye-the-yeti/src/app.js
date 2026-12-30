// Dye the Yeti! — App: the scene, the rules in motion, the interface and the save.
import { Vat, TUBES, rgbToCss, matchOf, colourDistance, shade, seedOf, mulberry, recipeColour } from './paint.js';
import { STAGES, WISHES_PER_STAGE, stageFor, wishFor, starsFor, pointsFor, dayString, defaultSave, cleanSave, matchOf as matchOfP } from './progress.js';
import { drawPlace } from './places.js';
import { drawYeti, roundRect, star } from './yeti.js';
import { Sound } from './sound.js';
import { WORDS, TUBE_NAMES, pickLang } from './words.js';

const W = 720, H = 1280;
const VAT_R = 204;            // fluid radius
const VAT_RIM = 250;          // outer cauldron radius
const TUBE_IDS = ['red', 'yellow', 'blue', 'white', 'black', 'sparkle'];
const TUBE_RGB = {
  red: [0.9, 0.17, 0.24], yellow: [1.0, 0.85, 0.14], blue: [0.16, 0.4, 0.9],
  white: [0.97, 0.97, 0.95], black: [0.16, 0.14, 0.2], sparkle: [1.0, 0.84, 0.38],
};
const WATER_A = [0.84, 0.92, 0.97], WATER_B = [0.72, 0.86, 0.95];

const $ = (id) => document.getElementById(id);

export class App {
  constructor(mode) {
    this.mode = mode === 'edit' ? 'edit' : 'play';
    this.canvas = $('view');
    this.ctx = this.canvas.getContext('2d');
    this.fluidCv = document.createElement('canvas'); this.fluidCv.width = 64; this.fluidCv.height = 64;
    this.fluidCtx = this.fluidCv.getContext('2d');
    this.fluidImg = this.fluidCtx.createImageData(64, 64);
    this.sound = new Sound();
    this.vat = new Vat();
    this.state = 'load';
    this.t = 0; this.playT = 0; this.last = 0; this.raf = 0;
    this.drops = []; this.parts = []; this.shake = 0; this.flash = 0;
    this.stir = null; this.held = null;
    this.panel = null;
    this.save = defaultSave();
    this.wish = null; this.stage = null;
    this.supply = {}; this.hintUsed = false; this.hintOpen = false;
    this.inDaily = false; this.dailyDate = '';
    this.reveal = null; this.splashT = 0; this.leap = null;
    this.layout = { yetiX: 496, yetiY: 494, vatX: 360, vatY: 796, backdrop: null };
    this.bannerTimer = 0;
    this.rank = null;
    this.editor = null;
    this.bind();
  }

  /* ---------------- language ---------------- */
  get lang() { return pickLang(this.save.lang); }
  say(key, vars) {
    let s = (WORDS[this.lang] && WORDS[this.lang][key]) || WORDS.en[key] || key;
    if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }

  /* ---------------- start ---------------- */
  async boot() {
    const cfg = window.gameConfig || {};
    Object.assign(this.layout, cfg.layout || {});
    if (this.mode === 'edit') { this.startEdit(); this.loop(performance.now()); return; }
    try {
      const res = await window.lib.getUserGameState();
      this.save = cleanSave(res && res.state);
    } catch (e) { this.save = defaultSave(); }
    const today = dayString();
    if (this.save.dailyDate !== today) { this.save.dailyDate = today; this.save.dailyDone = false; }
    this.sound.on = this.save.sound !== false;
    this.sound.musicOn = this.save.music !== false;
    $('wait').className = '';
    this.stage = stageFor(this.save.stage);
    this.startWish({ announce: this.save.plays === 0 });
    this.save.plays = (this.save.plays || 0) + 1;
    this.persist();
    this.loop(performance.now());
  }

  /* ---------------- wishes ---------------- */
  unlockedKinds(stageIndex) {
    return stageIndex >= 2 ? ['red', 'yellow', 'blue', 'white', 'black'] : ['red', 'yellow', 'blue'];
  }

  startWish(opts) {
    opts = opts || {};
    this.panelClose();
    if (!this.inDaily) {
      this.stage = stageFor(this.save.stage);
    }
    if (this.inDaily) {
      this.wish = wishFor(this.save.stage, 0, { daily: true, date: this.save.dailyDate, kinds: this.unlockedKinds(this.save.stage), lang: this.lang });
    } else {
      this.wish = wishFor(this.save.stage, this.save.wish, { lang: this.lang, salt: this.save.lapSalt || 0 });
    }
    this.supply = {};
    for (const id of TUBE_IDS) this.supply[id] = id === 'sparkle' ? 3 : (this.wish.supply || 8);
    this.hintUsed = false; this.hintOpen = false;
    this.vat.clear();
    this.drops = []; this.parts = []; this.shake = 0; this.flash = 0;
    this.reveal = null; this.splashT = 0; this.leap = null;
    this.stir = null; this.held = null; this.stirSeen = false;
    this.playT = 0; this.timeLeft = this.wish.timer ? this.wish.timer * ((window.gameConfig.tuning && window.gameConfig.tuning.timerScale) || 1) : 0;
    this.state = 'play';
    this.failed = null;
    $('top').className = '';
    this.layoutBackdrop = this.stage.place;
    this.setWishUI();
    this.paintTubes();
    this.showBanner();
    this.updateLive(true);
  }

  restartWish() {
    // same wish, fresh vat and paint
    this.supply = {};
    for (const id of TUBE_IDS) this.supply[id] = id === 'sparkle' ? 3 : (this.wish.supply || 8);
    this.vat.clear();
    this.drops = []; this.parts = [];
    this.reveal = null; this.leap = null; this.splashT = 0;
    this.stirSeen = false;
    this.hintUsed = false; this.hintOpen = false;
    this.playT = 0;
    this.timeLeft = this.wish.timer ? this.wish.timer * ((window.gameConfig.tuning && window.gameConfig.tuning.timerScale) || 1) : 0;
    this.state = 'play';
    this.setWishUI();
    this.paintTubes();
    this.updateLive(true);
  }

  showBanner() {
    const st = this.wish ? this.wish.stage : this.stage;
    let line = null;
    if (this.inDaily) line = this.say('daily') + ' ×3';
    else if (st) {
      const names = TUBE_NAMES[this.lang];
      if (st.unlock && st.unlock.length && this.wish.wishIndex === 0) line = this.say('unlocked') + '  ' + st.unlock.map((u) => names[u]).join(' + ');
      else if (st.note && this.wish.wishIndex === 0) line = st.note[this.lang] || st.note.en;
      else if (this.wish.wishIndex === 0) line = st.name[this.lang] || st.name.en;
    }
    const el = $('banner');
    if (!line) { el.className = ''; return; }
    el.textContent = line;
    el.className = '';
    clearTimeout(this.bannerTimer);
    if (st && st.unlock && st.unlock.length && !this.inDaily && this.wish.wishIndex === 0) this.sound.unlock();
    this.pushFloat(360, 250, line, '#ffffff', 32, 2.4);
  }

  /* ---------------- UI: HUD, tubes, reveal ---------------- */
  setWishUI() {
    const w = this.wish;
    $('wishName').textContent = w.name;
    const st = w.stage;
    const sub = this.inDaily ? this.say('daily') : this.say('wishOf', { a: w.wishIndex + 1, b: WISHES_PER_STAGE }) + ' · ' + (st.name[this.lang] || st.name.en);
    $('wishSub').textContent = sub;
    $('wishCol').style.background = rgbToCss(w.rgb);
    $('sparkBadge').className = w.sparkle ? '' : 'hide';
    $('wishCard').className = w.blind ? 'blind' : '';
    $('timerWrap').className = w.timer ? '' : 'hide';
    $('btnHint').classList.toggle('on', this.hintOpen);
    this.paintHint();
    $('reveal').className = 'hide';
    $('bottom').className = '';
    $('hintBox').className = this.hintOpen ? '' : 'hide';
  }

  tubeEnabled(id) {
    if (!this.wish) return false;
    if (id === 'sparkle') return !!this.wish.sparkle;
    return this.wish.kinds.includes(id);
  }

  paintTubes() {
    const names = TUBE_NAMES[this.lang];
    for (const id of TUBE_IDS) {
      const b = document.querySelector('[data-tube="' + id + '"]');
      if (!b) continue;
      const on = this.tubeEnabled(id);
      const n = this.supply[id] || 0;
      b.className = 'tube' + (on ? '' : ' locked') + (on && n <= 0 ? ' empty' : '') + (id === 'sparkle' ? ' sparkle' : '');
      b.setAttribute('aria-label', names[id]);
      const rgb = TUBE_RGB[id];
      const c = b.querySelector('.tb-body');
      if (id === 'sparkle') c.style.background = 'linear-gradient(160deg,#fff3b0,#ffd23f 45%,#ff9d5c)';
      else c.style.background = 'linear-gradient(160deg,' + rgbToCss(shade(rgb, 1.18)) + ',' + rgbToCss(rgb) + ' 60%,' + rgbToCss(shade(rgb, 0.72)) + ')';
      b.querySelector('.tb-cap').style.background = rgbToCss(shade(rgb, 0.55));
      b.querySelector('.tb-cnt').textContent = !on ? '🔒' : (this.supply[id] >= 12 ? '∞' : String(n));
    }
  }

  paintHint() {
    const box = $('hintBox');
    if (!box) return;
    if (!this.hintOpen || !this.wish) { box.className = 'hide'; return; }
    const chips = [];
    for (const id of ['red', 'yellow', 'blue', 'white', 'black']) {
      const n = Math.round(this.wish.recipe[id] || 0);
      if (!n) continue;
      chips.push('<span class="chip"><i style="background:' + rgbToCss(TUBE_RGB[id]) + '"></i>×' + n + '</span>');
    }
    if (this.wish.sparkle) chips.push('<span class="chip"><i class="sp">✦</i>×1</span>');
    box.innerHTML = '<b>' + this.say('hintRecipe') + '</b>' + chips.join('') + '<em>' + this.say('hintOn') + '</em>';
    box.className = '';
  }

  showReveal() {
    const r = this.reveal;
    const el = $('stars');
    el.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const s = document.createElement('span');
      s.className = 'star' + (i < r.stars ? ' on' : '');
      s.style.animationDelay = (i * 0.16) + 's';
      s.textContent = '★';
      el.appendChild(s);
    }
    $('verdict').textContent = this.say(r.verdict);
    $('verdict').className = 'v' + r.stars;
    $('pct').textContent = Math.round(r.match * 100) + '%';
    $('cmpWant').style.background = rgbToCss(this.wish.rgb);
    $('cmpGot').style.background = rgbToCss(r.got);
    $('pts').textContent = (r.points > 0 ? '+' : '') + r.points;
    $('labWant').textContent = this.say('wanted');
    $('labGot').textContent = this.say('got');
    $('btnNext').textContent = r.stars > 0 ? (this.inDaily ? this.say('resume') : this.say('next')) : this.say('retry');
    $('btnShare').textContent = this.say('share');
    $('bottom').className = 'hide';
    $('reveal').className = '';
    $('hintBox').className = 'hide';
    if (r.best) this.pushFloat(360, 250, this.say('best'), '#ffe066', 40, 1.8);
    if (r.dailyBonus) this.pushFloat(360, 310, this.say('dailyBonus'), '#7dfab0', 36, 2.2);
  }

  pushFloat(x, y, text, col, size, life) {
    this.parts.push({ kind: 'text', x, y, vy: -40, life: life || 1.5, max: life || 1.5, text, col: col || '#fff', size: size || 30 });
  }

  /* ---------------- gameplay actions ---------------- */
  squeeze(id) {
    if (this.state !== 'play' || this.panel) return;
    if (!this.tubeEnabled(id)) { this.sound.fail(); return; }
    if ((this.supply[id] || 0) <= 0) { this.sound.fail(); this.wiggleTube(id); return; }
    if (id === 'sparkle') {
      this.supply[id]--;
      this.vat.addGlitter(0.55);
      this.sparkleBurst();
      this.sound.sparkle();
      try { window.lib.haptics.play('tick'); } catch (e) {}
      this.paintTubes();
      return;
    }
    this.supply[id]--;
    const btn = document.querySelector('[data-tube="' + id + '"]');
    const r = btn ? btn.getBoundingClientRect() : null;
    const g = $('game').getBoundingClientRect();
    const sx = r ? ((r.left + r.width / 2 - g.left) / g.width) * W : 80;
    const sy = r ? ((r.top - g.top) / g.height) * H + 6 : 1010;
    const ang = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random()) * 0.34;
    const tx = this.layout.vatX + Math.cos(ang) * rad * VAT_R, ty = this.layout.vatY + Math.sin(ang) * rad * VAT_R;
    this.drops.push({ x0: sx, y0: sy, x1: tx, y1: ty, t: 0, dur: 0.2 + Math.random() * 0.05, rgb: TUBE_RGB[id] });
    this.wiggleTube(id);
    this.paintTubes();
    this.sound.click();
    try { window.lib.haptics.play('tick'); } catch (e) {}
  }

  wiggleTube(id) {
    const b = document.querySelector('[data-tube="' + id + '"]');
    if (!b) return;
    b.classList.remove('squish'); void b.offsetWidth; b.classList.add('squish');
  }

  splashBlob(d) {
    const vx = this.layout.vatX, vy = this.layout.vatY;
    const ux = (d.x1 - (vx - VAT_R)) / (2 * VAT_R), uy = (d.y1 - (vy - VAT_R)) / (2 * VAT_R);
    this.vat.blob(ux, uy, d.rgb, 0.125, 1);
    this.sound.bloop(Math.random());
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 110;
      this.parts.push({ kind: 'drop', x: d.x1, y: d.y1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.35, max: 0.35, size: 3 + Math.random() * 4, rgb: d.rgb });
    }
  }

  sparkleBurst() {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * VAT_R * 0.8;
      this.parts.push({ kind: 'spark', x: this.layout.vatX + Math.cos(a) * r, y: this.layout.vatY + Math.sin(a) * r, vx: 0, vy: -20 - Math.random() * 30, life: 0.7, max: 0.7, size: 10 + Math.random() * 14, col: '#fff3a8' });
    }
  }

  toggleHint() {
    if (this.state !== 'play') return;
    this.hintOpen = !this.hintOpen;
    if (this.hintOpen) this.hintUsed = true;
    this.sound.click();
    $('btnHint').classList.toggle('on', this.hintOpen);
    this.paintHint();
  }

  currentMatch() {
    const avg = this.vat.average();
    if (avg.paint < 0.004) return { match: 0, avg, empty: true };
    let m = matchOf(avg.rgb, this.wish.rgb);
    m *= 0.55 + 0.45 * avg.uniform;
    if (this.wish.sparkle && this.vat.glitter < 0.5) m *= 0.8;
    return { match: Math.max(0, Math.min(1, m)), avg, empty: false };
  }

  doSplash() {
    if (this.state !== 'play' || this.panel) return;
    const cur = this.currentMatch();
    if (cur.empty) { this.wiggleVat(); this.sound.fail(); return; }
    this.sound.wake();
    // lock the result now; the splash is the reward for it
    let m = cur.match;
    const stars = starsFor(m, this.hintUsed);
    let points = pointsFor(m, stars, this.save.streak, this.wish.daily);
    let dailyBonus = false;
    let best = false;
    const prevBest = this.save.best || 0;
    if (stars >= 3) this.save.streak = Math.min(20, this.save.streak + 1); else this.save.streak = 0;
    if (stars > 0) {
      if (this.wish.daily && !this.save.dailyDone) { this.save.dailyDone = true; points += 500; dailyBonus = true; }
      this.save.score += points;
      if (m > prevBest + 0.003) { this.save.best = m; best = true; }
      else if (m > this.save.best) this.save.best = m;
      this.save.album.unshift({ name: this.wish.name, rgb: cur.avg.rgb.map((v) => Math.round(v * 255)), pose: this.stage.pose, place: this.stage.place, match: Math.round(m * 100) });
      if (this.save.album.length > 12) this.save.album.length = 12;
    }
    const verdict = stars === 3 ? 'perfect' : stars === 1 ? 'good' : stars === 2 ? 'great' : 'miss';
    this.reveal = { match: m, stars, points, verdict, got: cur.avg.rgb, best, dailyBonus };
    this.state = 'splash';
    this.splashT = 0;
    this.held = null;
    this.leap = { fromX: this.layout.yetiX, fromY: this.layout.yetiY };
    this.sound.splash();
    try { window.lib.haptics.play('thud'); } catch (e) {}
    this.shake = 22;
    this.scatterSplash(cur.avg.rgb);
  }

  scatterSplash(rgb) {
    const cx = this.layout.vatX, cy = this.layout.vatY - VAT_R * 0.25;
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * (0.12 + Math.random() * 0.76);
      const sp = 260 + Math.random() * 520;
      this.parts.push({ kind: 'drop', x: cx + (Math.random() - 0.5) * 150, y: cy, vx: Math.cos(a) * sp * 0.7, vy: Math.sin(a) * sp, life: 0.9 + Math.random() * 0.4, max: 1.3, size: 6 + Math.random() * 12, rgb, grav: 1150 });
    }
  }

  finishSplash() {
    const r = this.reveal;
    this.state = 'reveal';
    if (r.stars > 0) {
      this.sound.cheer(r.stars);
      try { window.lib.haptics.play(r.stars >= 3 ? 'success' : 'tap'); } catch (e) {}
      if (r.stars >= 3) this.confetti(70);
    } else {
      this.sound.fail();
      try { window.lib.haptics.play('warning'); } catch (e) {}
    }
    try { window.lib.addPlayerScoreToLeaderboard(this.save.score, 10).catch(() => {}); } catch (e) {}
    this.savePlays = (this.savePlays || 0) + 1;
    this.persist();
    this.showReveal();
  }

  confetti(n) {
    const cols = ['#ffd23f', '#ff5c7c', '#4cd4f0', '#8be26a', '#ff9d3c', '#c78bff'];
    for (let i = 0; i < n; i++) {
      this.parts.push({ kind: 'confetti', x: 360 + (Math.random() - 0.5) * 620, y: 220 + Math.random() * 120, vx: (Math.random() - 0.5) * 260, vy: -160 - Math.random() * 300, life: 1.8 + Math.random(), max: 2.8, size: 8 + Math.random() * 8, col: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, grav: 520 });
    }
  }

  next() {
    if (this.state !== 'reveal' || !this.reveal) return;
    this.sound.click();
    const r = this.reveal;
    if (r.stars <= 0) { this.restartWish(); return; }
    if (this.inDaily) { this.inDaily = false; this.startWish(); return; }
    if (this.save.wish + 1 >= WISHES_PER_STAGE) {
      this.save.wish = 0;
      this.save.stage = this.save.stage + 1;
      this.save.lapSalt = (this.save.lapSalt || 0);
      this.startWish();
      const st = this.stage;
      if (st && st.unlock && st.unlock.length) {
        setTimeout(() => { if (this.state !== 'edit') this.sound.unlock(); }, 350);
      }
    } else {
      this.save.wish++;
      this.startWish();
    }
    this.persist();
    this.paintScore();
  }

  wiggleVat() {
    this.vatShake = 0.4;
    this.pushFloat(this.layout.vatX, this.layout.vatY - 40, this.say('tapStir'), '#ffffff', 34, 1.0);
  }

  wiggleTube(id) {
    const b = document.querySelector('[data-tube="' + id + '"]');
    if (!b) return;
    b.classList.remove('squish'); void b.offsetWidth; b.classList.add('squish');
  }

  paintScore() {
    const el = $('scoreVal');
    if (el) el.textContent = String(this.save.score || 0);
  }

  /* ---------------- persistence ---------------- */
  persist() {
    try {
      const p = window.lib.saveUserGameState(this.save);
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  /* ---------------- input ---------------- */
  at(e) {
    const r = $('game').getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }

  bind() {
    const ui = $('ui');
    ui.addEventListener('pointerdown', (e) => {
      const el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      e.preventDefault();
      this.sound.wake();
      const act = el.getAttribute('data-act');
      if (act === 'tube') {
        const id = el.getAttribute('data-tube');
        this.held = { id, nextAt: performance.now() + 170 };
        this.squeeze(id);
      } else this.act(act, el);
    });
    ui.addEventListener('pointerup', () => { this.held = null; });
    ui.addEventListener('pointercancel', () => { this.held = null; });
    window.addEventListener('pointerup', () => { this.held = null; });

    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (this.mode === 'edit') { this.edStart(e); return; }
      if (this.state !== 'play' || this.panel) return;
      e.preventDefault();
      this.sound.wake();
      const [x, y] = this.at(e);
      if (this.inVat(x, y)) {
        this.stir = { id: e.pointerId, x, y, u: this.toU(x, this.layout.vatX), v: this.toU(y, this.layout.vatY) };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (this.mode === 'edit') { this.edMove(e); return; }
      const [x, y] = this.at(e);
      this.pointer = [x, y];
      if (this.stir && e.pointerId === this.stir.id && this.state === 'play' && !this.panel) {
        const nu = this.toU(x, this.layout.vatX), nv = this.toU(y, this.layout.vatY);
        const du = nu - this.stir.u, dv = nv - this.stir.v;
        const sp = Math.hypot(du, dv);
        const power = (window.gameConfig.tuning && window.gameConfig.tuning.stirPower) || 1;
        if (sp > 0.0005) {
          this.stirSeen = true;
          this.vat.stir(this.stir.u, this.stir.v, nu, nv);
          if (power !== 1) for (let i = 0; i < this.vat.vx.length; i++) { /* scaled at stir time via config in step */ }
          this.sound.squish(Math.min(1, sp * 14));
          this.stirSpeed = sp * 60;
          if (sp > 0.01 && Math.random() < 0.5) this.bubble(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40);
        }
        this.stir.u = nu; this.stir.v = nv; this.stir.x = x; this.stir.y = y;
      }
    });
    const up = (e) => { if (this.stir && e.pointerId === this.stir.id) this.stir = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);

    window.addEventListener('keydown', (e) => {
      if (this.mode === 'edit') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (this.state === 'play') this.doSplash(); else if (this.state === 'reveal') this.next(); }
      if (e.key === 'r' || e.key === 'R') { if (this.state === 'play') this.restartWish(); }
      if (e.key === 'h' || e.key === 'H') this.toggleHint();
      if (e.key === 'Escape' && this.panel) this.panelClose();
    });
  }

  toU(v, origin) { return 0.5 + (v - origin) / (2 * VAT_R); }
  inVat(x, y) {
    const dx = x - this.layout.vatX, dy = y - this.layout.vatY;
    return dx * dx + dy * dy <= (VAT_R + 46) * (VAT_R + 46);
  }
  bubble(x, y) {
    this.parts.push({ kind: 'bubble', x, y, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 40, life: 0.5, max: 0.5, size: 4 + Math.random() * 8 });
  }

  act(act, el) {
    if (act === 'menu') { this.openPanel('menu'); return; }
    if (act === 'close') { this.panelClose(); return; }
    if (act === 'splash') { this.doSplash(); return; }
    if (act === 'hint') { this.toggleHint(); return; }
    if (act === 'reset') { if (this.state === 'play') { this.restartWish(); this.sound.pop(); } return; }
    if (act === 'next') { this.next(); return; }
    if (act === 'share') { this.share(); return; }
    if (act === 'panel') { const p = el.getAttribute('data-panel'); this.openPanel(p); return; }
    if (act === 'daily') { this.startDaily(); return; }
    if (act === 'sound') { this.save.sound = !this.save.sound; this.sound.on = this.save.sound; this.sound.apply(); this.persist(); this.openPanel('menu'); return; }
    if (act === 'music') { this.save.music = !this.save.music; this.sound.musicOn = this.save.music; this.sound.apply(); this.persist(); this.openPanel('menu'); return; }
    if (act === 'lang') { this.save.lang = this.lang === 'en' ? 'id' : 'en'; this.persist(); this.refreshLang(); this.openPanel('menu'); return; }
    if (act === 'editBackdrop') { this.edSetBackdrop(Number(el.getAttribute('data-i'))); return; }
    if (act === 'editReset') { this.layout = { yetiX: 496, yetiY: 494, vatX: 360, vatY: 796, backdrop: null }; this.saveEdit(); return; }
  }

  refreshLang() {
    if (this.wish) { this.setWishUI(); this.paintTubes(); }
    this.paintScore();
    $('btnHint').setAttribute('title', this.say('hint'));
    if (this.state === 'reveal') this.showReveal();
  }

  startDaily() {
    if (this.save.dailyDone) return;
    this.inDaily = true;
    this.startWish();
    this.sound.click();
  }

  /* ---------------- panels ---------------- */
  openPanel(name) {
    if (this.mode === 'edit') return;
    this.sound.click();
    this.panel = name;
    const sheet = $('sheet');
    const veil = $('veil');
    veil.className = '';
    let html = '';
    if (name === 'menu') {
      const rows = [];
      rows.push('<button class="prow gold" data-act="daily">🗓 ' + (this.save.dailyDone ? this.say('dailyDone') : this.say('daily')) + '</button>');
      rows.push('<button class="prow" data-act="panel" data-panel="album">🖼 ' + this.say('album') + '</button>');
      rows.push('<button class="prow" data-act="panel" data-panel="board">🏆 ' + this.say('leaderboard') + '</button>');
      rows.push('<button class="prow" data-act="panel" data-panel="howto">❓ ' + this.say('howTo') + '</button>');
      rows.push('<div class="toggles">' +
        '<button class="toggle' + (this.save.sound ? ' on' : '') + '" data-act="sound">🔊 ' + this.say('sound') + '</button>' +
        '<button class="toggle' + (this.save.music ? ' on' : '') + '" data-act="music">🎵 ' + this.say('music') + '</button>' +
        '<button class="toggle on" data-act="lang">🌐 ' + (this.lang === 'en' ? 'English' : 'Indonesia') + '</button></div>');
      rows.push('<button class="prow close" data-act="close">' + this.say('resume') + '</button>');
      html = '<h2>' + this.say('menu') + '</h2><div class="plist">' + rows.join('') + '</div>';
    } else if (name === 'album') {
      const items = this.save.album.map((a, i) => '<div class="card"><canvas width="150" height="150" data-album="' + i + '"></canvas><b>' + a.name + '</b><em>' + a.match + '%</em></div>').join('');
      html = '<h2>' + this.say('album') + '</h2>' + (items ? '<div class="album">' + items + '</div>' : '<p class="empty">' + this.say('albumEmpty') + '</p>') + '<button class="prow close" data-act="close">' + this.say('close') + '</button>';
    } else if (name === 'howto') {
      html = '<h2>' + this.say('howTo') + '</h2><div class="how"><p>1. ' + this.say('how1') + '</p><p>2. ' + this.say('how2') + '</p><p>3. ' + this.say('how3') + '</p><p>4. ' + this.say('how4') + '</p></div><button class="prow close" data-act="close">' + this.say('close') + '</button>';
    } else if (name === 'board') {
      html = '<h2>' + this.say('leaderboard') + '</h2><div class="board" id="boardList"><p class="empty">' + this.say('loading') + '</p></div><button class="prow close" data-act="close">' + this.say('close') + '</button>';
    }
    sheet.innerHTML = html;
    sheet.className = 'open';
    if (name === 'album') {
      for (const cv of sheet.querySelectorAll('canvas[data-album]')) {
        const a = this.save.album[Number(cv.getAttribute('data-album'))];
        if (!a) continue;
        const c = cv.getContext('2d');
        c.fillStyle = '#2c1c4a'; c.fillRect(0, 0, 150, 150);
        c.save(); c.translate(75, 82); c.scale(0.42, 0.42); c.translate(-0, 30);
        drawYeti(c, 0, 6, 1, { fur: a.rgb.map((v) => v / 255), pose: a.pose, t: 0.6, mood: 'happy' });
        c.restore();
      }
    }
    if (name === 'board') {
      (async () => {
        try {
          const res = await window.lib.getTopNEntriesFromLeaderboard(10);
          const list = $('boardList');
          if (!list) return;
          const entries = (res && res.entries) || [];
          if (!entries.length) { list.innerHTML = '<p class="empty">' + this.say('noRank') + '</p>'; return; }
          list.innerHTML = entries.map((e, i) => '<p class="brow' + (e.username === 'You' ? ' me' : '') + '"><b>' + (i + 1) + '</b><i>' + String(e.username).replace(/</g, '&lt;') + '</i><span>' + e.score + '</span></p>').join('');
        } catch (e) {
          const list = $('boardList'); if (list) list.innerHTML = '<p class="empty">' + this.say('noRank') + '</p>';
        }
      })();
    }
  }

  panelClose() {
    if (!this.panel) return;
    this.panel = null;
    $('veil').className = 'hide';
    $('sheet').className = '';
    $('sheet').innerHTML = '';
  }

  /* ---------------- sharing ---------------- */
  makeShareImage() {
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1080;
    const c = cv.getContext('2d');
    const got = (this.reveal && this.reveal.got) || (this.wish && this.wish.rgb) || [0.5, 0.7, 0.9];
    const g = c.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, rgbToCss(shade(got, 0.72))); g.addColorStop(0.55, rgbToCss(got)); g.addColorStop(1, rgbToCss(shade(got, 1.18)));
    c.fillStyle = g; c.fillRect(0, 0, 720, 1080);
    // soft rays
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      c.fillStyle = 'rgba(255,255,255,.07)';
      c.beginPath(); c.moveTo(360, 470); c.lineTo(360 + Math.cos(i * 0.5236) * 900, 470 + Math.sin(i * 0.5236) * 900); c.lineTo(360 + Math.cos(i * 0.5236 + 0.2) * 900, 470 + Math.sin(i * 0.5236 + 0.2) * 900); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(24,12,44,.32)'; roundRect(c, 24, 24, 672, 912, 44); c.fill();
    c.textAlign = 'center';
    c.font = '58px "Titan One", "Arial Rounded MT Bold", sans-serif';
    c.lineWidth = 12; c.strokeStyle = '#241436'; c.strokeText(this.say('title'), 360, 118);
    c.fillStyle = '#ffe066'; c.fillText(this.say('title'), 360, 118);
    // yeti
    c.save(); c.translate(360, 520); c.scale(1.34, 1.34); c.translate(-360, -520);
    drawYeti(c, 360, 520, 1, { fur: got, pose: (this.stage && this.stage.pose) || 'stretch', t: 0.7, mood: (this.reveal && this.reveal.stars === 0) ? 'sad' : 'happy' });
    c.restore();
    // swatches
    if (this.wish) {
      c.fillStyle = 'rgba(24,12,44,.55)'; roundRect(c, 130, 852, 460, 78, 39); c.fill();
      c.fillStyle = rgbToCss(this.wish.rgb); c.beginPath(); c.arc(178, 892, 26, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#ffffff'; c.font = '32px "Titan One", "Arial Rounded MT Bold", sans-serif';
      c.fillText((this.reveal ? Math.round(this.reveal.match * 100) + '%  ' : '') + this.wish.name, 394, 904);
    }
    // x 79..641, y 940..1041 stays clear for the preview PLAY button
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '26px sans-serif';
    c.fillText(this.say('shareText'), 360, 1058);
    return cv;
  }

  async share() {
    try {
      const img = this.makeShareImage();
      if (window.lib.share) {
        await window.lib.share({ image: img, title: this.say('shareTitle', { colour: this.wish ? this.wish.name : '' }), description: this.say('shareText'), text: this.say('shareText') });
      }
    } catch (e) { this.pushFloat(360, 300, this.say('shareFail'), '#fff', 28, 1.6); }
  }

  /* ---------------- loop ---------------- */
  loop(now) {
    this.raf = requestAnimationFrame((n) => this.loop(n));
    const dt = Math.min(0.11, Math.max(0.001, (now - (this.last || now)) / 1000));
    this.last = now;
    this.update(dt);
    this.draw(dt);
  }

  update(dt) {
    this.t += dt;
    if (this.mode === 'edit') { this.updateEdit(dt); return; }
    if (this.panel) return;
    // held tube repeats
    if (this.held && this.state === 'play' && performance.now() >= this.held.nextAt) {
      this.held.nextAt = performance.now() + (this.held.id === 'sparkle' ? 260 : 170);
      this.squeeze(this.held.id);
    }
    if (this.state === 'play') {
      this.playT += dt;
      if (this.timeLeft > 0) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) { this.timeLeft = 0; this.timeUp(); }
      }
      // drops
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.t += dt;
        if (d.t >= d.dur) { this.splashBlob(d); this.drops.splice(i, 1); }
      }
      if (this.vatShake > 0) this.vatShake -= dt;
    } else if (this.state === 'splash') {
      this.splashT += dt;
      if (this.splashT >= 0.95) this.finishSplash();
    }
    // vat sim
    if (this.state === 'play' || this.state === 'splash') this.vat.step(dt);
    // particles
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      if (p.kind === 'text') { p.y += p.vy * dt; continue; }
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'confetti') p.rot += p.vr * dt;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 60);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    // live HUD
    if (this.state === 'play') this.updateLive(false);
  }

  timeUp() {
    if (this.state !== 'play') return;
    const cur = this.currentMatch();
    this.reveal = { match: cur.match, stars: 0, points: 0, verdict: 'tooSlow', got: cur.avg.rgb, best: false, dailyBonus: false, tooSlow: true };
    this.state = 'splash'; this.splashT = 0; this.leap = { fromX: this.layout.yetiX, fromY: this.layout.yetiY };
    this.save.streak = 0;
    this.sound.splash(); this.scatterSplash(cur.avg.rgb);
  }

  updateLive(force) {
    if (!this.wish) return;
    const cur = this.currentMatch();
    const blind = this.wish.blind;
    const m = cur.empty ? 0 : cur.match;
    const ring = $('ringFg');
    if (ring) {
      const C = 2 * Math.PI * 34;
      ring.style.strokeDasharray = C.toFixed(1);
      ring.style.strokeDashoffset = (C * (1 - (blind ? 0 : m))).toFixed(1);
    }
    $('matchPct').textContent = blind ? '?' : (cur.empty ? '0%' : Math.round(m * 100) + '%');
    $('mixCol').style.background = (blind || cur.empty) ? 'rgba(220,210,235,.55)' : rgbToCss(cur.avg.rgb);
    $('wishCard').classList.toggle('hot', !blind && m >= 0.94);
    $('wishCard').classList.toggle('blind', blind);
    $('btnHint').classList.toggle('on', this.hintOpen);
    if (this.wish.timer) {
      const frac = Math.max(0, this.timeLeft / (this.wish.timer * ((window.gameConfig.tuning && window.gameConfig.tuning.timerScale) || 1)));
      $('timerBar').style.width = (frac * 100).toFixed(1) + '%';
      $('timerWrap').className = frac < 0.28 ? 'low' : '';
    }
    this.paintScore();
  }

  /* ---------------- drawing ---------------- */
  draw(dt) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const place = this.mode === 'edit' ? (this.layout.backdrop != null ? this.layout.backdrop : 0) : ((this.wish && this.wish.stage) ? this.wish.stage.place : 0);
    drawPlace(ctx, place, this.t);
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    const vx = this.layout.vatX, vy = this.layout.vatY;
    const eyeYeti = this.mode === 'edit' ? { x: this.layout.yetiX, y: this.layout.yetiY } : { x: this.layout.yetiX, y: this.layout.yetiY };

    // compute look direction for the idle yeti
    let look = [0, 0];
    if (this.pointer && this.state === 'play') {
      const dx = this.pointer[0] - eyeYeti.x, dy = this.pointer[1] - (eyeYeti.y - 70);
      const l = Math.hypot(dx, dy) || 1;
      look = [Math.max(-1, Math.min(1, dx / 180)), Math.max(-1, Math.min(1, dy / 180))];
    }

    // --- splash state: yeti dives into the vat
    if (this.state === 'splash') {
      const p = Math.min(1, this.splashT / 0.55);
      const cx = this.layout.yetiX + (vx - this.layout.yetiX) * p;
      const cy = this.layout.yetiY + (vy - 30 - this.layout.yetiY) * p;
      const sc = 0.92 * (1 - 0.55 * p);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(p * 2.4); ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      drawYeti(ctx, cx, cy, 1, { fur: [0.96, 0.96, 0.99], pose: 'idle', t: this.t, mood: 'happy' });
      ctx.restore();
      this.drawVat(ctx, vx, vy, dt);
      if (p >= 1) {
        const q = (this.splashT - 0.55) / 0.4;
        ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.85 * (1 - q)) + ')';
        ctx.lineWidth = 16 * (1 - q) + 2;
        ctx.beginPath(); ctx.ellipse(vx, vy, VAT_R * (0.3 + q * 0.9), VAT_R * (0.22 + q * 0.66), 0, 0, Math.PI * 2); ctx.stroke();
      }
      this.drawParts(ctx);
      ctx.restore();
      return;
    }

    if (this.state === 'reveal' && this.reveal) {
      this.drawVat(ctx, vx, vy, dt);
      // yeti pops up from inside the vat, dyed
      const r = this.reveal;
      const age = r._age = (r._age || 0) + dt;
      const pop = Math.min(1, age / 0.42);
      const ease = 1 - Math.pow(1 - pop, 3);
      const yOff = (1 - ease) * 220 + Math.sin(Math.min(age, 2.2) * 2.1) * 6;
      const fur = r.got;
      const pose = this.stage ? this.stage.pose : 'stretch';
      drawYeti(ctx, vx, vy - 210 + yOff, 1.02, { fur, pose, t: age, mood: r.stars === 0 ? 'sad' : 'happy', look: [0, 0.2] });
      // sparkle if glittery
      if (this.vat.glitter > 0.4) this.drawSparkles(ctx, vx, vy - 230, 130, age);
      this.drawParts(ctx);
      ctx.restore();
      return;
    }

    // --- play / edit
    // idle yeti peeks from behind the vat
    const idleBounce = Math.sin(this.t * 2.1) * 5 + (this.vatShake > 0 ? Math.sin(this.t * 40) * 6 : 0);
    drawYeti(ctx, this.layout.yetiX, this.layout.yetiY + idleBounce, 0.92, { fur: [0.96, 0.96, 0.99], pose: 'idle', t: this.t, mood: 'idle', look });
    this.drawVat(ctx, vx, vy, dt);
    // stir hand hint until the first stir
    if (this.state === 'play' && !this.stir && (!this.stirSeen && this.playT > 0.3) && this.playT < 12) {
      this.drawHandHint(ctx, vx, vy);
    }
    // drops
    for (const d of this.drops) {
      const k = Math.min(1, d.t / d.dur);
      const x = d.x0 + (d.x1 - d.x0) * k, y = d.y0 + (d.y1 - d.y0) * k - Math.sin(k * Math.PI) * 70;
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(d.x1, d.y1 + 4, 10 + k * 18, 4 + k * 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgbToCss(d.rgb);
      ctx.beginPath(); ctx.ellipse(x, y, 17 - k * 5, 21 - k * 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x - 5, y - 6, 5, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    }
    this.drawParts(ctx);
    // sparkle overlay on the yeti during play when glittery
    if (this.vat.glitter > 0.3) this.drawSparkles(ctx, this.layout.yetiX, this.layout.yetiY - 30, 150, this.t * 0.6);
    ctx.restore();
    // flash
    if (this.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + this.flash + ')'; ctx.fillRect(0, 0, W, H); }
  }

  drawVat(ctx, vx, vy, dt) {
    const R = VAT_R, RO = VAT_RIM;
    // shadow
    ctx.fillStyle = 'rgba(18,10,36,.28)';
    ctx.beginPath(); ctx.ellipse(vx, vy + RO - 16, RO * 0.94, 34, 0, 0, Math.PI * 2); ctx.fill();
    // cauldron body
    const g = ctx.createRadialGradient(vx - 70, vy - 90, 30, vx, vy, RO);
    g.addColorStop(0, '#7d63a6'); g.addColorStop(0.55, '#4a356c'); g.addColorStop(1, '#2a1c42');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(vx, vy, RO, 0, Math.PI * 2); ctx.fill();
    // rim studs
    ctx.fillStyle = '#c9b3e6';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; ctx.beginPath(); ctx.arc(vx + Math.cos(a) * (RO - 14), vy + Math.sin(a) * (RO - 14), 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(vx, vy, RO - 8, Math.PI * 1.05, Math.PI * 1.62); ctx.stroke();
    // inner dark ring
    ctx.fillStyle = '#221637'; ctx.beginPath(); ctx.arc(vx, vy, R + 14, 0, Math.PI * 2); ctx.fill();
    // fluid
    ctx.save();
    ctx.beginPath(); ctx.arc(vx, vy, R, 0, Math.PI * 2); ctx.clip();
    const buf = this.vat.render(WATER_A, WATER_B);
    this.fluidImg.data.set(buf);
    this.fluidCtx.putImageData(this.fluidImg, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fluidCv, vx - R, vy - R, R * 2, R * 2);
    // glitter in the fluid
    if (this.vat.glitter > 0.05) this.drawSparkles(ctx, vx, vy, R * 0.86, this.t * 0.7, this.vat.glitter);
    // glossy sheen
    const sh = ctx.createRadialGradient(vx - R * 0.34, vy - R * 0.42, 10, vx, vy, R);
    sh.addColorStop(0, 'rgba(255,255,255,.34)'); sh.addColorStop(0.45, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(20,10,40,.22)');
    ctx.fillStyle = sh; ctx.fillRect(vx - R, vy - R, R * 2, R * 2);
    // crescent highlight
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(vx, vy, R * 0.82, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
    // swirl hint lines while stirring
    if (this.stir) {
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(vx, vy, R * 0.62, this.t * 3, this.t * 3 + 1.3); ctx.stroke();
    }
    ctx.restore();
    // outer edge line
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(vx, vy, RO, 0, Math.PI * 2); ctx.stroke();
  }

  drawSparkles(ctx, cx, cy, rad, t, amount) {
    const amt = amount == null ? 1 : amount;
    for (let i = 0; i < 16; i++) {
      const seed = seedOf('s', i);
      const a = (seed % 360) / 60, rr = rad * (0.25 + ((seed >> 4) % 70) / 100);
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
      if (tw * amt < 0.15) continue;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.9;
      ctx.save(); ctx.globalAlpha = 0.9 * tw * amt;
      ctx.fillStyle = '#fff8cc'; star(ctx, x, y, 6 + 8 * tw + ((seed >> 8) % 5), a); ctx.fill();
      ctx.restore();
    }
  }

  drawHandHint(ctx, vx, vy) {
    const t = this.t;
    const hx = vx + Math.cos(t * 2.2) * 70, hy = vy + Math.sin(t * 2.2) * 50;
    ctx.save();
    ctx.globalAlpha = 0.85 + Math.sin(t * 6) * 0.15;
    ctx.fillStyle = '#ffe9d2'; ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 7;
    roundRect(ctx, hx - 24, hy - 44, 48, 66, 22); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) { roundRect(ctx, hx - 24 + i * 12, hy - 64 + (i === 0 || i === 3 ? 10 : 0), 12, 34, 6); ctx.fill(); ctx.stroke(); }
    ctx.rotate(0.5); roundRect(ctx, hx - 62, hy + 4, 34, 14, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (this.playT < 5) {
      ctx.save(); ctx.textAlign = 'center';
      ctx.font = '40px "Titan One", "Arial Rounded MT Bold", sans-serif';
      ctx.lineWidth = 10; ctx.strokeStyle = '#2a1840'; ctx.strokeText(this.say('tapStir'), vx, vx > 0 ? vy - 250 : vy);
      ctx.fillStyle = '#ffffff'; ctx.fillText(this.say('tapStir'), vx, vy - 250);
      ctx.restore();
    }
  }

  drawParts(ctx) {
    for (const p of this.parts) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      if (p.kind === 'drop') {
        ctx.globalAlpha = a;
        ctx.fillStyle = rgbToCss(p.rgb);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'bubble') {
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = a; ctx.fillStyle = p.col || '#fff3a8';
        star(ctx, p.x, p.y, p.size * (0.6 + 0.4 * a), this.t * 2 + p.x); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'confetti') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
      } else if (p.kind === 'text') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.5); ctx.textAlign = 'center';
        ctx.font = (p.size || 32) + 'px "Titan One", "Arial Rounded MT Bold", sans-serif';
        ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(30,16,52,.9)'; ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); ctx.restore();
      }
    }
  }

  /* ---------------- edit mode ---------------- */
  startEdit() {
    $('wait').className = '';
    this.state = 'edit';
    this.vat.clear();
    this.vat.blob(0.38, 0.42, TUBE_RGB.yellow, 0.125, 1);
    this.vat.blob(0.62, 0.58, TUBE_RGB.blue, 0.125, 1);
    this.vat.blob(0.5, 0.36, TUBE_RGB.red, 0.11, 1);
    this.wish = wishFor(0, 0, { lang: 'en' });
    this.stage = STAGES[0];
    $('ui').className = 'editing';
    $('editBar').className = '';
    $('bottom').className = 'hide';
    $('top').className = 'hide';
    $('timerWrap').className = 'hide';
    $('reveal').className = 'hide';
    $('banner').className = '';
    const kit = $('editKit');
    let html = '<span>' + 'Backdrop' + '</span>';
    for (let i = 0; i < 10; i++) html += '<button class="edb' + ((this.layout.backdrop === i || (this.layout.backdrop == null && i === 0)) ? ' on' : '') + '" data-act="editBackdrop" data-i="' + i + '">' + (i + 1) + '</button>';
    html += '<button class="edb wide" data-act="editReset">↺</button>';
    kit.innerHTML = html;
  }

  updateEdit(dt) {
    this.t += 0;
    this.vat.step(dt);
  }

  edStart(e) {
    const [x, y] = this.at(e);
    const dx = x - this.layout.yetiX, dy = y - (this.layout.yetiY - 40);
    const dvx = x - this.layout.vatX, dvy = y - this.layout.vatY;
    if (Math.hypot(dvx, dvy) < VAT_RIM) { this.drag = 'vat'; this.dragOff = [dvx, dvy]; }
    else if (Math.hypot(dx, dy) < 200) { this.drag = 'yeti'; this.dragOff = [dx, dy]; }
    if (this.drag) { try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); }
  }
  edMove(e) {
    if (!this.drag) return;
    const [x, y] = this.at(e);
    if (this.drag === 'vat') {
      this.layout.vatX = Math.max(150, Math.min(570, Math.round(x - this.dragOff[0])));
      this.layout.vatY = Math.max(520, Math.min(900, Math.round(y - this.dragOff[1])));
    } else {
      this.layout.yetiX = Math.max(120, Math.min(600, Math.round(x - this.dragOff[0])));
      this.layout.yetiY = Math.max(260, Math.min(640, Math.round(y - this.dragOff[1] + 40)));
    }
    this.saveEdit();
  }
  edSetBackdrop(i) {
    this.layout.backdrop = i;
    for (const b of document.querySelectorAll('.edb[data-i]')) b.classList.toggle('on', Number(b.getAttribute('data-i')) === i);
    this.saveEdit();
  }
  saveEdit() {
    if (!window.gameConfig) window.gameConfig = {};
    window.gameConfig.layout = Object.assign({}, window.gameConfig.layout || {}, this.layout);
  }
}
