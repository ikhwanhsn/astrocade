// LONG=1 node test/long.mjs [seconds] : a first-time newcomer (simulated judgement, real finger) plays with touch.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const url = process.env.URL || 'http://127.0.0.1:4173/';
const shots = process.env.SHOTS || '';
const LOG = process.env.LOG || '';
const LIMIT = Number(process.argv[2] || 600);
const browser = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const bad = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) bad.push(m.text()); });
page.on('pageerror', (e) => bad.push(e.stack || String(e)));
const cdp = await ctx.newCDPSession(page);
let down = false;
const touch = (type, x, y) => { if (type === 'touchEnd' && !down) return null; if (type === 'touchStart' && down) type = 'touchMove'; down = type !== 'touchEnd'; return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); };
const rect = async (sel) => page.locator(sel).first().boundingBox();
const tapAct = async (act) => { const r = await rect('[data-act="' + act + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(30); await touch('touchEnd'); };
const tapTube = async (id) => { const r = await rect('[data-tube="' + id + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(40); await touch('touchEnd'); };
const stir = async (maxMs) => {
  const end = Date.now() + maxMs; let i = 0;
  await touch('touchStart', 360, 796);
  while (Date.now() < end) {
    const a = i * 0.42, r = 40 + 115 * (0.5 + 0.5 * Math.sin(i * 0.19));
    await touch('touchMove', 360 + Math.cos(a) * r, 796 + Math.sin(a) * r); i++;
    if (i % 6 === 0) { const done = await page.evaluate(() => { const y = window.yeti; const m = y.currentMatch(); return !m.empty && m.match >= 0.968; }); if (done) break; }
    await page.waitForTimeout(10);
  }
  await touch('touchEnd');
};
const shot = async (n) => shots && page.screenshot({ path: shots + '/' + n + '.png' });
await page.goto(url);
await page.waitForFunction(() => window.yeti && window.yeti.state === 'play', null, { timeout: 30000 });
const t0 = Date.now();
const timeline = [];
let shotsTaken = new Set(['0']);
let retries = 0;
await shot('long-00-start');
while (Date.now() - t0 < LIMIT * 1000) {
  const info = await page.evaluate(() => { const y = window.yeti; if (!y.wish) return null; return { state: y.state, stage: y.stage.index, wish: y.wish.wishIndex, name: y.wish.name, recipe: y.wish.recipe, sparkle: y.wish.sparkle, blind: y.wish.blind, timer: y.wish.timer, daily: y.inDaily, t: y.playT, seed: y.save.wish }; });
  if (!info) { await page.waitForTimeout(100); continue; }
  if (info.state === 'reveal') { await tapAct('next'); await page.waitForTimeout(200); continue; }
  if (info.state !== 'play') { await page.waitForTimeout(120); continue; }
  const t = (Date.now() - t0) / 1000;
  // newcomer judgement: sometimes one tap off
  const rec = { ...info.recipe };
  const wrong = Math.random() < 0.1;
  if (wrong) { const ids = Object.keys(rec).filter((k) => rec[k] > 0); const k = ids[Math.floor(Math.random() * ids.length)]; rec[k] = rec[k] + 1; }
  for (const id of ['red', 'yellow', 'blue', 'white', 'black']) {
    const n = Math.max(0, Math.round(rec[id] || 0));
    for (let i = 0; i < n; i++) { await tapTube(id); await page.waitForTimeout(25); }
  }
  if (info.sparkle) { await tapTube('sparkle'); }
  await page.waitForTimeout(520);
  if (!shotsTaken.has('blobs-' + info.stage) && info.wish === 0) { shotsTaken.add('blobs-' + info.stage); await shot('long-s' + info.stage + '-blobs'); }
  await stir(4500);
  let m = await page.evaluate(() => window.yeti.currentMatch().match);
  if (m < 0.88 && !info.blind) {
    // realise it looks off, dump and go again with the right recipe
    await tapAct('reset'); await page.waitForTimeout(250); retries++;
    const r2 = info.recipe;
    for (const id of ['red', 'yellow', 'blue', 'white', 'black']) for (let i = 0; i < Math.round(r2[id] || 0); i++) { await tapTube(id); await page.waitForTimeout(25); }
    if (info.sparkle) await tapTube('sparkle');
    await page.waitForTimeout(520); await stir(4500);
    m = await page.evaluate(() => window.yeti.currentMatch().match);
  }
  if (info.stage === 0 && info.wish === 0) await shot('long-01-stirred');
  await tapAct('splash');
  await page.waitForFunction(() => window.yeti.state === 'reveal' || window.yeti.state === 'play', null, { timeout: 8000 });
  const rv = await page.evaluate(() => ({ state: window.yeti.state, stars: window.yeti.reveal && window.yeti.reveal.stars, match: window.yeti.reveal && window.yeti.reveal.match, pts: window.yeti.reveal && window.yeti.reveal.points, verdict: window.yeti.reveal && window.yeti.reveal.verdict }));
  timeline.push({ t: Math.round(t), stage: info.stage, wish: info.wish + 1, name: info.name, blind: info.blind, timer: info.timer, sparkle: info.sparkle, wrong, stars: rv.stars, match: Math.round(rv.match * 100), pts: rv.pts, verdict: rv.verdict, retried: false });
  if (!shotsTaken.has('s' + info.stage) && info.stage >= 1) { shotsTaken.add('s' + info.stage); await page.waitForTimeout(700); await shot('long-s' + info.stage + '-reveal'); }
  await page.waitForTimeout(650);
  await tapAct('next');
  await page.waitForTimeout(120);
  console.log(timeline[timeline.length - 1].t + 's', 'S' + info.stage, info.name, '#' + (info.wish + 1), '★' + rv.stars, Math.round(rv.match * 100) + '%', wrong ? 'wrong' : '', info.blind ? 'blind' : '', info.timer ? 'timer' : '', info.sparkle ? 'sparkle' : '');
}
const summary = { seconds: LIMIT, wishes: timeline.length, retries, score: await page.evaluate(() => window.yeti.save.score), stage: await page.evaluate(() => window.yeti.save.stage), errors: bad.slice(0, 5), timeline };
if (LOG) fs.writeFileSync(LOG, JSON.stringify(summary, null, 1) + '\n');
console.log('SUMMARY', JSON.stringify({ seconds: LIMIT, wishes: timeline.length, retries, score: summary.score, stage: summary.stage, errors: bad.length }));
await browser.close();
