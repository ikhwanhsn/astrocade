// One long first visit by a simulated newcomer, logging when each new thing is seen.
// node test/session.mjs [seconds] [skill]
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , secArg = '600', skill = 'newcomer', out = ''] = process.argv;
const g = await open({ out: '/tmp' });
const result = await g.page.evaluate(async ([sec, skill]) => {
  const { makeBrain } = await import('/test/brain.mjs');
  const a = window.trolley;
  a.data.seen = true; a.data.store = 0; a.data.streak = 0; a.data.stars = {}; a.data.trolleys = ['classic']; a.data.pick = 'classic';
  a.data.up = { turn: 0, grip: 0, speed: 0, wobble: 0, magnet: 0, combo: 0, turbo: 0 };
  a.enter(0);
  const brain = makeBrain(skill); let t = 0, wait = 0;
  const seen = new Set(), log = [];
  const note = (id, big) => { if (!seen.has(id)) { seen.add(id); log.push([Math.round(t * 10) / 10, id]); } else if (big) log.push([Math.round(t * 10) / 10, id]); };
  const oh = a.happen.bind(a);
  a.happen = (type, d, sim) => {
    if (type === 'pick') note('item ' + d.type);
    if (type === 'turbo') note('turbo');
    if (type === 'bump' && d.s > 0.4) note('big bump');
    if (type === 'listDone') note('to checkout');
    if (type === 'cleared') { note('cleared store ' + (a.n + 1), true); oh(type, d, sim); return; }
    if (type === 'tip') { note('tipped in store ' + (a.n + 1) + ' (#' + (a.data.fails + 1) + ')', true); }
    oh(type, d, sim);
  };
  note('store ' + 1 + ' ' + a.map.def.en, true);
  note('hazard kind ' + (a.map.hazards[0] ? a.map.hazards[0].kind : 'none'));
  let lastN = 0;
  while (t < sec) {
    const dt = 1 / 60; t += dt;
    if (a.state === 'play' || a.state === 'clearing') {
      const inp = brain(a.sim, dt);
      a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
      a.tick(dt);
    } else if (a.state === 'cleared') {
      wait += dt;
      if (wait > 0.6) {
        wait = 0;
        if (a.offer.length) { const id = a.offer[0]; note('upgrade ' + id, true); a.act('pick', id); } else a.act('next');
        if (a.data.trolleys.length > seen.size * 0 + (window.__tCount || 1)) { }
        const tr = a.data.trolleys.length; if (tr !== window.__tr) { window.__tr = tr; note('trolleys owned ' + tr, true); }
        if (a.n !== lastN) { lastN = a.n; note('store ' + (a.n + 1) + ' ' + a.map.def.en, true); for (const h of a.map.hazards) note('hazard kind ' + h.kind); }
      } else a.tick(dt);
    } else if (a.state === 'tipped') {
      wait += dt; if (wait > 0.8) { wait = 0; a.act('again'); } else a.tick(dt);
    } else a.tick(dt);
  }
  return { log, data: { store: a.data.store, best: a.data.best, stars: Object.keys(a.data.stars).length, trolleys: a.data.trolleys.length, up: a.data.up, fails: a.data.fails } };
}, [Number(secArg), skill]);
const log = result.log;
let last = 0; const gaps = [];
for (const [tt, id] of log) { console.log(String(tt).padStart(7) + '  ' + id); if (!id.startsWith('tipped')) { gaps.push([tt - last, last, id]); last = tt; } }
gaps.push([Number(secArg) - last, last, 'end']);
const worst = (a, b) => gaps.filter((q) => q[1] >= a && q[1] < b).sort((x, y) => y[0] - x[0])[0];
const w1 = worst(0, 180), w2 = worst(180, 1e9);
console.log('longest gap first 3 min:', w1 ? w1[0].toFixed(1) + ' at ' + w1[1] + ' ' + w1[2] : 'none');
console.log('longest gap after:', w2 ? w2[0].toFixed(1) + ' at ' + w2[1] + ' ' + w2[2] : 'none');
console.log('state', JSON.stringify(result.data));
if (out) fs.writeFileSync(out, log.map((l) => l.join('  ')).join('\n') + '\n');
await g.browser.close();
