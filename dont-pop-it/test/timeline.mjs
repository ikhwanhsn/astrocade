// Timeline of a simulated newcomer's first ten minutes. node test/timeline.mjs [skill] [seconds] [out]
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , skill = 'newcomer', secArg = '600', out = ''] = process.argv;
const limit = Number(secArg);
const g = await open({ out: '/tmp' });
const res = await g.page.evaluate(async ([skill, limit]) => {
  const { makeBrain, snapshot, SKILLS } = await import('/test/brain.mjs');
  const a = window.popgame; a.noDraw = true; a.sound.ctx = null;
  a.progress.data = { v: 1, seen: true, best: 0, bestD: 0, cleared: 0, swallowed: 0, gums: ['pink'], pick: 'pink', runs: 0, set: { sound: false, music: false, buzz: false }, day: 0, dailyBest: 0 };
  a.enterRun({ seed: 424242 });
  const sk = SKILLS[skill]; const brain = makeBrain(skill, 5);
  let t = 0; const log = []; const hist = []; let run = 1; const runs = [];
  let runStart = 0, firsts = {};
  const orig = a.happen.bind(a);
  a.happen = (type, d) => {
    const at = Math.round(t);
    if (type === 'cleared') log.push(at + 's  place cleared: ' + (window.__pn || '') + ' (place ' + (d.p + 1) + ')');
    else if (type === 'pop') log.push(at + 's  POP (' + d.why + '), hearts ' + d.hearts);
    else if (type === 'gold') log.push(at + 's  GOLDEN GUM swallowed');
    else if (type === 'gulp' && d.combo >= 4 && !firsts['combo' + d.combo]) { firsts['combo' + d.combo] = 1; log.push(at + 's  combo x' + d.combo); }
    else if (type === 'place' && d.p > 0) { log.push(at + 's  -> ' + d.def.name + ' (lap ' + (d.lap + 1) + ')'); }
    else if (type === 'over') { log.push(at + 's  GAME OVER: score ' + d.score + ', Ø ' + Math.round(d.metres) + ' m'); runs.push({ from: Math.round(runStart), to: at, score: d.score, places: d.p }); }
    orig(type, d);
  };
  while (t < limit) {
    const dt = 1 / 60; t += dt;
    if (a.state === 'play') {
      if (a.sim.phase === 'play') {
        const snap = snapshot(a.sim);
        hist.push({ t, snap });
        while (hist.length > 2 && hist[1].t <= t - sk.delay) hist.shift();
        const o = brain(hist[0].snap, dt);
        a.input.pid = o.down ? 1 : null; a.input.x = o.x; a.input.y = o.y;
      } else { a.input.pid = null; hist.length = 0; }
      a.tick(dt);
    } else if (a.state === 'over') {
      log.push(Math.round(t) + 's  tap ONE MORE');
      a.enterRun({ seed: 9000 + run * 17 }); run++; runStart = t; hist.length = 0;
    } else a.tick(dt);
  }
  return { log, runs, cleared: a.progress.data.cleared, swallowed: a.progress.data.swallowed, best: a.progress.data.best, gums: a.progress.data.gums };
}, [skill, limit]);
console.log('runs', JSON.stringify(res.runs));
console.log('cleared total', res.cleared, 'swallowed', res.swallowed, 'best', res.best, 'gums', res.gums.join(','));
console.log(res.log.join('\n'));
if (out) fs.writeFileSync(out, 'skill ' + skill + '\ncleared ' + res.cleared + ' swallowed ' + res.swallowed + ' best ' + res.best + ' gums ' + res.gums.join(',') + '\nruns ' + JSON.stringify(res.runs) + '\n' + res.log.join('\n') + '\n');
await g.browser.close();
