// Chew Quietly! app: state machine, input, effects and rendering glue.
import { W, H, Sim } from './sim.js';
import { placeAt, LOOKS, snackLabel } from './data.js';
import { Sound } from './sound.js';
import { drawRoom, drawTeacher, drawKid, drawDesk, drawSnack, text, rr, circ, ell, paint, TAU, INK } from './draw.js';
import { UI } from './ui.js';
import { say, sayPair, fill, getLang } from './words.js';
import { Editor } from './editor.js';

function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dayIndex() {
  const k = dayKey(); let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return 2 + (h % 10);
}
function defaultData() {
  return { v: 1, best: 0, bestSnack: 0, looks: ['chomper'], look: 'chomper', runs: 0, daily: { d: '', best: 0 }, set: { sound: true, buzz: true } };
}
function snackSize(kind) {
  return { machine: 156, table: 168, melon: 156, cake: 150, board: 158, lunchbox: 148, trophy: 150 }[kind] || 140;
}

export class App {
  constructor(mode) {
    this.mode = mode;
    this.cv = document.getElementById('view');
    this.ctx = this.cv.getContext('2d');
    this.ui = new UI(document.getElementById('ui'), (a, el) => this.action(a, el));
    this.sound = new Sound();
    this.data = defaultData();
    this.cfg = window.gameConfig || (window.gameConfig = {});
    if (!this.cfg.tuning || typeof this.cfg.tuning !== 'object') this.cfg.tuning = {};
    if (this.cfg.tuning.chew === undefined) this.cfg.tuning.chew = 1;
    if (this.cfg.tuning.pace === undefined) this.cfg.tuning.pace = 1;
    if (!this.cfg.edit || typeof this.cfg.edit !== 'object') this.cfg.edit = {};
    const ed = this.cfg.edit;
    if (ed.place === undefined) ed.place = 0;
    if (ed.kidX === undefined) ed.kidX = 360;
    if (ed.teacherX === undefined) ed.teacherX = 360;
    if (ed.snackX === undefined) ed.snackX = 360;
    if (ed.snackY === undefined) ed.snackY = 848;

    this.state = 'load';
    this.t = 0; this.slowT = 0; this.shake = 0; this.flash = 0; this.whiteFlash = 0;
    this.pops = []; this.crumbs = []; this.confetti = [];
    this.swallowT = 0; this.shoutT = 0; this.snackPop = 0;
    this.prevTs = 'write'; this.boardLines = 2; this.runStartT = 0;
    this.ptrChew = null;
    this.choices = [];
    this.returnScreen = 'title';
    this.dailyIndex = dayIndex();
    this.sim = new Sim({ dailyIndex: this.dailyIndex, emit: (k, p) => this.onSim(k, p) });
    this.sim.chewMul = this.cfg.tuning.chew || 1;
    this.sim.pace = this.cfg.tuning.pace || 1;
    if (mode === 'edit') {
      this.editor = new Editor(this);
      this.bindEditor();
    } else {
      this.bindInput();
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pauseGame(); });
      window.addEventListener('blur', () => { if (this.state === 'play') this.pauseGame(); });
    }
    this.last = performance.now();
    this.frame = this.frame.bind(this);
  }

  async init() {
    try {
      const r = await window.lib.getUserGameState();
      if (r && r.state && typeof r.state === 'object') {
        const s = r.state;
        this.data.best = Math.max(0, s.best | 0);
        this.data.bestSnack = Math.max(0, s.bestSnack | 0);
        this.data.runs = Math.max(0, s.runs | 0);
        if (Array.isArray(s.looks)) this.data.looks = s.looks.filter((x) => typeof x === 'string');
        if (typeof s.look === 'string') this.data.look = s.look;
        if (s.daily && typeof s.daily === 'object') this.data.daily = { d: String(s.daily.d || ''), best: s.daily.best | 0 };
        if (s.set && typeof s.set === 'object') { this.data.set.sound = s.set.sound !== false; this.data.set.buzz = s.set.buzz !== false; }
      }
    } catch (e) { /* start fresh */ }
    const today = dayKey();
    if (this.data.daily.d !== today) { this.data.daily = { d: today, best: 0 }; }
    this.refreshUnlocks();
    if (LOOKS.every((l) => l.id !== this.data.look) || this.data.looks.indexOf(this.data.look) < 0) this.data.look = 'chomper';
    this.sound.setOn(this.data.set.sound);
    this.ui.soundIcon(this.data.set.sound);
    if (this.mode === 'edit') { this.state = 'edit'; this.editor.refresh(); }
    else { this.gotoTitle(); }
    const w = document.getElementById('wait'); if (w) w.className = '';
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }
  stop() { this.dead = true; this.sound.chalk(0); this.sound.stop && this.sound.stop(); }

  refreshUnlocks() {
    LOOKS.forEach((l) => { if (this.data.bestSnack >= l.unlock && this.data.looks.indexOf(l.id) < 0) this.data.looks.push(l.id); });
  }
  save() {
    if (this.mode === 'edit') return;
    const d = this.data;
    try {
      const p = window.lib.saveUserGameState({ v: 1, best: d.best, bestSnack: d.bestSnack, looks: d.looks.slice(0, 12), look: d.look, runs: d.runs, daily: d.daily, set: d.set });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  }
  look() { return LOOKS.find((l) => l.id === this.data.look) || LOOKS[0]; }

  // ---------- screens -----------------------------------------------------
  gotoTitle() {
    this.state = 'title';
    this.sim.setChewing(false);
    this.sound.chalk(0);
    ['pick', 'pause', 'over', 'board', 'looks'].forEach((n) => this.ui.show(n, false));
    this.ui.show('hud', false);
    this.ui.hint('');
    this.ui.drawTitle({ best: this.data.best, bestSnack: this.data.bestSnack ? snackLabel(this.data.bestSnack - 1, getLang()) : '' });
    this.ui.show('title', true);
  }
  startRun() {
    this.sound.start(); this.sound.resume();
    this.sim.chewMul = this.cfg.tuning.chew || 1;
    this.sim.pace = this.cfg.tuning.pace || 1;
    this.sim.reset();
    this.pops.length = 0; this.crumbs.length = 0; this.confetti.length = 0;
    this.shake = 0; this.flash = 0; this.whiteFlash = 0; this.slowT = 0;
    this.swallowT = 0; this.shoutT = 0; this.snackPop = 1;
    this.prevTs = this.sim.ts; this.boardLines = 2;
    this.runStartT = this.t;
    this.newBest = false;
    this.ptrChew = null;
    ['title', 'pick', 'pause', 'over', 'board', 'looks'].forEach((n) => this.ui.show(n, false));
    this.ui.show('hud', true);
    this.ui.soundIcon(this.data.set.sound);
    this.state = 'play';
    this.sound.startBlip();
    this.data.runs++;
    this.save();
    this.ui.hud(this.sim);
  }
  pauseGame() {
    if (this.state !== 'play') return;
    this.sim.setChewing(false); this.ptrChew = null;
    this.state = 'pause';
    this.sound.chalk(0);
    this.ui.drawPause(this.data.set);
    this.ui.show('pause', true);
  }
  resumeGame() {
    if (this.state !== 'pause') return;
    this.state = 'play'; this.ui.show('pause', false); this.last = performance.now();
  }
  openPick() {
    this.choices = this.sim.upgradeChoices();
    if (!this.choices.length) { this.sim.nextSnack(); this.state = 'play'; return; }
    this.state = 'pick';
    this.ui.drawPick(this.choices, snackLabel(this.sim.snackIndex + 1, getLang()), this.sim.snackIndex + 2);
    this.ui.show('pick', true);
    this.sound.chalk(0);
    this.save();
  }
  endRun() {
    if (this.state === 'over') return;
    this.state = 'over';
    this.sound.chalk(0);
    this.ui.hint('');
    const score = this.sim.score;
    const snacksDone = this.sim.snacksDone;
    this.newBest = score > this.data.best;
    if (this.newBest) this.data.best = score;
    if (snacksDone > this.data.bestSnack) { this.data.bestSnack = snacksDone; this.refreshUnlocks(); }
    if (score > this.data.daily.best) this.data.daily.best = score;
    this.data.look = this.data.look;
    this.save();
    this.ui.drawOver({
      score, best: this.data.best, newBest: this.newBest, by: this.sim.teacherName(),
      snacksDone, bestSnackName: snacksDone > 0 ? snackLabel(snacksDone - 1, getLang()) : '', rank: 0,
    });
    this.ui.show('over', true);
    this.sound.over();
    const sc = score;
    try {
      const p = window.lib.addPlayerScoreToLeaderboard(sc);
      if (p && p.then) p.then((r) => { if (r && r.userRank) this.ui.rank(r.userRank); }).catch(() => {});
    } catch (e) { /* ignore */ }
  }
  async openBoard() {
    this.returnScreen = this.state === 'over' ? 'over' : 'title';
    this.ui.show('board', true);
    this.ui.drawBoard([], 0);
    try {
      const r = await window.lib.getTopNEntriesFromLeaderboard(8);
      this.ui.drawBoard((r && r.entries) || [], 0);
    } catch (e) { this.ui.drawBoard([], 0); }
  }
  openLooks() {
    this.returnScreen = 'title';
    this.ui.drawLooks(this.data.looks, this.data.look, this.data.bestSnack);
    this.ui.show('looks', true);
  }

  // ---------- actions -----------------------------------------------------
  action(act, el) {
    this.sound.start(); this.sound.resume();
    if (act === 'play' || act === 'again') { this.startRun(); return; }
    if (act === 'pause') { this.pauseGame(); return; }
    if (act === 'resume') { this.resumeGame(); return; }
    if (act === 'menu') { this.sound.tick(); this.gotoTitle(); return; }
    if (act === 'sound') {
      this.data.set.sound = !this.data.set.sound; this.sound.setOn(this.data.set.sound);
      this.ui.soundIcon(this.data.set.sound);
      if (this.state === 'pause') this.ui.drawPause(this.data.set);
      this.save(); return;
    }
    if (act === 'buzz') {
      this.data.set.buzz = !this.data.set.buzz;
      if (this.state === 'pause') this.ui.drawPause(this.data.set);
      this.save(); return;
    }
    if (act === 'looks') { this.sound.tick(); this.openLooks(); return; }
    if (act === 'look') {
      const id = el.getAttribute('data-id');
      if (this.data.looks.indexOf(id) >= 0) { this.data.look = id; this.sound.pick(); this.save(); this.ui.drawLooks(this.data.looks, this.data.look, this.data.bestSnack); }
      return;
    }
    if (act === 'closeLooks' || act === 'closeBoard') { this.sound.tick(); this.ui.show('looks', false); this.ui.show('board', false); return; }
    if (act === 'board') { this.sound.tick(); this.openBoard(); return; }
    if (act === 'share' || act === 'shareSnack') {
      this.sound.tick();
      const canvas = this.makeShare(act === 'share');
      const text = act === 'share'
        ? say('shareSnack', Math.max(1, this.sim.snacksDone))
        : say('shareText', snackLabel(this.sim.snackIndex, getLang()));
      try {
        const p = window.lib.share && window.lib.share({ image: canvas, title: say('shareTitle'), description: say('shareDesc'), text });
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* ignore */ }
      return;
    }
    if (act === 'pick') {
      const id = el.getAttribute('data-id');
      if (!this.choices.some((c) => c.id === id)) return;
      this.sound.pick(); this.buzz('success');
      this.ui.show('pick', false);
      this.sim.applyUpgrade(id);
      this.state = 'play';
      this.last = performance.now();
      for (let i = 0; i < 14; i++) this.confetti.push(this.newConfetti(360, 640));
      this.save();
      return;
    }
  }

  // ---------- input -------------------------------------------------------
  bindInput() {
    const cv = this.cv;
    const down = (ev) => {
      if (this.state !== 'play') return;
      if (ev.pointerId !== undefined && this.ptrChew !== null) return;
      this.ptrChew = ev.pointerId === undefined ? -1 : ev.pointerId;
      if (ev.preventDefault) ev.preventDefault();
      this.chewDown();
    };
    const up = (ev) => {
      if (this.ptrChew === null) return;
      if (ev && ev.pointerId !== undefined && ev.pointerId !== this.ptrChew) return;
      this.ptrChew = null;
      this.chewUp();
    };
    cv.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (ev) => {
      if (ev.code === 'Space' && !ev.repeat) {
        if (this.state === 'play') { this.ptrChew = -2; this.chewDown(); } else if (this.state === 'title') this.startRun();
        ev.preventDefault();
      }
      if (ev.code === 'Escape' && this.state === 'play') this.pauseGame();
    });
    window.addEventListener('keyup', (ev) => { if (ev.code === 'Space' && this.ptrChew === -2) { this.ptrChew = null; this.chewUp(); } });
  }
  chewDown() {
    if (this.state !== 'play') return;
    this.sound.start(); this.sound.resume();
    this.sim.setChewing(true);
  }
  chewUp() { this.sim.setChewing(false); }
  bindEditor() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (ev) => this.editor.down(ev));
    cv.addEventListener('pointermove', (ev) => this.editor.move(ev));
    cv.addEventListener('pointerup', () => this.editor.up());
    cv.addEventListener('pointercancel', () => this.editor.up());
  }


  // ---------- sim events --------------------------------------------------
  onSim(kind, p) {
    if (this.mode === 'edit') return;
    if (kind === 'chomp') {
      this.sound.chomp(p && p.pitch || 0);
      for (let i = 0; i < 2; i++) this.spawnCrumb(360 + (Math.random() - 0.5) * 50, 826 + (Math.random() - 0.5) * 20);
      this.buzz('tick');
    } else if (kind === 'gulp') {
      this.sound.gulp(); this.swallowT = 0.34; this.shake = Math.min(0.35, this.shake + 0.12);
      this.pop('+' + p.value, 360, 780, 40, '#ffe05a', 0.7);
      for (let i = 0; i < 8; i++) this.spawnCrumb(360 + (Math.random() - 0.5) * 90, 824 + (Math.random() - 0.5) * 30);
      this.buzz('tap');
    } else if (kind === 'snackDone') {
      this.sound.snackDone(p.snack.lap || 0); this.buzz('success');
      this.whiteFlash = 0.55; this.shake = Math.max(this.shake, 0.45);
      for (let i = 0; i < 26; i++) this.confetti.push(this.newConfetti(360, 700));
      this.pop(say('gulp'), 360, 690, 56, '#ffffff', 0.9);
      this.pop('+' + p.bonus, 360, 760, 46, '#ffd23a', 0.9);
    } else if (kind === 'caught') {
      this.sound.caught(); this.buzz('error');
      this.shake = 0.7; this.flash = 0.85; this.slowT = 0.42; this.shoutT = 1.15;
      this.sim.setChewing(false);
      for (let i = 0; i < 16; i++) this.spawnCrumb(360 + (Math.random() - 0.5) * 120, 820 + (Math.random() - 0.5) * 40);
      this.pop(say('caught'), 360, 600, 64, '#ff5a4f', 1.1);
      this.sound.chalk(0);
    } else if (kind === 'phew') {
      this.sound.phew(); this.sound.closeCall(); this.buzz('tick');
      this.slowT = 0.22; this.whiteFlash = 0.25;
      this.pop(say('close'), 360, 720, 36, '#9ff5ff', 0.9);
      this.pop('+' + p.value, 360, 766, 32, '#ffd23a', 0.9);
    } else if (kind === 'heart') {
      this.sound.heart();
      this.pop('\u2665 +1', 486, 90, 44, '#ff6f91', 0.9);
    } else if (kind === 'snack') {
      this.snackPop = 1; this.boardLines = 1 + (p.index % 3);
      if (p.index > 0) {
        this.pop(snackLabel(p.index, getLang()), 360, 636, 44, '#ffffff', 1.2);
        if (p.double) this.pop('x2 ' + say('daily'), 360, 690, 38, '#ffd23a', 1.2);
        if (p.index % 3 === 0) {
          const pl = placeAt(p.index).name[getLang() === 'id' ? 1 : 0];
          this.pop(pl, 360, 512, 40, '#bff2ff', 1.4);
        }
      }
    }
  }
  pop(str, x, y, size, color, life) {
    let dy = 0;
    for (const p of this.pops) if (Math.abs((p.y0 === undefined ? p.y : p.y0) - y) < 44) dy += Math.round(size * 0.92);
    this.pops.push({ str, x, y: y - dy, y0: y, size, color, age: 0, life: life || 0.8 });
  }
  spawnCrumb(x, y) {
    this.crumbs.push({
      x, y, vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 280 - 40, r: 4 + Math.random() * 6,
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, c: ['#e0a766', '#ffd23a', '#fff3c4', '#c98a4b'][(Math.random() * 4) | 0], age: 0, life: 0.8 + Math.random() * 0.4,
    });
  }
  newConfetti(x, y) {
    return {
      x, y, vx: (Math.random() - 0.5) * 560, vy: -160 - Math.random() * 460, r: 6 + Math.random() * 8,
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 18, c: ['#ffd23a', '#ff5a7a', '#5ad1ff', '#8fdc7a', '#b44bd6', '#fff'][(Math.random() * 6) | 0], age: 0, life: 1.1 + Math.random() * 0.6,
    };
  }
  buzz(preset) { if (this.data.set.buzz && window.lib && window.lib.haptics && window.lib.haptics.play) { try { window.lib.haptics.play(preset); } catch (e) { /* ignore */ } } }

  // ---------- loop --------------------------------------------------------
  frame(now) {
    if (this.dead) return;
    let dt = (now - this.last) / 1000; this.last = now;
    if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
    this.tick(dt);
    this.draw();
    requestAnimationFrame(this.frame);
  }
  tick(dt) {
    this.t += dt;
    if (this.mode === 'edit') { this.updateFx(dt); return; }
    if (this.state === 'play') {
      this.sim.chewMul = this.cfg.tuning.chew || 1;
      this.sim.pace = this.cfg.tuning.pace || 1;
      let scale = 1;
      if (this.slowT > 0) { this.slowT -= dt; scale = 0.38; }
      this.sim.update(dt * scale);
      const sim = this.sim;
      this.sound.chalk(sim.phase === 'play' && sim.ts === 'write' ? 1 : 0);
      if (sim.ts !== this.prevTs) {
        if (sim.ts === 'turn' || sim.ts === 'peekTurn') { this.sound.warn(); this.buzz('warning'); }
        if (sim.ts === 'watch' || sim.ts === 'peekWatch') { this.sound.tone('sine', 140, 90, 0.16, 0.22); }
        if (this.prevTs === 'write' && (sim.ts === 'turn' || sim.ts === 'peekTurn')) this.boardLines++;
        this.prevTs = sim.ts;
      }
      this.ui.hud(sim);
      if (sim.snackIndex === 0 && sim.phase === 'play') {
        const d = sim.danger();
        this.ui.hint(d > 0.45 ? '<span class="stop">' + say('stop') + '</span>' : say('hold'));
      } else if (sim.phase === 'play' && sim.hearts === sim.maxHearts && sim.snackIndex < 3 && sim.bitesDone === 0 && sim.ts === 'watch') {
        this.ui.hint('<span class="stop">' + say('stop') + '</span>');
      } else this.ui.hint('');
      if (sim.phase === 'pick' && this.state === 'play') this.openPick();
      if (sim.phase === 'over' && this.state === 'play') this.endRun();
    } else {
      this.sound.chalk(0);
    }
    this.updateFx(dt);
  }
  updateFx(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.whiteFlash = Math.max(0, this.whiteFlash - dt * 3.2);
    this.swallowT = Math.max(0, this.swallowT - dt);
    this.shoutT = Math.max(0, this.shoutT - dt);
    this.snackPop = Math.max(0, this.snackPop - dt * 3.2);
    for (const arr of [this.pops, this.crumbs, this.confetti]) {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i]; p.age += dt;
        if (p.age >= p.life) { arr.splice(i, 1); continue; }
        if (p.vx !== undefined) { p.vy += 1250 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      }
    }
  }

  // ---------- drawing -----------------------------------------------------
  draw() {
    const ctx = this.ctx;
    const sim = this.sim;
    const editMode = this.mode === 'edit';
    const titleMode = this.state === 'title';
    const idx = editMode ? (this.cfg.edit.place | 0) : (titleMode ? 0 : sim.snackIndex);
    const place = placeAt(idx);
    const look = editMode && this.cfg.edit.look ? (LOOKS.find((l) => l.id === this.cfg.edit.look) || this.look()) : this.look();
    const ed = this.cfg.edit;
    const kidX = editMode ? ed.kidX : 360;
    const teacherX = editMode ? ed.teacherX : 360;
    const snackX = editMode ? ed.snackX : 360;
    const snackY = editMode ? ed.snackY : 848;

    ctx.save();
    if (this.shake > 0 && !editMode) ctx.translate((Math.random() - 0.5) * 18 * this.shake, (Math.random() - 0.5) * 18 * this.shake);
    // scene
    const writing = editMode || titleMode ? true : sim.ts === 'write';
    drawRoom(ctx, place, { t: this.t, night: idx >= 24, lines: this.boardLines, writing, night2: false });

    const kin = editMode || titleMode ? 0 : sim.turnKin();
    const watching = !editMode && !titleMode && sim.eyesOn();
    drawTeacher(ctx, place.teacher, {
      x: teacherX, y: 748, t: this.t, kin, writing,
      watching, shout: this.shoutT > 0 ? Math.min(1, this.shoutT) : 0,
      jump: this.shoutT > 0.7 ? -(this.shoutT - 0.7) * 120 : 0,
    });

    // warning bubble / sight line from the teacher
    if (!editMode && !titleMode && this.state !== 'over') {
      const d = sim.danger();
      if (d > 0.05 && sim.phase === 'play') {
        applyDanger(ctx, d, this.t);
        drawAlert(ctx, teacherX, 250, d, this.t);
      }
    }

    // kid
    const mood = sim.phase === 'caught' || (sim.phase === 'over') ? 'caught' : this.swallowT > 0 ? 'gulp' : (sim.chewing && sim.phase === 'play') ? 'chew' : 'idle';
    const puff = editMode || titleMode ? 0.15 : (sim.phase === 'caught' || sim.phase === 'over' ? 0.1 : (0.18 + 0.62 * sim.chew + (this.swallowT > 0 ? 0.35 * Math.sin(this.swallowT * 9) : 0)));
    const lookUp = !editMode && !titleMode && (sim.danger() > 0.3 || sim.eyesOn());
    drawKid(ctx, look, { x: kidX, y: 735, t: this.t, chew: titleMode || editMode ? 0 : sim.chew, chompT: sim.chompT, mood, puff, lookUp });
    drawDesk(ctx, { x: 360, t: this.t });

    // arms and snack
    const sz = (titleMode || editMode ? 140 : snackSize(sim.snack.kind)) * (1 + 0.22 * this.snackPop);
    const eating = !editMode && !titleMode && sim.phase === 'play' && sim.chewing;
    const sy = snackY - (eating ? 16 + Math.abs(Math.sin(sim.chompT * 3.1)) * 10 : 0) + (this.swallowT > 0 ? -8 : 0);
    const sx = snackX + (eating ? Math.sin(this.t * 11) * 3 : 0);
    const eaten = titleMode || editMode ? 0 : sim.bitesDone / Math.max(1, sim.bitesTotal);
    const snackKind = titleMode || editMode ? 'sandwich' : sim.snack.kind;
    // kid's hands behind the snack
    ctx.save();
    ctx.globalAlpha = 0.95;
    const arm = (side) => {
      const ax = kidX + side * 128, ay = 900;
      const hx = sx + side * (sz * 0.42), hy = sy + sz * 0.18;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + side * 24, (ay + hy) / 2 + 16, hx, hy);
      paint(ctx, null, 30, INK); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + side * 24, (ay + hy) / 2 + 16, hx, hy); paint(ctx, null, 18, look.color);
      circ(ctx, hx, hy, 17, '#f6c9a0', 7);
    };
    arm(-1); arm(1);
    ctx.restore();
    drawSnack(ctx, snackKind, sx, sy, sz, eaten, { golden: !titleMode && !editMode && sim.double, rot: eating ? Math.sin(sim.chompT * 3.1) * 0.05 : Math.sin(this.t * 1.7) * 0.02 });

    // chew ring
    if (!editMode && !titleMode && sim.phase === 'play' && (sim.chewing || sim.chew > 0.02)) {
      const r = sz * 0.68 + 16;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(43,34,51,.22)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, sim.chew)); ctx.lineWidth = 12; ctx.strokeStyle = '#ffd23a'; ctx.lineCap = 'round'; ctx.stroke();
    }

    // effects
    this.drawFx(ctx);

    // danger vignette while the teacher is looking
    if (!editMode && !titleMode && this.state !== 'over' && sim.phase === 'play') {
      const d = sim.danger();
      if (d > 0.45) {
        const a = (d - 0.45) / 0.55;
        const vg = ctx.createRadialGradient(360, 640, 340, 360, 640, 760);
        vg.addColorStop(0, 'rgba(255,60,60,0)'); vg.addColorStop(1, 'rgba(255,40,40,' + (0.42 * a).toFixed(3) + ')');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      }
    }
    if (this.whiteFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (this.whiteFlash * 0.55).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    if (this.flash > 0) { ctx.fillStyle = 'rgba(255,50,50,' + (this.flash * 0.4).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();

    if (editMode) this.editor.draw(ctx);
  }

  drawFx(ctx) {
    for (const p of this.crumbs) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      rr(ctx, -p.r, -p.r * 0.7, p.r * 2, p.r * 1.4, 3); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (const p of this.confetti) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.c; rr(ctx, -p.r, -p.r * 0.5, p.r * 2, p.r, 3); ctx.fill(); ctx.restore();
    }
    for (const p of this.pops) {
      const k = p.age / p.life;
      const sc = k < 0.15 ? 0.5 + (k / 0.15) * 0.7 : 1.2 - Math.min(0.2, (k - 0.15) * 0.4);
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      ctx.translate(p.x, p.y - k * 46); ctx.scale(sc, sc);
      text(ctx, p.str, 0, 0, p.size, p.color, INK);
      ctx.restore();
    }
  }

  // ---------- share -------------------------------------------------------
  makeShare(afterRun) {
    const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
    const ctx = c.getContext('2d');
    const sim = this.sim;
    const idx = afterRun ? Math.max(0, sim.snackIndex) : sim.snackIndex;
    const place = placeAt(idx);
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, place.wall); g.addColorStop(0.68, place.wall2); g.addColorStop(0.68, place.floor); g.addColorStop(1, place.floor2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1080);
    rr(ctx, 170, 116, 380, 176, 16); paint(ctx, '#9a6a3c', 8); rr(ctx, 182, 128, 356, 152, 8); paint(ctx, place.board, 5);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.moveTo(212, 172 + r * 48); for (let i = 0; i < 8; i++) ctx.quadraticCurveTo(226 + i * 38, 158 + r * 48 + (i % 2) * 26, 238 + i * 38, 172 + r * 48); ctx.stroke(); }
    text(ctx, sayPair('title').join(' '), 360, 70, 62, '#ffd23a', INK);
    drawTeacher(ctx, place.teacher, { x: 360, y: 452, t: 1, kin: 1, watching: true, writing: false, scale: 0.62, shout: afterRun ? 0.85 : 0.2 });
    const cap = afterRun ? say('shareSnack', Math.max(1, sim.snacksDone)) : say('shareText', snackLabel(sim.snackIndex, getLang()));
    wrapText(ctx, cap, 360, 492, 30, '#ffffff', INK, 640);
    text(ctx, String(sim.score), 360, 596, 92, '#ffd23a', INK);
    text(ctx, say('score'), 360, 660, 30, '#ffffff', INK);
    const look = this.look();
    drawKid(ctx, look, { x: 300, y: 770, t: 0.5, chew: 1, chompT: 0, mood: 'happy', puff: 1.1, lookUp: false });
    drawDesk(ctx, { t: 0 });
    drawSnack(ctx, afterRun ? 'sandwich' : sim.snack.kind, 575, 812, 156, 0.05, { golden: !afterRun && sim.double, rot: 0.2 });
    return c;
  }

}

function wrapText(ctx, str, x, y, size, fill, stroke, maxW) {
  ctx.save();
  ctx.font = '900 ' + size + 'px "Titan One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const words = String(str).split(' ');
  const lines = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  lines.forEach((l, i) => text(ctx, l, x, y + i * (size * 1.12) - ((lines.length - 1) * size * 0.56), size, fill, stroke));
}

function applyDanger(ctx, d, t) {
  // a soft red frame that grows as the teacher's eyes land
  const a = Math.max(0, d - 0.4) * 0.9;
  if (a <= 0) return;
  ctx.save();
  ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(255,70,60,' + Math.min(0.85, a).toFixed(3) + ')';
  ctx.strokeRect(13, 13, W - 26, H - 26);
  ctx.restore();
}

function drawAlert(ctx, x, y, d, t) {
  // "!" bubble that pops over the teacher while turning
  const bounce = Math.sin(t * 22) * 4;
  const s = 0.7 + Math.min(0.35, d * 0.5);
  ctx.save(); ctx.translate(x + 96, y + bounce); ctx.scale(s, s);
  circ(ctx, 0, 0, 38, '#ffd23a', 8); text(ctx, '!', 0, 3, 54, '#e94f4f', INK);
  ctx.restore();
}
