// node test/bots.mjs : simulated anglers of different skill with hands about 0.3 s late, playing the rules directly.
import { Game, newProgress } from '../src/sim.js';
import { SPOTS } from '../src/scenes.js';
import { FISH } from '../src/fish.js';

export function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const SKILLS = {
  clumsy:    { delay: 0.50, power: 0.35, holdLimit: 0.52, runAvoid: 0.78, mash: 0.10, twitch: 0.004, patience: 0.6, noise: 0.05 },
  newcomer:  { delay: 0.35, power: 0.55, holdLimit: 0.60, runAvoid: 0.94, mash: 0.03, twitch: 0.002, patience: 0.8, noise: 0.035 },
  casual:    { delay: 0.28, power: 0.72, holdLimit: 0.65, runAvoid: 1.0, mash: 0.0, twitch: 0.001, patience: 0.9, noise: 0.025 },
  good:      { delay: 0.20, power: 0.88, holdLimit: 0.70, runAvoid: 1.0, mash: 0.0, twitch: 0.0, patience: 1.0, noise: 0.01 },
};

export function playSession(progress, skillName, seconds, seed, log) {
  const sk = SKILLS[skillName];
  const rng = mulberry(seed);
  const g = new Game(progress, { rng });
  const dt = 0.05;
  let now = 0;
  const timeline = [];
  const stats = { catches: 0, snaps: 0, escapes: 0, early: 0, perfect: 0, bigger: 0, coins0: g.p.coins, spots: [g.spot], firstCatch: -1, lastCatchT: -1, gaps: [] };
  let obs = { t: 0, state: 'ready', tension: 0, inRun: false, warn: false };
  const q = [];
  let chargeStart = -1, charged = false, tappedObs = null, nextCastAt = 0, goSpotAt = -1, pendingSpot = -1;
  let holding = false, casting = false, mashing = false, fightSeen = false;
  while (now < seconds) {
    // 1) act on the delayed observation
    if (now >= nextCastAt) {
      if (pendingSpot >= 0 && now >= goSpotAt) { g.nextCast(); g.setSpot(pendingSpot); pendingSpot = -1; }
      else if (g.state === 'caught' && now >= nextCastAt) { g.nextCast(); }
    }
    if (g.state === 'ready' && now >= nextCastAt && obs.state === 'ready' && !casting) {
      g.beginCharge(); casting = true; chargeStart = now; charged = false;
    } else if (g.state === 'charge' && casting) {
      const target = Math.max(0.05, Math.min(1, sk.power + (rng() - 0.5) * sk.noise * 2));
      if (now - chargeStart > 0.18 * sk.patience) { g.releaseCast(target); casting = false; }
      else g.setPower(target * Math.min(1, (now - chargeStart) / 0.18));
    }
    if (obs.state === 'bite' && tappedObs !== obs) { tappedObs = obs; g.tap(); }
    if (obs.state === 'wait' && rng() < sk.twitch && g.state === 'wait') g.tap();
    if (obs.state === 'fight' && g.state === 'fight' && !fightSeen) { fightSeen = true; mashing = rng() < sk.mash; }
    if (obs.state === 'bite') fightSeen = false;
    if (obs.state === 'fight' && g.state === 'fight') {
      let want = mashing || obs.tension < sk.holdLimit - (sk.noise * rng());
      if ((obs.inRun || obs.warn) && rng() < sk.runAvoid) want = false;
      if (want !== holding) { g.setHolding(want); holding = want; }
    } else if (holding) { g.setHolding(false); holding = false; }
    // 2) step rules and read the events
    g.update(dt); now += dt;
    for (const e of g.drain()) {
      if (e.t === 'catch') {
        stats.catches++; if (e.bigger) stats.bigger++; if (e.perfect) stats.perfect++;
        if (stats.firstCatch < 0) stats.firstCatch = now;
        if (stats.lastCatchT >= 0) stats.gaps.push(+(now - stats.lastCatchT).toFixed(1));
        stats.lastCatchT = now;
        timeline.push({ t: +now.toFixed(1), ev: 'catch', id: e.id, w: e.w, spot: g.spot, x: +e.times.toFixed(2) });
        nextCastAt = now + 0.9;
      } else if (e.t === 'snap') { stats.snaps++; timeline.push({ t: +now.toFixed(1), ev: 'snap', id: g.cur && g.cur.id }); nextCastAt = now + 0.9; }
      else if (e.t === 'escape') { stats.escapes++; }
      else if (e.t === 'early') stats.early++;
      else if (e.t === 'unlock') { stats.spots.push(e.spot); timeline.push({ t: +now.toFixed(1), ev: 'unlock', spot: e.spot }); pendingSpot = e.spot; goSpotAt = now + 1.4; nextCastAt = now + 1.4; }
      else if (e.t === 'daily') timeline.push({ t: +now.toFixed(1), ev: 'daily' });
    }
    q.push({ t: now, state: g.state, tension: g.tension, inRun: g.inRun, warn: g.warnT > 0 });
    while (q.length && q[0].t <= now - sk.delay) obs = q.shift();
    // spend coins greedily
    for (const k of ['rod', 'line', 'hook', 'bait']) if (g.canBuy(k)) g.buy(k);
  }
  stats.spotMax = g.p.maxSpot; stats.coins = g.p.coins; stats.bestKg = g.p.bestKg;
  if (log) stats.timeline = timeline;
  return { stats, timeline, progress: g.p };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const secs = Number(process.argv[2] || 300);
  const runs = Number(process.argv[3] || 20);
  for (const name of Object.keys(SKILLS)) {
    const rows = [];
    for (let r = 0; r < runs; r++) {
      const res = playSession(newProgress(), name, secs, 1000 + r * 37, false);
      rows.push(res.stats);
    }
    const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
    const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const gaps = rows.flatMap((r) => r.gaps);
    console.log(name.padEnd(9), 'catches med', med(rows.map((r) => r.catches)), 'min', Math.min(...rows.map((r) => r.catches)), '| spots med', med(rows.map((r) => r.spotMax)) + 1, 'max', Math.max(...rows.map((r) => r.spotMax)) + 1,
      '| snaps/session', avg(rows.map((r) => r.snaps)).toFixed(1), '| escapes', avg(rows.map((r) => r.escapes)).toFixed(1),
      '| first catch s', med(rows.map((r) => r.firstCatch)).toFixed(1), '| gap med', med(gaps).toFixed(1), 'p90', gaps.slice().sort((a, b) => a - b)[Math.floor(gaps.length * 0.9)].toFixed(1),
      '| bigger', avg(rows.map((r) => r.bigger)).toFixed(1), '| coins', med(rows.map((r) => r.coins)));
  }
  if (process.env.TIMELINE) {
    const res = playSession(newProgress(), process.env.TIMELINE, secs, 1000, true);
    for (const t of res.timeline) console.log(JSON.stringify(t));
  }
}
