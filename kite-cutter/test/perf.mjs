// Rough performance numbers in the test browser: script time per frame, real fps, and draw ops.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/');
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(500);
const res = await page.evaluate(async () => {
  const app = window.kite;
  // count canvas draw calls in one frame
  let calls = 0;
  const proto = CanvasRenderingContext2D.prototype;
  for (const name of ['fill', 'stroke', 'fillRect', 'fillText', 'strokeText', 'drawImage', 'fillText']) {
    const orig = proto[name];
    proto[name] = function () { calls++; return orig.apply(this, arguments); };
  }
  let frames = 0;
  const t0 = performance.now();
  await new Promise((r) => {
    const loop = () => {
      frames++;
      if (performance.now() - t0 < 3000) requestAnimationFrame(loop); else r();
    };
    requestAnimationFrame(loop);
  });
  const fps = frames / ((performance.now() - t0) / 1000);
  const opsPerFrame = calls / frames;
  app.manual = true;
  const t1 = performance.now();
  for (let i = 0; i < 240; i++) { app.tick(1 / 60); app.render(); }
  const perFrameMs = (performance.now() - t1) / 240;
  return { fps, opsPerFrame, perFrameMs, place: app.sim.placeIdx, foes: app.sim.foes.length };
});
console.log(JSON.stringify(res));
await browser.close();
