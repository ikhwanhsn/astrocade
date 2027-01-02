// Plays Kite Cutter by real touch input in Chrome at 720x1280 and writes screenshots.
// node test/touch.mjs [outdir] [seconds]
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const out = process.argv[2] || '/tmp/shots';
const playSecs = Number(process.argv[3] || 26);
fs.mkdirSync(out, { recursive: true });
const URL = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/local/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.stack));

const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
  type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }],
});
const tap = async (x, y) => {
  await touch('touchStart', x, y);
  await page.waitForTimeout(40);
  await touch('touchEnd', x, y);
  await page.waitForTimeout(120);
};
const shot = async (name) => {
  await page.waitForTimeout(80);
  await page.screenshot({ path: out + '/' + name + '.png' });
  console.log('shot', name);
};
const result = { errors, checks: [] };
const check = (name, ok, extra) => {
  result.checks.push({ name, ok: !!ok, extra: extra === undefined ? '' : String(extra) });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : ''));
};

await page.goto(URL);
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(900);
await shot('01-start');

// ---- a first drag: does the kite follow the finger? ----
const before = await page.evaluate(() => ({ x: window.kite.sim.kite.x, y: window.kite.sim.kite.y }));
await touch('touchStart', 360, 850);
for (let i = 1; i <= 12; i++) {
  await touch('touchMove', 360 + i * 14, 850 - i * 12);
  await page.waitForTimeout(16);
}
await page.waitForTimeout(260);
const after = await page.evaluate(() => ({ x: window.kite.sim.kite.x, y: window.kite.sim.kite.y }));
check('drag moves the kite', after.x - before.x > 40 && after.y - before.y < -30, JSON.stringify({ before, after }));
await shot('02-dragging');
await touch('touchEnd', 360, 850);
await page.waitForTimeout(120);

// ---- play with a simple bot by touch ----
// the finger sits at a start point; moving it drags the kite target by 1.3x the finger delta
let finger = { x: 360, y: 850 };
await touch('touchStart', finger.x, finger.y);
let dragStart = await page.evaluate(() => ({ px: window.kite.sim.drag.px, py: window.kite.sim.drag.py, kx: window.kite.sim.drag.kx, ky: window.kite.sim.drag.ky }));
let hist = [];
let tStart = Date.now();
let lastShot = '';
let shotsDone = {};
const t0 = Date.now();
while ((Date.now() - t0) / 1000 < playSecs) {
  const st = await page.evaluate(() => {
    const a = window.kite, s = a.sim, k = s.kite;
    return {
      state: a.state, phase: s.phase, t: s.time, place: s.placeIdx, combo: s.combo, hearts: s.hearts, score: s.score, cuts: s.cuts,
      kite: { x: k.x, y: k.y, vx: k.vx, vy: k.vy, tx: k.tx, ty: k.ty, state: k.state },
      foes: s.foes.filter((f) => !f.dead && !f.falling).map((f) => ({ x: f.x, y: f.y, kind: f.kind, r: f.r, ax: f.anchorX, ay: f.anchorY, blade: f.blade, diving: !!f.diving })),
      log: a.log.slice(-6),
    };
  });
  if (st.state !== 'play') break;
  hist.push({ t: Date.now(), kx: st.kite.x, ky: st.kite.y, foes: st.foes });
  const delayed = hist.length > 12 ? hist[hist.length - 12] : hist[0]; // ~0.3 s at this loop speed
  // pick a target: nearest non-sharp foe, aim a little above it
  let best = null, bd = 1e9;
  for (const f of delayed.foes) {
    if ((f.kind === 'hunter' || f.kind === 'boss') && (f.diving || f.y < 250)) continue;
    const adx = f.x - 360, ady = f.y - 1152;
    const ad = Math.hypot(adx, ady) || 1;
    const gap = 120 + f.r * 0.5;
    const tx = Math.min(650, Math.max(70, f.x + (adx / ad) * gap));
    const ty = Math.max(130, f.y + (ady / ad) * gap);
    const d = Math.hypot(tx - delayed.kx, ty - delayed.ky);
    if (d < bd) { bd = d; best = { x: tx, y: ty }; }
  }
  let tx = st.kite.tx, ty = st.kite.ty;
  if (best) { tx += (best.x - tx) * 0.25; ty += (best.y - ty) * 0.25; }
  // if a hunter is diving near us, run sideways
  for (const f of delayed.foes) {
    if (f.kind !== 'hunter' || !f.diving) continue;
    const d = Math.hypot(f.x - delayed.kx, f.y - delayed.ky);
    if (d < 420) { tx = delayed.kx + (delayed.kx > f.x ? 220 : -220); ty = delayed.ky + 90; }
  }
  tx = Math.min(660, Math.max(60, tx));
  ty = Math.min(990, Math.max(120, ty));
  finger.x = dragStart.px + (tx - dragStart.kx) / 1.3;
  finger.y = dragStart.py + (ty - dragStart.ky) / 1.3;
  finger.x = Math.min(700, Math.max(20, finger.x));
  finger.y = Math.min(1240, Math.max(160, finger.y));
  await touch('touchMove', finger.x, finger.y);
  // screenshots at interesting moments
  const last = st.log[st.log.length - 1] || {};
  if (!shotsDone.cut && st.cuts >= 2) { shotsDone.cut = 1; await shot('03-cutting'); }
  if (!shotsDone.combo && st.combo >= 2) { shotsDone.combo = 1; await shot('04-combo'); }
  if (!shotsDone.clear && st.phase === 'clear') { shotsDone.clear = 1; await shot('05-place-clear'); }
  if (!shotsDone.place2 && st.place >= 1) { shotsDone.place2 = 1; await shot('06-next-place'); }
  if (!shotsDone.hurt && st.hearts < 3) { shotsDone.hurt = 1; await shot('07-hurt'); }
  await page.waitForTimeout(24);
}
await touch('touchEnd', finger.x, finger.y);
const mid = await page.evaluate(() => ({ score: window.kite.sim.score, cuts: window.kite.sim.cuts, place: window.kite.sim.placeIdx, hearts: window.kite.sim.hearts, state: window.kite.state, t: window.kite.t }));
console.log('after play', JSON.stringify(mid));
check('the bot cut kites by touch', mid.cuts >= 3, mid.cuts + ' cuts');
await shot('08-played');

// ---- pause, language, sound ----
await tap(672, 158);
let st = await page.evaluate(() => ({ state: window.kite.state }));
check('pause button opens the pause panel', st.state === 'pause', st.state);
await shot('09-pause');
await tap(360, 600); // SOUND row -> off
let snd = await page.evaluate(() => ({ on: window.kite.sfx.on }));
check('sound toggle works', snd.on === false, JSON.stringify(snd));
await tap(360, 600);
await tap(360, 740); // LANGUAGE row
let lg = await page.evaluate(() => ({ lang: window.kite.lang, title: document.title }));
check('language switches to Indonesian', lg.lang === 'id', JSON.stringify(lg));
await shot('10-pause-indonesian');
await tap(360, 460); // RESUME
st = await page.evaluate(() => ({ state: window.kite.state }));
check('resume returns to play', st.state === 'play', st.state);
await tap(672, 158);
await tap(360, 740); // back to English
await tap(360, 460);

// ---- reach the result screen ----
await page.evaluate(() => {
  const a = window.kite;
  a.sim.hearts = 1;
  a.sim.hurtPlayer(null);
});
await page.waitForTimeout(1600);
st = await page.evaluate(() => ({ state: window.kite.state, result: window.kite.result }));
check('losing shows the result screen', st.state === 'result' && st.result, JSON.stringify(st.result));
await shot('11-result');

// share
await tap(490, 1154);
await page.waitForTimeout(300);
const shared = await page.evaluate(() => (window.stubCalls || []).filter((c) => c[0] === 'share'));
check('share passes an image of 720 x 1080', shared.length > 0 && shared[0][3] === 720 && shared[0][4] === 1080, JSON.stringify(shared[0] || null));

// collection: buy a kite
await page.evaluate(() => { window.kite.prog.data.coins = 260; });
await tap(230, 1154);
await page.waitForTimeout(200);
st = await page.evaluate(() => ({ state: window.kite.state }));
check('collection opens from the result', st.state === 'collection', st.state);
await shot('12-collection');
await tap(510, 385); // the second kite card (gapangan, 150)
await page.waitForTimeout(200);
const bought = await page.evaluate(() => ({ owned: window.kite.prog.data.owned, eq: window.kite.prog.data.equipped, coins: window.kite.prog.data.coins, reach: window.kite.kiteDef.reach }));
check('buying a kite works', bought.owned.indexOf('gapangan') >= 0 && bought.eq === 'gapangan' && bought.coins === 110, JSON.stringify(bought));
await shot('13-bought');
await tap(360, 1228); // close
await page.waitForTimeout(200);
// play again
await tap(360, 1015);
await page.waitForTimeout(400);
st = await page.evaluate(() => ({ state: window.kite.state, score: window.kite.sim.score, hearts: window.kite.sim.hearts, reach: window.kite.sim.kiteDef.reach }));
check('one tap restarts with the new kite', st.state === 'play' && st.score === 0 && st.hearts === 3 && st.reach === 330, JSON.stringify(st));
await shot('14-restarted');

// ---- reload keeps the save ----
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('stub-save') || 'null'));
check('a save was written', !!saved && saved.v === 1, JSON.stringify(saved && { coins: saved.coins, best: saved.best, owned: saved.owned }));
await page.reload();
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(700);
const afterReload = await page.evaluate(() => ({ coins: window.kite.prog.data.coins, owned: window.kite.prog.data.owned, best: window.kite.prog.data.best, eq: window.kite.prog.data.equipped, reach: window.kite.kiteDef.reach, state: window.kite.state }));
check('progress survives a reload', afterReload.owned.indexOf('gapangan') >= 0 && afterReload.eq === 'gapangan' && afterReload.reach === 330 && afterReload.state === 'play', JSON.stringify(afterReload));

// ---- button tapped right after a drag ----
await touch('touchStart', 300, 800);
await touch('touchMove', 380, 760);
await touch('touchEnd', 380, 760);
await tap(672, 158);
st = await page.evaluate(() => ({ state: window.kite.state }));
check('pause works right after a drag', st.state === 'pause', st.state);
await shot('15-pause-after-drag');
await tap(360, 460);

// ---- edit mode ----
await page.goto(URL + '?mode=edit');
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(700);
st = await page.evaluate(() => ({ state: window.kite.state, mode: window.kite.mode, foes: window.kite.sim.foes.length }));
check('edit mode starts without rivals', st.mode === 'edit' && st.foes === 0, JSON.stringify(st));
await touch('touchStart', 360, 700);
for (let i = 1; i <= 8; i++) { await touch('touchMove', 360 - i * 18, 700 + i * 14); await page.waitForTimeout(16); }
await touch('touchEnd', 200, 820);
await page.waitForTimeout(200);
const cfg = await page.evaluate(() => window.gameConfig.home);
check('edit mode writes the kite home back to gameConfig', cfg && Math.abs(cfg.x - 360) > 40, JSON.stringify(cfg));
await shot('16-edit-mode');

result.errors = errors;
fs.writeFileSync(out + '/touch-result.json', JSON.stringify(result, null, 2));
console.log('console errors:', JSON.stringify(errors));
await browser.close();
const failed = result.checks.filter((c) => !c.ok);
if (failed.length) { console.log('FAILED:', JSON.stringify(failed)); process.exit(1); }
