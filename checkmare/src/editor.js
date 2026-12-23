// Edit mode: drag pieces to change how a level opens, choose its realm and how well its army plays.
import { ICONS } from './icons.js';
import { Match } from './match.js';
import { ORDER, REALMS, levelAt } from './realms.js';
import { createEngine } from './engine.js';

// Ten steps from careless to merciless.
const SKILL = [[1, 200, 0.6, 300], [1, 80, 0.25, 300], [2, 60, 0.12, 400], [3, 45, 0.06, 500], [3, 30, 0.03, 500], [4, 20, 0.01, 600], [5, 18, 0, 800], [6, 14, 0, 900], [8, 8, 0, 1200], [10, 3, 0, 1500]];

export class Editor {
  constructor(app) {
    this.app = app;
    this.n = 1;
    this.config = app.config;
  }

  get level() {
    return this.config.levels[this.n - 1];
  }

  get skill() {
    const { depth, noise } = this.level.brain;
    let best = 0;
    SKILL.forEach(([d, n], i) => { if (Math.abs(d - depth) * 20 + Math.abs(n - noise) < Math.abs(SKILL[best][0] - depth) * 20 + Math.abs(SKILL[best][1] - noise)) best = i; });
    return best;
  }

  async open() {
    const { app } = this;
    app.ui.root.onclick = (e) => {
      const b = e.target.closest('[data-edit]');
      if (b) this.act(b.dataset.edit, Number(b.dataset.of));
    };
    const { stage } = app;
    stage.view3.pos.copy(stage.home.pos);
    stage.view3.look.copy(stage.home.look);
    await this.show();
  }

  async show() {
    const { app } = this;
    const level = levelAt(this.config, this.n);
    await app.prepare(level);
    this.match = new Match(app, level);
    this.match.place();
    app.ui.show('edit', `
      <div class="bar top"><button class="round" data-edit="level" data-of="-1" aria-label="Previous level">${ICONS.back}</button><b>Level ${this.n}</b><button class="round" data-edit="level" data-of="1" aria-label="Next level">${ICONS.next}</button></div>
      <div class="bar low"><button class="tile" data-edit="realm" data-of="1">${REALMS[level.realm].name}</button>
      <div class="skill"><button class="round" data-edit="skill" data-of="-1" aria-label="Weaker">−</button><span>${SKILL.map((_, i) => `<i class="${i <= this.skill ? 'on' : ''}"></i>`).join('')}</span><button class="round" data-edit="skill" data-of="1" aria-label="Stronger">+</button></div>
      <button class="round" data-edit="reset" data-of="0" aria-label="Standard setup">${ICONS.retry}</button></div>`);
  }

  act(what, of) {
    const { config, level } = this;
    if (what === 'level') this.n = ((this.n - 1 + of + config.levels.length) % config.levels.length) + 1;
    if (what === 'realm') level.realm = ORDER[(ORDER.indexOf(level.realm) + 1) % ORDER.length];
    if (what === 'skill') {
      const [depth, noise, slip, ms] = SKILL[Math.max(0, Math.min(9, this.skill + of))];
      level.brain = { depth, noise, slip, ms };
    }
    if (what === 'reset') delete level.setup;
    return this.show();
  }

  down(e) {
    const { square, body } = this.app.stage.pick(e.clientX, e.clientY);
    const s = body ? body.square : square;
    this.held = s >= 0 ? this.match.at[s] : null;
    if (this.held) { this.held.busy = true; this.from = s; }
  }

  drag(e) {
    if (!this.held) return;
    const { x, z } = this.app.stage.pick(e.clientX, e.clientY);
    this.held.mesh.position.set(Math.max(-1.6, Math.min(1.6, x)), 0.25, Math.max(-3.6, Math.min(3.6, z)));
    this.app.stage.stir();
  }

  up(e) {
    const { held } = this;
    this.held = null;
    if (!held) return;
    held.busy = false;
    const { square } = this.app.stage.pick(e.clientX, e.clientY);
    const board = Array.from(this.match.engine.board);
    if (square >= 0 && square !== this.from) {
      [board[this.from], board[square]] = [board[square], board[this.from]];
      if (this.fair(board)) this.level.setup = board;
    }
    this.show();
  }

  // Pawns stay off the last ranks, and nobody starts in check or without a move.
  fair(board) {
    if (board.some((p, s) => Math.abs(p) === 1 && (s < 4 || s > 27))) return false;
    const e = createEngine();
    e.load({ board, turn: 1, rights: 0, passing: -1, quiet: 0, seen: [] });
    return !e.inCheck(1) && !e.inCheck(-1) && e.legal().length > 0;
  }
}
