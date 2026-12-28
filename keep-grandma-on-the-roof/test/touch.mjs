// node test/touch.mjs : plays the real page with a finger. Needs test/host.mjs running and playwright-core.
// The road is skipped ahead in places so a whole trip does not have to be driven.
import { chromium } from 'playwright-core';

const url = process.env.URL || 'http://127.0.0.1:4173/'; const shots = process.env.SHOTS; const bad = []; let failed = 0;
const ok = (name, pass, more = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, more); if (!pass) failed++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
async function open(locale, query = '?quality=0.4') {
  const context = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale }); const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) bad.push(m.text()); }); page.on('pageerror', (e) => bad.push(e.stack)); page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  const cdp = await context.newCDPSession(page); const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tap = async (x, y) => { await touch('touchStart', x, y); await touch('touchEnd'); };
  const act = async (name, of) => { if (name !== 'pause') await page.waitForTimeout(500); /* panels slide in */ const b = page.locator('[data-act="' + name + '"]' + (of ? '[data-of="' + of + '"]' : '')).first(); const r = await b.boundingBox(); await tap(r.x + r.width / 2, r.y + r.height / 2); };
  const state = () => page.evaluate(() => window.grandma.state); const until = (s, ms = 60000) => page.waitForFunction((want) => window.grandma && window.grandma.state === want, s, { timeout: ms });
  const go = async () => { await page.goto(url + query); await page.waitForFunction(() => window.grandma && window.grandma.state !== 'load' && !document.getElementById('wait').className, null, { timeout: 60000 }); };
  const shot = (n) => shots && page.screenshot({ path: shots + '/' + n + '.jpg', type: 'jpeg', quality: 85 }); await go(); return { context, page, touch, tap, act, state, until, go, shot };
}

let t = await open('en-US'); let { page } = t;
ok('opens on the title, in English', (await t.state()) === 'home' && /Keep Grandma/.test(await page.locator('.logo').innerText()));
await t.touch('touchStart', 360, 1000); await t.until('play', 5000); ok('first touch already drives', true);
const x0 = await page.evaluate(() => window.grandma.sim.x); for (let i = 1; i <= 8; i++) { await t.touch('touchMove', 360 + i * 20, 1000); await page.waitForTimeout(30); } await page.waitForTimeout(900); const x1 = await page.evaluate(() => window.grandma.sim.x); ok('sliding right steers right', x1 > x0 + 1, x1.toFixed(2));
await t.touch('touchEnd'); await t.act('pause'); await page.waitForTimeout(150); ok('pause tapped right after a drag', (await t.state()) === 'pause');
const s0 = await page.evaluate(() => window.grandma.sim.s); await page.waitForTimeout(400); ok('nothing moves while paused', s0 === (await page.evaluate(() => window.grandma.sim.s))); await t.shot('pause');
await t.act('flip', 'sound'); ok('sound off', (await page.evaluate(() => window.grandma.sound.out.gain.value)) === 0); await t.act('flip', 'sound'); await t.act('flip', 'music'); await t.act('resume'); await page.waitForTimeout(100); ok('resume', (await t.state()) === 'play');
await page.evaluate(() => { const { sim } = window.grandma; sim.s = sim.road.end - 12; sim.y = sim.road.at(sim.s).y; }); await t.until('card'); await page.waitForTimeout(1500); await t.shot('card');
const card = await page.evaluate(() => ({ trip: window.grandma.data.trip, coins: window.grandma.data.coins })); ok('arriving saves the next trip and coins', card.trip === 1 && card.coins > 0, JSON.stringify(card));
await t.act('share'); await page.waitForTimeout(300); ok('share sends a picture', (await page.evaluate(() => window.stubCalls.filter((c) => c[0] === 'share').length)) === 1); if (shots) (await import('node:fs')).writeFileSync(shots + '/share-card.jpg', Buffer.from((await page.evaluate(() => window.lastShare)).split(',')[1], 'base64'));
await page.waitForTimeout(8000); ok('the next trip does not start by itself after touching the card', (await t.state()) === 'card'); await t.act('next'); await t.until('play', 4000); ok('next trip', (await page.evaluate(() => window.grandma.sim.trip)) === 1);
await page.evaluate(() => window.grandma.sim.crash('rope')); await t.until('fell'); await page.waitForTimeout(1000); await t.shot('fell'); await t.act('share'); await page.waitForTimeout(300); if (shots) (await import('node:fs')).writeFileSync(shots + '/share-fell.jpg', Buffer.from((await page.evaluate(() => window.lastShare)).split(',')[1], 'base64'));
await t.act('again'); await page.waitForTimeout(100); ok('again is instant', (await t.state()) === 'play'); await page.evaluate(() => window.grandma.sim.crash('rope')); await t.until('fell');
await t.act('garage'); await page.waitForTimeout(300); await t.act('look', 'bed'); await page.waitForTimeout(500); await t.shot('garage'); ok('garage opens and cannot buy what is too dear', (await t.state()) === 'garage' && (await page.evaluate(() => window.grandma.data.cars.length)) === 1); await t.act('back'); await page.waitForTimeout(200);
if (await page.locator('[data-act="home"]').count()) await t.act('home'); await t.act('daily'); await t.until('play', 4000); ok('trip of the day has one kind of rider', (await page.evaluate(() => new Set(window.grandma.sim.pile.map((p) => p.id)).size)) === 1);
await page.evaluate(() => { const { sim } = window.grandma; sim.s = sim.road.end - 12; sim.y = sim.road.at(sim.s).y; }); await t.until('card'); await page.waitForTimeout(500); await t.act('next'); ok('trip of the day is done once', await page.evaluate(() => window.grandma.progress.today.done));
const before = await page.evaluate(() => JSON.stringify(window.grandma.data)); await t.go(); ok('progress is the same after a reload', before === (await page.evaluate(() => JSON.stringify(window.grandma.data)))); await t.shot('home');
await t.act('board'); await page.waitForTimeout(400); ok('leaderboard shows names as text', /Wen <b>/.test(await page.locator('.names').innerText())); await t.act('back'); await page.keyboard.press('ArrowUp'); await t.until('play', 4000); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight'); ok('arrow keys steer', (await page.evaluate(() => window.grandma.sim.x)) > 0.5); await page.evaluate(() => window.run('play')); await t.until('home'); ok('can be started twice', true); await t.context.close();

t = await open('id-ID'); page = t.page; ok('Indonesian', /Jaga Nenek/.test(await page.locator('.logo').innerText())); await t.shot('home-id'); await t.context.close();
t = await open('en-US', '?mode=edit&quality=0.4'); page = t.page; ok('edit mode opens', (await t.state()) === 'edit'); await t.act('add', 'cow'); const at = await page.evaluate(() => { const o = window.gameConfig.extra.hills[0]; return window.grandma.stage.spotOn ? [...window.grandma.stage.spotOn(o.s, o.x, 0.5), o.x] : null; }); await page.waitForTimeout(300); await t.touch('touchStart', at[0], at[1]); await t.touch('touchMove', at[0] + 60, at[1]); await page.waitForTimeout(100); await t.touch('touchEnd'); const moved = await page.evaluate(() => window.gameConfig.extra.hills[0].x); ok('things can be dragged', moved > at[3] + 0.3, moved); await t.act('turn', '1'); await page.waitForTimeout(500); await t.shot('edit'); await t.act('turn', '-1'); await page.waitForTimeout(200); await t.context.close();
ok('no errors, warnings or missing files', !bad.length, bad.slice(0, 4).join('\n')); await browser.close(); process.exit(failed ? 1 : 0);
