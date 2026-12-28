// Plays whole visits with four kinds of player. node test/bots.mjs [runs] [seconds] ; LAG=0.3
for (const k of ['HARD', 'WAKE', 'NAP']) if (process.env[k]) globalThis[k] = process.env[k];
const { Sim, CARDS } = await import('../src/sim.js');
import { build, PLACES, randomizer, COUNT } from '../src/places.js';
import { TOY_IDS } from '../src/kinds.js';
import { SKILLS, thumb } from './brain.mjs';
const runs = Number(process.argv[2] || 12); const limit = Number(process.argv[3] || 900); const lag = Number(process.env.LAG ?? 0.3); const mid = (a, q = 0.5) => a.length ? a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] : NaN;
for (const skill of (process.env.SKILL || Object.keys(SKILLS).join()).split(',')) {
  const per = [...PLACES, ...PLACES].map(() => ({ win: 0, tries: 0, time: [], lost: [], chain: [], big: [] })); const far = []; const naps = [];
  for (let r = 0; r < runs; r++) {
    const rand = randomizer(500 + r); let n = 0; let clock = 0; let toy = 'duck'; const cards = {}; let ease = 1; let nap = 0;
    while (clock < limit) {
      const extra = n >= COUNT ? { gifts: [TOY_IDS[1 + Math.floor(rand() * 11)]] } : {}; let bigAt = 0; const sim = new Sim(build(n), { toy, cards: { ...cards }, seed: r * 31 + n + clock, ease, first: n === 0, ...extra, on: (t) => { if (t === 'loose') bigAt = sim.t; } }); const think = thumb(skill, rand, lag); const p = per[n % (2 * COUNT)]; if (n < 2 * COUNT) p.tries++; let s = 0;
      while (sim.stage !== 'won' && sim.stage !== 'nap' && sim.t < 240) sim.step(1 / 60, think(sim, 1 / 60)); s = sim.t; clock += s + 4;
      if (sim.stage === 'won') { if (n < 2 * COUNT) { p.win++; p.time.push(s); p.chain.push(sim.best); p.big.push(s - bigAt); } n++; toy = sim.toy; ease = 1; const left = Object.keys(CARDS).filter((c) => (cards[c] || 0) < CARDS[c]); const c = left[Math.floor(rand() * left.length)]; if (c) cards[c] = (cards[c] || 0) + 1; } else { if (n < 2 * COUNT) p.lost.push(s); nap++; ease = Math.max(0.7, ease - 0.1); }
    }
    far.push(n); naps.push(nap);
  }
  console.log('\n' + skill + ': places cleared in ' + limit + ' s: median ' + mid(far) + ' (' + mid(far, 0.1) + ' to ' + mid(far, 0.9) + '), naps ' + mid(naps));
  per.forEach((p, i) => p.tries && console.log('  ' + String(i + 1).padStart(2) + ' ' + PLACES[i % COUNT].id.padEnd(8) + ' wins ' + p.win + '/' + p.tries + '  time ' + mid(p.time)?.toFixed(0) + ' (' + mid(p.time, 0.9)?.toFixed(0) + ')  big ' + mid(p.big)?.toFixed(0) + '  nap at ' + mid(p.lost)?.toFixed(0) + '  chain ' + mid(p.chain) + ' (' + mid(p.chain, 0.75) + ')'));
}
