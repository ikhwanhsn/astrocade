// Edit mode: change the menu. Step through the rounds and pick what is fried, where, and how much. Tap the wok for the next snack, the giant for the next giant.
import { GIANTS, PLACES, SNACKS, SPECIALS, STAGES, setMenu } from './menu.js';
import { ICONS } from './icons.js';
import { Sim } from './sim.js';

const RINGS = { snack: Object.keys(SNACKS), giant: Object.keys(GIANTS), special: [null, ...Object.keys(SPECIALS)], place: PLACES.map((_, i) => i) };

export class Editor {
  constructor(app) { this.app = app; this.i = 0; }
  get row() { return window.gameConfig.menu[this.i]; }
  open() {
    this.app.input.stop(); this.root = document.getElementById('game'); this.stir();
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const r = this.root.getBoundingClientRect(); const y = ((e.clientY - r.top) / r.height) * 1280; if (y > 420 && y < 960) this.turn(Math.abs(((e.clientX - r.left) / r.width) * 720 - 360) < 170 && y < 830 ? 'giant' : 'snack', 1); }; this.root.addEventListener('pointerdown', this.down);
  }
  close() { this.root.removeEventListener('pointerdown', this.down); }
  turn(key, by) { const l = RINGS[key]; const at = l.indexOf(this.row[key]); this.row[key] = l[(at + by + l.length) % l.length]; this.stir(); }
  stir() {
    setMenu(window.gameConfig.menu); const { app } = this; this.sim = new Sim({ stage: this.i, ups: { pour: 4 }, seed: 5 }); for (const o of this.sim.things) { o.drop = 0; const d = Math.hypot(o.x, o.z); if (d < 3) { o.x *= 3.6 / (d + 0.1); o.z *= 3.6 / (d + 0.1); } } for (let i = 0; i < 60; i++) this.sim.move(0.016, 0); if (this.row.special) this.sim.put(this.row.special, 3, 2.6, { kind: this.row.special, r: SPECIALS[this.row.special].r }); this.sim.phase = 'giant'; this.sim.giant = { type: this.row.giant, k: 0, drop: 0, x: 0, z: 0 }; app.stage.enter(this.sim, this.i); app.sim = this.sim; this.panel();
  }
  panel() {
    const b = (act, inside, of, cls = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + act + ' ' + of + '">' + inside + '</button>'; const line = (key, text) => '<div class="edit">' + b('less', ICONS.left, key) + '<span><em>' + key + '</em>' + text + '</span>' + b('more', ICONS.right, key) + '</div>'; const r = this.row;
    this.app.ui.screen.innerHTML = '<div class="edits top">' + line('round', this.i + 1 + ' / ' + STAGES.length) + '</div><div class="edits"><div>' + line('snack', r.snack) + line('giant', r.giant) + '</div><div>' + line('special', r.special || 'none') + line('place', PLACES[r.place]) + '</div><div>' + line('goal', r.goal) + '</div></div>';
  }
  act(a, of) {
    const by = a === 'less' ? -1 : a === 'more' ? 1 : 0; if (!by) return; if (of === 'round') { this.i = (this.i + by + STAGES.length) % STAGES.length; this.stir(); } else if (of === 'goal') { this.row.goal = Math.max(4, Math.min(200, this.row.goal + by * 2)); this.stir(); } else this.turn(of, by);
  }
  draw(dt) { this.sim.t += dt; this.app.stage.draw(this.sim, dt, {}); }
}
