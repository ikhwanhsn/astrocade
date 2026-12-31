// Skill simulations: 30 runs per skill, each up to 15 minutes of game time, with reactions delayed by
// 0.55 s (clumsy), 0.42 s (newcomer), 0.30 s (casual) and 0.16 s (good), plus random slips.
import fs from 'node:fs';
import { runSim } from './simrun.mjs';
const out = {};
for (const skill of ['clumsy', 'newcomer', 'casual', 'good']) {
  const times = [], snacks = [], scores = [], catches = [];
  for (let seed = 1; seed <= 30; seed++) {
    const r = runSim({ skill, seed, maxSeconds: 900 });
    times.push(r.time); snacks.push(r.sim.snacksDone); scores.push(r.sim.score); catches.push(r.sim.caughtCount);
  }
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  out[skill] = { medianTimeSec: Math.round(med(times)), p10TimeSec: Math.round(times.slice().sort((x, y) => x - y)[3]), p90TimeSec: Math.round(times.slice().sort((x, y) => x - y)[26]), avgSnacks: +avg(snacks).toFixed(1), maxSnacks: Math.max(...snacks), avgScore: Math.round(avg(scores)), avgCatches: +avg(catches).toFixed(1) };
  console.log(skill.padEnd(9), JSON.stringify(out[skill]));
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
