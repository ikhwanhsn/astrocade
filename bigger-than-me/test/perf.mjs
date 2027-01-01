import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport:{width:720,height:1280}, hasTouch:true, locale:'en-US' });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/?cam=denied');
await page.waitForFunction(() => window.bigm && window.bigm.game && !document.getElementById('wait').className);
const r = await page.evaluate(() => new Promise((res) => {
  let n = 0; const t0 = performance.now(); let worst = 0, last = t0;
  const tick = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < 6000) requestAnimationFrame(tick); else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), worstMs: +worst.toFixed(1), canvas: document.getElementById('view').width + 'x' + document.getElementById('view').height }); };
  requestAnimationFrame(tick);
}));
console.log(JSON.stringify(r));
await browser.close();
