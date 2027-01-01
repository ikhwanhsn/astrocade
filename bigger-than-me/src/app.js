// Bigger Than Me! — loop, input, screens, the camera look, sharing and edit mode.
import { Game, UPGRADES, fixProgress, DAILY_NEED, DAILY_REWARD } from './sim.js';
import { FISH, drawFish, roundRect, OUT } from './fish.js';
import { SPOTS, drawScene } from './scenes.js';
import { drawAngler, makeLook, randomLook, sensePixels, lookFromSense, handPos, ME_KG } from './avatar.js';
import { Sound } from './sound.js';
import { lang, makeT } from './words.js';

const W = 720, H = 1280;

export class App {
  constructor(mode) {
    this.mode = mode;
    this.lang = lang();
    this.T = makeT(null, this.lang);
    this.sound = new Sound();
    this.tsec = 0; this.last = 0; this.raf = 0;
    this.parts = []; this.texts = []; this.ripples = [];
    this.ptr = { down: false, x: 0, y: 0, sx: 0, sy: 0, power: 0, id: null };
    this.shake = 0; this.slowT = 0; this.timeScale = 1;
    this.camState = 'idle'; this.camTried = false; this.scan = null;
    this.sheet = null; this.sheetArg = null;
    this.celeb = null; this.gaugeFade = 0; this.pendingUnlock = -1;
    this.lastCatch = null; this.rippleT = 0; this.ambient = this.makeAmbient();
    this.lookCardT = 0; this.toastT = 0; this.toastMsg = ''; this.camNoteT = 0; this.camPermission = null;
    this.saveT = 0; this.hudT = 0;
  }

  makeAmbient() {
    const list = [];
    for (let i = 0; i < 4; i++) list.push({ x: Math.random() * 720, y: 560 + Math.random() * 360, v: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 20), s: 0.5 + Math.random() * 0.5, ph: Math.random() * 6 });
    return list;
  }

  $(id) { return document.getElementById(id); }

  async boot() {
    this.view = this.$('view'); this.ctx = this.view.getContext('2d');
    this.ui = this.$('ui');
    let saved = null;
    try {
      const r = window.lib.getUserGameState ? await window.lib.getUserGameState() : null;
      if (r && r.state) saved = typeof r.state === 'string' ? JSON.parse(r.state) : r.state;
    } catch (e) { saved = null; }
    this.p = fixProgress(saved);
    if (!this.p.look || !this.p.look.theme) this.p.look = { theme: 'classic', dark: false, fromCamera: false };
    this.look = makeLook(this.p.look.theme, this.p.look.dark, this.p.look.fromCamera);
    this.sound.on = this.p.sound !== false; this.sound.musicOn = this.p.music !== false;

    this.buildUi();
    if (this.mode === 'edit') { this.initEdit(); this.$('wait').className = ''; this.startLoop(); return; }
    this.game = new Game(this.p, { rng: Math.random });
    this.p = this.game.p;
    const tn = (window.gameConfig && window.gameConfig.tuning) || {};
    this.game.biteMul = typeof tn.biteWindow === 'number' ? tn.biteWindow : 1;
    this.game.reelMul = typeof tn.reelPower === 'number' ? tn.reelPower : 1;
    this.spotIdx = this.game.spot;
    this.bindInput();
    this.refreshHud();
    this.$('wait').className = '';
    this.startLoop();
  }

  // ---------------- DOM ----------------
  buildUi() {
    this.ui.innerHTML = this.$('uiTpl').innerHTML;
    const self = this;
    const act = (el) => {
      const now = performance.now();
      if (this.lastActT && now - this.lastActT < 180 && this.lastActEl === el) return;
      this.lastActT = now; this.lastActEl = el;
      self.onAct(el.getAttribute('data-act'), el);
    };
    this.ui.addEventListener('pointerdown', (e) => {
      const el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      e.preventDefault(); e.stopPropagation();
      act(el);
    });
    this.ui.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (el) { e.preventDefault(); act(el); }
    });
  }

  refreshHud() {
    const g = this.game; if (!g) return;
    const sp = SPOTS[g.spot];
    this.$('spotName').textContent = sp.name[this.lang];
    this.$('coinN').textContent = g.p.coins;
    const d = g.p.daily;
    const dp = this.$('dailyPill');
    dp.className = d.done ? 'done' : '';
    dp.innerHTML = d.done ? '<b>✓</b> ' + this.T('dailyDone', { n: DAILY_REWARD }) : '<b>★</b> ' + this.T('dailyProgress', { a: d.n, b: DAILY_NEED });
    this.$('padLabel').textContent = '';
  }

  padState(state, run, hold) {
    const pad = this.$('pad'), lab = this.$('padLabel'), hint = this.$('hint');
    const show = state !== 'caught';
    pad.className = show ? (state === 'bite' ? 'hot' : state === 'fight' && run ? 'run' : '') : 'hide';
    let L = '', H = '';
    if (state === 'ready') { L = this.T('cast'); H = this.T('holdPull'); }
    else if (state === 'charge') { L = this.T('cast'); H = this.T('releaseCast'); }
    else if (state === 'fly') { L = ''; H = this.T('landing'); }
    else if (state === 'wait') { L = ''; H = this.T('wait'); }
    else if (state === 'bite') { L = this.T('tap'); H = this.T('tapHook'); }
    else if (state === 'fight') { L = run ? this.T('letGo') : this.T('reel'); H = run ? this.T('letGo') : this.T('holdReel'); }
    else if (state === 'escaped') { L = ''; H = ''; }
    if (lab.textContent !== L) lab.textContent = L;
    if (hint.textContent !== H) hint.textContent = H;
    hint.className = H ? '' : 'hide';
  }

  toast(msg, dur) { this.toastMsg = msg; this.toastT = dur || 2.6; }

  onAct(act, el) {
    this.sound.start(); this.sound.wake(); this.sound.click();
    const g = this.game;
    switch (act) {
      case 'menu': if (!g || g.state === 'ready' || g.state === 'caught') this.openSheet('menu'); break;
      case 'album': this.openSheet('album'); break;
      case 'close': this.closeSheet(); break;
      case 'sheetMenu': this.openSheet('menu'); break;
      case 'how': this.openSheet('how'); break;
      case 'shop': this.openSheet('shop'); break;
      case 'board': this.openSheet('board'); break;
      case 'dailyInfo': this.openSheet('daily'); break;
      case 'daily': this.openSheet('daily'); break;
      case 'buyshop': { const k = el.getAttribute('data-key'); if (g.buy(k)) { this.sound.coin(); this.refreshHud(); this.saveNow(); this.openSheet('shop'); } else this.sound.buzz(); break; }
      case 'again': this.afterCard(); break;
      case 'gospot': this.goUnlocked(); break;
      case 'share': this.share(el); break;
      case 'newlook': this.newLook(); break;
      case 'snd': this.p.sound = !this.p.sound; this.sound.on = this.p.sound; this.sound.apply(); this.saveNow(); this.openSheet('menu'); break;
      case 'mus': this.p.music = !this.p.music; this.sound.musicOn = this.p.music; this.sound.apply(); this.saveNow(); this.openSheet('menu'); break;
      case 'lng': this.lang = this.lang === 'en' ? 'id' : 'en'; this.T = makeT(null, this.lang); this.refreshHud(); this.updateCardText(); this.openSheet(this.sheet || 'menu'); this.padState(this.game.state, false); break;
      case 'spotPrev': this.albumMove(-1); break;
      case 'spotNext': this.albumMove(1); break;
      case 'editSpot': this.editMove(+el.getAttribute('data-dir')); break;
      case 'editReset': this.editReset(); break;
    }
  }

  openSheet(kind, arg) {
    this.sheet = kind; this.sheetArg = arg;
    const s = this.$('sheet'); const veil = this.$('veil');
    s.className = 'open'; veil.className = ''; veil.style.display = 'block';
    s.innerHTML = this.sheetHtml(kind);
    if (kind === 'album') this.paintAlbum();
    if (kind === 'board') this.loadBoard();
  }
  closeSheet() { this.sheet = null; this.$('sheet').className = ''; const v = this.$('veil'); v.className = 'hide'; v.style.display = 'none'; }

  sheetHtml(kind) {
    const T = this.T, g = this.game;
    const head = (title, back) => '<div class="sh"><h2>' + title + '</h2>' + (back === false ? '' : '<button class="shBack" data-act="sheetMenu">‹</button>') + '</div>';
    if (kind === 'menu') {
      const p = this.p;
      return '<h2>' + T('menu') + '</h2>' +
        '<button class="prow gold" data-act="close">' + T('resume') + '</button>' +
        '<button class="prow" data-act="album">' + T('album') + '</button>' +
        '<button class="prow" data-act="shop">' + T('shop') + ' · ' + p.coins + '</button>' +
        '<button class="prow" data-act="board">' + T('board') + '</button>' +
        '<button class="prow" data-act="how">' + T('howTo') + '</button>' +
        '<button class="prow" data-act="newlook">' + T('look') + ' · ' + this.look.name + '</button>' +
        '<div class="toggles">' +
          '<button class="toggle ' + (p.sound ? 'on' : '') + '" data-act="snd">' + T('sound') + '</button>' +
          '<button class="toggle ' + (p.music ? 'on' : '') + '" data-act="mus">' + T('music') + '</button>' +
          '<button class="toggle on" data-act="lng">' + (this.lang === 'en' ? 'ID' : 'EN') + '</button>' +
        '</div>';
    }
    if (kind === 'how') {
      return head(T('howTo')) +
        '<div class="how"><p>1. ' + T('how1') + '</p><p>2. ' + T('how2') + '</p><p>3. ' + T('how3') + '</p><p>4. ' + T('how4') + '</p><p>5. ' + T('how5') + '</p></div>' +
        '<button class="prow gold" data-act="close">' + T('resume') + '</button>';
    }
    if (kind === 'daily') {
      const d = this.p.daily;
      return head(T('daily')) +
        '<div class="dailyBox"><div class="dIcon">★</div><div><b>' + T('daily3') + '</b><em>' + T('dailyProgress', { a: d.n, b: DAILY_NEED }) + ' · ' + T('dailyReward', { n: DAILY_REWARD }) + '</em></div></div>' +
        (d.done ? '<div class="doneNote">' + T('dailyDone', { n: DAILY_REWARD }) + '</div>' : '') +
        '<button class="prow gold" data-act="close">' + T('resume') + '</button>';
    }
    if (kind === 'shop') {
      let h = head(T('shop'));
      for (const k of ['rod', 'line', 'hook', 'bait']) {
        const u = UPGRADES[k]; const lvl = this.p[k]; const maxed = lvl >= u.costs.length; const cost = maxed ? 0 : u.costs[lvl];
        const can = g.canBuy(k);
        h += '<div class="srow"><div class="sInfo"><b>' + T(u.name) + ' <em>' + (maxed ? T('maxed') : T('lvl', { n: lvl + 1 })) + '</em></b><span>' + T(u.desc) + '</span><div class="dots">' + u.costs.map((c, i) => '<i class="' + (i < lvl ? 'on' : '') + '"></i>').join('') + '</div></div>' +
          (maxed ? '<div class="sMax">' + T('maxed') + '</div>' : '<button class="sBuy ' + (can ? '' : 'off') + '" data-act="buyshop" data-key="' + k + '">' + cost + '</button>') + '</div>';
      }
      h += '<div class="coinRow">' + this.p.coins + ' ' + T('coin') + '</div>';
      h += '<button class="prow gold" data-act="close">' + T('resume') + '</button>';
      return h;
    }
    if (kind === 'album') {
      const idx = this.sheetArg != null ? this.sheetArg : this.spotIdx;
      const sp = SPOTS[idx];
      let h = '<div class="sh"><h2>' + T('album') + '</h2></div>';
      h += '<div class="spotNav"><button data-act="spotPrev">‹</button><b>' + sp.name[this.lang] + '</b><button data-act="spotNext">›</button></div>';
      h += '<div class="album">' + g.albumFor(idx).map((a, i) => '<div class="cell ' + (a.got ? '' : 'lock') + '"><canvas width="190" height="120" data-fish="' + a.id + '" data-got="' + (a.got ? 1 : 0) + '"></canvas><b>' + (a.got ? (this.lang === 'id' ? a.fish.id : a.fish.en) : T('notYet')) + '</b><em>' + (a.got ? T('best', { w: a.got.best }) + ' · ' + a.got.n + '×' : '') + '</em></div>').join('') + '</div>';
      const total = Object.keys(this.p.album).length, all = SPOTS.length * 4;
      h += '<div class="coinRow">' + total + ' / ' + all + ' · ' + T('best', { w: this.p.bestKg }) + '</div>';
      h += '<button class="prow gold" data-act="close">' + T('resume') + '</button>';
      return h;
    }
    if (kind === 'board') {
      return head(T('board')) + '<div class="board" id="boardList"><div class="empty">…</div></div><div class="coinRow" id="boardMe"></div><button class="prow gold" data-act="close">' + T('resume') + '</button>';
    }
    return '';
  }

  paintAlbum() {
    const cells = this.$('sheet').querySelectorAll('canvas[data-fish]');
    cells.forEach((cv) => {
      const c = cv.getContext('2d'); const id = cv.getAttribute('data-fish'); const got = cv.getAttribute('data-got') === '1';
      c.clearRect(0, 0, cv.width, cv.height);
      drawFish(c, FISH[id], cv.width / 2 + (got ? 0 : 6), cv.height / 2, got ? cv.width * 0.62 : cv.width * 0.5, { t: 1.2, src: 'album', sil: !got });
    });
  }
  albumMove(dir) {
    if (!this.p || !this.game) return;
    const max = this.p.maxSpot;
    let i = (this.sheetArg != null ? this.sheetArg : this.spotIdx) + dir;
    if (i < 0) i = max; if (i > max) i = 0;
    this.openSheet('album', i);
  }

  async loadBoard() {
    const T = this.T, me = this.p.bestKg * 10 | 0;
    let entries = [], rank = null;
    try {
      const r = await window.lib.getTopNEntriesFromLeaderboard(8);
      entries = (r && r.entries) || []; rank = r && r.userRank;
    } catch (e) {}
    const list = this.$('boardList'); if (!list) return;
    list.innerHTML = entries.length ? entries.map((e, i) => '<div class="brow ' + (e.username === 'You' ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + String(e.username || '?').slice(0, 14) + '</i><span>' + (Math.round(e.score) / 10) + ' kg</span></div>').join('') : '<div class="empty">' + T('noRank') + '</div>';
    const m = this.$('boardMe');
    if (m) m.innerHTML = (me > 0 ? T('best', { w: this.p.bestKg }) + (rank ? ' · ' + T('rank', { n: rank }) : '') : T('noRank'));
  }

  // ---------------- camera look ----------------
  // The camera is opened only to read a colour and how bright the room is, on the phone. Frames are drawn to a
  // tiny in-memory canvas, only brightness and one hue are kept, and the camera is stopped as soon as the look is chosen.
  stopCamera() {
    this.camNoteT = 0;
    const wasOn = this.camState === 'granted';
    try { const cam = window.lib && window.lib.camera; if (cam && cam.stop) cam.stop(); } catch (e) {}
    if (wasOn) this.camState = 'stopped';
  }
  requestCamera() {
    if (this.camTried) return; this.camTried = true;
    const cam = window.lib && window.lib.camera;
    if (!cam || !cam.start) { this.camState = 'unavailable'; this.lookFallback(true); return; }
    this.camState = 'asking';
    Promise.resolve().then(() => cam.start({ facing: 'user', width: 160, height: 120, frameRate: 5 })).then((res) => {
      this.camState = res;
      if (res === 'granted') this.startScan(); else this.lookFallback(true);
    }).catch(() => { this.camState = 'unavailable'; this.lookFallback(true); });
  }
  startScan() {
    this.camPermission = 'granted';
    this.camState = 'granted';
    this.camNoteT = 4.2;
    this.scan = { t0: performance.now(), best: null, sw: 32, sh: 24 };
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 24;
    this.scan.cv = cv; this.scan.c = cv.getContext('2d', { willReadFrequently: true });
    this.lookCardT = 0;
  }
  stepScan() {
    const s = this.scan; if (!s) return;
    const v = window.lib.camera && window.lib.camera.video;
    const now = performance.now();
    if (v && (v.videoWidth || v.width) > 0) {
      try {
        s.c.drawImage(v, 0, 0, s.sw, s.sh);
        const data = s.c.getImageData(0, 0, s.sw, s.sh).data;
        const sense = sensePixels(data, s.sw, s.sh);
        const score = (sense.hue != null ? 1 : 0) * 1000 + sense.brightness;
        if (!s.best || score > s.best.score) s.best = { sense, score };
      } catch (e) {}
    }
    if (now - s.t0 > 1100 && (s.best || now - s.t0 > 2600)) {
      const sense = s.best ? s.best.sense : null;
      this.closeScan();
      this.applyLook(lookFromSense(sense), true);
    }
  }
  closeScan() {
    const s = this.scan;
    if (s && s.cv) { try { s.cv.width = 0; s.cv.height = 0; } catch (e) {} }
    this.scan = null;
    this.stopCamera();
  }
  lookFallback(withToast) {
    this.closeScan();
    this.lookCardT = 2.4;
    if (withToast) this.toast(this.T('lookOff', { name: this.look.name }), 2.6);
  }
  applyLook(look, fromScan) {
    this.look = look;
    this.p.look = { theme: look.theme, dark: look.dark, fromCamera: look.fromCamera };
    this.lookCardT = 2.8;
    this.sound.lookChime();
    this.spawnConfetti(460, 900, 18);
    this.saveNow();
  }
  newLook() {
    const cam = window.lib && window.lib.camera;
    if (cam && cam.start && (this.camPermission === 'granted' || (cam.supported && this.camState !== 'unavailable' && this.camState !== 'stopped'))) {
      // the player's tap on this button is the gesture: open the camera, read the colours, stop it again
      this.camState = 'asking';
      Promise.resolve().then(() => cam.start(this.camPermission ? { facing: 'user', width: 160, height: 120, frameRate: 5 } : { once: true, facing: 'user', width: 160, height: 120, frameRate: 5 })).then((res) => {
        this.camState = res;
        if (res === 'granted') { this.startScan(); this.closeSheet(); } else { this.applyLook(randomLook(Math.random), false); this.openSheet('menu'); }
      }).catch(() => { this.applyLook(randomLook(Math.random), false); this.openSheet('menu'); });
      return;
    }
    this.applyLook(randomLook(Math.random), false);
    this.openSheet('menu');
  }

  // ---------------- input ----------------
  bindInput() {
    const self = this;
    const view = this.$('game');
    const pos = (e) => { const r = this.view.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    view.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'play' || this.sheet) return;
      const tg = e.target;
      if (tg && tg.closest && tg.closest('button, #card, #sheet, #veil, #editBar')) return;
      e.preventDefault();
      self.sound.start(); self.sound.wake();
      if (!self.camTried) self.requestCamera();
      const p = pos(e); const g = self.game;
      self.ptr.down = true; self.ptr.id = e.pointerId; self.ptr.x = p.x; self.ptr.y = p.y; self.ptr.sx = p.x; self.ptr.sy = p.y; self.ptr.power = 0;
      if (g.state === 'ready') { g.beginCharge(); self.ptr.power = 0; }
      else if (g.state === 'wait' || g.state === 'bite') { g.tap(); }
      else if (g.state === 'fight') { g.setHolding(true); }
    });
    view.addEventListener('pointermove', (e) => {
      if (!self.ptr.down || self.mode !== 'play' || self.sheet) return;
      const p = pos(e); self.ptr.x = p.x; self.ptr.y = p.y;
      const g = self.game;
      if (g.state === 'charge') { self.ptr.power = Math.max(0, Math.min(1, (p.y - self.ptr.sy) / 220)); g.setPower(self.ptr.power); }
    });
    const up = (e) => {
      if (!self.ptr.down) return; self.ptr.down = false;
      if (self.mode !== 'play') return;
      const g = self.game;
      if (g.state === 'charge') {
        let pw = Math.max(0, Math.min(1, (self.ptr.y - self.ptr.sy) / 220));
        if (pw < 0.12) pw = 0.55; // a quick tap casts at a steady medium power
        g.releaseCast(pw);
      }
      if (g.state === 'fight') g.setHolding(false);
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  // ---------------- events from the rules ----------------
  handleEvent(e) {
    const s = this.sound, c = this.ctx;
    switch (e.t) {
      case 'cast': s.whoosh(); this.haptic('tick'); break;
      case 'land': s.plop(); this.ripple(this.game.land.x, this.game.land.y, 80, 1.2); this.parts.push(...this.splash(this.game.land.x, this.game.land.y, 12)); this.shake = 3; break;
      case 'nibble': s.nibble(); this.ripple(this.game.land.x, this.game.land.y, 34, 0.7); break;
      case 'bite': s.bite(e.big); this.haptic('warning'); this.text(e.big ? '!!' : '!', this.game.land.x, this.game.land.y - 60, e.big ? '#ffd23f' : '#fff', 46); this.ripple(this.game.land.x, this.game.land.y, 110, 1.4); break;
      case 'early': s.buzz(); this.text(this.T('early'), this.game.land.x, this.game.land.y - 70, '#ffd6d6', 30); break;
      case 'hook': s.hookSet(e.perfect); this.haptic(e.perfect ? 'success' : 'thud'); this.text(e.perfect ? this.T('perfectHook') : this.T('fishOn'), 360, 372, e.perfect ? '#ffe066' : '#fff', e.perfect ? 44 : 52); this.shake = 8; this.splashAt(this.game.land, 10); break;
      case 'run': s.runCue(); this.haptic('warning'); break;
      case 'warn': s.nibble(); this.haptic('tick'); break;
      case 'strain': s.warn(); break;
      case 'snap': s.snap(); this.haptic('error'); this.shake = 14; this.text(this.T('snap'), 360, 330, '#ff6b7a', 58); break;
      case 'escape': s.escape(); this.text(this.T('escaped'), this.game.land.x, this.game.land.y - 60, '#fff', 34); break;
      case 'catch': this.onCatch(e); break;
      case 'unlock': this.pendingUnlock = e.spot; if (this.lastCatch) this.fillCard(this.lastCatch); break;
      case 'daily': this.text(this.T('dailyDone', { n: e.coins }), 360, 250, '#ffe066', 34); break;
      case 'buy': this.haptic('success'); break;
    }
  }
  haptic(kind) { try { window.lib.haptics && window.lib.haptics.play(kind); } catch (e) {} }

  onCatch(e) {
    const g = this.game;
    this.lastCatch = e;
    this.celeb = { fish: e.fish, w: e.w, t: 0, bigger: e.bigger };
    this.slowT = 0.45; this.shake = 12;
    this.sound.splash(); this.sound.catchFish(e.fish.rar >= 3 || e.bigger);
    this.haptic(e.bigger ? 'success' : 'thud');
    this.splashAt(this.game.land, 22);
    this.spawnConfetti(360, 380, e.bigger ? 36 : 16);
    // paint the catch card
    this.fillCard(e);
    const card = this.$('card');
    setTimeout(() => { if (this.game && this.game.state === 'caught') { card.className = 'show'; } }, 520);
    if (g.p.bestKg > 0) {
      try { window.lib.addPlayerScoreToLeaderboard(Math.round(g.p.bestKg * 10), 1).catch(() => {}); } catch (err) {}
    }
    this.refreshHud(); this.saveNow();
  }

  fillCard(e) {
    const T = this.T, f = e.fish;
    this.$('cName').textContent = this.lang === 'id' ? f.id : f.en;
    this.$('cRar').textContent = T('rar' + f.rar);
    this.$('cRar').className = 'r' + f.rar;
    this.$('cWeight').textContent = String(e.w);
    const tm = this.$('cTimes');
    if (e.bigger) { tm.textContent = T('bigger'); tm.className = 'big'; } else { tm.textContent = T('biggerX', { x: e.times.toFixed(1) }); tm.className = ''; }
    this.$('cNew').className = e.isNew ? 'badge' : 'badge hide';
    this.$('cRec').className = e.record && !e.isNew ? 'badge' : 'badge hide';
    this.$('cCoins').textContent = '+' + e.coins;
    this.$('cPerfect').className = e.perfect ? 'badge' : 'badge hide';
    const un = this.pendingUnlock >= 0;
    const spotEl = this.$('cSpot');
    if (un) { spotEl.className = 'unlock'; spotEl.innerHTML = T('unlocked') + ' <b>' + SPOTS[this.pendingUnlock].name[this.lang] + '</b>'; }
    else spotEl.className = 'hide';
    const btn = this.$('btnAgain');
    btn.textContent = un ? T('go') : T('castAgain');
    btn.setAttribute('data-act', un ? 'gospot' : 'again');
    this.$('btnShareC').textContent = T('share');
    this.$('cDaily').className = e.dailyDone ? '' : 'hide';
    this.$('cDaily').textContent = T('dailyDone', { n: DAILY_REWARD });
  }
  updateCardText() { if (this.lastCatch) this.fillCard(this.lastCatch); }

  afterCard() {
    this.$('card').className = '';
    this.pendingUnlock = -1;
    this.celeb = null;
    if (this.game) this.game.nextCast();
    this.refreshHud();
  }
  goUnlocked() {
    const idx = this.pendingUnlock;
    this.$('card').className = '';
    this.pendingUnlock = -1; this.celeb = null;
    if (idx >= 0) { this.game.nextCast(); this.game.setSpot(idx); this.spotIdx = idx; this.ambient = this.makeAmbient(); this.spawnConfetti(360, 420, 40); this.sound.unlock(); }
    else this.game.nextCast();
    this.refreshHud(); this.saveNow();
  }

  // ---------------- particles and little effects ----------------
  ripple(x, y, r, life) { this.ripples.push({ x, y, r, t: 0, life }); }
  splash(x, y, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 220, g: 620, r: 3 + Math.random() * 5, life: 0.5 + Math.random() * 0.5, t: 0, col: 'rgba(255,255,255,0.9)' });
    return out;
  }
  splashAt(pt, n) { this.parts.push(...this.splash(pt.x, pt.y, n)); this.ripple(pt.x, pt.y, 120, 1.3); }
  spawnConfetti(x, y, n) {
    const cols = ['#ffd23f', '#ff5a8a', '#4fe0ff', '#7dffa8', '#c99bff', '#ffffff'];
    for (let i = 0; i < n; i++) this.parts.push({ x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 520, vy: -160 - Math.random() * 380, g: 900, r: 5 + Math.random() * 6, life: 0.9 + Math.random() * 0.8, t: 0, col: cols[i % cols.length], square: true });
  }
  text(txt, x, y, col, size) { this.texts.push({ txt, x, y, col, size: size || 36, t: 0, life: 1.1 }); }

  // ---------------- save ----------------
  saveNow() {
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => {
      try {
        if (this.game && this.game.p !== this.p) { for (const k in this.p) if (this.game.p[k] === undefined) this.game.p[k] = this.p[k]; this.p = this.game.p; }
        window.lib.saveUserGameState && window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.p))).catch(() => {});
      } catch (e) {}
    }, 300);
  }

  // ---------------- sharing ----------------
  share() {
    const e = this.lastCatch; if (!e) return;
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1080;
    const c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#2b6fd6'); bg.addColorStop(1, '#0d2a6b');
    c.fillStyle = bg; c.fillRect(0, 0, 720, 1080);
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.08 + (i % 5) * 0.05) + ')'; c.beginPath(); c.arc((i * 173) % 720, (i * 89) % 700, 3 + (i % 4) * 2, 0, 6.2832); c.fill(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '64px "Titan One", sans-serif';
    c.fillText('BIGGER THAN ME!', 360, 100);
    c.fillStyle = '#ffe066'; c.font = '40px "Titan One", sans-serif';
    const title = this.T('shareTitle', { w: e.w, fish: this.lang === 'id' ? e.fish.id : e.fish.en });
    c.fillText(title.length > 26 ? title.slice(0, 26) + '…' : title, 360, 166);
    // fish big in the middle
    const big = Math.max(220, 240 + 120 * Math.min(1, Math.sqrt(e.w / 30)));
    drawFish(c, e.fish, 360, 470, big, { t: 1.0, mood: 'grin', dir: 1 });
    // angler below-left
    drawAngler(c, { x: 190, y: 900, s: 1.25, t: 1, look: this.look, pose: 'cheer', pull: 0 });
    // compare badge
    c.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(c, 400, 640, 250, 90, 30); c.fill();
    c.fillStyle = '#ffe066'; c.font = '44px "Titan One", sans-serif';
    c.fillText(e.bigger ? this.T('biggerX', { x: e.times.toFixed(1) }) : e.times.toFixed(1) + '×', 525, 700);
    c.fillStyle = '#fff'; c.font = '28px "Titan One", sans-serif';
    c.fillText(this.look.name, 525, 900);
    const titleStr = this.T('shareTitle', { w: e.w, fish: this.lang === 'id' ? e.fish.id : e.fish.en }).slice(0, 48);
    try {
      const p = window.lib.share && window.lib.share({ image: cv, title: titleStr, description: this.T('shareText').slice(0, 120), text: titleStr.slice(0, 140) });
      if (p && p.catch) p.catch(() => {});
    } catch (err) {}
  }

  // ---------------- loop ----------------
  startLoop() {
    const self = this;
    this.last = performance.now();
    const step = (ts) => { self.raf = requestAnimationFrame(step); self.frame(ts); };
    this.raf = requestAnimationFrame(step);
  }

  frame(ts) {
    let dt = (ts - this.last) / 1000; this.last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.11) dt = 0.11;
    this.frameDt = dt;
    if (this.mode === 'edit') { this.tsec += dt; this.drawEdit(); return; }
    // slow motion right after a catch
    if (this.slowT > 0) { this.slowT -= dt; this.timeScale = 0.32; } else this.timeScale = 1;
    const gs = dt * this.timeScale;
    this.tsec += gs;
    if (this.scan) this.stepScan();
    const g = this.game;
    g.update(gs);
    if (g.state === 'fight') {
      if (g.holding) { this.sound.ratchet(); this.haptic2Hold(); } else this.hapticStop();
    } else if (this.holdRumble) { this.hapticStop(); }
    for (const e of g.drain()) this.handleEvent(e);
    this.spotIdx = g.spot;
    this.gaugeFade = g.state === 'fight' ? Math.min(1, this.gaugeFade + dt * 8) : Math.max(0, this.gaugeFade - dt * 5);
    this.padState(g.state, g.inRun, g.holding);
    // visuals
    this.shake = Math.max(0, this.shake - dt * 46);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const q of this.ripples) { q.t += dt; }
    this.ripples = this.ripples.filter((q) => q.t < q.life);
    for (const q of this.texts) { q.t += dt; q.y -= 44 * dt; }
    this.texts = this.texts.filter((q) => q.t < q.life);
    if (this.celeb) { this.celeb.t += dt; }
    if (this.lookCardT > 0) this.lookCardT -= dt;
    if (this.camNoteT > 0) this.camNoteT -= dt;
    if (this.toastT > 0) this.toastT -= dt;
    for (const a of this.ambient) { a.x += a.v * dt; if (a.x < -120) a.x = 820; if (a.x > 820) a.x = -120; a.ph += dt; }
    this.hudT -= dt;
    if (this.hudT <= 0) { this.hudT = 0.25; this.refreshHud(); }
    this.draw();
  }

  haptic2Hold() {
    if (this.holdRumble) return; this.holdRumble = true;
    try { window.lib.haptics && window.lib.haptics.start && window.lib.haptics.start({ intensity: 0.22, sharpness: 0.75 }); } catch (e) {}
  }
  hapticStop() {
    if (!this.holdRumble) return; this.holdRumble = false;
    try { window.lib.haptics && window.lib.haptics.stop && window.lib.haptics.stop(); } catch (e) {}
  }

  // ---------------- drawing ----------------
  spot() { return SPOTS[this.spotIdx] || SPOTS[0]; }
  anglerPlace() {
    const L = (window.gameConfig && window.gameConfig.layout) || {};
    return { x: typeof L.ax === 'number' ? L.ax : 178, y: typeof L.ay === 'number' ? L.ay : 1152, s: 1.0 };
  }

  draw() {
    const c = this.ctx, g = this.game, t = this.tsec;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (this.shake > 0.4) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    drawScene(c, this.spotIdx, t, 0);
    // ambient fish deep under the water
    c.save(); c.globalAlpha = 0.16;
    for (const a of this.ambient) drawFish(c, { fam: 'slim', c1: '#0b2b55', c2: '#0b2b55', c3: '#0b2b55' }, a.x, a.y + Math.sin(a.ph) * 10, 120 * a.s, { t: a.ph, dir: a.v > 0 ? 1 : -1 });
    c.restore();

    const A = this.anglerPlace();
    const hand = handPos(A);
    let pose = 'idle', pull = 0, aim = null;
    const bob = g.bob || g.land;
    let tip = { x: hand.x + 150, y: hand.y - 150 };

    if (g.state === 'ready') {
      tip = { x: hand.x + 150, y: hand.y - 158 };
    } else if (g.state === 'charge') {
      const pw = this.ptr.power || 0;
      pose = 'cast'; aim = { x: hand.x + 140, y: hand.y - 150 - 30 * pw };
      tip = { x: hand.x + 130 - 70 * pw, y: hand.y - 150 - 34 * pw };
    } else if (g.state === 'fly') {
      pose = 'cast'; aim = bob;
      const dx = bob.x - hand.x, dy = bob.y - hand.y, L = Math.hypot(dx, dy) || 1;
      tip = { x: hand.x + dx / L * 190, y: hand.y + dy / L * 190 };
    } else if (g.state === 'wait' || g.state === 'bite') {
      const dx = bob.x - hand.x, dy = bob.y - hand.y, L = Math.hypot(dx, dy) || 1;
      tip = { x: hand.x + dx / L * 200, y: hand.y + dy / L * 200 };
      pose = g.state === 'bite' ? 'smug' : 'idle';
    } else if (g.state === 'fight') {
      pose = 'pull'; pull = Math.min(1, 0.3 + g.tension * 0.8 + (g.inRun ? 0.2 : 0));
      const tx = bob.x, ty = bob.y + 26;
      const dx = tx - hand.x, dy = ty - hand.y, L = Math.hypot(dx, dy) || 1;
      tip = { x: hand.x + dx / L * 190 - 10, y: hand.y + dy / L * 190 - 16 + g.tension * 46 };
      aim = { x: tip.x, y: tip.y };
    } else if (g.state === 'caught') {
      pose = 'cheer';
      tip = { x: hand.x + 90, y: hand.y - 200 };
    } else if (g.state === 'escaped') {
      pose = 'oops';
      tip = { x: hand.x + 100, y: hand.y - 80 };
    }

    // rod
    this.drawRod(c, hand, tip, g.state === 'fight' ? 0.3 + g.tension * 0.8 : (g.state === 'charge' ? 0.7 : 0.15));

    // line + bobber
    if (g.state === 'fly' || g.state === 'wait' || g.state === 'bite' || g.state === 'fight') {
      c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(tip.x, tip.y);
      const mx = (tip.x + bob.x) / 2, my = (tip.y + bob.y) / 2 + (g.state === 'fight' ? 10 : 60);
      c.quadraticCurveTo(mx, my, bob.x, bob.y - 12); c.stroke();
      this.drawBobber(c, bob.x, bob.y, t, 1);
    } else if (g.state === 'ready' || g.state === 'escaped') {
      this.drawBobber(c, tip.x + 4, tip.y + 48, t, 0.9);
    }

    // ripples around the bobber
    for (const q of this.ripples) {
      const u = q.t / q.life; c.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - u)).toFixed(2) + ')'; c.lineWidth = 4 * (1 - u) + 1;
      c.beginPath(); c.ellipse(q.x, q.y, q.r * (0.3 + 0.7 * u), q.r * 0.34 * (0.3 + 0.7 * u), 0, 0, 6.2832); c.stroke();
    }

    // the fish during the fight and the caught fish
    if (g.state === 'fight' && g.cur) this.drawFightingFish(c, g, t);
    if (g.state === 'caught' && g.lastCatch) this.drawCaughtFish(c, g.lastCatch, t);

    // the angler
    drawAngler(c, { x: A.x, y: A.y, s: A.s, t, look: this.look, pose, pull, aim, castT: g.state === 'charge' ? Math.min(1, (this.ptr.power || 0) + 0.2) : 0.5 });

    // cast helpers
    if (g.state === 'charge') this.drawPower(c, g, hand);
    if (g.state === 'bite') this.drawBiteRing(c, g);
    if (this.gaugeFade > 0.01) this.drawGauge(c, g, t);

    // particles
    for (const p of this.parts) {
      const u = p.t / p.life; c.globalAlpha = Math.max(0, 1 - u * u);
      c.fillStyle = p.col;
      if (p.square) { c.save(); c.translate(p.x, p.y); c.rotate(p.t * 9 + p.r); c.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); c.restore(); }
      else { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill(); }
      c.globalAlpha = 1;
    }
    // floating texts
    for (const q of this.texts) {
      const u = q.t / q.life; const sc = u < 0.18 ? 0.5 + u / 0.18 * 0.72 : 1.22 - Math.min(0.22, (u - 0.18) * 0.5);
      c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, (u - 0.6) / 0.4));
      c.translate(q.x, q.y); c.scale(sc, sc);
      c.font = q.size + 'px "Titan One", "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 9; c.strokeStyle = OUT; c.strokeText(q.txt, 0, 0); c.fillStyle = q.col; c.fillText(q.txt, 0, 0);
      c.restore();
    }

    // look card
    if (this.lookCardT > 0) this.drawLookCard(c);
    if (this.camNoteT > 0) this.drawCamNote(c);
    // toast
    if (this.toastT > 0) {
      const a = Math.min(1, this.toastT / 0.3);
      c.save(); c.globalAlpha = a;
      c.font = '30px "Titan One", sans-serif'; c.textAlign = 'center';
      const w = c.measureText(this.toastMsg).width + 56;
      roundRect(c, 360 - w / 2, 214, w, 58, 29); c.fillStyle = 'rgba(20,12,40,0.82)'; c.fill();
      c.fillStyle = '#fff'; c.fillText(this.toastMsg, 360, 248);
      c.restore();
    }
    c.restore();
  }

  drawRod(c, hand, tip, bend) {
    const mx = (hand.x + tip.x) / 2, my = (hand.y + tip.y) / 2;
    const dx = tip.x - hand.x, dy = tip.y - hand.y, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const cx = mx + nx * bend * 46, cy = my + ny * bend * 46;
    c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = 15; c.beginPath(); c.moveTo(hand.x, hand.y); c.quadraticCurveTo(cx, cy, tip.x, tip.y); c.stroke();
    c.strokeStyle = '#a26a34'; c.lineWidth = 8; c.beginPath(); c.moveTo(hand.x, hand.y); c.quadraticCurveTo(cx, cy, tip.x, tip.y); c.stroke();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 8; c.beginPath(); c.moveTo(hand.x, hand.y); c.lineTo(hand.x + dx / L * 26, hand.y + dy / L * 26); c.stroke();
    // reel
    c.fillStyle = '#d9dde8'; c.strokeStyle = OUT; c.lineWidth = 5;
    c.beginPath(); c.arc(hand.x + 12, hand.y + 18, 14, 0, 6.2832); c.fill(); c.stroke();
    c.fillStyle = '#8f97a8'; c.beginPath(); c.arc(hand.x + 12, hand.y + 18, 6, 0, 6.2832); c.fill();
  }

  drawBobber(c, x, y, t, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = OUT; c.lineWidth = 4;
    c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(0, 0, 15, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-5, -7, 3.5, 0, 6.2832); c.fill();
    c.fillStyle = OUT; c.fillRect(-2, -26, 4, 12);
    c.restore();
  }

  drawPower(c, g, hand) {
    const pw = g.power;
    // landing marker
    const lx = 392 + pw * 84, ly = 706 - pw * 176;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5; c.setLineDash([12, 12]);
    c.beginPath(); c.moveTo(hand.x + 60, hand.y - 120); c.quadraticCurveTo((hand.x + lx) / 2, Math.min(hand.y, ly) - 220, lx, ly); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = '#ffe066'; c.lineWidth = 6;
    c.beginPath(); c.ellipse(lx, ly, 46, 15, 0, 0, 6.2832); c.stroke();
    c.beginPath(); c.ellipse(lx, ly, 24, 8, 0, 0, 6.2832); c.stroke();
    // power bar near the thumb
    const bx = 640, by = 980, bh = 200;
    roundRect(c, bx, by, 34, bh, 17); c.fillStyle = 'rgba(20,12,40,0.6)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 4; c.stroke();
    const hgt = (bh - 8) * pw;
    const grd = c.createLinearGradient(0, by + bh, 0, by);
    grd.addColorStop(0, '#7dffa8'); grd.addColorStop(0.6, '#ffd23f'); grd.addColorStop(1, '#ff5a5a');
    roundRect(c, bx + 4, by + bh - 4 - hgt, 26, hgt, 13); c.fillStyle = grd; c.fill();
    c.restore();
  }

  drawBiteRing(c, g) {
    const u = Math.min(1, g.biteT / g.biteLen);
    const x = g.land.x, y = g.land.y;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 7;
    c.beginPath(); c.ellipse(x, y, 70, 24, 0, 0, 6.2832); c.stroke();
    c.strokeStyle = u > 0.27 && u < 0.73 ? '#ffe066' : '#ff5a5a'; c.lineWidth = 10;
    c.beginPath(); c.ellipse(x, y, 70 * (1 - u) + 12, 24 * (1 - u) + 5, 0, 0, 6.2832); c.stroke();
    c.restore();
  }

  drawFightingFish(c, g, t) {
    const def = g.cur.fish; const land = g.land;
    const size = 86 + 110 * Math.min(1, Math.sqrt(def.kg / 35));
    const pr = g.progress;
    const dart = g.inRun ? Math.sin(t * 12) * 54 : (g.warnT > 0 ? 0 : Math.sin(t * 9) * 14);
    const fx = land.x + (262 - land.x) * pr + dart;
    const fy = land.y + 30 + Math.sin(t * 7) * 10;
    c.save();
    drawFish(c, def, fx, fy, size, { t: t * (g.inRun ? 2.4 : 1.2), dir: -1, mood: 'grin' });
    if (g.warnT > 0) {
      const p = 1 + 0.25 * Math.sin(t * 30);
      c.translate(fx, fy - size * 0.55); c.scale(p, p);
      c.font = '64px "Titan One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 12; c.strokeStyle = OUT; c.strokeText('!', 0, 0);
      c.fillStyle = '#ffd23f'; c.fillText('!', 0, 0);
    }
    c.restore();
  }

  drawCaughtFish(c, e, t) {
    const ce = this.celeb || { t: 0, w: e.w };
    const u = Math.min(1, ce.t / 0.62);
    const size = 150 + 130 * Math.min(1, Math.sqrt(e.w / 30));
    const x = 360, y = 470 - Math.sin(u * Math.PI) * 190;
    drawFish(c, e.fish, x, y, size, { t: t * 1.4, dir: 1, mood: 'grin', angle: Math.sin(ce.t * 7) * 0.12 });
  }

  drawGauge(c, g, t) {
    const a = this.gaugeFade;
    c.save(); c.globalAlpha = a;
    const x = 96, y = 192, w = 528, h = 40;
    roundRect(c, x, y, w, h, 20); c.fillStyle = 'rgba(18,10,36,0.78)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4; c.stroke();
    const f = Math.min(1, g.tension);
    const col = f < 0.6 ? '#58df7a' : f < 0.8 ? '#ffd23f' : '#ff4d5e';
    if (f > 0.02) { roundRect(c, x + 4, y + 4, Math.max(24, (w - 8) * f), h - 8, 16); c.fillStyle = col; c.fill(); }
    // danger marks
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3;
    for (const m of [0.6, 0.8]) { c.beginPath(); c.moveTo(x + w * m, y - 4); c.lineTo(x + w * m, y + h + 4); c.stroke(); }
    // progress (how close the fish is)
    roundRect(c, x, y + h + 12, w, 14, 7); c.fillStyle = 'rgba(18,10,36,0.66)'; c.fill();
    roundRect(c, x + 2, y + h + 14, Math.max(0, (w - 4) * Math.min(1, g.progress)), 10, 5); c.fillStyle = '#59d3ff'; c.fill();
    if (g.state === 'fight' && (g.inRun || g.warnT > 0)) {
      const blink = Math.sin(t * 22) > 0 ? 1 : 0.45;
      c.globalAlpha = a * blink;
      c.font = '40px "Titan One", sans-serif'; c.textAlign = 'center';
      c.lineWidth = 8; c.strokeStyle = OUT; c.strokeText(this.T('letGo'), 360, y + h + 76);
      c.fillStyle = '#ff6b7a'; c.fillText(this.T('letGo'), 360, y + h + 76);
    }
    c.restore();
  }

  drawLookCard(c) {
    const a = Math.min(1, this.lookCardT / 0.35);
    const pop = this.lookCardT > 2.5 ? 1 + (this.lookCardT - 2.5) * 1.6 : 1;
    c.save(); c.globalAlpha = a;
    c.translate(520, 300); c.scale(pop, pop); c.translate(-520, -300);
    roundRect(c, 382, 236, 300, 128, 34); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill();
    c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
    c.fillStyle = OUT; c.textAlign = 'left'; c.font = '28px "Titan One", sans-serif';
    c.fillText(this.T('lookTitle'), 404, 288);
    c.fillStyle = '#c9386b'; c.font = '26px "Titan One", sans-serif';
    const nm = this.look.name;
    c.fillText(nm.length > 17 ? nm.slice(0, 16) + '…' : nm, 404, 330);
    // little pointer to the angler
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.beginPath(); c.arc(368, 360, 12, 0, 6.2832); c.fill();
    c.restore();
  }

  drawCamNote(c) {
    const a = Math.min(1, this.camNoteT / 0.3);
    c.save(); c.globalAlpha = a;
    const msg = this.T('camNote');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '26px "Titan One", sans-serif';
    let tw = c.measureText(msg).width;
    if (tw > 600) { c.font = Math.max(17, Math.floor(26 * 600 / tw)) + 'px "Titan One", sans-serif'; tw = c.measureText(msg).width; }
    const w = Math.min(680, tw + 52);
    roundRect(c, 360 - w / 2, 192, w, 60, 30); c.fillStyle = 'rgba(18,10,36,0.88)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#fff'; c.fillText(msg, 360, 223);
    c.restore();
  }

  // ---------------- edit mode ----------------
  initEdit() {
    const sc = this.$('editBar'); sc.className = '';
    sc.innerHTML = '<span>' + this.T('edit') + '</span>' +
      '<button class="edb" data-act="editSpot" data-dir="-1">‹</button>' +
      '<b id="edSpotName"></b>' +
      '<button class="edb" data-act="editSpot" data-dir="1">›</button>' +
      '<button class="edb wide" data-act="editReset">' + this.T('back') + '</button>';
    if (!window.gameConfig.layout) window.gameConfig.layout = {};
    if (typeof window.gameConfig.layout.ax !== 'number') window.gameConfig.layout.ax = 178;
    if (typeof window.gameConfig.layout.ay !== 'number') window.gameConfig.layout.ay = 1152;
    this.editSpot = window.gameConfig.layout.spot | 0;
    this.spotIdx = this.editSpot;
    const view = this.$('game'); const self = this;
    const pos = (e) => { const r = this.view.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    let drag = false;
    view.addEventListener('pointerdown', (e) => {
      const p = pos(e); const A = this.anglerPlace();
      if (Math.abs(p.x - A.x) < 120 && p.y > A.y - 340 && p.y < A.y + 40) { drag = true; }
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag) return; const p = pos(e);
      window.gameConfig.layout.ax = Math.max(80, Math.min(640, Math.round(p.x)));
      window.gameConfig.layout.ay = Math.max(1010, Math.min(1240, Math.round(p.y)));
    });
    window.addEventListener('pointerup', () => { drag = false; });
    this.updateEditLabel();
  }
  updateEditLabel() {
    const el = this.$('edSpotName');
    if (el) el.textContent = SPOTS[this.editSpot].name[this.lang];
    const sc = this.$('editBar');
    if (sc) { const sp = sc.querySelector('span'); if (sp) sp.textContent = this.T('editHint'); }
  }
  editMove(dir) {
    this.editSpot = (this.editSpot + dir + SPOTS.length) % SPOTS.length;
    this.spotIdx = this.editSpot;
    window.gameConfig.layout.spot = this.editSpot;
    this.updateEditLabel();
  }
  editReset() {
    window.gameConfig.layout.ax = 178; window.gameConfig.layout.ay = 1152;
  }
  drawEdit() {
    const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    drawScene(c, this.editSpot, this.tsec, 0);
    const A = this.anglerPlace(); const hand = handPos(A);
    const tip = { x: hand.x + 150, y: hand.y - 158 };
    this.drawRod(c, hand, tip, 0.15);
    this.drawBobber(c, tip.x + 4, tip.y + 48, this.tsec, 0.9);
    drawAngler(c, { x: A.x, y: A.y, s: A.s, t: this.tsec, look: this.look, pose: 'smug' });
    // drag handle ring
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.setLineDash([10, 10]);
    c.beginPath(); c.ellipse(A.x, A.y - 110, 110, 170, 0, 0, 6.2832); c.stroke(); c.setLineDash([]);
  }
}
