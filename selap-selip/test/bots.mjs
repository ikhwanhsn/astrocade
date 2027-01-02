// node test/bots.mjs endless [runs] | missions [runs] [day 0-3] | walls [runs] | coins [runs]
import fs from 'node:fs';
import { endlessRide, missionRide } from '../src/areas.js';
import { EDGE, Sim, dice } from '../src/sim.js';
import { Pilot, SKILLS } from './pilot.mjs';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url), 'utf8'));
const [what = 'endless', count = '40'] = process.argv.slice(2);
const runs = Number(count);
const DT = 1 / 40;
const mid = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];

function ride(route, skill, seed, each, limit = 600) {
  const tally = {};
  const sim = new Sim(route, { tuning: config.tuning, seed, on: (n, d) => { const k = n === 'jatuh' ? 'jatuh:' + d.why : n; tally[k] = (tally[k] || 0) + 1; } });
  const pilot = new Pilot(skill, dice(seed + 9));
  while (sim.state !== 'habis' && sim.state !== 'sampai' && sim.t < limit) { sim.step(DT, pilot.steer(sim, DT)); each?.(sim); }
  return { sim, tally };
}

if (what === 'endless') for (const skill of process.argv[4] ? [process.argv[4]] : Object.keys(SKILLS)) {
  const all = Array.from({ length: runs }, (_, i) => ride(endlessRide(), skill, i * 71 + 5));
  const t = {};
  for (const r of all) for (const [k, v] of Object.entries(r.tally)) t[k] = (t[k] || 0) + v;
  console.log(skill, 'seconds', mid(all.map((r) => r.sim.t)).toFixed(0), 'metres q1/med/q3', [0.25, 0.5, 0.75].map((q) => mid(all.map((r) => r.sim.s), q).toFixed(0)).join('/'), 'score', mid(all.map((r) => r.sim.points)).toFixed(0), 'speed', (all.reduce((n, r) => n + r.sim.s / r.sim.t, 0) / runs).toFixed(1), 'best combo', mid(all.map((r) => r.sim.best)));
  console.log('  ', Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / runs).toFixed(1)).join(', '));
}

export function reached(m, sim) {
  const g = m.goal;
  return { selip: sim.selips >= g.n, kombo: sim.best >= g.n, klakson: sim.honks <= g.n, mulus: sim.crashes === 0, bersih: sim.scrapes + sim.crashes === 0 }[g.type];
}

if (what === 'missions') config.order.forEach((i, place) => {
  if (process.argv[4] && Math.floor(place / 6) !== Number(process.argv[4])) return;
  const m = config.missions[i];
  const out = [String(place + 1).padStart(2), m.name.padEnd(18), String(m.len).padStart(5) + ' m'];
  for (const skill of Object.keys(SKILLS)) {
    const all = Array.from({ length: runs }, (_, k) => ride(missionRide(m), skill, k * 131 + i));
    const won = all.filter((r) => r.sim.state === 'sampai');
    const p = (n) => String(Math.round((n / runs) * 100)).padStart(3) + '%';
    out.push(skill + ' ' + p(won.length) + ' time' + p(won.filter((r) => r.sim.t <= m.par).length) + ' goal' + p(won.filter((r) => reached(m, r.sim)).length) + ' t' + (won.length ? mid(won.map((r) => r.sim.t)).toFixed(0) : '-').padStart(4) + '/' + m.par);
  }
  console.log(out.join(' | '));
});

// Is there always a way through? Flood-fills the free road ahead several times a second.
if (what === 'walls') {
  // First prove the check can tell: the bike is 0.6 m wide, so a 0.4 m gap is a wall and a 0.9 m gap is not.
  const trial = new Sim(missionRide(config.missions[0]), { seed: 1 });
  const row = (gap, at = 40) => { let x = -EDGE; while (x < EDGE) { const c = trial.car('bus', 1, at, 1); c.x = x + c.k.w / 2; x += c.k.w + gap; } };
  const verdict = (set) => { trial.cars = []; set(); return open(trial) ? 'open' : 'shut'; };
  const seen = [verdict(() => {}), verdict(() => row(0.4)), verdict(() => row(0.9)), verdict(() => { trial.car('bus', 1, 40, 1).x = -2.6; trial.car('bus', 1, 40, 1).x = -4; trial.car('bus', 1, 40, 1).x = -0.4; trial.car('bus', 1, 50.5, 1).x = 0.8; trial.car('bus', 1, 50.5, 1).x = 3; trial.car('bus', 1, 50.5, 1).x = 4.1; })];
  const want = ['open', 'shut', 'open', 'shut'];
  if (seen.join() !== want.join()) throw new Error('The wall check is broken: ' + seen.join());
  console.log('checker proven on an empty road, narrow gaps, wide gaps and two rows too close to weave between');
  let shots = 0; let shut = 0; const spells = [];
  for (let i = 0; i < runs; i++) {
    let spell = 0; let next = 1;
    ride(i % 2 ? endlessRide() : missionRide(config.missions[(i / 2) % config.missions.length]), 'biasa', i * 17 + 3, (sim) => {
      if (sim.t < next) return;
      next = sim.t + 0.25;
      if (sim.people.some((p) => p.kind !== 'ayam') || sim.fixed.some((f) => f.type === 'palang' && (f.warn || f.shut))) { spell = 0; return; }
      shots++;
      if (open(sim)) { if (spell) spells.push(spell); spell = 0; } else { shut++; spell += 0.25; }
    });
    if (spell) spells.push(spell);
  }
  console.log(shots + ' looks at the road, ' + shut + ' shut (' + ((shut / shots) * 100).toFixed(2) + '%), spells', spells.length, 'median', mid(spells) || 0, 's, 95%', mid(spells, 0.95) || 0, 's, longest', Math.max(0, ...spells), 's');
}

// Riders who ignore the coins against riders who go after them, and proof that the coins alone change neither traffic nor score.
if (what === 'coins') {
  const play = (route, skill, seed, coins, greedy, limit = 600) => {
    const out = { money: 0, whole: 0, quiet: 0 };
    let gap = 0;
    const LIVELY = ['nilai', 'telolet', 'mulus', 'lompat', 'puncak', 'jatuh', 'gerimis', 'senggol', 'ayam', 'sabar', 'koin'];
    const sim = new Sim(route, { tuning: config.tuning, seed, coins, on: (n, d) => { if (n === 'koin') { out.money += d.pay; out.whole += d.full ? 1 : 0; } if (LIVELY.includes(n)) { if (gap > 4) out.quiet += gap; gap = 0; } } });
    const pilot = new Pilot(skill, dice(seed + 9), greedy);
    while (sim.state !== 'habis' && sim.state !== 'sampai' && sim.t < limit) { sim.step(DT, pilot.steer(sim, DT)); gap += DT; }
    if (gap > 4) out.quiet += gap;
    return { ...out, sim };
  };
  let same = 0;
  for (let i = 0; i < runs; i++) { const [a, b] = [false, true].map((c) => play(i % 2 ? endlessRide() : missionRide(config.missions[i % config.missions.length]), 'biasa', i * 13 + 1, c, 0, 200).sim); if (a.points === b.points && a.s === b.s && a.t === b.t) same++; }
  console.log('same ride with and without coins: ' + same + ' of ' + runs);
  const line = (label, make, skill) => {
    const say = [false, true].map((on) => {
      const all = Array.from({ length: runs }, (_, k) => play(make(), skill, k * 131 + 7, on, on ? 9 : 0));
      const m = (f, q) => mid(all.map(f), q);
      return (on ? 'coins ' : 'none ') + 'arrive ' + Math.round((all.filter((r) => r.sim.state === 'sampai').length / runs) * 100) + '% falls ' + (all.reduce((n, r) => n + r.sim.crashes, 0) / runs).toFixed(2) + ' t ' + m((r) => r.sim.t).toFixed(0) + ' score ' + m((r) => r.sim.points).toFixed(0) + ' quiet ' + (m((r) => r.quiet / r.sim.t) * 100).toFixed(0) + '%' + (on ? ' Rp ' + m((r) => r.money) + ' rows ' + m((r) => r.whole) : '');
    });
    console.log(label.padEnd(16), skill.padEnd(6), say.join(' | '));
  };
  for (const skill of ['pemula', 'biasa']) { for (const i of config.order.slice(0, 6)) line(config.missions[i].name, () => missionRide(config.missions[i]), skill); }
  for (const skill of Object.keys(SKILLS)) line('endless', endlessRide, skill);
}

function open(sim) {
  const [step, cell, half, long] = [0.5, 0.1, 0.3, 0.92];
  const cols = Math.round((EDGE * 2 - 0.6) / cell) + 1;
  // Sideways the bike manages about 0.9 m for each metre forward at walking pace.
  const lean = 4;
  let reach = new Uint8Array(cols).fill(1);
  for (let s = sim.s + 4; s < sim.s + 100; s += step) {
    const free = new Uint8Array(cols).fill(1);
    const block = (x, w) => { for (let k = 0; k < cols; k++) { const at = -EDGE + half + k * cell; if (Math.abs(at - x) < w / 2 + half) free[k] = 0; } };
    for (const c of sim.cars) { if (Math.abs(c.s - s) < c.k.l / 2 + long) block(c.x, c.k.w); if (c.door > 0.35 && Math.abs(c.s + 0.3 - s) < 0.35 + long) block(c.x + c.k.w / 2 + 0.42 * c.door, 0.84 * c.door); }
    for (const f of sim.fixed) if (f.type === 'galian' && Math.abs(f.s - s) < 1.9 + long) block(f.x, 2.3);
    const now = new Uint8Array(cols);
    for (let k = 0; k < cols; k++) if (reach[k] && free[k]) { now[k] = 1; for (const d of [-1, 1]) for (let j = 1; j <= lean && free[k + d * j]; j++) now[k + d * j] = 1; }
    if (!now.some(Boolean)) return false;
    reach = now;
  }
  return true;
}
