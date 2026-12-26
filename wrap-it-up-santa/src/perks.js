// The gift picked after each town. "from" is how many lifetime wraps open it.
export const PERKS = {
  long: { name: 'Longer ribbon', max: 3, from: 0 },
  swift: { name: 'Faster sleigh', max: 3, from: 0 },
  slow: { name: 'Slower dawn', max: 3, from: 0 },
  rest: { name: '+15 seconds', max: 9, from: 0 },
  warm: { name: 'Houses give more time', max: 3, from: 0 },
  trees: { name: 'Trees worth 3x', max: 2, from: 60 },
  wide: { name: 'Wider loops', max: 2, from: 160 },
  stars: { name: 'More falling stars', max: 2, from: 320 },
  strong: { name: 'Ribbon shield', max: 2, from: 560 },
  frost: { name: 'Loops freeze grumps', max: 2, from: 900 },
  dawn: { name: 'Second chance', max: 1, from: 1300 },
};

// Looks, opened by lifetime wraps in between the gifts above.
export const RIBBONS = {
  red: { name: 'Red', from: 0, a: [0.93, 0.13, 0.16], b: [1, 0.84, 0.5] },
  candy: { name: 'Candy cane', from: 30, a: [1, 0.96, 0.93], b: [0.93, 0.13, 0.2] },
  mint: { name: 'Mint', from: 110, a: [0.16, 0.78, 0.56], b: [0.95, 1, 0.95] },
  gold: { name: 'Gold', from: 230, a: [1, 0.74, 0.16], b: [1, 0.95, 0.65] },
  berry: { name: 'Berry', from: 430, a: [0.78, 0.2, 0.86], b: [1, 0.72, 0.9] },
  ice: { name: 'Ice', from: 720, a: [0.35, 0.78, 1], b: [0.95, 1, 1] },
  lights: { name: 'Northern lights', from: 1100, a: [0.2, 1, 0.65], b: [0.55, 0.45, 1], flow: 1 },
  rainbow: { name: 'Rainbow', from: 1600, a: [1, 1, 1], b: [1, 1, 1], flow: 2 },
};
export const SLEIGHS = {
  classic: { name: 'Classic', from: 0, c: [0.82, 0.1, 0.13] },
  pine: { name: 'Pine', from: 80, c: [0.09, 0.45, 0.28] },
  night: { name: 'Midnight', from: 270, c: [0.18, 0.24, 0.62] },
  ginger: { name: 'Gingerbread', from: 500, c: [0.66, 0.36, 0.16] },
  snow: { name: 'Snow', from: 810, c: [0.9, 0.94, 1] },
  gold: { name: 'Golden', from: 1450, c: [0.98, 0.7, 0.14] },
};

export const TRACK = [
  ...Object.entries(PERKS).map(([id, o]) => ({ kind: 'gift', id, ...o })),
  ...Object.entries(RIBBONS).map(([id, o]) => ({ kind: 'ribbon', id, ...o })),
  ...Object.entries(SLEIGHS).map(([id, o]) => ({ kind: 'sleigh', id, ...o })),
].filter((o) => o.from > 0).sort((a, b) => a.from - b.from);
