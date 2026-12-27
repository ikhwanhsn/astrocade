// One thumb: the skimmer goes where the thumb is, a little above it so it stays in view. Arrow keys work too.
const ABOVE = 96;

export class Input {
  constructor(root) {
    this.root = root; this.on = false; this.keys = {}; this.id = null; this.at = null;
    const at = (e) => { const r = root.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280 - ABOVE]; };
    this.down = (e) => { if (e.target.closest('[data-act],.panel')) return; if (this.first) this.first(e); if (!this.on) return; this.id = e.pointerId; this.at = at(e); e.preventDefault(); };
    this.move = (e) => { if (!this.on || (e.pointerType === 'mouse' ? e.target.closest('[data-act]') : e.pointerId !== this.id)) return; this.at = at(e); };
    this.up = (e) => { if (e.pointerId === this.id) this.id = null; };
    this.key = (e) => { const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key]; if (!k) return; this.keys[k] = e.type === 'keydown'; if (this.first && this.keys[k]) this.first(e); e.preventDefault(); };
    root.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
  }
  clear() { this.id = null; this.at = null; this.keys = {}; }
  tick(dt) { const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); const y = (this.keys.n ? 1 : 0) - (this.keys.u ? 1 : 0); if (x || y) { const a = this.at || [360, 800]; this.at = [Math.max(30, Math.min(690, a[0] + x * dt * 1100)), Math.max(420, Math.min(1180, a[1] + y * dt * 900))]; } return this.at; }
  stop() { const { root } = this; root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); }
}
