// The twelve places, what hangs in each, and how a climb through one is laid out.

// Traits: ring (thin, he hangs through it) or barrel (swallows his middle).
//  eat: gone once he leaves  cannon: shoots him on by itself  shut: a lid opens and closes  crumble: falls apart under him
//  wear: he takes it along, and the next holes catch him more easily
export const KINDS = {
  toilet: { shape: 'barrel' }, towel: { shape: 'ring' }, washer: { shape: 'barrel' }, basket: { shape: 'barrel' }, seat: { shape: 'ring' },
  mailbox: { shape: 'barrel' }, tyre: { shape: 'ring' }, hoop: { shape: 'ring' }, cone: { shape: 'barrel' }, bin: { shape: 'barrel', shut: true },
  donut: { shape: 'ring', eat: true }, pretzel: { shape: 'ring', eat: true }, mug: { shape: 'barrel' }, toaster: { shape: 'barrel', cannon: true },
  snake: { shape: 'ring' }, trunk: { shape: 'barrel', cannon: true }, pelican: { shape: 'barrel', shut: true }, turtle: { shape: 'barrel' },
  drum: { shape: 'barrel' }, tuba: { shape: 'barrel', cannon: true }, tambourine: { shape: 'ring' }, guitar: { shape: 'barrel' },
  sweater: { shape: 'barrel', wear: true }, sock: { shape: 'barrel' }, jeans: { shape: 'barrel' }, hat: { shape: 'ring' },
  hula: { shape: 'ring' }, float: { shape: 'ring' }, popcorn: { shape: 'barrel' }, cannon: { shape: 'barrel', cannon: true },
  crown: { shape: 'ring' }, knight: { shape: 'barrel', shut: true }, cauldron: { shape: 'barrel' }, padlock: { shape: 'ring' },
  sign: { shape: 'ring' }, pipe: { shape: 'barrel' }, lift: { shape: 'barrel' }, dish: { shape: 'barrel' },
  halo: { shape: 'ring' }, cloud: { shape: 'barrel', crumble: true }, balloon: { shape: 'barrel' }, plane: { shape: 'barrel' },
  saturn: { shape: 'ring' }, ufo: { shape: 'barrel', cannon: true }, astronaut: { shape: 'barrel' }, satellite: { shape: 'ring' },
};

export const MOVES = { sway: { ax: 110, sp: 1.5 }, bob: { ay: 55, sp: 2 }, spin: { at: 0.55, sp: 1.8 }, far: { ax: 190, sp: 1.25 }, loop: { ax: 90, ay: 60, sp: 1.6 } };

// cast: [kind, move]; one is added to the mix at a time, in this order.
export const PLACES = [
  { id: 'bath', cast: [['towel'], ['washer'], ['basket'], ['seat']], end: 'chimney', bump: 'duck', food: 'donut', w: 104, gap: 315, foam: 26, need: 3 },
  { id: 'street', cast: [['mailbox'], ['tyre', 'sway'], ['hoop'], ['cone'], ['bin']], end: 'birdhouse', bump: 'pigeon', food: 'hotdog', w: 100, gap: 330, foam: 40, need: 3 },
  { id: 'bakery', cast: [['donut'], ['mug'], ['toaster'], ['pretzel', 'bob']], end: 'ketchup', bump: 'berry', food: 'cake', w: 96, gap: 340, foam: 48, need: 4 },
  { id: 'zoo', cast: [['snake', 'sway'], ['trunk'], ['turtle', 'far'], ['pelican']], end: 'beehive', bump: 'monkey', food: 'banana', w: 92, gap: 350, foam: 56, need: 4 },
  { id: 'band', cast: [['drum'], ['tambourine', 'bob'], ['tuba'], ['guitar', 'spin']], end: 'trumpet', bump: 'cymbal', food: 'candy', w: 90, gap: 355, foam: 64, need: 5 },
  { id: 'shop', cast: [['sweater'], ['jeans', 'sway'], ['hat', 'spin'], ['sock', 'bob']], end: 'onesie', bump: 'button', food: 'cookie', w: 86, gap: 360, foam: 70, need: 5 },
  { id: 'fair', cast: [['hula', 'spin'], ['cannon'], ['float', 'loop'], ['popcorn', 'sway']], end: 'claw', bump: 'ball', food: 'icecream', w: 84, gap: 365, foam: 77, need: 5 },
  { id: 'castle', cast: [['crown', 'bob'], ['knight'], ['cauldron', 'far'], ['padlock', 'spin']], end: 'keyhole', bump: 'bat', food: 'chicken', w: 80, gap: 370, foam: 84, need: 6 },
  { id: 'city', cast: [['sign', 'spin'], ['pipe', 'sway'], ['lift', 'bob'], ['dish', 'loop']], end: 'tank', bump: 'drone', food: 'burger', w: 78, gap: 375, foam: 91, need: 6, wind: 170 },
  { id: 'sky', cast: [['halo', 'bob'], ['cloud'], ['balloon', 'loop'], ['plane', 'far']], end: 'window', bump: 'storm', food: 'pizza', w: 76, gap: 380, foam: 98, need: 6, wind: 160 },
  { id: 'space', cast: [['satellite', 'spin'], ['astronaut', 'loop'], ['ufo', 'sway'], ['saturn', 'spin']], end: 'moon', bump: 'rock', food: 'star', w: 74, gap: 430, foam: 106, need: 7, grav: 0.7 },
  { id: 'hole', cast: [['donut', 'loop'], ['cannon', 'sway'], ['snake', 'far'], ['cloud', 'bob'], ['washer', 'spin'], ['tuba'], ['crown', 'loop']], end: 'blackhole', bump: 'duck', food: 'donut', w: 72, gap: 400, foam: 116, need: 7, grav: 0.85 },
];
// What can be in a present.
export const PRESENTS = ['rain', 'butter', 'float', 'drain', 'duck'];
export const COUNT = PLACES.length;
export const TWISTS = ['fatty', 'floaty', 'wild', 'tiny'];
export const HOLES = [...new Set(['toilet', ...PLACES.flatMap((p) => [...p.cast.map((c) => c[0]), p.end])])];

export function randomizer(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

let serial = 1;
export function makeHole(kind, move, x, y, w) { return { id: serial++, kind, k: KINDS[kind], move: MOVES[move] || null, bx: x, by: y, x, y, a: 0, ph: 0, w, rim: w + 34, open: 1, t: 0, gone: false, wob: 0, wobv: 0 }; }

// A place as holes, food and bumpers, from y = 0 to the ceiling.
export function layout(n, seed, { first = false, extra = [], soon = false } = {}) {
  const lap = Math.floor(n / COUNT); const p = PLACES[n % COUNT]; const rand = randomizer(seed + n * 77 + 1); const twist = lap ? TWISTS[(lap - 1 + n) % TWISTS.length] : null;
  const w = Math.max(56, p.w - lap * 7 - (twist === 'tiny' ? 10 : 0)); const gap = p.gap; const count = Math.min(17, (first ? 7 : 8) + Math.ceil((n % COUNT) * 0.5) + lap); const holes = []; const foods = []; const bumps = []; const food = (x, y) => foods.push({ x: Math.max(50, Math.min(670, x)), y, type: p.food, got: false, ph: rand() * 6 });
  const start = makeHole(n % COUNT === 0 ? 'toilet' : p.cast[0][0], null, 360, 0, w); start.start = true; if (n % COUNT) start.kind = PLACES[(n % COUNT) - 1].end; start.k = { shape: 'barrel' }; holes.push(start); let x = 360; let y = 0;
  for (let i = 1; i <= count; i++) {
    const fresh = Math.ceil((i / count) * p.cast.length * 1.15); const pick = i <= p.cast.length * 2 && i % 2 === 1 ? p.cast[Math.min(p.cast.length - 1, (i - 1) >> 1)] : p.cast[Math.floor(rand() * Math.min(p.cast.length, fresh))]; const [kind, mv] = pick;
    const reach = 130 + Math.min(1, n / 5) * 90; let nx = i === 1 && first ? 360 : x + (rand() < 0.5 ? -1 : 1) * (70 + rand() * reach); if (nx < 130 || nx > 590) nx = x - (nx - x); nx = Math.max(130, Math.min(590, nx)); const ny = y + gap * (0.92 + rand() * 0.18);
    const still = n === 0 || (n === 1 && i < 3); const h = makeHole(kind, still ? null : mv || (twist === 'wild' ? 'loop' : lap ? ['sway', 'bob', 'spin'][i % 3] : null), nx, ny, w); h.ph = rand() * 6.28; h.speed = 0.85 + rand() * 0.3 + lap * 0.12; holes.push(h);
    for (let j = 1; j <= 2; j++) if (rand() < 0.75) { const f = 0.25 + j * 0.25; food(x + (nx - x) * f + (rand() - 0.5) * 40, y + (ny - y) * f + 60); }
    if (n > 0 && i > 1 && i % 3 === 0) bumps.push({ x: nx > 360 ? 90 + rand() * 140 : 490 + rand() * 140, y: y + gap * 0.6, r: 38, type: p.bump, ph: rand() * 6, sp: 0.8 + rand() * 0.6, ax: n > 3 ? 60 : 24, hit: 0 });
    if (i === (n ? 6 : 4)) { const gx = nx > 360 ? 110 + rand() * 60 : 550 + rand() * 60; bumps.gold = bumps.gold || []; bumps.gold.push({ x: gx, y: ny + gap * 0.42, r: 46, got: false }); }
    if (n > 0 && i === (soon ? 2 : n === 1 ? 3 : 4)) bumps.present = { x: (x + nx) / 2, y: (y + ny) / 2 + 95, got: false };
    x = nx; y = ny;
  }
  for (const e of extra) holes.push(makeHole(e.kind, e.move, e.x, e.y, w)); return { n, lap, twist, p, w, holes, foods, bumps, golds: bumps.gold || [], present: bumps.present || null, top: y + gap * 0.95 };
}
