// Plays whole visits with four kinds of player. node test/bots.mjs [runs] [seconds] ; LAG=0.3 SKILL=good
import { COUNT, PLACES, randomizer } from '../src/places.js';
import { CARDS, Sim } from '../src/sim.js';
import { SKILLS, player } from './brain.mjs';
const runs = Number(process.argv[2] || 30); const limit = Number(process.argv[3] || 900); const lag = Number(process.env.LAG ?? 0.3); const mid = (a, q = 0.5) => a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] : NaN;
for (const skill of (process.env.SKILL || Object.keys(SKILLS).join()).split(',')) {
  const per = Array.from({ length: COUNT * 2 }, () => ({ win: 0, tries: 0, time: [], cram: [], cleans: [], falls: [] })); const far = []; const lost = []; const best = []; const lives = []; let hung = 0; const firstLoss = [];
  for (let r = 0; r < runs; r++) {
    const rand = randomizer(500 + r); let n = 0; let clock = 0; let cards = {}; let ease = 1; let fails = 0; let score = 0; let top = 0; let life = 0; let fl = 0;
    while (clock < limit) {
      const sim = new Sim(n, { seed: 1 + Math.floor(rand() * 1e6), cards, ease, first: n === 0 && clock === 0 }); const think = player(skill, rand, lag); let cramAt = 0; sim.o.on = (t) => { if (t === 'cram' && !cramAt) cramAt = sim.t; }; const p = per[n]; if (p) p.tries++;
      while (sim.state === 'play' && sim.t < 240) { think(sim, 1 / 60); sim.step(1 / 60); } if (sim.t >= 240) hung++; clock += sim.t + 3; life += sim.t; score += sim.points; top = Math.max(top, score);
      if (sim.state === 'won') { if (p) { p.win++; p.time.push(sim.t); p.cram.push(sim.t - cramAt); p.cleans.push(sim.cleans); p.falls.push(sim.falls); } n++; ease = 1; const open = Object.keys(CARDS).filter((c) => (cards[c] || 0) < CARDS[c]); const c = open[Math.floor(rand() * open.length)]; if (c) cards = { ...cards, [c]: (cards[c] || 0) + 1 }; } else { if (!fl) { fl = clock; firstLoss.push(clock); } fails++; ease = Math.max(0.55, ease - 0.11); lives.push(life); life = 0; score = 0; }
    }
    far.push(n); lost.push(fails); best.push(top);
  }
  console.log('\n' + skill + ': places in ' + limit + ' s ' + mid(far) + ' (' + mid(far, 0.1) + ' to ' + mid(far, 0.9) + '), washed ' + mid(lost) + ', first loss at ' + mid(firstLoss)?.toFixed(0) + ' s, run ' + mid(lives)?.toFixed(0) + ' s, best points ' + mid(best) + (hung ? ', HUNG ' + hung : ''));
  per.forEach((p, i) => p.tries && console.log('  ' + String(i + 1).padStart(2) + ' ' + PLACES[i % COUNT].id.padEnd(7) + ' wins ' + p.win + '/' + p.tries + ' ' + Math.round((100 * p.win) / p.tries) + '%  time ' + mid(p.time)?.toFixed(0) + ' (' + mid(p.time, 0.9)?.toFixed(0) + ')  squeeze ' + mid(p.cram)?.toFixed(1) + '  clean ' + mid(p.cleans) + '  falls ' + mid(p.falls)));
}
