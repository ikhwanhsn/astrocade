// Headless skill simulations: node test/simrun.mjs [skill] [seconds] [runs]
import { playSession, SKILLS } from './bots.mjs';
const skill = process.argv[2] || 'newcomer';
const seconds = Number(process.argv[3] || 600);
const runs = Number(process.argv[4] || 12);
const out = [];
for (let i = 0; i < runs; i++) out.push(playSession({ skill, seconds }));
const vs = out.map((r) => r.vessel).sort((a, b) => a - b);
const sc = out.map((r) => r.score).sort((a, b) => a - b);
const med = (a) => a[Math.floor(a.length / 2)];
const diff = SKILLS[skill] && SKILLS[skill].reaction;
console.log(JSON.stringify({ skill, reaction: diff, seconds, runs, vessels: vs, medianVessel: med(vs), medianScore: med(sc), bursts: med(out.map((r) => r.bursts)) }));
// a typical run's vessel timeline
const r = out[0];
console.log('timeline run 1:', r.log.filter((l) => l.what === 'vessel-done').map((l) => l.idx + ':' + l.took + 's').join(' '));
