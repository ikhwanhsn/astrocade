// node test/shot.mjs : opens the game at 720x1280 and snaps a few states to SHOTS dir.
import { chromium } from 'playwright-core';
const out = process.env.SHOTS || '/home/user/.capy/work/shots';
const url = process.env.URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e)));
await page.goto(url);
await page.waitForFunction(() => window.bigm && window.bigm.game, null, { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(600);
await page.screenshot({ path: out + '/01-start.png' });
// cast: drag down from mid screen and release
const drag = async (dy) => { await page.mouse.move(360, 760); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(360, 760 + dy * i / 8); await page.waitForTimeout(20); } await page.waitForTimeout(120); };
await drag(180);
await page.screenshot({ path: out + '/02-charge.png' });
await page.mouse.up();
await page.waitForTimeout(1400);
await page.screenshot({ path: out + '/03-wait.png' });
// wait for bite then tap
await page.waitForFunction(() => window.bigm.game.state === 'bite', null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(250);
await page.screenshot({ path: out + '/04-bite.png' });
await page.mouse.move(360, 800); await page.mouse.down(); await page.mouse.up();
await page.waitForTimeout(500);
await page.screenshot({ path: out + '/05-fight.png' });
// reel: hold until tension near limit, then release
let held = false;
for (let i = 0; i < 400; i++) {
  const st = await page.evaluate(() => ({ s: window.bigm.game.state, t: window.bigm.game.tension, r: window.bigm.game.inRun }));
  if (st.s !== 'fight') break;
  const want = st.t < 0.78 && !st.r;
  if (want && !held) { await page.mouse.down(); held = true; }
  if (!want && held) { await page.mouse.up(); held = false; }
  await page.waitForTimeout(30);
}
if (held) await page.mouse.up();
await page.waitForTimeout(900);
await page.screenshot({ path: out + '/06-caught.png' });
console.log('state', JSON.stringify(await page.evaluate(() => ({ s: window.bigm.game.state, c: window.bigm.game.lastCatch && { id: window.bigm.game.lastCatch.id, w: window.bigm.game.lastCatch.w, coins: window.bigm.game.lastCatch.coins }, err: window.__bigmError, look: window.bigm.look.name }))));
console.log('errors', errs.slice(0, 10));
await browser.close();
