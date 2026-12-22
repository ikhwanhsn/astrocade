import { ARENA, TAU, angleDiff, clamp, isClear, lerp, pushOut, rayCircle, tracePath } from './geometry.js';

/*
 * Bots are numbered balls. 1-7 are solids; 9-15 are the same bots in striped
 * armour that only bounced shots can break.
 */
export const KINDS = {
  1: { name: 'Rookie', hp: 26, speed: 105, range: 330, burst: 1, wind: 1, rest: 1 },
  2: { name: 'Leader', hp: 34, speed: 115, range: 380, burst: 2, wind: 1, rest: 1.1, lead: 0.85 },
  3: { name: 'Rusher', hp: 42, speed: 185, range: 170, burst: 1, fan: 3, wind: 0.75, rest: 1.05 },
  4: { name: 'Sniper', hp: 26, speed: 95, range: 560, burst: 1, wind: 1.35, rest: 1.4, lead: 0.5, shot: 2.3, cover: 1 },
  5: { name: 'Dodger', hp: 34, speed: 150, range: 300, burst: 3, wind: 0.8, rest: 1.15, dodge: 0.85 },
  6: { name: 'Banker', hp: 42, speed: 110, range: 420, burst: 1, wind: 1.15, rest: 1.05, bank: 2, cover: 0.8 },
  7: { name: 'Captain', hp: 70, speed: 100, range: 460, burst: 3, wind: 1, rest: 1.3, lead: 0.6, cover: 0.6 },
};

// Everything that makes bots smarter hangs off one number, the mission level (0 to 1, more in endless).
export function botBrain(level, skill = 1) {
  const L = level * skill;
  const T = Math.min(L, 1);
  const over = Math.max(0, L - 1);
  return {
    iq: Math.round(60 + L * 120),
    wind: Math.max(0.3, lerp(1.05, 0.42, T) - over * 0.25),
    lock: lerp(0.26, 0.17, T),
    shotSpeed: lerp(290, 650, T) + over * 330,
    error: lerp(0.17, 0.02, T),
    rest: Math.max(0.4, lerp(2.4, 0.65, T) - over * 0.5),
    tokens: 1 + Math.floor(L * 5),
    dodge: clamp((L - 0.28) * 0.9, 0, 0.75),
    cover: clamp((L - 0.12) * 1.6, 0, 1.2),
    flank: clamp((L - 0.25) * 1.6, 0, 1.2),
    evade: clamp((L - 0.2) * 1.4, 0, 1.1),
    lead: clamp((L - 0.1) * 1.5, 0, 1),
    health: lerp(1, 2.8, T) + over * 2.5,
    speed: lerp(0.85, 1.35, T),
    think: lerp(1.4, 0.6, T),
    burst: L > 0.8 ? 2 : L > 0.45 ? 1 : 0,
  };
}

export function makeBot(world, code, x, y) {
  const armour = code > 8;
  const n = armour ? code - 8 : code;
  const kind = KINDS[n];
  const hp = kind.hp * world.brain.health * (armour ? 0.85 : 1);
  return {
    n, kind, armour, x, y, r: 28, hp, maxHp: hp, vx: 0, vy: 0, face: Math.PI / 2,
    phase: 'move', rest: 0.5 + world.random() * world.brain.rest, wind: 0, windFor: 1, aim: 0, line: null,
    left: 0, gap: 0, hide: 0, think: 0, goal: null, path: [], dodge: 0, dodgeRest: 0, dodgeA: 0,
    spawn: 0.8, flash: 0, hurt: 0, offbeat: world.random() < 0.5,
  };
}

export function leadAngle(world, bot, lead, speed) {
  const m = world.mark;
  const t = (Math.hypot(m.x - bot.x, m.y - bot.y) / speed) * lead;
  return Math.atan2(m.y + m.vy * t - bot.y, m.x + m.vx * t - bot.x);
}

// Looks for an angle that comes off one or two cushions into the player.
export function findBank(world, bot, bounces, tries = 40) {
  const m = world.mark;
  const target = [{ x: m.x, y: m.y, r: 24 }];
  const first = world.random() * TAU;
  let best = null;
  for (let i = 0; i < tries; i++) {
    const a = first + (i / tries) * TAU;
    const path = tracePath(world.shapes, bot.x, bot.y, a, bounces, 1700, target, 0);
    if (path.target && path.bounces > 0 && (!best || path.length < best.length)) best = { a, length: path.length };
  }
  return best;
}

function choosePlace(world, bot) {
  const { brain, nav, shapes, random } = world;
  const m = world.mark;
  const p = world.player;
  const coverNeed = Math.max(brain.cover, bot.kind.cover || 0);
  const hiding = bot.hide > 0 || (bot.hurt > 0 && bot.hp < bot.maxHp * 0.5);
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < 15; i++) {
    let x;
    let y;
    if (i < 10) {
      const a = random() * TAU;
      const d = 50 + random() * 210;
      x = bot.x + Math.cos(a) * d;
      y = bot.y + Math.sin(a) * d;
    } else {
      x = ARENA.l + 30 + random() * (ARENA.r - ARENA.l - 60);
      y = ARENA.t + 30 + random() * (ARENA.b - ARENA.t - 60);
    }
    if (!nav.isOpen(x, y)) continue;
    const d = Math.hypot(x - m.x, y - m.y);
    const sees = isClear(shapes, x, y, m.x, m.y);
    let score = -Math.abs(d - bot.kind.range) / 260 - Math.hypot(x - bot.x, y - bot.y) / 900 + random() * 0.25;
    if (d < 120) score -= 1;
    if (hiding) score += (sees ? -1.4 : 1.2) * coverNeed;
    else if (bot.kind.bank) score += sees ? -0.5 : 0.6;
    else score += sees ? 1 : -0.4;
    const bearing = Math.atan2(y - m.y, x - m.x);
    if (p.aiming && sees && Math.abs(angleDiff(bearing, p.aim)) < 0.22) score -= brain.evade;
    let spread = 1.2;
    for (const mate of world.bots) {
      if (mate === bot || mate.hp <= 0) continue;
      const at = mate.goal || mate;
      if (Math.hypot(at.x - x, at.y - y) < 80) score -= 0.8;
      spread = Math.min(spread, Math.abs(angleDiff(bearing, Math.atan2(at.y - m.y, at.x - m.x))));
    }
    score += spread * brain.flank * (world.captain ? 1.5 : 1);
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best;
}

export function walk(world, bot, speed, dt) {
  const { goal } = bot;
  let vx = 0;
  let vy = 0;
  if (goal && Math.hypot(goal.x - bot.x, goal.y - bot.y) > 14) {
    let next = goal;
    if (!isClear(world.shapes, bot.x, bot.y, goal.x, goal.y, 24)) {
      if (!bot.path.length) bot.path = world.nav.path(bot.x, bot.y, goal.x, goal.y);
      while (bot.path.length > 1 && isClear(world.shapes, bot.x, bot.y, bot.path[1].x, bot.path[1].y, 24)) bot.path.shift();
      if (bot.path.length && Math.hypot(bot.path[0].x - bot.x, bot.path[0].y - bot.y) < 10) bot.path.shift();
      next = bot.path[0] || goal;
    }
    const d = Math.hypot(next.x - bot.x, next.y - bot.y) || 1;
    vx = ((next.x - bot.x) / d) * speed;
    vy = ((next.y - bot.y) / d) * speed;
  }
  const k = Math.min(1, dt * 9);
  bot.vx += (vx - bot.vx) * k;
  bot.vy += (vy - bot.vy) * k;
  bot.x += bot.vx * dt;
  bot.y += bot.vy * dt;
  pushOut(world.shapes, bot);
}

// Bots read straight shots and sidestep them. A bounced shot is never read: that is the player's edge.
export function considerDodge(world, bot, chance, delay) {
  if (bot.dodgeRest > 0 || bot.dodge > 0) return;
  for (const s of world.shots) {
    if (!s.mine || s.bounced > 0 || s.seen?.includes(bot)) continue;
    const dx = Math.cos(s.a);
    const dy = Math.sin(s.a);
    const reach = rayCircle(s.x, s.y, dx, dy, bot.x, bot.y, bot.r + 12);
    if (reach > s.speed * 0.34) continue;
    (s.seen ||= []).push(bot);
    if (world.random() > chance) continue;
    const side = dx * (bot.y - s.y) - dy * (bot.x - s.x) > 0 ? 1 : -1;
    bot.dodge = 0.17;
    bot.dodgeRest = delay;
    bot.dodgeA = s.a + (side * Math.PI) / 2;
    if (bot.phase === 'wind') bot.phase = 'move';
    world.emit('dodge', { x: bot.x, y: bot.y });
    return;
  }
}

function startWind(world, bot, angle, bank) {
  const seconds = world.brain.wind * bot.kind.wind;
  bot.phase = 'wind';
  bot.wind = seconds;
  bot.windFor = seconds;
  bot.aim = angle;
  bot.bank = bank;
  bot.error = (world.random() - 0.5) * 2 * world.brain.error;
  bot.line = null;
  bot.offbeat = !bot.offbeat;
  world.shooting++;
}

function tryToShoot(world, bot, shotSpeed) {
  const { brain } = world;
  const { kind } = bot;
  const m = world.mark;
  const volley = world.volley > 0;
  if (bot.rest > 0 && !volley) return;
  if (!volley && world.shooting >= brain.tokens + (world.captain ? 1 : 0)) return;
  const sees = isClear(world.shapes, bot.x, bot.y, m.x, m.y, 4);
  const near = Math.hypot(m.x - bot.x, m.y - bot.y) < kind.range * 1.6 + 60;
  if (sees && near && !(kind.bank && world.random() < 0.5)) {
    startWind(world, bot, leadAngle(world, bot, 0, shotSpeed), 0);
  } else if (kind.bank) {
    const bank = findBank(world, bot, kind.bank);
    if (bank) startWind(world, bot, bank.a, kind.bank);
    else bot.rest = 0.35;
  }
}

function fire(world, bot, shotSpeed) {
  const { brain } = world;
  const { kind } = bot;
  const pellets = kind.fan ? kind.fan + brain.burst * 2 : 1;
  for (let i = 0; i < pellets; i++) {
    const offset = pellets > 1 ? (i / (pellets - 1) - 0.5) * 0.62 : 0;
    world.botFire(bot, bot.aim + offset, { speed: shotSpeed, bounces: bot.bank });
  }
  bot.left--;
  bot.gap = 0.13;
  if (bot.left > 0) return;
  bot.phase = 'move';
  bot.line = null;
  bot.rest = brain.rest * kind.rest * (0.8 + world.random() * 0.4);
  bot.hide = bot.rest * 0.7;
  bot.think = 0;
}

export function stepBot(world, bot, dt) {
  const { brain } = world;
  const { kind } = bot;
  bot.flash = Math.max(0, bot.flash - dt);
  bot.hurt = Math.max(0, bot.hurt - dt);
  bot.hide = Math.max(0, bot.hide - dt);
  bot.dodgeRest = Math.max(0, bot.dodgeRest - dt);
  const m = world.mark;
  const chance = Math.max(kind.dodge || 0, brain.dodge);
  if (chance > 0) considerDodge(world, bot, chance, kind.dodge ? 0.8 : 1.5);
  if (bot.dodge > 0) {
    bot.dodge -= dt;
    bot.x += Math.cos(bot.dodgeA) * 560 * dt;
    bot.y += Math.sin(bot.dodgeA) * 560 * dt;
    pushOut(world.shapes, bot);
    return;
  }

  const shotSpeed = brain.shotSpeed * (kind.shot || 1);
  if (bot.phase === 'move') {
    bot.think -= dt;
    if (bot.think <= 0) {
      bot.think = brain.think * (0.8 + world.random() * 0.4);
      bot.goal = choosePlace(world, bot) || bot.goal;
      bot.path = [];
    }
    walk(world, bot, kind.speed * brain.speed, dt);
    bot.face += angleDiff(Math.atan2(m.y - bot.y, m.x - bot.x), bot.face) * Math.min(1, dt * 8);
    bot.rest -= dt;
    tryToShoot(world, bot, shotSpeed);
    return;
  }

  bot.vx = 0;
  bot.vy = 0;
  if (bot.phase === 'wind') {
    bot.wind -= dt;
    if (bot.wind > brain.lock && !bot.bank) {
      const lead = world.captain && bot.offbeat ? 0 : Math.max(kind.lead || 0, brain.lead);
      const want = leadAngle(world, bot, lead, shotSpeed) + bot.error;
      bot.aim += angleDiff(want, bot.aim) * Math.min(1, dt * 9);
      bot.line = null;
    }
    bot.face = bot.aim;
    bot.line ||= tracePath(world.shapes, bot.x, bot.y, bot.aim, bot.bank, 2200).points;
    if (bot.wind <= 0) {
      bot.phase = 'burst';
      bot.left = kind.burst + (kind.fan || kind.shot ? 0 : brain.burst);
      bot.gap = 0;
    }
    return;
  }
  bot.gap -= dt;
  if (bot.gap <= 0) fire(world, bot, shotSpeed);
}
