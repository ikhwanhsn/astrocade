// The ten places, what stands in each and who tries to put the baby to bed.
import { KINDS } from './kinds.js';

export const randomizer = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// W, D: half the width and depth. hp: how tough things are. nap: seconds from wide awake to asleep. who: [skin, way, how many at most, seconds until the first]. tall: size of the people.
// put: [kind, how many, near]. gifts: what falls from the sky. par and chain: what the second and third star ask for.
export const PLACES = [
  { id: 'living', W: 8.2, D: 10.8, hp: 0.85, nap: 24, tall: 1, big: 'piano', at: [0, -7.4], gifts: ['toilet'], who: [['dad', 'hug', 1, 11]], par: 30, chain: 34, put: [['blocks', 7], ['duckling', 12], ['vase', 12], ['lamp', 5], ['sofa', 2], ['plant', 8], ['tv', 2], ['chair', 8], ['table', 2], ['bookcase', 2], ['globe', 2], ['vacuum', 1]] },
  { id: 'market', W: 10.4, D: 13.5, hp: 1, nap: 24, tall: 1, big: 'cantower', at: [0, -9.1], gifts: ['fridge'], who: [['keeper', 'hug', 1, 9], ['lady', 'run', 2, 0]], par: 34, chain: 84, put: [['goods', 13, 'rows'], ['cans', 14], ['melon', 22, 'heap'], ['eggs', 13], ['crate', 13], ['trolley', 8], ['cart2', 2], ['freezer', 6], ['till', 5]] },
  { id: 'party', W: 10.4, D: 14.2, hp: 1.7, nap: 23, tall: 1, big: 'castle', at: [0, -10.1], gifts: ['pinata'], who: [['aunt', 'throw', 2, 7], ['man', 'hug', 1, 13], ['lady', 'run', 2, 0]], par: 32, chain: 72, put: [['cake', 5], ['balloon', 26], ['table', 5], ['chair', 13], ['present', 19, 'heap'], ['pot', 11], ['gnome', 13], ['laundry', 5], ['bush', 10], ['swing', 2], ['pool', 2]] },
  { id: 'street', W: 11.7, D: 16.2, hp: 1.6, nap: 22, tall: 0.9, big: 'donutshop', at: [0, -12.4], gifts: ['car'], who: [['cop', 'hug', 2, 7], ['suit', 'run', 3, 0], ['cook', 'throw', 1, 16]], par: 34, chain: 65, put: [['car', 14, 'road'], ['hydrant', 6], ['cone', 19], ['bin', 14], ['bench', 8], ['tree', 11], ['stall', 8], ['lamppost', 10], ['crate', 10], ['van', 1]] },
  { id: 'fair', W: 11.7, D: 16.2, hp: 1.8, nap: 21, tall: 0.8, big: 'bigwheel', at: [0, -13.2], gifts: ['fireworks'], who: [['clown', 'throw', 2, 6], ['cop', 'hug', 2, 10], ['lady', 'run', 4, 0]], par: 33, chain: 56, put: [['carousel', 2], ['tent', 10], ['teacup', 11, 'heap'], ['popcorn', 8], ['duckstand', 6], ['balloon', 26], ['stall', 5], ['bin', 10], ['lamppost', 8], ['minitrain', 1], ['bench', 6]] },
  { id: 'museum', W: 11.7, D: 14.9, hp: 2.2, nap: 20, tall: 0.85, big: 'dino', at: [0, -10.5], gifts: ['gum'], who: [['guard', 'hug', 2, 5], ['drone', 'song', 1, 12], ['suit', 'run', 3, 0]], par: 36, chain: 85, put: [['urn', 14], ['bust', 13], ['statue', 8], ['mummy', 6], ['rope', 26], ['painting', 13], ['egg2', 5], ['globe', 6], ['bookcase', 5], ['vase', 14]] },
  { id: 'harbour', W: 13, D: 17.6, hp: 2.7, nap: 20, tall: 0.7, big: 'ship', at: [0, -11], gifts: ['magnet', 'whale'], who: [['sailor', 'hug', 3, 5], ['cook', 'throw', 2, 9], ['drone', 'song', 1, 14]], par: 40, chain: 95, put: [['box', 14, 'rows'], ['barrel', 22, 'heap'], ['crate', 16], ['forklift', 2], ['crab', 11], ['boatup', 5], ['crane', 2], ['cone', 13], ['lamppost', 6]] },
  { id: 'city', W: 14.3, D: 18.9, hp: 2.7, nap: 19, tall: 0.42, big: 'skyscraper', at: [0, -13.8], gifts: ['bus'], who: [['cop', 'hug', 4, 4], ['drone', 'song', 2, 8], ['suit', 'run', 6, 0]], par: 42, chain: 140, put: [['flat', 21, 'grid'], ['office', 11, 'grid'], ['hut', 19, 'grid'], ['stadium', 1], ['watertower', 5], ['gas', 10], ['treelet', 35], ['minicar', 19, 'road'], ['minibus', 5]] },
  { id: 'base', W: 13, D: 18.9, hp: 4, nap: 18, tall: 0.6, big: 'bigrocket', at: [0, -13.1], gifts: ['rocket'], who: [['astro', 'hug', 4, 4], ['drone', 'song', 2, 7], ['boss', 'throw', 2, 9]], par: 38, chain: 125, put: [['fuel', 22, 'heap'], ['console', 11], ['dish', 10], ['rover', 2], ['lander', 5], ['minirocket', 10], ['crate', 16], ['cone', 22], ['lamppost', 8]] },
  { id: 'space', W: 14.3, D: 18.9, hp: 4.2, nap: 17, tall: 0.6, big: 'sleepymoon', at: [0, -13], gifts: ['moon'], who: [['drone', 'song', 3, 3], ['astro', 'throw', 3, 6], ['bot', 'hug', 1, 12]], par: 38, chain: 110, put: [['planet', 13], ['pink', 10], ['ringed', 8], ['gasball', 8], ['rock', 54], ['sat', 8], ['icecream', 10]] },
];
export const COUNT = PLACES.length;
export const TWISTS = ['low', 'twin', 'fast', 'crowd', 'giant'];
export const spotIn = (n) => n % COUNT;

export const boxOf = (type, turn) => { const k = KINDS[type]; return k.w ? (turn ? [k.d, k.w] : [k.w, k.d]) : null; };
export function thing(type, x, z, rand, turn = 0) {
  const k = KINDS[type]; const b = boxOf(type, turn);
  return { type, k, x, z, y: 0, r: k.r, w: b && b[0], d: b && b[1], turn, yaw: b ? 0 : rand() * 6.28, hue: rand(), floors: k.stack || 1, hp: k.hp, drop: 0, state: 'idle' };
}
// Distance from a point to the edge of a thing; below 0 is inside.
export const gap = (o, x, z) => { if (!o.w) return Math.hypot(o.x - x, o.z - z) - o.r; const dx = Math.abs(o.x - x) - o.w / 2; const dz = Math.abs(o.z - z) - o.d / 2; return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };

export function build(n, seed = 0, extra = {}) {
  const p = PLACES[n % COUNT]; const rand = randomizer(1000 + n * 77 + seed); const { W, D } = p; const out = [];
  const big = thing(p.big, p.at[0], p.at[1], () => 0.3); big.big = true; big.yaw = 0; out.push(big);
  const start = [0, D * 0.42];
  const free = (type, x, z, turn, pad = 0.18) => { const b = boxOf(type, turn); const k = KINDS[type]; const hw = b ? b[0] / 2 : k.r; const hd = b ? b[1] / 2 : k.r; if (Math.abs(x) + hw > W - 0.1 || Math.abs(z) + hd > D - 0.1) return false; if (Math.hypot(x - start[0], z - start[1]) < 1.7 + Math.min(hw, hd)) return false; if (Math.abs(x) < 1.5 + hw && z > start[1] && z < start[1] + 3.6) return false; return out.every((o) => { const ow = o.w ? o.w / 2 : o.r; const od = o.w ? o.d / 2 : o.r; const m = o.big ? 0.8 : pad; return Math.abs(o.x - x) > ow + hw + m || Math.abs(o.z - z) > od + hd + m; }); };
  const place = (type, x, z, turn = 0, pad) => { if (!free(type, x, z, turn, pad)) return false; out.push(thing(type, x, z, rand, turn)); return true; };
  for (const [type, count, way] of p.put) {
    let left = count; let tries = 0; const k = KINDS[type];
    if (type === p.put[0][0] || k.hp < 0.6) { for (let i = 0; i < 30 && left > count - 2; i++) { const a = rand() * 6.28; if (place(type, start[0] + Math.cos(a) * (2.4 + rand()), start[1] + Math.sin(a) * (2.4 + rand()), 0)) left--; } } // something to hit from the very first swing
    if (way === 'rows') for (let j = 0; j < 40 && left > 0; j++) { const x = (Math.floor(rand() * 4) - 1.5) * (W / 2.3); const z = -D * 0.35 + Math.floor(rand() * 5) * 3.1; if (place(type, x, z, 0)) left--; }
    if (way === 'grid') for (let j = 0; j < 160 && left > 0; j++) { const x = (Math.floor(rand() * 9) - 4) * 2.45; const z = (Math.floor(rand() * 11) - 5) * 2.45; const q = Math.abs(Math.round(x / 2.45)) % 3; if (q === 2 && k.stack) continue; if (place(type, x, z, 0, 0.12)) left--; }
    if (way === 'road') for (let j = 0; j < 60 && left > 0; j++) { const s = rand() < 0.5 ? -1 : 1; if (place(type, s * (1.1 + rand() * 0.5) + (n === 7 ? s * 2.45 * Math.floor(rand() * 3) : 0), (rand() - 0.5) * 2 * D, rand() < 0.15 ? 1 : 0)) left--; }
    if (way === 'heap') while (left > 0 && tries++ < 60) { const cx = (rand() - 0.5) * 2 * (W - 1.5); const cz = (rand() - 0.5) * 2 * (D - 1.5); let got = 0; for (let j = 0; j < 14 && left > 0 && got < 5; j++) if (place(type, cx + (rand() - 0.5) * 2.4, cz + (rand() - 0.5) * 2.4, 0, 0.02)) { left--; got++; } }
    tries = 0; while (left > 0 && tries++ < 300) { const wall = way !== 'free' && ['bookcase', 'painting', 'goods', 'sofa'].includes(type) && rand() < 0.5; const turn = k.w && !wall && rand() < 0.4 ? 1 : 0; const x = (rand() - 0.5) * 2 * W; const z = wall ? -D + KINDS[type].d / 2 + 0.2 : (rand() - 0.5) * 2 * D; if (place(type, x, z, turn)) left--; }
  }
  for (const q of extra[p.id] || []) if (KINDS[q.type]) out.push(thing(q.type, q.x, q.z, rand));
  const lap = Math.floor(n / COUNT);
  // Later rounds: tougher things, and every place has a twist.
  return { ...p, n, lap, start, things: out, par: Math.round(p.par * (lap ? 1.3 : 1)), hp: lap ? Math.max(p.hp, 4.4 + 0.25 * (n % COUNT)) : p.hp, twist: lap ? TWISTS[(n + lap) % TWISTS.length] : null };
}
