// Plays the rules without a picture. node test/bots.mjs [seconds] [sessions]; LAG=0.3 is how late the hands are.
import fs from 'node:fs';
import { setMenu } from '../src/menu.js';
import { LEVELS, Sim, price } from '../src/sim.js';
import { Brain, SKILLS, seen } from './brain.mjs';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url))); setMenu(config.menu); const LAG = Number(process.env.LAG ?? 0.3);
const SHOP = Number(process.env.SHOP ?? 7); // seconds for the landing, the shop and the tap

export function play(skill, seed, limit, buys = true) {
  let t = 0; const ev = {}; const s = new Sim({ seed, tuning: config.tuning, on: (k) => { ev[k] = (ev[k] || 0) + 1; } }); const b = new Brain(skill, LAG); const starts = [0]; const dt = 1 / 60; let rest = 0; let served = [];
  while (t < limit) {
    t += dt; if (s.phase === 'rest') { rest += dt; if (rest > SHOP) { rest = 0; for (let go = buys; go;) { const o = Object.keys(LEVELS).filter((k) => s.ups[k] < LEVELS[k]).sort((a, c) => price(a, s.ups[a]) - price(c, s.ups[c]))[0]; go = o && s.buy(o); } s.enter(s.stage + 1); starts.push(t); b.reset(); } continue; }
    s.steer(...b.move(dt, seen(s.things), s.phase === 'giant')); s.step(dt); if (s.idle > 3) served.push(t);
  }
  return { stage: s.stage, ups: s.ups, ev, starts, coins: s.coins };
}
if (process.argv[1].endsWith('bots.mjs')) {
  const limit = Number(process.argv[2] || 300); const n = Number(process.argv[3] || 12); const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1]; console.log('hands ' + LAG + ' s late, ' + n + ' sessions of ' + limit + ' s, medians');
  for (const [name, buys] of [...Object.keys(SKILLS).map((k) => [k, true]), ['newcomer', false]]) {
    const r = Array.from({ length: n }, (_, i) => play(name, i + 1, limit, buys)); const len = []; for (let i = 1; i < 12; i++) { const l = r.filter((x) => x.starts[i]).map((x) => x.starts[i] - x.starts[i - 1]); if (l.length > n / 2) len.push(Math.round(mid(l))); }
    const long = Math.max(...r.flatMap((x) => x.starts.slice(1).map((s, i) => s - x.starts[i]))); const f = (k) => mid(r.map((x) => x.ev[k] || 0)); console.log((name + (buys ? '' : ', buys nothing')).padEnd(24), 'rounds', mid(r.map((x) => x.stage)), '| seconds each', len.join(' '), '| longest', Math.round(long), '| puffs', f('pop'), 'served', f('serve'), 'burnt', f('burn'), 'smoke', f('alarm'), 'splash', f('splash'), 'bang', f('bang'), '| up', Object.values(r[0].ups).join('/'));
  }
}
