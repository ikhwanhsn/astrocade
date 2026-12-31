// Goes through every screen by touch in Chrome at 720x1280. node test/touch.mjs <out folder>
import fs from 'node:fs';
import { open } from './drive.mjs';
const [, , out = '/tmp/touch'] = process.argv; fs.mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; console.log((yes ? 'ok    ' : 'FAIL  ') + name + (more !== '' ? '  ' + more : '')); };

let g = await open({ out });
let s = await g.state();
ok('boots straight into play (no menu first)', s.state === 'play' && s.simPhase === 'play' && s.p === 0, s.state);
await g.shot('01-start');
// hold = blow and steer
await g.touch('touchStart', 360, 880);
await g.step(45);
s = await g.state();
ok('holding blows the bubble up', s.blow > 0.25 && s.r > 60, 'blow ' + s.blow.toFixed(2) + ' r ' + s.r.toFixed(0));
await g.touch('touchMove', 520, 700);
await g.step(20);
const moved = await g.state();
ok('dragging steers the bubble', moved.bx > s.bx + 40, Math.round(s.bx) + ' -> ' + Math.round(moved.bx));
await g.shot('02-blown');
await g.touch('touchEnd');
await g.step(30);
s = await g.state();
ok('letting go shrinks it', s.blow < 0.12, s.blow.toFixed(2));
// swallow one thing by putting the bubble on it
await g.page.evaluate(() => { const a = window.popgame, sim = a.sim; const it = sim.items[0]; sim.blow = 0.6; sim.radius = 100; sim.bx = it.x; sim.by = it.y; sim.tx = it.x; sim.ty = it.y; });
await g.step(3);
s = await g.state();
ok('touching a thing swallows it', s.done >= 1 && s.score > 0, 'done ' + s.done + ' score ' + s.score);
// pause tapped right after a drag
await g.touch('touchStart', 300, 820); await g.step(6); await g.touch('touchMove', 380, 800); await g.step(4);
const b = await g.page.locator('[data-act=pause]').boundingBox();
await g.page.touchscreen.tap(b.x + 30, b.y + 30);
await g.touch('touchEnd');
await g.step(2);
ok('pause tapped right after a drag', (await g.state()).state === 'pause');
await g.shot('03-pause');
await g.tap('[data-act=flip][data-of=sound]');
ok('sound off', (await g.state()).data.set.sound === false);
await g.tap('[data-act=flip][data-of=sound]');
await g.tap('[data-act=flip][data-of=music]');
ok('music off', (await g.state()).data.set.music === false);
await g.tap('[data-act=flip][data-of=music]');
await g.shot('04-pause-toggles');
await g.tap('[data-act=resume]'); await g.step(2);
ok('resume goes on', (await g.state()).state === 'play');
// clearing a place: finish the quota
await g.page.evaluate(() => { const sim = window.popgame.sim; sim.done = sim.goal - 1; sim.blow = 0.5; sim.radius = 90; const it = sim.items[0]; sim.bx = it.x; sim.by = it.y; sim.tx = it.x; sim.ty = it.y; });
await g.step(4);
s = await g.state();
ok('the place moves to the gulp moment', s.simPhase === 'gulp', s.simPhase);
await g.shot('05-gulp');
await g.step(110);
s = await g.state();
ok('the gulp lands in the next place', s.simPhase === 'play' && s.p === 1, 'p ' + s.p + ' ' + s.simPhase);
await g.shot('06-street');
ok('clearing a place is saved', s.data.cleared >= 1, s.data.cleared);
// pop out: run out of hearts
await g.page.evaluate(() => { const sim = window.popgame.sim; sim.hearts = 1; sim.invuln = 0; sim.blow = 0.8; sim.radius = 120; sim.pop('spike'); });
await g.step(10);
await g.shot('07-pop');
await g.step(70);
s = await g.state();
ok('running out of hearts shows the result', s.state === 'over', s.state);
await g.page.waitForTimeout(500);
await g.shot('08-result');
ok('the best score is saved', s.data.best > 0 && s.data.runs >= 1, s.data.best + ' runs ' + s.data.runs);
ok('score sent to the leaderboard', (await g.calls('score')).length >= 1);
await g.tap('[data-act=share]');
ok('share sends a picture', (await g.calls('share')).length >= 1, JSON.stringify((await g.calls('share'))[0]));
const img = await g.page.evaluate(() => window.lastShare);
if (img) fs.writeFileSync(out + '/share.jpg', Buffer.from(img.split(',')[1], 'base64'));
await g.page.waitForTimeout(300);
await g.tap('[data-act=gums]'); await g.page.waitForTimeout(300);
await g.shot('09-gums');
ok('gums panel opens', (await g.state()).state === 'menu');
const fits = await g.page.evaluate(() => { const p = document.querySelector('.panel').getBoundingClientRect(); return [Math.round(p.top), Math.round(p.bottom)]; });
ok('gums panel fits the screen', fits[0] >= 0 && fits[1] <= 1280, JSON.stringify(fits));
await g.tap('[data-act=back]'); await g.page.waitForTimeout(200);
ok('back returns to the result', (await g.state()).state === 'over');
await g.tap('[data-act=board]'); await g.page.waitForTimeout(500);
await g.shot('10-board');
ok('board panel opens', (await g.state()).state === 'menu');
await g.tap('[data-act=back]'); await g.page.waitForTimeout(200);
await g.tap('[data-act=again]');
s = await g.state();
ok('one tap starts a fresh run', s.state === 'play' && s.simPhase === 'play' && s.p === 0 && s.score === 0 && s.hearts === 3, s.state);
await g.step(5);
await g.shot('11-again');
// reload keeps everything
await g.page.waitForTimeout(600);
await g.page.reload();
await g.page.waitForFunction(() => window.popgame && window.popgame.state !== 'load');
await g.page.waitForTimeout(400);
s = await g.state();
ok('a reload keeps the save', s.data.best > 0 && s.data.cleared >= 1 && s.state === 'play', JSON.stringify({ best: s.data.best, cleared: s.data.cleared }));
ok('no console errors (main)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();

// edit mode
g = await open({ out, query: '?mode=edit', manual: false });
await g.page.waitForTimeout(500);
await g.shot('12-edit');
const before = await g.page.evaluate(() => (window.gameConfig.edit.items['0'] || []).length);
await g.page.touchscreen.tap(70 + 4 * 97, 1040);   // the 5th sticker in the tray (a sharp one)
await g.page.waitForTimeout(200);
const after = await g.page.evaluate(() => ({ items: (window.gameConfig.edit.items['0'] || []).length, hard: (window.gameConfig.edit.hard['0'] || []).length }));
ok('edit mode toggles a thing in the place', after.items !== before || after.hard > 0, JSON.stringify({ before, after }));
await g.page.touchscreen.tap(70 + 0 * 97, 1040);
await g.page.waitForTimeout(200);
await g.page.touchscreen.tap(70 + 0 * 97, 1040);
await g.page.waitForTimeout(200);
const pin = await g.page.evaluate(() => window.gameConfig.edit.pin['0']);
ok('edit mode pins the thing it added', !!pin && Object.keys(pin).length > 0, JSON.stringify(pin).slice(0, 80));
await g.page.evaluate(() => { const el = document.getElementById('edsel'); el.value = '3'; el.dispatchEvent(new Event('change')); });
await g.page.waitForTimeout(300);
await g.shot('13-edit-beach');
ok('edit mode switches place', (await g.page.evaluate(() => window.gameConfig.edit.place)) === 3);
ok('no console errors (edit)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();

// Indonesian
g = await open({ out, locale: 'id-ID', save: { v: 1, seen: true, best: 500, bestD: 3, cleared: 5, swallowed: 40, gums: ['pink', 'mint', 'grape', 'berry'], pick: 'mint', runs: 3, set: { sound: true, music: true, buzz: true }, day: 0, dailyBest: 0 } });
await g.page.waitForTimeout(400);
const idText = await g.page.evaluate(() => document.documentElement.lang + ' | ' + document.getElementById('pn').textContent + ' | ' + document.getElementById('tiptxt').textContent);
ok('Indonesian on an id-ID device', idText.startsWith('id') && idText.indexOf('Kebun') > 0, idText);
await g.shot('14-id-play');
s = await g.state();
ok('the save is loaded (gum pick, cleared)', s.data.pick === 'mint' && s.data.cleared === 5 && s.data.gums.length === 4);
ok('no console errors (id)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();

// a device with an old save that is odd
g = await open({ out, save: { v: 1, cleared: -5, best: 'x', gums: ['nope'], pick: 'nope', set: { sound: false } } });
s = await g.state();
ok('an odd save is mended', s.data.cleared === 0 && s.data.best === 0 && s.data.pick === 'pink' && s.data.set.sound === false && s.data.set.music === true, JSON.stringify(s.data).slice(0, 120));
ok('no console errors (mended)', !g.errors.length, g.errors.join(' | '));
await g.browser.close();
console.log(bad ? bad + ' FAILED' : 'all good');
