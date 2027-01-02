// Report screenshots: node test/shots.cjs <folder>
const { open } = require('./drive.cjs');
const fs = require('fs'), path = require('path');
const folder = process.argv[2] || '/tmp/shots';
fs.mkdirSync(folder, { recursive: true });
(async () => {
  const { b, p, cdp, errs } = await open();
  const shot = (n) => p.screenshot({ path: path.join(folder, n + '.png') });
  await p.waitForTimeout(600);
  await shot('01-title');
  await p.tap('#title [data-act="play"]');
  await p.waitForTimeout(900);
  await shot('02-vessel-card');
  await p.waitForTimeout(700);
  // hold a leak
  const lp = await p.evaluate(() => { const s = window.leakgame.sim; const l = s.leaks.find((x) => !x.sealed); return l ? { x: l.x, y: l.y, need: l.need } : null; });
  if (lp) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lp.x, y: lp.y }] });
    await p.waitForTimeout(Math.round(lp.need * 1000 * 0.6));
    await shot('03-holding');
    await p.waitForTimeout(Math.round(lp.need * 1000 * 0.5) + 200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(200);
    await shot('04-plugged');
  }
  // surprise: the fish tank spitter + a scared face
  await p.evaluate(() => { const a = window.leakgame; a.sim.startVessel(5); a.sim.state = 'play'; a.sim.loadAct(2); a.sim.act.conc = 3; a.sim.spawnT = 0; a.sim.pressure = 71; a.tut = 99; });
  await p.waitForTimeout(2600);
  await shot('05-surprise-fishtank');
  // boss floodgate on the dam
  await p.evaluate(() => { const a = window.leakgame; a.sim.startVessel(9); a.sim.state = 'play'; a.sim.actIdx = 2; a.sim.loadAct(2); a.sim.act.kinds = ['gate', 'spray']; a.sim.act.conc = 2; a.sim.spawnT = 0; a.sim.pressure = 64; a.hudTick(); });
  await p.waitForTimeout(1400);
  await shot('06-surprise-floodgate');
  // vessel cleared
  await p.evaluate(() => { const a = window.leakgame; a.sim.startVessel(2); a.sim.state = 'play'; a.sim.actIdx = 2; a.sim.loadAct(2); a.sim.act.kinds = []; a.sim.leaks.forEach((l) => { l.sealed = true; }); a.hudTick(); });
  await p.waitForTimeout(500);
  await shot('07-vessel-saved');
  await p.waitForTimeout(1900);
  await shot('08-next-vessel-card');
  // game over
  await p.evaluate(() => { const a = window.leakgame; a.sim.state = 'play'; a.sim.hearts = 1; a.sim.pressure = 99.9; a.sim.spawnT = 0; a.sim.burstT = 0; });
  await p.waitForTimeout(1200);
  await shot('09-result');
  // board + tools from title
  await p.evaluate(() => { const a = window.leakgame; a.save.furthest = 6; a.save.best = 18450; a.toTitle(); a.ui.title({ best: 18450, dailyName: 'Giant Dam', startName: 'Water Tower' }); });
  await p.waitForTimeout(200);
  await shot('10-title-with-progress');
  await p.tap('#title [data-act="tools"]');
  await p.waitForTimeout(300);
  await shot('11-toolbox');
  await p.tap('#tools [data-act="closetools"]');
  await p.tap('#title [data-act="board"]');
  await p.waitForTimeout(500);
  await shot('12-leaderboard');
  console.log('errors', errs.length ? errs.slice(0, 4) : 'none');
  await b.close();

  // edit mode
  const ed = await open({ query: '?mode=edit' });
  await ed.p.waitForTimeout(500);
  await ed.p.screenshot({ path: path.join(folder, '13-edit-mode.png') });
  await ed.b.close();
})();
