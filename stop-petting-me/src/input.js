// One finger. It answers on touch down and remembers how fast it moves, in screen pixels a second.
export class Input {
  constructor(root) {
    this.root = root; this.id = null; this.x = 360; this.y = 700; this.vx = 0; this.vy = 0; this.speed = 0; this.fresh = false; const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel,.veil')) return; if (this.id !== null) return; this.id = e.pointerId; [this.x, this.y] = at(e); this.px = this.x; this.py = this.y; this.vx = this.vy = this.speed = 0; this.fresh = true; if (this.tap) this.tap(); e.preventDefault(); };
    this.move = (e) => { if (e.pointerId === this.id) [this.x, this.y] = at(e); }; this.up = (e) => { if (e.pointerId === this.id) this.id = null; };
    // Keyboard: hold space to rub, arrows choose where
    this.keys = {}; this.key = (e) => { const on = e.type === 'keydown'; const k = e.key === ' ' ? 'rub' : { ArrowUp: 'u', ArrowDown: 'n', ArrowLeft: 'l', ArrowRight: 'r' }[e.key]; if (!k || (on && e.target.closest && e.target.closest('button') && k === 'rub')) return; this.keys[k] = on; e.preventDefault(); if (k === 'rub' && on && !e.repeat && this.tap) this.tap(); };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key); this.kx = 360; this.ky = 560; this.kt = 0;
  }
  get on() { return this.id !== null || !!this.keys.rub; }
  step(dt) {
    if (this.id === null) { const k = this.keys; this.kx = Math.max(90, Math.min(630, this.kx + ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * 520 * dt)); this.ky = Math.max(300, Math.min(1000, this.ky + ((k.n ? 1 : 0) - (k.u ? 1 : 0)) * 520 * dt)); if (k.rub) { this.kt += dt; this.x = this.kx + Math.sin(this.kt * 9) * 60; this.y = this.ky; } }
    if (this.px === undefined) { this.px = this.x; this.py = this.y; } const q = 1 - Math.exp(-dt / 0.06); const vx = (this.x - this.px) / Math.max(dt, 0.004); const vy = (this.y - this.py) / Math.max(dt, 0.004); this.vx += (vx - this.vx) * q; this.vy += (vy - this.vy) * q; this.speed += (Math.hypot(vx, vy) - this.speed) * (1 - Math.exp(-dt / 0.14)); this.px = this.x; this.py = this.y; if (!this.on) { this.vx = this.vy = this.speed = 0; }
  }
  drop() { this.id = null; this.keys = {}; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
