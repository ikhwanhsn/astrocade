import { W } from './config.js';
import { dist, segmentsCross, contains, area } from './geometry.js';

const STEP = 14;
const CLOSE_GAP = 110;
const MIN_AREA = 3500;
const SKY_TOP = 190;
const SKY_BOTTOM = 770;
const rand = (a, b) => a + Math.random() * (b - a);

// The rules, free of any drawing or sound. `emit(name, data)` reports what
// happened so the presentation layer can react.
export class World {
  constructor(config, emit) {
    this.config = config;
    this.emit = emit;
    this.yarn = config.yarn.start;
    this.time = 0;
    this.level = 0;
    this.score = 0;
    this.streak = 0;
    this.caught = 0;
    this.path = [];
    this.spent = 0;
    this.drawing = false;
    this.over = false;
    this.mothTimer = 5;
    this.hogTimer = 3;
    this.sheepTimer = 0;
    this.wool = [];
    this.moths = [];
    this.hogs = [];
    this.sheep = config.openingSheep.map((s) => this.makeSheep(s.x, s.y, !!s.gold));
  }

  get yarnLeft() {
    return Math.max(0, this.yarn - this.spent);
  }

  get multiplier() {
    return Math.min(5, 1 + Math.floor(this.streak / 2));
  }

  makeSheep(x, y, gold) {
    return { x, y, gold, angle: rand(0, 6.28), phase: rand(0, 6.28), face: Math.random() < 0.5 ? -1 : 1 };
  }

  startThread(p) {
    if (this.over) return;
    this.drawing = true;
    this.path = [{ ...p }];
    this.spent = 0;
  }

  moveThread(p) {
    if (!this.drawing || this.over) return;
    let last = this.path[this.path.length - 1];
    let gap = dist(last, p);
    while (gap >= STEP && this.drawing) {
      const next = { x: last.x + ((p.x - last.x) * STEP) / gap, y: last.y + ((p.y - last.y) * STEP) / gap };
      this.addPoint(next);
      last = next;
      gap = dist(last, p);
    }
  }

  addPoint(p) {
    const path = this.path;
    const last = path[path.length - 1];
    path.push(p);
    this.spent += (STEP / this.config.yarn.threadLength) * 100;
    for (let i = 0; i < path.length - 5; i++) {
      if (segmentsCross(path[i], path[i + 1], last, p)) {
        const loop = path.slice(i + 1);
        if (area(loop) >= MIN_AREA) this.closeLoop(loop, p);
        return;
      }
    }
    if (this.yarn - this.spent <= 1) this.dropThread(0.2, 'slack', p);
  }

  // Lifting the finger near any earlier part of the thread ties the loop too.
  closingLoop() {
    const path = this.path;
    if (path.length < 14) return null;
    const end = path[path.length - 1];
    let best = null;
    let bestGap = CLOSE_GAP;
    for (let i = 0; i < path.length - 12; i++) {
      const gap = dist(path[i], end);
      if (gap < bestGap) {
        bestGap = gap;
        best = i;
      }
    }
    if (best === null) return null;
    const loop = path.slice(best);
    return area(loop) >= MIN_AREA ? loop : null;
  }

  endThread() {
    if (!this.drawing) return;
    const loop = this.closingLoop();
    if (loop) this.closeLoop(loop, null);
    else if (this.path.length > 8) this.dropThread(0.2, 'slack', this.path[this.path.length - 1]);
    this.drawing = false;
    this.path = [];
    this.spent = 0;
  }

  closeLoop(loop, next) {
    const hog = this.hogs.find((h) => contains(loop, h));
    if (hog) {
      hog.pop = 1;
      this.dropThread(0.4, 'spike', hog);
      return;
    }
    const sheep = this.sheep.filter((s) => contains(loop, s));
    const moths = this.moths.filter((m) => contains(loop, m));
    this.sheep = this.sheep.filter((s) => !sheep.includes(s));
    this.moths = this.moths.filter((m) => !moths.includes(m));
    const n = sheep.length;
    let points = 0;
    if (n || moths.length) {
      this.streak++;
      points = (10 * n * n + 40 * moths.length + 50 * sheep.filter((s) => s.gold).length) * this.multiplier;
      this.score += points;
      this.caught += n;
      const bonus = 1 + 0.15 * Math.max(0, n - 1);
      sheep.forEach((s, i) => {
        this.wool.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, t: -i * 0.07, gold: s.gold, amount: this.config.yarn.perSheep * bonus * (s.gold ? 3 : 1) });
      });
    }
    this.emit('loop', { loop, sheep, moths, points });
    this.path = next ? [{ ...next }] : [];
    this.spent = 0;
  }

  dropThread(lossShare, reason, at) {
    this.yarn -= this.spent * lossShare;
    this.streak = 0;
    this.emit('snap', { path: this.path, reason, at });
    this.drawing = false;
    this.path = [];
    this.spent = 0;
  }

  update(dt) {
    if (this.over) return;
    this.time += dt;
    const { yarn, danger, sheep } = this.config;
    this.yarn -= (yarn.drain * (1 + 0.13 * this.level) + this.time * 0.01) * dt;
    this.updateWool(dt);
    this.updateSheep(dt, sheep);
    this.updateMoths(dt, danger);
    this.updateHogs(dt, danger);
    if (this.yarn <= 0) {
      this.yarn = 0;
      this.over = true;
      this.emit('over', {});
    }
  }

  updateWool(dt) {
    for (const w of this.wool) {
      w.t += dt * 1.9;
      if (w.t < 1) continue;
      this.yarn += w.amount;
      this.emit('knit', w);
    }
    this.wool = this.wool.filter((w) => w.t < 1);
    if (this.yarn >= 100) {
      this.level++;
      this.yarn = Math.min(90, this.yarn - 30);
      const points = 200 * this.level;
      this.score += points;
      this.emit('sweater', { level: this.level, points });
    }
  }

  updateSheep(dt, settings) {
    this.sheepTimer -= dt;
    if (this.sheep.length < settings.count && this.sheepTimer <= 0) {
      const left = Math.random() < 0.5;
      const gold = this.time > 12 && Math.random() < settings.goldChance;
      const s = this.makeSheep(left ? -60 : W + 60, rand(SKY_TOP + 40, SKY_BOTTOM - 40), gold);
      s.angle = left ? rand(-0.4, 0.4) : Math.PI + rand(-0.4, 0.4);
      this.sheep.push(s);
      this.sheepTimer = 0.45;
    }
    const speed = settings.speed + this.level * 7;
    for (const s of this.sheep) {
      s.angle += Math.sin(this.time * 0.7 + s.phase) * dt * 0.8;
      this.roam(s, speed * (s.gold ? 2 : 1), dt, 60);
    }
  }

  roam(o, speed, dt, margin) {
    let vx = Math.cos(o.angle);
    let vy = Math.sin(o.angle);
    if (o.x < margin && vx < 0) vx = -vx;
    if (o.x > W - margin && vx > 0) vx = -vx;
    if (o.y < SKY_TOP && vy < 0) vy = -vy;
    if (o.y > SKY_BOTTOM && vy > 0) vy = -vy;
    o.angle = Math.atan2(vy, vx);
    o.x += vx * speed * dt;
    o.y += vy * speed * dt;
    if (Math.abs(vx) > 0.25) o.face = Math.sign(vx);
  }

  updateMoths(dt, danger) {
    const wanted = this.time < 10 && this.level === 0 ? 0 : Math.min(danger.maxMoths, 1 + Math.floor(this.level * 0.7));
    this.mothTimer -= dt;
    if (this.moths.filter((m) => !m.full).length < wanted && this.mothTimer <= 0) {
      const left = Math.random() < 0.5;
      this.moths.push({ x: left ? -70 : W + 70, y: rand(SKY_TOP, SKY_BOTTOM), angle: left ? 0 : Math.PI, phase: rand(0, 6), full: false, face: 1 });
      this.mothTimer = Math.max(1.4, 4.5 - this.level * 0.4);
      this.emit('moth', {});
    }
    const speed = danger.mothSpeed * (1 + 0.06 * this.level);
    for (const m of this.moths) {
      if (m.full) {
        m.y -= 420 * dt;
        m.x += Math.sin(this.time * 9 + m.phase) * 120 * dt;
        continue;
      }
      let target = null;
      let best = 380;
      for (const p of this.path) {
        const d = dist(p, m);
        if (d < best) {
          best = d;
          target = p;
        }
      }
      if (target && best < 30 && this.path.length > 5) {
        m.full = true;
        this.dropThread(0.45, 'bite', m);
        continue;
      }
      if (target) {
        const want = Math.atan2(target.y - m.y, target.x - m.x);
        const turn = Math.atan2(Math.sin(want - m.angle), Math.cos(want - m.angle));
        m.angle += Math.max(-3 * dt, Math.min(3 * dt, turn));
      } else m.angle += Math.sin(this.time * 1.6 + m.phase) * dt * 2;
      this.roam(m, speed * (target ? 1 : 0.7), dt, 50);
    }
    this.moths = this.moths.filter((m) => m.y > -120);
  }

  updateHogs(dt, danger) {
    const wanted = this.level < 2 ? 0 : Math.min(danger.maxHedgehogs, 1 + Math.floor((this.level - 2) / 2));
    this.hogTimer -= dt;
    if (this.hogs.length < wanted && this.hogTimer <= 0) {
      const lane = this.freeLane();
      this.hogs.push({ x: lane, y: -80, home: lane, depth: rand(330, 640), phase: rand(0, 6), life: 0, pop: 0 });
      this.hogTimer = 3;
    }
    for (const h of this.hogs) {
      h.life += dt;
      h.pop = Math.max(0, h.pop - dt * 2);
      const goal = h.life > 16 ? -160 : h.depth + Math.sin(h.life * 0.9 + h.phase) * 50;
      h.y += (goal - h.y) * Math.min(1, dt * 1.6);
      h.x = h.home + Math.sin(h.life * 0.6 + h.phase) * 45;
    }
    this.hogs = this.hogs.filter((h) => h.life < 16 || h.y > -110);
  }

  freeLane() {
    let best = 360;
    let bestGap = -1;
    for (let i = 0; i < 8; i++) {
      const x = rand(110, W - 110);
      const gap = Math.min(999, ...this.hogs.map((h) => Math.abs(h.home - x)));
      if (gap > bestGap) {
        bestGap = gap;
        best = x;
      }
    }
    return best;
  }
}
