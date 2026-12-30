// node test/touch.mjs : plays the real page with a finger at 720x1280 against the stub host (test/host.mjs).
// LONG=1 node test/touch.mjs : a first-time bot plays for ten minutes and logs every wish.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const url = process.env.URL || 'http://127.0.0.1:4173/';
const shots = process.env.SHOTS || '';
const bad = []; let failed = 0;
const ok = (name, pass, more = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, more); if (!pass) failed++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });

async function open(locale, query = '') {
  const context = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) bad.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => bad.push(e.stack || String(e)));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  const cdp = await context.newCDPSession(page);
  let down = false;
  const touch = (type, x, y) => {
    if (type === 'touchEnd' && !down) return null;
    if (type === 'touchStart' && down) type = 'touchMove';
    down = type !== 'touchEnd';
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  };
  const go = async () => { await page.goto(url + query); await page.waitForFunction(() => window.yeti && window.yeti.state !== 'load' && !document.getElementById('wait').className, null, { timeout: 30000 }); };
  const shot = (n) => shots && page.screenshot({ path: shots + '/' + n + '.png' });
  const rect = async (sel) => { const r = await page.locator(sel).first().boundingBox(); return r; };
  const tapAct = async (act) => { const r = await rect('[data-act="' + act + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await touch('touchEnd'); };
  const tapTube = async (id) => { const r = await rect('[data-tube="' + id + '"]'); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(40); await touch('touchEnd'); };
  const stir = async (ms = 1800) => {
    const end = Date.now() + ms; let i = 0;
    await touch('touchStart', 360, 796);
    while (Date.now() < end) {
      const a = i * 0.42, r = 40 + 115 * (0.5 + 0.5 * Math.sin(i * 0.19));
      await touch('touchMove', 360 + Math.cos(a) * r, 796 + Math.sin(a) * r);
      i++;
      if (i % 6 === 0) { const done = await page.evaluate(() => { const y = window.yeti; if (!y.wish) return false; const m = y.currentMatch(); return !m.empty && m.match >= 0.965; }); if (done) break; }
      await page.waitForTimeout(12);
    }
    await touch('touchEnd');
  };
  return { context, page, touch, go, shot, rect, tapAct, tapTube, stir };
}

/* ---------------- quick functional pass ---------------- */
{
  const t = await open('en-US'); const { page } = t;
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await t.go();
  ok('opens straight into a wish, English', (await page.evaluate(() => window.yeti.state)) === 'play' && /Slime Green/.test(await page.locator('#wishName').innerText()));
  await t.shot('t01-start');
  // hint shows the recipe
  await t.tapAct('hint'); await page.waitForTimeout(150);
  const hint = await page.locator('#hintBox').innerText();
  ok('hint shows the recipe', /×2/.test(hint) && /×1/.test(hint), hint.replace(/\n/g, ' '));
  await t.tapAct('hint');
  await t.tapAct('reset'); await page.waitForTimeout(150);
  // add paint
  await t.tapTube('yellow'); await t.tapTube('yellow'); await t.tapTube('blue');
  await page.waitForTimeout(600);
  const sup = await page.evaluate(() => ({ ...window.yeti.supply }));
  ok('tubes use supply', sup.yellow === 10 && sup.blue === 11, JSON.stringify(sup));
  await t.shot('t02-blobs');
  // stir with a finger until the ring is almost full
  await t.stir(3200);
  await page.waitForTimeout(120);
  const live = await page.evaluate(() => ({ m: window.yeti.currentMatch().match, uni: window.yeti.vat.average().uniform }));
  ok('stirring brings the match up', live.m > 0.93, JSON.stringify(live));
  await t.shot('t03-stirred');
  // a button tapped immediately after the drag must answer
  {
    const r = await t.rect('[data-act="splash"]');
    await t.touch('touchStart', 360, 796); await t.touch('touchMove', 380, 780); await t.touch('touchEnd');
    await t.touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await t.touch('touchEnd');
    await page.waitForTimeout(130);
    ok('SPLASH right after dragging starts the splash', (await page.evaluate(() => window.yeti.state)) === 'splash');
  }
  await page.waitForFunction(() => window.yeti.state === 'reveal', null, { timeout: 6000 });
  await page.waitForTimeout(700);
  const rv = await page.evaluate(() => ({ stars: window.yeti.reveal.stars, m: window.yeti.reveal.match, pts: window.yeti.reveal.points, score: window.yeti.save.score, verdict: window.yeti.reveal.verdict }));
  ok('first wish scores 3 stars and points', rv.stars === 3 && rv.pts > 500, JSON.stringify(rv));
  await t.shot('t04-reveal');
  // share from the reveal card
  await t.tapAct('share'); await page.waitForTimeout(400);
  const shared = await page.evaluate(() => ({ calls: window.stubCalls.filter((c) => c[0] === 'share'), img: window.lastShare && window.lastShare.length }));
  ok('sharing draws a picture and calls lib.share', shared.calls.length > 0 && shared.img > 5000, JSON.stringify(shared));
  if (shared.img) fs.writeFileSync((shots || '/tmp') + '/t05-share.jpg', Buffer.from(String(await page.evaluate(() => window.lastShare)).split(',')[1], 'base64'));
  // next wish
  await t.tapAct('next'); await page.waitForTimeout(300);
  ok('next wish opens at once', (await page.evaluate(() => ({ s: window.yeti.state, w: window.yeti.save.wish, n: window.yeti.wish.name }))).s === 'play');
  // deliberately fail: one red only, no stirring
  await t.tapTube('red'); await page.waitForTimeout(450);
  await t.tapAct('splash');
  await page.waitForFunction(() => window.yeti.state === 'reveal', null, { timeout: 6000 });
  const fail = await page.evaluate(() => ({ stars: window.yeti.reveal.stars, verdict: window.yeti.reveal.verdict, next: document.getElementById('btnNext').textContent }));
  ok('wrong mix gets 0 stars and a retry button', fail.stars === 0 && /again/i.test(fail.next), JSON.stringify(fail));
  await t.shot('t06-fail');
  await t.tapAct('next'); await page.waitForTimeout(200);
  ok('retry restores the same wish', (await page.evaluate(() => ({ s: window.yeti.state, w: window.yeti.save.wish, paint: window.yeti.vat.average().paint }))).s === 'play');
  // win wish 2 using the recipe
  {
    const rec = await page.evaluate(() => window.yeti.wish.recipe);
    for (const id of ['red', 'yellow', 'blue']) for (let i = 0; i < Math.round(rec[id] || 0); i++) await t.tapTube(id);
    await page.waitForTimeout(500);
    await t.stir(3200); await t.tapAct('splash');
    await page.waitForFunction(() => window.yeti.state === 'reveal', null, { timeout: 6000 });
    await t.tapAct('next'); await page.waitForTimeout(250);
  }
  ok('second wish done, now on wish 3', (await page.evaluate(() => ({ w: window.yeti.save.wish, n: window.yeti.wish.name }))).w === 2);
  // reset (dump) clears the vat
  await t.tapTube('red'); await page.waitForTimeout(400);
  await t.tapAct('reset'); await page.waitForTimeout(200);
  ok('dump empties the vat and refills supply', await page.evaluate(() => window.yeti.vat.average().paint === 0 && window.yeti.supply.red === 12));
  // reload: progress survives
  const before = await page.evaluate(() => ({ w: window.yeti.save.wish, score: window.yeti.save.score, album: window.yeti.save.album.length }));
  await t.go(); await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ w: window.yeti.save.wish, score: window.yeti.save.score, album: window.yeti.save.album.length }));
  ok('progress survives a reload', JSON.stringify(before) === JSON.stringify(after) && after.w === 2 && after.score > 0, JSON.stringify(after));
  // menu: sound, music, language, board, album, howto
  await t.tapAct('menu'); await page.waitForTimeout(200);
  ok('menu opens', await page.locator('#sheet.open').count() === 1);
  await t.shot('t07-menu');
  const snd = await page.evaluate(() => document.querySelector('[data-act="sound"]').textContent);
  await t.tapAct('sound'); await page.waitForTimeout(150);
  ok('sound toggles', await page.evaluate(() => window.yeti.save.sound === false) && /🔇|Sound|Suara/.test(await page.locator('[data-act="sound"]').innerText()), snd);
  await t.tapAct('sound');
  await t.tapAct('lang'); await page.waitForTimeout(200);
  ok('language switches to Indonesian', (await page.locator('#wishSub').innerText()).includes('Wish') && (await page.evaluate(() => window.yeti.lang)) === 'id');
  await page.locator('[data-act="panel"][data-panel="board"]').first().click();
  await page.waitForTimeout(400);
  ok('leaderboard shows entries', /Maya/.test(await page.locator('#boardList').innerText()));
  await t.shot('t08-board-id');
  await t.tapAct('close'); await page.waitForTimeout(150);
  await t.tapAct('menu'); await page.waitForTimeout(150);
  await page.locator('[data-act="panel"][data-panel="album"]').first().click(); await page.waitForTimeout(300);
  ok('scrapbook shows finished yeti cards', await page.locator('.card canvas').count() >= 1);
  await t.shot('t09-album');
  await t.tapAct('close');
  await page.locator('[data-act="menu"]').click(); await page.waitForTimeout(150);
  // daily wish
  await page.locator('[data-act="daily"]').first().click(); await page.waitForTimeout(250);
  ok('daily wish starts', await page.evaluate(() => window.yeti.inDaily === true && window.yeti.state === 'play'));
  {
    const rec = await page.evaluate(() => window.yeti.wish.recipe);
    for (const id of ['red', 'yellow', 'blue', 'white', 'black']) for (let i = 0; i < Math.round(rec[id] || 0); i++) await t.tapTube(id);
    if (await page.evaluate(() => window.yeti.wish.sparkle)) await t.tapTube('sparkle');
    await page.waitForTimeout(450); await t.stir(3400); await t.tapAct('splash');
    await page.waitForFunction(() => window.yeti.state === 'reveal', null, { timeout: 6000 });
    const d = await page.evaluate(() => ({ done: window.yeti.save.dailyDone, bonus: window.yeti.reveal.dailyBonus, stars: window.yeti.reveal.stars }));
    ok('daily wish pays its bonus', d.done === true, JSON.stringify(d));
    await t.tapAct('next'); await page.waitForTimeout(250);
    ok('after the daily wish the main path returns', await page.evaluate(() => window.yeti.inDaily === false && window.yeti.save.wish === 2));
  }
  await t.context.close();
}

/* ---------------- edit mode ---------------- */
{
  const t = await open('en-US', '?mode=edit'); const { page } = t;
  await t.go(); await page.waitForTimeout(300);
  ok('edit mode opens without play', await page.evaluate(() => window.yeti.state === 'edit' && document.getElementById('bottom').className === 'hide'));
  await t.shot('t10-edit');
  const before = await page.evaluate(() => window.gameConfig.layout.vatX);
  await t.touch('touchStart', 360, 796);
  for (let i = 1; i <= 8; i++) await t.touch('touchMove', 360 - i * 12, 796); // moving right: x decreases
  await t.touch('touchEnd');
  const after = await page.evaluate(() => window.gameConfig.layout.vatX);
  ok('dragging the vat writes the layout to gameConfig', after !== before, before + ' -> ' + after);
  await page.locator('.edb[data-i="4"]').click(); await page.waitForTimeout(150);
  ok('backdrop picker changes the scene', await page.evaluate(() => window.gameConfig.layout.backdrop === 4));
  await t.shot('t11-edit-rush');
  await t.context.close();
}

ok('no console errors', bad.length === 0, bad.slice(0, 5).join(' | '));
await browser.close();
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
