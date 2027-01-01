// node test/renders.mjs : captures the render screenshots (start, play, surprise, result, album, shop, board, Indonesian).
import { chromium } from 'playwright-core';
const out = process.env.SHOTS || '/home/user/.capy/work/renders';
const url = process.env.URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('err', String(e).slice(0, 300)));
const cdp = await ctx.newCDPSession(page);
let down = false;
const touch = (type, x, y) => {
  if (type === 'touchEnd' && !down) return Promise.resolve();
  if (type === 'touchStart' && down) type = 'touchMove';
  down = type !== 'touchEnd';
  return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
};
const snap = (n) => page.screenshot({ path: out + '/' + n + '.png' });
const waitSt = (st, ms = 8000) => page.waitForFunction((s) => window.bigm.game.state === s, st, { timeout: ms }).catch(() => {});

await page.goto(url + '?cam=granted');
await page.waitForFunction(() => window.bigm && window.bigm.game && !document.getElementById('wait').className, null, { timeout: 20000 });
await page.waitForTimeout(400);
await snap('01-start');
// first touch starts the camera look
await touch('touchStart', 360, 700); await touch('touchMove', 360, 820); await page.waitForTimeout(80); await touch('touchEnd');
await page.waitForTimeout(650);
await snap('02-your-look');
await waitSt('wait', 4000); await waitSt('bite', 6000);
await snap('03-bite');
await touch('touchStart', 420, 760); await page.waitForTimeout(30); await touch('touchEnd');
await waitSt('fight', 1500);
// hold to a high tension and snap mid-fight
let held = false;
for (let i = 0; i < 200; i++) {
  const s = await page.evaluate(() => ({ st: window.bigm.game.state, t: window.bigm.game.tension, r: window.bigm.game.inRun, w: window.bigm.game.warnT }));
  if (s.st !== 'fight') break;
  if (s.t > 0.66 && !held) { await touch('touchStart', 520, 1100); held = true; await page.waitForTimeout(40); await snap('04-fight'); await touch('touchEnd'); held = false; }
  if (s.r || s.w) { await page.waitForTimeout(60); await snap('05-fish-runs'); }
  await page.waitForTimeout(20);
}
await waitSt('caught', 12000);
await page.waitForTimeout(1000);
await snap('06-caught');
// dismiss, then set up the Bathtub with its Big One ready
await page.evaluate(() => { const b = window.bigm; const g = b.game; g.nextCast(); g.p.maxSpot = 1; g.p.spotCatches = [3, 2]; g.p.album['0:boot'] = { n: 1, best: 1.1 }; g.p.album['0:sardine'] = { n: 1, best: 0.3 }; g.p.album['0:goldfish'] = { n: 1, best: 0.7 }; g.p.album['0:king'] = { n: 1, best: 6 }; g.p.album['1:soap'] = { n: 1, best: 0.3 }; g.p.album['1:guppy'] = { n: 1, best: 0.4 }; g.setSpot(1); g.beginCharge(); g.releaseCast(1); });
await waitSt('bite', 7000);
await touch('touchStart', 420, 760); await page.waitForTimeout(30); await touch('touchEnd');
await waitSt('fight', 1500);
// auto-reel well
for (let i = 0; i < 900; i++) {
  const s = await page.evaluate(() => ({ st: window.bigm.game.state, t: window.bigm.game.tension, r: window.bigm.game.inRun, w: window.bigm.game.warnT }));
  if (s.st !== 'fight') break;
  const want = s.t < 0.62 && !s.r && !s.w;
  if (want && !held) { await touch('touchStart', 520, 1100); held = true; }
  if (!want && held) { await touch('touchEnd'); held = false; }
  await page.waitForTimeout(22);
}
if (held) await touch('touchEnd');
await waitSt('caught', 6000);
await page.waitForTimeout(1100);
await snap('07-bigger-and-unlock');
await page.waitForTimeout(300);
await snap('08-new-spot');
// back to puddle view for album/shop shots
await page.evaluate(() => { const b = window.bigm; b.goUnlocked(); b.game.setSpot(0); b.refreshHud(); b.game.p.coins = 260; b.refreshHud(); });
await page.waitForTimeout(300);
await page.locator('#btnMenu').click(); await page.waitForTimeout(250);
await snap('09-menu');
await page.locator('#sheet [data-act="album"]').click(); await page.waitForTimeout(300);
await snap('10-album');
await page.locator('#sheet [data-act="close"]').click(); await page.waitForTimeout(150);
await page.locator('#btnMenu').click(); await page.waitForTimeout(200);
await page.locator('#sheet [data-act="shop"]').click(); await page.waitForTimeout(250);
await snap('11-shop');
await page.locator('#sheet [data-act="sheetMenu"]').click(); await page.waitForTimeout(150);
await page.locator('#sheet [data-act="board"]').click(); await page.waitForTimeout(400);
await snap('12-board');
await page.locator('#sheet [data-act="sheetMenu"]').click(); await page.waitForTimeout(150);
await page.locator('#sheet [data-act="lng"]').click(); await page.waitForTimeout(200);
await page.locator('#sheet [data-act="close"]').first().click(); await page.waitForTimeout(200);
await snap('13-indonesian');
console.log('done');
await browser.close();
