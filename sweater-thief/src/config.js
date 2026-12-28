export const W = 720;
export const H = 1280;
export const GIANT_W = 560;
export const GIANT_H = 518;
export const FONT = '"Arial Rounded MT Bold", "Baloo 2", "Nunito", "Trebuchet MS", sans-serif';
export const INK = '#1d1b4b';

const DEFAULTS = {
  yarn: { start: 65, threadLength: 5600, drain: 1.5, perSheep: 5 },
  sheep: { count: 7, speed: 34, goldChance: 0.12 },
  tricks: { every: 6 },
  pace: { heatEvery: 20, grow: 0.25 },
  danger: { mothSpeed: 105, maxMoths: 5, maxHedgehogs: 3 },
  giant: { x: 360, y: 1046 },
  openingSheep: [{ x: 330, y: 450, gold: false }],
};

// Fills any value the creator's saved config is missing, in place, so the
// settings panel and the editor always have a real key to write to.
export function ensureConfig(config) {
  for (const [group, values] of Object.entries(DEFAULTS)) {
    if (Array.isArray(values)) {
      if (!Array.isArray(config[group])) config[group] = JSON.parse(JSON.stringify(values));
      continue;
    }
    if (!config[group] || typeof config[group] !== 'object') config[group] = {};
    for (const [key, value] of Object.entries(values)) {
      if (config[group][key] === undefined) config[group][key] = value;
    }
  }
  return config;
}

export function registerParameters(lib) {
  const slider = (key, min, max, step) => ({ key, type: 'slider', min, max, step });
  lib.showGameParameters({
    name: 'Sweater Thief',
    params: {
      'Starting sweater %': slider('yarn.start', 30, 90, 5),
      'Thread length': slider('yarn.threadLength', 3000, 9000, 100),
      'Cold speed': slider('yarn.drain', 0.5, 4, 0.1),
      'Wool per sheep': slider('yarn.perSheep', 2, 12, 1),
      'Sheep count': slider('sheep.count', 3, 12, 1),
      'Sheep speed': slider('sheep.speed', 10, 100, 2),
      'Golden sheep chance': slider('sheep.goldChance', 0, 0.5, 0.01),
      'Seconds between trick sheep': slider('tricks.every', 2, 20, 1),
      'Seconds per danger step': slider('pace.heatEvery', 8, 60, 1),
      'Moth speed': slider('danger.mothSpeed', 40, 220, 5),
      'Most moths': slider('danger.maxMoths', 0, 8, 1),
      'Most hedgehogs': slider('danger.maxHedgehogs', 0, 5, 1),
    },
  });
}
