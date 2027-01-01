// Records a smooth gameplay clip: steps the game at a fixed 30 fps, plays it with an in-page
// bot that chases the chunks, and saves one JPEG per frame for ffmpeg.
// node test/record.mjs [seconds] [outdir] [fps]
import fs from 'node:fs';
const { chromium } = await import('playwright-core');
const secs = Number(process.argv[2] || 18);
const dir = process.argv[3] || '/tmp/frames';
const fps = Number(process.argv[4] || 30);
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.sambal && window.sambal.raf);
await page.waitForTimeout(300);
await page.evaluate(() => {
  window.sambal.manual = true;
  window.bot = { px: 360, py: 790, idx: 0, down: false, pending: -1, waitServe: -1, overAt: -1, t: 0 };
});
const N = Math.round(secs * fps);
const dt = 1 / 30;
let last = null;
for (let f = 0; f < N; f++) {
  last = await page.evaluate((dt) => {
    const a = window.sambal, b = window.bot;
    b.t += dt;
    if (a.state === 'over') {
      if (b.down) { a.pointerUp(); b.down = false; }
      if (b.overAt < 0) b.overAt = b.t + 1.4;
      if (b.t > b.overAt) { b.overAt = -1; a.pointerDown(360, 400); a.pointerUp(); }
    } else if (a.sim.phase === 'order') {
      const s = a.sim, o = s.order, g = s.meter();
      if (b.pending < 0 && b.waitServe < 0 && g >= o.center - 0.05) b.pending = 0.1;
      if (b.pending >= 0) {
        b.pending -= dt;
        if (b.pending <= 0) { b.pending = -1; if (b.down) { a.pointerUp(); b.down = false; } b.waitServe = 0.1; }
      } else if (b.waitServe >= 0) {
        b.waitServe -= dt;
        if (b.waitServe <= 0) { b.waitServe = -1; a.pointerDown(360, 1164); a.pointerUp(); }
      } else if (s.chunks.length) {
        const c = s.chunks[b.idx % s.chunks.length];
        const tx = 360 + c.x, ty = 790 + c.y;
        const dx = tx - b.px, dy = ty - b.py, d = Math.hypot(dx, dy);
        if (d < 5) b.idx++;
        else { const st = Math.min(d, 760 * dt); b.px += dx / d * st; b.py += dy / d * st; }
        const dd = Math.hypot(b.px - 360, b.py - 790);
        if (dd > 208) { b.px = 360 + (b.px - 360) / dd * 208; b.py = 790 + (b.py - 790) / dd * 208; }
        if (!b.down) { a.pointerDown(b.px, b.py); b.down = true; } else a.pointerMove(b.px, b.py);
      }
    } else if (b.down) { a.pointerUp(); b.down = false; }
    a.tick(dt); a.render(a.t);
    return { score: a.sim.score, place: a.sim.placeIdx, served: a.sim.served, state: a.state };
  }, dt);
  await page.screenshot({ path: dir + '/f' + String(f).padStart(5, '0') + '.jpg', type: 'jpeg', quality: 82 });
}
console.log('frames', N, 'end', JSON.stringify(last), 'errors', JSON.stringify(errors));
await browser.close();
