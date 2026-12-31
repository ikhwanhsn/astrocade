// A first-time newcomer's ten-minute session in the real browser, played by a bot with 0.42 s late reactions.
// node test/session.mjs [skill] [seconds] [locale]
import fs from 'node:fs';
import { open } from './drive.mjs';
const skill = process.argv[2] || 'newcomer';
const seconds = Number(process.argv[3] || 600);
const locale = process.argv[4] || 'en-US';
const g = await open({ locale });
await g.page.evaluate(([skill, seconds]) => {
  const SK = {
    clumsy: { delay: 0.55, slip: 0.30, slipFor: 0.34, upg: ['heart', 'chew', 'teacher', 'grace', 'bonus'] },
    newcomer: { delay: 0.42, slip: 0.14, slipFor: 0.26, upg: ['heart', 'chew', 'teacher', 'grace', 'bonus'] },
    casual: { delay: 0.30, slip: 0.05, slipFor: 0.20, upg: ['chew', 'teacher', 'heart', 'grace', 'bonus'] },
    good: { delay: 0.16, slip: 0.01, slipFor: 0.15, upg: ['chew', 'teacher', 'grace', 'bonus', 'heart'] },
  }[skill];
  const a = window.chewgame;
  let rnd = 777; const rand = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
  const log = []; const hist = [];
  const dt = 1 / 60; let T = 0, frames = 0, slipT = 0, chewing = false;
  const origEmit = a.sim.emit;
  // wrap emit per run
  const hook = () => { a.sim.emit = (k, p) => { if (k !== 'chomp' && k !== 'stop' && k !== 'chewStart') log.push({ t: +T.toFixed(1), k, snack: p && p.index, score: a.sim.score, hearts: a.sim.hearts, place: Math.floor(a.sim.snackIndex / 3) }); }; };
  hook();
  a.startRun(); hook();
  while (T < seconds) {
    const sim = a.sim;
    if (a.state === 'over') {
      log.push({ t: +T.toFixed(1), k: 'replay' });
      a.startRun(); hook(); hist.length = 0; chewing = false; sim.setChewing(false);
    } else if (a.state === 'pick') {
      const ch = a.choices || []; if (!ch.length) { log.push({ t: +T.toFixed(1), k: 'BUG pick with no choices' }); a.openPick(); }
      let pick = (a.choices && a.choices[0]) || { id: 'chew' };
      for (const id of SK.upg) { const c = ch.find((x) => x.id === id); if (c) { pick = c; break; } }
      log.push({ t: +T.toFixed(1), k: 'pick', id: pick.id });
      a.action('pick', { getAttribute: () => pick.id }); hist.length = 0; chewing = false;
    } else if (a.state === 'play') {
      const snap = sim.snapshot();
      hist.push({ t: sim.runTime, snap });
      while (hist.length > 2 && hist[1].t <= sim.runTime - SK.delay) hist.shift();
      const old = hist[0].snap;
      let want = false;
      if (old.phase === 'play') {
        if (slipT > 0) { slipT -= dt; want = true; }
        else if (old.eyesOn) { if (rand() < SK.slip * dt * 6) { slipT = SK.slipFor * (0.6 + rand() * 0.8); want = true; } }
        else want = true;
      }
      if (want !== chewing) { sim.setChewing(want); chewing = want; }
    }
    a.tick(dt); frames++;
    if (frames % 20 === 0) a.draw();
    T += dt;
  }
  log.push({ t: +T.toFixed(1), k: 'end', run: a.state, score: a.sim.score, snacks: a.sim.snacksDone, data: JSON.parse(JSON.stringify(a.data)) });
  window.sessionLog = log;
}, [skill, seconds]);
const log = await g.page.evaluate(() => window.sessionLog);
const out = process.env.OUT || '/home/user/.capy/work/test-out'; fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + '/session-' + skill + '-' + (locale === 'id-ID' ? 'id' : 'en') + '.json', JSON.stringify(log, null, 1));
const firsts = {};
for (const e of log) { const key = e.k + (e.k === 'snackDone' ? '' : ''); if (!(key in firsts)) firsts[key] = e.t; }
console.log('session events (' + skill + ', ' + seconds + 's): ' + log.length);
console.log(log.filter((e) => ['snackDone', 'caught', 'replay', 'pick', 'heart'].includes(e.k)).slice(0, 90).map((e) => `${e.t}s ${e.k}${e.snack !== undefined ? '#' + e.snack : ''}${e.fatal ? '!' : ''}`).join('  '));
console.log('end', JSON.stringify(log[log.length - 1]));
console.log('errors', JSON.stringify(g.errors));
await g.browser.close();
