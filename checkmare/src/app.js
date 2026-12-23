// Ties the parts together: start-up, the menus, and the road from one level to the next.
import { Color, Vector3 } from '../vendor/three.js';
import { Mind } from './ai.js';
import { Clock, ease } from './clock.js';
import { Editor } from './editor.js';
import { Match } from './match.js';
import { Choreography } from './moves.js';
import { Progress } from './progress.js';
import { ORDER, REALMS, levelAt } from './realms.js';
import { Sound } from './sound.js';
import { Stage, spot } from './stage.js';
import { UI } from './ui.js';

const DAWN = '#ffd9a0';

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig;
    this.config.tuning = { undos: 3, hints: 3, music: 0.4, pace: 1, light: 1, quality: 'auto', ...this.config.tuning };
    this.view = document.getElementById('view');
    this.stage = new Stage(this.view, this.config.tuning.quality);
    this.clock = new Clock();
    this.moves = new Choreography(this);
    this.sound = new Sound(this.config.tuning.music);
    this.progress = new Progress();
    this.mind = new Mind();
    this.ui = new UI(this);
    this.undo = [];
  }

  async start() {
    this.listen(this.view, 'pointerdown', (e) => { this.sound.start(); e.preventDefault(); this.down(e); });
    this.listen(this.view, 'pointermove', (e) => this.drag(e));
    this.listen(window, 'pointerup', (e) => this.up(e));
    this.listen(document, 'visibilitychange', () => this.sound.apply());
    this.listen(window, 'keydown', (e) => this.key(e));
    this.loop();
    if (this.mode === 'edit') {
      await this.stage.army('dawn');
      this.editor = new Editor(this);
      await this.editor.open();
      this.ready();
      return;
    }
    const court = this.stage.army('dawn');
    await this.progress.load();
    if (this.stopped) return;
    this.sound.on = this.progress.data.sound;
    const level = levelAt(this.config, this.progress.data.level);
    try {
      await Promise.all([court, this.stage.army(level.realm)]);
      // Someone new goes straight to the board.
      if (!this.progress.data.taught && level.n === 1) await this.enter(level, null, true);
      else await this.home();
    } catch (e) {
      window.lib.log(`could not start: ${e.message}`);
      document.getElementById('wait').classList.add('stuck');
      return;
    }
    this.ready();
  }

  ready() {
    this.opened = performance.now();
    document.getElementById('wait').classList.remove('on');
  }

  listen(target, type, fn) {
    target.addEventListener(type, fn, { passive: false });
    this.undo.push(() => target.removeEventListener(type, fn));
  }

  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.undo.forEach((f) => f());
    this.match?.stop();
    this.mind.stop();
    this.sound.stop();
    this.stage.dispose();
  }

  loop() {
    let last = performance.now();
    const tick = (now) => {
      if (this.stopped) return;
      this.frame = requestAnimationFrame(tick);
      const ms = now - last;
      last = now;
      const dt = Math.min(0.11, Math.max(0, ms / 1000));
      this.clock.update(dt * this.config.tuning.pace);
      this.stage.update(dt * (this.clock.speed < 1 ? 0.5 : 1));
      if (this.stage.realm) { this.stage.render(dt); this.stage.judge(ms); }
    };
    this.frame = requestAnimationFrame(tick);
  }

  // ---- armies ----

  looks(level) {
    const realm = REALMS[level.realm];
    const d = level.dread;
    this.look = {
      1: { ...this.stage.finish(this.progress.data.finish), glow: 0.9, pulse: 0.15, fire: DAWN },
      '-1': { lift: realm.lift, glow: realm.glow, uGlow: { value: realm.glow * (0.75 + 0.6 * d) }, pulse: 0.15 + 0.25 * d, fire: realm.blood, size: { 6: level.boss ? 1.08 : 1 }, ...(level.twist || {}) },
    };
    this.calm = this.look[-1].uGlow.value;
  }

  make(side, kind, square) {
    const name = side > 0 ? 'dawn' : this.level.realm;
    return this.stage.piece(name, this.armies[side], side, kind, square, this.look[side]);
  }

  // Eyes flare when one of theirs is taken.
  stirEnemy(side) {
    if (side > 0) return;
    const { uGlow } = this.look[-1];
    this.clock.run(0.7, (t) => { uGlow.value = this.calm * (1 + 2.2 * (1 - t) ** 2); });
  }

  lift(piece, free) {
    if (!piece) return;
    const { fx } = piece;
    fx.uFire.value.set('#6db8ff');
    this.clock.run(0.26, (t) => {
      if (piece.busy) { fx.uFlash.value = 0; return; }
      piece.mesh.position.y = Math.sin(t * Math.PI) * (free ? 0.16 : 0.03);
      piece.mesh.rotation.z = free ? 0 : Math.sin(t * Math.PI * 4) * 0.06;
      fx.uFlash.value = Math.sin(t * Math.PI) * 0.5;
      this.stage.stir();
    });
  }

  // ---- the road ----

  async prepare(level) {
    this.level = level;
    const [mine, theirs] = await Promise.all([this.stage.army('dawn'), this.stage.enter(level.realm, level.dread, this.config.tuning.light)]);
    this.armies = { 1: mine, '-1': theirs };
    this.looks(level);
    this.sound.song(REALMS[level.realm].music);
  }

  // Brings up a level. The enemy army burns into being while the camera settles.
  async enter(level, saved, first = false) {
    this.match?.stop();
    this.clock.clear();
    this.clock.speed = 1;
    this.mind.forget();
    const { stage } = this;
    const run = (this.run = {});
    await this.prepare(level);
    if (this.stopped || run !== this.run) return;
    const match = (this.match = new Match(this, level, saved));
    match.place();
    stage.unmark();
    stage.warm(this.armies[-1], this.look[-1]);
    this.ui.play(level);
    this.ui.hud(match);
    const { home } = stage;
    stage.shoot(new Vector3(0, 4.6, 3.4), new Vector3(0, 0.7, -3.4));
    stage.post.final.uniforms.dark.value = first ? 0 : 1;
    stage.post.final.uniforms.hurt.value = 0;
    const foes = [...stage.pieces].filter((p) => p.side < 0).sort((a, b) => a.square - b.square);
    const own = [...stage.pieces].filter((p) => p.side > 0).sort((a, b) => a.square - b.square);
    this.sound.play('sfx_rise', 0.9);
    this.clock.run(0.45, (t) => { stage.post.final.uniforms.dark.value = Math.min(stage.post.final.uniforms.dark.value, 1 - t); });
    this.moves.rise(own, DAWN, 0.45, 0.03);
    const risen = this.moves.rise(foes, REALMS[level.realm].blood, 0.6, 0.06);
    const flight = this.clock.wait(first ? 0.25 : 0.5).then(() => this.moves.glide(home.pos, home.look, 0.95));
    this.arrived = Promise.all([risen, flight]).then(() => {
      if (run !== this.run) return;
      match.begin();
      if (!this.progress.data.taught && level.n === 1 && !match.moves) this.teach();
    });
  }

  // The first move is shown, not told.
  teach() {
    const show = () => {
      if (this.match?.moves || this.stopped || this.ui.name !== 'hud') { this.ui.hand(null); return; }
      this.ui.hand([this.stage.where(5, 0.4), this.stage.where(13, 0)]);
    };
    show();
    this.teaching = true;
  }

  saveMatch() {
    const { match, progress } = this;
    if (match.moves && !progress.data.taught) progress.data.taught = true;
    if (match.moves) { this.ui.hand(null); progress.data.match = match.snapshot(); progress.save(); }
  }

  async ended(match, over, winner) {
    const { engine } = match;
    const { progress } = this;
    const run = this.run;
    progress.data.taught = true;
    if (winner > 0) {
      const stars = match.stars;
      const next = levelAt(this.config, match.level.n + 1);
      progress.won(match.level.n, stars);
      // Fetch the next realm while the old one falls.
      if (next.realm !== match.level.realm) this.stage.army(next.realm).catch(() => {});
      this.ui.shout(over === 'mate' ? 'CHECKMATE' : over === 'dawn' ? 'DAWN' : 'VICTORY', true);
      await this.clock.wait(0.25);
      await this.moves.fall(match.at[engine.kingOf(-1)]);
      if (run !== this.run) return;
      await this.climb(match.level, stars, next);
    } else {
      progress.data.match = null;
      if (winner < 0) progress.data.falls++;
      progress.save();
      if (winner < 0) {
        this.ui.shout(over === 'mate' ? 'CHECKMATE' : 'DEFEAT', false);
        await this.clock.wait(0.25);
        const king = match.at[engine.kingOf(1)];
        this.sound.play('sfx_loss', 0.9);
        window.lib.haptics.play('error');
        await this.moves.fall(king);
        if (run !== this.run) return;
        // The victor steps forward out of the dark.
        const { x, z } = match.at[engine.kingOf(-1)].mesh.position;
        this.moves.camera(new Vector3(x * 0.3, 2.3, z + 6.2), new Vector3(x * 0.8, 0.75, z), 2.2, ease.out);
        this.clock.run(1.2, (t) => { this.stage.post.final.uniforms.hurt.value = 0.55 * t; });
      }
      if (run !== this.run) return;
      this.ui.lost(match, over, winner === 0);
    }
  }

  // The level-up: stars, a plunge towards the dark, and the next army is already rising.
  async climb(level, stars, next) {
    const { stage } = this;
    const run = this.run;
    this.ui.won(level, stars, next);
    this.sound.play('sfx_crown', 0.8, next.realm === level.realm ? 1 : 0.8);
    window.lib.haptics.play('success');
    const hue = next.realm === level.realm ? '#ffd98a' : REALMS[next.realm].blood;
    for (const p of stage.pieces) { stage.fx.ring(p.mesh.position, '#ffd98a', 1.6, 0.9, 1, 1.2); stage.fx.burst(p.mesh.position, 6, '#ffd98a', { speed: 0.5, up: 2.6, size: 0.06, life: 1.1, pull: 0 }); }
    this.moves.camera(new Vector3(0, 7.5, 9.5), new Vector3(0, 0.6, 0.5), 0.9);
    await this.clock.wait(1.05);
    const { dark, warp } = stage.post.final.uniforms;
    stage.fx.ring(new Vector3(0, 0, 0), hue, 12, 1, 0, 4);
    this.moves.camera(new Vector3(0, 1.6, -1.5), new Vector3(0, 0.2, -7), 0.75, ease.in);
    await this.clock.run(0.75, (t) => { dark.value = t * t; warp.value = t * 1.2; });
    if (run !== this.run) return;
    warp.value = 0;
    stage.forget([next.realm]);
    await this.enter(next).catch((e) => { window.lib.log(`level could not load: ${e.message}`); return this.home(); });
  }

  async home() {
    this.match?.stop();
    this.match = null;
    this.clock.clear();
    this.clock.speed = 1;
    const run = (this.run = {});
    const level = levelAt(this.config, this.progress.data.level);
    await this.prepare(level);
    if (run !== this.run) return;
    const { stage } = this;
    const show = new Match(this, level, this.progress.data.match?.level === level.n ? this.progress.data.match : null);
    show.place();
    stage.unmark();
    for (const k of ['dark', 'hurt', 'warp']) stage.post.final.uniforms[k].value = 0;
    // Low among the enemy's own ranks, drifting.
    const pos = new Vector3();
    const look = new Vector3(0, 0.95, -3.1);
    const drift = () => {
      if (run !== this.run) return;
      this.clock.run(9, (t) => {
        const a = Math.sin(t * Math.PI * 2) * 0.32;
        pos.set(Math.sin(a) * 7.2, 3.1, -3.1 + Math.cos(a) * 7.2);
        stage.shoot(pos, look);
      }).then(drift);
    };
    drift();
    this.ui.home();
  }

  realmsCleared() {
    return ORDER.filter((id) => {
      const mine = this.config.levels.map((l, i) => [l.realm, i + 1]).filter(([r]) => r === id);
      return mine.length && mine.every(([, n]) => n < this.progress.data.level);
    }).length;
  }

  // A row of statues to look at: the player's court or any army already met.
  async gallery(id = 'dawn') {
    this.match?.stop();
    this.match = null;
    this.clock.clear();
    const run = (this.run = {});
    this.shown = id;
    const { data } = this.progress;
    const open = id === 'dawn' || this.config.levels.some((l, i) => l.realm === id && i < data.level);
    const place = id === 'dawn' ? 'obsidian' : id;
    this.ui.gallery(id, open, data.finish);
    const army = await this.stage.army(id);
    this.level = { realm: place, dread: 0.4, n: 1 };
    await this.stage.enter(place, 0.2, 1);
    if (run !== this.run) return;
    this.looks({ ...this.level });
    const { stage } = this;
    stage.clear();
    stage.unmark();
    const side = id === 'dawn' ? 1 : -1;
    const look = { ...this.look[side], ...(open ? {} : { tint: '#020203', metal: '#020203', uGlow: { value: 0.12 } }) };
    this.statues = [[6, -0.5, -0.9], [5, 0.52, -0.9], [3, -1.02, 0.25], [2, 1.0, 0.25], [4, -0.42, 1.2], [1, 0.52, 1.35]].map(([kind, x, z]) => {
      const p = stage.piece(id, army, side, kind, 0, look);
      p.mesh.position.set(x, 0, z - 0.6);
      p.face = kind === 2 ? -0.75 : 0;
      p.mesh.rotation.y = p.face;
      return p;
    });
    this.spin = 0;
    for (const k of ['dark', 'hurt', 'warp']) stage.post.final.uniforms[k].value = 0;
    const middle = new Vector3(0, 0.45, 0.15);
    this.moves.rise(this.statues, side > 0 ? DAWN : REALMS[id].blood, 0.5, 0.05);
    this.clock.run(1.2, (t) => { stage.shoot(new Vector3(0, 4.9 - 1.1 * t, 8.9 - 1.2 * t), middle); }, ease.out);
    this.stage.forget([id, place]);
  }

  // ---- input ----

  down(e) {
    if (this.editor) { this.editor.down(e); return; }
    if (this.ui.name === 'gallery') { this.turning = { x: e.clientX, spin: this.spin }; return; }
    this.match?.press(e);
  }

  drag(e) {
    if (this.editor) { this.editor.drag(e); return; }
    if (this.turning && this.statues) {
      this.spin = this.turning.spin + (e.clientX - this.turning.x) * 0.012;
      for (const p of this.statues) if (!p.busy) p.mesh.rotation.y = p.face + this.spin;
      this.stage.stir();
      return;
    }
    this.match?.drag(e);
  }

  up(e) {
    this.turning = null;
    if (this.editor) this.editor.up(e);
    else this.match?.release(e);
  }

  key(e) {
    if (e.repeat || this.editor) return;
    if (e.key === 'Escape') this.command(this.ui.find('.layer') ? 'close' : 'home');
    else if (e.key === 'u' && this.match) this.command('undo');
    else if (e.key === 'h' && this.match) this.command('hint');
    else if (e.key === 'Enter') { const b = this.ui.find('.primary'); if (b) b.click(); }
  }

  command(name, of) {
    const { data } = this.progress;
    const go = (p) => Promise.resolve(p).catch((e) => { window.lib.log(e.message); });
    const actions = {
      play: () => go(this.enter(levelAt(this.config, data.level), data.match?.level === data.level ? data.match : null)),
      level: () => { const n = Number(of); go(this.enter(levelAt(this.config, n), data.match?.level === n ? data.match : null)); },
      retry: () => go(this.enter(this.match.level)),
      rewind: () => {
        const { match } = this;
        if (!match.undo()) return;
        this.progress.data.falls = Math.max(0, this.progress.data.falls - 1);
        this.stage.post.final.uniforms.hurt.value = 0;
        this.clock.clear();
        this.ui.play(match.level);
        match.show();
        this.moves.back(0.6);
      },
      undo: () => this.match?.undo(),
      hint: () => this.match?.help(),
      home: () => go(this.home()),
      levels: () => this.ui.levels(),
      gallery: () => go(this.gallery()),
      turn: () => { const all = ['dawn', ...ORDER]; go(this.gallery(all[(all.indexOf(this.shown) + Number(of) + all.length) % all.length])); },
      finish: () => {
        data.finish = of;
        this.progress.save();
        const f = this.stage.finish(of);
        for (const p of this.statues) { p.fx.uTint.value = new Color(f.tint); p.fx.uMetal.value = new Color(f.metal); }
        this.stage.fx.ring(spot(13, new Vector3()).setX(0), DAWN, 4, 0.7, 0, 2);
        this.ui.gallery('dawn', true, of);
      },
      scores: () => this.ui.scores(),
      help: () => this.ui.help(),
      close: () => this.ui.close(),
      sound: () => { data.sound = !data.sound; this.sound.toggle(data.sound); this.progress.save(); this.ui.home(); },
    };
    actions[name]?.();
  }
}
