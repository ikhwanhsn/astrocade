// Small pictures for the pages: holes, upgrades, hats and suits, drawn with the same pen as the game.
import { Grandpa, portrait } from './grandpa.js';
import { INK, S, canvas, dot, el, line, poly, rr, star, svg } from './pen.js';
import { BUMPS, holeBack, holeFront } from './things.js';

const toot = (c, x, y, k = 1) => { for (const [dx, dy, r] of [[-14, 6, 17], [10, 8, 15], [-2, -10, 17]]) S(c, el(x + dx * k, y + dy * k, r * k), '#b7e07a', { lw: 5, k: 4 }); };
const CARDS = {
  beans: (c) => { S(c, rr(-34, -14, 68, 52, 12), '#ef4b4b'); S(c, el(0, -14, 34, 12), '#8a5a3a', { lw: 6 }); for (const x of [-14, 4, 18]) dot(c, '#c98a4b', x, -15, 8, 5); toot(c, 26, -36, 0.8); },
  butter: (c) => { S(c, svg('M-44,2 L-30,-16 L44,-16 L44,16 L30,32 L-44,32 Z'), '#ffe07a'); S(c, svg('M-44,2 L-30,-16 L44,-16 L30,2 Z'), '#fff3b0', { k: 4 }); S(c, svg('M-20,32 q2,24 10,0 M8,32 q4,18 12,0'), '#ffe07a', { lw: 5, flat: true }); },
  eyes: (c) => { for (const s of [-1, 1]) { S(c, el(s * 22, 0, 20), '#bfe9ff'); dot(c, INK, s * 22 + 5, -3, 8); } c.strokeStyle = '#ffc53a'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 22, 0, 20, 0, 7); c.stroke(); } for (let i = 0; i < 3; i++) S(c, el(-20 + i * 24, -38 - i * 4, 7 - i), '#fff', { lw: 4, flat: true }); },
  pants: (c) => { S(c, svg('M-36,-34 L36,-34 L42,14 L10,14 L0,-6 L-10,14 L-42,14 Z'), '#ef3b4e'); for (const s of [-1, 1]) line(c, [[s * 24, 16], [s * 14, 22], [s * 34, 28], [s * 14, 34], [s * 34, 40]], '#cfd8ea', 5, 4); },
  magnet: (c) => { S(c, svg('M-34,-34 L-12,-34 L-12,4 A12,12 0 0 0 12,4 L12,-34 L34,-34 L34,6 A34,34 0 0 1 -34,6 Z'), '#ef3b4e'); for (const s of [-1, 1]) S(c, rr(s > 0 ? 12 : -34, -40, 22, 18, 3), '#fff', { lw: 6, k: 3 }); },
  duck: (c) => { c.scale(0.8, 0.8); BUMPS.duck(c); }, plug: (c) => { S(c, el(0, 22, 40, 15), '#4a4358'); S(c, el(0, 10, 30, 12), '#6b6480'); line(c, [[0, 2], [6, -20], [-6, -44]], '#dfe6f2', 6, 4); S(c, el(-6, -46, 7), '#dfe6f2', { lw: 5, k: 2 }); },
  chilli: (c) => { S(c, svg('M-26,-26 Q30,-30 30,8 Q26,44 -30,44 Q12,30 6,8 Q0,-10 -30,-8 Z'), '#ef3b3b'); line(c, [[-28, -18], [-36, -34], [-26, -44]], '#5fbf5a', 7, 5); },
};
// The rubber ducks of the bath: colour and what it wears.
const brim = (c, col, w = 26) => { S(c, rr(-20 - w, -46, w * 2, 11, 5), col, { lw: 5, k: 2 }); };
export const DUCKS = {
  captain: ['#ffd23a', (c) => { S(c, svg('M-50,-44 L-46,-64 Q-20,-78 6,-64 L10,-44 Z'), '#fff', { lw: 5, k: 3 }); brim(c, '#2f5fd0', 30); }],
  pirate: ['#ff8a5a', (c) => { S(c, svg('M-56,-40 Q-20,-88 16,-40 Q-20,-52 -56,-40 Z'), '#3a3348', { lw: 5, k: 3 }); dot(c, '#fff', -20, -58, 6); line(c, [[-46, -34], [6, -14]], INK, 4, 0); dot(c, INK, -28, -25, 10); }],
  punk: ['#7be05a', (c) => { for (let i = 0; i < 4; i++) S(c, poly([[-44 + i * 12, -40], [-42 + i * 14, -74], [-28 + i * 12, -40]]), '#ff4fa0', { lw: 5, k: 2 }); }],
  chef: ['#fff', (c) => { S(c, svg('M-40,-42 L-42,-60 Q-58,-78 -34,-80 Q-20,-94 -6,-80 Q18,-78 2,-60 L0,-42 Z'), '#fff', { lw: 5, k: 4 }); }],
  viking: ['#ffb03a', (c) => { S(c, svg('M-46,-38 Q-44,-66 -20,-66 Q4,-66 6,-38 Z'), '#b8c2d6', { lw: 5, k: 4 }); for (const s of [-1, 1]) S(c, svg(s < 0 ? 'M-42,-52 Q-64,-56 -58,-82 Q-50,-66 -36,-62 Z' : 'M2,-52 Q24,-56 18,-82 Q10,-66 -4,-62 Z'), '#fff3d8', { lw: 5, k: 2 }); }],
  magic: ['#a77af0', (c) => { S(c, poly([[-44, -42], [-14, -96], [6, -42]]), '#4f5fd0', { lw: 5, k: 3 }); S(c, star(-18, -60, 9), '#ffd23a', { lw: 3, flat: true }); brim(c, '#4f5fd0', 32); }],
  love: ['#ff8fb8', (c) => { S(c, svg('M-20,-42 Q-52,-62 -36,-78 Q-24,-84 -20,-70 Q-16,-84 -4,-78 Q12,-62 -20,-42 Z'), '#ef3b4e', { lw: 5, k: 3 }); }],
  cowboy: ['#ffd23a', (c) => { S(c, svg('M-40,-46 Q-38,-76 -22,-66 Q-4,-78 0,-46 Z'), '#a8673a', { lw: 5, k: 4 }); S(c, svg('M-60,-54 Q-20,-34 20,-54 Q14,-34 -20,-34 Q-54,-34 -60,-54 Z'), '#a8673a', { lw: 5, k: 2 }); }],
  robot: ['#b8c2d6', (c) => { line(c, [[-20, -44], [-20, -70]], '#dfe6f2', 5, 4); S(c, el(-20, -74, 9), '#ef4b4b', { lw: 5, k: 2 }); for (const x of [2, 18]) dot(c, INK, x, 20, 4); }],
  frog: ['#5fc26a', (c) => { for (const x of [-38, -4]) { S(c, el(x, -46, 12), '#5fc26a', { lw: 5, k: 2 }); dot(c, INK, x, -47, 5); } }],
  star: ['#ffb8d8', (c) => { for (const x of [-34, 0]) S(c, star(x, -24, 17), '#ffd23a', { lw: 5, k: 2 }); }],
  king: ['#ffc92e', (c) => { S(c, poly([[-46, -40], [-50, -74], [-32, -58], [-20, -82], [-8, -58], [10, -74], [6, -40]]), '#fff3b0', { lw: 5, k: 3 }); for (const x of [-34, -20, -6]) dot(c, '#ef3b4e', x, -48, 4); }],
};
const bathDuck = (c, id) => { const [col, wear] = DUCKS[id]; BUMPS.duck(c, col); wear(c); };
const kept = {}; let man = null;
export function picture(id) {
  let k = kept[id]; if (!k) {
    const [type, name] = id.split(':'); k = kept[id] = canvas(150, 150); const c = k.getContext('2d'); c.translate(75, 75);
    if (type === 'hole') { c.scale(0.5, 0.5); c.translate(0, name === 'toilet' || name === 'balloon' || name === 'hoop' ? 50 : -14); holeBack(c, name); holeFront(c, name); } else if (type === 'card') { c.scale(1.25, 1.25); CARDS[name](c); } else if (type === 'duck') { c.translate(6, 22); c.scale(1.05, 1.05); bathDuck(c, name); } else if (type === 'star') { S(c, star(0, 0, 60), '#ffc92e'); } else { man = man || new Grandpa(); man.hat = type === 'hat' ? name : 'none'; man.suit = type === 'suit' ? name : 'stripes'; man.fluff = 0; if (type === 'hat') { c.scale(0.86, 0.86); c.translate(0, 28); man.o = { lookx: 0.2 }; man.blink = 1; man.face(c, 'joy', '#ffc9a4', 0); } else { c.scale(0.62, 0.62); c.translate(0, 30); portrait(c, man, 'joy'); } }
  }
  const out = canvas(150, 150); out.getContext('2d').drawImage(k, 0, 0); return out;
}
