// Every hole he gets stuck in, the things he bumps into and the food. Each is drawn once, as a back and a front, and kept as a picture.
import { INK, S, box, canvas, dot, el, eyes, line, poly, rr, soft, star, svg } from './pen.js';

const SIZE = 420; const Z = 1.25;
const RX = 58; const RY = 21;

// A ring seen a little from above: the far half goes behind him, the near half in front.
function ring(color, t = 19, o = {}) {
  const rx = o.rx || RX; const ry = o.ry || RY; const th = o.th || t * 0.75; const band = () => { const p = new Path2D(); p.ellipse(0, 0, rx + t, ry + th, 0, 0, 6.2832); p.closePath(); p.moveTo(rx, 0); p.ellipse(0, 0, rx, ry, 0, 0, 6.2832); return p; };
  const half = (c, near) => { const deep = o.deep || 0; if (near && deep) { const w = rx + t; const p = new Path2D(); p.moveTo(-w, 0); p.ellipse(0, 0, w, ry + th, 0, Math.PI, 0, true); p.lineTo(w, deep); p.ellipse(0, deep, w, ry + th, 0, 0, Math.PI); p.closePath(); S(c, p, o.side || color, { in: o.sideIn }); } c.save(); c.beginPath(); c.rect(-300, near ? 0 : -300, 600, 300); c.clip(); S(c, band(), color, { in: o.in, k: 7 }); c.restore(); if (near && o.over) o.over(c); if (!near && o.under) o.under(c); };
  return { back: (c) => half(c, false), front: (c) => half(c, true) };
}
// Something with a mouth on top that swallows his middle.
function barrel(color, o = {}) {
  const w = o.w || 66; const b = o.b ?? w - 6; const y = o.y ?? -34; const h = o.h || 92; const lip = o.lip ?? 18; const path = o.path ? svg(o.path) : svg('M' + -w + ',' + y + ' A' + w + ',' + lip + ' 0 0 0 ' + w + ',' + y + ' L' + b + ',' + (y + h) + ' A' + b + ',16 0 0 1 ' + -b + ',' + (y + h) + ' Z');
  return {
    back: (c) => { if (o.behind) o.behind(c); S(c, el(0, y, w, lip), o.dark || '#4a3050', { flat: true }); if (o.rim) { c.strokeStyle = INK; c.lineWidth = 19; c.beginPath(); c.ellipse(0, y, w, lip, 0, Math.PI, 0); c.stroke(); c.strokeStyle = o.rim; c.lineWidth = 9; c.stroke(); } },
    front: (c) => { S(c, path, color, { in: o.in }); if (o.rim) { c.lineCap = 'round'; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, y, w, lip, 0, 0, Math.PI); c.lineWidth = 24; c.stroke(); c.strokeStyle = o.rim; c.lineWidth = 11; c.stroke(); } if (o.over) o.over(c); },
  };
}
const bits = (cols, seed = 1, n = 60) => (c) => { let s = seed * 97; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { c.save(); c.translate(-90 + r() * 180, -50 + r() * 100); c.rotate(r() * 3); box(c, cols[i % cols.length], -6, -2.5, 12, 5); c.restore(); } };
const stripes = (cols, w = 22, tilt = 0) => (c) => { c.save(); c.rotate(tilt); for (let i = -12; i < 12; i++) box(c, cols[((i % cols.length) + cols.length) % cols.length], i * w, -300, w + 0.5, 600); c.restore(); };
const bands = (cols, h = 18) => (c) => { for (let i = -14; i < 14; i++) box(c, cols[((i % cols.length) + cols.length) % cols.length], -200, i * h, 400, h + 0.5); };
const smile = (c, x, y, w) => { c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - w * 0.5, w, 0.6, Math.PI - 0.6); c.stroke(); };
const wood = '#c98a4b';

export const ART = {
  // bathroom
  toilet: barrel('#ffffff', { w: 72, b: 38, h: 98, rim: '#f1f6ff', dark: '#7cc5e8', behind: (c) => { S(c, rr(-66, -170, 132, 118, 20), '#fff'); S(c, rr(-74, -182, 148, 30, 12), '#f1f6ff'); S(c, el(40, -130, 11), '#ffd23a', { lw: 5 }); }, over: (c) => { S(c, rr(-58, 58, 116, 26, 12), '#e8eef9'); } }),
  towel: ring('#ffd23a', 13, { over: (c) => { S(c, svg('M20,24 L78,8 L84,104 L30,118 Z'), '#ff8fb8', { in: bands(['#ff8fb8', '#ffd0e2'], 16) }); }, under: (c) => { S(c, rr(-22, -66, 44, 34, 10), '#cfd8ea'); } }),
  washer: barrel('#f7faff', { path: 'M-84,-40 A84,20 0 0 0 84,-40 L84,66 Q84,78 72,78 L-72,78 Q-84,78 -84,66 Z', w: 84, y: -40, lip: 20, rim: '#dfe7f5', over: (c) => { S(c, el(0, 28, 38), '#cfd8ea', { k: 5 }); S(c, el(0, 28, 26), '#56b9ea', { lw: 5, in: (q) => { box(q, '#fff', -30, 32, 60, 30); dot(q, '#fff', -12, 26, 9); dot(q, '#ff8fb8', 8, 40, 10); } }); dot(c, '#ef4b4b', 62, 0, 8); dot(c, '#5fd07a', 62, 22, 8); } }),
  basket: barrel('#d9a05c', { w: 74, b: 60, rim: '#e9b979', in: (c) => { c.strokeStyle = '#a86f35'; c.lineWidth = 5; for (let i = -8; i < 9; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * 20 - 60 * s, -60); c.lineTo(i * 20 + 60 * s, 80); c.stroke(); } }, over: (c) => { S(c, svg('M-70,-16 q-26,18 -14,54 l22,-6 q-6,-22 8,-34 Z'), '#4fa8f0'); } }),
  seat: ring('#ffffff', 24, { over: (c) => { S(c, rr(-22, 32, 44, 20, 8), '#cfd8ea', { lw: 6 }); } }),
  // street
  mailbox: barrel('#ef4b4b', { w: 68, b: 62, h: 104, rim: '#ff7a6a', over: (c) => { S(c, rr(-34, 4, 68, 16, 8), '#5a1020', { flat: true, lw: 5 }); S(c, poly([[-24, 34], [24, 34], [24, 62], [-24, 62]]), '#fff', { lw: 5 }); line(c, [[-22, 36], [0, 50], [22, 36]], INK, 4, 0); line(c, [[66, 10], [92, 0], [92, -30]], '#ffd23a', 9, 5); } }),
  tyre: ring('#4a4358', 26, { deep: 14, side: '#3a3348', in: (c) => { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; c.strokeStyle = '#6b6480'; c.lineWidth = 6; c.beginPath(); c.moveTo(Math.cos(a) * 66, Math.sin(a) * 28); c.lineTo(Math.cos(a) * 90, Math.sin(a) * 44); c.stroke(); } }, under: (c) => { line(c, [[-60, -26], [0, -190]], '#e2b06a', 8, 5); line(c, [[60, -26], [0, -190]], '#e2b06a', 8, 5); } }),
  hoop: ring('#ff7a2e', 11, { over: (c) => { c.strokeStyle = INK; const net = () => { for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 22, 24 - Math.abs(i) * 4); c.lineTo(i * 14 + 14, 58); c.lineTo(i * 14, 92); c.moveTo(i * 22, 24 - Math.abs(i) * 4); c.lineTo(i * 14 - 14, 58); c.lineTo(i * 14, 92); c.stroke(); } }; c.lineWidth = 11; net(); c.strokeStyle = '#fff'; c.lineWidth = 5; net(); }, under: (c) => { S(c, rr(-92, -172, 184, 132, 14), '#fff'); S(c, rr(-40, -122, 80, 58, 4), '#fff', { flat: true, ink: '#ef4b4b' }); } }),
  cone: barrel('#ff8a2e', { w: 58, b: 92, h: 104, y: -32, lip: 16, rim: '#ffa65a', in: (c) => { box(c, '#fff', -120, 0, 240, 26); }, over: (c) => { S(c, rr(-112, 66, 224, 24, 10), '#ff8a2e'); } }),
  bin: barrel('#6fbf73', { w: 72, b: 58, rim: '#8fdc93', over: (c) => { for (const x of [-28, 0, 28]) line(c, [[x, 0], [x * 0.88, 46]], '#4a9450', 8, 0); eyes(c, 0, 10, 13, 20); } }),
  // bakery
  donut: ring('#ff8fc0', 30, { deep: 16, side: '#e2a457', in: bits(['#fff', '#ffd23a', '#56b9ea', '#7be05a', '#ef4b4b'], 3, 70) }),
  mug: barrel('#56b9ea', { w: 66, b: 62, rim: '#a9e2ff', dark: '#6b3a22', behind: (c) => line(c, [[60, -14], [122, 6], [62, 40]], '#56b9ea', 14, 7), over: (c) => { S(c, svg('M0,42 C-34,18 -30,-6 -12,-6 C-4,-6 0,2 0,6 C0,2 4,-6 12,-6 C30,-6 34,18 0,42 Z'), '#ff6a7a', { lw: 5, k: 5 }); } }),
  toaster: barrel('#dfe6f2', { path: 'M-86,-36 A86,18 0 0 0 86,-36 L90,58 Q90,72 74,72 L-74,72 Q-90,72 -90,58 Z', w: 86, y: -36, rim: '#ef4b4b', dark: '#ff7a2e', over: (c) => { eyes(c, 0, 8, 15, 26, { dy: -0.3 }); S(c, rr(84, -12, 24, 18, 8), '#ef4b4b', { lw: 6 }); smile(c, 0, 48, 20); } }),
  pretzel: ring('#b8692e', 22, { in: bits(['#fff'], 5, 40), under: (c) => { line(c, [[-54, -26], [10, -92], [54, -26]], '#b8692e', 20, 7); line(c, [[54, -26], [-10, -92], [-54, -26]], '#b8692e', 20, 7); } }),
  // zoo
  snake: ring('#7bcf4a', 23, { in: stripes(['#7bcf4a', '#ffd23a'], 17), over: (c) => { S(c, el(96, 8, 36, 27, -0.2), '#7bcf4a'); eyes(c, 102, -12, 11, 14, { dx: -0.3 }); line(c, [[124, 20], [146, 26], [158, 18]], '#ef4b4b', 5, 4); } }),
  trunk: barrel('#9aa7c4', { w: 60, b: 54, h: 90, rim: '#b9c4de', dark: '#6a3a5a', in: (c) => { c.strokeStyle = '#7e8cad'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(0, -14 + i * 17, 70, 16, 0, 0.2, 2.94); c.stroke(); } }, over: (c) => { S(c, svg('M-54,54 q-70,-46 -92,8 q-6,58 66,46 Z'), '#9aa7c4'); S(c, svg('M54,54 q70,-46 92,8 q6,58 -66,46 Z'), '#9aa7c4'); S(c, el(0, 82, 66, 40), '#9aa7c4'); eyes(c, 0, 72, 13, 30, { dy: -0.4 }); smile(c, 0, 108, 18); } }),
  turtle: barrel('#4fae62', { path: 'M-60,-34 A60,16 0 0 0 60,-34 Q108,0 96,48 A96,18 0 0 1 -96,48 Q-108,0 -60,-34 Z', w: 60, y: -34, lip: 16, rim: '#7bd48a', in: (c) => { c.strokeStyle = '#3a8a4c'; c.lineWidth = 7; for (const x of [-60, 0, 60]) { c.beginPath(); c.moveTo(x - 24, 50); c.lineTo(x - 28, 14); c.lineTo(x, -4); c.lineTo(x + 28, 14); c.lineTo(x + 24, 50); c.stroke(); } }, behind: (c) => { S(c, el(-112, 14, 32, 27), '#b7e07a'); }, over: (c) => { eyes(c, -118, 4, 10, 13); smile(c, -118, 30, 10); S(c, el(-60, 68, 22, 14), '#b7e07a'); S(c, el(60, 68, 22, 14), '#b7e07a'); } }),
  pelican: barrel('#ffb02e', { path: 'M-78,-36 A78,18 0 0 0 78,-36 Q70,70 0,78 Q-70,70 -78,-36 Z', w: 78, y: -36, rim: '#ffc95e', behind: (c) => { S(c, el(-86, -72, 40, 36), '#fff'); }, over: (c) => { eyes(c, -92, -78, 12, 16, { dx: 0.3 }); } }),
  // band
  drum: barrel('#ef4b4b', { w: 82, b: 82, h: 84, lip: 20, rim: '#ffd23a', dark: '#8a5a3a', in: (c) => { c.strokeStyle = '#ffe9b0'; c.lineWidth = 7; c.beginPath(); for (let i = -4; i <= 4; i++) c.lineTo(i * 26, i % 2 ? -10 : 52); c.stroke(); }, over: (c) => { c.strokeStyle = INK; c.lineWidth = 22; c.beginPath(); c.ellipse(0, 50, 82, 18, 0, 0, Math.PI); c.stroke(); c.strokeStyle = '#ffd23a'; c.lineWidth = 9; c.stroke(); } }),
  tuba: barrel('#ffc53a', { path: 'M-92,-46 A92,22 0 0 0 92,-46 Q40,0 40,72 L-40,72 Q-40,0 -92,-46 Z', w: 92, y: -46, lip: 22, rim: '#ffe07a', dark: '#a86a10', behind: (c) => line(c, [[40, 50], [118, 60], [96, -4]], '#ffc53a', 15, 7), over: (c) => { for (const x of [-20, 0, 20]) S(c, rr(x - 7, 14, 14, 32, 6), '#fff', { lw: 5 }); S(c, rr(-50, 62, 100, 24, 12), '#ffc53a'); } }),
  tambourine: ring('#d9803a', 15, { deep: 26, side: '#d9803a', over: (c) => { for (const x of [-52, 0, 52]) S(c, el(x, 44 - Math.abs(x) * 0.24, 15, 10), '#ffe07a', { lw: 5, k: 4 }); } }),
  guitar: barrel('#d9803a', { path: 'M-60,-34 A60,16 0 0 0 60,-34 Q74,0 62,14 Q104,50 60,84 Q0,104 -60,84 Q-104,50 -62,14 Q-74,0 -60,-34 Z', w: 60, y: -34, lip: 16, rim: '#5a2f1a', over: (c) => { for (let i = -2; i <= 2; i++) line(c, [[i * 9, -14], [i * 9, 62]], '#fff3d0', 3, 0); S(c, rr(-32, 56, 64, 16, 6), '#5a2f1a', { lw: 5 }); } }),
  // clothes shop
  sweater: barrel('#8a5ad8', { path: 'M-44,-34 A44,14 0 0 0 44,-34 L88,-22 L132,50 L94,68 L72,36 L72,84 A72,12 0 0 1 -72,84 L-72,36 L-94,68 L-132,50 L-88,-22 Z', w: 46, y: -34, lip: 14, rim: '#ffd23a', in: (c) => { bands(['#8a5ad8', '#ff8fb8'], 21)(c); for (let i = -3; i <= 3; i++) S(c, star(i * 38, 22, 11), '#fff', { flat: true, lw: 0 }); } }),
  jeans: barrel('#3f78d0', { path: 'M-66,-34 A66,16 0 0 0 66,-34 L82,92 L16,96 L0,30 L-16,96 L-82,92 Z', w: 66, y: -34, lip: 16, rim: '#6aa0ee', over: (c) => { S(c, rr(24, 2, 32, 34, 6), '#5a90e4', { lw: 5 }); dot(c, '#ffd23a', 0, -6, 7); } }),
  hat: ring('#2f2a4a', 34, { rx: 54, deep: 0, over: (c) => {}, under: (c) => {}, in: (c) => { c.strokeStyle = '#ef4b4b'; c.lineWidth = 13; c.beginPath(); c.ellipse(0, 0, 60, 24, 0, 0, 6.3); c.stroke(); } }),
  sock: barrel('#ff8a5a', { path: 'M-50,-34 A50,14 0 0 0 50,-34 L50,30 Q56,52 98,56 Q120,78 98,98 L-8,98 Q-50,90 -50,46 Z', w: 50, y: -34, lip: 14, rim: '#fff', in: bands(['#ff8a5a', '#ffd23a', '#56b9ea'], 17) }),
  // funfair
  hula: ring('#ff5a9a', 13, { in: stripes(['#ff5a9a', '#fff', '#ffd23a'], 15, 0.3) }),
  float: ring('#fff', 29, { deep: 8, side: '#ef4b4b', in: (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = '#ef4b4b'; c.beginPath(); c.moveTo(0, 0); const a = i * 1.571 + 0.35; c.arc(0, 0, 200, a, a + 0.75); c.fill(); } }, over: (c) => {} }),
  popcorn: barrel('#ef4b4b', { w: 74, b: 54, h: 100, rim: '#fff', in: stripes(['#ef4b4b', '#fff'], 19), behind: (c) => { for (const [x, y] of [[-60, -56], [62, -58], [-34, -70], [36, -70], [0, -64]]) { S(c, soft([[x - 22, y], [x - 14, y - 20], [x + 6, y - 22], [x + 22, y - 8], [x + 18, y + 14], [x - 8, y + 18]]), '#fff3b0', { k: 5, lw: 6 }); } } }),
  cannon: barrel('#4a4a66', { w: 68, b: 74, h: 100, rim: '#6a6a8c', dark: '#1c1426', over: (c) => { S(c, el(0, 66, 82, 28), '#4a4a66'); S(c, star(0, 18, 26), '#ffd23a', { lw: 5, k: 4 }); for (const s of [-1, 1]) S(c, el(s * 74, 74, 25), '#c98a4b', { lw: 7 }); } }),
  // castle
  crown: ring('#ffc53a', 17, { deep: 24, side: '#ffc53a', under: (c) => { for (let i = -2; i <= 2; i++) { const x = i * 33; S(c, poly([[x - 17, -22 + Math.abs(i) * 5], [x, -74 + Math.abs(i) * 9], [x + 17, -22 + Math.abs(i) * 5]]), '#ffc53a', { lw: 6 }); S(c, el(x, -78 + Math.abs(i) * 9, 9), ['#56b9ea', '#ef4b4b'][Math.abs(i) % 2], { lw: 5, k: 3 }); } }, over: (c) => { for (const x of [-48, 0, 48]) S(c, el(x, 40 - Math.abs(x) * 0.2, 11, 9), x ? '#56b9ea' : '#ef4b4b', { lw: 5, k: 3 }); } }),
  knight: barrel('#b9c4de', { w: 70, b: 74, h: 98, rim: '#dfe7f5', over: (c) => { S(c, rr(-54, 2, 108, 18, 8), '#2a1a30', { flat: true, lw: 4 }); for (const x of [-26, 26]) dot(c, '#fff', x, 11, 7); for (let i = -2; i <= 2; i++) dot(c, INK, i * 18, 44, 5); line(c, [[0, 24], [0, 34]], INK, 5, 0); } }),
  cauldron: barrel('#4a4560', { path: 'M-74,-34 A74,18 0 0 0 74,-34 Q112,20 62,68 Q0,92 -62,68 Q-112,20 -74,-34 Z', w: 74, rim: '#6a6488', dark: '#7be05a', over: (c) => { for (const s of [-1, 1]) { S(c, el(s * 46, 84, 11, 14), '#4a4560', { lw: 6 }); } for (const [x, y, r] of [[-50, -44, 11], [44, -48, 14], [66, -30, 8]]) S(c, el(x, y, r), '#a5f07a', { lw: 5, k: 3 }); } }),
  padlock: ring('#dfe6f2', 15, { over: (c) => { S(c, rr(-84, 16, 168, 92, 22), '#ffc53a', { in: (q) => {} }); S(c, el(0, 52, 15), INK, { flat: true, lw: 0 }); S(c, poly([[-8, 58], [8, 58], [13, 88], [-13, 88]]), INK, { flat: true, lw: 0 }); } }),
  // city
  sign: ring('#ff4f8a', 17, { th: 14, in: (c) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; dot(c, i % 2 ? '#fff' : '#ffe07a', Math.cos(a) * 67, Math.sin(a) * 28, 5); } }, under: (c) => { line(c, [[-54, -30], [-54, -84]], '#8a93b0', 8, 5); line(c, [[54, -30], [54, -84]], '#8a93b0', 8, 5); S(c, rr(-84, -118, 168, 40, 12), '#3a3f63'); for (let i = -3; i <= 3; i++) dot(c, i % 2 ? '#ffd23a' : '#7fe0ff', i * 21, -98, 7); } }),
  pipe: barrel('#c9ced9', { w: 74, b: 74, h: 96, lip: 20, rim: '#eef1f6', in: (c) => { box(c, '#aab1c1', -100, 34, 200, 9); }, behind: (c) => { line(c, [[-70, -20], [0, -170]], '#ffd23a', 7, 5); line(c, [[70, -20], [0, -170]], '#ffd23a', 7, 5); } }),
  lift: barrel('#ffb02e', { path: 'M-80,-36 A80,18 0 0 0 80,-36 L80,74 L-80,74 Z', w: 80, y: -36, rim: '#ffd98a', in: stripes(['#ffb02e', '#3a3040'], 24, 0.6), over: (c) => { S(c, rr(-56, -4, 112, 58, 8), '#fff', { lw: 6 }); S(c, poly([[-30, 40], [-12, 10], [6, 40]]), '#5fd07a', { lw: 4, k: 3 }); S(c, poly([[8, 10], [44, 10], [26, 40]]), '#ef4b4b', { lw: 4, k: 3 }); } }),
  dish: barrel('#eef1f6', { path: 'M-98,-44 A98,22 0 0 0 98,-44 Q70,52 0,58 Q-70,52 -98,-44 Z', w: 98, y: -44, lip: 22, rim: '#fff', dark: '#9fb0cf', over: (c) => { S(c, el(0, 66, 26, 14), '#8a93b0'); dot(c, '#ef4b4b', 52, -2, 8); } }),
  // sky
  halo: ring('#ffe36a', 14, { in: (c) => box(c, 'rgba(255,255,255,.35)', -200, -60, 400, 60), under: (c) => { for (const s of [-1, 1]) S(c, svg('M' + s * 66 + ',-8 q' + s * 40 + ',-56 ' + s * 84 + ',-34 q' + s * -2 + ',22 ' + s * -18 + ',26 q' + s * 4 + ',18 ' + s * -14 + ',20 q' + s * -26 + ',10 ' + s * -52 + ',-12 Z'), '#fff', { k: 6 }); } }),
  cloud: barrel('#fff', { path: 'M-62,-34 A62,16 0 0 0 62,-34 Q112,-30 104,8 Q122,46 78,58 Q50,84 14,68 Q-22,88 -56,64 Q-112,66 -108,22 Q-120,-22 -62,-34 Z', w: 62, lip: 16, dark: '#cfe2ff', rim: '#fff', over: (c) => { eyes(c, 0, 14, 12, 24, { dy: 0.2 }); S(c, el(0, 42, 9, 11), INK, { flat: true, lw: 0 }); } }),
  balloon: barrel('#c98a4b', { w: 72, b: 60, h: 86, rim: '#e9b979', in: (c) => { c.strokeStyle = '#a06a34'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-90, -20 + i * 18); c.lineTo(90, -20 + i * 18); c.stroke(); } }, behind: (c) => { S(c, el(-104, -108, 46, 54), '#ef4b4b'); S(c, el(104, -108, 46, 54), '#56b9ea'); line(c, [[-104, -52], [-66, -30]], '#fff', 5, 4); line(c, [[104, -52], [66, -30]], '#fff', 5, 4); } }),
  plane: barrel('#ef4b4b', { path: 'M-70,-34 A70,16 0 0 0 70,-34 L116,-10 Q138,20 112,40 Q0,74 -104,44 Q-148,30 -146,-34 L-112,-30 Z', w: 70, rim: '#ff8a7a', over: (c) => { S(c, svg('M-46,24 L52,24 L30,62 L-78,62 Z'), '#ffd23a'); S(c, el(132, 14, 9, 44), '#fff3d0', { lw: 6 }); S(c, el(132, 14, 12), '#4a4358', { lw: 5, k: 3 }); } }),
  // space
  saturn: ring('#ffd98a', 40, { rx: 58, th: 22, in: (c) => { for (const [r, k] of [[70, '#e8a85a'], [88, '#fff0c0']]) { c.strokeStyle = k; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, r, r * 0.42, 0, 0, 6.3); c.stroke(); } }, under: (c) => {}, over: (c) => {} }),
  ufo: barrel('#b9c4de', { path: 'M-60,-30 A60,16 0 0 0 60,-30 Q132,0 138,24 Q60,62 0,62 Q-60,62 -138,24 Q-132,0 -60,-30 Z', w: 60, y: -30, lip: 16, rim: '#7fe0ff', dark: '#2a5a8a', over: (c) => { for (let i = -2; i <= 2; i++) S(c, el(i * 48, 30 + (2 - Math.abs(i)) * 5, 11), ['#ffd23a', '#ff5a9a', '#7be05a'][Math.abs(i)], { lw: 5, k: 3 }); } }),
  astronaut: barrel('#fff', { w: 68, b: 62, h: 100, rim: '#ffb02e', over: (c) => { S(c, rr(-34, 6, 68, 40, 10), '#cfd8ea', { lw: 5 }); dot(c, '#ef4b4b', -16, 26, 8); dot(c, '#5fd07a', 8, 26, 8); for (const s of [-1, 1]) S(c, svg('M' + s * 62 + ',-14 q' + s * 46 + ',14 ' + s * 40 + ',56 q' + s * -20 + ',8 ' + s * -28 + ',-4 q0,-26 ' + s * -14 + ',-30 Z'), '#fff'); } }),
  satellite: ring('#dfe6f2', 17, { deep: 12, side: '#b9c4de', under: (c) => { for (const s of [-1, 1]) { S(c, rr(s > 0 ? 84 : -170, -26, 86, 50, 6), '#3f78d0', { in: (q) => { q.strokeStyle = '#8fc0ff'; q.lineWidth = 4; for (let i = 0; i < 8; i++) { q.beginPath(); q.moveTo(-180 + i * 50, -40); q.lineTo(-180 + i * 50, 40); q.stroke(); } q.beginPath(); q.moveTo(-200, 0); q.lineTo(200, 0); q.stroke(); } }); } } }),
  // the last squeeze of each place
  chimney: barrel('#c8553d', { w: 60, b: 60, h: 108, lip: 15, rim: '#e8e2da', in: bricks('#c8553d', '#e88a6a') }),
  birdhouse: barrel('#c98a4b', { path: 'M-52,-34 A52,14 0 0 0 52,-34 L92,14 L70,14 L70,80 L-70,80 L-70,14 L-92,14 Z', w: 52, lip: 14, rim: '#ef4b4b', over: (c) => { S(c, el(0, 36, 20), '#4a3050', { lw: 6, flat: true }); eyes(c, 0, 34, 7, 9); line(c, [[0, 62], [0, 72]], '#ffd23a', 8, 4); } }),
  ketchup: barrel('#ef3b3b', { path: 'M-42,-34 A42,12 0 0 0 42,-34 L48,0 Q82,14 82,50 L82,82 L-82,82 L-82,50 Q-82,14 -48,0 Z', w: 42, lip: 12, rim: '#fff', over: (c) => { S(c, rr(-52, 30, 104, 40, 10), '#fff', { lw: 5 }); S(c, el(0, 50, 15, 13), '#ef3b3b', { lw: 4, k: 3 }); } }),
  beehive: barrel('#ffc53a', { path: 'M-48,-34 A48,13 0 0 0 48,-34 Q74,-24 66,-2 Q98,10 84,36 Q104,56 78,80 L-78,80 Q-104,56 -84,36 Q-98,10 -66,-2 Q-74,-24 -48,-34 Z', w: 48, lip: 13, rim: '#ffe07a', in: bands(['#ffc53a', '#ffb01f'], 19), over: (c) => { S(c, el(0, 44, 18), '#5a3010', { lw: 6, flat: true }); } }),
  trumpet: barrel('#ffc53a', { path: 'M-46,-34 A46,12 0 0 0 46,-34 Q26,10 30,40 L92,82 L-92,82 L-30,40 Q-26,10 -46,-34 Z', w: 46, lip: 12, rim: '#ffe07a', dark: '#a86a10' }),
  onesie: barrel('#9fdcff', { path: 'M-40,-34 A40,12 0 0 0 40,-34 L74,-22 L98,20 L72,34 L60,20 L62,82 L-62,82 L-60,20 L-72,34 L-98,20 L-74,-22 Z', w: 40, lip: 12, rim: '#fff', over: (c) => { S(c, star(0, 30, 24), '#ffd23a', { lw: 5, k: 4 }); eyes(c, 0, 28, 5, 7); } }),
  claw: barrel('#ff5a9a', { w: 56, b: 78, h: 114, lip: 15, rim: '#ffd23a', in: stripes(['#ff5a9a', '#ff86b6'], 20), over: (c) => { S(c, star(0, 32, 28), '#ffe07a', { lw: 5, k: 4 }); } }),
  keyhole: barrel('#ffc53a', { w: 50, b: 72, h: 114, lip: 14, rim: '#ffe07a', over: (c) => { S(c, el(0, 22, 17), INK, { flat: true, lw: 0 }); S(c, poly([[-10, 28], [10, 28], [17, 66], [-17, 66]]), INK, { flat: true, lw: 0 }); } }),
  tank: barrel('#a8683a', { w: 58, b: 74, h: 114, lip: 15, rim: '#d99a5a', in: stripes(['#a8683a', '#bb7a48'], 16), over: (c) => { for (const y of [8, 48]) line(c, [[-64, y - 2], [0, y + 14], [64, y - 2]], '#8a93b0', 7, 4); } }),
  window: barrel('#f4f7fc', { w: 54, b: 84, h: 114, lip: 14, rim: '#cfd8ea', over: (c) => { S(c, rr(-34, 0, 68, 66, 28), '#7fd0f5', { lw: 6, in: (q) => dot(q, '#fff', 10, 50, 26, 14) }); } }),
  moon: barrel('#ffe9a0', { path: 'M-50,-34 A50,13 0 0 0 50,-34 Q110,-10 122,82 L-122,82 Q-110,-10 -50,-34 Z', w: 50, lip: 13, rim: '#fff4c8', dark: '#c9a040', over: (c) => { for (const [x, y, r] of [[-62, 34, 17], [56, 18, 12], [70, 56, 16], [-18, 50, 11]]) S(c, el(x, y, r, r * 0.8), '#e8c260', { lw: 5, k: 4 }); } }),
  blackhole: barrel('#3a1a6a', { path: 'M-56,-34 A56,15 0 0 0 56,-34 Q90,10 130,82 L-130,82 Q-90,10 -56,-34 Z', w: 56, lip: 15, rim: '#ff8af0', dark: '#0a0414', in: (c) => { for (let i = 0; i < 7; i++) { c.strokeStyle = ['#ff8af0', '#7fe0ff', '#ffd23a'][i % 3]; c.lineWidth = 6; c.beginPath(); c.ellipse(0, -20 + i * 17, 60 + i * 12, 16, 0, 0, Math.PI); c.stroke(); } } }),
};
function bricks(a, b) { return (c) => { c.strokeStyle = b; c.lineWidth = 5; for (let r = -3; r < 8; r++) { const y = r * 21; c.beginPath(); c.moveTo(-120, y); c.lineTo(120, y); c.stroke(); for (let i = -3; i < 4; i++) { const x = i * 42 + (r & 1 ? 21 : 0); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 21); c.stroke(); } } }; }

// ---- small things
export const SMALL = {
  donut: (c) => { const p = new Path2D(); p.ellipse(0, 0, 28, 28, 0, 0, 6.3); p.moveTo(9, 0); p.ellipse(0, 0, 9, 9, 0, 0, 6.3); S(c, p, '#ff8fc0', { k: 5, lw: 5, in: bits(['#fff', '#ffd23a', '#56b9ea'], 7, 40) }); },
  hotdog: (c) => { c.rotate(-0.4); S(c, rr(-32, -14, 64, 30, 15), '#e8b060', { k: 5, lw: 5 }); S(c, rr(-37, -10, 74, 17, 9), '#e0503a', { k: 4, lw: 5 }); line(c, [[-24, 0], [-12, -6], [0, 0], [12, -6], [24, 0]], '#ffd23a', 5, 0); },
  cake: (c) => { S(c, poly([[-28, 18], [28, 18], [28, -8], [-28, 2]]), '#fff0d0', { k: 5, lw: 5, in: (q) => box(q, '#ff8fb8', -40, 6, 80, 6) }); S(c, el(4, -16, 10), '#ef4b4b', { k: 4, lw: 5 }); },
  banana: (c) => { S(c, svg('M-28,-14 Q-10,24 30,8 L32,18 Q-14,48 -38,-10 Z'), '#ffd94a', { k: 5, lw: 5 }); },
  candy: (c) => { S(c, poly([[-16, 0], [-36, -13], [-36, 13]]), '#56b9ea', { lw: 5, k: 3 }); S(c, poly([[16, 0], [36, -13], [36, 13]]), '#56b9ea', { lw: 5, k: 3 }); S(c, el(0, 0, 20), '#ff5a9a', { lw: 5, k: 5, in: stripes(['#ff5a9a', '#fff'], 10, 0.6) }); },
  cookie: (c) => { S(c, el(0, 0, 27), '#d9964a', { lw: 5, k: 5 }); for (const [x, y] of [[-10, -9], [9, -12], [12, 6], [-4, 9], [-15, 5]]) dot(c, '#5a3018', x, y, 5); },
  icecream: (c) => { S(c, poly([[-16, 2], [16, 2], [0, 38]]), '#e0a457', { lw: 5, k: 4 }); S(c, el(0, -8, 21, 19), '#ffb0d0', { lw: 5, k: 5 }); S(c, el(4, -28, 7), '#ef4b4b', { lw: 4, k: 2 }); },
  chicken: (c) => { c.rotate(0.6); S(c, rr(8, -6, 34, 12, 6), '#fff6e0', { lw: 5, k: 3 }); S(c, el(-8, 0, 25, 20), '#c8743a', { lw: 5, k: 5 }); },
  burger: (c) => { S(c, rr(-29, 6, 58, 18, 9), '#e8a850', { lw: 5, k: 3 }); S(c, rr(-32, -2, 64, 11, 5), '#6a3018', { lw: 4, k: 2 }); S(c, svg('M-29,-2 Q-28,-27 0,-27 Q28,-27 29,-2 Z'), '#f0b45a', { lw: 5, k: 4 }); for (const x of [-12, 0, 12]) dot(c, '#fff6e0', x, -15, 3); },
  pizza: (c) => { S(c, svg('M-28,-20 Q0,-32 28,-20 L0,32 Z'), '#ffd05a', { lw: 5, k: 4 }); dot(c, '#e0503a', -7, -10, 6); dot(c, '#e0503a', 9, -8, 6); dot(c, '#e0503a', 1, 10, 5); },
  star: (c) => { S(c, star(0, 0, 31), '#ffe07a', { lw: 5, k: 5 }); },
  coin: (c) => { S(c, el(0, 0, 24), '#ffd23a', { lw: 5, k: 5 }); },
};
export const BUMPS = {
  present: (c) => { S(c, svg('M-52,-30 Q0,-108 52,-30 Q26,-44 0,-30 Q-26,-44 -52,-30 Z'), '#ef4b4b', { in: (q) => { box(q, '#fff', -17, -100, 34, 90); } }); for (const s of [-1, 1]) line(c, [[s * 48, -30], [s * 20, 0]], '#fff', 4, 3); S(c, rr(-32, 2, 64, 52, 8), '#8a5ad8'); box(c, '#ffd23a', -8, 5, 16, 46); S(c, rr(-38, -6, 76, 20, 6), '#a77af0', { k: 5 }); S(c, star(0, 4, 17), '#ffd23a', { lw: 5, k: 3 }); },
  duck: (c, col = '#ffd23a') => { S(c, svg('M-40,6 Q-42,42 4,42 Q46,42 46,6 Q56,-8 46,-14 Q30,2 8,0 Q-20,-4 -40,6 Z'), col); S(c, el(-20, -18, 27), col); S(c, svg('M-44,-16 q-24,2 -20,14 q14,6 26,-2 Z'), '#ff8a2e', { lw: 5, k: 3 }); eyes(c, -20, -24, 8, 11, { dx: -0.3 }); },
  pigeon: (c) => { S(c, el(4, 8, 40, 30), '#9aa7c4'); S(c, el(-28, -20, 21), '#7f8fb8'); S(c, svg('M10,-4 q40,-30 44,6 q-14,26 -46,14 Z'), '#c3cde4'); S(c, poly([[-46, -20], [-64, -10], [-44, -8]]), '#ffb02e', { lw: 5, k: 2 }); eyes(c, -28, -26, 7, 9); },
  berry: (c) => { S(c, svg('M-36,-16 Q-40,18 0,46 Q40,18 36,-16 Q0,-40 -36,-16 Z'), '#ef4b5a'); for (const [x, y] of [[-24, 6], [24, 6], [-12, 28], [12, 28], [0, -16]]) dot(c, '#ffe07a', x, y, 3, 4); S(c, star(0, -30, 24, 6, 0.45), '#5fbf5a', { lw: 5, k: 3 }); eyes(c, 0, 4, 9, 12); },
  monkey: (c) => { for (const s of [-1, 1]) S(c, el(s * 36, -2, 14), '#a86a3a'); S(c, el(0, 0, 36), '#a86a3a'); S(c, el(0, 10, 25, 20), '#ffd8a8', { lw: 5 }); eyes(c, 0, -8, 9, 12); smile(c, 0, 20, 10); },
  cymbal: (c) => { S(c, el(0, 4, 46, 24, 0.2), '#ffd23a'); S(c, el(0, 0, 15, 11), '#ffb01f', { lw: 5, k: 3 }); eyes(c, 0, 14, 7, 20); },
  button: (c) => { S(c, el(0, 0, 40), '#56b9ea'); S(c, el(0, 0, 27), '#8fd6fa', { lw: 5 }); for (const [x, y] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) dot(c, INK, x, y, 5); },
  ball: (c) => { S(c, el(0, 0, 41), '#fff', { in: (q) => { ['#ef4b4b', '#ffd23a', '#56b9ea'].forEach((k, i) => { q.fillStyle = k; q.beginPath(); q.moveTo(-10, -10); q.arc(-10, -10, 90, i * 2.09, i * 2.09 + 1.05); q.fill(); }); } }); },
  bat: (c) => { for (const s of [-1, 1]) S(c, svg('M' + s * 18 + ',-6 L' + s * 62 + ',-30 L' + s * 58 + ',16 L' + s * 42 + ',4 L' + s * 34 + ',22 L' + s * 18 + ',12 Z'), '#6a4a9a', { k: 5 }); S(c, el(0, 4, 27), '#7e5ab4'); eyes(c, 0, 0, 9, 11); S(c, poly([[-8, 18], [-2, 18], [-5, 27]]), '#fff', { lw: 3, flat: true }); S(c, poly([[2, 18], [8, 18], [5, 27]]), '#fff', { lw: 3, flat: true }); },
  drone: (c) => { for (const s of [-1, 1]) { line(c, [[0, 0], [s * 46, -18]], '#8a93b0', 8, 5); S(c, el(s * 48, -26, 30, 8), '#dfe6f2', { lw: 5, k: 2 }); } S(c, rr(-30, -20, 60, 42, 16), '#ffb02e'); eyes(c, 0, 0, 9, 12); },
  storm: (c) => { S(c, soft([[-44, 10], [-40, -20], [-12, -34], [20, -30], [44, -10], [42, 18], [0, 26]]), '#6a7aa8'); S(c, poly([[-4, 18], [16, 18], [6, 34], [18, 34], [-8, 62], [-2, 40], [-14, 40]]), '#ffd23a', { lw: 5, k: 2 }); eyes(c, 0, -6, 9, 13); },
  rock: (c) => { S(c, soft([[-38, 6], [-30, -30], [6, -40], [38, -20], [40, 16], [12, 40], [-22, 34]]), '#a8896a'); dot(c, '#8a6c50', -14, -12, 8); dot(c, '#8a6c50', 18, 14, 10); eyes(c, 0, 0, 8, 12); },
  gold: (c) => { const p = new Path2D(); p.ellipse(0, 0, 46, 46, 0, 0, 6.3); p.moveTo(28, 0); p.ellipse(0, 0, 28, 28, 0, 0, 6.3); S(c, p, '#ffd23a', { k: 6 }); S(c, star(0, 0, 19), '#fff3b0', { lw: 4, k: 3 }); },
};

const pics = {};
function sprite(id, f, size = SIZE, z = Z) { let p = pics[id]; if (!p) { p = pics[id] = canvas(size * z, size * z); const c = p.getContext('2d'); c.scale(z, z); c.translate(size / 2, size / 2); f(c); } return p; }
const put = (c, p, size) => c.drawImage(p, -size / 2, -size / 2, size, size);
export const holeBack = (c, kind) => put(c, sprite(kind + '<', ART[kind].back), SIZE);
export const holeFront = (c, kind) => put(c, sprite(kind + '>', ART[kind].front), SIZE);
export const small = (c, id) => put(c, sprite('s:' + id, SMALL[id], 100, 1.5), 100);
export const bump = (c, id) => put(c, sprite('b:' + id, BUMPS[id], 150), 150);
// The lid of a hole that opens and shuts.
export const lid = (c, kind) => put(c, sprite(kind + '^', (q) => { if (kind === 'pelican') { S(q, svg('M-82,-38 Q0,-86 122,-30 Q0,-14 -82,-38 Z'), '#ffb02e'); } else if (kind === 'knight') { S(q, svg('M-76,-30 Q-70,-88 0,-92 Q70,-88 76,-30 Q0,-6 -76,-30 Z'), '#b9c4de'); line(q, [[0, -92], [0, -128]], '#ef4b4b', 16, 6); } else { S(q, el(0, -40, 82, 22), '#8fdc93'); S(q, el(0, -56, 15, 9), '#8fdc93', { lw: 6, k: 3 }); } }), SIZE);
export function warm(kinds, bumps, foods) { for (const k of kinds) { sprite(k + '<', ART[k].back); sprite(k + '>', ART[k].front); } for (const b of bumps) sprite('b:' + b, BUMPS[b], 180); for (const f of foods) sprite('s:' + f, SMALL[f], 100, 1.5); }
export function forget(keep) { for (const id of Object.keys(pics)) if (id.length > 1 && '<>'.includes(id[id.length - 1]) && !keep.has(id.slice(0, -1))) { pics[id].width = 0; delete pics[id]; } }
