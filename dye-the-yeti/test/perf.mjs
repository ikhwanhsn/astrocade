// node test/perf.mjs : page weight and frame rate on this machine (no GPU on the cloud box).
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true })).newPage();
const sizes = {};
page.on('response', async (r) => { try { const b = await r.body(); sizes[new URL(r.url()).pathname] = b.length; } catch (e) {} });
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.yeti && window.yeti.state === 'play');
await page.waitForTimeout(1200);
const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); let worst = 0, last = t0; const tick = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(tick); else res({ fps: n / ((t - t0) / 1000), worst }); }; requestAnimationFrame(tick); }));
const total = Object.values(sizes).reduce((a, b) => a + b, 0);
console.log(JSON.stringify({ files: sizes, totalBytes: total, fps }, null, 1));
await browser.close();
