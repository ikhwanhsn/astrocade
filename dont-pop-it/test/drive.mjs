// Opens the game in Chrome at 720 by 1280 with touch, with its clock switched off so runs are repeatable.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
export async function open({ out = '/tmp', query = '', locale = 'en-US', save = null, manual = true, url = 'http://127.0.0.1:4173/' } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem('stub-save')) localStorage.setItem('stub-save', JSON.stringify(s)); }, save);
  if (manual) await page.addInitScript(() => { window.realRaf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (f) => (n++ < 4 ? window.realRaf(f) : 0); });
  await page.goto(url + query);
  await page.waitForFunction(() => window.popgame && window.popgame.state !== 'load', null, { timeout: 20000 });
  await page.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(page);
  return {
    page, ctx, browser, errors, cdp,
    step: (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.popgame; for (let i = 0; i < n; i++) a.tick(dt); return a.state; }, [n, dt]),
    shot: async (name) => { await page.waitForTimeout(240); await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88 }); },
    touch: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }),
    tap: async (s) => { const l = page.locator(s).first(); await l.waitFor(); await page.waitForTimeout(360); const r = await l.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); },
    calls: (n) => page.evaluate((n) => window.stubCalls.filter((c) => c[0] === n), n),
    state: () => page.evaluate(() => {
      const a = window.popgame; const sim = a.sim;
      return {
        state: a.state, simPhase: sim && sim.phase, p: sim && sim.p, blow: sim && sim.blow, r: sim && sim.radius,
        bx: sim && sim.bx, by: sim && sim.by, score: sim && sim.score, hearts: sim && sim.hearts,
        done: sim && sim.done, goal: sim && sim.goal, d: sim && sim.metres, items: sim && sim.items.length,
        haz: sim && sim.hazards.length, invuln: sim && sim.invuln, data: JSON.parse(JSON.stringify(a.data)),
      };
    }),
  };
}
