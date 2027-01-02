// Edit mode: a mission's road from above. Drag hazards along it, add or bin them, change place, length and crowd.
import { AREAS, ORDER, missionRide } from './areas.js';
import { ICONS } from './icons.js';
import { Sim } from './sim.js';
import { GOALS, clock } from './ui.js';
import { t } from './words.js';

const KIT = { polisi: 'bump', lubang: 'hole', zebra: 'people', nyebrang: 'hand', sekolah: 'school', palang: 'train', galian: 'dig', banjir: 'flood', ayam: 'chicken', mobil: 'selip', konvoi: 'horn', gerimis: 'rain' };
const GOAL_LIST = [['selip', 15], ['kombo', 10], ['klakson', 3], ['mulus', 0], ['bersih', 0]];

export class Editor {
  constructor(app) { this.app = app; this.n = 0; this.s = 40; this.pick = -1; this.list = app.config.missions; }
  get m() { return this.list[this.n]; }

  open() {
    const g = document.getElementById('game');
    this.down = (e) => {
      if (e.target.closest('[data-act]')) return;
      const chip = e.target.closest('[data-chip]');
      this.held = chip ? Number(chip.dataset.chip) : -1;
      if (chip) { this.pick = this.held; this.panel(); }
      this.drag = [e.clientX, e.clientY];
      // Chips are redrawn while they move, so the finger belongs to the whole game.
      g.setPointerCapture?.(e.pointerId);
    };
    this.move = (e) => {
      if (!this.drag) return;
      const [dx, dy] = [e.clientX - this.drag[0], e.clientY - this.drag[1]];
      this.drag = [e.clientX, e.clientY];
      if (this.held < 0) { this.s = Math.max(0, Math.min(this.m.len, this.s + dy * 0.035)); return; }
      const ev = this.m.events[this.held];
      ev.at = Math.max(40, Math.min(this.m.len - 20, ev.at - dy * 0.028));
      if ('x' in ev) ev.x = Math.max(-4.2, Math.min(4.2, ev.x + dx * 0.018));
      this.stir();
    };
    this.up = () => { if (this.held >= 0) { const ev = this.m.events[this.held]; ev.at = Math.round(ev.at); if ('x' in ev) ev.x = Math.round(ev.x * 100) / 100; this.stir(); } this.drag = null; this.held = -1; };
    g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
    this.stir(); this.panel();
  }

  close() { document.getElementById('game').removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }

  stir() {
    const { m } = this;
    this.sim = new Sim(missionRide({ ...m, events: [] }), { tuning: this.app.config.tuning, seed: 1, on: () => {} });
    this.sim.cars = [];
    this.sim.fixed = m.events.map((e) => ({ ...e, s: e.at, x: e.x ?? 0 }));
  }

  panel() {
    const { m } = this;
    const b = (act, icon, label, of = '') => '<button class="round" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + ICONS[icon] + '</button>';
    const [gi, gt] = GOALS[m.goal.type](m.goal.n);
    this.app.ui.show('edit', '<div class="chips"></div><div class="etop"><div class="row">' + b('step', 'back', 'Sebelumnya', -1) + '<b>' + (this.n + 1) + ' · ' + t(m.name) + '</b>' + b('step', 'next', 'Berikutnya', 1) + '</div><div class="row small"><button data-act="area">' + t(AREAS[m.area].name) + '</button><button data-act="len" data-of="-50">−</button><i>' + m.len + ' m</i><button data-act="len" data-of="50">+</button></div>' +
      '<div class="row small"><button data-act="goal">' + ICONS[gi] + gt + '</button><button data-act="par" data-of="-5">−</button><i>' + clock(m.par) + '</i><button data-act="par" data-of="5">+</button></div><div class="row small"><button data-act="heat" data-of="-0.05">−</button><i>Padat ' + Math.round(m.heat * 100) + '%</i><button data-act="heat" data-of="0.05">+</button></div></div>' +
      '<div class="ekit">' + Object.entries(KIT).map(([k, ic]) => b('add', ic, k, k)).join('') + (this.pick >= 0 ? '<button class="round bin" data-act="bin" aria-label="Hapus">' + ICONS.bin + '</button>' : '') + '</div>');
    this.chips = this.app.ui.q('.chips');
  }

  act(a, of) {
    const { m } = this;
    const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    if (a === 'step') { this.n = (this.n + Number(of) + this.list.length) % this.list.length; this.s = 40; this.pick = -1; }
    if (a === 'area') m.area = ORDER[(ORDER.indexOf(m.area) + 1) % ORDER.length];
    if (a === 'len') { m.len = clampTo(m.len + Number(of), 200, 3000); m.events = m.events.filter((e) => e.at < m.len - 15); }
    if (a === 'par') m.par = clampTo(m.par + Number(of), 15, 600);
    if (a === 'heat') m.heat = Math.round(clampTo(m.heat + Number(of), 0, 1) * 100) / 100;
    if (a === 'goal') { const i = GOAL_LIST.findIndex(([t]) => t === m.goal.type); const [type, n] = GOAL_LIST[(i + 1) % GOAL_LIST.length]; m.goal = { type, n }; }
    if (a === 'add') { const e = { type: of, at: Math.round(clampTo(this.s + 4, 40, m.len - 20)) }; if (of === 'galian' || of === 'lubang') e.x = 0; if (of === 'banjir') e.len = 40; if (of === 'gerimis') e.len = 160; if (of === 'mobil') Object.assign(e, { kind: 'mpv', lane: 1, x: 0, own: 0.15 }); m.events.push(e); this.pick = m.events.length - 1; }
    if (a === 'bin' && this.pick >= 0) { m.events.splice(this.pick, 1); this.pick = -1; }
    this.stir(); this.panel();
  }

  draw(dt) {
    const { sim, app } = this;
    sim.s = this.s; sim.x = 0; sim.v = 0; sim.t += dt;
    app.stage.draw(sim, dt, { view: 'atas', wear: app.progress.outfit(), hide: true });
    const html = this.m.events.map((e, i) => { const [x, y, z] = app.stage.spot(e.x ?? 0, 0.6, this.s - e.at); return z > 1 || y < 420 || y > 1010 || e.at < this.s - 12 ? '' : '<button class="echip ' + (i === this.pick ? 'on' : '') + '" data-chip="' + i + '" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px">' + ICONS[KIT[e.type]] + '</button>'; }).join('');
    if (html !== this.old) { this.old = html; this.chips.innerHTML = html; }
  }
}
