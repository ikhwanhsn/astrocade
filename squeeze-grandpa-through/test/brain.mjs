// Test players. They aim at what they saw a moment ago, with a hand and a judgement of their own.
export const SKILLS = {
  // aim: error of the angle, power: error of the strength, plan: how often he picks the strong line through the middle, think: seconds before pulling, save: chance to toot when it will miss, lead: how well he reads a moving hole, beat: error of the squeeze
  clumsy: { aim: 0.17, power: 0.17, plan: 0.05, think: 1.1, save: 0.25, lead: 0, beat: 0.24 }, newcomer: { aim: 0.1, power: 0.11, plan: 0.2, think: 0.75, save: 0.45, lead: 0.3, beat: 0.16 }, casual: { aim: 0.055, power: 0.07, plan: 0.5, think: 0.45, save: 0.75, lead: 0.7, beat: 0.1 }, good: { aim: 0.025, power: 0.035, plan: 0.9, think: 0.25, save: 0.95, lead: 0.95, beat: 0.05 },
};
const LOW = 480; const HIGH = 1500; const PULL = 220;
export function player(skill, rand, late = 0.3) {
  const k = SKILLS[skill]; const err = (s) => (rand() + rand() + rand() - 1.5) * 1.15 * s; let mode = 'wait'; let t = 0; let goal = null; let tried = false; let holdFor = 0; let from = null;
  return (sim, dt) => {
    t += dt; const b = sim.body; if (sim.state !== 'play') return;
    if (sim.cram) { if (mode !== 'cram') { mode = 'cram'; t = -late; } const c = sim.cram; if (!c.hold && t > 0.18 && !c.over) { sim.press(360, 0); holdFor = (c.lo + c.hi) / 2 + err(k.beat); t = 0; } else if (c.hold && c.hold >= holdFor) { sim.release(); t = -0.1; } return; }
    if (mode === 'cram') { mode = 'wait'; t = 0; }
    if (sim.stuck) {
      tried = false; if (sim.stuck.k.cannon) { t = 0; return; } if (from !== sim.stuck || mode === 'air') { from = sim.stuck; mode = 'wait'; t = 0; }
      if (mode === 'wait' && t > late + k.think * (0.6 + rand() * 0.02)) {
        goal = sim.nextUp(sim.stuck, 1); const strong = rand() < k.plan; const vc = strong ? 560 : 330; const see = (dtt) => { const m = goal.move; if (!m) return goal; const T = sim.t + dtt * k.lead; const s = Math.sin(T * m.sp * (goal.speed || 1) + goal.ph); return { x: Math.max(95, Math.min(625, goal.bx + (m.ax || 0) * s)), y: goal.by + (m.ay || 0) * Math.sin(T * m.sp * 1.3 * (goal.speed || 1) + goal.ph * 2) }; };
        let v = sim.solve(b, see(0.8), vc); v = sim.solve(b, see(0.3 + v.t), vc); const boost = (1 + 0.06 * (sim.cards.pants || 0)) * sim.tune.power * (sim.p.grav ? 0.5 + 0.5 * Math.sqrt(sim.p.grav) : 1); const a = Math.atan2(v.x, v.y) + err(k.aim); const s = Math.max(0.2, Math.min(1, ((Math.hypot(v.x, v.y) * (1 + err(k.power))) / boost - LOW) / (HIGH - LOW))); if (goal.k && goal.k.shut && k.lead > 0.5) { const c = ((sim.t + 0.3 + v.t) * 0.42 + goal.ph) % 1; if (c > 0.66) return; }
        sim.press(360, 0); mode = 'pull'; t = 0; goal = { px: -Math.sin(a) * s * PULL, py: -Math.cos(a) * s * PULL };
      } else if (mode === 'pull') { const f = Math.min(1, t / 0.26); sim.drag(360 + goal.px * f, goal.py * f); if (t > 0.3) { sim.release(); mode = 'air'; t = 0; } }
      return;
    }
    if (mode !== 'air') { mode = 'air'; t = 0; }
    // Falling past everything: toot towards the nearest hole above or beside.
    if (b.vy < -120 && !tried && t > late && sim.toots > 0 && !sim.burp) { const near = sim.holes.filter((h) => !h.gone && h.y > b.y - 60 && h.y < b.y + 250).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]; const under = sim.holes.some((h) => !h.gone && h.y < b.y && h.y > b.y - 420 && Math.abs(h.x - b.x) < h.w && h.y > sim.high - 330); if (!under) { if (rand() < k.save) { sim.press(near ? b.x + (near.x - b.x) * 1.25 + err(60) : b.x, b.y); sim.release(); } tried = true; } }
    if (sim.toots === 0 || b.vy > 0) tried = tried && sim.toots === 0;
  };
}
