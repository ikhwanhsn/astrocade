// How each realm looks: its light, air, reflections and how its army glows. Levels are listed in game_config.json.
export const REALMS = {
  obsidian: {
    lift: 1.35,
    name: 'Obsidian Court', music: 'music_court', back: 0.8,
    env: { sky: '#4a5168', floor: '#2b2420', key: '#fff0d8', side: '#a9bdf5', back: '#ff9a6a', power: 1.15 },
    key: '#ffe9cf', keyPower: 2.7, fill: '#7f9bff', rival: '#ff5a5a', rivalPower: 5, rim: '#8fb0ff', rimPower: 0.55,
    mist: '#6c7da8', mote: '#ffdca8', motes: 'dust', blood: '#ff3048', glow: 1.2, exposure: 1.12,
  },
  iron: {
    lift: 1.55,
    name: 'Iron Vigil', music: 'music_crypt', back: 0.75,
    env: { sky: '#3a3f4c', floor: '#241a16', key: '#ffd8a8', side: '#8fa6d8', back: '#ff7a30', power: 1.05 },
    key: '#ffd9b0', keyPower: 2.4, fill: '#6f86c8', rival: '#ff6a1a', rivalPower: 9, rim: '#9fb0d8', rimPower: 0.5,
    mist: '#6d6460', mote: '#ff9a3c', motes: 'spark', blood: '#ff6a1a', glow: 1.3, exposure: 1.1,
  },
  bone: {
    lift: 1.5,
    name: 'The Ossuary', music: 'music_crypt', back: 0.7,
    env: { sky: '#2f3c3a', floor: '#1c1a14', key: '#e6e2c0', side: '#7fd8a8', back: '#4aff7a', power: 0.9 },
    key: '#efe6c4', keyPower: 2.7, fill: '#5a8f86', rival: '#2dff5e', rivalPower: 8, rim: '#7dffb0', rimPower: 0.4,
    mist: '#4f7a5e', mote: '#8dffa0', motes: 'soul', blood: '#3dff6a', glow: 1.35, exposure: 1.06,
  },
  deep: {
    lift: 1.9,
    name: 'The Drowned', music: 'music_abyss', back: 0.7,
    env: { sky: '#1b3a4a', floor: '#0b1a1e', key: '#b8f0ff', side: '#4ac8e8', back: '#a05aff', power: 1.05 },
    key: '#bfe9f5', keyPower: 2.8, fill: '#2f8fb0', rival: '#18c8ff', rivalPower: 9, rim: '#59e0ff', rimPower: 0.55,
    mist: '#1f6a7a', mote: '#9ff4ff', motes: 'bubble', blood: '#20d8ff', glow: 1.3, exposure: 1.06,
  },
  mare: {
    lift: 2.3,
    name: 'The Nightmare', music: 'music_abyss', back: 0.85,
    env: { sky: '#33141a', floor: '#2a0a06', key: '#ffc2a0', side: '#ff6a50', back: '#ff3a10', power: 0.9 },
    key: '#ffcfb4', keyPower: 2.7, fill: '#a03a50', rival: '#ff2a08', rivalPower: 13, rim: '#ff7a5a', rimPower: 0.5,
    mist: '#7a1f16', mote: '#ff7a30', motes: 'ember', blood: '#ff3a10', glow: 1.45, exposure: 1.04,
  },
};
export const ORDER = Object.keys(REALMS);

// The player's court: the same sculptures in other stones, one more for every realm cleared.
export const FINISHES = [
  { id: 'ivory', stone: '#ffffff', metal: '#ffffff' },
  { id: 'moon', stone: '#a9c4ec', metal: '#cfe3ff' },
  { id: 'rose', stone: '#ffb3ac', metal: '#ffb9a0' },
  { id: 'jade', stone: '#8fe0b4', metal: '#fff0c0' },
  { id: 'sun', stone: '#ffcf6a', metal: '#fff2c8' },
  { id: 'night', stone: '#8b7ad8', metal: '#ffd9ff' },
];

// Past the last written level the Nightmare keeps coming back in worse colours.
const RETURNS = [
  { tint: '#c9b8ff', heat: '#b05cff' }, { tint: '#ffffff', heat: '#5cffb0' }, { tint: '#e8f4ff', heat: '#8fd8ff' }, { tint: '#ff9a9a', heat: '#ff4a4a' },
];

export function levelAt(config, n) {
  const list = config.levels;
  if (n <= list.length) {
    const l = list[n - 1];
    const first = list.findIndex((x) => x.realm === l.realm);
    const size = list.filter((x) => x.realm === l.realm).length;
    return { n, ...l, step: n - 1 - first, steps: size, dread: Math.min(1, (n - 1) / Math.max(1, list.length - 1)), boss: n - 1 - first === size - 1 };
  }
  const k = n - list.length - 1;
  const last = list[list.length - 1];
  return { n, ...last, realm: 'mare', step: k % 3, steps: 3, dread: 1, boss: true, twist: RETURNS[k % RETURNS.length] };
}
