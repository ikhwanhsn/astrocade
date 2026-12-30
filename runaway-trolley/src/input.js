// One thumb: horizontal drag steers, dragging up boosts, dragging down slows. Keyboard works too.
export class Input {
  constructor(el, cb) {
    this.el = el; this.cb = cb; this.pid = null; this.x0 = 0; this.y0 = 0; this.x = 0; this.y = 0; this.keys = {}; this.active = false;
    this.down = (e) => {
      if (this.pid !== null) return;
      this.pid = e.pointerId; this.x0 = e.clientX; this.y0 = e.clientY; this.x = e.clientX; this.y = e.clientY; this.active = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (this.cb.down) this.cb.down(this.x, this.y);
    };
    this.move = (e) => { if (e.pointerId !== this.pid) return; this.x = e.clientX; this.y = e.clientY; };
    this.up = (e) => { if (e.pointerId !== this.pid) return; this.release(); };
    this.kd = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = true; if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === ' ') e.preventDefault(); };
    this.ku = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = false; };
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
  }
  release() { this.pid = null; this.active = false; if (this.cb.up) this.cb.up(); }
  clear() { this.pid = null; this.active = false; this.keys = {}; }
  read() {
    let steer = 0, thr = 0;
    if (this.active) {
      steer = Math.max(-1, Math.min(1, (this.x - this.x0) / 92));
      thr = Math.max(-1, Math.min(1, -(this.y - this.y0) / 84));
    }
    const k = this.keys;
    if (k.ArrowLeft || k.a) steer = -1;
    if (k.ArrowRight || k.d) steer = 1;
    if (k.ArrowUp || k.w) thr = 1;
    if (k.ArrowDown || k.s) thr = -1;
    return { steer, thr };
  }
  stop() {
    this.el.removeEventListener('pointerdown', this.down); this.el.removeEventListener('pointermove', this.move);
    this.el.removeEventListener('pointerup', this.up); this.el.removeEventListener('pointercancel', this.up);
    window.removeEventListener('keydown', this.kd); window.removeEventListener('keyup', this.ku);
  }
}
