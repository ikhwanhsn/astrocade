import { W } from './config.js';
import { dist, segmentsCross, contains, area } from './geometry.js';

const STEP = 14;
const CLOSE_GAP = 110;
const MIN_AREA = 3500;
const SKY_TOP = 190;
const SKY_BOTTOM = 770;
const SHEARS = 3;
const LAMBS = 6;
const NAP = 5;
const RAINBOW = 7;
const ROCKET_TIME = 3.4;
const rand = (a, b) => a + Math.random() * (b - a);

// The rules, free of any drawing or sound. `emit(name, data)` reports what
// happened so the presentation layer can react.
export class World {
  constructor(config, emit, lineup = []) {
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
    this.lineup = lineup;
    this.met = 0;
    this.trickTimer = 4;
    this.nap = 0;
    this.rainbow = 0;
    this.rockets = [];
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

  // Every sweater is bigger than the last: it takes more wool, and cools slower.
  get size() {
    return 1 + this.config.pace.grow * this.level;
  }

  // How hard the night is. It follows the sweaters finished, but never faster
  // than the clock, so knitting quickly does not shorten the run.
  get heat() {
    return Math.min(this.level, Math.floor(this.time / this.config.pace.heatEvery));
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
    const hogs = this.hogs.filter((h) => contains(loop, h));
    const hog = hogs[0];
    if (hog && !this.rainbow) {
      hog.pop = 1;
      this.dropThread(0.4, 'spike', hog);
      return;
    }
    const sheep = this.sheep.filter((s) => contains(loop, s));
    const moths = this.moths.filter((m) => contains(loop, m));
    for (const storm of sheep.filter((s) => s.kind === 'thunder')) this.strike(storm, sheep, moths);
    this.hogs = this.hogs.filter((h) => !hogs.includes(h));
    this.sheep = this.sheep.filter((s) => !sheep.includes(s) || s.shears > 1);
    this.moths = this.moths.filter((m) => !moths.includes(m));
    const n = sheep.length;
    let points = 0;
    if (n || moths.length || hogs.length) {
      this.streak++;
      const weight = sheep.reduce((sum, s) => sum + (s.lamb ? 0.5 : 1), 0);
      const tricks = sheep.filter((s) => s.kind && !(s.shears > 1)).length;
      points = (10 * Math.ceil(weight * weight) + 40 * (moths.length + hogs.length) + 50 * (sheep.filter((s) => s.gold).length + tricks)) * this.multiplier * (this.rainbow ? 2 : 1);
      this.score += points;
      this.caught += n;
      const bonus = 1 + 0.15 * Math.min(6, Math.max(0, n - 1));
      sheep.forEach((s, i) => this.throwWool(s, bonus, -i * 0.07));
    }
    this.emit('loop', { loop, sheep, moths: [...moths, ...hogs], points });
    for (const s of sheep) if (s.kind) this.trigger(s);
    this.path = next ? [{ ...next }] : [];
    this.spent = 0;
  }

  throwWool(s, bonus = 1, t = 0) {
    const share = s.gold ? 3 : s.lamb ? 0.35 : s.kind ? 1.5 : 1;
    this.wool.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, t, gold: s.gold, amount: (this.config.yarn.perSheep * bonus * share) / this.size });
  }

  // Lightning jumps from a stormy sheep to its nearest neighbours, which then
  // count as part of the same loop.
  strike(storm, sheep, moths) {
    const near = (list, taken, limit) => list
      .filter((o) => !taken.includes(o) && !o.shears && !o.full && o.x > 0 && o.x < W)
      .sort((a, b) => dist(a, storm) - dist(b, storm)).slice(0, limit);
    const flock = near(this.sheep, sheep, 4);
    const pests = near(this.moths, moths, 3);
    sheep.push(...flock);
    moths.push(...pests);
    this.emit('strike', { from: { x: storm.x, y: storm.y }, to: [...flock, ...pests].map((o) => ({ x: o.x, y: o.y })) });
  }

  trigger(s) {
    if (s.kind === 'giant_sheep' && s.shears > 1) {
      s.shears--;
      s.pop = 1;
      s.angle = rand(0, 6.28);
      this.emit('shear', s);
      return;
    }
    if (s.kind === 'popcorn') {
      for (let i = 0; i < LAMBS; i++) {
        const a = (i / LAMBS) * 6.28 + rand(-0.3, 0.3);
        const lamb = this.makeSheep(s.x, s.y, false);
        this.sheep.push({ ...lamb, lamb: true, angle: a, fling: 1 });
      }
    }
    if (s.kind === 'snooze') this.nap = NAP;
    if (s.kind === 'rainbow') this.rainbow = RAINBOW;
    if (s.kind === 'midas') {
      const plain = this.sheep.filter((o) => !o.kind && !o.lamb && !o.gold).sort((a, b) => dist(a, s) - dist(b, s));
      for (const o of plain.slice(0, 4)) {
        o.gold = true;
        this.emit('gild', o);
      }
    }
    if (s.kind === 'rocket') this.rockets.push({ x: s.x, y: s.y, angle: -1.57, life: 0, hits: 0 });
    this.emit('trick', s);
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
    this.rainbow = Math.max(0, this.rainbow - dt);
    this.updateWool(dt);
    this.updateRockets(dt);
    if (this.nap > 0) this.nap = Math.max(0, this.nap - dt);
    else {
      this.yarn -= (yarn.drain * (1 + 0.13 * this.heat) + this.time * 0.01) * dt / this.size;
      this.updateTricks(dt);
      this.updateSheep(dt, sheep);
      this.updateMoths(dt, danger);
      this.updateHogs(dt, danger);
    }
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
      const points = 200 * Math.min(10, this.level);
      this.score += points;
      this.emit('sweater', { level: this.level, points });
    }
  }

  // A new trick joins with every sweater, or every 25 seconds for a slower
  // player, and always shows up before the ones already met.
  updateTricks(dt) {
    const known = Math.min(this.lineup.length, 1 + Math.max(this.level, Math.floor(this.time / 25)));
    const about = this.sheep.filter((s) => s.kind);
    this.trickTimer -= dt;
    if (!known || this.trickTimer > 0 || about.length >= (this.level < 3 ? 1 : 2)) return;
    const pool = this.lineup.slice(0, known).filter((k) => !about.some((s) => s.kind === k));
    const kind = this.met < known ? this.lineup[this.met++] : pool[Math.floor(Math.random() * pool.length)];
    const left = Math.random() < 0.5;
    const s = this.makeSheep(left ? -90 : W + 90, rand(SKY_TOP + 130, SKY_BOTTOM - 130), false);
    this.sheep.push({ ...s, kind, angle: left ? 0 : Math.PI, shears: kind === 'giant_sheep' ? SHEARS : 0, pop: 0 });
    this.trickTimer = this.config.tricks.every;
    this.emit('arrive', { kind });
  }

  updateRockets(dt) {
    for (const r of this.rockets) {
      r.life += dt;
      let goal = null;
      for (const s of this.sheep) if (!s.kind && s.x > 0 && s.x < W && (!goal || dist(s, r) < dist(goal, r))) goal = s;
      const done = r.life > ROCKET_TIME;
      const want = goal && !done ? Math.atan2(goal.y - r.y, goal.x - r.x) : -1.57;
      const turn = Math.atan2(Math.sin(want - r.angle), Math.cos(want - r.angle));
      r.angle += Math.max(-7 * dt, Math.min(7 * dt, turn));
      const speed = Math.min(760, 260 + r.life * 700);
      r.x += Math.cos(r.angle) * speed * dt;
      r.y += Math.sin(r.angle) * speed * dt;
      const hit = this.sheep.filter((s) => !s.kind && dist(s, r) < 78);
      const pests = this.moths.filter((m) => !m.full && dist(m, r) < 78);
      if (!hit.length && !pests.length) continue;
      this.sheep = this.sheep.filter((s) => !hit.includes(s));
      this.moths = this.moths.filter((m) => !pests.includes(m));
      for (const s of [...hit, ...pests]) {
        const points = (20 + 10 * r.hits++) * this.multiplier;
        this.score += points;
        this.emit('ram', { x: s.x, y: s.y, points, hits: r.hits });
      }
      this.caught += hit.length;
      for (const s of hit) this.throwWool(s);
    }
    this.rockets = this.rockets.filter((r) => r.y > -160 && r.life < ROCKET_TIME + 3);
  }

  updateSheep(dt, settings) {
    this.sheepTimer -= dt;
    if (this.sheep.filter((s) => !s.kind && !s.lamb).length < settings.count && this.sheepTimer <= 0) {
      const left = Math.random() < 0.5;
      const gold = this.time > 12 && Math.random() < settings.goldChance;
      const s = this.makeSheep(left ? -60 : W + 60, rand(SKY_TOP + 40, SKY_BOTTOM - 40), gold);
      s.angle = left ? rand(-0.4, 0.4) : Math.PI + rand(-0.4, 0.4);
      this.sheep.push(s);
      this.sheepTimer = 0.45;
    }
    const speed = settings.speed + this.heat * 7;
    const ball = this.sheep.find((s) => s.kind === 'disco' && s.x > 60 && s.x < W - 60);
    for (const s of this.sheep) {
      if (s.pop) s.pop = Math.max(0, s.pop - dt * 2.5);
      if (s.fling) s.fling = Math.max(0, s.fling - dt * 1.7);
      if (ball && !s.kind && dist(s, ball) < 420) {
        this.dance(s, ball, dt);
        continue;
      }
      s.angle += Math.sin(this.time * 0.7 + s.phase) * dt * 0.8;
      const entering = s.x < 50 || s.x > W - 50;
      const pace = entering ? (s.kind ? 7 : 3) : s.fling ? 1 + s.fling * 12 : s.gold ? 2 : s.kind ? 0.8 : 1;
      this.roam(s, speed * pace, dt, s.shears ? 130 : 60);
    }
  }

  // Sheep near the disco sheep circle it closely, so one loop can take them all.
  dance(s, ball, dt) {
    const a = Math.atan2(s.y - ball.y, s.x - ball.x) + dt * 1.5;
    const r = dist(s, ball);
    const near = r + (105 - r) * Math.min(1, dt * 1.3);
    const x = ball.x + Math.cos(a) * near;
    s.face = Math.sign(x - s.x) || s.face;
    s.x = x;
    s.y = ball.y + Math.sin(a) * near;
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
    const wanted = this.time < 10 && this.level === 0 ? 0 : Math.min(danger.maxMoths, 1 + Math.floor(this.heat * 0.7));
    this.mothTimer -= dt;
    if (this.moths.filter((m) => !m.full).length < wanted && this.mothTimer <= 0) {
      const left = Math.random() < 0.5;
      this.moths.push({ x: left ? -70 : W + 70, y: rand(SKY_TOP, SKY_BOTTOM), angle: left ? 0 : Math.PI, phase: rand(0, 6), full: false, face: 1 });
      this.mothTimer = Math.max(1.4, 4.5 - this.heat * 0.4);
      this.emit('moth', {});
    }
    const speed = danger.mothSpeed * (1 + 0.06 * this.heat);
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
      if (target && !this.rainbow && best < 30 && this.path.length > 5) {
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
    const wanted = this.heat < 2 ? 0 : Math.min(danger.maxHedgehogs, 1 + Math.floor((this.heat - 2) / 2));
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
