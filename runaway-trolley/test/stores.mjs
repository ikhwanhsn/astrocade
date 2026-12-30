// Clears each store from a clean start with simulated players, to check reachability and pacing per store.
// node test/stores.mjs [limit seconds] [skills,comma]
import { open } from './drive.mjs';
const [, , limArg = '80', skillArg = 'clumsy,newcomer,casual,good'] = process.argv;
const g = await open({ out: '/tmp' });
const res = await g.page.evaluate(async ([limit, skills]) => {
  const { makeBrain } = await import('/test/brain.mjs');
  const a = window.trolley; const table = {};
  for (const skill of skills) {
    table[skill] = [];
    for (let n = 0; n < 12; n++) {
      a.data.seen = true; a.enter(n);
      const brain = makeBrain(skill); let t = 0, done = null;
      while (t < limit) {
        const dt = 1 / 60; t += dt;
        if (a.state === 'play' || a.state === 'clearing') {
          const inp = brain(a.sim, dt);
          a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
          a.tick(dt);
          if (a.sim.state === 'tipped' || a.sim.state === 'tipping') { done = { ok: false, t: Math.round(a.sim.time * 10) / 10, b: Math.round(a.sim.bumps * 10) / 10, left: a.sim.left }; break; }
        } else if (a.state === 'cleared') { done = { ok: true, t: Math.round(a.sim.time * 10) / 10, b: Math.round(a.sim.bumps * 10) / 10, left: a.sim.left }; break; }
        else a.tick(dt);
      }
      if (!done) done = { ok: false, t: Math.round(limit), timeout: true, left: a.sim.left };
      table[skill].push(done);
    }
  }
  return table;
}, [Number(limArg), skillArg.split(',')]);
for (const skill in res) {
  console.log(skill);
  res[skill].forEach((r, i) => console.log('  ' + String(i + 1).padStart(2) + (r.ok ? ' CLEAR ' : r.timeout ? ' TIMEOUT ' : ' TIP ') + 't=' + r.t + ' bumps=' + r.b + ' left=' + r.left));
}
await g.browser.close();
