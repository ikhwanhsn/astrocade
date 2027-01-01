// Measures render cost and loop rate in Chrome (software renderer on this cloud machine).
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
await page.goto('http://127.0.0.1:4173/');
await page.waitForFunction(() => window.sambal && window.sambal.raf);
await page.waitForTimeout(500);
const res = await page.evaluate(() => new Promise((resolve) => {
  const a = window.sambal; a.manual = true;
  // grind state for a busy frame
  a.drag = true; a.pestle.speed = 800;
  for (let i = 0; i < 2000; i++) { const ch = a.sim.chunks[i % Math.max(1, a.sim.chunks.length)]; if (ch) { a.pestle.tx = 360 + ch.x; a.pestle.ty = 790 + ch.y; } a.tick(1 / 60); if (a.sim.phase !== 'order') break; }
  const t0 = performance.now();
  for (let i = 0; i < 300; i++) a.render(a.t + i * 0.016);
  const render = (performance.now() - t0) / 300;
  let frames = 0; const t1 = performance.now();
  return new Promise((r2) => {
    const f = () => { frames++; if (performance.now() - t1 < 3000) requestAnimationFrame(f); else {
      const raw = document.getElementById('game').toDataURL('image/png').length;
      resolve({ renderMs: +render.toFixed(2), fps: +(frames / 3).toFixed(1), canvasPngChars: raw, canv: [document.getElementById('game').width, document.getElementById('game').height], calls: window.stubCalls.map((c) => c[0]) });
    } };
    requestAnimationFrame(f);
  });
}));
const files = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ n: r.name.split('/').pop(), kb: Math.round(r.transferSize / 102.4) / 10 })));
console.log(JSON.stringify({ res, files, errors }, null, 1));
await browser.close();
