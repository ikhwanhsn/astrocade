// Records a real-time bot visit as a video (screen frames at 6 a second, joined with ffmpeg).
// node test/record.mjs <out folder> <seconds> [skill]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [, , out = '/tmp/rec', secArg = '60', skill = 'casual'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const frames = path.join(out, 'frames');
fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.popgame && window.popgame.state !== 'load');
await page.addScriptTag({ type: 'module', content: `
  import { makeBrain, snapshot, SKILLS } from '/test/brain.mjs';
  const a = window.popgame; const sk = SKILLS['${skill}'];
  const brain = makeBrain('${skill}', 99);
  const hist = [];
  let t = 0, last = performance.now(), wait = 0;
  a.progress.data.seen = true;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (a.state === 'play') {
      if (a.sim.phase === 'play') {
        hist.push({ t, snap: snapshot(a.sim) });
        while (hist.length > 2 && hist[1].t <= t - sk.delay) hist.shift();
        const out = brain(hist[0].snap, dt);
        a.input.pid = out.down ? 1 : null; a.input.x = out.x; a.input.y = out.y;
      } else { a.input.pid = null; hist.length = 0; }
      wait = 0;
    } else if (a.state === 'over') {
      wait += dt; a.input.pid = null;
      if (wait > 2.2) { wait = 0; const b = document.querySelector('[data-act=again]'); if (b) b.click(); hist.length = 0; }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
` });
const secs = Number(secArg), fps = 6;
const until = Date.now() + secs * 1000;
let i = 0;
while (Date.now() < until) {
  const t0 = Date.now();
  await page.screenshot({ path: path.join(frames, 'f' + String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 82 });
  i++;
  const rest = 1000 / fps - (Date.now() - t0);
  if (rest > 0) await page.waitForTimeout(rest);
}
const st = await page.evaluate(() => ({ state: window.popgame.state, best: window.popgame.data.best, cleared: window.popgame.data.cleared }));
console.log('end state', JSON.stringify(st), 'frames', i, 'errors', errors);
await browser.close();
const mp4 = path.join(out, 'gameplay.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frames, 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '25', '-movflags', '+faststart', mp4], { stdio: 'ignore' });
console.log('saved', mp4, fs.statSync(mp4).size);
