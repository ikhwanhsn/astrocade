// Edit mode: pick a place, pull things in and out of it, and drag them to where you want them to start.
// Changes go into window.gameConfig.edit, which the platform tracks for undo/redo, and the sim reads them.
import { PLACES, THINGS } from './places.js';
import { drawBackdrop, drawThing, drawBubble } from './art.js';
import { W, H } from './sim.js';
import { say, placeName } from './words.js';

const TRAY_Y = 1010;

export class Editor {
  constructor(app) {
    this.app = app;
    this.cfg = window.gameConfig || (window.gameConfig = {});
    if (!this.cfg.edit || typeof this.cfg.edit !== 'object') this.cfg.edit = {};
    const e = this.cfg.edit;
    if (!e.items || typeof e.items !== 'object') e.items = {};
    if (!e.hard || typeof e.hard !== 'object') e.hard = {};
    if (!e.pin || typeof e.pin !== 'object') e.pin = {};
    this.place = Math.max(0, Math.min(PLACES.length - 1, e.place | 0));
    e.place = this.place;
    this.root = document.getElementById('ui');
    this.root.innerHTML = `
      <div class="edits">
        <select id="edsel" style="width:420px;height:86px;font:400 34px 'Titan One',sans-serif;border-radius:24px;border:5px solid #fff;background:#7a2a55;color:#fff;text-align:center;">
          ${PLACES.map((p, i) => `<option value="${i}">${placeName(p)}</option>`).join('')}
        </select>
        <div>
          <button class="btn sm" data-ed="reset">${say('edRemove')}</button>
        </div>
      </div>`;
    this.sel = document.getElementById('edsel');
    this.sel.value = String(this.place);
    this.sel.addEventListener('change', () => { this.setPlace(Number(this.sel.value)); });
    this.root.addEventListener('click', (ev) => { const b = ev.target.getAttribute && ev.target.getAttribute('data-ed'); if (b === 'reset') this.resetPlace(); });
    this.cv = document.getElementById('view');
    this.ctx = this.cv.getContext('2d');
    this.hits = [];
    this.drag = null; this.downAt = null;
    this.t = 0;
    this.onDown = (ev) => {
      const x = ev.clientX, y = ev.clientY;
      this.downAt = { x, y, t: performance.now() };
      const hit = this.hitTest(x, y);
      if (hit && hit.where === 'field') this.drag = { kind: hit.kind, ox: x - hit.x, oy: y - hit.y };
    };
    this.onMove = (ev) => {
      if (!this.drag) return;
      const x = Math.max(40, Math.min(W - 40, ev.clientX)), y = Math.max(260, Math.min(960, ev.clientY));
      this.pin()[this.drag.kind] = [Math.round(x), Math.round(y)];
    };
    this.onUp = (ev) => {
      const d = this.downAt; this.downAt = null;
      if (this.drag) { this.drag = null; return; }
      if (!d || Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y) > 14) return;
      const hit = this.hitTest(ev.clientX, ev.clientY);
      if (!hit) return;
      if (hit.where === 'tray') this.toggle(hit.kind);
      else if (hit.where === 'field') { const p = this.pin(); delete p[hit.kind]; this.pool().splice(this.pool().indexOf(hit.kind), 1); }
    };
    this.cv.addEventListener('pointerdown', this.onDown);
    this.cv.addEventListener('pointermove', this.onMove);
    this.cv.addEventListener('pointerup', this.onUp);
    this.cv.addEventListener('pointercancel', this.onUp);
  }
  setPlace(n) { this.place = n; this.cfg.edit.place = n; this.drag = null; }
  pool() {
    const e = this.cfg.edit;
    if (!Array.isArray(e.items[this.place])) e.items[this.place] = PLACES[this.place].items.slice();
    return e.items[this.place];
  }
  hard() {
    const e = this.cfg.edit;
    if (!Array.isArray(e.hard[this.place])) e.hard[this.place] = PLACES[this.place].hard.slice();
    return e.hard[this.place];
  }
  pin() {
    const e = this.cfg.edit;
    if (!e.pin[this.place] || typeof e.pin[this.place] !== 'object') e.pin[this.place] = {};
    return e.pin[this.place];
  }
  def() { return PLACES[this.place]; }
  resetPlace() { const e = this.cfg.edit; delete e.items[this.place]; delete e.hard[this.place]; delete e.pin[this.place]; }
  toggle(kind) {
    const def = this.def(), isHard = def.hard.indexOf(kind) >= 0 || this.hard().indexOf(kind) >= 0;
    const list = isHard ? this.hard() : this.pool();
    const i = list.indexOf(kind);
    if (i >= 0) { list.splice(i, 1); delete this.pin()[kind]; }
    else { list.push(kind); const p = this.pin(); const used = Object.keys(p).length; p[kind] = [150 + (used % 3) * 210, 420 + Math.floor(used / 3) * 150]; }
  }
  hitTest(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if ((x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) < h.r * h.r) return h; }
    return null;
  }
  tick(dt) {
    this.t += dt;
    const ctx = this.ctx, def = this.def();
    this.hits = [];
    drawBackdrop(ctx, def, this.t, W, H);
    ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fillRect(0, 0, W, H);
    // where things are in the pool: pinned positions, or a grid
    const pool = this.pool();
    const pins = this.pin();
    pool.forEach((kind, i) => {
      let x, y;
      if (pins[kind]) { x = pins[kind][0]; y = pins[kind][1]; }
      else { x = 120 + (i % 3) * 240; y = 400 + Math.floor(i / 3) * 170; }
      drawThing(ctx, kind, x, y, Math.max(44, THINGS[kind].r), Math.sin(this.t + i) * 0.1, this.t);
      this.hits.push({ x, y, r: 58, kind, where: 'field' });
    });
    // sharp things sit in a row below the things
    this.hard().forEach((kind, i) => {
      const x = 120 + (i % 4) * 160, y = 760;
      drawThing(ctx, kind, x, y, 40, 0, this.t);
      this.hits.push({ x, y, r: 54, kind, where: 'field-hard' });
    });
    // the tray: everything that belongs to this place, locked or not
    ctx.fillStyle = 'rgba(30,12,40,.72)'; ctx.fillRect(0, TRAY_Y - 70, W, H - TRAY_Y + 70);
    const all = def.items.concat(def.hard);
    all.forEach((kind, i) => {
      const x = 70 + i * 97, y = TRAY_Y + 30;
      ctx.save(); ctx.globalAlpha = pool.indexOf(kind) >= 0 || this.hard().indexOf(kind) >= 0 ? 0.28 : 1;
      drawThing(ctx, kind, x, y, 34, 0, this.t); ctx.restore();
      if ((pool.indexOf(kind) >= 0 || this.hard().indexOf(kind) >= 0)) {
        ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 40, 0, 6.2832); ctx.stroke();
      }
      this.hits.push({ x, y, r: 46, kind, where: 'tray' });
    });
    // a bubble in the middle so you can judge the size
    drawBubble(ctx, W / 2, 300, 70, { t: this.t, tint: '#ff7bb0' });
  }
  close() {
    this.cv.removeEventListener('pointerdown', this.onDown); this.cv.removeEventListener('pointermove', this.onMove);
    this.cv.removeEventListener('pointerup', this.onUp); this.cv.removeEventListener('pointercancel', this.onUp);
  }
}
