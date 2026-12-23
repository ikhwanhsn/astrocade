// Compares the rules with python-chess on the opening, hand-made positions and thousands of positions from random games.
// Needs python with the chess package: PYTHON=path/to/python node test/rules.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createEngine } from '../src/engine.js';

const e = createEngine();
const place = (o) => { const b = Array(32).fill(0); for (const [s, p] of Object.entries(o)) b[s] = p; return b; };
const cases = [{ name: 'opening', board: e.START, turn: 1, rights: 3, passing: -1, depth: 6 }];
const add = (name, o, turn = 1, rights = 0, passing = -1, depth = 4) => cases.push({ name, board: place(o), turn, rights, passing, depth });
add('castling open', { 0: 6, 3: 4, 28: -6, 31: -4 }, 1, 3);
add('castling through attack', { 0: 6, 3: 4, 28: -6, 29: -4 }, 1, 1);
add('castling out of check', { 0: 6, 3: 4, 31: -6, 16: -4 }, 1, 1);
add('en passant', { 0: 6, 17: 1, 18: -1, 31: -6 }, 1, 0, 22);
add('en passant would expose king', { 16: 6, 17: 1, 18: -1, 19: -4, 31: -6 }, 1, 0, 22);
add('promotion', { 0: 6, 25: 1, 28: -2, 27: -6, 5: -1 });
add('mate', { 0: 6, 24: 5, 28: -6, 21: 2, 20: 4 }, -1);
add('stalemate', { 0: 6, 21: 5, 28: -6 }, -1);
let s = 7;
const random = () => ((s = Math.imul(s ^ (s >>> 13), 1274126177) + 12345 | 0) >>> 0) / 2 ** 32;
let mates = 0, stales = 0, crowns = 0;
for (let g = 0; g < 700; g++) {
  e.load();
  for (let i = 0; i < 160; i++) {
    const list = e.legal();
    const st = e.save();
    if (!list.length || (i % 7 === g % 7)) cases.push({ name: `random ${g}/${i}`, ...st, depth: list.length && g % 20 === 0 ? 3 : 1 });
    if (!list.length) { e.inCheck() ? mates++ : stales++; break; }
    const crown = list.filter((m) => m >> 10 === 4);
    const m = crown.length ? crown[0] : list[(random() * list.length) | 0];
    if (m >> 10 === 4) crowns++;
    e.play(m);
  }
}
const oracle = JSON.parse(execFileSync(process.env.PYTHON || 'python3', [fileURLToPath(new URL('oracle.py', import.meta.url))], { input: JSON.stringify(cases), maxBuffer: 1e9 }));
const perft = (d) => { let n = 0; const l = e.legal(); if (d === 1) return l.length; for (const m of l) { e.play(m); n += perft(d - 1); e.undo(); } return n; };
let bad = 0;
cases.forEach((c, i) => {
  e.load({ ...c, quiet: 0, seen: [] });
  const before = JSON.stringify(e.save());
  const o = oracle[i];
  const list = e.legal();
  const mine = { counts: list.length ? Array.from({ length: c.depth }, (_, d) => perft(d + 1)) : Array(c.depth).fill(0), check: e.inCheck(), over: list.length ? null : e.inCheck() ? 'mate' : 'stalemate', moves: list.map((m) => (m & 31) * 32 + ((m >> 5) & 31)).sort((x, y) => x - y) };
  const same = JSON.stringify(mine) === JSON.stringify({ counts: o.counts, check: o.check, over: o.over, moves: o.moves }) && JSON.stringify(e.save()) === before;
  if (!same) { bad++; if (bad < 5) console.log('DIFFERS', c.name, JSON.stringify(c), JSON.stringify(mine), JSON.stringify(o)); }
  if (i < 9) console.log(c.name.padEnd(30), mine.counts.join(' '), mine.over || '', same ? 'ok' : 'DIFFERS');
});
console.log(`${cases.length} positions, ${bad} differ; random games ended in ${mates} mates and ${stales} stalemates, with ${crowns} promotions`);
process.exit(bad ? 1 : 0);
