// Plays the served game by touch, screen by screen, and stops at the first thing that is wrong.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
const url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.stack));
const open = async (q = '') => { await page.goto(url + q); await page.waitForFunction(() => window.wrapItUp && window.wrapItUp.raf, null, { polling: 100 }); await page.waitForTimeout(400); await page.evaluate(() => { const a = window.wrapItUp; cancelAnimationFrame(a.raf); a.frame = () => {}; a.auto = false; }); };
// The clock is stepped by hand, because a machine without a graphics card draws too slowly to play in real time.
const step = (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.wrapItUp; const g = a.stage.gl; const draw = g.render; g.render = () => {}; for (let i = 0; i < n - 1; i++) a.tick(dt); g.render = draw; a.tick(dt); return a.state; }, [n, dt]);
const shot = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: out + '/' + name + '.png' }); };
const state = () => page.evaluate(() => { const { sim, state: s, data } = window.wrapItUp; return { s, x: sim.x, z: sim.z, h: sim.h, town: sim.town, score: sim.score, time: sim.time, wrapped: sim.wrapped, deer: sim.deer, data, target: sim.left.sort((a, b) => Math.hypot(a.x - sim.x, a.z - sim.z) - Math.hypot(b.x - sim.x, b.z - sim.z))[0] }; });
let thumb = null;
const touch = async (type, x, y) => { thumb = [x, y]; await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); };
const point = async (a) => { const x = 360 + Math.cos(a) * 50; const y = 900 + Math.sin(a) * 50; if (!thumb) await touch('touchStart', 360, 900); await touch('touchMove', x, y); };
const lift = async () => { if (thumb) await touch('touchEnd', 0, 0); thumb = null; };
// Steer round whatever is nearest, by touch alone.
const ride = async (until, most = 500) => { for (let i = 0; i < most; i++) { const v = await state(); if (v.s !== 'play' && v.s !== 'land') return v; if (until(v)) return v; if (v.target) { const dx = v.x - v.target.x; const dz = v.z - v.target.z; const d = Math.hypot(dx, dz) || 1; const p = Math.max(-1.5, Math.min(1.5, (d - 3.5) * 0.7)); await point(Math.atan2(-dx / d - (dz / d) * p, dz / d - (dx / d) * p)); } await step(5); } throw new Error('took too long'); };
const tap = async (sel) => { await lift(); await page.locator(sel).first().tap(); };

await open(); await step(50); await shot('title');
await touch('touchStart', 360, 900); await step(3); let v = await state(); assert.equal(v.s, 'land'); await shot('first');
const wait = v.time; await step(90); assert.equal((await state()).time, wait, 'the night waits for the first loop');
v = await ride((q) => q.wrapped > 0); assert.ok(v.score > 0); await step(14); await shot('first-loop');
v = await ride(() => false); assert.equal(v.s, 'fly'); await step(60); await shot('take-off'); await step(80); assert.equal((await state()).s, 'cards'); await shot('gifts');
await tap('.card'); await step(60); v = await state(); assert.equal(v.town, 1); assert.equal(v.deer, 2);
await tap('[data-act=pause]'); assert.equal((await state()).s, 'pause'); await shot('pause'); const held = (await state()).time; await step(60); assert.equal((await state()).time, held);
await tap('[data-of=sound]'); assert.equal((await state()).data.set.sound, false); assert.equal(await page.evaluate(() => window.wrapItUp.sound.out.gain.value), 0); await tap('[data-act=resume]'); await step(40);
await ride((q) => q.wrapped > 14 || q.time < 6); await lift();
// Let go and let the sun come up.
for (let i = 0; i < 40 && (await state()).s === 'play'; i++) await step(120); await step(80); v = await state(); assert.equal(v.s, 'result'); assert.equal(v.data.runs, 1); await page.waitForTimeout(1300); await shot('result');
const sent = await page.evaluate(() => window.stubCalls.filter((c) => c[0] === 'score')); assert.equal(sent.length, 1); assert.equal(sent[0][1], v.score);
const t0 = Date.now(); await tap('[data-act=again]'); await step(28); assert.equal((await state()).s, 'play'); console.log('replay takes', Date.now() - t0, 'ms of machine time and 0.45 s of landing');
// A win: the seventh town with one thing left.
await page.evaluate(() => { const a = window.wrapItUp; const s = a.sim; s.town = 6; s.deer = 7; s.score = 38000; s.enter(); a.stage.enter(s); s.time = 40; s.foes = []; s.foeIn = 99; for (const o of s.things) if (o.type !== 'deer' && o.type !== 'tree') { o.lit = true; o.show = 0; } });
v = await ride(() => false); assert.equal(v.s, 'fly'); await step(50); await shot('win'); await step(90); await shot('win-gifts'); assert.equal((await state()).data.wins, 1); await tap('.card'); await step(60);
await page.evaluate(() => { const s = window.wrapItUp.sim; s.wrapped = 130; s.time = 0.2; }); await step(90); await page.waitForTimeout(1300); await shot('result-win'); assert.equal((await state()).s, 'result');
await tap('[data-act=share]'); assert.ok(await page.evaluate(() => window.stubCalls.some((c) => c[0] === 'share' && c[2] === 720)));
await tap('[data-act=board]'); await step(5); await shot('board'); assert.equal(await page.locator('.list b >> text=<b>').count(), 0); await tap('[data-act=home]'); assert.equal((await state()).s, 'result');
await tap('[data-act=closet]'); await step(60); await shot('closet'); await tap('[data-of="ribbon:mint"]'); const saved = (await state()).data;
await open(); v = await state(); assert.deepEqual(v.data, saved, 'the save survives a reload'); assert.equal(v.data.wear.ribbon, 'mint'); assert.equal(v.data.set.sound, false); await step(40); await shot('title-later');
await tap('[data-act=settings]'); await tap('[data-of=sound]'); await tap('[data-act=home]');
await touch('touchStart', 360, 900); await lift(); await step(40); await page.evaluate(() => { const a = window.wrapItUp; const s = a.sim; s.town = 6; s.deer = 7; s.score = 61240; s.enter(); a.stage.enter(s); s.time = 8.6; a.stage.dawn = 0.8; }); await ride((q) => q.time < 5.4 || q.wrapped > 3); await step(4); await shot('dawn');
await lift(); await open('?mode=edit'); await step(5); await shot('edit');
const before = await page.evaluate(() => JSON.stringify(window.gameConfig.firstTown)); const spot = await page.evaluate(() => { const a = window.wrapItUp; const o = window.gameConfig.firstTown[0]; return a.stage.spot(o.x, 0.4, o.z); });
await touch('touchStart', spot[0], spot[1]); await touch('touchMove', spot[0] + 120, spot[1] + 60); await lift(); await step(3); const moved = await page.evaluate(() => window.gameConfig.firstTown[0]); assert.ok(moved.x > 1.5, 'dragging moves a house');
for (const b of ['[data-of=tree]', '[data-act=bin]']) { await tap(b); } await tap('[data-of=house]'); assert.equal(await page.evaluate(() => window.gameConfig.firstTown.length), JSON.parse(before).length + 1); await step(3); await shot('edit-changed');
assert.deepEqual(errors, []); console.log('all good, no console errors'); await browser.close();
