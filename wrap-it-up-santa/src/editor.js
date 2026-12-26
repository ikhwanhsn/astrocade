// Edit mode: arrange the first town. Drag things, add them, bin them; drag the snow to look around.
import { ICONS } from './icons.js';
import { Sim } from './sim.js';

const KIT = { house: 'house', tree: 'trees' };

export class Editor {
  constructor(app) { this.app = app; this.pick = null; this.held = null; }
  get list() { return window.gameConfig.firstTown; }

  open() {
    this.app.input.stop(); this.stir(true); this.panel(); const g = (this.root = document.getElementById('game')); const { stage } = this.app; stage.fx = 0; stage.fz = 0;
    const at = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = at(e); const [x, z] = stage.ground(px, py); let best = 2.2; this.held = null; for (const o of this.list) { const d = Math.hypot(o.x - x, o.z - z + 0.6); if (d < best) { best = d; this.held = o; } } this.pick = this.held; this.grab = [px, py, x, z, stage.fx, stage.fz]; this.stir(); this.panel(); };
    this.move = (e) => {
      if (!this.grab) return; const [px, py] = at(e); const [gx, gy, x0, z0, fx, fz] = this.grab;
      if (this.held) { const [x, z] = stage.ground(px, py); const lim = this.sim.R - 2.6; const nx = this.held.x + x - x0; const nz = this.held.z + z - z0; const d = Math.hypot(nx, nz); const k = d > lim ? lim / d : 1; this.held.x = nx * k; this.held.z = nz * k; this.grab = [px, py, x, z, fx, fz]; this.stir(); } else { stage.fx = Math.max(-12, Math.min(12, fx - (px - gx) * 0.026)); stage.fz = Math.max(-12, Math.min(14, fz - (py - gy) * 0.034)); }
    };
    this.up = () => { if (this.held) { this.held.x = Math.round(this.held.x * 100) / 100; this.held.z = Math.round(this.held.z * 100) / 100; } this.held = null; this.grab = null; };
    g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }

  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }

  stir(fresh) { this.sim = new Sim({ tuning: window.gameConfig.tuning, firstTown: this.list, seed: 1 }); if (fresh) this.app.stage.enter(this.sim); }

  panel() {
    const b = (act, icon, label, of = '') => '<button class="round" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + ICONS[icon] + '</button>';
    const can = this.pick && this.pick.type !== 'deer' && (this.pick.type !== 'house' || this.list.filter((o) => o.type === 'house').length > 1);
    this.app.ui.screen.innerHTML = '<div class="kit">' + Object.entries(KIT).map(([k, i]) => b('add', i, 'Add ' + k, k)).join('') + (can ? b('bin', 'bin', 'Remove') : '') + '</div>';
  }

  act(a, of) {
    if (a === 'add' && this.list.length < 60) { const { stage } = this.app; const o = { type: of, x: Math.round(stage.fx * 10) / 10, z: Math.round(stage.fz * 10) / 10 }; while (this.list.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 1.4)) { o.x = Math.round((o.x + 1.5) * 10) / 10; if (o.x > 11) { o.x = -9; o.z -= 2; } } this.list.push(o); this.pick = o; }
    if (a === 'bin' && this.pick) { this.list.splice(this.list.indexOf(this.pick), 1); this.pick = null; }
    this.stir(); this.panel();
  }

  draw(dt) { const i = this.list.indexOf(this.pick); this.app.stage.draw(this.sim, dt, { edit: true, pick: i < 0 ? null : this.sim.things[i] }); }
}
