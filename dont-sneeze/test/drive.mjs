// Opens the served game in Chrome, by touch, with the clock stepped by hand: a machine without a graphics card draws too slowly to play in real time.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
export const errors = [];
export const launch = () => chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
export async function visit(browser, { locale = 'en-US', out = 'shots', url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); page.setDefaultTimeout(15000);
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.stack));
  const g = {
    page,
    open: async (q = '') => { await page.goto(url + q); await page.waitForFunction(() => window.sneeze && window.sneeze.raf, null, { polling: 100 }); await page.waitForTimeout(300); await page.evaluate(() => { const a = window.sneeze; cancelAnimationFrame(a.raf); a.frame = () => {}; a.auto = false; }); },
    // n steps, drawing only the last one
    step: (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.sneeze; a.stage.quiet = true; for (let i = 0; i < n - 1; i++) a.tick(dt); a.stage.quiet = false; a.tick(dt); return a.state; }, [n, dt]),
    shot: async (name) => { await page.waitForTimeout(260); await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88 }); },
    state: () => page.evaluate(() => { const { sim, state, data, n } = window.sneeze; const h = sim.hero; return { state, n, x: h.x, z: h.z, y: h.y, aim: h.aim, breath: h.breath, holding: h.holding, hearts: sim.hearts, money: sim.money, sneezes: sim.sneezes, won: sim.won, lost: sim.lost, data: JSON.parse(JSON.stringify(data)) }; }),
    touch: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), tap: (s) => page.locator(s).first().tap(), calls: (n) => page.evaluate((n) => window.stubCalls.filter((c) => c[0] === n), n),
  };
  return g;
}
