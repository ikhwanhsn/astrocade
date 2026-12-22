import { clamp } from './geometry.js';

const REACH = 80;
const KEYS = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };

const stick = () => ({ active: false, id: null, from: [0, 0], dx: 0, dy: 0 });

/*
 * Two thumbs: the left half moves, the right half aims. A small drag on the
 * right only aims; past the dashed ring it fires. Mouse and keys work as well.
 */
export class Pad {
  constructor(canvas) {
    this.canvas = canvas;
    this.move = stick();
    this.aim = stick();
    this.fireAt = 46;
    this.dashButton = { x: 360, y: 1078, r: 56 };
    this.gadgetButton = { x: 360, y: 1206, r: 56 };
    this.keys = new Set();
    this.mouse = null;
    this.mouseDown = false;
    this.moved = false;
    this.fired = false;
    this.enabled = false;
    this.clearTaps();
    this.off = new AbortController();
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.off.signal, passive: false });
    on(canvas, 'pointerdown', (e) => this.down(e));
    on(canvas, 'pointermove', (e) => this.drag(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, type, (e) => this.up(e));
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => this.key(e, true));
    on(window, 'keyup', (e) => this.key(e, false));
    on(window, 'blur', () => this.reset());
  }

  clearTaps() {
    this.dash = false;
    this.gadget = false;
  }

  reset() {
    this.move = stick();
    this.aim = stick();
    this.keys.clear();
    this.mouseDown = false;
    this.clearTaps();
  }

  spot(e) {
    const box = this.canvas.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * 720, ((e.clientY - box.top) / box.height) * 1280];
  }

  down(e) {
    if (!this.enabled) return;
    e.preventDefault();
    const [x, y] = this.spot(e);
    for (const [name, b] of [['dash', this.dashButton], ['gadget', this.gadgetButton]]) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + 8) {
        this[name] = true;
        return;
      }
    }
    if (e.pointerType === 'mouse' && y < 1000) {
      this.mouse = [x, y];
      this.mouseDown = true;
      return;
    }
    const side = x < 360 ? this.move : this.aim;
    if (side.active) return;
    this.canvas.setPointerCapture?.(e.pointerId);
    Object.assign(side, { active: true, id: e.pointerId, from: [clamp(x, 95, 625), clamp(y, 200, 1180)], dx: 0, dy: 0 });
  }

  drag(e) {
    const [x, y] = this.spot(e);
    if (e.pointerType === 'mouse') this.mouse = y < 1000 ? [x, y] : null;
    for (const s of [this.move, this.aim]) {
      if (s.id !== e.pointerId || !s.active) continue;
      const dx = x - s.from[0];
      const dy = y - s.from[1];
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, REACH / d);
      s.dx = dx * k;
      s.dy = dy * k;
    }
  }

  up(e) {
    if (e.pointerType === 'mouse') this.mouseDown = false;
    for (const name of ['move', 'aim']) if (this[name].id === e.pointerId) this[name] = stick();
  }

  key(e, down) {
    const k = e.key.toLowerCase();
    if (!this.enabled) return;
    if (KEYS[k] || k === ' ') e.preventDefault();
    if (down) this.keys.add(k);
    else this.keys.delete(k);
    if (down && !e.repeat && k === ' ') this.dash = true;
    if (down && !e.repeat && (k === 'e' || k === 'q')) this.gadget = true;
  }

  get firing() {
    return this.mouseDown || Math.hypot(this.aim.dx, this.aim.dy) > this.fireAt;
  }

  read(player) {
    let mx = this.move.dx / REACH;
    let my = this.move.dy / REACH;
    for (const k of this.keys) {
      if (!KEYS[k]) continue;
      mx += KEYS[k][0];
      my += KEYS[k][1];
    }
    const size = Math.hypot(mx, my);
    if (size > 1) {
      mx /= size;
      my /= size;
    }
    let aim = null;
    if (this.aim.active && Math.hypot(this.aim.dx, this.aim.dy) > 12) aim = Math.atan2(this.aim.dy, this.aim.dx);
    else if (this.mouse && !this.aim.active) aim = Math.atan2(this.mouse[1] - player.y, this.mouse[0] - player.x);
    const fire = aim !== null && this.firing;
    if (size > 0.3) this.moved = true;
    if (fire) this.fired = true;
    const input = { mx, my, aim, fire, dash: this.dash, gadget: this.gadget };
    this.clearTaps();
    return input;
  }

  destroy() {
    this.off.abort();
  }
}
