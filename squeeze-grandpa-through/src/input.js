// One finger anywhere: down, move, up, in the 720 by 1280 picture. Arrow keys aim and space pulls and lets go.
export class Input {
  // on: { down(x, y), move(x, y), up() }
  constructor(root, on) {
    this.root = root; this.on = on; this.id = null; this.keys = {}; const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel') || this.id !== null) return; this.id = e.pointerId; on.down(...at(e)); e.preventDefault(); };
    this.move = (e) => { if (e.pointerId === this.id) on.move(...at(e)); }; this.up = (e) => { if (e.pointerId !== this.id) return; this.id = null; on.up(); };
    this.key = (e) => { const go = e.type === 'keydown'; const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' }[e.key]; if (k) { this.keys[k] = go; e.preventDefault(); } if (e.key !== ' ' && e.key !== 'ArrowDown') return; if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); if (go && !e.repeat && this.id === null) { this.id = 'key'; this.held = 0; this.kx = 360; on.down(360, 700); } else if (!go && this.id === 'key') { this.id = null; on.up(); } };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  // With the keyboard the pull grows while space is held.
  tick(dt) { if (this.id !== 'key') return; this.held = Math.min(1, this.held + dt * 1.3); this.kx += ((this.keys.l ? 1 : 0) - (this.keys.r ? 1 : 0)) * dt * 260; this.on.move(this.kx, 700 + this.held * 220); }
  clear() { this.id = null; this.keys = {}; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
