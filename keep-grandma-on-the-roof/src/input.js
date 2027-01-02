// One thumb anywhere: down to drive, slide to steer, up to slow down. Arrow keys or A and D steer, down or S slows.
export class Input {
  constructor(root, change) {
    this.root = root; this.change = change; this.on = false; this.keys = {}; this.clear();
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; [this.hx, this.hy] = at(e); this.hid = e.pointerId; if (this.tap) this.tap(e); if (!this.on || this.id !== null) return; this.id = e.pointerId; [this.px, this.py] = [this.hx, this.hy]; this.moved = 0; this.base = null; this.key = false; this.change([this.px, this.py]); e.preventDefault(); };
    this.move = (e) => { if (e.pointerId === this.hid) [this.hx, this.hy] = at(e); if (e.pointerId !== this.id) return; const [x, y] = at(e); this.moved += x - this.px; this.px = x; this.py = y; this.change([x, y]); };
    this.up = (e) => { if (e.pointerId === this.hid) this.hid = null; if (e.pointerId !== this.id) return; this.id = null; this.change(null); };
    this.press = (e) => { const go = e.type === 'keydown'; const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'n', s: 'n', ArrowUp: 'u', w: 'u', ' ': 'u' }[e.key]; if (!k) return; if (go && !e.repeat && this.tap && this.on !== true) this.tap(e); if (this.on) { this.keys[k] = go; this.key = true; e.preventDefault(); } };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.press); window.addEventListener('keyup', this.press);
  }
  clear() { this.id = null; this.keys = {}; this.moved = 0; this.base = null; this.key = false; this.change(null); }
  // A finger still resting on the screen when driving starts takes over at once, so the trip the postcard brings up can be steered without lifting it.
  resume() { if (!this.on || this.id !== null || this.hid === null || this.hid === undefined) return; this.id = this.hid; this.px = this.hx; this.py = this.hy; this.moved = 0; this.base = null; this.key = false; this.change([this.px, this.py]); }
  // Where the thumb wants the car. The car follows the slide of the thumb, not its place on the screen.
  want(x, half, dt) {
    if (this.id !== null) { if (this.base === null) this.base = x; this.base += this.moved / 62; this.moved = 0; const lim = half + 0.95; if (Math.abs(this.base) > lim) this.base = Math.sign(this.base) * lim; return { on: true, x: this.base }; }
    if (this.key) { const d = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); if (this.base === null) this.base = x; this.base = Math.max(-half - 0.95, Math.min(half + 0.95, this.base + d * 9 * dt)); return { on: !this.keys.n, x: this.base }; }
    return { on: false, x: this.base === null ? x : this.base };
  }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.press); window.removeEventListener('keyup', this.press); }
}
