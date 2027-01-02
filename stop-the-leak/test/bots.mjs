// Simulated players of different skill, with hands `reaction` seconds late.
import { Sim } from '../src/sim.js';
import { KINDS, TOOLS } from '../src/data.js';

export const SKILLS = {
  first: { reaction: 0.45, aim: 34, hesitate: 0.35, critter: 0.6 },
  kid: { reaction: 0.4, aim: 28, hesitate: 0.25, critter: 0.8 },
  clumsy: { reaction: 0.30, aim: 30, hesitate: 0.22, critter: 0.75 },
  newcomer: { reaction: 0.30, aim: 18, hesitate: 0.10, critter: 0.9 },
  casual: { reaction: 0.22, aim: 12, hesitate: 0.05, critter: 0.97 },
  good: { reaction: 0.14, aim: 7, hesitate: 0.02, critter: 1 },
  bot: { reaction: 0.0, aim: 2, hesitate: 0, critter: 1 },
};

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function playSession(opts) {
  const sk = SKILLS[opts.skill || 'newcomer'];
  const reaction = opts.reaction == null ? sk.reaction : opts.reaction;
  const seconds = opts.seconds || 600;
  const sim = new Sim({
    tune: opts.tune,
    startVessel: opts.startVessel || 0,
    tools: opts.tools || {},
  });
  const dt = 1 / 60;
  const hist = [];
  const log = [];
  let t = 0;
  let decision = null; // {id, x, y, t}
  let tapUntil = 0;
  let tapPos = null;
  let holding = false;
  let wrongUntil = 0;
  let lastVessel = -1;
  let vesselStart = 0;
  let burstCount = 0;
  let plugs = 0;
  let seenVessel = new Set();

  while (t < seconds && sim.state !== 'over') {
    sim.update(dt);
    t += dt;
    for (const e of sim.events) {
      if (e.type === 'plug') plugs++;
      if (e.type === 'burst') burstCount++;
      if (e.type === 'vessel') {
        log.push({ t: +t.toFixed(1), what: 'vessel', idx: e.vesselIndex });
      }
    }
    sim.events.length = 0;
    if (sim.vesselIndex !== lastVessel) {
      if (lastVessel >= 0) log.push({ t: +t.toFixed(1), what: 'vessel-done', idx: lastVessel, took: +(t - vesselStart).toFixed(1), hearts: sim.hearts });
      lastVessel = sim.vesselIndex;
      vesselStart = t;
      log.push({ t: +t.toFixed(1), what: 'vessel-start', idx: sim.vesselIndex });
    }
    if (sim.state === 'card' && sim.stateT > 0.2) { sim.skipCard(); }
    if (sim.state !== 'play') { if (holding) { sim.pointerUp(); holding = false; } continue; }

    // snapshot every 50 ms
    if (Math.round(t / dt) % 3 === 0) {
      hist.push({
        t,
        leaks: sim.leaks.filter((l) => !l.sealed).map((l) => ({ id: l.id, x: l.x, y: l.y, kind: l.kind, r: l.r })),
        critters: sim.critters.filter((c) => c.t > 0.1).map((c) => ({ x: c.x, y: c.y, kind: c.crit })),
        vessel: sim.vesselIndex,
      });
    }
    // what the bot saw `reaction` seconds ago
    while (hist.length > 1 && hist[0].t < t - reaction) hist.shift();
    const obs = hist[0] || null;

    // a tap on a critter takes 0.12 s
    if (tapUntil > 0 && t < tapUntil) { continue; }
    if (tapUntil > 0 && t >= tapUntil) { tapUntil = 0; sim.pointerUp(); holding = false; decision = null; }

    if (obs && t >= wrongUntil) {
      // critters first
      if (obs.critters.length && Math.random() < sk.critter) {
        const c = obs.critters[0];
        sim.pointerDown(c.x + gauss() * sk.aim * 0.5, c.y + gauss() * sk.aim * 0.5);
        tapUntil = t + 0.12;
        continue;
      }
      const cur = decision && obs.leaks.find((l) => l.id === decision.id);
      if (!cur) {
        let best = null, bs = -1;
        for (const l of obs.leaks) {
          const k = KINDS[l.kind];
          const s = k.press / k.need + (l.kind === 'geyser' ? 1.5 : 0) + (l.kind === 'gate' ? 4 : 0);
          if (s > bs) { bs = s; best = l; }
        }
        if (best) {
          if (Math.random() < sk.hesitate) { wrongUntil = t + 0.15 + Math.random() * 0.2; }
          else {
            decision = {
              id: best.id,
              x: best.x + gauss() * sk.aim,
              y: best.y + gauss() * sk.aim,
            };
          }
        } else decision = null;
      } else {
        // keep the finger on the same leak, following its reported position
        decision.x = cur.x + gauss() * sk.aim * 0.35;
        decision.y = cur.y + gauss() * sk.aim * 0.35;
      }
      if (decision) {
        if (!holding) { sim.pointerDown(decision.x, decision.y); holding = true; }
        else sim.pointerMove(decision.x, decision.y);
      } else if (holding) { sim.pointerUp(); holding = false; }
    }
  }
  return {
    t: +t.toFixed(1),
    vessel: sim.vesselIndex,
    score: sim.score,
    hearts: sim.hearts,
    state: sim.state,
    bursts: burstCount,
    plugs,
    log,
  };
}

export function toolList() {
  return TOOLS.map((t) => t.key);
}
