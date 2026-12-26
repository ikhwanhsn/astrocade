// Edit mode: arrange the kitchen every run starts in. Drag things, add them, bin them; drag the floor to look around.
import { ICONS } from './icons.js';
import { KINDS, PLACES } from './places.js';
import { count } from './words.js';

const P = PLACES[0]; const KIT = [...P.s, ...P.m, ...P.l, ...P.xl];

export class Editor {
  constructor(app) { this.app = app; this.pick = null; this.held = null; this.next = 0; }
  get list() { return window.gameConfig.firstRoom; }
  open() {
    this.app.input.stop(); this.stir(true); this.panel(); const g = (this.root = document.getElementById('game')); const { stage } = this.app; stage.fx = 0; stage.fz = 0;
    const at = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = at(e); const [x, z] = stage.ground(px, py); let best = 1e9; this.held = null; for (const o of this.list) { const d = Math.hypot(o.x - x, o.z - z) - KINDS[o.type].r; if (d < 0.7 && d < best) { best = d; this.held = o; } } this.pick = this.held; this.grab = [px, py, x, z, stage.fx, stage.fz]; this.stir(); this.panel(); };
    this.move = (e) => { if (!this.grab) return; const [px, py] = at(e); const [gx, gy, x0, z0, fx, fz] = this.grab; if (this.held) { const [x, z] = stage.ground(px, py); const c = (v) => Math.max(-13, Math.min(13, v)); this.held.x = c(this.held.x + x - x0); this.held.z = c(this.held.z + z - z0); this.grab = [px, py, x, z, fx, fz]; this.stir(); } else { stage.fx = Math.max(-11, Math.min(11, fx - (px - gx) * 0.024)); stage.fz = Math.max(-13, Math.min(13, fz - (py - gy) * 0.034)); } };
    this.up = () => { if (this.held) { this.held.x = Math.round(this.held.x * 100) / 100; this.held.z = Math.round(this.held.z * 100) / 100; } this.held = null; this.grab = null; };
    g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }
  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }
  stir(fresh) { this.sim = this.app.sim_({ firstRoom: this.list, seed: 1 }); this.sim.things = this.sim.things.filter((o) => Math.abs(o.x) < 14 && Math.abs(o.z) < 14); if (fresh) this.app.stage.enter(this.sim); }
  panel() { const b = (act, inside, label, of = '') => '<button class="round" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '"' + (act === 'bin' ? ' style="padding:22px;background:#ef2f45"' : '') + '>' + inside + '</button>'; this.app.ui.screen.innerHTML = '<div class="kit">' + KIT.map((k) => b('add', '+<br>' + count(k, 1).replace(/^1 /, ''), 'Add ' + k, k)).join('') + (this.pick ? b('bin', ICONS.bin, 'Remove') : '') + '</div>'; }
  act(a, of) {
    if (a === 'add' && this.list.length < 90) { const { stage } = this.app; const r = KINDS[of].r; const o = { type: of, x: Math.round(stage.fx * 10) / 10, z: Math.round(stage.fz * 10) / 10 }; for (let i = 0; i < 80 && this.list.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < r + KINDS[p.type].r); i++) { o.x = Math.round((stage.fx + Math.cos(i * 2.4) * i * 0.18) * 10) / 10; o.z = Math.round((stage.fz + Math.sin(i * 2.4) * i * 0.18) * 10) / 10; } this.list.push(o); this.pick = o; }
    if (a === 'bin' && this.pick) { this.list.splice(this.list.indexOf(this.pick), 1); this.pick = null; } this.stir(); this.panel();
  }
  draw(dt) { const { pick } = this; this.app.stage.draw(this.sim, dt, { edit: true, pick: pick && this.sim.things.find((o) => o.x === pick.x && o.z === pick.z) }); }
}
