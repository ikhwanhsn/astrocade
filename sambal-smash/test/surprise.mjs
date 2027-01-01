// Captures the surprise (extra ingredient drop) and a Juragan big order.
import fs from 'node:fs';
const { chromium } = await import('playwright-core');
const out = process.argv[2] || '/tmp/shots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.sambal && window.sambal.raf);
await page.waitForTimeout(300);
await page.evaluate(() => { window.sambal.manual = true; });
// force a drop on the first order and grind a bit
await page.evaluate(() => {
  const a = window.sambal, s = a.sim;
  s.order.drop = { at: 0.4, kind: 'tomat' }; s.dropDone = false;
  a.drag = true;
  for (let i = 0; i < 26; i++) {
    const ch = s.chunks[i % s.chunks.length];
    a.pestle.x = 360 + ch.x; a.pestle.y = 790 + ch.y; a.pestle.speed = 700;
    a.tick(1 / 60);
  }
  a.render(a.t);
});
await page.waitForTimeout(150);
await page.screenshot({ path: out + '/14-surprise-drop.png' });
// jump to a boss order (place 1, order 4) and show the Juragan
await page.evaluate(() => {
  const a = window.sambal;
  a.sim.startPlace(1, 0);
  a.sim.orderIdx = 4; a.sim.beginOrder(); a.syncOrderView();
  a.sim.orderTime = 0.2;
  for (let i = 0; i < 30; i++) a.tick(1 / 60);
  a.render(a.t);
});
await page.waitForTimeout(150);
await page.screenshot({ path: out + '/15-big-order.png' });
// place clear at the night market
await page.evaluate(() => {
  const a = window.sambal;
  a.sim.startPlace(3, 0);
  a.sim.orderIdx = 4; a.sim.beginOrder(); a.syncOrderView();
  a.sim.phase = 'serving'; a.sim.timer = 0.001; a.sim.result = { good: true, servedBoss: true };
  for (let i = 0; i < 40; i++) a.tick(1 / 60);
  a.render(a.t);
});
await page.waitForTimeout(150);
await page.screenshot({ path: out + '/16-placeclear-nightmarket.png' });
console.log('ok', JSON.stringify(errors));
await browser.close();
