// Simulated players of different skill, played against the rules only (no browser).
// node test/bots.mjs [runs] [seconds]
import { Sim, SKY, ANCHOR } from '../src/sim.js';

const SHARP = { hunter: 1, boss: 1 };

// skill: { delay, hand, dodge, eager }
//   delay = reaction time in seconds, hand = finger speed px/s, dodge 0..1.3, eager = how fast it commits
export function makeBot(skill) {
  return { skill, t: 0, history: [] };
}

function aliveFoes(sim) {
  return sim.foes.filter((f) => !f.dead && !f.falling);
}

export function botStep(sim, bot, dt) {
  const k = sim.kite;
  const sk = bot.skill;
  bot.t += dt;
  bot.history.push({
    t: bot.t, px: k.x, py: k.y,
    foes: aliveFoes(sim).map((f) => ({
      id: f.id, x: f.x, y: f.y, kind: f.kind, r: f.r, blade: f.blade,
      ax: f.anchorX, ay: f.anchorY, diving: !!f.diving,
    })),
  });
  let mem = bot.history[0];
  for (let i = bot.history.length - 1; i >= 0; i--) {
    if (bot.history[i].t <= bot.t - sk.delay) { mem = bot.history[i]; break; }
  }

  let dangerX = 0;
  let dangerY = 0;
  for (const f of mem.foes) {
    const sharp = SHARP[f.kind];
    // distance from our remembered kite to this kite's blade
    const dx = f.ax - f.x;
    const dy = f.ay - f.y;
    const d = Math.hypot(dx, dy) || 1;
    const bx = f.x + (dx / d) * f.blade;
    const by = f.y + (dy / d) * f.blade;
    const ddx = bx - f.x;
    const ddy = by - f.y;
    const L = ddx * ddx + ddy * ddy || 1;
    let t = ((mem.px - f.x) * ddx + (mem.py - f.y) * ddy) / L;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = f.x + ddx * t;
    const cy = f.y + ddy * t;
    const dist = Math.hypot(mem.px - cx, mem.py - cy);
    const fd = Math.hypot(mem.px - f.x, mem.py - f.y);
    if (sharp && sk.dodge > 0) {
      if (f.diving && fd < 520) {
        let ex = (mem.px - f.x) / (fd || 1);
        let ey = (mem.py - f.y) / (fd || 1);
        // never flee into a side wall: slide toward the middle of the sky
        if (mem.px < SKY.x0 + 110) ex = Math.abs(ex) + 0.6;
        if (mem.px > SKY.x1 - 110) ex = -Math.abs(ex) - 0.6;
        if (mem.py < SKY.y0 + 80) ey = Math.abs(ey) + 0.4;
        dangerX += ex * 1400 * sk.dodge;
        dangerY += ey * 700 * sk.dodge;
      }
      if (dist < 130) {
        dangerX += ((mem.px - cx) / (dist || 1)) * 900 * sk.dodge;
        dangerY += ((mem.py - cy) / (dist || 1)) * 500 * sk.dodge;
      }
    }
  }

  // aim along the ray from the spool through the kite: the string is the blade
  let best = null;
  let bestD = 1e9;
  for (const f of mem.foes) {
    const sharp = SHARP[f.kind];
    if (sharp) {
      if (f.diving || f.y < SKY.y0 + 130) continue;
      if (sk.dodge <= 0) continue;
    }
    const adx = f.x - ANCHOR.x;
    const ady = f.y - ANCHOR.y;
    const ad = Math.hypot(adx, ady) || 1;
    const gap = 120 + f.r * 0.5;
    if (ad < gap - 60) continue;
    const hx = Math.min(SKY.x1 - 16, Math.max(SKY.x0 + 16, f.x + (adx / ad) * gap));
    const hy = Math.max(SKY.y0 + 12, f.y + (ady / ad) * gap);
    const d = Math.hypot(hx - mem.px, hy - mem.py);
    if (d < bestD) { bestD = d; best = { x: hx, y: hy }; }
  }

  let tx = k.tx;
  let ty = k.ty;
  if (Math.abs(dangerX) + Math.abs(dangerY) > 60) {
    tx = k.tx + dangerX * 1.2;
    ty = k.ty + dangerY * 1.2;
  } else if (best) {
    tx += (best.x - tx) * Math.min(1, dt * 6 * sk.eager);
    ty += (best.y - ty) * Math.min(1, dt * 6 * sk.eager);
  }

  const dx = tx - k.tx;
  const dy = ty - k.ty;
  const dd = Math.hypot(dx, dy);
  if (dd > 0.01) {
    const st = Math.min(dd, sk.hand * dt);
    k.tx += (dx / dd) * st * 1.3;
    k.ty += (dy / dd) * st * 1.3;
  }
  k.tx = Math.max(SKY.x0, Math.min(SKY.x1, k.tx));
  k.ty = Math.max(SKY.y0, Math.min(SKY.y1, k.ty));
  if (bot.history.length > 240) bot.history.splice(0, bot.history.length - 120);
}

export const SKILLS = {
  clumsy: { name: 'clumsy', delay: 0.5, hand: 240, dodge: 0.35, eager: 0.45 },
  newcomer: { name: 'newcomer', delay: 0.3, hand: 400, dodge: 0.75, eager: 0.9 },
  average: { name: 'average', delay: 0.3, hand: 620, dodge: 1.0, eager: 1.3 },
  good: { name: 'good', delay: 0.16, hand: 900, dodge: 1.2, eager: 1.8 },
};

export function playOne(skill, maxSeconds) {
  const sim = new Sim();
  const bot = makeBot(skill);
  const log = [];
  let t = 0;
  const dt = 1 / 60;
  while (sim.phase !== 'over' && t < maxSeconds) {
    botStep(sim, bot, dt);
    sim.tick(dt);
    t += dt;
    for (const e of sim.events.splice(0)) {
      if (['cut', 'bossdown', 'catch', 'hurt', 'clear', 'place', 'newfoe'].indexOf(e.type) >= 0) {
        log.push({ t: +t.toFixed(2), e: e.type, kind: e.kind || '', place: e.place, combo: e.combo });
      }
    }
  }
  return { t, score: sim.score, cuts: sim.cuts, coins: sim.coins, place: sim.placeIdx, lap: sim.lap, log, combo: sim.bestCombo };
}

const isMain = process.argv[1] && process.argv[1].endsWith('bots.mjs');
if (isMain) {
  const runs = Number(process.argv[2] || 12);
  const secs = Number(process.argv[3] || 300);
  for (const key of Object.keys(SKILLS)) {
    const res = [];
    for (let i = 0; i < runs; i++) res.push(playOne(SKILLS[key], secs));
    const ts = res.map((r) => r.t).sort((a, b) => a - b);
    const sc = res.map((r) => r.score).sort((a, b) => b - a);
    const pl = res.map((r) => r.place);
    console.log(key.padEnd(9), 'median t', ts[Math.floor(runs / 2)].toFixed(0), 'p10', ts[Math.floor(runs * 0.1)].toFixed(0), 'bestScore', sc[0], 'median score', sc[Math.floor(runs / 2)], 'places', pl.join(','));
  }
}
