import { TAU } from './geometry.js';
import { BALL_COLOURS } from './painter.js';

const FONT = "800 {s}px 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

// Sparks, chips, rings and floating numbers. Turns fight events into things to look at.
export class Effects {
  constructor() {
    this.bits = [];
    this.rings = [];
    this.words = [];
    this.marks = [];
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.redness = 0;
  }

  burst(x, y, count, colour, speed, size) {
    for (let i = 0; i < count && this.bits.length < 260; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.25 + Math.random() * 0.35, age: 0, size: size * (0.5 + Math.random()), colour });
    }
  }

  ring(x, y, r, colour, life = 0.35) {
    this.rings.push({ x, y, r, colour, life, age: 0 });
  }

  word(x, y, text, colour, size) {
    if (this.words.length < 24) this.words.push({ x, y, text, colour, size, age: 0 });
  }

  take(event) {
    const { type, x, y } = event;
    switch (type) {
      case 'shoot':
        this.burst(x + Math.cos(event.a) * 26, y + Math.sin(event.a) * 26, 3, '#ffe9b0', 160, 4);
        break;
      case 'bounce':
        this.burst(x, y, event.mine ? 5 : 2, event.mine ? (event.bounced > 1 ? '#7dffd6' : '#ffcf4a') : '#ff8ad8', 190, 4);
        if (event.mine) this.ring(x, y, 20 + event.bounced * 8, '#ffcf4a', 0.22);
        break;
      case 'hit':
        this.burst(x, y, 5 + event.bounced * 3, event.bounced ? '#ffcf4a' : '#ffffff', 240, 5);
        this.word(x, y - 26, event.damage, event.bounced > 1 ? '#7dffd6' : event.bounced ? '#ffd75e' : '#ffffff', 26 + event.bounced * 9);
        break;
      case 'clank':
        this.burst(x, y, 6, '#d5dbe3', 260, 4);
        this.ring(x, y, 26, '#ffffff', 0.2);
        break;
      case 'kill':
        this.burst(x, y, event.boss ? 60 : 20, BALL_COLOURS[event.n], event.boss ? 520 : 340, event.boss ? 13 : 9);
        this.burst(x, y, event.boss ? 24 : 8, '#f7efdc', 280, 7);
        this.ring(x, y, event.r * 2.6, '#ffffff');
        this.marks.push({ x, y, r: event.r, colour: BALL_COLOURS[event.n], age: 0 });
        if (this.marks.length > 14) this.marks.shift();
        this.word(x, y - 44, `+${event.coins}`, '#ffcf4a', 34);
        this.shake = Math.max(this.shake, event.boss ? 16 : event.bounced ? 7 : 4);
        break;
      case 'boom':
        this.burst(x, y, 26, '#7cc4ff', 380, 10);
        this.ring(x, y, event.r, '#cfe9ff', 0.3);
        this.shake = Math.max(this.shake, 8);
        break;
      case 'slam':
        this.burst(x, y, 14, '#e8d2a8', 300, 7);
        this.shake = Math.max(this.shake, 12);
        break;
      case 'hurt':
        this.burst(x, y, 18, '#f7efdc', 320, 7);
        this.redness = 0.7;
        this.shake = 14;
        break;
      case 'guard':
        this.ring(x, y, 70, '#8cd2ff');
        break;
      case 'dash':
        this.ring(x, y, 46, '#ffffff', 0.25);
        break;
      case 'volley':
        this.ring(x, y, 260, '#ffcf4a', 0.6);
        break;
      case 'gadget':
        this.ring(x, y, 130, '#ffcf4a', 0.45);
        break;
      default:
    }
  }

  step(dt) {
    for (const b of this.bits) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 1 - 4 * dt;
      b.vy *= 1 - 4 * dt;
    }
    for (const r of this.rings) r.age += dt;
    for (const w of this.words) {
      w.age += dt;
      w.y -= 60 * dt;
    }
    for (const m of this.marks) m.age += dt;
    this.bits = this.bits.filter((b) => b.age < b.life);
    this.rings = this.rings.filter((r) => r.age < r.life);
    this.words = this.words.filter((w) => w.age < 0.7);
    this.shake = Math.max(0, this.shake - dt * 40);
    this.shakeX = (Math.random() - 0.5) * this.shake;
    this.shakeY = (Math.random() - 0.5) * this.shake;
    this.redness = Math.max(0, this.redness - dt * 1.6);
  }

  drawUnder(c) {
    for (const m of this.marks) {
      c.globalAlpha = 0.16;
      c.fillStyle = m.colour;
      c.beginPath();
      c.arc(m.x, m.y, m.r * 1.2, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  drawOver(c) {
    for (const b of this.bits) {
      c.globalAlpha = 1 - b.age / b.life;
      c.fillStyle = b.colour;
      c.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
    }
    for (const r of this.rings) {
      const k = r.age / r.life;
      c.globalAlpha = 1 - k;
      c.strokeStyle = r.colour;
      c.lineWidth = 6 * (1 - k) + 1;
      c.beginPath();
      c.arc(r.x, r.y, r.r * (0.3 + 0.7 * k), 0, TAU);
      c.stroke();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const w of this.words) {
      c.globalAlpha = Math.min(1, 2 - w.age / 0.35);
      c.font = FONT.replace('{s}', w.size);
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(25,12,5,0.8)';
      c.strokeText(w.text, w.x, w.y);
      c.fillStyle = w.colour;
      c.fillText(w.text, w.x, w.y);
    }
    c.globalAlpha = 1;
  }
}
