// Simulated players of different skill. Each decides from a snapshot of the game that is ~0.3 s old
// (or older for the clumsy ones), with slower thumbs for the lower skills.
export const SKILLS = {
  clumsy:   { delay: 0.62, reach: 0.42, dodge: 0.72, blowStop: 0.99, miss: 0.3, greed: 1.0 },
  newcomer: { delay: 0.42, reach: 0.7,  dodge: 0.95, blowStop: 0.97, miss: 0.14, greed: 1.0 },
  casual:   { delay: 0.3,  reach: 0.95, dodge: 1.25, blowStop: 0.95, miss: 0.04, greed: 1.05 },
  good:     { delay: 0.16, reach: 1.0,  dodge: 1.75, blowStop: 0.93, miss: 0, greed: 1.1 },
};

export function snapshot(sim) {
  return {
    bx: sim.bx, by: sim.by, r: sim.radius, blow: sim.blow, over: sim.over, invuln: sim.invuln, phase: sim.phase,
    goal: sim.goal, done: sim.done,
    items: sim.items.map((it) => ({ x: it.x + it.vx * 0.3, y: it.y + it.vy * 0.3, r: it.r, kind: it.kind, gold: it.gold })),
    hazards: sim.hazards.map((h) => ({ x: h.x + h.vx * 0.3, y: h.y + h.vy * 0.3, r: h.r, kind: h.kind })),
  };
}

export function makeBrain(skill, seed) {
  const sk = SKILLS[skill] || SKILLS.casual;
  let fx = 360, fy = 900, down = false, pick = -1, rnd = seed || 12345;
  const rand = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
  return function think(s, dt) {
    if (!s || s.phase !== 'play') { down = false; return { down: false, x: fx, y: fy }; }
    let danger = false;
    for (const h of s.hazards) {
      const dx = s.bx - h.x, dy = s.by - h.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      const gap = d - (s.r * 0.94 + h.r * 0.46);
      // where the hazard will be in the next half second (approximate: its current drift)
      if (gap < 24 + sk.dodge * 62) { danger = true; break; }
    }
    let want = null, best = 1e9;
    // pick a target: the nearest thing, maybe a random one for the sloppy players
    if (s.items.length) {
      if (pick < 0 || pick >= s.items.length || rand() < 0.02) pick = Math.floor(rand() * s.items.length);
      for (let i = 0; i < s.items.length; i++) {
        const it = s.items[i];
        const d = Math.hypot(it.x - s.bx, it.y - s.by) + (i === pick ? -40 : 0);
        if (d < best) { best = d; want = it; }
      }
      if (rand() < sk.miss * 0.02) want = s.items[Math.floor(rand() * s.items.length)];
    }
    const blowMax = sk.blowStop;
    let target = null;
    if (danger || s.blow >= blowMax || s.over > 0.02) down = false;
    else if (want) {
      target = { x: want.x, y: want.y + 132 };
      down = true;
    } else { down = false; }
    if (target) {
      const k = Math.min(1, dt * (6 + sk.reach * 16));
      fx += (target.x - fx) * k; fy += (target.y - fy) * k;
    }
    fx = Math.max(40, Math.min(680, fx)); fy = Math.max(330, Math.min(1040, fy));
    return { down, x: fx, y: fy };
  };
}
