// Records a real-time bot visit as a video. node test/record.mjs <out folder> <seconds> [skill] [store]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [, , out = '/tmp/rec', secArg = '60', skill = 'casual', storeArg = '0'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US', recordVideo: { dir: out, size: { width: 720, height: 1280 } } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.trolley && window.trolley.state !== 'load');
await page.addScriptTag({ type: 'module', content: `
  import { makeBrain } from '/test/brain.mjs';
  const a = window.trolley;
  a.data.seen = true;
  a.enter(${Number(storeArg)});
  const brain = makeBrain('${skill}');
  let wait = 0, last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (a.state === 'play') {
      if (a.sim && a.sim.state === 'play') {
        const inp = brain(a.sim, dt);
        a.input.active = true; a.input.x0 = 360; a.input.y0 = 640; a.input.x = 360 + inp.steer * 92; a.input.y = 640 - inp.thr * 84;
      }
      wait = 0;
    } else if (a.state === 'cleared') {
      wait += dt;
      if (wait > 1.1) { wait = 0; const b = document.querySelector('.pick') || document.querySelector('[data-act=next]'); if (b) b.click(); }
    } else if (a.state === 'tipped') {
      wait += dt;
      if (wait > 1.3) { wait = 0; const b = document.querySelector('[data-act=again]'); if (b) b.click(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
` });
await page.waitForTimeout(Number(secArg) * 1000);
const st = await page.evaluate(() => ({ n: window.trolley.n, state: window.trolley.state, best: window.trolley.data.best, streak: window.trolley.lastStreak }));
console.log('end state', JSON.stringify(st), 'errors', errors);
const vid = page.video();
await ctx.close(); await browser.close();
const webm = await vid.path();
const mp4 = path.join(out, 'gameplay.mp4');
execFileSync('ffmpeg', ['-y', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart', mp4], { stdio: 'ignore' });
console.log('saved', mp4, fs.statSync(mp4).size);
