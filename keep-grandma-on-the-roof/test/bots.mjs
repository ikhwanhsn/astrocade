// node test/bots.mjs [runs] [skill] [from] [to] : four simulated players drive the trips, one after another as a player would.
import { randomizer } from '../src/road.js';
import { Sim } from '../src/sim.js';
import { SKILLS, thumb } from './brain.mjs';
const runs = Number(process.argv[2] || 6); const only = process.argv[3]; const from = Number(process.argv[4] || 0); const to = Number(process.argv[5] || 12);
for (const skill of Object.keys(SKILLS)) {
  if (only && only !== 'all' && only !== skill) continue; const lost = []; const fell = []; const hits = []; const clean = []; const secs = []; let coins = 0; let turbo = 0; const asks = {}; let hats = 0; let time = 0; let longest = 0; const why = {};
  for (let trip = from; trip < to; trip++) { lost[trip] = fell[trip] = hits[trip] = clean[trip] = secs[trip] = 0; }
  for (let n = 0; n < runs; n++) {
    let ride = 0; let best = 0; let worn = []; for (let trip = from; trip < to; trip++) {
      const rand = randomizer(n * 77 + trip + 1); const sim = new Sim({ trip, seed: 1 + ((trip * 3 + n * 11) % 97), ride, hats: worn, on: (e, d) => { if (e === 'turbo') turbo++; if (e === 'wish') (asks[d.kind] ||= [0, 0])[1]++; if (e === 'granted') { asks[d.w.kind][0]++; sim.hats.push('x'); hats = Math.max(hats, sim.hats.length); } if (e === 'over') { lost[trip]++; why[d.why] = (why[d.why] || 0) + 1; best = Math.max(best, sim.ride); } } }); sim.go = true; const mind = thumb(skill, rand); let t = 0;
      while (!sim.done && t < 420) { sim.step(1 / 60, mind(sim, 1 / 60)); t += 1 / 60; if (sim.over_ && sim.since > 1.6) sim.again(); }
      ride = sim.ride; worn = sim.hats || []; best = Math.max(best, ride); fell[trip] += sim.falls; hits[trip] += sim.hits; coins += sim.coins; time += t; secs[trip] += t; if (!sim.falls && !lost[trip]) clean[trip]++;
    } longest += best;
  }
  const show = (name, a, k = 1) => console.log('  ' + name.padEnd(12), a.slice(from).map((v) => ((v / runs) * k).toFixed(k > 1 ? 0 : 1).padStart(5)).join('')); console.log(skill.padEnd(9), 'longest ride', Math.round(longest / runs), 'm, coins a minute', (coins / (time / 60)).toFixed(0), ', turbos a minute', (turbo / (time / 60)).toFixed(2), JSON.stringify(why), 'most hats', hats, 'wishes granted', Object.entries(asks).map(([k, [a, b]]) => k + ' ' + a + '/' + b).join(', ')); show('rides lost', lost); show('falls', fell); show('hits', hits); show('seconds', secs);
}
