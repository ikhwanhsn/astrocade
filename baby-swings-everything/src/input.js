// One thumb anywhere: drag to run, let go to swing. Arrow keys or WASD run too; letting go of them swings, and so does space.
export class Input {
  constructor(root, show) {
    this.root = root; this.show = show; this.on = false; this.keys = {}; this.clear();
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; if (this.tap) this.tap(e); if (!this.on || this.id !== null) return; this.id = e.pointerId; [this.x, this.y] = at(e); this.dx = this.dy = 0; this.dir = null; this.show({ x: this.x, y: this.y, dx: 0, dy: 0 }); e.preventDefault(); };
    this.move = (e) => { if (e.pointerId !== this.id) return; const [x, y] = at(e); let dx = x - this.x; let dy = y - this.y; const d = Math.hypot(dx, dy); if (d > 78) { this.x += dx * (1 - 78 / d); this.y += dy * (1 - 78 / d); dx = x - this.x; dy = y - this.y; } this.dx = dx; this.dy = dy; if (d > 14) { const l = Math.hypot(dx, dy) || 1; const k = Math.min(1, d / 46); this.dir = { x: (dx / l) * k, z: (dy / l) * k }; } this.show({ x: this.x, y: this.y, dx, dy }); };
    this.up = (e) => { if (e.pointerId !== this.id) return; this.id = null; if (!this.dir) this.flick = true; this.dir = null; this.show(null); };
    this.key = (e) => { const go = e.type === 'keydown'; if (e.key === ' ' || e.key === 'Enter') { if (this.on || this.tap) { if (go && !e.repeat) { if (this.tap) this.tap(e); else this.flick = true; } e.preventDefault(); } return; } const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key]; if (k) { if (go && this.tap) this.tap(e); this.keys[k] = go; e.preventDefault(); } };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  clear() { this.id = null; this.dir = null; this.keys = {}; this.flick = false; this.show(null); }
  // A tap without a drag swings as well.
  get tapped() { const f = this.flick; this.flick = false; return f; }
  get heading() { if (this.id !== null) return this.dir; const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); const z = (this.keys.n ? 1 : 0) - (this.keys.u ? 1 : 0); const l = Math.hypot(x, z); return l ? { x: x / l, z: z / l } : null; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
