// Simulated thumbs. They see the road ahead, choose a lane, and answer late.
import { THINGS } from '../src/sim.js';
export const SKILLS = {
  clumsy: { see: 1.0, late: 0.38, noise: 1.0, calm: 0.35, miss: 0.22, hand: 16 },
  newcomer: { see: 1.25, late: 0.3, noise: 0.6, calm: 0.6, miss: 0.1, hand: 12 },
  casual: { see: 1.5, late: 0.3, noise: 0.35, calm: 0.85, miss: 0.04, hand: 9 },
  good: { see: 1.8, late: 0.22, noise: 0.15, calm: 1, miss: 0.01, hand: 7.5 },
};
export function thumb(skill, rand, late = null) {
  const k = SKILLS[skill]; const lag = late ?? k.late; let aim = 0; let think = 0; let bias = 0; let blind = null; const queue = []; let clock = 0; let hand = 0;
  return (sim, dt) => {
    clock += dt; think -= dt;
    if (think <= 0) {
      think = 0.13; if (rand() < 0.12) bias = (rand() * 2 - 1) * k.noise; const w = sim.road.at(sim.s + 8).w - 0.4; let best = -1e9; let to = aim;
      const ahead = sim.v * k.see + 6; const list = sim.road.items.filter((o) => o.s > sim.s - 3 && o.s < sim.s + ahead + (o.go < 0 ? 14 : 0) && !o.hit && !(o.drop && o.fell === undefined));
      for (const o of list) if (o.blind === undefined) o.blind = rand() < k.miss;
      const g = sim.road.gates[sim.gn];
      for (let i = 0; i <= 12; i++) {
        const x = -w + (2 * w * i) / 12; let v = -Math.abs(x - sim.x) * 0.16 * k.calm - Math.abs(x) * 0.05;
        for (const o of list) { if (o.blind) continue; const t = THINGS[o.type]; const near = 1 - (o.s - sim.s) / (ahead + 14); const time = Math.max(0, (o.s - sim.s) / Math.max(5, sim.v - (o.go || 0))); const ox = o.x + (o.sweep ? o.dir * 4.6 * time : 0); const d = Math.abs(ox - x) - (t.hw || 0) - 1; if (t.hard && d < 0.5) v -= (0.5 - d) * 5 * near; if (t.soft && d < 0.2) v -= 1.2 * near; if ((o.type === 'ramp' || o.type === 'bouncer') && d < 0.2) v += 1.6; }
        for (let c = sim.cn; c < sim.road.coins.length && sim.road.coins[c].s < sim.s + 16; c++) if (Math.abs(sim.road.coins[c].x - x) < 1.2) v += 0.2;
        if (g && g.s - sim.s < 26 && Math.abs(x) < 1) v -= 0.8; if (v > best) { best = v; to = x; }
      }
      aim = to + bias; if (sim.mode === 'roof' && sim.lean > 0.6 && k.calm > 0.5) aim += Math.sign(sim.top.u) * 1.1 * k.calm;
    }
    queue.push([clock + lag, aim, !(k.calm > 0.8 && sim.lean > 0.85)]); while (queue.length > 1 && queue[1][0] <= clock) queue.shift(); const [, x, on] = queue[0][0] <= clock ? queue[0] : [0, 0, true];
    hand += Math.max(-k.hand * dt, Math.min(k.hand * dt, x - hand)); return { on, x: hand };
  };
}
