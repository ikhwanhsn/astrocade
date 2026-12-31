// Renders every place with its things and spikes so the art can be checked. node test/gallery.mjs <out>
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.argv[2] || '/tmp/gallery'; fs.mkdirSync(out, { recursive: true });
const g = await open({ out });
const errors = g.errors;
for (let p = 0; p < 8; p++) {
  await g.page.evaluate((p) => {
    const a = window.popgame; a.tick = () => {};
    const sim = a.sim;
    sim.p = p; sim.hearts = 3; sim.setupPlace(false);
    sim.items.length = 0; sim.hazards.length = 0;
    const def = sim.def;
    const all = def.items.concat(def.hard);
    for (let i = 0; i < all.length; i++) {
      const kind = all[i], r = 46 + (i % 3) * 10;
      const x = 130 + (i % 3) * 230, y = 420 + Math.floor(i / 3) * 190;
      if (i < def.items.length) sim.items.push({ kind, gold: false, r: 58, x, y, vx: 0, vy: 0, age: 0, ph: i, bob: 0, rot: 0, pull: 0, pinned: true });
      else sim.hazards.push({ kind, r: 58, x, y, vx: 0, vy: 0, mode: 'hover', age: 0, ph: i, life: 99, hitT: 0, rot: 0, bob: 0, leave: 0 });
    }
    sim.blow = 0.55; sim.radius = 100; sim.bx = 360; sim.by = 900;
    sim.caught = [{ kind: def.items[0], a: 0, dd: 0.5, w: 0, rot: 0, r: 40, age: 0 }, { kind: def.items[1], a: 2, dd: 0.5, w: 0, rot: 0.2, r: 40, age: 0 }];
    sim.items.push({ kind: 'gold', gold: true, r: 44, x: 360, y: 760, vx: 0, vy: 0, age: 0, ph: 1, bob: 0, rot: 0, pull: 0 });
    a.stage.draw(sim, 0.016, {});
  }, p);
  await g.shot('place-' + (p + 1));
}
// the gulp moment, mid-way
await g.page.evaluate(() => {
  const a = window.popgame; const sim = a.sim;
  sim.p = 2; sim.setupPlace(false); sim.phase = 'gulp'; sim.phaseT = 0.55; sim.squeeze = 0.1;
  a.stage.draw(sim, 0.016, {});
});
await g.shot('gulp-mid');
console.log('errors', errors);
await g.browser.close();
