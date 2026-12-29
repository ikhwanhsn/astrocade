// The places, in order. Each brings one new thing to sneeze at and one new trouble.
import { KINDS } from './kinds.js';

const TAU = Math.PI * 2;
const DOWN = Math.PI / 2;

// A sheet to lay a room out on
class Plan {
  constructor() { this.things = []; this.folk = []; }
  put(type, x, z, more = {}) { this.things.push({ type, x, z, ...more }); return this; }
  on(type, x, z, host, more = {}) { return this.put(type, x, z, { y: KINDS[host].h, ...more }); }
  who(who, x, z, more = {}) { this.folk.push({ who, x, z, ...more }); return this; }
  // shelves with something on every board
  shelf(host, x, z, fill, { side = false, step = 0.55, top = null } = {}) {
    const k = KINDS[host]; this.put(host, x, z, { face: side ? DOWN : 0 }); const n = Math.floor((k.w - 0.3) / step); let i = 0;
    for (const y of k.levels) for (let j = 0; j < n; j++) { const s = (j - (n - 1) / 2) * step; const t = Array.isArray(fill) ? fill[i++ % fill.length] : fill; this.put(t, side ? x : x + s, side ? z + s : z, { y: y + 0.02, look: i, yaw: side ? (x > 0 ? -DOWN : DOWN) : 0 }); }
    if (top) for (let j = -1; j < 2; j++) this.put(top, side ? x : x + j * 0.85, side ? z + j * 0.85 : z, { y: k.h, look: j }); return this;
  }
  // a pyramid of playing cards, rows deep
  tower(x, z, n, rows = 2, side = false) {
    const add = (type, u, v, y, lean) => this.put(type, side ? x + v : x + u, side ? z + u : z + v, { y, lean, face: side ? DOWN : 0 });
    for (let l = 0; l < n; l++) for (let r = 0; r < rows; r++) for (let i = 0; i < n - l; i++) { const u = (i - (n - l - 1) / 2) * 0.58; const v = (r - (rows - 1) / 2) * 0.62; add('card', u - 0.13, v, l * 0.56, -1); add('card', u + 0.13, v, l * 0.56, 1); if (i < n - l - 1) add('flat', u + 0.29, v, l * 0.56 + 0.51, 0); } return this;
  }
  row(type, pts, step = 0.48) {
    let left = 0; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i]; const [x1, z1] = pts[i + 1]; const L = Math.hypot(x1 - x0, z1 - z0); const a = Math.atan2(z1 - z0, x1 - x0); for (let s = left; s < L; s += step) { this.put(type, x0 + ((x1 - x0) * s) / L, z0 + ((z1 - z0) * s) / L, { face: a }); left = s + step - L; } } return this;
  }
  curve(type, f, from, to, step = 0.46) { let [x, z] = f(from); for (let i = 1; i <= 900; i++) { const [a, b] = f(from + ((to - from) * i) / 900); if (Math.hypot(a - x, b - z) >= step) { this.put(type, x, z, { face: Math.atan2(b - z, a - x) }); x = a; z = b; } } return this; }
}

const ROOMS = [
  // 1: one breath from a world record
  { id: 'cards', look: 0, w: 11, d: 13, hero: [-3.1, 0.7], face: 0, goal: 0.72, rate: 1, make: (p) => {
    p.tower(0.95, 0.5, 7, 2); p.who('builder', 1.05, -1.4, { job: 'chase', face: DOWN });
    p.put('sofa', 2.2, -5.2).put('lamp', -0.2, -5.4).put('lamp', 4.6, -5.2).put('plant', -4.6, -4.6).put('table', -2.6, -4.2).on('tv', -2.6, -4.2, 'table');
    p.put('round', -3.4, 4.6).on('vase', -3.4, 4.6, 'round').on('cups', -3.9, 4.3, 'round').on('cups', -2.9, 4.3, 'round').put('chair', -1.8, 4.7).put('plant', 4.5, 4.8).put('vase', 4.6, -2).put('vase', 4.7, 2.6); } },
  // 2: the china shop
  { id: 'china', look: 1, w: 11, d: 14, hero: [0, 1.6], goal: 0.78, rate: 1, make: (p) => {
    for (const x of [-3.7, 0, 3.7]) p.shelf('rack', x, -5.9, ['plate', 'vase', 'cups'], { top: 'vase' }); for (const s of [-1, 1]) { p.shelf('rack', s * 4.7, -1.6, ['plate', 'plate', 'cups'], { side: true }); p.shelf('rack', s * 4.7, 2.6, ['vase', 'cups'], { side: true }); }
    for (const [x, z] of [[-2.1, -2.6], [2.1, -2.6], [-2.3, 4.6], [2.3, 4.6]]) { p.put('round', x, z); for (let i = 0; i < 4; i++) p.on(i % 2 ? 'cups' : 'vase', x + Math.cos(i * 1.57 + 0.6) * 0.6, z + Math.sin(i * 1.57 + 0.6) * 0.6, 'round'); }
    p.put('urn', 0, -3.4).put('urn', -4.6, 5.8).put('urn', 4.6, 5.8); p.who('keeper', 0, -4.6, { job: 'chase' }).who('lady', 2.3, 0.4).who('man', -2.6, 0.6); } },
  // 3: dominoes
  { id: 'domino', look: 2, w: 11, d: 16, hero: [-4.2, 5.4], face: 0, goal: 0.85, rate: 2, make: (p) => {
    const spiral = (t) => { const r = 3.1 - t * 0.24; return [Math.cos(t) * r, -2.4 + Math.sin(t) * r]; }; p.curve('domino', spiral, 0.05, TAU * 1.75); p.put('statue', 0, -2.4);
    p.curve('domino', (t) => [-3 + t * 1.05, 5 + Math.sin(t * 2.1) * 0.9], 0.4, 7.2); p.curve('domino', (t) => [4.6 - Math.cos(t) * 0.4, 3 - t * 0.8], 0, 12); p.curve('domino', (t) => [-4.5 + Math.sin(t * 1.3) * 0.5, 3 - t * 0.8], 0, 12); p.row('domino', [[-3.6, 7.3], [3.8, 7.3]]); p.row('domino', [[-3, 2.6], [3, 2.6]]);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) p.put('flowers', x, -7.4);
    p.who('judge', 4.6, -7, { job: 'chase', wait: 3 }).who('judge', -4.6, -7, { job: 'chase', wait: 5 }); for (const x of [-2.4, 0, 2.4]) p.who(x > 0 ? 'lady' : 'man', x, -7); } },
  // 4: the wedding, and pepper
  { id: 'wedding', look: 3, w: 11.5, d: 16, hero: [0, 2.4], face: -DOWN, goal: 0.8, rate: 2, make: (p) => {
    p.put('table', 0, -2.4).on('cake', 0, -2.4, 'table').put('tier', 0, -2.4, { y: 1.72 }).put('tier', 0, -2.4, { y: 2.34 }).put('arch', 0, -6.4); p.who('bride', -0.8, -5.2, { job: 'chase', wait: 0 }).who('groom', 0.8, -5.2, { job: 'chase', wait: 2.5 });
    for (const s of [-1, 1]) { p.put('flowers', s * 2.1, -6.3).put('flowers', s * 2.2, -2.4); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = s * (2.6 + j * 1.3); const z = -0.2 + i * 1.7; p.put('chair', x, z + 0.25); if ((i + j) % 2 === 0) p.who(s > 0 ? 'lady' : 'man', x, z - 0.1, { sits: true, face: -DOWN }); }
      p.put('round', s * 3.4, 6.3); for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) p.put('glass', s * 3.4 + (i - (2 - l) / 2) * 0.36, 6.3 + (j - (2 - l) / 2) * 0.36, { y: 1 + l * 0.44 }); for (const z of [-4.6, 7.2]) p.put('balloon', s * 5, z).put('balloon', s * 4.5, z - 0.4); }
    p.put('pepper', -1.5, 0.9).put('pepper', 0, 5.6); } },
  // 5: shhh
  { id: 'library', look: 4, w: 11.5, d: 17, hero: [0, 6], face: -DOWN, goal: 0.78, rate: 2, make: (p) => {
    for (let i = 0; i < 4; i++) for (const x of [-3.7, 3.7]) p.shelf('bookcase', x, 2.4 - i * 2.3, 'books', { step: 0.66 }); for (let i = 0; i < 2; i++) p.shelf('bookcase', -1.55 + i * 3.1, -7.9, 'books', { step: 0.66, top: 'books' });
    p.put('desk', 0, -5.2).on('globe', 0.5, -5.2, 'desk').on('books', -0.5, -5.2, 'desk'); for (const z of [-2.6, 1.2]) { p.put('round', 0, z).on('books', -0.3, z, 'round').on('lamp', 0.3, z, 'round'); p.who(z > 0 ? 'man' : 'lady', 0, z + 1.35, { sits: true, face: -DOWN }); }
    p.who('librarian', 0, -6.3, { job: 'chase' }).who('librarian', -5, 7.6, { job: 'chase', wait: 9 }); p.put('pepper', 1.4, 3.8); } },
  // 6: the night market, and chili
  { id: 'market', look: 5, w: 12, d: 17, hero: [0, 5.2], face: -DOWN, goal: 0.78, rate: 4, make: (p) => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 3.4 - i * 3.9; p.put('cart', s * 4.1, z, { face: DOWN }); for (let j = 0; j < 3; j++) p.put(i === 1 ? 'kerupuk' : 'satay', s * 2.75, z - 0.6 + j * 0.62, i === 1 ? {} : {}); if (i < 2) p.put('lantern', s * 2.6, z - 2); }
    for (let l = 0; l < 3; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 2; j++) p.put('melon', (i - (3 - l) / 2) * 0.72, -2 + j * 0.7, { y: l * 0.6 }); for (const [x, z] of [[-1, -5.5], [0, -5.8], [1, -5.5]]) p.put('crate', x, z).put('kerupuk', x, z, { y: 0.75 }); for (let i = 0; i < 7; i++) p.put('hen', Math.cos(i * 2.4) * (0.6 + i * 0.16), 1.5 + Math.sin(i * 2.4) * 0.8);
    p.put('chili', 0, 3.4).put('chili', -1.6, -3.9).put('pepper', 1.7, -0.2); p.who('cook', -5, -7, { job: 'chase', wait: 1 }).who('cook', 5, -7, { job: 'chase', wait: 4 }).who('cook', 0, -7.6, { job: 'chase', wait: 9 }).who('lady', 1.6, 2.6).who('man', -1.6, 0.4).who('lady', 1.5, -4); } },
  // 7: the museum, and its dinosaur
  { id: 'museum', look: 6, w: 12, d: 18, hero: [0, 6.4], face: -DOWN, goal: 0.78, rate: 6, make: (p) => {
    // tail, back, neck, legs: every bone hangs on its neighbours
    for (let i = 0; i < 15; i++) { const u = i / 14; p.put('bone', -4.1 + u * 7.2, -1.6 + Math.sin(u * 3) * 0.5, { y: 0.9 + Math.sin(u * 2.7) * 1.7, look: i > 4 && i < 11 ? 1 : 0, face: 0 }); } p.put('skull', 3.9, -1.5, { y: 2 }); for (const x of [-0.8, 1.4]) for (const z of [-0.7, 0.7]) for (let l = 0; l < 3; l++) p.put('bone', x, -1.3 + z, { y: l * 0.52, look: 2 }); for (let i = 0; i < 9; i++) p.put('rope', -4.2 + i * 1.05, 0.9);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.put('plinth', s * 5, 5.6 - i * 2).on(i === 1 ? 'urn' : 'bust', s * 5, 5.6 - i * 2, 'plinth'); p.put('statue', s * 4.6, -4.4).put('mummy', s * 2.6, -8).put('mummy', s * 3.9, -8); } p.put('urn', 0, -7.6).put('plinth', -2, 3.6).on('bust', -2, 3.6, 'plinth').put('plinth', 2, 3.6).on('bust', 2, 3.6, 'plinth');
    p.put('ice', 0, 3.6).put('ice', 1.8, -5.6).put('pepper', -1.9, -4.6); p.who('guard', -5, -8, { job: 'chase', wait: 1 }).who('guard', 5, -8, { job: 'chase', wait: 3 }).who('guard', -5.2, 8, { job: 'chase', wait: 8 }).who('guard', 5.2, 8, { job: 'chase', wait: 13 }).who('lady', -3, 1.9).who('man', 3, 1.9); } },
  // 8: the orchestra, and bubblegum
  { id: 'concert', look: 7, w: 12, d: 17, hero: [0, 5.4], face: -DOWN, goal: 0.78, rate: 5, make: (p) => {
    p.put('piano', -3.3, 1.2); const kinds = [['cello', 4.4, 7], ['horn', 6.3, 9], ['drum', 8.2, 7]]; for (const [type, r, n] of kinds) for (let i = 0; i < n; i++) { const a = -Math.PI + 0.42 + ((Math.PI - 0.84) * i) / (n - 1); const x = Math.cos(a) * r * 0.72; const z = 1.6 + Math.sin(a) * r; if (type === 'cello' && x < -2.4 && z > -0.6) continue; p.put(type, x, z); p.put('stand', x * 0.86, z + 0.75); if ((i + n) % 2) p.who(i % 4 < 2 ? 'tails' : 'gown', x * 1.02, z - 0.75, { sits: true }); }
    for (let i = 0; i < 6; i++) p.put('flowers', -4.4 + i * 1.75, 7.8); p.put('gum', 0, 3.2).put('gum', 2.6, 0.2).put('pepper', -0.4, -1.4); p.who('maestro', 0, 1.2, { job: 'chase' }).who('guard', 5.2, 7.4, { job: 'chase', wait: 6 }).who('guard', -5.2, 7.4, { job: 'chase', wait: 11 }); } },
  // 9: the office, where everybody catches it
  { id: 'office', look: 8, w: 12, d: 18, hero: [0, 6.8], face: -DOWN, goal: 0.78, rate: 6, make: (p) => {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = s * 2.7; const z = 4 - i * 3.3; p.put('desk', x, z).on('screen', x + s * 0.4, z, 'desk'); for (let j = 0; j < 7; j++) p.put('paper', x - s * 0.5, z, { y: 0.95 + j * 0.08, look: j }); p.put('chair', x, z - 1); p.who((i + (s > 0 ? 1 : 0)) % 2 ? 'suit' : 'blouse', x, z - 1.1, { sits: true }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.put(i === 1 ? 'copier' : 'cooler', s * 5.1, 2.2 - i * 3.3); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) p.put('paper', -2.4 + i * 1.2, -8, { y: j * 0.08, look: i + j }); p.put('pepper', 0, 2.4).put('pepper', 0, -1).put('pepper', 0, -4.4).put('gum', -5, 6); p.who('boss', 0, -7, { job: 'chase', wait: 1.5 }).who('guard', 5.2, 8, { job: 'chase', wait: 7 }).who('guard', -5.2, 8, { job: 'chase', wait: 10 }).who('nurse', 0, -8.4, { job: 'chase', wait: 14 }); } },
  // 10: where the tissues come from
  { id: 'factory', look: 10, w: 12.5, d: 18, hero: [0, 6], face: -DOWN, goal: 0.78, rate: 7, make: (p) => {
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const z = 3.4 - i * 3.6; p.put('belt', s * 4, z); for (let j = 0; j < 4; j++) p.on('tissues', s * 4 - 1.1 + j * 0.74, z, 'belt'); } for (let l = 0; l < 5; l++) for (let i = 0; i < 5 - l; i++) for (let j = 0; j < 2; j++) p.put('roll', s * 1.9 + (i - (4 - l) / 2) * 0.66, -1.9 + j * 0.7, { y: l * 0.47 }); for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) p.put('roll', s * 4.6 + (i - (3 - l) / 2) * 0.66, 7.6, { y: l * 0.47 }); }
    p.put('bigroll', 0, -5.8); for (const s of [-1, 1]) p.put('crate', s * 2.4, -6.6).put('crate', s * 2.4, -6.6, { y: 0.76 }); p.put('chili', 0, 1.6).put('gum', 0, -3.2).put('ice', -1.8, 7.9); p.who('nurse', -4, -7.4, { job: 'chase', wait: 1 }).who('nurse', 4, -7.4, { job: 'chase', wait: 3 }).who('nurse', -5.4, 5.6, { job: 'chase', wait: 7 }).who('nurse', 5.4, 5.6, { job: 'chase', wait: 11 }).who('nurse', 0, -8.2, { job: 'chase', wait: 15 }); } },
  // 11: three, two, one
  { id: 'rocket', look: 9, w: 13, d: 19, hero: [0, 7], face: -DOWN, goal: 0.8, rate: 8, make: (p) => {
    p.put('rocket', 0, -3.4); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { p.put('console', s * 3.2, 5.2 - i * 2); p.on('screen', s * 3.2 - 0.5, 5.2 - i * 2, 'console').on('screen', s * 3.2 + 0.5, 5.2 - i * 2, 'console'); p.who(i % 2 ? 'suit' : 'blouse', s * 3.2, 4.2 - i * 2, { sits: true }); } for (let i = 0; i < 4; i++) p.put('tank', s * 5.4, -1 - i * 1.7); for (let i = 0; i < 3; i++) p.put('cone', s * 2.2, -1.5 - i * 1.5); }
    p.put('chili', 0, 4.6).put('pepper', 0, 1.6).put('ice', -5.6, 7).put('gum', 5.6, 7); p.who('guard', -5.8, -8.6, { job: 'chase', wait: 1 }).who('guard', 5.8, -8.6, { job: 'chase', wait: 2.5 }).who('nurse', -5.8, 8.6, { job: 'chase', wait: 7 }).who('nurse', 5.8, 8.6, { job: 'chase', wait: 10 }).who('guard', 0, -9, { job: 'chase', wait: 14 }); } },
  // 12: where the rocket went. Everything weighs a sixth, including him.
  { id: 'moon', look: 11, w: 13, d: 19, pull: 0.3, hero: [0, 6.6], face: -DOWN, goal: 0.78, rate: 9, make: (p) => {
    p.put('lander', 0, -4); for (const s of [-1, 1]) { p.put('flag', s * 2.4, -1.6).put('rover', s * 4, 2.4).put('dish', s * 4.8, -6.6).put('dish', s * 2.8, -7.4); for (let i = 0; i < 5; i++) p.put('moonrock', s * (1.6 + (i % 3) * 1.5), 4.8 - i * 1.7 + (s > 0 ? 0.5 : 0)); for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) p.put('crate', s * 4.6 + (i - (2 - l) / 2) * 1, -2.4, { y: l * 0.76 }); }
    p.put('pepper', 0, 3.2).put('gum', 2.4, 7.4).put('ice', -2.6, 0.2); p.who('astro', -1.8, -1.2, { job: 'chase', wait: 0.5 }).who('astro', 1.8, -1.2, { job: 'chase', wait: 3 }).who('astro', -5.6, 8, { job: 'chase', wait: 8 }).who('astro', 5.6, 8, { job: 'chase', wait: 12 }); } },
];
// What falls in during an encore, laid out around the middle of each lot. The first round brings more of the same; later ones also bring things from other places.
const MORE = {
  cards: [(p) => p.tower(0, 0, 4, 2), (p) => p.put('table', 0, 0).on('tv', 0, 0, 'table').put('lamp', 1.6, 0.2)],
  china: [(p) => p.shelf('rack', 0, 0, ['plate', 'vase', 'cups'], { top: 'vase' }), (p) => { p.put('round', 0, 0); for (let i = 0; i < 5; i++) p.on(i % 2 ? 'plate' : 'vase', Math.cos(i * 1.256) * 0.62, Math.sin(i * 1.256) * 0.62, 'round'); }, (p) => p.put('urn', -0.8, 0).put('urn', 0.8, 0)],
  domino: [(p) => p.curve('domino', (t) => [Math.cos(t) * 1.7, Math.sin(t) * 1.3], 0, TAU), (p) => { for (const z of [-0.8, 0, 0.8]) p.row('domino', [[-1.6, z], [1.7, z]]); }],
  wedding: [(p) => p.put('table', 0, 0).on('cake', 0, 0, 'table').put('tier', 0, 0, { y: 1.72 }).put('tier', 0, 0, { y: 2.34 }), (p) => { p.put('round', 0, 0); for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) p.put('glass', (i - (2 - l) / 2) * 0.36, (j - (2 - l) / 2) * 0.36, { y: 1 + l * 0.44 }); }, (p) => p.put('flowers', -0.9, 0).put('flowers', 0.9, 0).put('chair', 0, 0.7).put('chair', 0, -0.7)],
  library: [(p) => p.shelf('bookcase', 0, 0, 'books', { step: 0.66 }), (p) => p.put('desk', 0, 0).on('globe', 0.5, 0, 'desk').on('books', -0.5, 0, 'desk').put('lamp', -1.4, 0)],
  market: [(p) => { for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) p.put('melon', (i - (2 - l) / 2) * 0.72, (j - (2 - l) / 2) * 0.72, { y: l * 0.6 }); }, (p) => { p.put('cart', 0, 0); for (const x of [-0.7, 0, 0.7]) p.put('kerupuk', x, 1.1); }, (p) => { for (let i = 0; i < 6; i++) p.put('hen', Math.cos(i * 1.05) * 0.9, Math.sin(i * 1.05) * 0.9); }],
  museum: [(p) => { for (const x of [-1.1, 0, 1.1]) p.put('plinth', x, 0).on('bust', x, 0, 'plinth'); }, (p) => p.put('mummy', -0.8, 0).put('mummy', 0.8, 0), (p) => p.put('statue', 0, 0).put('plinth', 1.2, 0.2).on('urn', 1.2, 0.2, 'plinth')],
  concert: [(p) => p.put('piano', 0, 0), (p) => p.put('drum', -0.8, 0).put('drum', 0.8, 0).put('drum', 0, 0, { y: 0.9 }), (p) => p.put('cello', -1, 0).put('horn', 0, 0.4).put('cello', 1, 0).put('stand', 0, -0.6)],
  office: [(p) => { p.put('desk', 0, 0).on('screen', 0.4, 0, 'desk').put('chair', 0, -1); for (let j = 0; j < 7; j++) p.put('paper', -0.5, 0, { y: 0.95 + j * 0.08, look: j }); }, (p) => p.put('copier', -0.6, 0).put('cooler', 0.7, 0)],
  factory: [(p) => { for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 2; j++) p.put('roll', (i - (3 - l) / 2) * 0.66, (j - 0.5) * 0.7, { y: l * 0.47 }); }, (p) => { p.put('belt', 0, 0); for (let j = 0; j < 4; j++) p.on('tissues', -1.1 + j * 0.74, 0, 'belt'); }],
  rocket: [(p) => p.put('console', 0, 0).on('screen', -0.5, 0, 'console').on('screen', 0.5, 0, 'console'), (p) => p.put('tank', -0.8, 0).put('tank', 0.8, 0).put('cone', 0, 0.8)],
  moon: [(p) => p.put('rover', 0, 0), (p) => { for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) p.put('crate', (i - (2 - l) / 2) * 1, 0, { y: l * 0.76 }); }, (p) => p.put('dish', 0, 0).put('flag', 1.1, 0).put('moonrock', -1.1, 0.2)],
};
const TREATS = ['pepper', 'chili', 'gum', 'ice'];
const any = (list, rand) => list[Math.floor(rand() * list.length)];
export function delivery(n, round, rand) {
  const lots = []; const add = (make, pick = false) => { const p = new Plan(); make(p); lots.push({ things: p.things, pick, r: Math.max(...p.things.map((o) => Math.hypot(o.x, o.z) + KINDS[o.type].r)) }); }; const own = MORE[roomId(n)]; const others = Object.keys(MORE).filter((id) => id !== roomId(n));
  for (let i = 0; i < Math.min(4, 2 + Math.floor(round / 2)); i++) add(round > 1 && i % 2 === 0 ? any(MORE[any(others, rand)], rand) : own[(i + round) % own.length]); add((p) => p.put(any(TREATS, rand), 0, 0), true); return lots;
}
export const COUNT = ROOMS.length;
export const roomId = (n) => ROOMS[n % COUNT].id;

// Room n of the journey. After the last one it starts over: mirrored, richer, with more and quicker trouble.
// sick: how many symptoms he carries, counting how bad each is. The sicker he is, the more nurses come, and the quicker everyone is.
export function build(n, extra = null, sick = 0) {
  const R = ROOMS[n % COUNT]; const lap = Math.floor(n / COUNT); const p = new Plan(); R.make(p); let { things, folk } = p; const flip = lap % 2 === 1; const more = extra && extra[R.id]; if (more) things = things.concat(more);
  if (lap > 0) { const chasers = folk.filter((o) => o.job === 'chase'); for (let i = 0; i < Math.min(4, lap); i++) { const c = chasers[i % chasers.length]; folk.push({ ...c, who: 'nurse', x: (i % 2 ? 1 : -1) * (R.w / 2 - 0.7), z: (i < 2 ? 1 : -1) * (R.d / 2 - 0.8), wait: 4 + i * 3 }); } }
  if (n > 4) for (let i = 0; i < Math.min(4, Math.floor(sick / 1.5)); i++) folk.push({ who: 'nurse', job: 'chase', late: true, x: (i % 2 ? -1 : 1) * (R.w / 2 - 0.7), z: (i < 2 ? -1 : 1) * (R.d / 2 - 0.8), wait: 2 + i * 2 });
  const turn = (o) => (flip ? { ...o, x: -o.x, face: Math.PI - (o.face || 0), lean: -(o.lean || 0) } : o);
  return { id: R.id, n, lap, look: R.look, w: R.w, d: R.d, pull: lap > 1 ? Math.min(R.pull || 1, 0.42) : R.pull, catching: lap === 1 || lap > 2, hero: flip ? [-R.hero[0], R.hero[1]] : R.hero, face: flip ? Math.PI - (R.face ?? DOWN) : R.face, goal: Math.min(0.9, R.goal - (n ? 0.07 : 0) + lap * 0.04), rate: R.rate * (1 + lap * 3), speed: [0.62, 0.72, 0.8, 0.85, 0.88, 0.92, 0.96, 1, 1, 1, 1, 0.8][n % COUNT] * (1 + Math.min(0.5, lap * 0.12)) * (n > 4 ? 1 + sick * 0.045 : 1), things: things.map(turn), folk: folk.map(turn) };
}
