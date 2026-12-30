// Whole sessions with simulated players of different skill. node test/bots.mjs [sessions] [seconds] [skills,comma]
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , sessionsArg = '8', limitArg = '300', skillArg = 'clumsy,newcomer,casual,good', out = ''] = process.argv;
const sessions = Number(sessionsArg), limit = Number(limitArg);
const skills = skillArg.split(',');
let g = await open({ out: '/tmp' });
const res = await g.page.evaluate(async ([skills, sessions, limit]) => {
  const { makeBrain } = await import('/test/brain.mjs');
  const a = window.trolley; const table = {};
  for (const skill of skills) {
    table[skill] = [];
    for (let r = 0; r < sessions; r++) {
      a.data.seen = true; a.data.store = 0; a.data.streak = 0; a.data.stars = {}; a.data.trolleys = ['classic']; a.data.pick = 'classic'; a.data.best = 0; a.data.fails = 0;
      a.data.up = { turn: 0, grip: 0, speed: 0, wobble: 0, magnet: 0, combo: 0, turbo: 0 };
      a.enter(0);
      const brain = makeBrain(skill); let t = 0, cleared = 0, tips = 0, wait = 0, firstTip = 0, bestStreak = 0;
      while (t < limit) {
        const dt = 1 / 60; t += dt;
        if (a.state === 'play' || a.state === 'clearing') {
          const inp = brain(a.sim, dt);
          a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
          a.tick(dt);
        } else if (a.state === 'cleared') {
          wait += dt; if (wait > 0.5) { wait = 0; cleared++; if (a.offer.length) a.act('pick', a.offer[0]); else a.act('next'); }
        } else if (a.state === 'tipped') {
          wait += dt; if (wait > 0.8) { wait = 0; tips++; if (!firstTip) firstTip = Math.round(t); bestStreak = Math.max(bestStreak, a.lastStreak || 0); a.act('again'); }
        } else a.tick(dt);
      }
      table[skill].push({ cleared, tips, firstTip, bestStreak, best: a.data.best, trolleys: a.data.trolleys.length, store: a.data.store });
    }
  }
  return table;
}, [skills, sessions, limit]);
let text = '';
for (const skill of skills) {
  const r = res[skill]; const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const line = skill.padEnd(9) + ' stores cleared median ' + med(r.map((q) => q.cleared)) + ' (min ' + Math.min(...r.map((q) => q.cleared)) + ', max ' + Math.max(...r.map((q) => q.cleared)) + ') · tips median ' + med(r.map((q) => q.tips)) + ' · first tip at median ' + med(r.map((q) => q.firstTip)) + ' s · best streak median ' + med(r.map((q) => q.bestStreak)) + ' · furthest store median ' + med(r.map((q) => q.store)) + ' · trolleys median ' + med(r.map((q) => q.trolleys));
  console.log(line); text += line + '\n' + JSON.stringify(r) + '\n';
}
if (out) fs.writeFileSync(out, text);
await g.browser.close();
