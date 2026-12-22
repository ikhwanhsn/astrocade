import { ARENA, TAU, angleDiff, castRay, lerp, pushOut, tracePath } from './geometry.js';
import { considerDodge, findBank, leadAngle, walk } from './bots.js';

/*
 * Bosses loop through a list of moves. Every move has a wind-up the player can
 * read, and the rolling charge ends in a dizzy spell where all hits count more.
 */
export const BOSSES = {
  big1: { n: 1, name: 'BIG ONE', hp: 620, r: 52, speed: 70, moves: ['fan', 'charge', 'fan', 'ring'] },
  twinA: { n: 2, name: 'BLUE TWINS', hp: 520, r: 42, speed: 100, moves: ['spray', 'fan', 'charge'] },
  twinB: { n: 2, name: 'BLUE TWINS', hp: 420, r: 42, speed: 100, armour: true, moves: ['charge', 'bank', 'fan'] },
  splitter: { n: 3, name: 'TRIPLE THREAT', hp: 640, r: 58, speed: 95, split: 'half', moves: ['charge', 'ring', 'fan'] },
  half: { n: 3, name: 'TRIPLE THREAT', hp: 330, r: 40, speed: 130, split: 'third', moves: ['charge', 'fan'] },
  third: { n: 3, name: 'TRIPLE THREAT', hp: 120, r: 28, speed: 160, moves: ['fan', 'charge'] },
  banker: { n: 6, name: 'THE HOUSE', hp: 1600, r: 54, speed: 85, moves: ['bank', 'stripe', 'ring', 'bank', 'rack', 'charge'], rack: ['6', '10', '1'] },
  mirror: { n: 0, name: 'BLACK CUE', hp: 1500, r: 31, speed: 215, dodge: 0.8, moves: ['spray', 'bank', 'fan', 'spray', 'charge'] },
  eight: { n: 8, name: 'THE EIGHT', hp: 3600, r: 62, speed: 90, moves: ['fan', 'charge', 'bank', 'stripe', 'ring', 'rack', 'spray', 'charge'], rack: ['3', '13', '10'] },
};

const WIND = { fan: 0.75, ring: 0.95, charge: 0.95, bank: 0.85, spray: 0.65, rack: 0.7, stripe: 0.6 };

export function makeBoss(world, id, x, y) {
  const def = BOSSES[id];
  const hp = def.hp * world.tuning.bossHealth;
  return {
    boss: def, id, n: def.n, armour: !!def.armour, x, y, r: def.r, hp, maxHp: hp, vx: 0, vy: 0, face: Math.PI / 2,
    split: def.split, phase: 'move', move: 0, rest: 1.2, wind: 0, windFor: 1, aim: Math.PI / 2, line: null, lines: null,
    goal: null, path: [], think: 0, dodge: 0, dodgeRest: 0, dodgeA: 0, flash: 0, hurt: 0, dizzy: 0, stripe: 0,
    spawn: 1.1, queue: [], rams: false, rolls: 0,
  };
}

// 0, 1, 2 as the boss loses thirds of its health.
export function rage(bot) {
  const left = bot.hp / bot.maxHp;
  return left > 0.66 ? 0 : left > 0.33 ? 1 : 2;
}

function wander(world, bot, dt) {
  bot.think -= dt;
  if (bot.think <= 0) {
    bot.think = 1.1;
    const m = world.mark;
    for (let i = 0; i < 8; i++) {
      const a = world.random() * TAU;
      const d = 240 + world.random() * 160;
      const x = m.x + Math.cos(a) * d;
      const y = m.y + Math.sin(a) * d;
      const inside = x > ARENA.l + bot.r && x < ARENA.r - bot.r && y > ARENA.t + bot.r && y < ARENA.b - bot.r;
      if (inside && world.nav.isOpen(x, y)) {
        bot.goal = { x, y };
        bot.path = [];
        break;
      }
    }
  }
  walk(world, bot, bot.boss.speed * (1 + rage(bot) * 0.15), dt);
}

function begin(world, bot, move) {
  const quick = (1 - rage(bot) * 0.12) * lerp(1.1, 0.85, Math.min(1, world.mission.level));
  bot.doing = move;
  bot.phase = 'wind';
  bot.wind = WIND[move] * quick;
  bot.windFor = bot.wind;
  bot.line = null;
  bot.lines = null;
  if (move === 'bank') {
    bot.lines = [];
    bot.banks = [];
    for (let i = 0; i < 2 + rage(bot); i++) {
      const found = findBank(world, bot, 2, 32);
      if (!found) continue;
      bot.banks.push(found.a);
      bot.lines.push(tracePath(world.shapes, bot.x, bot.y, found.a, 2, 1900).points);
    }
    if (!bot.banks.length) bot.doing = 'fan';
  }
  world.emit('bossWind', { x: bot.x, y: bot.y, move });
}

function release(world, bot) {
  const speed = world.brain.shotSpeed * 0.95;
  const level = rage(bot);
  bot.queue = [];
  const add = (at, run) => bot.queue.push({ at, run });
  switch (bot.doing) {
    case 'fan':
      for (let k = 0; k < (level > 1 ? 3 : 2); k++) {
        add(k * 0.42, () => {
          const aim = leadAngle(world, bot, k % 2 ? 0.6 : 0, speed);
          const n = 5 + level + (world.mission.level > 0.45 ? 2 : 0);
          for (let i = 0; i < n; i++) world.botFire(bot, aim + (i - (n - 1) / 2) * 0.2, { speed });
          bot.face = aim;
        });
      }
      break;
    case 'ring':
      for (let k = 0; k < 2 + level; k++) {
        add(k * 0.6, () => {
          for (let i = 0; i < 14; i++) world.botFire(bot, bot.aim + ((i + k / 2) / 14) * TAU, { speed: speed * 0.78 });
        });
      }
      break;
    case 'spray':
      for (let k = 0; k < 7 + level * 3; k++) {
        add(k * 0.11, () => {
          bot.face = leadAngle(world, bot, 0.5, speed * 1.15);
          world.botFire(bot, bot.face + Math.sin(k * 1.1) * 0.22, { speed: speed * 1.15 });
        });
      }
      break;
    case 'bank':
      bot.banks.forEach((a, i) => {
        for (let k = 0; k < 3; k++) add(i * 0.05 + k * 0.11, () => world.botFire(bot, a, { speed: speed * 1.2, bounces: 2 }));
      });
      bot.queue.sort((a, b) => a.at - b.at);
      break;
    case 'rack':
      add(0, () => {
        if (world.bots.length < 6) bot.boss.rack.slice(0, level > 0 ? 3 : 2).forEach((code) => world.addBot(code));
      });
      break;
    case 'stripe':
      bot.stripe = 5;
      break;
    case 'charge':
      bot.phase = 'roll';
      bot.rams = true;
      return;
    default:
  }
  bot.phase = 'burst';
  bot.clock = 0;
}

function roll(world, bot, dt) {
  let left = (620 + rage(bot) * 90) * dt;
  while (left > 0) {
    const dx = Math.cos(bot.aim);
    const dy = Math.sin(bot.aim);
    const wall = castRay(world.shapes, bot.x, bot.y, dx, dy, bot.r);
    const go = Math.min(left, wall.t);
    bot.x += dx * go;
    bot.y += dy * go;
    left -= go;
    if (wall.t > go + 1e-6) break;
    if (wall.shape?.item.t === 'chalk') world.breakChalk(wall.shape, 1);
    world.emit('slam', { x: bot.x, y: bot.y });
    if (bot.rolls-- <= 0) {
      bot.rams = false;
      bot.phase = 'dizzy';
      bot.dizzy = 1.7;
      return;
    }
    const dot = dx * wall.nx + dy * wall.ny;
    bot.aim = Math.atan2(dy - 2 * dot * wall.ny, dx - 2 * dot * wall.nx);
    bot.x += wall.nx * 0.1;
    bot.y += wall.ny * 0.1;
  }
}

export function stepBoss(world, bot, dt) {
  bot.flash = Math.max(0, bot.flash - dt);
  bot.hurt = Math.max(0, bot.hurt - dt);
  bot.dodgeRest = Math.max(0, bot.dodgeRest - dt);
  bot.stripe = Math.max(0, bot.stripe - dt);
  bot.armour = (!!bot.boss.armour || bot.stripe > 0) && bot.dizzy <= 0;
  if (bot.boss.dodge && bot.phase !== 'roll' && bot.phase !== 'dizzy') considerDodge(world, bot, bot.boss.dodge, 0.9);
  if (bot.dodge > 0) {
    bot.dodge -= dt;
    bot.x += Math.cos(bot.dodgeA) * 620 * dt;
    bot.y += Math.sin(bot.dodgeA) * 620 * dt;
    pushOut(world.shapes, bot);
    return;
  }
  const m = world.mark;
  const toward = Math.atan2(m.y - bot.y, m.x - bot.x);
  switch (bot.phase) {
    case 'move':
      wander(world, bot, dt);
      bot.face += angleDiff(toward, bot.face) * Math.min(1, dt * 6);
      bot.rest -= dt;
      if (bot.rest <= 0) begin(world, bot, bot.boss.moves[bot.move++ % bot.boss.moves.length]);
      break;
    case 'wind':
      bot.wind -= dt;
      if (bot.doing !== 'bank' && bot.wind > 0.28) {
        bot.aim = toward;
        bot.face = toward;
        bot.line = null;
      }
      if (bot.doing === 'charge' && !bot.line) {
        bot.rolls = 1 + rage(bot);
        bot.line = tracePath(world.shapes, bot.x, bot.y, bot.aim, bot.rolls, 3000, [], 0, bot.r).points;
      }
      if (bot.wind <= 0) release(world, bot);
      break;
    case 'burst':
      bot.clock += dt;
      while (bot.queue.length && bot.queue[0].at <= bot.clock) bot.queue.shift().run();
      if (!bot.queue.length) {
        bot.phase = 'move';
        bot.lines = null;
        bot.rest = lerp(1.25, 0.4, Math.min(1, world.mission.level)) - rage(bot) * 0.1;
      }
      break;
    case 'roll':
      roll(world, bot, dt);
      break;
    case 'dizzy':
      bot.dizzy -= dt;
      if (bot.dizzy <= 0) {
        bot.phase = 'move';
        bot.rest = 0.5;
      }
      break;
    default:
  }
}
