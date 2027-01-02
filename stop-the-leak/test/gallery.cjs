// Screenshots every vessel in play, at a moment with leaks on screen (for art review).
const { open } = require('./drive.cjs');
const fs = require('fs');
(async () => {
  const { b, p, errs } = await open();
  await p.tap('[data-act="play"]');
  await p.waitForTimeout(300);
  const n = await p.evaluate(() => 11);
  for (let i = 0; i < n; i++) {
    await p.evaluate((i) => { const a = window.leakgame; a.sim.startVessel(i); a.sim.state = 'play'; a.sim.stateT = 0; a.sim.loadAct(0); a.sim.spawnT = 0.05; a.sim.act.conc = 3; a.sim.act.kinds.unshift('spray'); a.tut = 99; a.hudTick(); }, i);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `/tmp/gallery/${String(i).padStart(2,'0')}.png` });
  }
  console.log('errors', errs.slice(0, 6));
  await b.close();
})();
