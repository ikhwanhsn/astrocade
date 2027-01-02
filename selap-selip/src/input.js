// Any finger steers by sliding, including one that is resting on a button. Brake is held, horn is tapped.
export class Input {
  constructor(root) {
    this.root = root;
    this.dx = 0; this.braking = false; this.honk = false; this.moved = 0; this.on = false; this.gain = 1; this.touched = false;
    this.fingers = new Map();
    this.keys = {};
    const down = (e) => {
      if (e.target.closest('[data-act]')) return;
      // A finger put down between two rides already belongs to the next one.
      if (!this.on && !this.between) return;
      const role = e.target.closest('[data-hold]')?.dataset.hold;
      this.fingers.set(e.pointerId, { x: e.clientX, role });
      this.touched = true;
      if (role === 'horn' && this.on) this.honk = true;
      this.mark();
      e.preventDefault();
    };
    const move = (e) => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      const d = (e.clientX - f.x) * 0.0165 * this.gain;
      f.x = e.clientX;
      this.dx += d; this.moved += Math.abs(d); this.touched = true;
    };
    const up = (e) => { this.fingers.delete(e.pointerId); this.mark(); };
    root.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const key = (e, on) => {
      const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'b', s: 'b', ' ': 'b', h: 'h', Enter: 'h', ArrowUp: 'h' }[e.key];
      if (!k) return;
      if (on && !e.repeat && k === 'h' && this.on) this.honk = true;
      this.keys[k] = on; this.touched = true;
      if (this.on) e.preventDefault();
      this.mark();
    };
    const kd = (e) => key(e, true); const ku = (e) => key(e, false);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    this.off = () => { root.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }

  mark() {
    this.braking = !!this.keys.b || [...this.fingers.values()].some((f) => f.role === 'brake');
    this.root.querySelector('[data-hold=brake]')?.classList.toggle('held', this.braking);
  }

  // Starts afresh but keeps the fingers that are already down.
  settle() { this.dx = 0; this.honk = false; this.moved = 0; this.touched = this.fingers.size > 0; this.mark(); }

  clear() { this.fingers.clear(); this.keys = {}; this.dx = 0; this.honk = false; this.mark(); }

  take(dt) {
    if (this.keys.l) { this.dx -= 6.4 * dt; this.moved += 6 * dt; }
    if (this.keys.r) { this.dx += 6.4 * dt; this.moved += 6 * dt; }
    const out = { dx: this.dx, brake: this.braking, horn: this.honk };
    this.dx = 0; this.honk = false;
    return out;
  }
}
