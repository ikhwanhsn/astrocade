// How simulated players look around, steer and leap. Also drives the browser test.
// think: seconds between looks; care: how much danger counts; sees: chance of noticing a threat; leap: chance of leaping when in the way
export const SKILLS = {
  clumsy: { think: 0.55, care: 0.35, sees: 0.35, leap: 0.12, wobble: 0.7 },
  newcomer: { think: 0.38, care: 0.7, sees: 0.6, leap: 0.3, wobble: 0.4 },
  casual: { think: 0.25, care: 1, sees: 0.82, leap: 0.6, wobble: 0.2 },
  good: { think: 0.12, care: 1.3, sees: 0.97, leap: 0.9, wobble: 0.08 },
  dodger: { think: 0.05, care: 3, sees: 1, leap: 1, wobble: 0, food: 0.15 },
  idle: null,
};

const danger = (s, x, z, t) => {
  let n = 0; const R = s.R;
  for (const k of s.shots) { if (k.type === 'beam') { const w = k.r + R * 0.32; const d = Math.hypot(k.x - x, k.z - z); if (d < w + 0.8) n += 1.4; else if (d < w + 2.5) n += 0.4; } else if (!k.done) { const d = Math.hypot(k.x - x, k.z - z); if (Math.abs(k.wait - k.t - t) < 0.3 && d < k.r + R * 0.32 + 0.4) n += 1.5; } }
  const g = s.gran; if (!(g.wait > 0) && g.daze < t) {
    if (g.mood === 'jet') { const dx = x - g.x; const dz = z - g.z; const a = dx * Math.cos(g.jh) + dz * Math.sin(g.jh); const o = Math.abs(-dx * Math.sin(g.jh) + dz * Math.cos(g.jh)); if (a > 0 && a < 14 && o < 1.2 + R * 0.5) n += 1.5; }
    else if (!g.air && g.type !== 'robot') { const gx = g.x + Math.cos(g.h) * g.v * t; const gz = g.z + Math.sin(g.h) * g.v * t; const d = Math.hypot(gx - x, gz - z); const w = R * 0.65 + g.r * 0.7; if (d < w + 0.5) n += 2; else if (d < w + 2.5) n += 0.4; }
  }
  for (const f of s.pals) { if (f.mood === 'aim' || f.mood === 'dash') { const dx = x - f.x; const dz = z - f.z; const a = dx * Math.cos(f.h) + dz * Math.sin(f.h); const o = Math.abs(-dx * Math.sin(f.h) + dz * Math.cos(f.h)); if (a > -1 && a < 18 && o < R * 0.62 + f.r * 0.65 + 0.3) n += 1; } else { const d = Math.hypot(f.x + Math.cos(f.h) * 4 * t - x, f.z + Math.sin(f.h) * 4 * t - z); if (d < R * 0.62 + f.r * 0.65 + 0.9) n += 1; } }
  return n;
};

export function brain(skill, rand) {
  const K = SKILLS[skill]; let dir = null; let wait = 0; let leap = false; let blind = false;
  return (s, dt) => {
    leap = false; if (!K) return [null, false]; wait -= dt; if (wait > 0) return [dir, false];
    wait = K.think * (0.7 + rand() * 0.6); blind = rand() > K.sees; let best = -1e9; let a0 = s.h; const v = s.speedNow || 7;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283; let score = Math.cos(a - s.h) * 0.25;
      if (!blind) for (const t of [0.2, 0.45, 0.75, 1.05]) score -= K.care * danger(s, s.x + Math.cos(a) * v * t, s.z + Math.sin(a) * v * t, t) * (1.3 - t * 0.6);
      for (const o of s.things) { const dx = o.x - s.x; const dz = o.z - s.z; const d = Math.hypot(dx, dz); if (d > 13) continue; const c = (dx * Math.cos(a) + dz * Math.sin(a)) / (d || 1); if (c < 0.75) continue; const ok = s.zoom > 0 || s.fits(o.r); if (ok) score += ((K.food ?? 1) * (c - 0.7) * Math.min(6, (o.r / 0.45) ** 1.5) * 0.5) / (1 + d * 0.35); else if (d < o.r + s.R + 1.5 && c > 0.85) score -= 0.5; }
      if (s.moon) { const dx = s.moon.x - s.x; const dz = s.moon.z - s.z; score += 1.2 * (dx * Math.cos(a) + dz * Math.sin(a)) / (Math.hypot(dx, dz) || 1); }
      for (const o of s.picks || []) { const dx = o.x - s.x; const dz = o.z - s.z; const d = Math.hypot(dx, dz) || 1; const c = (dx * Math.cos(a) + dz * Math.sin(a)) / d; if (c > 0.8) score += 1.1 * c / (1 + d * 0.05); }
      for (const o of s.treats) { const dx = o.x - s.x; const dz = o.z - s.z; const d = Math.hypot(dx, dz); const c = (dx * Math.cos(a) + dz * Math.sin(a)) / (d || 1); if (c > 0.8 && d < 14) score += 0.6 * c; }
      if (score > best) { best = score; a0 = a; }
    }
    a0 += (rand() - 0.5) * 2 * K.wobble; dir = { x: Math.cos(a0), z: Math.sin(a0) };
    if (!blind && !s.flying) { const now = Math.max(danger(s, s.x + Math.cos(s.h) * v * 0.25, s.z + Math.sin(s.h) * v * 0.25, 0.25), danger(s, s.x, s.z, 0.1)); if (now >= 1 && rand() < K.leap) leap = true; }
    return [dir, leap];
  };
}

// How each one taps while Grandma holds the cat: taps a second, seconds before the first, and the chance of not catching on at all. Guesses, not measured from people.
const TAPS = { clumsy: [3.2, 1.2, 0.2], newcomer: [4.2, 1, 0.12], casual: [5.2, 0.8, 0.05], good: [6.5, 0.6, 0], dodger: [6.5, 0.6, 0], idle: [0, 99, 1] };
export function kicker(skill, rand) { const [rate, first, lost] = TAPS[skill]; const blank = rand() < lost; return (g) => (!blank && g.t > first && rand() < rate / 30 ? 1 : 0); }
