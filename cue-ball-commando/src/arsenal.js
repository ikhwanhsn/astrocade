export const WEAPONS = {
  rifle: { name: 'Cue Rifle', damage: 10.5, rate: 5.2, speed: 900, bounces: 2, mag: 14, reload: 1.1, pellets: 1, spread: 0.02, reach: 2000, unlock: 0, price: 0 },
  scatter: { name: 'Break Shot', damage: 9, rate: 1.9, speed: 900, bounces: 2, mag: 6, reload: 1.05, pellets: 7, spread: 0.32, reach: 900, unlock: 4, price: 250 },
  longcue: { name: 'Long Cue', damage: 30, rate: 1, speed: 1500, bounces: 4, mag: 4, reload: 1.6, pellets: 1, spread: 0, reach: 3200, pierce: true, unlock: 9, price: 600 },
  popper: { name: 'Chalk Popper', damage: 34, rate: 1.1, speed: 620, bounces: 3, mag: 4, reload: 1.4, pellets: 1, spread: 0, reach: 1800, splash: 95, unlock: 14, price: 1000 },
};

export const GADGETS = {
  decoy: { name: 'Decoy', seconds: 4, unlock: 2, price: 150 },
  rack: { name: 'Rack Shield', seconds: 2.6, unlock: 7, price: 450 },
  focus: { name: 'Slow-Mo', seconds: 3, unlock: 12, price: 800 },
};

export const PERKS = {
  cushion: { name: '+1 Bounce', max: 2 },
  english: { name: 'Bank Damage +50%', max: 2 },
  chalkup: { name: 'Fast Reload', max: 2 },
  trigger: { name: 'Fire Rate +25%', max: 2 },
  patch: { name: 'Heal 2', max: 9 },
  slick: { name: 'Quick Feet', max: 2 },
  split: { name: 'Split on Bounce', max: 1 },
  magnet: { name: 'Homing Banks', max: 1 },
  blastdash: { name: 'Blast Dash', max: 1 },
  guard: { name: 'Block 1 Hit a Wave', max: 1 },
};

export const MAX_LEVEL = 5;
export const levelPrice = (level) => 120 + level * 150;
export const UPGRADES = {
  hearts: { name: 'Hearts', max: 3, price: (level) => 300 + level * 350 },
  dash: { name: 'Dash', max: 3, price: (level) => 200 + level * 250 },
};

export const damageAt = (weapon, level) => WEAPONS[weapon].damage * (1 + 0.12 * level);
