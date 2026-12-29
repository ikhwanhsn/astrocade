// Edit mode: hang extra holes in any place. Drag them, bin them, drag the wall to look up and down. They are kept in gameConfig.extra.
import { ICONS } from './icons.js';
import { COUNT, KINDS, PLACES } from './places.js';
import { Sim } from './sim.js';

const KIT = ['toilet', 'donut', 'hoop', 'mug', 'tuba', 'trunk', 'sweater', 'cannon', 'crown', 'ufo', 'saturn', 'cloud'];
export class Editor {
  constructor(app) { this.app = app; this.n = 0; this.pick = null; this.held = null; this.y = 300; }
  get list() { const e = window.gameConfig.extra; const { id } = PLACES[this.n]; if (!e[id]) e[id] = []; return e[id]; }
  open() {
    this.app.input.stop(); this.stir(); this.panel(); const g = (this.root = document.getElementById('game')); const at = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = at(e); const x = px; const y = this.y + 800 - py; this.held = this.list.filter((o) => Math.hypot(o.x - x, o.y - y) < 95).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null; this.pick = this.held; this.grab = [px, py, this.y, this.held && this.held.x, this.held && this.held.y]; this.stir(); this.panel(); };
    this.move = (e) => { if (!this.grab) return; const [px, py] = at(e); const [gx, gy, y0, hx, hy] = this.grab; if (this.held) { this.held.x = Math.round(Math.max(95, Math.min(625, hx + px - gx))); this.held.y = Math.round(Math.max(120, Math.min(this.sim.top - 120, hy - (py - gy)))); this.stir(); } else this.y = Math.max(0, Math.min(this.sim.top, y0 + py - gy)); }; this.up = () => { this.held = null; this.grab = null; };
    g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }
  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }
  stir() { this.sim = new Sim(this.n, { seed: 5, extra: this.list, tuning: window.gameConfig.tuning }); if (this.shown !== this.n) this.app.scene.enter(this.sim); else this.app.scene.sim = this.sim; this.shown = this.n; }
  panel() { const b = (act, inside, of = '', cls = '') => '<button class="' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + act + ' ' + of + '">' + inside + '</button>'; const pic = (id) => '<i class="pic" data-pic="hole:' + id + '"></i>'; this.app.ui.show('<div class="kit">' + KIT.map((k) => b('add', pic(k), k)).join('') + b('turn', '◀', -1) + b('turn', pic(PLACES[this.n].end), 0) + b('turn', '▶', 1) + (this.pick ? b('bin', ICONS.bin, '', 'bad') : '') + '</div>'); }
  act(a, of) {
    if (a === 'add' && KINDS[of] && this.list.length < 20) { const o = { kind: of, x: 360, y: Math.round(Math.max(120, Math.min(this.sim.top - 120, this.y + 160))) }; for (let i = 1; i < 30 && this.list.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 90); i++) o.x = 120 + ((i * 97) % 480); this.list.push(o); this.pick = o; }
    if (a === 'bin' && this.pick) { this.list.splice(this.list.indexOf(this.pick), 1); this.pick = null; } if (a === 'turn') { this.n = (this.n + Number(of) + COUNT) % COUNT; this.pick = null; this.y = 300; } this.stir(); this.panel();
  }
  draw(dt) { const { scene } = this.app; scene.draw(dt, { cam: this.y }); if (this.pick) { const c = scene.c; const k = scene.scale; c.setTransform(k, 0, 0, k, 0, 0); c.strokeStyle = '#ffd23a'; c.lineWidth = 8; c.setLineDash([22, 14]); c.beginPath(); c.arc(this.pick.x, scene.sy(this.pick.y), 118, 0, 6.3); c.stroke(); c.setLineDash([]); } }
}
