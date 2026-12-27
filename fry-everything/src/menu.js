// What is fried where. Tints are the raw colours; grow is how much a snack swells; pay is coins each.
export const SNACKS = {
  cracker: { flat: 1, r: 0.47, grow: 2.1, pay: 1, tints: [0xfff1d8, 0xffe4c4] },
  prawn: { flat: 1, r: 0.45, grow: 2.2, pay: 1, tints: [0xff9f9a, 0xffb8a8, 0xffd0c0] },
  rainbow: { flat: 1, r: 0.45, grow: 2.2, pay: 1, tints: [0xff7fa8, 0x8fd85a, 0xffd84a, 0x7ac8ff] },
  sock: { flat: 1, r: 0.52, grow: 1.95, pay: 1, tints: [0xff6a5a, 0x5aa8ff, 0xffffff] },
  star: { flat: 1, r: 0.49, grow: 2.05, pay: 1, tints: [0xff8a4a, 0xffa86a] },
  ducky: { r: 0.49, grow: 2, pay: 1, tints: [0xffe04a] },
  phone: { flat: 1, r: 0.47, grow: 2.1, pay: 1, tints: [0x4a5068, 0xff7fa8, 0x7ac8ff] },
  dice: { r: 0.47, grow: 2.1, pay: 1, tints: [0xe05a4a, 0x4a9aff, 0xffd03a, 0x5ac85a] },
  donut: { r: 0.48, grow: 2.1, pay: 1, tints: [0xff9ac8, 0x9a5a3a, 0x9adcff] },
  rocket: { r: 0.49, grow: 2, pay: 1, tints: [0xffffff, 0xff7a6a, 0x8ad0ff] },
  dino: { r: 0.50, grow: 2.05, pay: 1, tints: [0x7ad06a, 0xb88aff] },
  bone: { r: 0.50, grow: 2, pay: 1, tints: [0xfff6e6] },
  rock: { r: 0.49, grow: 2.1, pay: 1, tints: [0x9a8a9a, 0x7a7088] },
  alien: { r: 0.49, grow: 2.05, pay: 1, tints: [0x8aff8a, 0xc88aff] },
  moonlet: { r: 0.49, grow: 2.15, pay: 1, tints: [0xb8c0e0, 0xffc8a0, 0xa0e8e0] },
};
export const SPECIALS = { chilli: { r: 0.6 }, cob: { r: 0.62 }, gold: { r: 0.5, life: 12 }, ice: { r: 0.75, life: 7 }, dough: { r: 0.62 }, bang: { r: 0.55, life: 20 }, whisk: { r: 0.65 }, cheese: { r: 0.65 }, egg: { r: 0.62 }, mirror: { r: 0.65 }, hole: { r: 0.62 } };
// Metres each giant adds to the tower.
export const GIANTS = { duck: 1, flipflop: 11, clock: 4, ukulele: 7, toilet: 2, sofa: 18, piano: 32, car: 55, bus: 95, house: 180, castle: 420, volcano: 2600, ship: 9000, ufo: 38000, planet: 120000 };
export const PLACES = ['market', 'beach', 'city', 'jungle', 'space'];
// One entry a round, from game_config.json: { snack, giant, goal: pieces to serve, special: first met here, place }
export let STAGES = [];
export const setMenu = (list) => { STAGES = list; };

// The tower after so many giants; every lap through the menu counts ten times more.
export const height = (n) => { let h = 0; for (let i = 0; i < n; i++) h += GIANTS[STAGES[i % STAGES.length].giant] * 10 ** Math.min(6, Math.floor(i / STAGES.length)); return h; };
export const stageOf = (n) => {
  const L = STAGES.length; const lap = Math.floor(n / L); const { snack, giant, goal, special, place } = STAGES[n % L]; const pool = [];
  for (let i = 0; i < Math.min(n, L); i++) if (STAGES[i].special) pool.push(STAGES[i].special);
  return { n, lap, snack, giant, goal: goal + lap * 30, special: lap ? null : special, pool, place, heat: 1 + Math.min(0.5, n * 0.022), pay: 1.17 ** n };
};
