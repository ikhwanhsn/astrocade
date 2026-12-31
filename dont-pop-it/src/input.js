// One thumb: hold anywhere on the canvas to blow and steer the bubble; lift to stop blowing.
// Keyboard for desktops: arrow keys move a virtual thumb, space holds it down.
export class Input {
  constructor(el, cb) {
    this.el = el; this.cb = cb || {};
    this.pid = null; this.active = false; this.x = 360; this.y = 900;
    this.kx = 360; this.ky = 900; this.keys = {}; this.kUse = false;
    this.down = (e) => {
      if (this.pid !== null) return;
      this.pid = e.pointerId; this.active = true; this.x = e.clientX; this.y = e.clientY; this.kUse = false;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (this.cb.down) this.cb.down(this.x, this.y);
    };
    this.move = (e) => { if (e.pointerId !== this.pid) return; this.x = e.clientX; this.y = e.clientY; };
    this.up = (e) => { if (e.pointerId !== this.pid) return; this.release(); };
    this.kd = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys[k] = true;
      if (k.indexOf('Arrow') === 0 || k === ' ') { e.preventDefault(); this.kUse = true; }
      if (k === ' ' && this.cb.down) { this.cb.down(this.kx, this.ky); }
    };
    this.ku = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = false; };
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
  }
  release() { const was = this.active; this.pid = null; this.active = false; if (was && this.cb.up) this.cb.up(); }
  clear() { this.pid = null; this.active = false; this.keys = {}; }
  read(dt) {
    const k = this.keys;
    if (this.kUse) {
      const sp = 620 * (dt || 0.016);
      if (k.ArrowLeft || k.a) this.kx -= sp;
      if (k.ArrowRight || k.d) this.kx += sp;
      if (k.ArrowUp || k.w) this.ky -= sp;
      if (k.ArrowDown || k.s) this.ky += sp;
      this.kx = Math.max(40, Math.min(680, this.kx)); this.ky = Math.max(320, Math.min(1040, this.ky));
    }
    if (this.pid !== null) return { active: true, x: this.x, y: this.y };
    if (this.kUse) return { active: !!k[' '], x: this.kx, y: this.ky };
    return { active: false, x: this.x, y: this.y };
  }
  stop() {
    this.el.removeEventListener('pointerdown', this.down); this.el.removeEventListener('pointermove', this.move);
    this.el.removeEventListener('pointerup', this.up); this.el.removeEventListener('pointercancel', this.up);
    window.removeEventListener('keydown', this.kd); window.removeEventListener('keyup', this.ku);
  }
}
