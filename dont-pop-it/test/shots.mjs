// Takes the report screenshots. node test/shots.mjs <out>
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.argv[2] || '/tmp/shots'; fs.mkdirSync(out, { recursive: true });
const g = await open({ out, save: { v: 1, seen: true, best: 4200, bestD: 700, cleared: 6, swallowed: 120, gums: ['pink', 'mint', 'grape', 'berry'], pick: 'pink', runs: 3, set: { sound: true, music: true, buzz: true }, day: 0, dailyBest: 0 } });
await g.shot('01-start');
// play: a blown bubble in the market with trophies and a spike nearby
await g.page.evaluate(() => {
  const a = window.popgame, sim = a.sim;
  sim.p = 2; sim.setupPlace(false); sim.done = 3; sim.score = 1840; sim.placeMult = 2;
  sim.blow = 0.78; sim.radius = 125; sim.bx = 350; sim.by = 690; sim.tx = 350; sim.ty = 690;
  sim.caught = [];
  for (let i = 0; i < 5; i++) sim.caught.push({ kind: sim.def.items[i % 4], a: i * 1.25, dd: 0.36 + (i % 3) * 0.16, w: 0.2 * (i % 2 ? 1 : -1), rot: i * 0.3, r: 54 - (i % 2) * 10, age: 0 });
  sim.items.length = 0; sim.hazards.length = 0;
  const put = (kind, x, y, r) => sim.items.push({ kind, gold: false, r, x, y, vx: 0, vy: 0, age: 0, ph: 1, bob: 6, rot: 0.1, pull: 0, pinned: true });
  put('watermelon', 180, 420, 62); put('stall', 580, 400, 64); put('motorbike', 560, 900, 58);
  sim.items.push({ kind: 'gold', gold: true, r: 54, x: 165, y: 800, vx: 0, vy: 0, age: 0, ph: 1, bob: 6, rot: 0, pull: 0 });
  sim.hazards.push({ kind: 'durian', r: 62, x: 560, y: 620, vx: 0, vy: 0, mode: 'hover', age: 0, ph: 2, life: 99, hitT: 0, rot: 0.2, bob: 0, leave: 0 });
  sim.hazards.push({ kind: 'pineapple', r: 58, x: 250, y: 960, vx: -100, vy: 0, mode: 'cross', age: 0, ph: 1, life: 99, hitT: 0, rot: 0.1, bob: 10, leave: 0, hunt: 0 });
  a.input.pid = 1; a.input.x = 350; a.input.y = 822;
  a.ui.tip('', '');
  a.tick(0.016);
  a.ui.hudTick(sim);
});
await g.shot('02-play');
// surprise: the golden gum x2
await g.page.evaluate(() => {
  const a = window.popgame, sim = a.sim;
  const it = sim.items.find((i) => i.gold); it.x = sim.bx; it.y = sim.by; sim.swallow(it);
});
await g.step(3);
await g.shot('03-gold-x2');
// the gulp moment
await g.page.evaluate(() => { const a = window.popgame, sim = a.sim; sim.done = sim.goal - 1; const it = sim.items[0]; it.x = sim.bx; it.y = sim.by; sim.swallow(it); });
await g.step(40);
await g.shot('04-gulp');
await g.step(80);
// result
await g.page.evaluate(() => { const a = window.popgame, sim = a.sim; a.input.pid = null; sim.hearts = 1; sim.invuln = 0; sim.blow = 0.8; sim.pop('spike'); });
await g.step(80);
await g.page.waitForTimeout(400);
await g.shot('05-result');
await g.tap('[data-act=gums]'); await g.page.waitForTimeout(300);
await g.shot('06-gums');
await g.tap('[data-act=back]'); await g.page.waitForTimeout(200);
await g.tap('[data-act=share]');
const img = await g.page.evaluate(() => window.lastShare);
if (img) fs.writeFileSync(out + '/07-share.jpg', Buffer.from(img.split(',')[1], 'base64'));
console.log('errors', g.errors);
await g.browser.close();
