// One thumb anywhere: the sleigh heads the way the thumb moves. Keys work too.
export class Input {
  constructor(root, change) {
    this.root = root; this.change = change; this.on = false; this.keys = {}; this.dir = null; this.id = null;
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; if (this.tap && this.tap(e) === false) return; if (!this.on || this.id !== null) return; this.id = e.pointerId; [this.x, this.y] = at(e); this.dx = this.dy = 0; this.show(); e.preventDefault(); };
    this.move = (e) => {
      if (e.pointerId !== this.id) return; const [x, y] = at(e); let dx = x - this.x; let dy = y - this.y; const d = Math.hypot(dx, dy);
      // The stick trails the thumb, so drawing small circles works anywhere.
      if (d > 58) { this.x += dx * (1 - 58 / d); this.y += dy * (1 - 58 / d); dx = x - this.x; dy = y - this.y; }
      this.dx = dx; this.dy = dy; if (d > 12) this.dir = { x: dx / Math.hypot(dx, dy), z: dy / Math.hypot(dx, dy) }; this.show();
    };
    this.up = (e) => { if (e.pointerId === this.id) { this.id = null; this.dir = null; this.change(null); } };
    this.key = (e) => { const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key]; if (!k) return; this.keys[k] = e.type === 'keydown'; if (this.keys[k] && this.tap) this.tap(e); e.preventDefault(); };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  show() { this.change({ x: this.x, y: this.y, dx: this.dx, dy: this.dy }); }
  clear() { this.id = null; this.dir = null; this.keys = {}; this.change(null); }
  get heading() { const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); const z = (this.keys.n ? 1 : 0) - (this.keys.u ? 1 : 0); if (x || z) { const l = Math.hypot(x, z); return { x: x / l, z: z / l }; } return this.dir; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
