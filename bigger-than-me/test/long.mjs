// node test/long.mjs : a first-time visitor plays by touch for ten minutes against the stub host.
// It plays with about 0.3 s of reaction delay and logs every new thing that happens.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const url = process.env.URL || 'http://127.0.0.1:4173/';
const seconds = Number(process.env.SECS || 600);
const shots = process.env.SHOTS || '';
const outLog = process.env.LOG || '';
const query = process.env.QUERY || '?cam=granted';
const skill = process.env.SKILL || 'newcomer';
const SK = {
  clumsy:   { delay: 420, power: 0.4, limit: 0.5, runRelease: 0.6 },
  newcomer: { delay: 300, power: 0.62, limit: 0.6, runRelease: 0.92 },
  casual:   { delay: 270, power: 0.75, limit: 0.66, runRelease: 1.0 },
  good:     { delay: 210, power: 0.88, limit: 0.72, runRelease: 1.0 },
}[skill];

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const bad = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|willReadFrequently/.test(m.text())) bad.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => bad.push(e.stack || String(e)));
await page.goto(url + query);
await page.waitForFunction(() => window.bigm && window.bigm.game && !document.getElementById('wait').className, null, { timeout: 30000 });
const cdp = await ctx.newCDPSession(page);
let down = false, downAt = 0;
const touch = (type, x, y) => {
  if (type === 'touchEnd' && !down) return Promise.resolve();
  if (type === 'touchStart' && down) type = 'touchMove';
  down = type !== 'touchEnd';
  if (type === 'touchStart') downAt = Date.now();
  return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
};
const lines = [];
const log = (s) => { const line = '[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + s; lines.push(line); console.log(line); };
const t0 = Date.now();
const seen = new Set();
const noteOnce = (key, text) => { if (seen.has(key)) return; seen.add(key); log('NEW ' + text); };

let observed = [];
let holding = false, chargeStart = 0, castPower = SK.power, phase = 'idle', lastTap = 0;
const shotAt = [3, 20, 60, 150, 300, 450, 590];
let shotIdx = 0;
let lastCatches = 0;

while ((Date.now() - t0) / 1000 < seconds) {
  const s = await page.evaluate(() => {
    const g = window.bigm.game;
    return { st: g.state, t: g.tension, r: g.inRun, w: g.warnT > 0, spot: g.spot, catches: g.p.spotCatches.reduce((a, b) => a + (b || 0), 0), album: Object.keys(g.p.album).length, coins: g.p.coins, look: window.bigm.look.name, card: document.getElementById('card').className };
  });
  if (s.look && /^Captain/.test(s.look)) noteOnce('look', 'look ' + s.look);
  observed.push({ t: Date.now(), ...s });
  while (observed.length && observed[0].t < Date.now() - SK.delay) var obs = observed.shift();
  const o = obs || s;
  const now = Date.now();
  // screenshots at chosen moments
  if (shotIdx < shotAt.length && (now - t0) / 1000 >= shotAt[shotIdx]) { if (shots) await page.screenshot({ path: shots + '/long-' + String(shotAt[shotIdx]).padStart(3, '0') + '.png' }); shotIdx++; }
  if (s.spot > 0) noteOnce('spot' + s.spot, 'spot ' + s.spot + ' (' + (await page.evaluate(() => document.getElementById('spotName').textContent)) + ')');
  if (s.album > (noteOnce.album || 0)) { noteOnce.album = s.album; log('album now ' + s.album + ' species, coins ' + s.coins); }
  if (s.catches > lastCatches) { lastCatches = s.catches; }
  // act
  if (s.st === 'caught' && s.card === 'show') {
    const sel = await page.evaluate(() => document.getElementById('btnAgain').getAttribute('data-act'));
    const b = await page.locator('#btnAgain').boundingBox();
    await page.waitForTimeout(350);
    await touch('touchStart', b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(45); await touch('touchEnd');
    await page.waitForTimeout(120);
    continue;
  }
  if (s.st === 'ready' && o.st === 'ready' && phase === 'idle' && now - lastTap > 250) {
    phase = 'charge'; chargeStart = now;
    await touch('touchStart', 360, 700);
    continue;
  }
  if (phase === 'charge' && s.st === 'charge') {
    const p = Math.max(0.1, Math.min(1, castPower));
    await touch('touchMove', 360, 700 + p * 220);
    if (now - chargeStart > 140) { await touch('touchEnd'); phase = 'idle'; }
    continue;
  }
  if (s.st === 'bite' && o.st === 'bite' && now - lastTap > 300) {
    lastTap = now;
    await touch('touchStart', 420, 760); await page.waitForTimeout(28); await touch('touchEnd');
    continue;
  }
  if (s.st === 'fight') {
    const want = o.st === 'fight' && o.t < SK.limit && !o.r && !o.w;
    if (want && !holding) { await touch('touchStart', 520, 1100); holding = true; }
    if (!want && holding) { await touch('touchEnd'); holding = false; }
    await page.waitForTimeout(22);
    continue;
  }
  if (holding && s.st !== 'fight') { await touch('touchEnd'); holding = false; }
  await page.waitForTimeout(30);
}
const fin = await page.evaluate(() => { const g = window.bigm.game; return { catches: g.p.spotCatches.reduce((a, b) => a + (b || 0), 0), spots: g.p.maxSpot + 1, album: Object.keys(g.p.album).length, coins: g.p.coins, best: g.p.bestKg, casts: g.p.casts, song: 0 }; });
log('END ' + JSON.stringify(fin));
log('console issues: ' + (bad.length ? bad.slice(0, 5).join(' | ') : 'none'));
if (outLog) fs.writeFileSync(outLog, lines.join('\n') + '\n');
await browser.close();
