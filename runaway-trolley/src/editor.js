// Edit mode: place extra groceries in any store. Everything else in the game is generated, so this is the
// one visual thing a creator changes. Positions are saved to window.gameConfig.extra.
import { STORES, COUNT, makeStore, rngFor } from './places.js';
import { ITEMS } from './items.js';
import { storeName } from './words.js';

const PALETTE = ['milk', 'apple', 'bread', 'fish', 'soda', 'duck', 'rocket', 'flower'];

export class Editor {
  constructor(app) {
    this.app = app; this.store = 0; this.drag = null; this.dirty = false;
    const root = document.getElementById('ui');
    root.innerHTML = '<div id="edbar"><div class="edrow" id="edstore"></div><div class="edrow" id="edpal"></div><div class="edrow" id="edtools"></div></div><div id="edhint"></div>';
    this.bar = root.querySelector('#edbar'); this.hint = root.querySelector('#edhint');
    this.build();
    this.el = document.getElementById('view');
    this.down = (e) => this.onDown(e); this.move = (e) => this.onMove(e); this.up = (e) => this.onUp(e);
    this.el.addEventListener('pointerdown', this.down); this.el.addEventListener('pointermove', this.move); this.el.addEventListener('pointerup', this.up); this.el.addEventListener('pointercancel', this.up);
    this.click = (e) => { const b = e.target.closest && e.target.closest('[data-ed]'); if (!b) return; this.act(b.getAttribute('data-ed'), b.getAttribute('data-of')); };
    root.addEventListener('click', this.click);
    this.open(0);
  }
  build() {
    const cfg = window.gameConfig;
    if (!cfg.extra || typeof cfg.extra !== 'object') cfg.extra = {};
    let s = '';
    for (let i = 0; i < COUNT; i++) s += '<option value="' + i + '"' + (i === this.store ? ' selected' : '') + '>' + (i + 1) + '. ' + storeName(STORES[i]) + '</option>';
    document.getElementById('edstore').innerHTML = '<b>Store</b><select id="edsel">' + s + '</select>';
    document.getElementById('edtools').innerHTML = '<button class="edb" data-ed="bin">Remove last</button>';
    document.getElementById('edpal').innerHTML = '<b>Add:</b>' + PALETTE.map((t) => '<button class="edb" data-ed="add" data-of="' + t + '">' + (ITEMS[t].en) + '</button>').join('');
    const sel = document.getElementById('edsel');
    if (sel) sel.onchange = () => { this.open(Number(sel.value)); };
    this.hint.textContent = 'Drag a glowing item to move it. Add with the buttons above.';
  }
  open(i) {
    this.store = i; this.build();
    const app = this.app, cfg = window.gameConfig;
    const key = String(i);
    const extra = Array.isArray(cfg.extra[key]) ? cfg.extra[key] : (cfg.extra[key] = []);
    const map = makeStore(i, extra, 4242 + i * 77);
    app.stage.enter({ map, T: { x: map.start.x, y: map.start.y, ang: -Math.PI / 2, steer: 0, vl: 0, sp: 0, tip: 0, wobPh: 0 }, items: map.items.map((it, k) => ({ ...it, i: k, got: false, ph: k })), skids: [], parts: [], cargo: [], shake: 0, flash: 0, listDone: false, state: 'edit', wobble: 0, wobbleMax: 100, veh: { body: '#ff6b4a' }, boostT: 0, time: 0 });
    app.stage.map = map;
    this.map = map; app.map = map; this.sim = app.stage.sim;
    this.extras = this.sim.items.filter((q) => q.extra);
  }
  act(a, of) {
    const cfg = window.gameConfig;
    if (a === 'store') { this.open(Number(of)); return; }
    if (a === 'add') {
      const key = String(this.store), arr = cfg.extra[key];
      const rng = rngFor((arr.length + 1) * 991 + this.store * 13);
      let x = 0, y = 0, ok = false;
      for (let k = 0; k < 120 && !ok; k++) {
        x = 120 + rng() * (this.map.W - 240); y = 190 + rng() * (this.map.H - 380);
        ok = this.sim.items.every((q) => Math.hypot(q.x - x, q.y - y) > 70);
      }
      arr.push({ t: of, x: Math.round(x), y: Math.round(y) });
      this.reopen(); return;
    }
    if (a === 'bin') {
      const key = String(this.store), arr = cfg.extra[key];
      const last = this.extras[this.extras.length - 1];
      if (last) { arr.splice(arr.length - 1, 1); this.reopen(); }
    }
  }
  reopen() { this.open(this.store); }
  toWorld(e) { const m = this.map; return [(e.clientX) / m.scale, (e.clientY - m.offY) / m.scale]; }
  onDown(e) {
    const [wx, wy] = this.toWorld(e);
    let best = null, bd = 60;
    for (const q of this.extras) { const d = Math.hypot(q.x - wx, q.y - wy); if (d < bd) { bd = d; best = q; } }
    if (best) { this.drag = best; this.dragOff = [best.x - wx, best.y - wy]; try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
  }
  onMove(e) {
    if (!this.drag) return;
    const [wx, wy] = this.toWorld(e); const m = this.map;
    this.drag.x = Math.max(70, Math.min(m.W - 70, wx + this.dragOff[0]));
    this.drag.y = Math.max(110, Math.min(m.H - 60, wy + this.dragOff[1]));
    const key = String(this.store), idx = this.extras.indexOf(this.drag);
    const arr = window.gameConfig.extra[key];
    if (arr && idx >= 0) { arr[idx].x = Math.round(this.drag.x); arr[idx].y = Math.round(this.drag.y); }
  }
  onUp() { this.drag = null; }
  tick(dt) { this.app.stage.draw(dt); }
  close() { this.el.removeEventListener('pointerdown', this.down); this.el.removeEventListener('pointermove', this.move); this.el.removeEventListener('pointerup', this.up); this.el.removeEventListener('pointercancel', this.up); }
}
