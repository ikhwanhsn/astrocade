// Opens the served game in Chrome, by touch, with the clock stepped by hand: a machine without a graphics card draws too slowly to play in real time.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
export const errors = [];
export const launch = () => chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
export async function visit(browser, { locale = 'en-US', out = 'shots', url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); page.setDefaultTimeout(15000);
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.stack));
  const g = {
    page,
    open: async (q = '') => { await page.goto(url + q); await page.waitForFunction(() => window.baby && window.baby.raf, null, { polling: 100 }); await page.waitForTimeout(300); await page.evaluate(() => { const a = window.baby; cancelAnimationFrame(a.raf); a.frame = () => {}; a.auto = false; }); },
    // n steps, drawing only the last one
    step: (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.baby; a.stage.quiet = true; for (let i = 0; i < n - 1; i++) a.tick(dt); a.stage.quiet = false; a.tick(dt); return a.state; }, [n, dt]),
    shot: async (name) => { await page.waitForTimeout(260); await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88 }); },
    state: () => page.evaluate(() => { const { sim, state, data, n, outcome } = window.baby; const b = sim.baby; return { state, n, t: sim.t, x: b.x, z: b.z, S: sim.S, wake: sim.wake, spins: sim.spins, spin: !!b.spin, toy: sim.toy, got: sim.got / sim.need, stage: sim.stage, money: sim.money, smashed: sim.smashed, offer: outcome && outcome.offer, data: JSON.parse(JSON.stringify(data)) }; }),
    touch: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), tap: async (s) => { const l = page.locator(s).first(); await l.waitFor(); await page.waitForTimeout(450); const r = await l.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }, calls: (n) => page.evaluate((n) => window.stubCalls.filter((c) => c[0] === n), n),
  };
  return g;
}
