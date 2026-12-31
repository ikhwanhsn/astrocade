// Opens the game in Chrome at 720 by 1280 with touch, with its own clock switched off so runs are repeatable.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
export async function open({ out = '/tmp', query = '', locale = 'en-US', save = null, manual = true, url = 'http://127.0.0.1:4173/' } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }); const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem('stub-save')) localStorage.setItem('stub-save', JSON.stringify(s)); }, save); if (manual) await page.addInitScript(() => { window.realRaf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (f) => (n++ < 4 ? window.realRaf(f) : 0); });
  await page.goto(url + query); await page.waitForFunction(() => window.grandpa && window.grandpa.state !== 'load'); await page.waitForTimeout(500); const cdp = await ctx.newCDPSession(page);
  return {
    page, ctx, browser, errors, cdp,
    step: (n, dt = 1 / 60) => page.evaluate(([n, dt]) => { const a = window.grandpa; for (let i = 0; i < n; i++) a.tick(dt); return a.state; }, [n, dt]),
    shot: async (name) => { await page.waitForTimeout(260); await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88 }); },
    touch: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }),
    tap: async (s) => { const l = page.locator(s).first(); await l.waitFor(); await page.waitForTimeout(420); const r = await l.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); },
    calls: (n) => page.evaluate((n) => window.stubCalls.filter((c) => c[0] === n), n), state: () => page.evaluate(() => { const { sim, state, data, n, run } = window.grandpa; return { state, n, t: sim.t, y: sim.body.y, x: sim.body.x, stuck: sim.stuck && sim.stuck.kind, points: sim.points, run, foam: sim.foam.y, cram: !!sim.cram, data: JSON.parse(JSON.stringify(data)) }; }),
  };
}
