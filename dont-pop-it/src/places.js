// The eight places the bubble floats through, the things it can swallow, the sharp things that pop it,
// and the gum flavours that unlock as you go. Pure data: no drawing here.

// base: the bubble's diameter in metres when it is blown to full size in that place.
// sw: scale settings for the backdrop (see art.js drawBackdrop).
export const PLACES = [
  { id: 'garden', name: 'Garden', idn: 'Kebun', base: 0.4, goal: 7, items: ['apple', 'chicken', 'flower', 'gnome'], hard: ['cactus', 'bramble'], hspd: 58, sky: ['#a9e4ff', '#e8fbff'], ground: '#6fcf5a', far: '#7fd98a' },
  { id: 'street', name: 'Street', idn: 'Jalan', base: 3, goal: 8, items: ['scooter', 'dog', 'postbox', 'balloon'], hard: ['hedgehog', 'cactus'], hspd: 66, sky: ['#a7d8ff', '#ffe9c4'], ground: '#8c8fa3', far: '#b8b2c8' },
  { id: 'market', name: 'Market', idn: 'Pasar', base: 25, goal: 9, items: ['watermelon', 'motorbike', 'stall', 'sack'], hard: ['durian', 'pineapple'], hspd: 74, sky: ['#ffd6a5', '#fff2d0'], ground: '#c99a6b', far: '#e0b68a' },
  { id: 'beach', name: 'Beach', idn: 'Pantai', base: 180, goal: 10, items: ['boat', 'sandcastle', 'seal', 'icecream'], hard: ['urchin', 'swordfish'], hspd: 82, sky: ['#7fe3ff', '#e6feff'], ground: '#f4dfa2', far: '#4fc3d9' },
  { id: 'city', name: 'City', idn: 'Kota', base: 1200, goal: 11, items: ['car', 'bus', 'house', 'pigeon'], hard: ['antenna', 'spire'], hspd: 90, sky: ['#ff9e7a', '#ffd9a0'], ground: '#6f6a80', far: '#8f7fa8' },
  { id: 'fair', name: 'Fairground', idn: 'Pasar Malam', base: 8000, goal: 12, items: ['ferris', 'popcorn', 'tent', 'candyfloss'], hard: ['firework', 'sparkler'], hspd: 98, sky: ['#3b2a6b', '#7a4aa8'], ground: '#5a3d7a', far: '#9b5fc0' },
  { id: 'mountain', name: 'Mountain', idn: 'Gunung', base: 50000, goal: 13, items: ['cabin', 'goat', 'pine', 'cablecar'], hard: ['icicle', 'eagle'], hspd: 106, sky: ['#8bd0ff', '#e9f7ff'], ground: '#eef6ff', far: '#a9c7e8' },
  { id: 'space', name: 'Space', idn: 'Angkasa', base: 300000, goal: 14, items: ['cloud', 'plane', 'ufo', 'planet'], hard: ['asteroid', 'rocket'], hspd: 114, sky: ['#141033', '#3a2360'], ground: '#1d1740', far: '#4b3a86' },
];

// art: which drawThing() archetype draws it. r: drawn radius in px at scale 1. pts: base value. st: palette.
export const THINGS = {
  // garden
  apple: { art: 'ball', r: 30, pts: 10, st: { body: '#ff4b4b', hi: '#ff9a9a', leaf: '#3fbf55', lid: 'leaf' } },
  chicken: { art: 'critter', r: 34, pts: 12, st: { body: '#fff6e8', hi: '#ffffff', beak: '#ffb03a', comb: '#ff4b4b', legs: '#ffb03a', bulk: 1 } },
  flower: { art: 'plant', r: 30, pts: 10, st: { head: '#ff7bb0', core: '#ffe14d', stem: '#3fbf55', petals: 6, style: 'flower' } },
  gnome: { art: 'thing', r: 34, pts: 12, st: { body: '#3f7bff', hi: '#7aa8ff', hat: '#ff4b4b', beard: '#ffffff', style: 'gnome' } },
  cactus: { art: 'spike', r: 34, pts: 0, st: { body: '#3fbf55', hi: '#8bf07f', tips: '#ffe9a0' } },
  bramble: { art: 'spike', r: 32, pts: 0, st: { body: '#e0409a', hi: '#ff8fd0', tips: '#ffe9a0' } },
  // street
  scooter: { art: 'ride', r: 40, pts: 14, st: { body: '#33c7c7', hi: '#8bf0ee', wheel: '#2a1a3a', style: 'scooter' } },
  dog: { art: 'critter', r: 34, pts: 12, st: { body: '#c98b4b', hi: '#f0c48a', ear: '#8a5a2b', beak: '#4a2a1a', legs: '#c98b4b', bulk: 1.15, tail: 'wag' } },
  postbox: { art: 'thing', r: 36, pts: 14, st: { body: '#e03a3a', hi: '#ff7a7a', slot: '#2a1a3a', style: 'postbox' } },
  balloon: { art: 'thing', r: 32, pts: 12, st: { body: '#ff5a8a', hi: '#ffb0cf', style: 'balloon' } },
  hedgehog: { art: 'spike', r: 36, pts: 0, st: { body: '#8a5a3a', hi: '#c98b5b', tips: '#fff0c0' } },
  // market
  watermelon: { art: 'ball', r: 42, pts: 16, st: { body: '#2fa84f', hi: '#7be08a', leaf: '#1f7a3a', lid: 'stripe' } },
  motorbike: { art: 'ride', r: 42, pts: 16, st: { body: '#ff5a3a', hi: '#ffa070', wheel: '#2a1a3a', style: 'bike' } },
  stall: { art: 'home', r: 46, pts: 18, st: { body: '#ffe0a0', hi: '#fff3d0', roof: '#ff4b6a', roof2: '#ffffff', style: 'stall' } },
  sack: { art: 'thing', r: 36, pts: 14, st: { body: '#d9b982', hi: '#f3ddb0', tie: '#8a5a2b', style: 'sack' } },
  durian: { art: 'spike', r: 36, pts: 0, st: { body: '#9aa83f', hi: '#d6e070', tips: '#fff0a0', thorns: 12 } },
  pineapple: { art: 'spike', r: 38, pts: 0, st: { body: '#ffc93a', hi: '#ffe68a', tips: '#fff6c0', leaf: '#2fa84f', thorns: 10 } },
  // beach
  boat: { art: 'ride', r: 50, pts: 20, st: { body: '#e05a3a', hi: '#ff9a70', sail: '#ffffff', wheel: '#2a1a3a', style: 'boat' } },
  sandcastle: { art: 'home', r: 44, pts: 18, st: { body: '#f0c060', hi: '#ffe0a0', roof: '#e0a030', roof2: '#ffe0a0', style: 'castle' } },
  seal: { art: 'critter', r: 36, pts: 14, st: { body: '#9fb4c8', hi: '#d7e6f2', beak: '#2a1a3a', legs: '#9fb4c8', bulk: 1.2, tail: 'flip', nose: true } },
  icecream: { art: 'thing', r: 34, pts: 14, st: { body: '#ffb0d0', hi: '#fff', cone: '#e0a050', style: 'icecream' } },
  urchin: { art: 'spike', r: 34, pts: 0, st: { body: '#7a4bd0', hi: '#b99cff', tips: '#ffd0f0', thorns: 14 } },
  swordfish: { art: 'spike', r: 38, pts: 0, st: { body: '#3a8bff', hi: '#8bc7ff', tips: '#ffffff', nose: true } },
  // city
  car: { art: 'ride', r: 44, pts: 18, st: { body: '#3a8bff', hi: '#8bc7ff', wheel: '#2a1a3a', style: 'car' } },
  bus: { art: 'ride', r: 52, pts: 22, st: { body: '#ffc93a', hi: '#ffe68a', wheel: '#2a1a3a', style: 'bus' } },
  house: { art: 'home', r: 46, pts: 20, st: { body: '#fff0d8', hi: '#ffffff', roof: '#e04a4a', roof2: '#ff7a7a', style: 'house' } },
  pigeon: { art: 'critter', r: 30, pts: 12, st: { body: '#a9b4c8', hi: '#e0e8f4', beak: '#ffb03a', legs: '#ff7bb0', bulk: 0.9, tail: 'fan' } },
  antenna: { art: 'spike', r: 36, pts: 0, st: { body: '#9aa8b8', hi: '#dfe8f0', tips: '#ff5a5a', tall: true } },
  spire: { art: 'spike', r: 38, pts: 0, st: { body: '#cfd8e8', hi: '#ffffff', tips: '#ffe14d', tall: true } },
  // fair
  ferris: { art: 'home', r: 56, pts: 24, st: { body: '#ff7a3a', hi: '#ffc08a', roof: '#ffe14d', roof2: '#ff7bb0', style: 'ferris' } },
  popcorn: { art: 'ride', r: 44, pts: 18, st: { body: '#e04a6a', hi: '#ffa0b8', wheel: '#2a1a3a', style: 'cart', top: '#ffffff' } },
  tent: { art: 'home', r: 46, pts: 20, st: { body: '#ffe14d', hi: '#fff6a0', roof: '#3a6bff', roof2: '#ffffff', style: 'tent' } },
  candyfloss: { art: 'thing', r: 34, pts: 14, st: { body: '#ff8fd0', hi: '#ffe0f4', cone: '#ffffff', style: 'floss' } },
  firework: { art: 'spike', r: 36, pts: 0, st: { body: '#ff4b4b', hi: '#ff9a8a', tips: '#ffe14d', tall: true, top: 'cone' } },
  sparkler: { art: 'spike', r: 34, pts: 0, st: { body: '#ffb03a', hi: '#ffe68a', tips: '#ffffff', thorns: 14 } },
  // mountain
  cabin: { art: 'home', r: 46, pts: 20, st: { body: '#b0703a', hi: '#e0a060', roof: '#5a3a2a', roof2: '#8a5a3a', style: 'cabin' } },
  goat: { art: 'critter', r: 36, pts: 14, st: { body: '#fff8ec', hi: '#ffffff', beak: '#e0b090', horn: '#b09060', legs: '#8a7a6a', bulk: 1.1 } },
  pine: { art: 'plant', r: 44, pts: 18, st: { head: '#2f9f5a', hi: '#7be08a', stem: '#8a5a3a', style: 'pine' } },
  cablecar: { art: 'ride', r: 46, pts: 20, st: { body: '#ff4b4b', hi: '#ff9a9a', wheel: '#2a1a3a', style: 'cable' } },
  icicle: { art: 'spike', r: 36, pts: 0, st: { body: '#aee8ff', hi: '#e8fbff', tips: '#ffffff', tall: true } },
  eagle: { art: 'spike', r: 36, pts: 0, st: { body: '#7a5a3a', hi: '#c99a6a', tips: '#ffe14d', wings: true } },
  // space
  cloud: { art: 'thing', r: 46, pts: 18, st: { body: '#ffffff', hi: '#e8f4ff', style: 'cloud' } },
  plane: { art: 'ride', r: 50, pts: 22, st: { body: '#ffffff', hi: '#dcecff', wing: '#3a8bff', wheel: '#2a1a3a', style: 'plane' } },
  ufo: { art: 'thing', r: 42, pts: 20, st: { body: '#5ee6a0', hi: '#d0ffe0', dome: '#8be0ff', style: 'ufo' } },
  planet: { art: 'ball', r: 52, pts: 24, st: { body: '#ff9a3a', hi: '#ffd08a', leaf: '#ffd08a', lid: 'ring' } },
  asteroid: { art: 'spike', r: 40, pts: 0, st: { body: '#8a8a9a', hi: '#d0c8d8', tips: '#fff0c0', thorns: 9 } },
  gold: { art: 'ball', r: 40, pts: 100, st: { body: '#ffd23a', hi: '#fff7b0', leaf: '#ffb03a', lid: 'leaf' } },
  rocket: { art: 'spike', r: 40, pts: 0, st: { body: '#f0f0f8', hi: '#ffffff', tips: '#ff4b4b', tall: true, top: 'cone' } },
};

// Gum flavours: unlocked by the number of places cleared in total (saved). perk multiplies tucked into the sim.
export const GUMS = [
  { id: 'pink', name: 'Bubblegum', idn: 'Permen Karet', need: 0, tint: '#ff7bb0', perk: {} },
  { id: 'mint', name: 'Mint', idn: 'Mint', need: 2, tint: '#5ee6c0', perk: { leak: 0.78 } },
  { id: 'grape', name: 'Grape', idn: 'Anggur', need: 3, tint: '#a26bff', perk: { pts: 1.15 } },
  { id: 'berry', name: 'Strawberry', idn: 'Stroberi', need: 5, tint: '#ff5a7a', perk: { grow: 1.12 } },
  { id: 'lemon', name: 'Sour Lemon', idn: 'Lemon Asam', need: 7, tint: '#ffe14d', perk: { over: 1.5 } },
  { id: 'blue', name: 'Blue Razz', idn: 'Blue Razz', need: 9, tint: '#4bb6ff', perk: { leak: 0.62 } },
  { id: 'mango', name: 'Mango', idn: 'Mangga', need: 11, tint: '#ffab3d', perk: { pts: 1.3 } },
  { id: 'rainbow', name: 'Rainbow', idn: 'Pelangi', need: 14, tint: '#ffffff', perk: { pts: 1.5, grow: 1.12, leak: 0.8 }, rainbow: true },
];

export function gumById(id) { for (const g of GUMS) if (g.id === id) return g; return GUMS[0]; }

// Scale text for a diameter in metres: "18 cm", "2.4 m", "120 m", "1,200 km".
export function metres(m) {
  if (m < 1) return { v: Math.round(m * 100) + '', u: 'cm' };
  if (m < 1000) return { v: (m < 10 ? (Math.round(m * 10) / 10).toFixed(1) : Math.round(m) + ''), u: 'm' };
  const k = m / 1000;
  return { v: (k < 10 ? (Math.round(k * 10) / 10).toFixed(1) : Math.round(k).toLocaleString('en-US')), u: 'km' };
}

export function rngFor(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
