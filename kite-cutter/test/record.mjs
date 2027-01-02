// Records a gameplay clip: steps the game at a fixed 30 fps with an in-page bot and saves one JPEG
// per frame for ffmpeg.  node test/record.mjs [seconds] [outdir]
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const secs = Number(process.argv[2] || 30);
const dir = process.argv[3] || '/tmp/frames';
const fps = 30;
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/local/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/');
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(400);
await page.evaluate(() => {
  const app = window.kite;
  app.manual = true;
  app.sfx.setOn(false);
  window.bot = { hist: [], t: 0, drag: null, deadAt: -1 };
  window.botStep = function (dt) {
    const b = window.bot;
    const sim = app.sim;
    const k = sim.kite;
    b.t += dt;
    if (app.state === 'result') {
      if (b.drag) { sim.pointerUp(); b.drag = null; }
      if (b.deadAt < 0) b.deadAt = b.t + 1.3;
      if (b.t > b.deadAt) { b.deadAt = -1; b.hist = []; app.pressBtn({ id: 'restart' }); }
      return;
    }
    b.hist.push({ t: b.t, px: k.x, py: k.y, foes: sim.foes.filter((f) => !f.dead && !f.falling).map((f) => ({ x: f.x, y: f.y, kind: f.kind, r: f.r, diving: !!f.diving })) });
    let mem = b.hist[0];
    for (let i = b.hist.length - 1; i >= 0; i--) if (b.hist[i].t <= b.t - 0.3) { mem = b.hist[i]; break; }
    let dangerX = 0, dangerY = 0;
    for (const f of mem.foes) {
      if (f.kind !== 'hunter' && f.kind !== 'boss') continue;
      const fd = Math.hypot(mem.px - f.x, mem.py - f.y);
      if (f.diving && fd < 520) {
        let ex = (mem.px - f.x) / (fd || 1), ey = (mem.py - f.y) / (fd || 1);
        if (mem.px < 164) ex = Math.abs(ex) + 0.6;
        if (mem.px > 556) ex = -Math.abs(ex) - 0.6;
        dangerX += ex * 1100; dangerY += ey * 600;
      }
      if (fd < 150) { dangerX += ((mem.px - f.x) / (fd || 1)) * 900; dangerY += ((mem.py - f.y) / (fd || 1)) * 500; }
    }
    let best = null, bestD = 1e9;
    for (const f of mem.foes) {
      const sharp = f.kind === 'hunter' || f.kind === 'boss';
      if (sharp && (f.diving || f.y < 242)) continue;
      const adx = f.x - 360, ady = f.y - 1152;
      const ad = Math.hypot(adx, ady) || 1;
      const gap = 120 + f.r * 0.5;
      const hx = Math.min(650, Math.max(70, f.x + (adx / ad) * gap));
      const hy = Math.max(124, f.y + (ady / ad) * gap);
      const d = Math.hypot(hx - mem.px, hy - mem.py);
      if (d < bestD) { bestD = d; best = { x: hx, y: hy }; }
    }
    let tx = k.tx, ty = k.ty;
    if (Math.abs(dangerX) + Math.abs(dangerY) > 60) { tx = k.tx + dangerX * 1.2; ty = k.ty + dangerY * 1.2; }
    else if (best) { tx += (best.x - tx) * Math.min(1, dt * 7); ty += (best.y - ty) * Math.min(1, dt * 7); }
    if (!b.drag) { sim.pointerDown(k.tx, k.ty); b.drag = { px: sim.drag.px, py: sim.drag.py, kx: sim.drag.kx, ky: sim.drag.ky }; }
    const curX = b.drag.px + (k.tx - b.drag.kx) / 1.3;
    const curY = b.drag.py + (k.ty - b.drag.ky) / 1.3;
    let fx = b.drag.px + (tx - b.drag.kx) / 1.3;
    let fy = b.drag.py + (ty - b.drag.ky) / 1.3;
    const ddx = fx - curX, ddy = fy - curY;
    const dd = Math.hypot(ddx, ddy);
    const step = Math.min(dd, 760 * dt);
    if (dd > 0.01) { fx = curX + (ddx / dd) * step; fy = curY + (ddy / dd) * step; }
    sim.pointerMove(fx, fy);
    if (b.hist.length > 200) b.hist.splice(0, 100);
  };
});

const N = Math.round(secs * fps);
const dt = 1 / fps;
let last = null;
for (let f = 0; f < N; f++) {
  last = await page.evaluate((dt) => {
    const app = window.kite;
    app.tick(dt);
    if (app.state === 'play' || app.state === 'result') window.botStep(dt);
    app.render();
    return { state: app.state, score: app.sim.score, place: app.sim.placeIdx, cuts: app.sim.cuts };
  }, dt);
  await page.screenshot({ path: dir + '/f' + String(f).padStart(5, '0') + '.jpg', type: 'jpeg', quality: 85 });
}
console.log('frames', N, 'end', JSON.stringify(last), 'errors', JSON.stringify(errors));
await browser.close();
