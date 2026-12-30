// Edit mode: add things to any place. Drag them, bin them, drag the floor to look around. They are kept in gameConfig.extra.
import { ICONS } from './icons.js';
import { COUNT, build, roomId } from './rooms.js';
import { KINDS } from './kinds.js';
import { Sim } from './sim.js';

const KIT = ['vase', 'urn', 'cake', 'melon', 'kerupuk', 'statue', 'plant', 'drum', 'pepper', 'chili', 'gum', 'ice'];
export class Editor {
  constructor(app) { this.app = app; this.n = 0; this.pick = null; this.held = null; }
  get list() { const e = window.gameConfig.extra; const id = roomId(this.n); if (!e[id]) e[id] = []; return e[id]; }
  open() {
    this.app.input.stop(); this.stir(); this.panel(); const { stage } = this.app; const g = (this.root = document.getElementById('game')); stage.ex = 0; stage.ez = 1; const at = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = at(e); const [x, z] = stage.ground(px, py); let best = 0.8; this.held = null; for (const o of this.list) { const d = Math.hypot(o.x - x, o.z - z) - KINDS[o.type].r; if (d < best) { best = d; this.held = o; } } this.pick = this.held; this.grab = [px, py, x, z, stage.ex, stage.ez]; this.stir(); this.panel(); };
    this.move = (e) => { if (!this.grab) return; const [px, py] = at(e); const [gx, gy, x0, z0, ex, ez] = this.grab; if (this.held) { const [x, z] = stage.ground(px, py); const { W, D } = this.sim; this.held.x = Math.max(-W + 0.5, Math.min(W - 0.5, this.held.x + x - x0)); this.held.z = Math.max(-D + 0.5, Math.min(D - 0.5, this.held.z + z - z0)); this.grab = [px, py, x, z, ex, ez]; this.stir(); } else { stage.ex = Math.max(-4, Math.min(4, ex - (px - gx) * 0.018)); stage.ez = Math.max(-6, Math.min(8, ez - (py - gy) * 0.022)); } };
    this.up = () => { if (this.held) { this.held.x = Math.round(this.held.x * 100) / 100; this.held.z = Math.round(this.held.z * 100) / 100; } this.held = null; this.grab = null; }; g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }
  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }
  stir() { const same = this.shown === this.n; this.sim = new Sim(build(this.n, window.gameConfig.extra), { tuning: window.gameConfig.tuning }); if (same) { for (const o of this.sim.things) this.app.stage.kind(o.type === 'bone' ? 'bone' : o.type); } else this.app.stage.enter(this.sim); this.shown = this.n; }
  panel() { const b = (act, inside, of = '', cls = '') => '<button class="' + cls + '" data-act="' + act + '" data-of="' + of + '">' + inside + '</button>'; this.app.ui.screen.innerHTML = '<div class="kit">' + KIT.map((k) => b('add', '+<br>' + k, k)).join('') + b('turn', '◀', -1) + b('turn', ICONS[roomId(this.n)], 0) + b('turn', '▶', 1) + (this.pick ? b('bin', ICONS.bin, '', 'bad') : '') + '</div>'; }
  act(a, of) { if (a === 'add' && this.list.length < 40) { const o = { type: of, x: Math.round(this.app.stage.ex * 10) / 10, z: Math.round(this.app.stage.ez * 10) / 10 }; for (let i = 0; i < 60 && this.sim.things.some((q) => this.sim.gap(q, o.x, o.z) < KINDS[of].r); i++) { o.x = Math.round(Math.cos(i * 2.4) * i * 0.12 * 100) / 100; o.z = Math.round((1 + Math.sin(i * 2.4) * i * 0.12) * 100) / 100; } this.list.push(o); this.pick = o; } if (a === 'bin' && this.pick) { this.list.splice(this.list.indexOf(this.pick), 1); this.pick = null; } if (a === 'turn') { this.n = (this.n + Number(of) + COUNT) % COUNT; this.pick = null; } this.stir(); this.panel(); }
  draw(dt) { this.app.stage.draw(this.sim, dt, { edit: true, pick: this.pick }); }
}
