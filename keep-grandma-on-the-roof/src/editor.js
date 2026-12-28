// Edit mode: put things on the road of any trip. Drag them, bin them, drag the road to travel along it. Kept in gameConfig.extra.
import { ICONS } from './icons.js';
import { Sim } from './sim.js';
import { WORLDS } from './worlds.js';

const KIT = ['rock', 'hay', 'crate', 'cow', 'ramp', 'bouncer', 'geyser', 'barrier', 'cone', 'log', 'star', 'puff'];
export class Editor {
  constructor(app) { this.app = app; this.n = 0; this.pick = null; this.held = null; this.s = 30; }
  get list() { const e = window.gameConfig.extra; const { id } = WORLDS[this.n]; if (!e[id]) e[id] = []; return e[id]; }
  open() {
    this.app.input.stop(); this.stir(true); this.panel(); const { stage } = this.app; const g = (this.root = document.getElementById('game')); const at = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = at(e); const [s, x] = stage.ground(px, py); let best = 2.4; this.held = null; for (const o of this.list) { const d = Math.hypot(o.x - x, (o.s - s) * 0.6); if (d < best) { best = d; this.held = o; } } this.pick = this.held; this.grab = [px, py, this.s]; this.panel(); };
    this.move = (e) => { if (!this.grab) return; const [px, py] = at(e); if (this.held) { const [s, x] = stage.ground(px, py); this.held.s = Math.round(Math.max(8, Math.min(this.sim.road.end - 8, s)) * 10) / 10; this.held.x = Math.round(Math.max(-4, Math.min(4, x)) * 10) / 10; this.stir(); } else { this.s = Math.max(0, Math.min(this.sim.road.end - 20, this.grab[2] + (py - this.grab[1]) * 0.08)); this.sim.s = this.s; this.sim.y = this.sim.road.at(this.s).y; } };
    this.up = () => { this.held = null; this.grab = null; }; g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }
  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }
  stir(all = false) { this.sim = new Sim({ trip: this.n, seed: 1, tuning: window.gameConfig.tuning, extra: this.list }); this.sim.s = this.s; this.sim.y = this.sim.road.at(this.s).y; const { stage } = this.app; if (all) stage.enter(this.sim); else for (const o of this.sim.road.items) if (o.type !== 'cow') stage.kind(o.type); }
  panel() { const b = (act, inside, of = '', cls = '') => '<button class="' + cls + '" data-act="' + act + '" data-of="' + of + '">' + inside + '</button>'; this.app.ui.screen.innerHTML = '<div class="kit">' + KIT.map((k) => b('add', '+<br>' + k, k)).join('') + b('turn', '◀', -1) + b('turn', ICONS[WORLDS[this.n].id], 0) + b('turn', '▶', 1) + b('ahead', '▲', 40) + b('ahead', '▼', -40) + (this.pick ? b('bin', ICONS.bin, '', 'bad') : '') + '</div>'; }
  act(a, of) { if (a === 'add' && this.list.length < 40) { const o = { type: of, s: Math.round(this.s + 16), x: 0 }; for (let i = 1; i < 30 && this.list.some((q) => Math.hypot(q.x - o.x, q.s - o.s) < 2.4); i++) { o.x = ((i % 3) - 1) * 2.6; o.s = Math.round(this.s + 16 + Math.floor(i / 3) * 3); } this.list.push(o); this.pick = o; } if (a === 'bin' && this.pick) { this.list.splice(this.list.indexOf(this.pick), 1); this.pick = null; } if (a === 'turn') { this.n = (this.n + Number(of) + WORLDS.length) % WORLDS.length; this.pick = null; this.s = 30; } if (a === 'ahead') this.s = Math.max(0, Math.min(this.sim.road.end - 20, this.s + Number(of))); this.stir(a === 'turn'); this.panel(); }
  draw(dt) { this.app.stage.draw(this.sim, dt, { edit: this.pick || { s: this.s, x: 99 } }); }
}
