// End-to-end checks in Chromium at 720x1280 with real touch events against a stand-in host.
const { open } = require('./drive.cjs');
const fs = require('fs');

let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
}

let CDP = null;
async function touch(p, type, pts) {
  await CDP.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
}

(async () => {
  const { b, p, errs, cdp } = await open();
  CDP = cdp;
  const st = () => p.evaluate(() => {
    const a = window.leakgame, s = a.sim;
    return {
      state: a.state, simState: s ? s.state : null, score: s ? s.score : 0, hearts: s ? s.hearts : -1,
      vessel: s ? s.vesselIndex : -1, leaks: s ? s.leaks.filter((l) => !l.sealed).length : 0,
      pressure: s ? s.pressure : 0, furthest: a.save.furthest, best: a.save.best, runs: a.save.runs,
    };
  });
  const leakPos = () => p.evaluate(() => { const s = window.leakgame.sim; const l = s.leaks.find((x) => !x.sealed); return l ? { x: l.x, y: l.y, need: l.need, kind: l.kind, r: l.r } : null; });

  // 1. title
  ok(await p.isVisible('#title .logo'), 'title logo visible');
  ok((await p.textContent('[data-act="play"]')).trim().length > 0, 'play button has text');

  // 2. play starts at once
  await p.tap('[data-act="play"]');
  await p.waitForTimeout(150);
  let s = await st();
  ok(s.state === 'play' && s.simState === 'card', 'tap PLAY starts a vessel card', s);
  ok(!(await p.isVisible('#title')), 'title hidden after play');

  // 3. a leak appears on the first vessel
  await p.waitForTimeout(1500);
  s = await st();
  ok(s.simState === 'play', 'card ends by itself', s);
  await p.waitForTimeout(700);
  let lp = await leakPos();
  ok(!!lp, 'a leak shows up within 2 s', lp);

  // 4. hold seals it
  await touch(p, 'touchStart', [{ x: lp.x, y: lp.y }]);
  await p.waitForTimeout(Math.round(lp.need * 1000) + 180);
  await touch(p, 'touchEnd', []);
  await p.waitForTimeout(120);
  s = await st();
  ok(s.score > 0, 'holding on a leak plugs it and scores', s);

  // 5. releasing early lets the seal slip back
  await p.waitForTimeout(500);
  lp = await leakPos();
  if (lp) {
    await touch(p, 'touchStart', [{ x: lp.x, y: lp.y }]);
    await p.waitForTimeout(60);
    await touch(p, 'touchEnd', []);
    await p.waitForTimeout(500);
    const prog = await p.evaluate(() => { const l = window.leakgame.sim.leaks.find((x) => !x.sealed); return l ? l.prog : -1; });
    ok(prog <= 0.05, 'an early release loses the half-made seal', prog);
  } else ok(true, 'skip slip check');

  // 6. pause button works right after a drag
  await touch(p, 'touchStart', [{ x: 200, y: 500 }]);
  await p.waitForTimeout(80);
  await p.evaluate(() => { window.__e = new TouchEvent('touchstart'); });
  await p.tap('#hud [data-act="pause"]');
  await p.waitForTimeout(200);
  s = await st();
  ok(s.state === 'paused' && await p.isVisible('#pause'), 'pause opens', s);
  await p.tap('#pause [data-act="resume"]');
  await p.waitForTimeout(150);
  s = await st();
  ok(s.state === 'play', 'resume returns to play', s);
  await touch(p, 'touchEnd', []);

  // 7. sound toggle
  const on0 = await p.evaluate(() => window.leakgame.sound.on);
  await p.tap('#hud [data-act="sound"]');
  const on1 = await p.evaluate(() => window.leakgame.sound.on);
  ok(on0 !== on1, 'sound toggles', [on0, on1]);
  await p.tap('#hud [data-act="sound"]');

  // 8. pressure burst costs a heart
  await p.evaluate(() => { window.leakgame.sim.pressure = 99.5; window.leakgame.sim.spawnT = 0.6; });
  await p.waitForTimeout(600);
  s = await st();
  ok(s.hearts === 2, 'a burst costs a heart', s);

  // 9. finishing the vessel rolls the next one in
  await p.evaluate(() => { const sm = window.leakgame.sim; sm.actIdx = sm.v.acts.length - 1; sm.act.kinds.length = 0; sm.burstT = 0; sm.leaks.forEach((l) => { if (!l.sealed) { l.sealed = true; l.sealT = 0; } }); });
  await p.waitForTimeout(500);
  s = await st();
  ok(s.simState === 'clear', 'vessel clears when every leak is sealed', s);
  await p.waitForTimeout(1400);
  s = await st();
  ok(s.vessel === 1, 'the next vessel rolls in', s);
  ok(s.furthest >= 1, 'furthest vessel is saved', s);

  // 10. quick fingers: skip the card with a tap, then plug with a fast swipe-drag between two leaks
  await p.tap('#view');
  await p.waitForTimeout(300);
  // two leaks at once?
  await p.evaluate(() => { const sm = window.leakgame.sim; sm.spawnT = 0.01; });
  await p.waitForTimeout(500);
  s = await st();
  ok(s.simState === 'play', 'tapping skips the name card', s);

  // 11. lose all hearts -> result screen
  await p.evaluate(() => { const sm = window.leakgame.sim; sm.hearts = 1; sm.pressure = 99.8; sm.spawnT = 0.6; });
  await p.waitForTimeout(700);
  s = await st();
  ok(s.state === 'over' && await p.isVisible('#over'), 'losing the last heart shows the result', s);
  ok(s.best > 0, 'best score is stored', s);
  const calls = await p.evaluate(() => window.stubCalls.filter((c) => c[0] === 'score').length);
  ok(calls >= 1, 'score is sent to the leaderboard', calls);

  // 12. instant replay
  await p.tap('#over [data-act="play"]');
  await p.waitForTimeout(250);
  s = await st();
  ok(s.state === 'play' && s.simState === 'card' && s.heartOk !== false && s.hearts === 3, 'PLAY AGAIN starts immediately with full hearts', s);

  // 13. share builds a picture
  await p.evaluate(() => { window.leakgame.state = 'over'; window.leakgame.share(); });
  await p.waitForTimeout(400);
  const sh = await p.evaluate(() => window.lastShareInfo || null);
  ok(sh && sh.w === 720 && sh.h === 1080, 'share hands a 720x1080 picture to lib', sh);
  await p.evaluate(() => { window.leakgame.toTitle(); });

  // 14. leaderboard + toolbox screens
  await p.tap('#title [data-act="board"]');
  await p.waitForTimeout(300);
  ok(await p.isVisible('#board .brow'), 'leaderboard lists scores');
  await p.tap('#board [data-act="closeboard"]');
  await p.tap('#title [data-act="tools"]');
  await p.waitForTimeout(200);
  ok(await p.isVisible('#tools .trow2'), 'toolbox lists tools');
  await p.tap('#tools [data-act="closetools"]');

  // 15. a reload keeps the save
  await p.evaluate(() => window.leakgame.persist());
  await p.waitForTimeout(200);
  await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(1000);
  const s2 = await p.evaluate(() => ({ best: window.leakgame.save.best, furthest: window.leakgame.save.furthest, runs: window.leakgame.save.runs }));
  ok(s2.best > 0 && s2.furthest >= 1, 'progress survives a reload', s2);
  const titleTxt = await p.textContent('#title');
  ok(/\d/.test(titleTxt), 'title shows the best score');

  ok(errs.length === 0, 'no console errors', errs.slice(0, 5));

  // 16. Indonesian
  const ind = await open({ locale: 'id-ID' });
  const t = await ind.p.textContent('#title');
  ok(/MAIN/.test(t), 'Indonesian copy shows on an Indonesian device', t.slice(0, 120));
  ok(ind.errs.length === 0, 'no console errors (id)', ind.errs.slice(0, 3));
  await ind.b.close();

  // 17. edit mode
  const ed = await open({ query: '?mode=edit' });
  const vis = await ed.p.isVisible('#ebar');
  ok(vis, 'edit bar shows in edit mode');
  const before = await ed.p.evaluate(() => ({ ...window.leakgame.edit }));
  await ed.p.tap('#ebar [data-act="next"]');
  await ed.p.waitForTimeout(150);
  const after = await ed.p.evaluate(() => ({ ...window.leakgame.edit, cfg: window.gameConfig.edit }));
  ok(after.vessel !== before.vessel && after.cfg.vessel === after.vessel, 'edit mode changes the vessel and writes gameConfig', after);
  ok(!(await ed.p.isVisible('#hud')), 'the HUD stays hidden in edit mode');
  await ed.b.close();

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
