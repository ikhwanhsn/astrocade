// PLAIN=1 leaves out the powers and LIMIT=900 lets runs go on for longer.
// NOBATH=1 takes away the wriggle out of Grandma's hands.
// Whole runs with simulated players. node test/bots.mjs [runs] [skill]. LAG=0.3 makes their hands 0.3 s late.
import { Sim, randomizer } from '../src/sim.js';
import { PLACES } from '../src/places.js';
import fs from 'node:fs';
import { SKILLS, brain, kicker } from './brain.mjs';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
export function run(skill, seed, { limit = Number(process.env.LIMIT || 420), lag = Number(process.env.LAG || 0), taught = skill !== 'clumsy' && skill !== 'newcomer', start = 0 } = {}) {
  const rand = randomizer(seed * 31 + 5); const ups = []; const hits = {}; const news = [0]; const n = { zoomies: 0, eat: 0, gap: 0, caught: 0, freed: 0 }; let lastFun = 0;
  const s = new Sim({ tuning: config.tuning, firstRoom: config.firstRoom.length ? config.firstRoom : null, seed, taught, gift: taught, powers: !process.env.PLAIN, wriggles: process.env.NOBATH ? 0 : 1, ease: { clumsy: 0.78, newcomer: 0.8, casual: 0.9 }[skill] || 1, start, on: (type, d) => { if (['up', 'gran', 'power', 'pal'].includes(type) && !(type === 'pal' && news.includes(d))) { news.push(s.t); if (type === 'pal') news.push(d); } if (type === 'up') ups.push(+s.t.toFixed(0)); if (type === 'hurt') { const k = s.at.id + ':' + d.by; hits[k] = (hits[k] || 0) + 1; } if (type === 'zoomies') n.zoomies++; if (type === 'grab') n.caught++; if (type === 'free') { n.freed++; n.freeAt = s.t; } if (type === 'eat' && !d.crumb) { n.gap = Math.max(n.gap, s.t - lastFun); lastFun = s.t; } } });
  const think = brain(skill, rand); const kicks = kicker(skill, rand); const late = Array.from({ length: Math.round(lag * 30) }, () => [null, false]); while (!s.over && s.t < limit) { if (s.grab) { s.step(1 / 30, null, false, kicks(s.grab)); continue; } late.push(think(s, 1 / 30)); const [d, l] = late.shift(); s.step(1 / 30, d, l); }
  const at = [...news.filter((x) => typeof x === 'number'), s.t]; let stale = 0; for (let i = 1; i < at.length; i++) stale = Math.max(stale, at[i] - at[i - 1]);
  return { stale, power: { ...s.power }, t: s.t, place: s.place, loop: s.loop, won: s.won, kg: s.peak, ups, hits, zoomies: n.zoomies, gap: n.gap, total: s.total, caught: n.caught, freed: n.freed, extra: n.freed ? s.t - n.freeAt : null };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const N = Number(process.argv[2] || 40); const only = process.argv[3]; const mid = (l, q = 0.5) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
  for (const skill of Object.keys(SKILLS)) {
    if (only && only !== skill) continue; const all = Array.from({ length: N }, (_, i) => run(skill, i + 1)); const hits = {}; for (const r of all) for (const k in r.hits) hits[k] = (hits[k] || 0) + r.hits[k];
    console.log('\n' + skill, '| run s: p10', mid(all.map((r) => r.t), 0.1).toFixed(0), 'median', mid(all.map((r) => r.t)).toFixed(0), 'p90', mid(all.map((r) => r.t), 0.9).toFixed(0), '| moon', Math.round((all.filter((r) => r.won).length / N) * 100) + '%', '| zoomies/run', (all.reduce((a, r) => a + r.zoomies, 0) / N).toFixed(1), '| longest gap without eating', mid(all.map((r) => r.gap)).toFixed(1), '| longest without anything new', mid(all.map((r) => r.stale)).toFixed(0), '| weight', mid(all.map((r) => r.kg)).toExponential(1), 'p90', mid(all.map((r) => r.kg), 0.9).toExponential(1), '| caught', all.filter((r) => r.caught).length, 'freed', all.filter((r) => r.freed).length, 'then lasts', (mid(all.filter((r) => r.freed).map((r) => r.extra)) || 0).toFixed(0), '| under 60 s', Math.round((all.filter((r) => r.t < 60).length / N) * 100) + '%', '| powers/run', (all.reduce((a, r) => a + Object.values(r.power).reduce((x, y) => x + y, 0), 0) / N).toFixed(1));
    console.log('  ends in', PLACES.map((p, i) => p.id + ' ' + all.filter((r) => r.place === i).length).join(', ')); console.log('  median arrival', PLACES.slice(1).map((p, i) => { const l = all.filter((r) => r.ups[i]).map((r) => r.ups[i]); return p.id + ' ' + (l.length ? mid(l) + 's' : '-'); }).join(', ')); console.log('  hits', JSON.stringify(hits));
  }
}
