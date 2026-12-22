export const TABLES = [
  { name: 'Corner Bar', felt: '#1f7a4d', dark: '#155a38' },
  { name: 'Blue Room', felt: '#23638f', dark: '#184868' },
  { name: 'Red Lounge', felt: '#983a3a', dark: '#702828' },
  { name: 'Velvet Club', felt: '#6a4590', dark: '#4c3069' },
  { name: 'High Rollers', felt: '#8a6a24', dark: '#654c17' },
  { name: 'The Back Room', felt: '#3d4650', dark: '#2a3139' },
];
export const PER_TABLE = 5;

export const GOALS = {
  clear: 'Clear the table',
  hold: 'Hold the circle',
  survive: 'Survive',
  target: 'Take out the captain',
  boss: 'Beat the boss',
};

const split = (text) => text.split(' ').filter(Boolean);

// Turns the compact mission entry in game_config.json into what the fight needs.
export function readMission(config, index) {
  const raw = config.missions[index];
  return {
    index,
    goal: raw.goal || 'clear',
    layout: raw.layout,
    waves: raw.waves.map(split),
    reserve: split(raw.reserve || '1'),
    crowd: raw.crowd || 4,
    every: raw.every || 2.5,
    seconds: raw.seconds || 30,
    zone: raw.zone || [360, 800, 110],
    perks: raw.perks !== false,
    level: (index / Math.max(1, config.missions.length - 1)) * 1.12,
    bank: raw.bank || 0,
    par: raw.par || 0,
    intro: raw.intro || null,
  };
}

export function endlessMission(config, random = Math.random) {
  return {
    index: -1, goal: 'clear', endless: true, layout: Math.floor(random() * config.layouts.length), waves: [], reserve: ['1'],
    crowd: 6, every: 2, seconds: 0, zone: null, perks: true, level: 0.3, bank: 0, par: 0, intro: null,
  };
}

const COST = { 1: 1, 2: 1.4, 3: 1.5, 4: 1.8, 5: 1.9, 6: 2.1, 7: 3 };

export function endlessWave(index, random) {
  let budget = 2.5 + index * 1.2;
  const list = [];
  const kinds = [1, 2, 3, 4, 5, 6, 7].slice(0, Math.min(7, 2 + index));
  while (budget >= 1 && list.length < 12) {
    let n = kinds[Math.floor(random() * kinds.length)];
    if (n === 7 && list.some((code) => code === '7' || code === '15')) n = 2;
    if (COST[n] > budget) n = 1;
    budget -= COST[n];
    const striped = random() < Math.min(0.45, index * 0.04);
    if (striped) budget -= 0.5;
    list.push(String(striped ? n + 8 : n));
  }
  return list;
}

export function starsFor(mission, world) {
  const { stats } = world;
  return [true, stats.hits <= 2, mission.par ? world.time <= mission.par : stats.bankKills >= mission.bank];
}

export function scoreFor(mission, world) {
  const { stats, player } = world;
  if (mission.endless) return Math.max(0, world.wave) * 300 + stats.kills * 20 + stats.bankKills * 40;
  return 500 + mission.index * 100 + Math.max(0, Math.round(120 - world.time)) * 5 + player.hp * 100 + stats.bankKills * 60;
}

export const RANKS = [
  [0, 'Rookie'], [8, 'Chalker'], [18, 'Hustler'], [30, 'Sharp Shooter'], [45, 'Trick Shot'], [60, 'Table Boss'], [75, 'Shark'], [90, 'Legend'],
];
export function rankFor(stars) {
  const at = RANKS.reduce((found, [need], i) => (stars >= need ? i : found), 0);
  return { name: RANKS[at][1], from: RANKS[at][0], next: RANKS[at + 1]?.[0] ?? null };
}
