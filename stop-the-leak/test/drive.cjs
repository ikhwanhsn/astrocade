// Shared browser driver for the checks in this folder.
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
async function open(opts) {
  opts = opts || {};
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: opts.locale || 'en-US' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/' + (opts.query || ''), { waitUntil: 'load' });
  const cdp = await ctx.newCDPSession(p);
  await p.waitForTimeout(900);
  return { b, p, errs, cdp };
}
module.exports = { open };
