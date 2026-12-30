// node test/shot.mjs name : opens the game at 720x1280, snaps a few states to SHOTS dir.
import { chromium } from 'playwright-core';
const out = process.env.SHOTS || '/home/user/.capy/work/shots';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.stack));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.yeti && window.yeti.state === 'play', null, { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(900);
await page.screenshot({ path: out + '/01-start.png' });
// squeeze yellow x2 and blue x1
const tube = async (id) => { const b = page.locator('[data-tube="' + id + '"]'); const r = await b.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(260); };
await tube('yellow'); await tube('yellow'); await tube('blue');
await page.waitForTimeout(700);
await page.screenshot({ path: out + '/02-blobs.png' });
// stir in the vat
const cx = 360, cy = 796;
await page.mouse.move(cx + 30, cy); await page.mouse.down();
for (let i = 0; i < 75; i++) { const a = i * 0.42, r = 40 + 110 * (0.5 + 0.5 * Math.sin(i * 0.19)); await page.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r); await page.waitForTimeout(14); }
await page.mouse.up();
await page.waitForTimeout(300);
await page.screenshot({ path: out + '/03-stirred.png' });
const st = await page.evaluate(() => ({ m: window.yeti.currentMatch().match, uni: window.yeti.vat.average().uniform }));
await page.locator('[data-act="splash"]').click();
await page.waitForTimeout(700);
await page.screenshot({ path: out + '/04-splash.png' });
await page.waitForFunction(() => window.yeti.state === 'reveal', null, { timeout: 8000 });
await page.waitForTimeout(900);
await page.screenshot({ path: out + '/05-reveal.png' });
console.log('state', JSON.stringify(st), 'reveal', JSON.stringify(await page.evaluate(() => ({ stars: window.yeti.reveal.stars, match: window.yeti.reveal.match, pts: window.yeti.reveal.points, err: window.__yetiError }))));
console.log('errors', errs.slice(0, 10));
await browser.close();
