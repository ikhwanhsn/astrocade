// Simulated players. node test/bots.mjs [runs] [skill]
import fs from 'node:fs';
import { Sim, randomizer } from '../src/sim.js';
import { PERKS } from '../src/perks.js';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
export const SKILLS = {
  clumsy: { think: 0.6, wobble: 0.95, group: 0, dodge: 0.1, idle: 2.6 },
  newcomer: { think: 0.42, wobble: 0.55, group: 0, dodge: 0.25, idle: 1.2 },
  casual: { think: 0.24, wobble: 0.3, group: 0.6, dodge: 0.6, idle: 0.45 },
  good: { think: 0.12, wobble: 0.12, group: 1.2, dodge: 0.95, idle: 0.1 },
};

// Rides round a circle that holds the target and, with skill, its neighbours.
export class Player {
  constructor(sim, skill, rand) { this.sim = sim; this.k = SKILLS[skill]; this.rand = rand; this.wait = 0; this.dir = null; this.aim = null; this.pause = 0; }
  plan() {
    const s = this.sim; const left = [...s.left, ...s.stars]; if (!left.length) return;
    const cost = (o) => Math.hypot(o.x - s.x, o.z - s.z) - (o.type === 'star' ? 4 : 0) + s.foes.reduce((n, f) => n + (Math.hypot(f.x - o.x, f.z - o.z) < 5 && f.mood !== 'daze' ? 7 * this.k.dodge : 0), 0);
    const o = left.sort((a, b) => cost(a) - cost(b))[0];
    let set = [o]; const all = [...left, ...s.things.filter((t) => t.type === 'tree' && !t.lit)];
    const reach = this.k.group * 2.6;
    if (reach) for (const p of all.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))) { if (set.length > this.k.group * 4 || Math.hypot(p.x - o.x, p.z - o.z) > reach) break; if (p !== o) set.push(p); }
    const x = set.reduce((n, p) => n + p.x, 0) / set.length; const z = set.reduce((n, p) => n + p.z, 0) / set.length;
    const r = Math.max(...set.map((p) => Math.hypot(p.x - x, p.z - z) + (p.r || 0.6) + 0.7), 3);
    this.aim = { x, z, r, set, side: this.rand() < 0.5 ? 1 : -1, until: s.t + 9 };
  }
  step(dt) {
    const s = this.sim; this.wait -= dt;
    if (this.wait > 0) return this.dir;
    this.wait = this.k.think * (0.7 + this.rand() * 0.6);
    if (!this.aim || s.t > this.aim.until || this.aim.set.every((o) => o.lit || o.gone || (o.type === 'star' && o.life <= 0))) { this.plan(); this.wait += this.rand() * this.k.idle; }
    const a = this.aim; if (!a) return this.dir;
    const dx = s.x - a.x; const dz = s.z - a.z; const d = Math.hypot(dx, dz) || 1;
    let vx = (-dz / d) * a.side; let vz = (dx / d) * a.side;
    const pull = Math.max(-1.6, Math.min(1.6, (d - a.r) * 0.75)); vx -= (dx / d) * pull; vz -= (dz / d) * pull;
    if (d > a.r + 4) { vx = -dx / d - (dz / d) * a.side * 0.45; vz = -dz / d + (dx / d) * a.side * 0.45; }
    for (const f of s.foes) { const fx = s.x - f.x; const fz = s.z - f.z; const g = Math.hypot(fx, fz); const room = 3 + this.k.dodge * 2; const ahead = fx * Math.cos(s.h) + fz * Math.sin(s.h) < 0.6; if (g < room && ahead && f.mood !== 'daze' && this.rand() < this.k.dodge) { const w = (room - g) * 1.6; vx += (fx / g) * w; vz += (fz / g) * w; } }
    const h = Math.atan2(vz, vx) + (this.rand() - 0.5) * 2 * this.k.wobble;
    return (this.dir = { x: Math.cos(h), z: Math.sin(h) });
  }
}

export function play(skill, seed, { taught = true, limit = 1800, open = Object.keys(PERKS).filter((k) => !PERKS[k].from), config: c = config } = {}) {
  const rand = randomizer(seed * 77 + 5);
  const log = { first: null, gaps: [], waits: 0 };
  const sim = new Sim({ tuning: c.tuning, firstTown: c.firstTown, seed, taught, on: (type) => { if (type === 'wrap') { log.first ??= sim.t; log.gaps.push(sim.t); } } });
  let bot = new Player(sim, skill, rand);
  while (!sim.over && sim.t < limit) {
    sim.step(1 / 60, bot.step(1 / 60));
    if (sim.state === 'clear') { const deal = sim.offer(open); if (deal.length) sim.take(deal[Math.floor(rand() * deal.length)]); sim.next(); bot = new Player(sim, skill, rand); }
  }
  return { sim, log };
}

if (process.argv[1].endsWith('bots.mjs')) {
  const runs = Number(process.argv[2] || 60);
  const mid = (list, q = 0.5) => list.sort((a, b) => a - b)[Math.floor(list.length * q)];
  const all = Object.keys(PERKS);
  for (const open of [undefined, all]) for (const skill of process.argv[3] ? [process.argv[3]] : Object.keys(SKILLS)) {
    const got = Array.from({ length: runs }, (_, i) => play(skill, i + 1, { taught: open === all, ...(open ? { open } : {}) }));
    const of = (f, q) => mid(got.map(f), q);
    console.log(skill.padEnd(9), open ? 'all gifts  ' : 'first gifts', 'seconds p10/50/90', [0.1, 0.5, 0.9].map((q) => Math.round(of((g) => g.sim.t, q))).join('/'), '| towns lit', [0.1, 0.5, 0.9].map((q) => of((g) => g.sim.town, q)).join('/'), '| win', Math.round((got.filter((g) => g.sim.won).length / runs) * 100) + '%', '| score', of((g) => g.sim.score), '| first wrap', of((g) => g.log.first ?? 99).toFixed(1), '| wraps', of((g) => g.sim.wrapped), '| hits/min', (got.reduce((n, g) => n + g.sim.hits, 0) / got.reduce((n, g) => n + g.sim.t / 60, 0)).toFixed(2), 'cuts/min', (got.reduce((n, g) => n + g.sim.cuts, 0) / got.reduce((n, g) => n + g.sim.t / 60, 0)).toFixed(2));
  }
}
