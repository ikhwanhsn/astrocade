// Whole sessions with simulated players of different skill. node test/bots.mjs [sessions] [seconds] [skills] [outfile]
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , sessionsArg = '6', limitArg = '300', skillArg = 'clumsy,newcomer,casual,good', out = ''] = process.argv;
const sessions = Number(sessionsArg), limit = Number(limitArg);
const skills = skillArg.split(',');
const g = await open({ out: '/tmp' });
const res = await g.page.evaluate(async ([skills, sessions, limit]) => {
  const { makeBrain, snapshot, SKILLS } = await import('/test/brain.mjs');
  const a = window.popgame; a.noDraw = true; a.sound.ctx = null; const table = {};
  const fresh = () => ({ v: 1, seen: true, best: 0, bestD: 0, cleared: 0, swallowed: 0, gums: ['pink'], pick: 'pink', runs: 0, set: { sound: false, music: false, buzz: false }, day: 0, dailyBest: 0 });
  for (const skill of skills) {
    table[skill] = [];
    for (let r = 0; r < sessions; r++) {
      a.progress.data = fresh(); a.enterRun({ seed: 1000 + r * 77 });
      const sk = SKILLS[skill];
      const brain = makeBrain(skill, 7 + r * 31);
      let t = 0, clears = [], pops = [], runs = [], runStart = 0, runScore = 0, runMetres = 0, totalRuns = 1;
      const hist = [];
      while (t < limit) {
        const dt = 1 / 60; t += dt;
        if (a.state === 'play') {
          const snap = snapshot(a.sim);
          hist.push({ t, snap });
          while (hist.length > 2 && hist[1].t <= t - sk.delay) hist.shift();
          const delayed = hist[0].snap;
          const out = brain(delayed, dt);
          a.input.pid = out.down ? 1 : null; a.input.x = out.x; a.input.y = out.y;
          const before = { p: a.sim.p, h: a.sim.hearts, phase: a.sim.phase };
          a.tick(dt);
          if (a.sim.phase === 'gulp' && before.phase === 'play') clears.push(Math.round(t));
          if (a.sim.hearts < before.h) pops.push(Math.round(t) + ':' + a.sim.popWhy);
          if (a.state === 'over') {
            runs.push({ len: Math.round(t - runStart), score: a.sim.score, p: a.sim.p, metres: a.sim.metres });
            runScore = Math.max(runScore, a.sim.score); runMetres = Math.max(runMetres, a.sim.biggest);
          }
        } else if (a.state === 'over') {
          // tap ONE MORE after a moment
          a.enterRun({ seed: 5000 + totalRuns * 13 + r }); totalRuns++; runStart = t; hist.length = 0;
        } else { a.tick(dt); }
      }
      table[skill].push({ clears: clears.length, pops: pops.length, runs: runs.length, ranSec: Math.round(t - 0), best: runScore, bestM: Math.round(runMetres), clearTimes: clears.slice(0, 30), popTimes: pops.slice(0, 12), runLens: runs.map((x) => x.len), runPlaces: runs.map((x) => x.p), placesEver: a.progress.data.cleared });
    }
  }
  return table;
}, [skills, sessions, limit]);
let text = '';
const med = (arr) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
for (const skill of skills) {
  const r = res[skill];
  const line = skill.padEnd(9) +
    ' places/run median ' + med(r.map((q) => q.placesEver / Math.max(1, q.runs))) .toFixed(1) +
    ' · run length median ' + med(r.flatMap((q) => q.runLens)) + ' s' +
    ' · pops/run median ' + med(r.map((q) => q.pops / Math.max(1, q.runs))).toFixed(1) +
    ' · best score median ' + med(r.map((q) => q.best)) +
    ' · best Ø median ' + med(r.map((q) => q.bestM)) + ' m' +
    ' · first clear at median ' + med(r.filter((q) => q.clearTimes.length).map((q) => q.clearTimes[0])) + ' s';
  console.log(line); text += line + '\n' + JSON.stringify(r, null, 0) + '\n';
}
if (out) fs.writeFileSync(out, text);
console.log(JSON.stringify(res[skills[skills.length - 1]][0]));
await g.browser.close();
