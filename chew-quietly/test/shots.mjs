// Report screenshots. node test/shots.mjs <out folder>
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.argv[2] || '/home/user/.capy/work/shots'; fs.mkdirSync(out, { recursive: true });
const g = await open({ out });
const setSim = (fn) => g.page.evaluate((src) => { const a = window.chewgame; new Function('a', 'sim', src)(a, a.sim); a.draw(); }, fn);
await g.shot('01-start');
// play: sandwich, mid-chew with big cheeks
await g.tap('[data-act=play]');
await setSim(`sim.beginSnack(2); a.boardLines = 3; sim.ts='write'; sim.tTime=1.2; sim.tDur=4.0; sim.bitesDone=2; sim.chew=0.62; sim.chewing=true; a.snackPop=0; a.tick(0.016);`);
await g.shot('02-play');
// turning: the "!" warning
await setSim(`sim.chewing=false; sim.ts='turn'; sim.tTime=sim.tDur*0.45; a.tick(0.001);`);
await g.shot('03-turning');
// watching: teacher facing, red frame
await setSim(`sim.ts='watch'; sim.tTime=0.2; sim.tDur=1.8; sim.chewing=false; a.tick(0.001);`);
await g.shot('04-watching');
// surprise: snack 9 (burger tower) in the Cafeteria, daily x2, mid chew
await setSim(`sim.beginSnack(9); sim.double=true; a.boardLines=2; sim.bitesDone=3; sim.chew=0.8; sim.chewing=true; a.snackPop=0.5; a.tick(0.016);`);
await g.shot('05-surprise-burger');
// the gulp moment
await setSim(`sim.chew=0.99; sim.bitesLeft=2; sim.chewing=true; sim.update(0.05); a.tick(0.016); a.swallowT=0.3; a.tick(0.001);`);
await g.shot('06-gulp');
// caught
await setSim(`sim.chewing=true; sim.ts='watch'; sim.tTime=0; sim.tDur=2; sim.exposure=1; sim.update(0.016); a.shoutT=1.1; a.flash=0.8; a.shake=0.6; a.tick(0.001);`);
await g.shot('07-caught');
// close call
await setSim(`const s=sim; s.hearts=3; s.phase='play'; s.startWrite(3,false); s._enter('turn', 1.0); s.tTime=0.86; s.chewing=true; s.setChewing(false); a.slowT=0.2; a.tick(0.001);`);
await g.shot('08-close-call');
// pick
await setSim(`const s=sim; s.phase='play'; s.beginSnack(4); s.bitesLeft=1; s.chew=0.95; s.chewing=true; s.ts='write'; s.tTime=0.1; s.tDur=4; s.update(0.02); a.tick(0.001);`);
await g.shot('09-pick');
// over
await setSim(`a.startRun(); const s=sim; s.beginSnack(11); s.snacksDone=11; s.score=12840; s.hearts=1; s.caught(); a.shoutT=1.0; a.tick(0.016); for(let i=0;i<90;i++) a.tick(1/60);`);
await g.shot('10-over');
// board
await g.tap('[data-act=board]');
await g.page.waitForTimeout(300);
await g.shot('11-board');
await g.tap('[data-act=closeBoard]');
// looks
await g.tap('[data-act=menu]');
await g.tap('[data-act=looks]');
await g.shot('12-looks');
await g.tap('[data-act=closeLooks]');
await g.shot('13-title-with-best');
// share image
const share = await g.page.evaluate(() => { const a = window.chewgame; a.startRun(); a.sim.beginSnack(10); a.sim.score = 5400; const c = a.makeShare(false); return c.toDataURL('image/jpeg', 0.9); });
fs.writeFileSync(out + '/14-share-card.jpg', Buffer.from(share.split(',')[1], 'base64'));
console.log('errors', JSON.stringify(g.errors));
await g.browser.close();
