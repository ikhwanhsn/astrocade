// How long a drawn frame takes, and what the page weighs. node test/perf.mjs
import { open } from './drive.mjs';
const g = await open({ out: '/tmp' });
const res = await g.page.evaluate(() => {
  const a = window.popgame, sim = a.sim;
  // a busy frame: late place, several things, spikes and a big bubble
  sim.p = 5; sim.setupPlace(false); sim.blow = 0.9; sim.radius = 140; sim.bx = 360; sim.by = 700;
  for (let i = 0; i < 4; i++) sim.spawnItem(false);
  for (let i = 0; i < 4; i++) sim.spawnHazard();
  sim.caught = [];
  for (let i = 0; i < 12; i++) sim.caught.push({ kind: sim.def.items[i % 4], a: i, dd: 0.5, w: 0.3, rot: i * 0.2, r: 50, age: 0 });
  a.input.pid = 1; a.input.x = 360; a.input.y = 820;
  const N = 240; const t0 = performance.now();
  for (let i = 0; i < N; i++) a.tick(1 / 60);
  const ms = (performance.now() - t0) / N;
  return { msPerTick: ms, items: sim.items.length, hazards: sim.hazards.length, caught: sim.caught.length, dpr: window.devicePixelRatio };
});
console.log('drawn frame on this machine (no GPU, Chrome software canvas):', res.msPerTick.toFixed(2), 'ms  ', JSON.stringify(res));
await g.browser.close();
