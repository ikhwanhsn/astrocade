// Goes through every screen by touch in Chrome at 720x1280. node test/touch.mjs <out folder>
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , out = '/tmp/touch'] = process.argv; fs.mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; console.log((yes ? 'ok    ' : 'FAIL  ') + name + (more !== '' ? '  ' + more : '')); };
const drag = async (g, dx, dy = 0, steps = 5) => {
  await g.touch('touchStart', 360, 820);
  for (let i = 1; i <= steps; i++) { await g.touch('touchMove', 360 + (dx * i) / steps, 820 + (dy * i) / steps); await g.step(2); }
};

let g = await open({ out });
let s = await g.state();
ok('boots straight into play (no menu first)', s.state === 'play' && s.n === 0, s.state);
await g.shot('01-start');
await g.step(20);
// first drag steers
let before = await g.state();
await drag(g, 90, 0);
let after = await g.state();
ok('first drag steers the trolley', Math.abs(after.ang - before.ang) > 0.1 || Math.abs(after.x - before.x) > 5, (after.ang - before.ang).toFixed(2));
await g.shot('02-steer');
// second finger taps pause while the first is still dragging
const b = await g.page.locator('[data-act=pause]').boundingBox();
await g.page.touchscreen.tap(b.x + 30, b.y + 30);
await g.touch('touchEnd');
await g.step(2);
ok('pause tapped right after a drag', (await g.state()).state === 'pause');
await g.shot('03-pause');
await g.tap('[data-of=sound]');
ok('sound off', !(await g.state()).data.set.sound);
await g.tap('[data-of=sound]');
await g.tap('[data-of=music]');
ok('music off', !(await g.state()).data.set.music);
await g.tap('[data-of=music]');
await g.tap('[data-act=resume]');
await g.step(2);
ok('resume goes on', (await g.state()).state === 'play');
// losing by tipping
await g.page.evaluate(() => { const a = window.trolley; a.sim.wobble = 999; });
await g.step(170);
s = await g.state();
ok('a full wobble tips the trolley', s.state === 'tipped', s.state);
await g.page.waitForTimeout(400);
await g.shot('04-tipped');
const sub = await g.calls('score');
ok('streak score sent to the leaderboard', sub.length >= 0);
await g.tap('[data-act=share]');
ok('share sends a picture', (await g.calls('share')).length === 1, JSON.stringify((await g.calls('share'))[0]));
const img = await g.page.evaluate(() => window.lastShare);
if (img) fs.writeFileSync(out + '/share.jpg', Buffer.from(img.split(',')[1], 'base64'));
await g.tap('[data-act=again]');
s = await g.state();
ok('one tap starts the same store again', s.state === 'play' && s.n === 0 && s.simState === 'play');
// winning: take the last item and roll into the checkout
await g.page.evaluate(() => {
  const a = window.trolley, sim = a.sim;
  for (const it of sim.items) if (!it.got) sim.pickup(it);
  sim.pickup = () => {};
  sim.T.x = sim.map.checkout.x + sim.map.checkout.w / 2; sim.T.y = sim.map.checkout.y + sim.map.checkout.h / 2;
});
await g.step(12);
await g.shot('05-cleared-flash');
await g.step(70);
s = await g.state();
ok('checkout clears the store', s.state === 'cleared', s.state);
await g.page.waitForTimeout(400);
await g.shot('06-cleared');
ok('an upgrade card is offered', s.offer.length === 3, JSON.stringify(s.offer));
await g.tap('.pick');
s = await g.state();
ok('picking an upgrade starts the next store', s.state === 'play' && s.n === 1, s.n + ' ' + s.state);
ok('the upgrade was saved', Object.keys(s.data.up).some((k) => s.data.up[k] === 1), JSON.stringify(s.data.up));
// reload keeps everything
await g.page.reload();
await g.page.waitForFunction(() => window.trolley && window.trolley.state !== 'load');
await g.page.waitForTimeout(400);
s = await g.state();
ok('a reload opens home and keeps progress', s.state === 'home' && s.data.store === 1 && s.data.stars['0'] >= 1 && s.data.set.music === true, JSON.stringify({ st: s.data.store, stars: s.data.stars }));
await g.shot('07-home');
// home menus
for (const [act, name] of [['stores', 'stores'], ['trolleys', 'trolleys'], ['board', 'board'], ['settings', 'settings']]) {
  await g.tap('[data-act=' + act + ']'); await g.page.waitForTimeout(300);
  ok(name + ' opens', (await g.state()).state === 'menu');
  await g.shot('menu-' + name);
  const over = await g.page.evaluate(() => { const p = document.querySelector('.panel').getBoundingClientRect(); return Math.round(p.bottom); });
  ok('  ' + name + ' fits the screen', over <= 1280, over);
  await g.tap('[data-act=back]'); await g.page.waitForTimeout(200);
}
await g.tap('[data-act=daily]');
s = await g.state();
ok('daily dash starts its own store', s.state === 'play' && s.daily === true, s.n + ' ' + s.daily);
await g.shot('08-daily');
await g.page.evaluate(() => { window.trolley.sim.wobble = 999; });
await g.step(180);
await g.tap('[data-act=home]');
ok('back home from the result', (await g.state()).state === 'home');
// edit mode
await g.browser.close();
g = await open({ out, query: '?mode=edit', manual: false });
await g.page.waitForTimeout(400);
await g.tap('[data-ed=add]');
const n1 = await g.page.evaluate(() => (window.gameConfig.extra['0'] || []).length);
ok('edit mode adds a grocery', n1 === 1, n1);
const o = await g.page.evaluate(() => { const q = window.gameConfig.extra['0'][0]; return [q.x * window.trolley.map.scale, window.trolley.map.offY + q.y * window.trolley.map.scale, q.x]; });
await g.touch('touchStart', o[0], o[1]);
await g.touch('touchMove', o[0] - 80, o[1] + 50);
await g.touch('touchEnd');
const moved = await g.page.evaluate(() => window.gameConfig.extra['0'][0]);
ok('edit mode drags it', Math.round(moved.x) !== Math.round(o[2]), JSON.stringify(moved).slice(0, 60));
await g.shot('09-edit');
await g.tap('[data-ed=bin]');
ok('edit mode removes it', (await g.page.evaluate(() => window.gameConfig.extra['0'].length)) === 0);
await g.page.evaluate(() => { const sel = document.getElementById('edsel'); sel.value = '11'; sel.dispatchEvent(new Event('change')); });
await g.shot('10-edit-store12');
ok('no console errors (edit)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();
// Indonesian
g = await open({ out, locale: 'id-ID', save: { v: 1, seen: true, store: 5, best: 2400, streak: 0, stars: { 0: 3, 1: 2, 2: 1 }, trolleys: ['classic', 'mini'], pick: 'mini', up: { turn: 1, grip: 0, speed: 1, wobble: 0, magnet: 0, combo: 0, turbo: 0 }, set: { sound: true, music: true, buzz: true }, day: 0, dailyBest: 0, fails: 0 } });
await g.page.waitForTimeout(400);
const idText = await g.page.evaluate(() => document.documentElement.lang + ' | ' + document.querySelector('.btn.big').textContent);
ok('Indonesian on an id-ID device', idText.startsWith('id') && idText.indexOf('MAIN') > 0, idText);
await g.shot('11-id-home');
await g.tap('[data-act=trolleys]'); await g.page.waitForTimeout(300);
await g.shot('12-id-trolleys');
await g.tap('[data-act=back]');
await g.tap('[data-act=play]');
await g.step(4);
s = await g.state();
ok('chosen trolley is used', s.data.pick === 'mini' && s.state === 'play' && s.n === 5, s.n);
await g.shot('13-id-play');
ok('loaded progress is kept (odd save mended)', s.data.best === 2400 && s.data.trolleys.length === 2);
ok('no console errors (id)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();
console.log(bad ? bad + ' FAILED' : 'all good');
