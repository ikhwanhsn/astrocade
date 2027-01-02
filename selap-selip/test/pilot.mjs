// A simulated rider: sees the road a moment late, aims with a wobble, brakes and honks when boxed in, and sometimes looks away.
import { EDGE } from '../src/sim.js';

export const SKILLS = {
  pemula: { late: 0.42, shake: 0.2, margin: 0.34, look: 26, horn: 0.5, lapse: 0.16 },
  biasa: { late: 0.26, shake: 0.1, margin: 0.2, look: 38, horn: 0.8, lapse: 0.07 },
  jago: { late: 0.12, shake: 0.035, margin: 0.09, look: 55, horn: 1, lapse: 0.02 },
};

export class Pilot {
  // greedy: how many metres of free road a coin is worth; 0 rides as if there were none.
  constructor(skill, rnd, greedy = 0) {
    this.greedy = greedy;
    Object.assign(this, SKILLS[skill]);
    this.rnd = rnd;
    this.memory = [];
    this.next = 0;
    this.goal = 1.65;
    this.brake = false;
  }

  read(sim) {
    const list = [];
    const add = (x, w, s, l, v, soft) => list.push({ x, w: w / 2 + 0.3, s, l: l / 2 + 0.92, v, soft });
    for (const c of sim.cars) { add((c.x + (c.act ? c.tx : c.x)) / 2, c.k.w + (c.act ? Math.abs(c.tx - c.x) : 0), c.s, c.k.l, c.v * c.dir); if (c.door > 0 || c.act === 'pintu') add(c.x + c.k.w / 2 + 0.42, 0.84, c.s + 0.3, 1, 0); }
    for (const p of sim.people) if (p.kind !== 'ayam') add(p.x + p.dir * 0.7, 2.2, p.s, 1, 0);
    for (const f of sim.fixed) { if (f.type === 'galian') add(f.x, 2.4, f.s, 4, 0); if (f.type === 'lubang') add(f.x, 1, f.s, 1, 0, true); if (f.type === 'palang' && (f.shut || f.warn)) add(0, 20, f.s, 6.6, 0); }
    return { list, bumps: sim.fixed.filter((f) => f.type === 'polisi' && !f.done).map((f) => f.s), s: sim.s, t: sim.t };
  }

  steer(sim, dt) {
    // Attention slips now and then: for most of a second nothing new is noticed.
    if (this.away > 0) { this.away -= dt; this.memory.push(this.read(sim)); return { dx: 0, brake: this.brake, horn: false }; }
    if (this.rnd() < this.lapse * dt) this.away = 0.5 + this.rnd() * 0.7;
    this.memory.push(this.read(sim));
    while (this.memory.length > 1 && sim.t - this.memory[1].t >= this.late) this.memory.shift();
    const seen = this.memory[0];
    const lag = sim.t - seen.t;
    const free = (x, from) => {
      // Metres of clear road if the bike slides to x now.
      let best = this.look;
      const v = Math.max(sim.v, 4);
      for (const o of seen.list) {
        const os = o.s + o.v * lag;
        const d = os - sim.s;
        if (d < -o.l || (o.soft && (d < 0 || sim.v < 6))) continue;
        const close = Math.max(0.4, v - o.v);
        const t0 = Math.max(0, (d - o.l) / close);
        const t1 = Math.max(0, (d + o.l) / close);
        const side = 5.2;
        const xa = from + Math.sign(x - from) * Math.min(Math.abs(x - from), side * t0);
        const xb = from + Math.sign(x - from) * Math.min(Math.abs(x - from), side * t1);
        const m = this.margin * (d - o.l < 1 ? 0.2 : 1);
        if (Math.max(xa, xb) > o.x - o.w - m && Math.min(xa, xb) < o.x + o.w + m) { const reach = Math.max(0, d - o.l) * (o.v < v ? v / close : 9); if (reach < best) best = reach; }
      }
      return best;
    };
    let horn = false;
    if (sim.t >= this.next) {
      this.next = sim.t + 0.08 + this.late * 0.35;
      let top = -1e9;
      const twoWay = sim.oncoming;
      for (let x = -EDGE + 0.35; x <= EDGE - 0.35; x += 0.15) {
        const f = free(x, sim.x);
        const score = f - Math.abs(x - sim.x) * 1.6 - Math.abs(x - this.goal) * 0.5 - (twoWay && x > 1.95 ? 14 : 0) + (this.greedy && sim.coins.some((c) => c.s > sim.s && c.s < sim.s + 24 && Math.abs(c.x - x) < 0.3) ? this.greedy : 0);
        if (score > top) { top = score; this.goal = x; this.room = f; }
      }
      this.wob = (this.rnd() - 0.5) * 2 * this.shake;
      const need = (sim.v * sim.v) / 28 + sim.v * (this.late + 0.12) + 1;
      this.brake = this.room < need;
      const bump = seen.bumps.find((s) => s > sim.s && s - sim.s < 9);
      if (bump && sim.v > 10.8) this.brake = true;
      if (this.brake && this.room < 16 && sim.charge > 1.6 && !sim.angry && this.rnd() < this.horn * 0.3 && !sim.fixed.some((f) => f.type === 'palang' && f.shut)) horn = true;
    }
    const want = this.goal + this.wob - sim.aim;
    return { dx: Math.max(-9 * dt, Math.min(9 * dt, want)), brake: this.brake, horn };
  }
}
