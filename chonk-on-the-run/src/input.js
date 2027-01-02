// One thumb anywhere: the cat runs the way the thumb moves, and leaps when it lets go. Keys work too, with space to leap.
export class Input {
  constructor(root, change) {
    this.root = root; this.change = change; this.on = false; this.keys = {}; this.dir = null; this.id = null; this.let = false; this.kicks = 0; this.edge = 0;
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; if (this.tap) this.tap(e); if (this.on) this.kicks++; if (!this.on || this.id !== null) return; this.id = e.pointerId; this.since = performance.now(); [this.x, this.y] = at(e); this.edge = this.x; this.way = 1; this.dx = this.dy = 0; this.show(); e.preventDefault(); };
    this.move = (e) => {
      if (e.pointerId !== this.id) return; const [x, y] = at(e); let dx = x - this.x; let dy = y - this.y; const d = Math.hypot(dx, dy); if (x * this.way > this.edge * this.way) this.edge = x; else if (Math.abs(x - this.edge) > 45) { this.way = -this.way; this.edge = x; this.kicks++; }
      if (d > 70) { this.x += dx * (1 - 70 / d); this.y += dy * (1 - 70 / d); dx = x - this.x; dy = y - this.y; } // the stick trails the thumb
      this.dx = dx; this.dy = dy; if (d > 10) this.dir = { x: dx / Math.hypot(dx, dy), z: dy / Math.hypot(dx, dy) }; this.show();
    };
    this.up = (e) => { if (e.pointerId !== this.id) return; this.id = null; this.dir = null; this.change(null); if (e.type === 'pointerup' && this.on) this.let = true; };
    this.key = (e) => { const go = e.type === 'keydown'; if ((e.key === ' ' || e.key === 'Enter') && this.on) { if (go && !e.repeat) { this.let = true; this.kicks++; } e.preventDefault(); return; } const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key]; if (!k) return; if (go && !e.repeat) this.kicks++; this.keys[k] = go; if (go && this.tap) this.tap(e); e.preventDefault(); };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  show() { this.change({ x: this.x, y: this.y, dx: this.dx, dy: this.dy }); }
  clear() { this.id = null; this.dir = null; this.keys = {}; this.let = false; this.kicks = 0; this.change(null); }
  // Taps, shakes and keys since the last look, for wriggling free.
  get kick() { const n = this.kicks; this.kicks = 0; return n; }
  get leap() { const l = this.let; this.let = false; return l; }
  get heading() { const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); const z = (this.keys.n ? 1 : 0) - (this.keys.u ? 1 : 0); if (x || z) { const l = Math.hypot(x, z); return { x: x / l, z: z / l }; } return this.dir; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
