import { GIANT_W, GIANT_H, W } from './config.js';
import { SWEATERS } from './sweaters.js';
import { dist } from './geometry.js';
import { backdrop, giant, sprite } from './draw.js';

const GRID = 2;
const clamp = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)) / GRID) * GRID;

// Edit mode: drag the giant and the opening flock; every change is written
// straight into window.gameConfig.
export class Editor {
  constructor(app) {
    this.app = app;
    this.config = app.config;
    this.selected = null;
  }

  get flock() {
    return this.config.openingSheep;
  }

  buttons() {
    const list = [{ x: 24, y: 32, w: 200, h: 100, color: '#2fa898', text: '+ Sheep', size: 38, tap: () => this.add() }];
    if (this.flock.includes(this.selected)) {
      list.push(
        { x: 248, y: 32, w: 200, h: 100, color: '#e0a21c', text: this.selected.gold ? 'Plain' : 'Gold', size: 38, tap: () => this.update(this.selected, { gold: !this.selected.gold }) },
        { x: 472, y: 32, w: 200, h: 100, color: '#ff6b57', text: 'Delete', size: 38, tap: () => this.remove() },
      );
    }
    return list;
  }

  // Replacing the array makes the change visible to the host's undo tracking.
  update(sheep, change) {
    const next = { ...sheep, ...change };
    this.config.openingSheep = this.flock.map((s) => (s === sheep ? next : s));
    this.selected = next;
  }

  add() {
    if (this.flock.length >= 12) return;
    const sheep = { x: W / 2, y: 480, gold: false };
    this.config.openingSheep = [...this.flock, sheep];
    this.selected = sheep;
  }

  remove() {
    this.config.openingSheep = this.flock.filter((s) => s !== this.selected);
    this.selected = null;
  }

  down(p) {
    const sheep = [...this.flock].reverse().find((s) => dist(s, p) < 66);
    const g = this.config.giant;
    const onGiant = Math.abs(p.x - g.x) < GIANT_W / 2 && Math.abs(p.y - g.y) < GIANT_H / 2;
    this.selected = sheep ?? (onGiant ? 'giant' : null);
    const origin = sheep ?? (onGiant ? g : null);
    this.grab = origin && { dx: origin.x - p.x, dy: origin.y - p.y };
  }

  move(p) {
    if (!this.grab) return;
    const x = p.x + this.grab.dx;
    const y = p.y + this.grab.dy;
    if (this.selected === 'giant') this.config.giant = { ...this.config.giant, x: clamp(x, 200, 520), y: clamp(y, 980, 1140) };
    else if (this.selected) this.update(this.selected, { x: clamp(x, 60, W - 60), y: clamp(y, 200, 760) });
  }

  up() {
    this.grab = null;
  }

  draw(ctx) {
    const { images } = this.app;
    backdrop(ctx, images.bg);
    giant(ctx, images.giant, SWEATERS[0], this.config.yarn.start / 100, this.config.giant);
    for (const s of this.flock) sprite(ctx, images[s.gold ? 'goldsheep' : 'sheep'], s.x, s.y, 112);
    if (!this.selected) return;
    ctx.beginPath();
    if (this.selected === 'giant') ctx.roundRect(this.config.giant.x - GIANT_W / 2, this.config.giant.y - GIANT_H / 2, GIANT_W, GIANT_H, 40);
    else ctx.arc(this.selected.x, this.selected.y, 74, 0, 7);
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffe45c';
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
