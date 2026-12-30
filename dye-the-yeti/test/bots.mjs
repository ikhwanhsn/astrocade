// node test/bots.mjs : simulated players of different judgement and reaction speed play with the real
// paint and scoring code. Every action waits for a reaction time, so 0.3 s late hands are included.
import { Vat, TUBES, matchOf } from '../src/paint.js';
import { wishFor, starsFor, pointsFor, WISHES_PER_STAGE } from '../src/progress.js';

const RGB = Object.fromEntries(TUBES.map((t) => [t.id, t.rgb]));
const SKILLS = {
  perfect:   { lag: 0.25, tapGap: 0.24, stirRate: 1.5, stopUniform: 0.9,  maxStir: 5, mistake: 0.0, fix: 0.9, stopMatch: 0.95, resetBelow: 0.8 },
  newcomer:  { lag: 0.30, tapGap: 0.30, stirRate: 1.3, stopUniform: 0.88, maxStir: 6, mistake: 0.10, fix: 0.7, stopMatch: 0.93, resetBelow: 0.8 },
  casual:    { lag: 0.30, tapGap: 0.35, stirRate: 1.15, stopUniform: 0.8, maxStir: 5, mistake: 0.2, fix: 0.5, stopMatch: 0.88, resetBelow: 0.78 },
  clumsy:    { lag: 0.30, tapGap: 0.45, stirRate: 0.95, stopUniform: 0.65, maxStir: 4, mistake: 0.35, fix: 0.25, stopMatch: 0.8, resetBelow: 0.72 },
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function planFor(wish, skill, rnd) {
  const plan = {};
  for (const id of ['red', 'yellow', 'blue', 'white', 'black']) plan[id] = Math.round(wish.recipe[id] || 0);
  const ids = Object.keys(plan).filter((k) => plan[k] > 0);
  if (rnd() < skill.mistake && ids.length) {
    if (rnd() < 0.55) { const k = ids[Math.floor(rnd() * ids.length)]; plan[k] += 1; }
    else { const k = ids[Math.floor(rnd() * ids.length)]; if (plan[k] > 1) plan[k] -= 1; }
    return { plan, wrong: true };
  }
  return { plan, wrong: false };
}

function playWish(wish, skill, rnd, log) {
  let t = 0;
  const taps = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    t += 0.25 + skill.lag; // notice the new wish
    const { plan, wrong } = attempt === 0 ? planFor(wish, skill, rnd) : planFor(wish, { ...skill, mistake: 0 }, rnd);
    const vat = new Vat();
    const supply = {};
    for (const id of ['red', 'yellow', 'blue', 'white', 'black']) supply[id] = wish.supply || 8;
    let supplyOut = false;
    for (const id of Object.keys(plan)) {
      for (let i = 0; i < plan[id]; i++) {
        if (supply[id] <= 0) { supplyOut = true; break; }
        supply[id]--;
        t += skill.tapGap + skill.lag;
        const ang = rnd() * 6.283, rad = Math.sqrt(rnd()) * 0.34;
        const ux = 0.5 + Math.cos(ang) * rad, uy = 0.5 + Math.sin(ang) * rad;
        taps.push(ux);
        // drop flight
        t += 0.22;
        vat.blob(ux, uy, RGB[id], 0.125, 1);
        for (let f = 0; f < 13; f++) vat.step(1 / 60); // flight + splash settle
      }
    }
    let glitter = 0;
    if (wish.sparkle) {
      t += skill.tapGap + skill.lag + 0.2;
      glitter = 0.55; vat.addGlitter(0.55);
    }
    // stir: a spiral of the thumb, moving at the player's stir rate
    let st = 0; const dt = 1 / 60;
    let a = rnd() * 6.28, pu = 0.5, pv = 0.5;
    const stepAngle = skill.stirRate * 2.6 * dt;
    let avg = vat.average();
    while (st < skill.maxStir) {
      const r = 0.06 + 0.3 * (0.5 + 0.5 * Math.sin(st * 2.2));
      a += stepAngle;
      const u = 0.5 + Math.cos(a) * r, v = 0.5 + Math.sin(a) * r;
      vat.stir(pu, pv, u, v); pu = u; pv = v;
      vat.step(dt); st += dt; t += dt;
      avg = vat.average();
      const m0 = matchOf(avg.rgb, wish.rgb) * (0.55 + 0.45 * avg.uniform) * (wish.sparkle && glitter < 0.5 ? 0.8 : 1);
      if (avg.uniform >= skill.stopUniform && m0 >= skill.stopMatch) break;
    }
    let m = matchOf(avg.rgb, wish.rgb) * (0.55 + 0.45 * avg.uniform);
    if (wish.sparkle && glitter < 0.5) m *= 0.8;
    t += 0.3 + skill.lag; // press SPLASH and watch the reveal
    t += 1.0; // splash animation and verdict
    let stars = starsFor(m, false);
    if (stars === 0 && attempt === 0 && rnd() < 0.85 && m >= skill.resetBelow - 0.2) {
      t += 0.7 + skill.lag; // dump the vat and go again
      continue;
    }
    if (stars === 0) { t += 0.8 + skill.lag; continue; }
    t += 0.7 + skill.lag; // tap next
    return { t, stars, m, wrong };
  }
  return { t, stars: 0, m: 0, wrong: true };
}

export function simulate(skillName, seconds = 600, seed = 7) {
  const skill = SKILLS[skillName];
  const rnd = rng(seed + skillName.length * 101);
  let t = 0, stage = 0, wish = 0, score = 0, streak = 0;
  const timeline = [];
  let fails = 0;
  while (t < seconds) {
    const w = wishFor(stage, wish, { lang: 'en' });
    const r = playWish(w, skill, rnd, timeline);
    t += r.t;
    const stars = r.stars;
    if (stars === 0) { fails++; streak = 0; } else {
      const pts = pointsFor(r.m, stars, streak, false);
      score += pts;
      if (stars === 3) streak++; else streak = 0;
      timeline.push({ t, stage, wish, name: w.name, stars, m: r.m, pts, wrong: r.wrong, sparkle: w.sparkle, timer: w.timer, blind: w.blind });
      if (wish + 1 >= WISHES_PER_STAGE) { wish = 0; stage++; } else wish++;
    }
  }
  const times = timeline.map((x) => x.t);
  const gaps = timeline.map((x, i) => x.t - (i ? timeline[i - 1].t : 0));
  const sorted = gaps.slice().sort((a, b) => a - b);
  return { skillName, wishes: timeline.length, fails, score, stages: timeline.length ? timeline[timeline.length - 1].stage + 1 : 0, medianGap: sorted[Math.floor(sorted.length / 2)] || 0, p90Gap: sorted[Math.floor(sorted.length * 0.9)] || 0, timeline };
}

if (process.argv[1] && process.argv[1].endsWith('bots.mjs')) {
  const n = Number(process.argv[2] || 600);
  for (const name of Object.keys(SKILLS)) {
    const runs = [];
    for (let seed = 1; seed <= 5; seed++) runs.push(simulate(name, n, seed));
    const avg = (f) => (runs.reduce((a, r) => a + f(r), 0) / runs.length);
    const starsAll = runs.flatMap((r) => r.timeline.map((x) => x.stars));
    const s3 = starsAll.filter((s) => s === 3).length / starsAll.length;
    console.log(name.padEnd(9), 'wishes', avg((r) => r.wishes).toFixed(1), 'fails', avg((r) => r.fails).toFixed(1), 'score', avg((r) => r.score).toFixed(0), 'stage', avg((r) => r.stages).toFixed(1), 'median wish s', avg((r) => r.medianGap).toFixed(1), 'p90 s', avg((r) => r.p90Gap).toFixed(1), '3-star share', (s3 * 100).toFixed(0) + '%');
  }
  const tl = simulate('newcomer', 600, 3).timeline;
  console.log('\nnewcomer timeline (seed 3):');
  for (const x of tl) console.log(String(Math.round(x.t)).padStart(4) + 's', 'stage', x.stage, 'wish', x.wish + 1, x.name.padEnd(18), '★' + x.stars, Math.round(x.m * 100) + '%', x.wrong ? '(misjudged)' : '');
}
