// A ten-minute first visit played by a simulated newcomer, stepped at 60 fps inside the page.
// Writes the timeline of what is new, and the lengths of any flat stretches.
// node test/session.mjs [skill: clumsy|newcomer|average|good] [seconds] [outfile] [lang]
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const skillName = process.argv[2] || 'newcomer';
const total = Number(process.argv[3] || 600);
const outFile = process.argv[4] || '/tmp/session-' + skillName + '.json';
const locale = (process.argv[5] || 'en') === 'id' ? 'id-ID' : 'en-US';

const SKILLS = {
  clumsy: { delay: 0.5, hand: 240, dodge: 0.4, eager: 0.5 },
  newcomer: { delay: 0.3, hand: 400, dodge: 0.8, eager: 0.9 },
  average: { delay: 0.3, hand: 620, dodge: 1.0, eager: 1.3 },
  good: { delay: 0.16, hand: 900, dodge: 1.2, eager: 1.8 },
};
const skill = SKILLS[skillName];

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/local/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true, locale });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/');
await page.waitForFunction(() => window.kite && window.kite.raf, null, { timeout: 15000 });
await page.waitForTimeout(500);

const res = await page.evaluate(async ({ skill, total }) => {
  const app = window.kite;
  app.manual = true;
  app.sfx.setOn(false);
  await app.prog.load();
  await new Promise((r) => setTimeout(r, 60));
  const SKY = { x0: 54, x1: 666, y0: 112, y1: 1000 };
  const SHARP = { hunter: 1, boss: 1 };
  const dt = 1 / 60;
  const log = [];
  const timeline = [];
  let t = 0;
  let hist = [];
  let drag = null;
  let markLast = null;
  let seenFoes = {};
  let seenPlaces = {};
  let runs = 0;
  let deadAt = -1;
  const ni = (label) => timeline.push({ t: Math.round(t * 10) / 10, label });

  if (app.lang !== 'id' && document.documentElement.lang === 'id') app.lang = 'id';

  const tick = (dt) => { app.tick(dt); };

  while (t < total) {
    const sim = app.sim;
    if (app.state === 'result') {
      if (deadAt < 0) deadAt = t + 1.6;
      if (t >= deadAt) { deadAt = -1; runs++; app.pressBtn({ id: 'restart' }); hist = []; if (drag) drag = null; }
      tick(dt);
      t += dt;
      continue;
    }
    if (app.state !== 'play') { tick(dt); t += dt; continue; }
    const k = sim.kite;
    hist.push({ t, px: k.x, py: k.y, foes: sim.foes.filter((f) => !f.dead && !f.falling).map((f) => ({ x: f.x, y: f.y, kind: f.kind, r: f.r, blade: f.blade, ax: f.anchorX, ay: f.anchorY, diving: !!f.diving })) });
    let mem = hist[0];
    for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= t - skill.delay) { mem = hist[i]; break; }
    let dangerX = 0, dangerY = 0;
    for (const f of mem.foes) {
      if (!SHARP[f.kind] || !skill.dodge) continue;
      const dx = f.ax - f.x, dy = f.ay - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const bx = f.x + (dx / d) * f.blade, by = f.y + (dy / d) * f.blade;
      const ddx = bx - f.x, ddy = by - f.y;
      const L = ddx * ddx + ddy * ddy || 1;
      let tt = ((mem.px - f.x) * ddx + (mem.py - f.y) * ddy) / L;
      tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
      const cx = f.x + ddx * tt, cy = f.y + ddy * tt;
      const dist = Math.hypot(mem.px - cx, mem.py - cy);
      const fd = Math.hypot(mem.px - f.x, mem.py - f.y);
      if (f.diving && fd < 520) {
        let ex = (mem.px - f.x) / (fd || 1), ey = (mem.py - f.y) / (fd || 1);
        if (mem.px < SKY.x0 + 110) ex = Math.abs(ex) + 0.6;
        if (mem.px > SKY.x1 - 110) ex = -Math.abs(ex) - 0.6;
        if (mem.py < SKY.y0 + 80) ey = Math.abs(ey) + 0.4;
        dangerX += ex * 1400 * skill.dodge;
        dangerY += ey * 700 * skill.dodge;
      }
      if (dist < 130) {
        dangerX += ((mem.px - cx) / (dist || 1)) * 900 * skill.dodge;
        dangerY += ((mem.py - cy) / (dist || 1)) * 500 * skill.dodge;
      }
    }
    let best = null, bestD = 1e9;
    for (const f of mem.foes) {
      if (SHARP[f.kind] && (f.diving || f.y < SKY.y0 + 130)) continue;
      const adx = f.x - 360, ady = f.y - 1152;
      const ad = Math.hypot(adx, ady) || 1;
      const gap = 120 + (f.r || 28) * 0.5;
      if (ad < gap - 60) continue;
      const hx = Math.min(SKY.x1 - 16, Math.max(SKY.x0 + 16, f.x + (adx / ad) * gap));
      const hy = Math.max(SKY.y0 + 12, f.y + (ady / ad) * gap);
      const d = Math.hypot(hx - mem.px, hy - mem.py);
      if (d < bestD) { bestD = d; best = { x: hx, y: hy }; }
    }
    let tx = k.tx, ty = k.ty;
    if (Math.abs(dangerX) + Math.abs(dangerY) > 60) { tx = k.tx + dangerX * 1.2; ty = k.ty + dangerY * 1.2; }
    else if (best) { tx += (best.x - tx) * Math.min(1, dt * 6 * skill.eager); ty += (best.y - ty) * Math.min(1, dt * 6 * skill.eager); }
    // the finger moves at a limited speed and drags the kite target
    if (!drag) { sim.pointerDown(k.tx, k.ty); drag = { px: sim.drag.px, py: sim.drag.py, kx: sim.drag.kx, ky: sim.drag.ky }; }
    let fx = drag.px + (tx - drag.kx) / 1.3;
    let fy = drag.py + (ty - drag.ky) / 1.3;
    const curX = drag.px + (k.tx - drag.kx) / 1.3;
    const curY = drag.py + (k.ty - drag.ky) / 1.3;
    const ddx = fx - curX, ddy = fy - curY;
    const dd = Math.hypot(ddx, ddy);
    const step = Math.min(dd, skill.hand * dt);
    if (dd > 0.01) {
      fx = curX + (ddx / dd) * step;
      fy = curY + (ddy / dd) * step;
    }
    sim.pointerMove(fx, fy);

    const before = sim.events.length;
    tick(dt);
    t += dt;
    // read what happened
    for (const e of log.slice(markLast)) {}
    markLast = log.length;
    // timeline from the app log
    const L = app.log;
    while (log.length < L.length) { log.push(L[log.length]); }
    if (sim.placeIdx !== undefined) {
      if (!seenPlaces[sim.placeIdx + ':' + sim.lap]) { seenPlaces[sim.placeIdx + ':' + sim.lap] = 1; ni('place ' + sim.placeIdx + ' (lap ' + sim.lap + ')'); }
      for (const f of sim.foes) {
        if (!f.dead && !seenFoes[f.kind]) { seenFoes[f.kind] = 1; ni('first ' + f.kind + ' kite'); }
      }
    }
    if (hist.length > 200) hist.splice(0, 100);
  }
  let info = { t, runs, score: app.sim.score, cuts: app.sim.cuts, place: app.sim.placeIdx, coins: app.prog.data.coins, best: app.prog.data.best, owned: app.prog.data.owned, errors: 0 };
  // collapse the log to the events that matter for a timeline
  const keep = ['cut', 'combo', 'hurt', 'clear', 'place', 'newfoe', 'catch', 'run', 'result'];
  const ev = log.filter((e) => keep.indexOf(e.e) >= 0);
  return { info, timeline, log: ev, full: app.log };
}, { skill, total });

console.log('SESSION', skillName, JSON.stringify(res.info));
console.log('--- timeline');
console.log(res.timeline.map((x) => x.t + ' ' + x.label).join('\n'));
// flat stretches: the longest gap between "new" things
const marks = res.timeline.map((x) => x.t);
let gaps = [];
for (let i = 1; i < marks.length; i++) gaps.push({ from: marks[i - 1], to: marks[i], gap: +(marks[i] - marks[i - 1]).toFixed(1), what: res.timeline[i].label });
gaps.sort((a, b) => b.gap - a.gap);
console.log('longest quiet stretches:', JSON.stringify(gaps.slice(0, 6)));
const firstEvents = res.log.slice(0, 60).map((e) => e.t + ':' + e.e + (e.a ? '(' + e.a + ')' : '') + (e.b ? ' x' + e.b : '')).join(' ');
console.log('first events:', firstEvents);
console.log('errors', JSON.stringify(errors));
fs.writeFileSync(outFile, JSON.stringify({ info: res.info, timeline: res.timeline, gaps: gaps.slice(0, 12), log: res.log, full: res.full }, null, 1));
await browser.close();
