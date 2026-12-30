// A quick look at how one visit goes per skill. node test/trace.mjs [seconds] [skills,comma]
import { open } from './drive.mjs';
const [, , secArg = '240', skillArg = 'clumsy,newcomer,casual,good'] = process.argv;
const g = await open({ out: '/tmp' });
const res = await g.page.evaluate(async ([sec, skills]) => {
  const { makeBrain } = await import('/test/brain.mjs');
  const a = window.trolley; const out = [];
  for (const skill of skills) {
    a.enter(0); const brain = makeBrain(skill); let t = 0; const log = [];
    const oh = a.happen.bind(a);
    a.happen = (type, d, sim) => { if (type === 'cleared') log.push('clear ' + a.n + ' t=' + sim.time.toFixed(1) + ' b=' + sim.bumps.toFixed(1)); oh(type, d, sim); };
    while (t < sec) {
      const dt = 1 / 60; t += dt;
      if (a.state === 'play' || a.state === 'clearing') {
        const inp = brain(a.sim, dt);
        a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
        a.tick(dt);
        if (a.sim.state === 'tipped' || a.sim.state === 'tipping') { log.push('TIP ' + a.n + ' t=' + a.sim.time.toFixed(1) + ' b=' + a.sim.bumps.toFixed(1)); break; }
      } else if (a.state === 'cleared') { a.offer.length ? a.act('pick', a.offer[0]) : a.act('next'); }
      else if (a.state === 'tipped') { log.push('END streak ' + a.lastStreak); break; } else a.tick(dt);
    }
    out.push(skill + ': ' + log.join(' | '));
  }
  return out;
}, [Number(secArg), skillArg.split(',')]);
console.log(res.join('\n'));
await g.browser.close();
