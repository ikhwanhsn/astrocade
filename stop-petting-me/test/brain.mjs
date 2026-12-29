import { Sim as Sim_ } from '../src/sim.js';
// Simulated players. They see the animal late (react), miss some looks (alert), misread some (fooled), and judge spots and fakes differently (eye, wise).
import { ZONES, randomizer } from '../src/sim.js';
export const SKILLS = {
  clumsy: { react: 0.62, alert: 0.8, fooled: 0.75, eye: 0.15, wise: 0.4, greedy: 0.3, speed: [120, 700] },
  newcomer: { react: 0.5, alert: 0.91, fooled: 0.6, eye: 0.35, wise: 0.65, greedy: 0.18, speed: [180, 650] },
  casual: { react: 0.42, alert: 0.965, fooled: 0.4, eye: 0.6, wise: 0.85, greedy: 0.1, speed: [250, 600] },
  good: { react: 0.34, alert: 0.99, fooled: 0.2, eye: 0.85, wise: 0.96, greedy: 0.04, speed: [300, 600] },
};
export function player(name, seed) {
  const s = SKILLS[name]; const rand = randomizer(seed * 31 + name.length * 7); const mem = new Map(); const known = {}; let at = null; let zone = 'head'; let speed = 400; let rest = 0;
  const see = (v) => { let m = mem.get(v.uid); if (!m) { m = { log: [], act: 'calm', t: 0, late: s.react * (0.75 + rand() ** 2 * 1.1), zone: null, tried: [], fool: v.fool ? (rand() < s.wise ? 'known' : 'missed') : null, wait: 0.35 + rand() * 0.4 }; if (rand() < s.wise * 0.8 && known[v.id]) m.zone = known[v.id]; else if (rand() < s.eye) m.zone = v.love; mem.set(v.uid, m); } return m; };
  return (sim, dt) => {
    rest -= dt; let best = null; let score = -1e9;
    for (const v of sim.visitors) {
      if (v.mood === 'gone' || v.mood === 'off' || v.mood === 'melt') continue; const m = see(v); m.t += dt;
      m.log.push([sim.t, v.mood]); while (m.log.length > 1 && m.log[1][0] <= sim.t - (m.late || s.react)) { m.log.shift(); m.late = s.react * (0.75 + rand() ** 2 * 1.1); } const now = m.log[0][1];
      if (now !== m.was) { m.was = now; if (now === 'tell') m.act = rand() < s.alert ? 'off' : 'ignore'; else if (now === 'fake') m.act = rand() < s.fooled ? 'off' : 'on'; else if (now === 'up') m.act = rand() < s.alert ? 'off' : 'ignore'; else m.act = 'on'; }
      let safe = m.act !== 'off' && (now === 'calm' || now === 'fake' || m.act === 'ignore') && m.t > m.wait; if (m.fool === 'known') { safe = false; if (m.t > 0.9 + s.react && rand() < dt * 2) { sim.nope(); } }
      if (v.k.gauge) { const stop = 0.9 - s.react * 0.35 - (1 - s.alert) * rand() * 0.2 + (rand() < s.greedy * dt * 6 ? 0.4 : 0); if (v.g > stop) m.cool = true; if (v.g < 0.25) m.cool = false; if (m.cool) safe = false; }
      if (!safe) continue; const p = v.joy * 2 + (v.all - v.left) * 0.2 + (at === v.slot ? 0.6 : 0); if (p > score) { score = p; best = [v, m]; }
    }
    if (!best) { at = null; return null; } const [v, m] = best; if (at !== v.slot) { if (rest > 0) return null; at = v.slot; rest = 0.12; zone = m.zone || ZONES[Math.floor(rand() * 4)]; speed = s.speed[0] + rand() * (s.speed[1] - s.speed[0]); if (rand() < s.wise) { if (v.k.pace === 'slow') speed = 260; if (v.k.pace === 'fast') speed = 850; } m.since = 0; }
    m.since = (m.since || 0) + dt; if (v.on > s.react + 0.45) { if (v.liked > 0) { m.zone = zone; if (!v.boss) known[v.id] = zone; } else if (m.since > 0.9 + rand() && rand() < s.wise) { if (m.zone === zone) m.zone = null; m.tried.push(zone); const left = ZONES.filter((z) => !m.tried.includes(z)); if (!left.length) m.tried = []; zone = rand() < s.eye ? v.love : left[Math.floor(rand() * left.length)] || 'head'; m.since = 0; } }
    return { v: v.slot, zone, speed: speed * (0.8 + rand() * 0.4) };
  };
}
export function run(name, seed, { limit = 1800, ...o } = {}) {
  let now = 0; const sim_t = () => now; const log = { places: [], why: {}, t: 0, bonks: 0 }; const sim = new Sim_({ seed, first: true, ...o, on: (e, d) => { if (e === 'place') log.places.push(+sim_t().toFixed(1)); if (e === 'bonk') { log.bonks++; log.why[d.why] = (log.why[d.why] || 0) + 1; } if (e === 'bored' && !d.kind) log.why.bored = (log.why.bored || 0) + 1; } });
  const mind = player(name, seed); while (now < limit && sim.state !== 'over') { if (sim.state === 'pick') { now += 3; sim.pick(sim.offer()[0]); } sim.step(1 / 60, mind(sim, 1 / 60)); now += 1 / 60; }
  return { ...log, t: now, place: sim.place, score: sim.score, friends: sim.friends, near: sim.near };
}
