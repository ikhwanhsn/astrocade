// End-to-end UI checks in Chrome at 720x1280 with touch input against the lib stand-in.
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.env.OUT || '/home/user/.capy/work/test-out'; fs.mkdirSync(out, { recursive: true });
const res = [];
const ok = (name, cond, extra) => { res.push({ name, pass: !!cond, extra }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };

// ---------- 1. fresh player, English -------------------------------------
let g = await open({ out });
ok('title visible on load', await g.page.locator('#title:visible').count() === 1);
ok('title children do not say Indonesian', (await g.page.locator('#title').innerText()).toLowerCase().indexOf('sentuh') < 0);
await g.shot('t01-title');
// tap PLAY
await g.tap('[data-act=play]');
await g.step(3);
ok('play starts on tap', (await g.state()).state === 'play');
ok('hud visible', await g.page.locator('#hud:visible').count() === 1);
// hold to chew with a real touch
await g.touch('touchStart', 360, 1000);
await g.step(40); // 0.67 s
let s = await g.state();
ok('holding chews (chew progress grows)', s.chewing === true && s.chew > 0.3, { chew: +s.chew.toFixed(2) });
await g.touch('touchEnd');
await g.step(2);
s = await g.state();
ok('releasing stops chewing at once', s.chewing === false);
// finish the cookie safely: hold only while the teacher is surely writing
let held = false;
for (let k = 0; k < 900; k++) {
  const st = await g.state();
  if (st.state !== 'play') break;
  const m = await g.page.evaluate(() => { const s = window.chewgame.sim; return { phase: s.phase, ts: s.ts, left: s.tDur - s.tTime, peek: s.peek, peekIn: s.peek ? s.peekAt - s.tTime : 99 }; });
  const safe = m.phase === 'play' && m.ts === 'write' && m.left > 0.3 && (!m.peek || m.peekIn > 0.35);
  if (safe && !held) { await g.touch('touchStart', 360, 1000); held = true; }
  if (!safe && held) { await g.touch('touchEnd'); held = false; }
  await g.step(3);
}
if (held) await g.touch('touchEnd');
s = await g.state();
ok('snack completes and opens the upgrade pick', s.state === 'pick' && s.snacksDone === 1, { state: s.state, score: s.score });
await g.shot('t02-pick');
ok('three upgrade cards offered', await g.page.locator('#pick .card:visible').count() === 3);
const before = s.snack;
await g.tap('#pick .card');
await g.step(2);
s = await g.state();
ok('picking an upgrade starts the next snack at once', s.state === 'play' && s.snack === before + 1);
// pause button right after a drag/touch drag
await g.touch('touchStart', 360, 1000);
await g.touch('touchMove', 380, 980);
await g.touch('touchEnd');
await g.tap('#btnPause');
ok('pause button works right after dragging', (await g.state()).state === 'pause');
ok('pause panel visible', await g.page.locator('#pause:visible').count() === 1);
await g.shot('t03-pause');
// sound toggle in pause
const soundBefore = (await g.state()).data.set.sound;
await g.tap('#pause [data-act=sound]');
ok('sound toggle flips', (await g.state()).data.set.sound === !soundBefore);
await g.tap('#pause [data-act=sound]');
await g.tap('#pause [data-act=resume]');
ok('resume returns to play', (await g.state()).state === 'play');
// HUD sound button
await g.tap('#btnSound');
ok('hud sound button flips', (await g.state()).data.set.sound === false);
await g.tap('#btnSound');

// force a catch to prove losing a heart and the shout
const heartsBefore = (await g.state()).hearts;
await g.page.evaluate(() => { const a = window.chewgame, sim = a.sim; sim.phase = 'play'; sim.ts = 'watch'; sim.tTime = 0; sim.tDur = 2; sim.bitesLeft = 3; sim.chewing = true; sim.exposure = 2; sim.update(0.016); a.tick(0.016); a.draw(); });
s = await g.state();
ok('chewing during watch gets caught and costs a heart', s.hearts === heartsBefore - 1 && s.phase === 'caught', { hearts: s.hearts, before: heartsBefore, phase: s.phase });
await g.shot('t04-caught');
await g.step(90);
ok('teacher resumes writing after a catch', (await g.state()).phase === 'play');

// losing: force three catches in a row
for (let i = 0; i < 3; i++) {
  await g.page.evaluate(() => { const a = window.chewgame, sim = a.sim; if (sim.phase !== 'play') return; sim.ts = 'watch'; sim.tTime = 0; sim.tDur = 2; sim.chewing = true; sim.exposure = 2; sim.update(0.016); a.tick(0.016); a.draw(); });
  await g.step(95);
}
s = await g.state();
ok('three catches end the run in DETENTION', s.state === 'over', { state: s.state, hearts: s.hearts });
ok('score submitted to the leaderboard', (await g.calls('score')).length >= 1, await g.calls('score'));
await g.shot('t05-over');
// share from the result screen
await g.tap('#over [data-act=share]');
await g.page.waitForTimeout(150);
const info = await g.page.evaluate(() => window.lastShareInfo);
ok('share gets a 720x1080 picture and text', info && info.w === 720 && info.h === 1080 && info.text.length > 5, info);
const shareData = await g.page.evaluate(() => window.lastShare);
fs.writeFileSync(out + '/t06-share.jpg', Buffer.from(shareData.split(',')[1], 'base64'));
// top panel
await g.tap('#over [data-act=board]');
await g.page.waitForTimeout(200);
ok('leaderboard panel lists entries', await g.page.locator('#board .blist li:visible').count() > 0);
await g.shot('t07-board');
await g.tap('[data-act=closeBoard]');
// instant replay
const prevRuns = s.data.runs;
await g.tap('#over [data-act=again]');
await g.step(3);
s = await g.state();
ok('ONE MORE restarts at once', s.state === 'play' && s.snacksDone === 0 && s.data.runs === prevRuns + 1, { state: s.state, done: s.snacksDone, runs: s.data.runs, prevRuns });
// back to menu
await g.tap('#btnPause');
await g.tap('#pause [data-act=menu]');
ok('menu returns to title', (await g.state()).state === 'title');
await g.shot('t08-title-best');
// looks
await g.tap('#title [data-act=looks]');
ok('looks panel opens with locked entries', await g.page.locator('#looks .lcard.lock:visible').count() > 0);
await g.tap('[data-act=closeLooks]');
ok('no console errors (english pass)', g.errors.length === 0, g.errors);
// ---------- 2. reload keeps progress --------------------------------------
await g.page.reload();
await g.page.waitForFunction(() => window.chewgame && window.chewgame.state !== 'load', null, { timeout: 20000 });
await g.page.waitForTimeout(250);
s = await g.state();
ok('save survives a reload (best score)', s.data.best > 0, { best: s.data.best });
ok('save survives a reload (runs)', s.data.runs >= 2, { runs: s.data.runs });
ok('unlocked look survives a reload', s.data.looks.length >= 1, s.data.looks);
const titleAfter = await g.page.locator('#title').innerText();
ok('title shows the saved best', titleAfter.indexOf(String(s.data.best)) >= 0, titleAfter.slice(0, 60));
await g.browser.close();

// ---------- 3. Indonesian locale ------------------------------------------
g = await open({ out, locale: 'id-ID', save: { v: 1, best: 0, bestSnack: 7, looks: ['chomper', 'chef', 'ninja'], look: 'ninja', runs: 4, daily: { d: '', best: 0 }, set: { sound: true, buzz: true } } });
ok('indonesian title', (await g.page.locator('#title').innerText()).indexOf('KUNYAH') >= 0);
await g.shot('t09-title-id');
await g.tap('[data-act=play]');
await g.step(2);
const hint = await g.page.locator('#hint').innerText();
ok('indonesian hint', /TAHAN|BERHENTI/.test(hint), hint);
await g.shot('t10-play-id');
await g.browser.close();

// ---------- 4. edit mode --------------------------------------------------
g = await open({ out, query: '?mode=edit' });
ok('edit mode shows its bar', await g.page.locator('#edbar:visible').count() > 0);
s = await g.state();
ok('edit mode does not start a run', s.state === 'edit');
const room0 = await g.page.evaluate(() => window.gameConfig.edit.place);
await g.tap('[data-ed=roomNext]');
ok('edit mode switches room', (await g.page.evaluate(() => window.gameConfig.edit.place)) === room0 + 1);
// drag the kid
const kid0 = await g.page.evaluate(() => window.gameConfig.edit.kidX);
await g.touch('touchStart', kid0, 735); await g.touch('touchMove', kid0 + 90, 735); await g.touch('touchEnd');
await g.page.waitForTimeout(80);
const kid1 = await g.page.evaluate(() => window.gameConfig.edit.kidX);
ok('dragging the kid writes to gameConfig.edit', kid1 > kid0, { kid0, kid1 });
await g.page.evaluate(() => { const a = window.chewgame; a.draw(); });
await g.shot('t11-edit');
ok('no console errors (edit)', g.errors.length === 0, g.errors);
await g.browser.close();

const failed = res.filter((r) => !r.pass);
console.log('\n' + (res.length - failed.length) + '/' + res.length + ' passed');
fs.writeFileSync(out + '/touch-results.json', JSON.stringify(res, null, 2));
if (failed.length) process.exit(1);
