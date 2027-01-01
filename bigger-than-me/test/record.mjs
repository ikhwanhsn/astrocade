// node test/record.mjs : records 55 s of gameplay as a sequence of frames, then stitches them to mp4.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const outDir = process.env.FRAMES || '/home/user/.capy/work/frames';
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport:{width:720,height:1280}, hasTouch:true, locale:'en-US' });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
let down = false;
const touch = (type, x, y) => { if (type==='touchEnd' && !down) return Promise.resolve(); if (type==='touchStart' && down) type='touchMove'; down = type!=='touchEnd'; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type==='touchEnd'?[]:[{x,y}] }); };
await page.goto('http://127.0.0.1:4173/?cam=granted');
await page.waitForFunction(() => window.bigm && window.bigm.game && !document.getElementById('wait').className);
const t0 = Date.now();
let frame = 0, lastShot = 0, phase = 'idle', chargeStart = 0, holding = false, tapped = 0, lastTap = 0;
const log = [];
while (Date.now() - t0 < 56000) {
  const s = await page.evaluate(() => { const g = window.bigm.game; return { st: g.state, t: g.tension, r: g.inRun, w: g.warnT > 0, card: document.getElementById('card').className, album: Object.keys(g.p.album).length, spot: g.spot, ev: g.ev.length }; });
  const now = Date.now();
  if (now - lastShot >= 190) { lastShot = now; await page.screenshot({ path: outDir + '/f' + String(frame++).padStart(4, '0') + '.jpg', type: 'jpeg', quality: 80 }); log.push(((now - t0) / 1000).toFixed(1) + ' ' + s.st + ' ' + s.spot); }
  if (s.st === 'caught' && s.card === 'show') {
    await page.waitForTimeout(500);
    const b = await page.locator('#btnAgain').boundingBox();
    const act = await page.evaluate(() => document.getElementById('btnAgain').getAttribute('data-act'));
    log.push('CARD ' + act);
    await touch('touchStart', b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(40); await touch('touchEnd');
    await page.waitForTimeout(140);
    continue;
  }
  if (s.st === 'ready' && phase === 'idle' && now - lastTap > 260) { phase = 'charge'; chargeStart = now; await touch('touchStart', 360, 700); continue; }
  if (phase === 'charge' && s.st === 'charge') { await touch('touchMove', 360, 700 + 0.8 * 220); if (now - chargeStart > 160) { await touch('touchEnd'); phase = 'idle'; } continue; }
  if (s.st === 'bite' && now - lastTap > 320) { lastTap = now; await touch('touchStart', 420, 760); await page.waitForTimeout(28); await touch('touchEnd'); continue; }
  if (s.st === 'fight') {
    const want = s.t < 0.62 && !s.r && !s.w;
    if (want && !holding) { await touch('touchStart', 520, 1100); holding = true; }
    if (!want && holding) { await touch('touchEnd'); holding = false; }
    await page.waitForTimeout(22); continue;
  }
  if (holding && s.st !== 'fight') { await touch('touchEnd'); holding = false; }
  await page.waitForTimeout(26);
}
console.log('frames', frame, log.filter(l => /CARD/.test(l)).length + ' catches/cards');
fs.writeFileSync(outDir + '/log.txt', log.join('\n'));
await browser.close();
