// How simulated players use their thumb.
// off: how far the aim misses; think: pause between sneezes; time: spread of the let-go moment; wary: sees chasers; lazy: aims at anything
export const SKILLS = { clumsy: { off: 0.6, think: 1.1, time: 0.32, wary: 1.6 }, newcomer: { off: 0.35, think: 0.7, time: 0.2, wary: 2.4 }, casual: { off: 0.2, think: 0.4, time: 0.12, wary: 3 }, good: { off: 0.1, think: 0.2, time: 0.06, wary: 3.6 } };
const angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
export function thumb(skill, rand, lagged = 0) {
  const s = SKILLS[skill]; let wait = 0.6; let plan = null;
  const wild = () => (rand() + rand() + rand() - 1.5) * 1.4;
  return (sim, dt) => {
    const h = sim.hero; if (sim.won || sim.lost) return [false, null]; if (plan) { plan.t += dt; if (plan.t >= plan.hold) { plan = null; wait = lagged + s.think * (0.6 + rand() * 0.8); return [false, null]; } return [true, plan.aim]; }
    wait -= dt; const foe = sim.folk.filter((p) => p.job === 'chase' && p.state === 'up' && !p.wait && !p.ice).map((p) => ({ p, d: Math.hypot(p.x - h.x, p.z - h.z) })).sort((a, b) => a.d - b.d)[0]; const near = foe && foe.d < s.wary; if ((wait > 0 && !near) || h.dizzy || h.y > 0 || Math.hypot(h.vx, h.vz) > 3) return [false, null];
    if (!near && h.walking && rand() < 0.97) return [false, null]; let aim = near ? angle(h, foe.p) : sim.suggest(); aim += wild() * s.off; const rush = near && foe.d < 1.7; const hold = rush ? 0.35 + rand() * 0.2 : Math.max(0.2, 0.93 + wild() * s.time); plan = { aim, hold: hold * sim.tune.breath, t: 0 }; return [true, aim];
  };
}
