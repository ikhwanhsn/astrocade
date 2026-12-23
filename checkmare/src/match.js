// One match: whose turn it is, what a touch means, and what happens on the board afterwards.
import { createEngine } from './engine.js';
import { REALMS } from './realms.js';

const from = (m) => m & 31;
const to = (m) => (m >> 5) & 31;
const flag = (m) => m >> 10;

export class Match {
  constructor(app, level, saved) {
    this.app = app;
    this.level = level;
    this.engine = createEngine();
    this.engine.load(saved?.state || this.opening());
    this.moves = saved?.moves || 0;
    // Every defeat in a row brings one more of each, up to three.
    const kind = Math.min(3, app.progress.data.falls);
    this.undos = saved?.undos ?? app.config.tuning.undos + kind;
    this.hints = saved?.hints ?? app.config.tuning.hints + kind;
    this.helped = saved?.helped || false;
    this.trail = saved?.trail || []; // positions before each of the player's last few moves
    this.last = saved?.last || 0;
    this.chosen = -1;
    this.targets = [];
    this.busy = true;
    this.at = new Array(32).fill(null);
  }

  opening() {
    const b = this.level.setup;
    if (!b) return undefined;
    return { board: b, turn: 1, rights: (b[0] === 6 && b[3] === 4 ? 1 : 0) | (b[28] === -6 && b[31] === -4 ? 2 : 0), passing: -1, quiet: 0, seen: [] };
  }

  // Puts the pieces of the current position on the stage.
  place() {
    const { stage } = this.app;
    stage.clear();
    this.at.fill(null);
    this.engine.board.forEach((p, s) => { if (p) this.at[s] = this.app.make(p > 0 ? 1 : -1, Math.abs(p), s); });
  }

  snapshot() {
    return { state: this.engine.save(), moves: this.moves, undos: this.undos, hints: this.hints, helped: this.helped, trail: this.trail.slice(-this.undos || 99).slice(-6), last: this.last, level: this.level.n };
  }

  begin() {
    this.busy = false;
    this.show();
    if (this.engine.turn < 0) this.enemy();
    else this.app.saveMatch();
  }

  get playerTurn() {
    return !this.busy && !this.over && this.engine.turn > 0;
  }

  // ---- input ----

  press(e) {
    if (!this.playerTurn) return;
    const { square, body } = this.app.stage.pick(e.clientX, e.clientY);
    const can = (s) => this.targets.some((m) => to(m) === s);
    this.held = null;
    if (this.chosen >= 0 && can(square)) { this.held = { square, go: true }; return; }
    if (this.chosen >= 0 && body?.side < 0 && can(body.square)) { this.held = { square: body.square, go: true }; return; }
    const own = body?.side > 0 ? body.square : this.at[square]?.side > 0 ? square : -1;
    if (own >= 0) {
      if (own === this.chosen) { this.held = { square: own, again: true, x: e.clientX, y: e.clientY }; return; }
      this.choose(own);
      this.held = { square: own, x: e.clientX, y: e.clientY };
      return;
    }
    if (this.chosen >= 0) this.choose(-1);
  }

  drag(e) {
    const h = this.held;
    if (!h || h.go || h.x === undefined || !this.playerTurn) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 24) return;
    h.moved = true;
    const { square } = this.app.stage.pick(e.clientX, e.clientY);
    if (square !== h.over) { h.over = square; this.show(); if (this.targets.some((m) => to(m) === square)) this.app.stage.mark(square, 1, '#8fd0ff', 1.3); }
  }

  release() {
    const h = this.held;
    this.held = null;
    if (!h || !this.playerTurn) return;
    if (h.go) this.go(h.square);
    else if (h.moved && this.targets.some((m) => to(m) === h.over)) this.go(h.over);
    else if (h.moved) this.show();
    else if (h.again) this.choose(-1);
  }

  choose(square) {
    this.chosen = square;
    this.targets = square < 0 ? [] : this.engine.legal().filter((m) => from(m) === square);
    this.hint = 0;
    this.show();
    if (square >= 0) {
      this.app.sound.play('sfx_pick', 0.5, 1 + Math.abs(this.engine.board[square]) * 0.05);
      window.lib.haptics.play('tick');
      this.app.lift(this.at[square], this.targets.length > 0);
    }
  }

  show() {
    const { stage } = this.app;
    const { engine } = this;
    stage.unmark();
    if (this.last) for (const s of [from(this.last), to(this.last)]) stage.mark(s, 4, this.engine.turn > 0 ? stage.realm.blood : '#6db8ff', 0.8);
    if (!this.over && engine.inCheck()) stage.mark(engine.kingOf(engine.turn), 6, '#ff1c2c');
    if (this.chosen >= 0) {
      stage.mark(this.chosen, 1, '#5fb4ff');
      for (const m of this.targets) stage.mark(to(m), engine.board[to(m)] || flag(m) === 2 ? 3 : 2, engine.board[to(m)] || flag(m) === 2 ? '#ff3a3a' : '#5fc4ff');
    }
    if (this.hint) for (const s of [from(this.hint), to(this.hint)]) stage.mark(s, 5, '#ffcf5a', 1.2);
    this.app.ui.hud(this);
  }

  go(square) {
    const m = this.targets.find((x) => to(x) === square);
    this.trail.push({ state: this.engine.save(), last: this.last, moves: this.moves });
    if (this.trail.length > 6) this.trail.shift();
    this.moves++;
    return this.act(m);
  }

  // ---- turns ----

  async act(m) {
    const { app, engine } = this;
    this.busy = true;
    this.chosen = -1;
    this.targets = [];
    this.hint = 0;
    app.stage.unmark();
    app.ui.hand(null);
    app.ui.hud(this);
    const side = engine.turn;
    const [a, b, f] = [from(m), to(m), flag(m)];
    const piece = this.at[a];
    const eaten = f === 2 ? b - 4 * side : b;
    const victim = f === 3 ? null : this.at[eaten];
    engine.play(m);
    this.last = m;
    this.at[a] = null;
    if (victim) this.at[eaten] = null;
    this.at[b] = piece;
    const over = engine.result();
    if (f === 3) {
      const rook = this.at[b + 1];
      this.at[b + 1] = null;
      this.at[b - 1] = rook;
      await app.moves.castle(piece, rook, b, b - 1);
    } else {
      await app.moves.move(piece, b, victim);
      if (f === 4) this.at[b] = await app.moves.crown(piece, () => app.make(side, 5, b));
    }
    if (this.stopped) return;
    if (over) { this.finish(over); return; }
    if (engine.inCheck()) {
      app.ui.shout('CHECK', side > 0);
      app.stage.mark(engine.kingOf(engine.turn), 6, '#ff1c2c');
      app.moves.check(this.at[engine.kingOf(engine.turn)]);
      await app.clock.wait(0.35);
    }
    if (this.stopped) return;
    if (engine.turn > 0) {
      this.busy = false;
      this.show();
      app.saveMatch();
    } else {
      this.show();
      this.enemy();
    }
  }

  async enemy() {
    const { app, engine } = this;
    this.busy = true;
    const king = this.at[engine.kingOf(-1)];
    const began = performance.now();
    app.ui.thinking(true);
    const brain = { ...this.level.brain };
    const answer = await app.mind.think(engine.save(), brain);
    const rest = Math.max(0, 0.32 - (performance.now() - began) / 1000);
    if (rest) await app.clock.wait(rest);
    if (this.stopped) return;
    app.ui.thinking(false);
    this.thought = answer;
    if (king) king.fx.uFlash.value = 0;
    this.act(answer.move);
  }

  finish(over) {
    this.over = over;
    const winner = this.engine.winner(over);
    this.app.sound.play('sfx_check', 0.6, 0.8);
    this.app.ended(this, over, winner);
  }

  get stars() {
    return Math.max(1, 3 - (this.helped ? 1 : 0) - (this.moves > 40 ? 1 : 0));
  }

  // Back to before the player's last move, even from a lost match.
  undo() {
    if ((!this.playerTurn && !this.over) || !this.undos || !this.trail.length) return false;
    const t = this.trail.pop();
    this.undos--;
    this.helped = true;
    this.over = null;
    this.engine.load(t.state);
    this.last = t.last;
    this.moves = t.moves;
    this.chosen = -1;
    this.targets = [];
    this.hint = 0;
    this.place();
    this.busy = false;
    this.show();
    this.app.saveMatch();
    return true;
  }

  async help() {
    if (!this.playerTurn || !this.hints || this.asking) return;
    this.asking = true;
    const key = this.moves;
    const answer = await this.app.mind.think(this.engine.save(), { depth: 8, noise: 0, slip: 0, ms: 700 });
    this.asking = false;
    if (this.stopped || !this.playerTurn || key !== this.moves) return;
    this.hints--;
    this.helped = true;
    this.chosen = -1;
    this.targets = [];
    this.hint = answer.move;
    this.show();
    this.app.lift(this.at[from(answer.move)], true);
    this.app.saveMatch();
  }

  stop() {
    this.stopped = true;
  }

  get realm() {
    return REALMS[this.level.realm];
  }
}
