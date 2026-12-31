// Runs the pure simulation with a delayed-reaction bot, much faster than real time. Used for skill stats and timelines.
import { Sim } from '../src/sim.js';
import { makeBrain, SKILLS } from './brain.mjs';

export function runSim({ skill = 'casual', seed = 1, maxSeconds = 900, dailyIndex = 2, pickPref = null, dt = 1 / 60 } = {}) {
  const brain = makeBrain(skill, seed);
  const sk = SKILLS[skill] || SKILLS.casual;
  const log = [];
  const events = [];
  let sim = null; sim = new Sim({ dailyIndex, emit: (k, p) => { events.push({ k, t: sim ? sim.runTime : 0, p }); }, rand: mulberry(seed * 7 + 3) });
  if (pickPref) sk.upg = pickPref;
  const hist = [];
  let t = 0, chewing = false, steps = 0;
  while (t < maxSeconds) {
    const snap = sim.snapshot();
    hist.push({ t, snap });
    while (hist.length > 2 && hist[1].t <= t - sk.delay) hist.shift();
    const old = hist[0].snap;
    if (sim.phase === 'play') {
      const want = brain(old, dt);
      if (want !== chewing) { sim.setChewing(want); chewing = want; }
    } else if (sim.phase === 'pick') {
      const ch = sim.upgradeChoices();
      let pick = ch[0];
      for (const id of sk.upg) { const c = ch.find((x) => x.id === id); if (c) { pick = c; break; } }
      if (pick) sim.applyUpgrade(pick.id);
      hist.length = 0;
    }
    sim.update(dt);
    t += dt; steps++;
    if (sim.phase === 'over') break;
  }
  return { sim, events, time: t, steps };
}
function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
