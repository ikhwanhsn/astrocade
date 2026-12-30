// Takes the presentation screenshots in Chrome at 720x1280. node test/shots.mjs <out folder>
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.argv[2] || '/tmp/shots';
fs.mkdirSync(out, { recursive: true });
let g = await open({ out });
// start: the first two seconds
await g.step(30);
await g.shot('01-start');
// play with the bot driving for a few seconds
await g.page.evaluate(async () => {
  const { makeBrain } = await import('/test/brain.mjs');
  const a = window.trolley; const brain = makeBrain('good');
  for (let i = 0; i < 260; i++) {
    const inp = brain(a.sim, 1 / 60);
    a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
    a.tick(1 / 60);
    if (a.state !== 'play') break;
  }
});
await g.shot('02-play');
// turbo moment
await g.page.evaluate(() => { const a = window.trolley; if (a.sim && a.sim.state === 'play') { a.sim.boost = 0.999; a.tick(1 / 60); a.input.active = true; a.input.x0 = 360; a.input.y0 = 700; a.input.x = 420; a.input.y = 560; for (let i = 0; i < 14; i++) a.tick(1 / 60); } });
await g.shot('03-surprise-turbo');
// clear the store and show the upgrade cards
await g.page.evaluate(() => { const a = window.trolley; if (a.state === 'play') { const sim = a.sim; for (const it of sim.items) if (!it.got) sim.pickup(it); sim.T.x = sim.map.checkout.x + sim.map.checkout.w / 2; sim.T.y = sim.map.checkout.y + sim.map.checkout.h / 2; for (let i = 0; i < 90 && a.state === 'play'; i++) a.tick(1 / 60); for (let i = 0; i < 90 && a.state === 'clearing'; i++) a.tick(1 / 60); } });
await g.page.waitForTimeout(400);
await g.shot('04-cleared');
// take an upgrade, then tip over in the next store
await g.tap('.pick');
await g.page.waitForTimeout(200);
await g.shot('05-next-store');
await g.page.evaluate(() => { const a = window.trolley; a.sim.wobble = 999; for (let i = 0; i < 170; i++) a.tick(1 / 60); });
await g.page.waitForTimeout(400);
await g.shot('06-tipped');
await g.tap('[data-act=share]');
const img = await g.page.evaluate(() => window.lastShare);
if (img) fs.writeFileSync(out + '/07-share.jpg', Buffer.from(img.split(',')[1], 'base64'));
await g.tap('[data-act=home]');
await g.page.waitForTimeout(300);
await g.shot('08-home');
await g.tap('[data-act=trolleys]'); await g.page.waitForTimeout(300); await g.shot('09-trolleys');
await g.tap('[data-act=back]');
await g.tap('[data-act=stores]'); await g.page.waitForTimeout(300); await g.shot('10-stores');
await g.tap('[data-act=back]');
await g.tap('[data-act=board]'); await g.page.waitForTimeout(500); await g.shot('11-board');
await g.tap('[data-act=back]');
// a later store, Night Market, for the dark look
await g.page.evaluate(() => { const a = window.trolley; a.data.store = 11; a.enter(10); a.ui.clearAll(); a.ui.hud(a.sim, 10, 0, 0); a.ui.say('', 1); a.tick(1 / 60); });
await g.page.waitForTimeout(300);
await g.shot('12-night-market');
console.log('errors', g.errors);
await g.browser.close();
// edit mode
g = await open({ out, query: '?mode=edit', manual: false });
await g.page.waitForTimeout(500);
await g.tap('[data-ed=add]');
await g.page.waitForTimeout(200);
await g.shot('13-edit');
await g.browser.close();
// Indonesian
g = await open({ out, locale: 'id-ID', save: { v: 1, seen: true, store: 3, best: 4200, streak: 0, stars: { 0: 3, 1: 3, 2: 2 }, trolleys: ['classic', 'mini'], pick: 'classic', up: { turn: 1, grip: 1, speed: 0, wobble: 0, magnet: 0, combo: 0, turbo: 0 }, set: { sound: true, music: true, buzz: true }, day: 0, dailyBest: 0, fails: 0 } });
await g.page.waitForTimeout(400);
await g.shot('14-id-home');
await g.tap('[data-act=play]');
await g.step(20);
await g.shot('15-id-play');
console.log('errors id', g.errors);
await g.browser.close();
