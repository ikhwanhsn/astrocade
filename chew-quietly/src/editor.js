// Edit mode: pick a classroom and drag the teacher, the kid and the snack to taste.
// Changes go into window.gameConfig.edit (tracked by the platform) and play mode uses them.
import { PLACES, LOOKS, placeLabel } from './data.js';
import { say, getLang } from './words.js';
import { circ, text, INK } from './draw.js';

export class Editor {
  constructor(app) {
    this.app = app;
    this.cfg = window.gameConfig || (window.gameConfig = {});
    if (!this.cfg.edit || typeof this.cfg.edit !== 'object') this.cfg.edit = {};
    this.e = this.cfg.edit;
    this.drag = null; this.hits = [];
    this.root = document.getElementById('ui');
    this.root.innerHTML = `
      <div id="edbar">
        <div class="edrow">
          <button class="btn" data-ed="roomPrev">\u25C0</button>
          <div id="edroom" class="edname"></div>
          <button class="btn" data-ed="roomNext">\u25B6</button>
        </div>
        <div class="edrow">
          <button class="btn edsm" data-ed="lookPrev">${say('looks')} \u25C0</button>
          <button class="btn edsm" data-ed="lookNext">\u25B6</button>
          <button class="btn edsm" data-ed="reset">${getLang() === 'id' ? 'ATUR ULANG' : 'RESET'}</button>
        </div>
        <div id="edhint">${getLang() === 'id' ? 'Geser guru, anak, dan camilan. Tekan tombol untuk ganti ruang.' : 'Drag the teacher, the kid and the snack. Use the buttons to switch rooms.'}</div>
      </div>`;
    this.lastFire = 0;
    const handle = (ev) => {
      const el = ev.target && ev.target.closest ? ev.target.closest('[data-ed]') : null;
      if (!el) return;
      const a = el.getAttribute('data-ed');
      if (a === 'roomPrev') this.setRoom(-1);
      if (a === 'roomNext') this.setRoom(1);
      if (a === 'lookPrev') this.cycleLook(-1);
      if (a === 'lookNext') this.cycleLook(1);
      if (a === 'reset') this.reset();
    };
    this.root.addEventListener('pointerdown', (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-ed]') : null; if (!el) return; this.lastFire = performance.now(); handle(ev); });
    this.root.addEventListener('click', (ev) => { if (performance.now() - this.lastFire < 700) return; handle(ev); });
    this.refresh();
  }
  setRoom(d) { this.e.place = Math.max(0, Math.min(PLACES.length - 1, (this.e.place | 0) + d)); this.refresh(); }
  cycleLook(d) {
    const ids = LOOKS.map((l) => l.id);
    const cur = ids.indexOf(this.e.look || 'chomper');
    this.e.look = ids[(cur + d + ids.length) % ids.length];
    this.refresh();
  }
  reset() {
    this.e.place = 0; this.e.kidX = 360; this.e.teacherX = 360; this.e.snackX = 360; this.e.snackY = 848; this.e.look = 'chomper';
    this.refresh();
  }
  refresh() {
    const r = document.getElementById('edroom');
    if (r) r.textContent = placeLabel(this.e.place | 0, getLang());
  }
  down(ev) {
    const x = ev.clientX, y = ev.clientY;
    let best = null, bd = 1e9;
    this.hits.forEach((h) => { const d = Math.hypot(x - h.x, y - h.y); if (d < h.r && d < bd) { bd = d; best = h; } });
    if (best) this.drag = best.kind;
    if (ev.preventDefault) ev.preventDefault();
  }
  move(ev) {
    if (!this.drag) return;
    const x = Math.max(90, Math.min(630, ev.clientX));
    const y = Math.max(560, Math.min(900, ev.clientY));
    if (this.drag === 'teacher') this.e.teacherX = Math.round(Math.max(150, Math.min(570, x)));
    if (this.drag === 'kid') this.e.kidX = Math.round(Math.max(150, Math.min(570, x)));
    if (this.drag === 'snack') { this.e.snackX = Math.round(Math.max(120, Math.min(600, x))); this.e.snackY = Math.round(Math.max(700, Math.min(900, y))); }
  }
  up() { this.drag = null; }
  draw(ctx) {
    const e = this.e;
    this.hits = [
      { kind: 'teacher', x: e.teacherX, y: 400, r: 150 },
      { kind: 'kid', x: e.kidX, y: 735, r: 120 },
      { kind: 'snack', x: e.snackX, y: e.snackY, r: 90 },
    ];
    this.hits.forEach((h) => {
      ctx.save();
      ctx.setLineDash([14, 10]); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
  }
}
