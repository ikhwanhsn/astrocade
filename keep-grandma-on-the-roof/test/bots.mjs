// node test/bots.mjs [runs] : drives every trip with four simulated players and prints how it went.
import { randomizer } from '../src/road.js';
import { Sim } from '../src/sim.js';
import { SKILLS, thumb } from './brain.mjs';
const runs = Number(process.argv[2] || 20); const from = Number(process.argv[3] || 0); const to = Number(process.argv[4] || 12); const car = process.argv[5] || 'car';
const mid = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const skill of Object.keys(SKILLS)) {
  let total = 0; for (let trip = from; trip < to; trip++) {
    const time = []; const over = []; const falls = []; const hits = []; const peak = []; const turbos = []; const coins = []; const why = {};
    for (let n = 0; n < runs; n++) {
      const rand = randomizer(n * 77 + trip); let tu = 0; const sim = new Sim({ trip, seed: n % 5 + 1, car, on: (e, d) => { if (e === 'turbo') tu++; if (e === 'over') why[d.why] = (why[d.why] || 0) + 1; } }); sim.go = true; const mind = thumb(skill, rand); let o = 0; let t = 0;
      while (!sim.done && t < 400) { sim.step(1 / 60, mind(sim, 1 / 60)); t += 1 / 60; if (sim.over_ && sim.since > 1.6) { o++; sim.again(); } }
      time.push(t); over.push(o); falls.push(sim.falls); hits.push(sim.hits); peak.push(sim.peak); turbos.push(tu); coins.push(sim.coins);
    }
    const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1); total += +avg(time);
    console.log(skill.padEnd(9), String(trip + 1).padStart(2), 'time', mid(time).toFixed(0).padStart(4), 'dropped', avg(over), 'towed', avg(falls), 'hits', avg(hits), 'peak', avg(peak), 'turbo', avg(turbos), 'coins', avg(coins), JSON.stringify(why));
  } console.log(skill, 'all trips', (total / 60).toFixed(1), 'min');
}
