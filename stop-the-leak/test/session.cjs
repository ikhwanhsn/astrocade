// A simulated player that plays in real Chromium with touch events, hands `reaction` seconds late.
// Usage: node test/session.cjs <skill> <seconds> [startVessel]
const { open } = require('./drive.cjs');
const path = require('path');
const SKILLS = {
  first: { reaction: 0.45, aim: 34, hesitate: 0.35, critter: 0.6 },
  clumsy: { reaction: 0.3, aim: 30, hesitate: 0.22, critter: 0.75 },
  newcomer: { reaction: 0.3, aim: 18, hesitate: 0.1, critter: 0.9 },
  casual: { reaction: 0.22, aim: 12, hesitate: 0.05, critter: 0.97 },
  good: { reaction: 0.14, aim: 7, hesitate: 0.02, critter: 1 },
};
const SK = SKILLS[process.argv[2] || 'newcomer'];
const SECONDS = Number(process.argv[3] || 150);
const START = Number(process.argv[4] || 0);
const REPLAY = process.env.REPLAY !== '0';
const PRESS = 1.1 / SK.reaction; // weights
function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

(async () => {
  const { b, p, cdp, errs } = await open();
  await p.evaluate((st) => { const a = window.leakgame; a.save.furthest = st; a.save.runs = 0; a.startRun(); }, START);
  const REC = process.env.RECORD || '';
  if (REC) require('fs').mkdirSync(REC, { recursive: true });
  let shotN = 0, lastShot = 0;
  const t0 = Date.now();
  const hist = [];
  const log = [];
  const seen = {};
  let touching = false, tx = 0, ty = 0;
  let decision = null, tapUntil = 0, wrongUntil = 0;
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const down = async (x, y) => { await send('touchStart', [{ x, y }]); touching = true; tx = x; ty = y; };
  const move = async (x, y) => { if (!touching) return down(x, y); await send('touchMove', [{ x, y }]); tx = x; ty = y; };
  const up = async () => { if (!touching) return; await send('touchEnd', []); touching = false; };

  let lastVessel = -2, vesselStart = 0;
  while (Date.now() - t0 < SECONDS * 1000) {
    const t = (Date.now() - t0) / 1000;
    const st = await p.evaluate(() => {
      const a = window.leakgame, s = a.sim;
      if (!s) return null;
      return {
        state: a.state, simState: s.state, stateT: s.stateT, t: performance.now() / 1000,
        vessel: s.vesselIndex, hearts: s.hearts, score: s.score, pressure: s.pressure, inPlay: s.state === 'play',
        leaks: s.leaks.filter((l) => !l.sealed).map((l) => ({ id: l.id, x: l.x, y: l.y, kind: l.kind, r: l.r, need: l.need })),
        critters: s.critters.filter((c) => c.t > 0.1).map((c) => ({ x: c.x, y: c.y })),
        act: s.actIdx,
      };
    });
    if (!st) break;
    if (st.state === 'over') {
      log.push({ t: +t.toFixed(1), what: 'over', vessel: st.vessel, score: st.score });
      console.log(JSON.stringify(log[log.length - 1]));
      if (REPLAY) {
        await up();
        await p.waitForTimeout(700);
        await p.tap('#over [data-act="play"]');
        await p.waitForTimeout(300);
        hist.length = 0; decision = null; tapUntil = 0; wrongUntil = 0; seen && Object.keys(seen).forEach((k) => delete seen[k]);
        log.push({ t: +t.toFixed(1), what: 'replay' });
        console.log(JSON.stringify(log[log.length - 1]));
        lastVessel = -2;
        continue;
      }
      break;
    }
    if (st.vessel !== lastVessel) {
      if (lastVessel >= 0) { const e = { t: +t.toFixed(1), what: 'vessel-done', idx: lastVessel, took: +(t - vesselStart).toFixed(1), hearts: st.hearts, score: st.score }; log.push(e); console.log(JSON.stringify(e)); }
      lastVessel = st.vessel; vesselStart = t;
      log.push({ t: +t.toFixed(1), what: 'vessel-start', idx: st.vessel });
      console.log(JSON.stringify(log[log.length - 1]));
    }
    // new things
    for (const l of st.leaks) if (!seen[l.kind]) { seen[l.kind] = t; const e = { t: +t.toFixed(1), what: 'new-leak', kind: l.kind, vessel: st.vessel }; log.push(e); console.log(JSON.stringify(e)); }
    if (st.simState === 'clear' && !log.some((x) => x.what === 'clear' && x.v === st.vessel)) { log.push({ t: +t.toFixed(1), what: 'clear', v: st.vessel }); console.log(JSON.stringify(log[log.length - 1])); }
    if (REC && t - lastShot >= 1 / 6) { lastShot = t; await p.screenshot({ path: path.join(REC, 'f_' + String(shotN++).padStart(4, '0') + '.png') }); }
    if (st.simState === 'card') { if (touching && !tapUntil) { await up(); } await p.waitForTimeout(60); continue; }

    hist.push({ t, leaks: st.leaks, critters: st.critters });
    while (hist.length > 1 && hist[0].t < t - SK.reaction) hist.shift();
    const obs = hist[0];
    if (tapUntil > 0) {
      if (t >= tapUntil) { tapUntil = 0; await up(); decision = null; }
      await p.waitForTimeout(25);
      continue;
    }
    if (obs && t >= wrongUntil) {
      if (obs.critters.length && Math.random() < SK.critter) {
        const c = obs.critters[0];
        await down(c.x + gauss() * SK.aim * 0.5, c.y + gauss() * SK.aim * 0.5);
        tapUntil = t + 0.12;
        await p.waitForTimeout(25);
        continue;
      }
      const cur = decision && obs.leaks.find((l) => l.id === decision.id);
      if (!cur) {
        let best = null, bs = -1;
        for (const l of obs.leaks) {
          const w = { drip: 1.5 / 0.3, spray: 3.1 / 0.52, geyser: 6.2 / 1.1 + 1.5, crawl: 2.8 / 0.44, spitter: 2.5 / 0.58, crack: 3.4 / 0.55, gate: 5 / 0.85 + 4 }[l.kind] || 1;
          if (w > bs) { bs = w; best = l; }
        }
        if (best) {
          if (Math.random() < SK.hesitate) wrongUntil = t + 0.15 + Math.random() * 0.2;
          else decision = { id: best.id, x: best.x + gauss() * SK.aim, y: best.y + gauss() * SK.aim };
        } else decision = null;
      } else {
        decision.x = cur.x + gauss() * SK.aim * 0.35;
        decision.y = cur.y + gauss() * SK.aim * 0.35;
      }
      if (decision) await move(decision.x, decision.y); else await up();
    }
    await p.waitForTimeout(25);
  }
  await up();
  console.log('errors:', errs.length ? JSON.stringify(errs.slice(0, 4)) : 'none');
  await b.close();
})();
