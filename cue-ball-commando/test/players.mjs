import { angleDiff, castRay, isClear, tracePath } from '../src/geometry.js';

// Four stand-ins for people. They see what a player sees and send the same input a thumb would.
const DIRS = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)])];

export const STYLES = {
  // Walks at the nearest bot, holds fire straight at it, never banks or dodges on purpose.
  careless: { think: 0.35, react: 9, noise: 0.08, bank: 0, dodge: 0, dash: 0, gadget: 0 },
  // Keeps some distance, sometimes sidesteps, tries a bank only when nothing else can work.
  newcomer: { think: 0.32, react: 0.38, noise: 0.07, bank: 0.35, dodge: 0.5, dash: 0.25, gadget: 0.3 },
  // Dodges most things, banks often, but aims and reacts slower than the strong player.
  regular: { think: 0.24, react: 0.32, noise: 0.05, bank: 0.7, dodge: 0.8, dash: 0.6, gadget: 0.6 },
  // Reads wind-ups and shots after a human-sized delay, looks for banks, uses dash and gadget.
  strong: { think: 0.17, react: 0.25, noise: 0.035, bank: 1, dodge: 1, dash: 1, gadget: 1 },
};

const segmentDistance = (px, py, [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};

export class Player {
  constructor(style, random) {
    this.s = STYLES[style];
    this.style = style;
    this.random = random;
    this.seen = new WeakMap();
    this.clock = 0;
    this.wait = 0;
    this.move = [0, 0];
    this.aim = null;
  }

  shotSpots(world, shot, times) {
    const spots = [];
    let { x, y, a } = shot;
    let b = shot.bounced;
    let at = 0;
    for (const t of times) {
      let left = (t - at) * shot.speed;
      at = t;
      let gone = false;
      while (left > 0) {
        const wall = castRay(world.shapes, x, y, Math.cos(a), Math.sin(a), 5);
        const go = Math.min(left, wall.t);
        x += Math.cos(a) * go;
        y += Math.sin(a) * go;
        left -= go;
        if (wall.t > go + 1e-6) break;
        if (b++ >= shot.bounces) { gone = true; break; }
        const dot = Math.cos(a) * wall.nx + Math.sin(a) * wall.ny;
        a = Math.atan2(Math.sin(a) - 2 * dot * wall.ny, Math.cos(a) - 2 * dot * wall.nx);
        x += wall.nx * 0.05;
        y += wall.ny * 0.05;
      }
      if (gone) break;
      spots.push([t, x, y]);
    }
    return spots;
  }

  chooseMove(world) {
    const p = world.player;
    const { s } = this;
    const times = [0.08, 0.16, 0.26, 0.38, 0.52, 0.7];
    const threats = [];
    if (this.random() < s.dodge) {
      for (const shot of world.shots) {
        if (shot.mine) continue;
        if (!this.seen.has(shot)) this.seen.set(shot, this.clock);
        if (this.clock - this.seen.get(shot) >= s.react || Math.hypot(shot.x - p.x, shot.y - p.y) > 420) threats.push(this.shotSpots(world, shot, times));
      }
    }
    const speed = 255;
    let best = null;
    for (const [dx, dy] of DIRS) {
      let risk = 0;
      let soon = 0;
      for (const spots of threats) {
        for (const [t, x, y] of spots) {
          const d = Math.hypot(p.x + dx * speed * t - x, p.y + dy * speed * t - y);
          if (d < 40) {
            risk += (42 - d) / 8 / (0.2 + t);
            if (t < 0.2 && d < 32) soon = 1;
            break;
          }
        }
      }
      const ex = Math.max(50, Math.min(670, p.x + dx * speed * 0.45));
      const ey = Math.max(140, Math.min(970, p.y + dy * speed * 0.45));
      if (s.dodge && !isClear(world.shapes, p.x, p.y, ex, ey, 20)) risk += 1.5;
      let near = Infinity;
      let watchers = 0;
      for (const b of world.bots) {
        const d = Math.hypot(b.x - ex, b.y - ey);
        near = Math.min(near, d);
        if (isClear(world.shapes, b.x, b.y, ex, ey)) watchers++;
        if (!s.dodge) continue;
        if (d < b.r + 90) risk += 3;
        const lines = b.phase === 'wind' || b.phase === 'roll' ? b.lines || (b.line && [b.line]) : null;
        if (lines && (b.phase === 'roll' || b.wind < Math.max(0.05, b.windFor - s.react))) {
          for (const line of lines) {
            for (let i = 1; i < line.length; i++) if (segmentDistance(ex, ey, line[i - 1], line[i]) < (b.boss && b.doing === 'charge' ? b.r + 30 : 36)) risk += b.boss ? 5 : 2.5;
          }
        }
      }
      let want = 0;
      if (this.style === 'careless') want = -near / 200;
      else {
        want -= Math.max(0, watchers - 1) * 0.25 * s.dodge;
        want -= Math.abs(near - 330) / 500;
        want -= Math.hypot(ex - 360, ey - 700) / 900;
      }
      if (world.mission.goal === 'hold') want -= Math.max(0, Math.hypot(ex - world.mission.zone[0], ey - world.mission.zone[1]) - world.mission.zone[2] * 0.7) / 25;
      const score = want - risk + this.random() * (s.dodge === 1 ? 0.1 : 0.9);
      if (!best || score > best.score) best = { score, risk, soon, dx, dy };
    }
    this.move = [best.dx, best.dy];
    this.dash = best.soon && best.risk > 4 && this.random() < s.dash;
  }

  chooseAim(world) {
    const p = world.player;
    const { s } = this;
    const live = world.bots.filter((b) => b.spawn <= 0);
    this.aim = null;
    if (!live.length) return;
    let best = null;
    const wanted = live.filter((b) => b.wanted);
    if (this.random() < s.bank) {
      const off = this.random();
      for (let i = 0; i < 72; i++) {
        const a = ((i + off) / 72) * Math.PI * 2;
        const path = tracePath(world.shapes, p.x, p.y, a, world.bounces, world.weapon.reach, live, 0);
        const b = path.target;
        if (!b || (b.armour && path.bounces === 0)) continue;
        const flight = path.length / world.weapon.speed;
        let value = world.bankPower(path.bounces) / (0.5 + flight);
        if (path.bounces === 0 && (b.kind?.dodge || world.brain.dodge > 0.4)) value *= 0.6;
        if (b.wanted) value *= 2;
        if (b.phase === 'wind') value *= 1.2;
        if (!best || value > best.value) best = { value, a };
      }
    }
    if (!best) {
      const b = (wanted.length ? wanted : live).reduce((m, c) => (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(m.x - p.x, m.y - p.y) ? c : m));
      if (s.bank === 1 && !isClear(world.shapes, p.x, p.y, b.x, b.y)) return;
      best = { a: Math.atan2(b.y - p.y, b.x - p.x) };
    }
    this.aim = best.a + (this.random() + this.random() - 1) * 2 * s.noise;
  }

  input(world, dt) {
    this.clock += dt;
    this.wait -= dt;
    this.dash = false;
    if (this.wait <= 0) {
      this.wait = this.s.think * (0.8 + this.random() * 0.4);
      this.chooseMove(world);
      this.chooseAim(world);
    }
    const busy = world.bots.length >= 3 || world.bots.some((b) => b.boss);
    return {
      mx: this.move[0], my: this.move[1], aim: this.aim, fire: this.aim !== null, dash: this.dash,
      gadget: busy && this.s.gadget > 0 && this.random() < this.s.gadget * 0.05,
    };
  }

  pickPerk(offers) {
    if (this.style !== 'strong') return offers[Math.floor(this.random() * offers.length)];
    const order = ['patch', 'english', 'split', 'guard', 'magnet', 'trigger', 'cushion', 'chalkup', 'slick', 'blastdash'];
    return order.find((id) => offers.includes(id));
  }
}
