// Frame rate in headless Chromium on this cloud machine (no GPU), plus the download size of the game files.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const root = path.resolve(new URL('..', import.meta.url).pathname);
let raw = 0, gz = 0; const files = [];
function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== 'test') walk(p); } else { const b = fs.readFileSync(p); raw += b.length; gz += zlib.gzipSync(b).length; files.push([path.relative(root, p), b.length]); } } }
walk(root);
console.log('download size bytes', raw, 'gzipped', gz);
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true })).newPage();
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.chewgame && window.chewgame.state !== 'load');
await page.evaluate(() => { window.chewgame.startRun(); });
const res = await page.evaluate(() => new Promise((resolve) => {
  const a = window.chewgame; let n = 0, t0 = performance.now(), worst = 0, last = t0;
  function f(now) {
    const d = now - last; last = now; if (n > 5) worst = Math.max(worst, d); n++; a.tick(0.016); a.draw();
    if (now - t0 < 4000) requestAnimationFrame(f); else resolve({ frames: n, ms: now - t0, fps: n / ((now - t0) / 1000), worst });
  }
  requestAnimationFrame(f);
}));
console.log('fps', res.fps.toFixed(1), 'frames', res.frames, 'worst frame ms', res.worst.toFixed(1), 'hardware: cloud CPU, headless Chromium, software raster (no GPU)');
await browser.close();
