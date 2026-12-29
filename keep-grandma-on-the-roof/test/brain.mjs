// Simulated thumbs. Every skill plays the same way: imagine a few ways to steer, pick the one that looks best, act late.
// They differ in how far ahead they imagine, how well they judge what they see, how late they act and how much they overlook.
import { THINGS } from '../src/sim.js';
export const SKILLS = {
  clumsy: { late: 0.36, far: 0.3, judge: 2.6, miss: 0.2, hand: 16, think: 0.22, slip: 0.9 },
  newcomer: { late: 0.32, far: 0.6, judge: 1.3, miss: 0.09, hand: 13, think: 0.18, slip: 0.55 },
  casual: { late: 0.3, far: 0.9, judge: 0.6, miss: 0.04, hand: 11, think: 0.15, slip: 0.3 },
  good: { late: 0.26, far: 1.25, judge: 0.2, miss: 0.01, hand: 10, think: 0.12, slip: 0.12 },
};
function imagine(s) {
  const c = Object.create(Object.getPrototypeOf(s)); Object.assign(c, s); c.on = () => {}; c.pile = s.pile.map((p) => ({ ...p })); c.top = { ...s.top }; c.tow = { ...s.tow }; c.r_ = { ...s.r_ }; c.r2_ = { ...s.r2_ }; c.flying = []; c.rand = () => 0.5; c.meet = () => {}; c.stops = () => {}; c.coin = () => {}; c.wishes = () => {}; c.whim = null; return c;
}
export function thumb(skill, rand) {
  const k = SKILLS[skill]; let aim = 0; let on = true; let think = 0; let clock = 0; let hand = 0; let off = 0; let queue = []; const wide = [0, -0.6, 0.6, -1.5, 1.5, -2.8, 2.8];
  const now = (q, t) => { let c = q[0]; for (const e of q) if (e[0] <= t) c = e; return c && c[0] <= t ? c : [0, 0, true]; };
  return (sim, dt) => {
    clock += dt; think -= dt;
    if (think <= 0) {
      think = k.think; if (rand() < 0.3) off = (rand() * 2 - 1) * k.slip; const w = sim.road.at(sim.s).w; const items = sim.road.items.filter((o) => o.s > sim.s - 4 && o.s < sim.s + 45 && !o.hit && !(o.drop && o.fell === undefined) && THINGS[o.type].hw && o.type !== 'geyser');
      for (const o of items) if (o.blind === undefined) o.blind = rand() < k.miss; let best = 1e9; const H = 1 / 20;
      for (const d of wide) for (const go of [true, false]) {
        if (!go && d) continue; const x = Math.max(-w + 0.3, Math.min(w - 0.3, aim + d)); const c = imagine(sim); let h = hand; let cost = Math.abs(d) * 0.05 + Math.abs(x) * 0.03 + (go ? 0 : 0.5) + rand() * k.judge; const n = Math.round((k.late + k.far) / H);
        for (let i = 1; i <= n; i++) {
          const t = clock + i * H; const [, qx, qo] = i * H < k.late ? now(queue, t) : [0, x, go]; h += Math.max(-k.hand * H, Math.min(k.hand * H, qx - h)); c.step(H, { on: qo, x: h });
          if (c.mode === 'roof') cost += c.lean ** 4 * 0.35; else if (sim.mode === 'roof') { cost += 14; break; } else cost += Math.max(0, Math.abs(c.tow.x - c.x) - 1.3) * 0.8; if (c.over_) { cost += 40; break; }
          for (const o of items) { if (o.blind) continue; const kind = THINGS[o.type]; const T = i * H; const want = sim.whim && sim.whim.at.includes(o); const os = o.s + (o.go || 0) * T; const ox = o.x + (o.sweep ? o.dir * 4.6 * T : 0) + (o.walk || 0) * T; if (Math.abs(os - c.s) > kind.hl + 1.6) continue; const gap = Math.abs(ox - c.x) - kind.hw - 0.95; if (o.type === 'ramp' || o.type === 'bouncer' || o.type === 'cow') { if (gap < 0) cost -= want ? 1 : 0.25; } else if (want && sim.whim.kind === 'crash') { if (gap < 0) cost -= 0.8; } else if (gap < 0.25 && c.y - c.r_.y < kind.tall) cost += kind.hard ? 2.5 : 0.5; }
        }
        for (let i = sim.cn; i < sim.road.coins.length && sim.road.coins[i].s < sim.s + 18; i++) if (Math.abs(sim.road.coins[i].x - x) < 1.2) cost -= 0.06;
        if (sim.whim && sim.whim.kind !== 'near') for (const o of sim.whim.at.slice(0, 9)) if (!o.got && !o.hit && o.s > sim.s && o.s < sim.s + 40) { cost += Math.min(4, Math.abs(o.x - x)) * (sim.whim.kind === 'coins' ? 0.12 : 0.5); if (sim.whim.kind !== 'coins') break; }
        if (cost < best) { best = cost; aim = x; on = go; }
      }
    }
    queue.push([clock + k.late, aim + off, on]); while (queue.length > 1 && queue[1][0] <= clock) queue.shift(); const [, x, go] = now(queue, clock); hand += Math.max(-k.hand * dt, Math.min(k.hand * dt, x - hand)); return { on: go, x: hand };
  };
}
