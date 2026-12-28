// Whole journeys with simulated players. node test/bots.mjs [runs] [rooms]. KIT=draft gives them random symptoms as they go. Their hands are LAG seconds late (0.3 unless set).
import fs from 'node:fs';
import { Sim, randomizer } from '../src/sim.js';
import { build, COUNT, roomId } from '../src/rooms.js';
import { infect, levels, offer } from '../src/symptoms.js';
import { SKILLS, thumb } from './brain.mjs';

const { tuning } = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
export function play(n, skill, seed, { limit = 90, kit = {}, lag = Number(process.env.LAG ?? 0.3) } = {}) {
  const rand = randomizer(seed * 77 + n); const seen = { hurt: 0, sneezes: 0, perfect: 0, gap: 0, first: null }; let real = 0; let last = 0;
  const sim = new Sim(build(n, null, Object.values(kit).reduce((a, b) => a + b, 0)), { tuning, seed, kit, on: (type, d) => { if (type === 'caught') seen.hurt++; if (type === 'sneeze') { seen.sneezes++; if (d.perfect) seen.perfect++; } if (type === 'wreck' || type === 'knock') { seen.gap = Math.max(seen.gap, real - last); last = real; if (seen.first === null) seen.first = real; } } });
  const think = thumb(skill, rand, lag); const dt = 1 / 60; const late = Array.from({ length: Math.round(lag * 60) }, () => [false, null]); while (!sim.won && !sim.lost && real < limit) { late.push(think(sim, dt)); const [hold, aim] = late.shift(); sim.step(dt, hold, aim); real += dt; }
  return { won: sim.won, lost: sim.lost, t: real, money: sim.money, hearts: sim.hearts, part: sim.wrecked / sim.total, chain: sim.best, ...seen, sim };
}
// The symptoms a player who picks at random holds in room n
export function drafted(n, seed) { const rand = randomizer(seed * 31 + 7); let kit = []; for (let i = 1; i <= n; i++) { const o = offer(kit, i, i - 1, rand); if (o.length) kit = infect(kit, o[Math.floor(rand() * o.length)].id); } return levels(kit); }
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const N = Number(process.argv[2] || 20); const rooms = Number(process.argv[3] || COUNT); const mid = (l, q = 0.5) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
  for (const skill of Object.keys(SKILLS)) { console.log('\n' + skill); for (let n = 0; n < rooms; n++) { const all = Array.from({ length: N }, (_, i) => play(n, skill, i + 1, { kit: process.env.KIT === 'draft' ? drafted(n, i + 1) : {} })); const f = (k, q) => mid(all.map((r) => r[k]), q); console.log(String(n + 1).padStart(3), roomId(n).padEnd(8), 'win', String(Math.round((all.filter((r) => r.won).length / N) * 100)).padStart(3) + '%', 'lost', String(Math.round((all.filter((r) => r.lost).length / N) * 100)).padStart(3) + '%', ' s p10/50/90', ['0.1', '0.5', '0.9'].map((q) => f('t', q).toFixed(0)).join('/'), ' sneezes', f('sneezes'), ' perfect', f('perfect'), ' caught', (all.reduce((a, r) => a + r.hurt, 0) / N).toFixed(1), ' best chain', f('chain'), ' longest quiet', f('gap').toFixed(1), ' bill', Math.round(f('money'))); } }
}
