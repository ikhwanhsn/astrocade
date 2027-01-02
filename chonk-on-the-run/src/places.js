// The places Oyen outgrows, what lies around in each, and what Grandma turns up in.
// s, m, l and xl are sizes: edible at once, half way, near the end, and never (unless in a zoomies).
// Things are 2.5 times smaller after each move up, so the biggest things of one place are snacks in the next.
export const GROW = 2.5; export const SMALL = 0.8; export const CHUNK = 14;

export const KINDS = {
  sausage: { r: 0.42 }, egg: { r: 0.42 }, donut: { r: 0.45 }, prawn: { r: 0.42 }, drumstick: { r: 0.5 },
  fish: { r: 0.95 }, cake: { r: 1.0 }, chickenroast: { r: 1.0 }, rice: { r: 1.55 }, stool: { r: 1.5 }, table: { r: 2.7 }, fridge: { r: 2.5 },
  apple: { r: 0.42 }, chick: { r: 0.42, run: 2.2 }, mushroom: { r: 0.42 },
  hen: { r: 0.95, run: 3.4 }, melon: { r: 0.95 }, pot: { r: 1.0 }, laundry: { r: 1.6 }, bush: { r: 1.55 }, palm: { r: 2.3, hard: 0.35 }, shed: { r: 2.8 },
  cone: { r: 0.42 }, satay: { r: 0.45 }, crate: { r: 0.5 },
  cart: { r: 1.05 }, scooter: { r: 0.95, run: 3 }, bench: { r: 1.05 }, car: { r: 1.65, run: 2.6 }, stall: { r: 1.7 }, shop: { r: 2.9 }, tree: { r: 2.4, hard: 0.45 },
  minicar: { r: 0.46, run: 3 }, treelet: { r: 0.5 },
  hut: { r: 1.0 }, bus: { r: 1.15, run: 2.6 }, house: { r: 1.6 }, tank: { r: 1.55 }, block: { r: 2.7 }, wheel: { r: 2.8 },
  cottage: { r: 0.46 }, minibus: { r: 0.44, run: 3 }, flats: { r: 1.05 }, dish: { r: 1.0 }, office: { r: 1.6 }, stadium: { r: 1.75 }, tower: { r: 2.5 }, spire: { r: 2.4 },
  skyline: { r: 0.5 }, boat: { r: 0.46, run: 2.4 }, isle: { r: 1.05 }, whale: { r: 1.05, run: 2.6 }, liner: { r: 1.6, run: 1.6 }, volcano: { r: 1.75 }, peak: { r: 2.9 },
  rock: { r: 0.44 }, sat: { r: 0.48 }, planet: { r: 1.05 }, pink: { r: 1.0 }, ringed: { r: 1.6 }, gas: { r: 1.7 }, sun: { r: 2.8 },
  moon: { r: 3.0 },
};

export const PLACES = [
  { id: 'kitchen', s: ['sausage', 'egg', 'donut', 'prawn', 'drumstick'], m: ['fish', 'cake', 'chickenroast'], l: ['rice', 'stool'], xl: ['table', 'fridge'], need: 52, kg: 4, gran: 'foot', pal: null },
  { id: 'garden', s: ['apple', 'chick', 'mushroom'], m: ['hen', 'melon', 'pot'], l: ['laundry', 'bush'], xl: ['palm', 'shed'], need: 100, kg: 12, gran: 'bike', pal: 'dog' },
  { id: 'market', s: ['cone', 'satay', 'crate'], m: ['cart', 'scooter', 'bench'], l: ['car', 'stall'], xl: ['shop', 'tree'], need: 165, kg: 90, gran: 'scooter', pal: 'broom', road: true },
  { id: 'town', s: ['minicar', 'treelet', 'minicar'], m: ['hut', 'bus', 'hut'], l: ['house', 'tank'], xl: ['block', 'wheel'], need: 195, kg: 1500, gran: 'engine', pal: 'vacuum', road: true },
  { id: 'city', s: ['cottage', 'minibus', 'cottage'], m: ['flats', 'dish', 'flats'], l: ['office', 'stadium'], xl: ['tower', 'spire'], need: 230, kg: 60000, gran: 'heli', pal: 'drone', road: true },
  { id: 'islands', s: ['skyline', 'boat', 'boat'], m: ['isle', 'whale'], l: ['liner', 'volcano'], xl: ['peak'], need: 250, kg: 2e6, gran: 'robot', pal: 'plane' },
  { id: 'space', s: ['rock', 'sat', 'rock'], m: ['planet', 'pink'], l: ['ringed', 'gas'], xl: ['sun'], need: 280, kg: 5e8, gran: 'ufo', pal: 'comet' },
];
export const LAST = PLACES.length - 1;

// speed and turn are shares of the cat's speed and radians a second; every is seconds between attacks.
export const GRANS = {
  foot: { r: 0.75, speed: 0.8, turn: 5, every: 3.6, solid: true },
  bike: { r: 0.9, speed: 0.9, turn: 2.3, every: 3.3, solid: true },
  scooter: { r: 1.0, speed: 0.98, turn: 1.65, every: 3.8, solid: true },
  engine: { r: 1.5, speed: 0.9, turn: 1.7, every: 4, solid: true },
  heli: { r: 1.2, speed: 0.95, turn: 3, every: 3, air: true },
  robot: { r: 1.6, speed: 0, turn: 3, every: 1.5 },
  ufo: { r: 1.6, speed: 0.8, turn: 4, every: 4.6, air: true },
};
// Helpers either charge along a red line or follow for a while.
export const PALS = {
  dog: { way: 'charge', r: 0.8 }, vacuum: { way: 'charge', r: 1.1 }, plane: { way: 'charge', r: 1.2 }, comet: { way: 'charge', r: 1.2 },
  broom: { way: 'follow', r: 0.75 }, drone: { way: 'follow', r: 0.8 },
};
// Snacks that change the cat for the rest of the run. Three turn up at a time and the cat can take one; each can be taken LEVELS times.
export const POWERS = ['kitten', 'laser', 'wings', 'pan', 'beans', 'magnet', 'mouth', 'chili']; export const LEVELS = 3;
export const TREATS = { box: 0, cuke: 1, nip: 1, milk: 1 };
