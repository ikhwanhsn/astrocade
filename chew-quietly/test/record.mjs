// Records a real-time bot visit as a video: screen frames at 6 a second, joined with ffmpeg.
// node test/record.mjs <out folder> <seconds> [skill]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [, , out = '/tmp/rec', secArg = '55', skill = 'casual'] = process.argv;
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
await page.waitForFunction(() => window.chewgame && window.chewgame.state !== 'load');
await page.addScriptTag({ type: 'module', content: `
  import { SKILLS } from '/test/brain.mjs';
  const a = window.chewgame; const sk = SKILLS['${skill}'];
  let rnd = 99; const rand = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
  const hist = []; let last = performance.now(), slipT = 0, chewing = false;
  a.startRun();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (a.state === 'play') {
      const sim = a.sim;
      const snap = sim.snapshot();
      hist.push({ t: sim.runTime, snap });
      while (hist.length > 2 && hist[1].t <= sim.runTime - sk.delay) hist.shift();
      const old = hist[0].snap;
      let want = false;
      if (old.phase === 'play') {
        if (slipT > 0) { slipT -= dt; want = true; }
        else if (old.eyesOn) { if (rand() < sk.slip * dt) { slipT = sk.slipFor * (0.6 + rand() * 0.8); want = true; } }
        else want = true;
      }
      if (want !== chewing) { sim.setChewing(want); chewing = want; }
    } else if (a.state === 'pick') {
      const ch = a.choices || []; let pick = ch[0];
      for (const id of sk.upg) { const c = ch.find((x) => x.id === id); if (c) { pick = c; break; } }
      if (pick) a.action('pick', { getAttribute: () => pick.id });
      hist.length = 0; chewing = false;
    } else if (a.state === 'over') {
      // wait a breath so the result screen is visible, then go again
      if (!window._overAt) window._overAt = now;
      if (now - window._overAt > 1300) { window._overAt = 0; a.startRun(); hist.length = 0; chewing = false; }
    } else if (a.state === 'title') {
      if (!window._titleAt) window._titleAt = now;
      if (now - window._titleAt > 900) { window._titleAt = 0; a.startRun(); }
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
  await page.screenshot({ path: path.join(frames, 'f' + String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 85 });
  i++;
  const rest = 1000 / fps - (Date.now() - t0);
  if (rest > 0) await page.waitForTimeout(rest);
}
await browser.close();
const mp4 = path.join(out, 'gameplay.mp4');
execFileSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(frames, 'f%04d.jpg'), '-vf', 'scale=360:640', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', mp4], { stdio: 'ignore' });
console.log('recorded', i, 'frames ->', mp4, 'errors', JSON.stringify(errors));
