// Test players. They see the world a little late and let go when something is within the rope's reach.
import { gap } from '../src/places.js';
export const SKILLS = {
  clumsy: { look: 0.9, slip: 0.35, ready: 0.25, dodge: 0 }, newcomer: { look: 0.55, slip: 0.18, ready: 0.45, dodge: 0.2 }, casual: { look: 0.35, slip: 0.08, ready: 0.7, dodge: 0.6 }, good: { look: 0.2, slip: 0.02, ready: 0.92, dodge: 1 },
};
export function thumb(skill, rand, late = 0.3) {
  const k = SKILLS[skill]; let think = 0; let dir = null; let up = 0; const past = [];
  return (sim, dt) => {
    let out = dir; think -= dt; up -= dt; const b = sim.baby; const S = sim.S;
    if (up > 0) out = null; else if (think <= 0) {
      think = k.look * (0.6 + rand() * 0.8); let t = sim.gifts.find((g) => g.y === 0) || sim.potty || null; if (!t && sim.snacks.length && sim.wake < 0.6) t = sim.snacks[0]; if (!t) t = sim.target(); if (!t) { dir = null; } else { let a = Math.atan2(t.z - b.z, t.x - b.x) + (rand() - 0.5) * k.slip * 5; const f = sim.folk.find((q) => q.state === 'lunge' && Math.hypot(q.x - b.x, q.z - b.z) < 3 * S); if (f && rand() < k.dodge) { up = 0.12; a = Math.atan2(b.z - f.z, b.x - f.x); } dir = { x: Math.cos(a), z: Math.sin(a) }; } out = dir;
    }
    if (up <= 0 && dir && !b.spin) { let near = 0; const r = sim.reach * 1.1; for (const o of sim.things) if (o.state === 'idle' && gap(o, b.x, b.z) < r && (!o.big || sim.stage === 'big')) near++; for (const f of sim.folk) if (f.state === 'walk' || f.state === 'lunge') if (Math.hypot(f.x - b.x, f.z - b.z) < r) near++; if ((near > 0 && sim.charge >= k.ready) || (sim.charge >= 1 && rand() < dt * 2)) { up = 0.1 + rand() * 0.12; out = null; } }
    past.push(out); return past.length > late * 60 ? past.shift() : null;
  };
}
