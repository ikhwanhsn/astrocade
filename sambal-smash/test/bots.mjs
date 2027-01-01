// Headless players of different skill, to check fairness and pacing of the rules.
// node test/bots.mjs [runs] [seconds]
import { SambalSim, COBEK_R } from '../src/sim.js';

const runs = Number(process.argv[2] || 60);
const limit = Number(process.argv[3] || 600);

// speed: how fast the thumb circles (px/s); delay: reaction time; lead: how early the
// player decides to let go (compensating for their own reaction); noise: judgement error.
const SKILLS = {
  pemula: { speed: 520, delay: 0.3, radius: 105, lead: 0.04, noise: 0.055 },
  biasa: { speed: 800, delay: 0.27, radius: 125, lead: 0.08, noise: 0.03 },
  jago: { speed: 1150, delay: 0.18, radius: 140, lead: 0.11, noise: 0.015 },
};

function playRun(skillName, seed) {
  const sk = SKILLS[skillName];
  const sim = new SambalSim({ hearts: 3 });
  sim.newRun(0, 0, seed);
  let t = 0, angle = 0;
  const history = [];
  let servePending = 0, px = 0, py = 0, botIdx = 0;
  const log = { serves: [], firstServe: 0 };
  let lastOrderKey = '';
  const dt = 1 / 60;
  while (t < limit && sim.phase !== 'over') {
    const o = sim.order;
    const key = sim.placeIdx + ':' + sim.orderIdx + ':' + sim.phase;
    if (key !== lastOrderKey) { lastOrderKey = key; if (sim.phase === 'order') { history.length = 0; servePending = 0; } }
    const g = sim.meter();
    history.push(g);
    while (history.length > Math.ceil(sk.delay / dt) + 1) history.shift();
    const seen = history[0];
    let pestle = { x: 0, y: 0, r: 64, speed: 0, active: false };
    if (sim.phase === 'order') {
      const noise = Math.sin(seed * 13.7 + log.serves.length * 7.1 + sim.placeIdx * 3.3) * sk.noise;
      const target = o.center - sk.lead + noise;
      let serveNow = false;
      if (servePending > 0) {
        servePending -= dt;
        if (servePending <= 0) serveNow = true;
      } else if (seen >= target) {
        servePending = sk.delay;
      }
      if (serveNow) {
        const res = sim.serve();
        log.serves.push({ place: sim.placeIdx, idx: sim.orderIdx, q: res.quality, pts: res.points, t: +t.toFixed(1), meter: +g.toFixed(2), tex: o.tex, half: o.half, dc: +(g - o.center).toFixed(3) });
        if (!log.firstServe) log.firstServe = t;
      } else {
        // rub the nearest chunk, then the next one: the way a thumb chases pieces round the cobek
        if (sim.chunks.length) {
          const c = sim.chunks[botIdx % sim.chunks.length];
          const dx = c.x - px, dy = c.y - py;
          const d = Math.hypot(dx, dy);
          if (d < 5) botIdx++;
          else {
            const step = Math.min(d, sk.speed * dt);
            px += (dx / d) * step; py += (dy / d) * step;
          }
          const lim = COBEK_R - 16;
          const dd = Math.hypot(px, py);
          if (dd > lim) { px = px / dd * lim; py = py / dd * lim; }
          pestle = { x: px, y: py, r: 58, speed: sk.speed, active: true };
        }
      }
    }
    sim.update(dt, pestle);
    if (sim.phase === 'placeclear' && sim.timer <= 0) sim.nextPlace();
    t += dt;
  }
  return { skill: skillName, score: sim.score, t: +t.toFixed(1), place: sim.placeIdx, lap: sim.lap, served: sim.served, hearts: sim.hearts, mantap: sim.stats.mantap, fails: sim.stats.failures, serves: log.serves, firstServe: log.firstServe };
}

for (const sk of Object.keys(SKILLS)) {
  const res = [];
  for (let i = 0; i < runs; i++) res.push(playRun(sk, 1000 + i * 37));
  const avg = (f) => (res.reduce((s, r) => s + f(r), 0) / res.length);
  const places = {};
  for (const r of res) places[r.place] = (places[r.place] || 0) + 1;
  const totalServes = res.reduce((s, r) => s + r.serves.length, 0);
  const q = { mantap: 0, enak: 0, kurang: 0, lembek: 0, telat: 0 };
  for (const r of res) for (const sv of r.serves) q[sv.q]++;
  const times = res.map((r) => r.serves.length ? r.serves[r.serves.length - 1].t : 0).sort((a, b) => a - b);
  console.log(sk.padEnd(7), 'survive', (times[Math.floor(times.length / 2)]).toFixed(0) + 's',
    'score', avg((r) => r.score).toFixed(0), 'place', avg((r) => r.place).toFixed(2), 'served', avg((r) => r.served).toFixed(1),
    '|', Object.entries(q).map(([k, v]) => k + ' ' + Math.round(100 * v / Math.max(1, totalServes)) + '%').join(' '),
    '| reached', JSON.stringify(places));
}
const sample = playRun('biasa', 1000);
console.log('\nbiasa run:', sample.serves.slice(0, 24).map((s) => s.t + 's p' + s.place + '#' + s.idx + ' ' + s.tex + ' ' + s.q + ' d' + s.dc + '/h' + s.half.toFixed(3)).join(' | '));
