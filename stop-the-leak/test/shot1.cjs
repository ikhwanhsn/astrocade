const { open } = require('./drive.cjs');
(async () => {
  const { b, p, errs } = await open();
  await p.screenshot({ path: '/tmp/s1-title.png' });
  await p.tap('[data-act="play"]');
  await p.waitForTimeout(700);
  await p.screenshot({ path: '/tmp/s2-card.png' });
  await p.waitForTimeout(900);
  await p.screenshot({ path: '/tmp/s3-play.png' });
  // press where the leak is
  const st = await p.evaluate(() => { const s = window.leakgame.sim; const l = s.leaks.find(x => !x.sealed); return l ? { x: l.x, y: l.y, kind: l.kind, n: s.leaks.length } : null; });
  console.log('leak', JSON.stringify(st));
  if (st) {
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: st.x, y: st.y }] });
    await p.waitForTimeout(160);
    await p.screenshot({ path: '/tmp/s4-holding.png' });
    await p.waitForTimeout(300);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(250);
    await p.screenshot({ path: '/tmp/s5-plugged.png' });
  }
  console.log('errors', errs.slice(0, 6));
  await b.close();
})();
