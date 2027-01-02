// What stones are made of. Colours are linear RGB. The painter in bake.js turns these numbers into rock.
// a, b: body colours. c: crystals or bands. v: veins. speck, band, vein, cell: how much of each. gloss: polish.
const rock = (o) => ({ a: [0.3, 0.29, 0.27], b: [0.2, 0.2, 0.19], c: [0.6, 0.58, 0.54], v: [0.7, 0.68, 0.64], speck: 0, speckSize: 16, band: 0, bandFreq: 5, warp: 0.5, vein: 0, veinSize: 1.1, cell: 0, fleck: 0, rough: 0.72, bump: 1, grain: 1, gloss: 0, ...o });

export const ROCKTYPES = {
  granite: rock({ a: [0.4, 0.38, 0.36], b: [0.3, 0.29, 0.28], c: [0.07, 0.07, 0.075], speck: 0.8, speckSize: 19, rough: 0.68 }),
  pinkgranite: rock({ a: [0.46, 0.27, 0.2], b: [0.42, 0.34, 0.29], c: [0.09, 0.08, 0.08], speck: 0.75, speckSize: 16, rough: 0.66 }),
  basalt: rock({ a: [0.06, 0.062, 0.066], b: [0.1, 0.1, 0.1], c: [0.2, 0.2, 0.19], speck: 0.3, speckSize: 22, rough: 0.8, bump: 1.4 }),
  sandstone: rock({ a: [0.46, 0.3, 0.17], b: [0.38, 0.22, 0.12], c: [0.3, 0.13, 0.07], band: 0.55, bandFreq: 7, warp: 0.35, rough: 0.88, bump: 0.8 }),
  limestone: rock({ a: [0.52, 0.48, 0.4], b: [0.42, 0.38, 0.31], v: [0.3, 0.24, 0.17], vein: 0.35, veinSize: 1.4, rough: 0.8 }),
  greywacke: rock({ a: [0.13, 0.14, 0.145], b: [0.18, 0.185, 0.185], v: [0.72, 0.7, 0.66], vein: 1, veinSize: 0.85, rough: 0.6, bump: 0.7 }),
  redstone: rock({ a: [0.25, 0.075, 0.045], b: [0.17, 0.06, 0.045], v: [0.6, 0.5, 0.42], vein: 0.4, veinSize: 1.2, rough: 0.62, bump: 0.8 }),
  schist: rock({ a: [0.16, 0.2, 0.15], b: [0.1, 0.13, 0.105], c: [0.3, 0.33, 0.27], band: 0.5, bandFreq: 13, warp: 0.9, fleck: 0.25, rough: 0.55 }),
  gneiss: rock({ a: [0.44, 0.41, 0.38], b: [0.34, 0.32, 0.3], c: [0.085, 0.08, 0.08], band: 0.9, bandFreq: 6, warp: 1.1, speck: 0.3, speckSize: 20, rough: 0.66 }),
};

export const COMMON = {
  dawn: [['granite', 3], ['sandstone', 2], ['greywacke', 3], ['limestone', 2], ['redstone', 1]],
  grotto: [['basalt', 3], ['schist', 3], ['greywacke', 3], ['gneiss', 2], ['limestone', 1]],
  cove: [['pinkgranite', 3], ['granite', 3], ['limestone', 2], ['gneiss', 2], ['sandstone', 1]],
  lake: [['greywacke', 3], ['gneiss', 3], ['schist', 2], ['granite', 2], ['redstone', 1]],
  tide: [['basalt', 3], ['greywacke', 2], ['redstone', 2], ['pinkgranite', 2], ['limestone', 2]],
};

const gem = (name, place, o, odds = 1) => ({ name, place, odds, ...rock({ rough: 0.2, bump: 0.12, grain: 0.18, gloss: 1, ...o }) });

export const MINERALS = {
  rosequartz: gem('Rose Quartz', 'dawn', { a: [0.72, 0.36, 0.36], b: [0.62, 0.27, 0.29], v: [0.85, 0.66, 0.64], vein: 0.5, veinSize: 1.6 }, 3),
  carnelian: gem('Carnelian', 'dawn', { a: [0.6, 0.13, 0.025], b: [0.36, 0.045, 0.012], c: [0.78, 0.42, 0.2], band: 0.7, bandFreq: 9, warp: 1.2, cell: 1 }, 2),
  tigereye: gem('Tiger Eye', 'dawn', { a: [0.32, 0.13, 0.025], b: [0.09, 0.035, 0.012], c: [0.75, 0.42, 0.09], band: 1, bandFreq: 17, warp: 0.55 }, 2),
  sunstone: gem('Sunstone', 'dawn', { a: [0.66, 0.24, 0.1], b: [0.56, 0.33, 0.2], v: [0.95, 0.5, 0.2], fleck: 1 }),

  jade: gem('Jade', 'grotto', { a: [0.1, 0.32, 0.15], b: [0.2, 0.44, 0.24], v: [0.5, 0.66, 0.5], vein: 0.35, veinSize: 1.3 }, 3),
  malachite: gem('Malachite', 'grotto', { a: [0.015, 0.22, 0.12], b: [0.008, 0.12, 0.07], c: [0.13, 0.5, 0.3], band: 1, bandFreq: 13, warp: 0.7, cell: 1 }, 2),
  serpentine: gem('Serpentine', 'grotto', { a: [0.09, 0.14, 0.05], b: [0.03, 0.06, 0.03], v: [0.42, 0.48, 0.2], vein: 0.9, veinSize: 1.8 }, 2),
  bloodstone: gem('Bloodstone', 'grotto', { a: [0.015, 0.07, 0.04], b: [0.03, 0.1, 0.055], c: [0.4, 0.015, 0.012], speck: 0.22, speckSize: 3.4 }),

  turquoise: gem('Turquoise', 'cove', { a: [0.07, 0.46, 0.46], b: [0.12, 0.55, 0.5], v: [0.07, 0.035, 0.015], vein: 1, veinSize: 2.1, rough: 0.32 }, 3),
  moonstone: gem('Moonstone', 'cove', { a: [0.66, 0.69, 0.74], b: [0.42, 0.52, 0.72], v: [0.9, 0.9, 0.9], vein: 0.25, veinSize: 1.2 }, 2),
  aquamarine: gem('Aquamarine', 'cove', { a: [0.25, 0.58, 0.62], b: [0.15, 0.44, 0.54], v: [0.75, 0.88, 0.88], vein: 0.5, veinSize: 1.7 }, 2),
  coral: gem('Fossil Coral', 'cove', { a: [0.62, 0.42, 0.28], b: [0.52, 0.32, 0.2], c: [0.8, 0.7, 0.55], speck: 0.55, speckSize: 3 }),

  lapis: gem('Lapis Lazuli', 'lake', { a: [0.012, 0.035, 0.26], b: [0.008, 0.02, 0.13], v: [0.75, 0.52, 0.2], vein: 0.25, veinSize: 1.5, fleck: 0.8 }, 2),
  sodalite: gem('Sodalite', 'lake', { a: [0.045, 0.08, 0.33], b: [0.02, 0.035, 0.15], v: [0.72, 0.7, 0.7], vein: 0.9, veinSize: 1.1 }, 3),
  onyx: gem('Banded Onyx', 'lake', { a: [0.012, 0.012, 0.014], b: [0.02, 0.018, 0.018], c: [0.78, 0.75, 0.7], band: 0.8, bandFreq: 6, warp: 0.25 }, 2),
  labradorite: gem('Labradorite', 'lake', { a: [0.055, 0.07, 0.08], b: [0.02, 0.15, 0.32], v: [0.2, 0.6, 0.8], c: [0.05, 0.36, 0.42], band: 0.45, bandFreq: 4, warp: 1.5, fleck: 0.3 }),

  amethyst: gem('Amethyst', 'tide', { a: [0.24, 0.07, 0.42], b: [0.42, 0.2, 0.6], v: [0.75, 0.65, 0.85], vein: 0.5, veinSize: 1.5 }, 3),
  rhodonite: gem('Rhodonite', 'tide', { a: [0.6, 0.14, 0.2], b: [0.5, 0.2, 0.24], v: [0.015, 0.012, 0.012], vein: 0.9, veinSize: 1.5 }, 2),
  obsidian: gem('Snowflake Obsidian', 'tide', { a: [0.008, 0.008, 0.01], b: [0.014, 0.014, 0.016], c: [0.5, 0.5, 0.5], speck: 0.3, speckSize: 3.2, rough: 0.1 }, 2),
  fluorite: gem('Fluorite', 'tide', { a: [0.1, 0.42, 0.3], b: [0.3, 0.16, 0.5], c: [0.5, 0.75, 0.68], band: 0.6, bandFreq: 5, warp: 0.5 }),

  opal: gem('Fire Opal', 'streak', { a: [0.75, 0.6, 0.52], b: [0.4, 0.68, 0.7], c: [0.95, 0.3, 0.12], v: [0.3, 0.9, 0.5], speck: 0.55, speckSize: 4, fleck: 0.6, days: 3 }),
  goldquartz: gem('Gold Quartz', 'streak', { a: [0.78, 0.76, 0.72], b: [0.64, 0.61, 0.56], v: [0.95, 0.58, 0.14], vein: 1, veinSize: 1.2, fleck: 0.6, days: 7 }),
  ruby: gem('Ruby in Zoisite', 'streak', { a: [0.1, 0.3, 0.13], b: [0.18, 0.42, 0.2], c: [0.6, 0.015, 0.075], speck: 0.42, speckSize: 2.2, days: 14 }),
  meteorite: gem('Meteorite', 'streak', { a: [0.34, 0.33, 0.32], b: [0.2, 0.2, 0.2], c: [0.62, 0.61, 0.6], band: 1, bandFreq: 15, warp: 0.05, cell: 2, metal: 1, rough: 0.28, days: 30 }),
};
