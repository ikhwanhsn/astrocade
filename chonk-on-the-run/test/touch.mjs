// Goes through every screen of the served game by touch and stops at the first thing that is wrong. node test/touch.mjs <folder>
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true }); const url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
const visit = async (locale) => {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.stack));
  // The clock is stepped by hand, because a machine without a graphics card draws too slowly to play in real time.
  const open = async (q = '') => { await page.goto(url + q); await page.waitForFunction(() => window.chonk && window.chonk.raf, null, { polling: 100 }); await page.waitForTimeout(400); await page.evaluate(() => { const a = window.chonk; cancelAnimationFrame(a.raf); a.frame = () => {}; a.auto = false; }); };
  const step = (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.chonk; const g = a.stage.gl; const draw = g.render; g.render = () => {}; for (let i = 0; i < n - 1; i++) a.tick(dt); g.render = draw; a.tick(dt); return a.state; }, [n, dt]);
  return { page, open, step, shot: async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88 }); }, state: () => page.evaluate(() => { const { sim, state, data } = window.chonk; return { state, x: sim.x, z: sim.z, y: sim.y, h: sim.h, place: sim.place, won: sim.won, hearts: sim.hearts, kg: sim.kg, data: JSON.parse(JSON.stringify(data)) }; }), touch: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), tap: async (s) => page.locator(s).first().tap(), calls: (n) => page.evaluate((n) => window.stubCalls.filter((c) => c[0] === n), n) };
};

const g = await visit('en-US'); const { page, open, step, shot, state, touch, tap, calls } = g;
await open(); await step(130); await shot('start'); assert.equal((await state()).state, 'home');
await touch('touchStart', 360, 900); assert.equal((await state()).state, 'play', 'the first touch starts the run'); await touch('touchMove', 420, 900); await step(40); let v = await state(); assert.ok(v.x > 1 && Math.abs(v.h) < 0.3, 'the cat runs where the thumb points');
await touch('touchEnd'); await step(10); assert.ok((await state()).y > 0.5, 'letting go leaps'); await shot('leap'); await step(60);
await tap('[data-act=pause]'); assert.equal((await state()).state, 'pause'); await shot('pause'); const was = await state(); await step(60); assert.equal((await state()).x, was.x);
await tap('[data-of=sound]'); assert.equal(await page.evaluate(() => window.chonk.sound.out.gain.value), 0); await tap('[data-of=sound]'); assert.equal(await page.evaluate(() => window.chonk.sound.out.gain.value), 1); await tap('[data-of=music]'); await tap('[data-act=resume]'); await step(60); assert.equal((await state()).state, 'play');
// lose
await page.evaluate(() => { const s = window.chonk.sim; s.safe = 0; s.zoom = 0; s.eaten = { sausage: 21, fish: 3, cake: 2 }; s.total = 26; s.hearts = 1; s.hurt('foot'); }); await step(90); v = await state(); assert.equal(v.state, 'result'); assert.equal(v.data.runs, 1); assert.equal((await calls('score')).length, 1); await step(20); await shot('result-loss');
const t0 = await step(1); await tap('[data-act=again]'); await step(2); assert.equal((await state()).state, 'play', 'a replay takes one tap'); void t0;
// up to a new place, then the moon
await page.evaluate(() => { const s = window.chonk.sim; s.p = 0.999; const o = s.put('sausage', s.x, s.z, 0, null); s.gulp(o); }); await step(40); assert.equal((await state()).place, 1); await shot('burp'); await step(170); await shot('grandma-bicycle');
await page.evaluate(() => { const a = window.chonk; a.begin(5); const s = a.sim; s.p = 0.999; s.gulp(s.put('boat', s.x, s.z, 0, null)); }); await step(110); await page.evaluate(() => { const s = window.chonk.sim; s.safe = 99; s.gran.wait = 9; s.h = Math.atan2(s.moon.z - s.z, s.moon.x - s.x); }); await shot('moon');
for (let i = 0; i < 60 && !(await state()).won; i++) { await page.evaluate(() => { const s = window.chonk.sim; if (s.moon) { s.h = Math.atan2(s.moon.z - s.z, s.moon.x - s.x); s.things = s.things.filter((o) => o === s.moon || o.r < 1); } }); await step(6); } v = await state(); assert.ok(v.won, 'the moon can be eaten'); assert.equal(v.place, 6); await step(40); await shot('win'); await step(190); await shot('bath-time');
await page.evaluate(() => { const s = window.chonk.sim; Object.assign(s.eaten, { moon: 1, volcano: 3, whale: 7 }); s.total = 180; s.safe = 0; s.zoom = 0; s.hearts = 1; s.hurt('beam'); }); await step(120); await page.waitForTimeout(1200); await step(10); await shot('result-win'); v = await state(); assert.equal(v.data.moons, 1); assert.equal(v.data.coat, 'tux', 'bites open a new cat');
await tap('[data-act=share]'); const sent = await calls('share'); assert.equal(sent.length, 1); assert.equal(sent[0][2], 720); assert.ok(sent[0][1].length <= 48); const pic = await page.evaluate(() => window.lastShare); if (pic) fs.writeFileSync(out + '/share.jpg', Buffer.from(pic.split(',')[1], 'base64'));
await tap('[data-act=board]'); await step(3); await shot('board'); await tap('[data-act=home]'); assert.equal((await state()).state, 'result'); await tap('[data-act=cats]'); await step(5); await tap('[data-of=oyen]'); await step(5); await shot('cats'); await tap('[data-act=home]'); await step(3); await tap('[data-act=from]'); await step(20); assert.equal((await state()).place, 4, 'a run can start further on');
const saved = (await state()).data; await open(); v = await state(); assert.deepEqual(v.data, saved, 'the save survives a reload'); assert.equal(v.data.set.music, false); await step(60); await shot('start-later');
await tap('[data-act=settings]'); await shot('settings'); await tap('[data-act=home]');
// edit mode
await open('?mode=edit'); await step(5); await shot('edit'); const n = await page.evaluate(() => window.gameConfig.firstRoom.length); await tap('[data-of=cake]'); assert.equal(await page.evaluate(() => window.gameConfig.firstRoom.length), n + 1);
const at = await page.evaluate(() => { const o = window.chonk.editor.pick; return [...window.chonk.stage.spot(o.x, 0.2, o.z), o.x]; }); await touch('touchStart', at[0], at[1]); await touch('touchMove', at[0] + 90, at[1] + 30); await touch('touchEnd'); await step(3); assert.ok(await page.evaluate((x) => window.gameConfig.firstRoom[window.gameConfig.firstRoom.length - 1].x > x + 0.8, at[2]), 'dragging moves a thing'); await shot('edit-changed'); await tap('[data-act=bin]'); assert.equal(await page.evaluate(() => window.gameConfig.firstRoom.length), n);
// Indonesian
const i = await visit('id-ID'); await i.open(); await i.step(60); await i.shot('id-start'); assert.match(await i.page.locator('.start').textContent(), /Tahan/); await i.page.evaluate(() => { const a = window.chonk; a.begin(3); }); await i.step(150); await i.shot('id-grandma'); await i.page.evaluate(() => { const s = window.chonk.sim; s.eaten = { house: 4, bus: 2, satay: 12 }; s.hearts = 1; s.safe = 0; s.hurt('water'); }); await i.step(110); await i.shot('id-result'); assert.match(await i.page.locator('.poster h1').textContent(), /DICARI/);
assert.deepEqual(errors, []); console.log('all good, no console errors'); await browser.close();
