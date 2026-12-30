// node test/record.mjs [framesdir] : records a 30 s newcomer run as jpeg frames (for making a gameplay clip).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const dir = process.argv[2] || '/tmp/frames';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
let down = false;
const touch = (type, x, y) => { if (type === 'touchEnd' && !down) return null; if (type === 'touchStart' && down) type = 'touchMove'; down = type !== 'touchEnd'; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); };
const rect = async (sel) => page.locator(sel).first().boundingBox();
const tapAct = async (act) => { const r = await rect('[data-act="' + act + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(30); await touch('touchEnd'); };
const tapTube = async (id) => { const r = await rect('[data-tube="' + id + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(40); await touch('touchEnd'); };
let n = 0, recording = true;
const grab = async () => { if (!recording) return; await page.screenshot({ path: dir + '/f' + String(n++).padStart(4, '0') + '.jpg', type: 'jpeg', quality: 80 }); };
const loop = (async () => { while (recording) { await grab(); await page.waitForTimeout(65); } })();
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.yeti && window.yeti.state === 'play');
await page.waitForTimeout(600);
const wish = async (idle) => {
  await page.waitForTimeout(idle);
  const rec = await page.evaluate(() => window.yeti.wish.recipe);
  for (const id of ['red', 'yellow', 'blue']) for (let i = 0; i < Math.round(rec[id] || 0); i++) { await tapTube(id); await page.waitForTimeout(180); }
  await page.waitForTimeout(500);
  let i = 0;
  await touch('touchStart', 360, 796);
  const end = Date.now() + 4200;
  while (Date.now() < end) {
    const a = i * 0.42, r = 40 + 115 * (0.5 + 0.5 * Math.sin(i * 0.19));
    await touch('touchMove', 360 + Math.cos(a) * r, 796 + Math.sin(a) * r); i++;
    if (i % 8 === 0 && await page.evaluate(() => window.yeti.currentMatch().match >= 0.96)) break;
    await page.waitForTimeout(18);
  }
  await touch('touchEnd'); await page.waitForTimeout(250);
  await tapAct('splash');
  await page.waitForFunction(() => window.yeti.state === 'reveal');
  await page.waitForTimeout(2300);
  await tapAct('next');
  await page.waitForTimeout(500);
};
await wish(1200);
await wish(400);
recording = false; await loop;
console.log('frames', n);
await browser.close();
