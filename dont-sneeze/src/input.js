// One thumb anywhere: down to breathe in, move to aim, up to sneeze. Arrow keys or WASD aim and space breathes in.
export class Input {
  constructor(root, change) {
    this.root = root; this.change = change; this.on = false; this.keys = {}; this.clear();
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; if (this.tap) this.tap(e); if (!this.on || this.id !== null) return; this.id = e.pointerId; [this.x, this.y] = at(e); this.dx = this.dy = 0; this.aim = null; this.show(); e.preventDefault(); };
    this.move = (e) => {
      if (e.pointerId !== this.id) return; const [x, y] = at(e); let dx = x - this.x; let dy = y - this.y; const d = Math.hypot(dx, dy); if (d > 80) { this.x += dx * (1 - 80 / d); this.y += dy * (1 - 80 / d); dx = x - this.x; dy = y - this.y; } // the stick trails the thumb
      this.dx = dx; this.dy = dy; if (d > 20) this.aim = Math.atan2(dy, dx); this.show();
    };
    this.up = (e) => { if (e.pointerId !== this.id) return; this.id = null; this.change(null); };
    this.key = (e) => { const go = e.type === 'keydown'; if (e.key === ' ' || e.key === 'Enter') { if (this.on || this.tap) { if (go && !e.repeat && this.tap) this.tap(e); if (this.on) this.keys.hold = go; e.preventDefault(); } return; } const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key]; if (k) { this.keys[k] = go; e.preventDefault(); } };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  show() { this.change({ x: this.x, y: this.y, dx: this.dx, dy: this.dy }); }
  clear() { this.id = null; this.aim = null; this.keys = {}; this.change(null); }
  get hold() { return this.id !== null || !!this.keys.hold; }
  get angle() { const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); const y = (this.keys.n ? 1 : 0) - (this.keys.u ? 1 : 0); return x || y ? Math.atan2(y, x) : this.id !== null ? this.aim : null; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
