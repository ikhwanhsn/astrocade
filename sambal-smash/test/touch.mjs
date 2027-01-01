// Plays the game by touch in Chrome at 720x1280 and writes screenshots / a timeline.
// node test/touch.mjs screens [outdir]
// node test/touch.mjs session [newcomer|average|clumsy] [seconds] [outdir]
import fs from 'node:fs';
const { chromium } = await import('playwright-core');
const what = process.argv[2] || 'screens';
const out = process.argv[5] || process.argv[3] && isNaN(Number(process.argv[3])) ? process.argv[4] || '/tmp/shots' : '/tmp/shots';
fs.mkdirSync(out, { recursive: true });
const URL = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/';

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

async function visit(locale, q) {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale: locale || 'en-US' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.stack));
  await page.goto(URL + (q || ''));
  await page.waitForFunction(() => window.sambal && window.sambal.raf, null, { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.sambal.manual = true; });
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }] });
  const step = (n = 1, draw = false) => page.evaluate(([n, draw]) => {
    const a = window.sambal;
    for (let i = 0; i < n; i++) a.tick(1 / 60);
    if (draw) a.render(a.t);
    const s = a.sim;
    return {
      state: a.state, phase: s.phase, meter: +s.meter().toFixed(3), band: s.order ? s.order.band.map((v) => +v.toFixed(3)) : null,
      center: s.order ? s.order.center : 0, half: s.order ? s.order.half : 0, tex: s.order ? s.order.tex : '',
      recipe: s.order ? s.order.recipeId : '', boss: s.order ? s.order.boss : false, drop: s.order ? !!s.order.drop : false,
      dropDone: s.dropDone, orderIdx: s.orderIdx, placeIdx: s.placeIdx, lap: s.lap, score: s.score, hearts: s.hearts,
      served: s.served, combo: s.combo, chunks: s.chunks.map((c) => ({ x: c.x, y: c.y, r: c.r0, m: c.m })),
      chunksLen: s.chunks.length, patience: s.patience, mood: a.mood, lang: a.lang, time: s.time,
      chunks0: s.chunks.length,
    };
  }, [n, draw]);
  return { ctx, page, cdp, errors, touch, step, shot: async (name) => { await page.evaluate(() => window.sambal.render(window.sambal.t)); await page.waitForTimeout(120); await page.screenshot({ path: out + '/' + name + '.png' }); } };
}

if (what === 'screens') {
  const g = await visit('en-US');
  const { page, touch, step, shot } = g;
  await step(20, true);
  await shot('01-start');
  // drag a circle for a second and a bit
  const cx = 360, cy = 790, rad = 120;
  await touch('touchStart', cx + rad, cy);
  for (let i = 0; i < 26; i++) {
    const a = 0.1 + i * 0.3;
    await touch('touchMove', cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    await step(2, true);
  }
  await shot('02-grinding');
  // keep circling until inside the band
  let st = await step(1, true);
  let guard = 0;
  while (!(st.meter >= st.band[0] && st.meter <= st.band[1]) && guard < 400 && st.phase === 'order') {
    const a = guard * 0.3 + 27 * 0.3;
    await touch('touchMove', cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    st = await step(2, true);
    guard++;
  }
  await touch('touchEnd');
  await step(1, true);
  await shot('03-inband');
  await step(1, true);
  // tap the serve button right after the drag (real tap on the canvas)
  await page.touchscreen.tap(360, 1170);
  await step(3, true);
  await shot('04-served');
  await step(50, true);
  await shot('05-next-order');
  // play until a place clear using the in-page shortcut for speed, but show the screen
  await page.evaluate(() => {
    const a = window.sambal;
    for (let k = 0; k < 4000 && a.sim.placeIdx === 0 && a.state === 'play'; k++) {
      const s = a.sim;
      if (s.phase === 'order') {
        const o = s.order;
        let guard2 = 0;
        while (s.meter() < o.center - 0.02 && guard2 < 4000) {
          const ch = s.chunks.filter((c) => c.m > 0);
          if (!ch.length) break;
          const c = ch[guard2 % ch.length];
          a.drag = true;
          a.pestle.x = s.placeIdx * 0 + 360 + c.x; a.pestle.y = 790 + c.y; a.pestle.speed = 900;
          s.update(1 / 60, { x: c.x, y: c.y, r: 58, speed: 900, active: true });
          guard2++;
        }
        a.drag = false;
        const res = s.serve();
        a.onServed(res);
        for (let i = 0; i < 60; i++) a.tick(1 / 60);
      } else { a.tick(1 / 60); }
      if (s.phase === 'placeclear') break;
    }
  });
  await step(10, true);
  await page.waitForTimeout(150);
  await page.screenshot({ path: out + '/06-placeclear.png' });
  // finish to game over
  await page.evaluate(() => {
    const a = window.sambal;
    a.sim.hearts = 1;
    for (let k = 0; k < 900 && a.state !== 'over'; k++) {
      const s = a.sim;
      if (s.phase === 'order' && s.orderTime > 0.2) { s.patience = 0.01; }
      a.tick(1 / 60);
    }
    a.render(a.t);
    a.render(a.t);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: out + '/07-over.png' });
  // share picture
  const shareOk = await page.evaluate(() => {
    const a = window.sambal;
    const c = a.makeSharePicture();
    return { w: c.width, h: c.height, data: c.toDataURL('image/png') };
  });
  fs.writeFileSync(out + '/08-share.png', Buffer.from(shareOk.data.split(',')[1], 'base64'));
  // tap share button (should call stub share) and check
  await page.touchscreen.tap(360, 896);
  await page.evaluate(() => window.sambal.tick(1 / 60));
  const calls = await page.evaluate(() => window.stubCalls.filter((c) => c[0] === 'share'));
  // tap anywhere to restart (instant replay)
  await page.touchscreen.tap(360, 400);
  await step(5, true);
  await shot('09-restart');
  const afterRestart = await step(1);
  // language toggle
  await page.touchscreen.tap(672, 100);
  await step(3, true);
  await shot('10-indonesian');
  const langNow = await page.evaluate(() => window.sambal.lang);
  console.log('screens done. share', JSON.stringify(shareOk.w + 'x' + shareOk.h), 'shareCalls', JSON.stringify(calls.map((c) => c.slice(1))), 'restart', JSON.stringify({ state: afterRestart.state, place: afterRestart.placeIdx, hearts: afterRestart.hearts, score: afterRestart.score }), 'lang', langNow, 'errors', JSON.stringify(g.errors));
  await g.ctx.close();

  // Indonesian device locale: boots in Indonesian
  const gid = await visit('id-ID');
  await gid.step(10, true);
  await gid.shot('11-indonesia-device');
  console.log('id locale lang =', await gid.page.evaluate(() => window.sambal.lang), 'errors', JSON.stringify(gid.errors));
  await gid.ctx.close();

  // reload keeps the save
  const gr = await visit('en-US');
  await gr.page.evaluate(() => { const a = window.sambal; a.sim.score = 4321; a.sim.placeIdx = 3; a.onGameOver(); a.render(a.t); });
  await gr.page.evaluate(() => new Promise((r) => setTimeout(r, 200)));
  const savedBefore = await gr.page.evaluate(() => localStorage.getItem('stub-save'));
  await gr.page.reload();
  await gr.page.waitForFunction(() => window.sambal && window.sambal.raf, null, { timeout: 10000 });
  await gr.page.waitForTimeout(600);
  const afterReload = await gr.page.evaluate(() => ({ lang: window.sambal.lang, recipes: window.sambal.save.recipes, best: window.sambal.save.best, bestPlace: window.sambal.save.bestPlace, place: window.sambal.sim.placeIdx, daily: window.sambal.save.daily }));
  console.log('save before reload:', savedBefore);
  console.log('after reload:', JSON.stringify(afterReload), 'errors', JSON.stringify(gr.errors));
  await gr.ctx.close();

  // edit mode
  const ge = await visit('en-US', '?mode=edit');
  await ge.shot('12-edit');
  await ge.touch('touchStart', 360, 790);
  await ge.touch('touchMove', 320, 760);
  await ge.step(2, true);
  await ge.touch('touchEnd');
  const editCfg = await ge.page.evaluate(() => window.gameConfig.editor);
  await ge.shot('13-edit-moved');
  console.log('edit config:', JSON.stringify(editCfg), 'errors', JSON.stringify(ge.errors));
  await ge.ctx.close();
  await browser.close();
  process.exit(0);
}

if (what === 'session') {
  const skill = process.argv[3] || 'newcomer';
  const limit = Number(process.argv[4] || 600);
  const outDir = process.argv[5] || out;
  const sk = { newcomer: { speed: 520, delay: 0.3, lead: 0.04, noise: 0.055, serveWait: 0.16 }, average: { speed: 760, delay: 0.28, lead: 0.075, noise: 0.03, serveWait: 0.22 }, clumsy: { speed: 420, delay: 0.34, lead: 0.0, noise: 0.11, serveWait: 0.1 } }[skill];
  const g = await visit('en-US');
  const { page, touch, step } = g;
  await step(2, true);
  const TICKS = 3, DT = TICKS / 60;
  const lagTicks = Math.max(1, Math.round(sk.delay / DT));
  let t = 0, dragging = false, pending = 0, px = 360, py = 790, botIdx = 0;
  const hist = [];
  const seen = new Set(); const log = [];
  const note = (key, text) => { if (seen.has(key)) return; seen.add(key); log.push(t.toFixed(1).padStart(6) + ' s  ' + text); };
  let lastOrderKey = '', ordersServed = 0;
  let st = await step(1);
  const serviceTap = async () => {
    await touch('touchEnd');
    dragging = false;
    await step(Math.max(1, Math.round(sk.serveWait * 60)), false);
    await page.touchscreen.tap(360, 1170);
    await step(1, false);
  };
  while (t < limit) {
    st = await step(TICKS);
    if (st.state === 'over') {
      note('over' + Math.floor(t / 40), 'WARUNG CLOSED at ' + st.score + ' points (place ' + st.placeIdx + ', served ' + st.served + ')');
      await page.touchscreen.tap(360, 400);
      await step(2);
      dragging = false; pending = 0; hist.length = 0; lastOrderKey = '';
      t += DT;
      continue;
    }
    const key = st.placeIdx + ':' + st.orderIdx + ':' + st.phase + ':' + st.hearts;
    if (key !== lastOrderKey) {
      lastOrderKey = key;
      if (st.phase === 'order') { hist.length = 0; pending = 0; }
    }
    hist.push(st.meter); while (hist.length > lagTicks + 1) hist.shift();
    const seenM = hist[0];
    if (st.phase === 'order') {
      if (!pending) {
        const noise = Math.sin(t * 3.1 + ordersServed * 7.1 + st.placeIdx * 3.3) * sk.noise;
        const target = st.center - sk.lead + noise;
        if (seenM >= target) pending = lagTicks;
      }
      if (pending > 0) {
        pending--;
        if (pending === 0) {
          await serviceTap();
          ordersServed++;
          t += DT;
          continue;
        }
      }
      const ch = st.chunks.filter((c) => c.m > 0.1);
      if (ch.length) {
        const c = ch[botIdx % ch.length];
        const tx = 360 + c.x, ty = 790 + c.y;
        const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy);
        if (d < 4) botIdx++;
        else { const sp = Math.min(d, sk.speed * DT); px += dx / d * sp; py += dy / d * sp; }
        const dd = Math.hypot(px - 360, py - 790); if (dd > 208) { px = 360 + (px - 360) / dd * 208; py = 790 + (py - 790) / dd * 208; }
        if (!dragging) { await touch('touchStart', px, py); dragging = true; }
        else await touch('touchMove', px, py);
      }
      if (ordersServed === 0 && t < 2 && !seen.has('h')) note('h', 'first touch');
      note('recipe:' + st.recipe, 'recipe ' + st.recipe + ' (' + st.tex + ')');
      if (st.drop && !st.dropDone) note('dropq', 'an extra ingredient will soon drop in');
      if (st.dropDone && !seen.has('dropdone')) note('dropdone', 'EXTRA INGREDIENT drops into the cobek');
      if (st.boss) note('boss:' + st.placeIdx, 'BIG ORDER: Juragan customer');
      if (st.placeIdx > 0 && !seen.has('place' + st.placeIdx)) note('place' + st.placeIdx, 'new place ' + st.placeIdx);
      if (st.lap > 0 && !seen.has('lap')) note('lap', 'second lap begins');
    } else if (dragging) { await touch('touchEnd'); dragging = false; }
    t += DT;
  }
  console.log(log.join('\n'));
  const fin = await step(1, true);
  await page.screenshot({ path: outDir + '/' + skill + '-end.png' });
  console.log('END', JSON.stringify({ t: +t.toFixed(1), score: fin.score, place: fin.placeIdx, lap: fin.lap, served: fin.served, hearts: fin.hearts, state: fin.state, errors: g.errors }));
  // recent timeline before the end (first ten minutes already logged above)
  await browser.close();
  process.exit(0);
}
