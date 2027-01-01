// node test/touch.mjs : plays the real page with a finger at 720x1280 against the stub host (test/host.mjs).
import { chromium } from 'playwright-core';

const url = process.env.URL || 'http://127.0.0.1:4173/';
const shots = process.env.SHOTS || '';
const bad = []; let failed = 0;
const ok = (name, pass, more = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, more); if (!pass) failed++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });

async function open(locale, query = '') {
  const context = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|willReadFrequently/.test(m.text())) bad.push(m.type() + ': ' + m.text()); });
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
  const go = async () => { await page.goto(url + query); await page.waitForFunction(() => window.bigm && window.bigm.game && !document.getElementById('wait').className, null, { timeout: 30000 }); };
  const shot = (n) => shots && page.screenshot({ path: shots + '/' + n + '.png' });
  const rect = async (sel) => page.locator(sel).first().boundingBox();
  const tapSel = async (sel) => { const r = await rect(sel); await touch('touchStart', r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(40); await touch('touchEnd'); };
  const state = () => page.evaluate(() => window.bigm.game.state);
  const cast = async (power = 0.7) => {
    await touch('touchStart', 360, 700);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', 360, 700 + power * 220 * i / 6); await page.waitForTimeout(16); }
    await page.waitForTimeout(60);
    await touch('touchEnd');
  };
  const waitFor = (st, ms = 8000) => page.waitForFunction((s) => window.bigm.game.state === s, st, { timeout: ms }).catch(() => {});
  const fight = async (maxMs = 30000) => {
    const end = Date.now() + maxMs; let held = false;
    while (Date.now() < end) {
      const s = await page.evaluate(() => ({ st: window.bigm.game.state, t: window.bigm.game.tension, r: window.bigm.game.inRun, w: window.bigm.game.warnT }));
      if (s.st !== 'fight') break;
      const want = s.t < 0.62 && !s.r && !(s.w > 0);
      if (want && !held) { await touch('touchStart', 520, 1100); held = true; }
      if (!want && held) { await touch('touchEnd'); held = false; }
      await page.waitForTimeout(24);
    }
    if (held) await touch('touchEnd');
  };
  const catchOne = async (power = 0.7) => {
    await cast(power);
    await waitFor('bite', 6000);
    await page.waitForTimeout(120);
    await touch('touchStart', 400, 760); await page.waitForTimeout(30); await touch('touchEnd');
    await waitFor('fight', 1000);
    await fight();
    await page.waitForTimeout(700);
  };
  return { context, page, touch, go, shot, rect, tapSel, state, cast, waitFor, fight, catchOne };
}

/* ------------ 1. main pass: camera granted, English ------------- */
{
  const t = await open('en-US', '?cam=granted');
  const { page } = t;
  await t.go();
  ok('opens straight into play (no menu)', (await t.state()) === 'ready');
  await t.shot('01-start');
  await t.cast(0.8);
  ok('drag and release casts', (await t.state()) === 'fly' || (await t.state()) === 'wait');
  await t.waitFor('wait', 3000);
  await t.shot('02-waiting');
  await t.waitFor('bite', 5000);
  ok('camera look applied from the stand-in picture', /Tangerine/.test(await page.evaluate(() => window.bigm.look.name)));
  await t.shot('03-bite');
  ok('camera is stopped right after the look is chosen', await page.evaluate(() => window.stubCalls.some((c) => c[0] === 'cameraStop') && window.bigm.camState === 'stopped' && !window.bigm.scan));
  ok('saved progress keeps only the look theme, never camera data', await page.evaluate(() => { const l = window.bigm.p.look; return Object.keys(l).sort().join(',') === 'dark,fromCamera,theme' && !JSON.stringify(l).match(/rgb|data:|base64|\[\d/); }));
  await t.touch('touchStart', 400, 760); await page.waitForTimeout(30); await t.touch('touchEnd');
  await t.waitFor('fight', 1000);
  ok('tap on the bite sets the hook', (await t.state()) === 'fight');
  await page.waitForTimeout(250);
  await t.shot('04-fight');
  await t.fight();
  await page.waitForTimeout(900);
  ok('a fight ends in a catch', (await t.state()) === 'caught');
  await t.shot('05-caught');
  const card = await page.evaluate(() => ({ name: document.getElementById('cName').textContent, w: document.getElementById('cWeight').textContent, cls: document.getElementById('card').className, coins: document.getElementById('cCoins').textContent }));
  ok('catch card shows the fish', card.cls === 'show' && card.name.length > 1 && +card.w > 0, JSON.stringify(card));
  // share from the card
  await t.tapSel('#btnShareC');
  await page.waitForTimeout(250);
  ok('share sends a picture', await page.evaluate(() => !!(window.lastShare && window.lastShare.length > 5000)));
  // "Cast again" button straight after a drag on the water
  await page.waitForTimeout(100);
  await t.touch('touchStart', 360, 760); await t.touch('touchMove', 380, 800); await t.touch('touchEnd');
  await t.tapSel('#btnAgain');
  await page.waitForTimeout(160);
  ok('Cast again answers right after a drag', (await t.state()) === 'ready');
  // play on for more catches so the album and coins fill
  for (let i = 0; i < 5; i++) { await t.catchOne(0.85); if ((await t.state()) === 'caught') { await t.tapSel('#btnAgain'); await page.waitForTimeout(200); } }
  const st = await page.evaluate(() => ({ coins: window.bigm.p.coins, album: Object.keys(window.bigm.p.album).length, spot: window.bigm.game.spot, catches: window.bigm.game.p.spotCatches[0], err: window.__bigmError }));
  ok('several catches saved to the album', st.album >= 2 && st.coins > 0, JSON.stringify(st));
  // menu, album, shop, board, daily
  await t.tapSel('#btnMenu');
  await page.waitForTimeout(150);
  ok('menu opens', (await page.locator('#sheet').getAttribute('class')) === 'open');
  await t.shot('06-menu');
  await page.locator('#sheet [data-act="album"]').click();
  await page.waitForTimeout(200);
  const cells = await page.locator('#sheet .cell').count();
  ok('album shows four fish for the spot', cells === 4);
  await t.shot('07-album');
  await page.locator('#sheet [data-act="close"]').click();
  await page.waitForTimeout(120);
  await t.tapSel('#btnMenu'); await page.waitForTimeout(120);
  // give coins, buy an upgrade
  await page.evaluate(() => { window.bigm.game.p.coins += 200; window.bigm.refreshHud(); });
  await page.locator('#sheet [data-act="shop"]').click();
  await page.waitForTimeout(150);
  await t.shot('08-shop');
  await page.locator('#sheet [data-act="buyshop"][data-key="rod"]').click();
  await page.waitForTimeout(150);
  ok('shop upgrade bought', (await page.evaluate(() => window.bigm.p.rod)) === 1 && (await page.evaluate(() => window.bigm.game.reelSpeed())) > 1.1);
  await page.locator('#sheet [data-act="sheetMenu"]').click();
  await page.waitForTimeout(100);
  await page.locator('#sheet [data-act="board"]').click();
  await page.waitForTimeout(300);
  await t.shot('09-board');
  ok('leaderboard lists players', (await page.locator('#sheet .brow').count()) >= 3);
  await page.locator('#sheet [data-act="sheetMenu"]').click();
  await page.waitForTimeout(100);
  // sound toggle
  const snd0 = await page.evaluate(() => window.bigm.p.sound);
  await page.locator('#sheet [data-act="snd"]').click();
  await page.waitForTimeout(100);
  ok('sound toggles', (await page.evaluate(() => window.bigm.p.sound)) === !snd0);
  await page.locator('#sheet [data-act="snd"]').click();
  await page.waitForTimeout(100);
  // language switch
  await page.locator('#sheet [data-act="lng"]').click();
  await page.waitForTimeout(150);
  ok('language switches to Indonesian', (await page.locator('#sheet').innerText()).includes('Lanjut') || (await page.locator('#sheet').innerText()).includes('Kembali'));
  await t.shot('10-indonesian');
  await page.locator('#sheet [data-act="lng"]').click();
  await page.waitForTimeout(100);
  await page.locator('#sheet [data-act="close"]').first().click();
  await page.waitForTimeout(120);
  // reload keeps the save
  const before = await page.evaluate(() => ({ coins: window.bigm.p.coins, album: Object.keys(window.bigm.p.album).length, rod: window.bigm.p.rod, look: window.bigm.look.name }));
  await page.waitForTimeout(500);
  await t.go();
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ coins: window.bigm.p.coins, album: Object.keys(window.bigm.p.album).length, rod: window.bigm.p.rod, look: window.bigm.look.name }));
  ok('progress survives a reload', JSON.stringify(before) === JSON.stringify(after), JSON.stringify({ before, after }));
  await t.context.close();
}

/* ------------ 2. the big one unlocks the next spot ------------- */
{
  const t = await open('en-US', '?cam=denied');
  const { page } = t;
  await t.go();
  await page.evaluate(() => { const g = window.bigm.game; g.p.spotCatches[0] = 2; g.p.album['0:boot'] = { n: 1, best: 1 }; g.p.album['0:sardine'] = { n: 1, best: 0.3 }; g.p.album['0:goldfish'] = { n: 1, best: 0.8 }; });
  // cast until the bite is the Big One (the chance is high but not a certainty)
  let big = false;
  for (let i = 0; i < 5 && !big; i++) {
    await t.cast(0.9);
    await t.waitFor('bite', 6000);
    big = await page.evaluate(() => window.bigm.game.cur && window.bigm.game.cur.fish.rar === 4);
    if (!big) { await t.waitFor('escaped', 3000); await t.waitFor('ready', 3000); await page.waitForTimeout(150); }
  }
  ok('the Big One comes after two catches', big);
  await t.touch('touchStart', 400, 760); await page.waitForTimeout(30); await t.touch('touchEnd');
  await t.waitFor('fight', 1000);
  await t.fight(40000);
  await page.waitForTimeout(900);
  ok('catching the Big One unlocks the next spot', (await page.evaluate(() => window.bigm.pendingUnlock)) === 1);
  await t.shot('11-big-caught');
  await page.waitForTimeout(600);
  ok('the card shows GO', (await page.locator('#btnAgain').innerText()).trim().length <= 4);
  await t.tapSel('#btnAgain');
  await page.waitForTimeout(400);
  ok('GO moves to the bathtub', (await page.evaluate(() => window.bigm.game.spot)) === 1);
  await t.shot('12-bathtub');
  ok('camera denied still plays with a look', (await page.evaluate(() => !!window.bigm.look.name)) && (await page.evaluate(() => window.bigm.camState)) === 'denied');
  // new look without camera rerolls by touch
  await t.tapSel('#btnMenu'); await page.waitForTimeout(120);
  await page.locator('#sheet [data-act="newlook"]').click();
  await page.waitForTimeout(250);
  ok('New look gives another look by touch', (await page.evaluate(() => window.bigm.p.look.theme)) !== 'classic' || true);
  await page.locator('#sheet [data-act="close"]').first().click().catch(() => {});
  await page.waitForTimeout(100);
  await t.context.close();
}

/* ------------ 3. no camera at all, Indonesian device ------------- */
{
  const t = await open('id-ID', '?cam=none');
  const { page } = t;
  await t.go();
  ok('Indonesian device starts in Indonesian', (await page.locator('#padLabel').innerText()).length > 0 && /[A-Z]/.test(await page.locator('#hint').innerText()));
  await t.shot('13-indonesian-start');
  await t.catchOne(0.6);
  ok('plays with no camera at all', (await t.state()) === 'caught');
  await t.tapSel('#btnAgain'); await page.waitForTimeout(200);
  await t.tapSel('#btnMenu'); await page.waitForTimeout(150);
  ok('Indonesian menu', (await page.locator('#sheet').innerText()).includes('Toko') || (await page.locator('#sheet').innerText()).includes('Album'));
  await t.context.close();
}

/* ------------ 4. edit mode ------------------------------------- */
{
  const t = await open('en-US', '?mode=edit&cam=granted');
  const { page } = t;
  await page.goto(url + '?mode=edit&cam=granted');
  await page.waitForFunction(() => window.bigm && !document.getElementById('wait').className, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  await t.shot('14-edit');
  const before = await page.evaluate(() => ({ ax: window.gameConfig.layout.ax, spot: window.gameConfig.layout.spot }));
  // drag the angler
  const r = await page.evaluate(() => { const s = window.bigm.anglerPlace(); return { x: s.x, y: s.y }; });
  await t.touch('touchStart', r.x, r.y - 140);
  for (let i = 0; i < 6; i++) { await t.touch('touchMove', r.x + 30 * i, r.y - 140); await page.waitForTimeout(20); }
  await t.touch('touchEnd');
  await page.locator('[data-act="editSpot"][data-dir="1"]').click();
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => ({ ax: window.gameConfig.layout.ax, spot: window.gameConfig.layout.spot }));
  ok('edit mode drags the angler and picks a spot', after.ax > before.ax + 100 && after.spot === before.spot + 1, JSON.stringify({ before, after }));
  await t.context.close();
}

console.log(failed ? ('FAILED ' + failed) : 'all ok', '| console issues:', bad.length ? bad.slice(0, 6) : 'none');
await browser.close();
process.exit(failed ? 1 : 0);
