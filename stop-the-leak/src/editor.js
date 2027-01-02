// Edit mode: pick the vessel the title shows, drag it around; saved in window.gameConfig.edit.
import { VESSELS, vesselLabel } from './data.js';
import { getLang } from './words.js';

export class Editor {
  constructor(app) {
    this.app = app;
    this.bar = document.createElement('div');
    this.bar.id = 'ebar';
    document.getElementById('ui').appendChild(this.bar);
    this.bar.innerHTML = `
      <button data-act="prev">\u25C0</button>
      <span id="etitle"></span>
      <button data-act="next">\u25B6</button>
      <button data-act="reset" class="sm">\u21BA</button>`;
    this.bar.addEventListener('pointerdown', (ev) => {
      const el = ev.target.closest ? ev.target.closest('button') : null;
      if (!el) return;
      ev.preventDefault();
      const act = el.getAttribute('data-act');
      const e = this.app.edit;
      if (act === 'prev') e.vessel = (e.vessel + VESSELS.length - 1) % VESSELS.length;
      if (act === 'next') e.vessel = (e.vessel + 1) % VESSELS.length;
      if (act === 'reset') { e.dx = 0; e.dy = 0; }
      this.save();
      this.label();
    });
    this.drag = null;
    const cv = this.app.canvas;
    cv.addEventListener('pointerdown', (ev) => {
      if (this.app.mode !== 'edit') return;
      const r = cv.getBoundingClientRect();
      this.drag = { x: (ev.clientX - r.left) * (720 / r.width) - this.app.edit.dx, y: (ev.clientY - r.top) * (1280 / r.height) - this.app.edit.dy };
    });
    cv.addEventListener('pointermove', (ev) => {
      if (!this.drag || this.app.mode !== 'edit') return;
      const r = cv.getBoundingClientRect();
      const px = (ev.clientX - r.left) * (720 / r.width), py = (ev.clientY - r.top) * (1280 / r.height);
      this.app.edit.dx = Math.round(px - this.drag.x); this.app.edit.dy = Math.round(py - this.drag.y);
    });
    const up = () => { if (this.drag) { this.drag = null; this.save(); } };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    this.label();
  }
  label() {
    const el = document.getElementById('etitle');
    if (el) el.textContent = vesselLabel(this.app.edit.vessel, getLang()) + ' (' + this.app.edit.dx + ', ' + this.app.edit.dy + ')';
  }
  save() {
    try {
      window.gameConfig.edit = { vessel: this.app.edit.vessel, dx: this.app.edit.dx, dy: this.app.edit.dy };
    } catch (e) { /* ignore */ }
    this.label();
  }
  open() {
    this.app.ui.hud({ on: false });
    for (const n of ['title', 'pause', 'over', 'board', 'tools']) this.app.ui.show(n, false);
    this.label();
  }
  frame() { this.label(); }
}
