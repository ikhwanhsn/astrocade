// Roadside, people and road furniture. Props stand on y = 0 at the kerb side; house fronts face +x before placing.
import { K, Model, P } from './kit.mjs';

const TILE = '#b5543a';
const WOOD = '#8a5a36';
const WALLS = '#ffffff';

const m = (name, o) => new Model(name, { edge: 2.2, reach: 1.6, low: 0.7, ...o });

function tileRoof(b, w, d, y, h, { over = 0.5, color = TILE, x = 0, z = 0 } = {}) {
  // Gable with the ridge along z, laid in visible courses.
  const half = w / 2 + over;
  const slope = Math.atan2(h, half);
  const run = Math.hypot(h, half);
  b.both((s) => {
    const n = Math.max(4, Math.round(run / 0.55));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      b.box(run / n + 0.08, 0.09, d + over * 2, color, { pos: [x + s * half * t, y + h * (1 - t) + 0.05, z], rot: [0, 0, -s * (slope + 0.07)], r: 0.02 });
    }
  });
  b.box(0.22, 0.14, d + over * 2 + 0.05, '#8f3d2a', { pos: [x, y + h + 0.08, z], r: 0.05 });
  b.both((s) => b.side([[-half + over, y], [half - over, y], [0, y + h - 0.15]], 0.08, '#efe3cb', { pos: [x, 0, z + s * (d / 2 - 0.04)], rot: [0, Math.PI / 2, 0], bevel: 0 }));
}

function window_(b, x, y, z, w, h, { frame = '#f4efe2', lit = '#ffd98a' } = {}) {
  b.box(0.08, h + 0.16, w + 0.16, frame, { pos: [x, y, z], r: 0.02 });
  b.box(0.04, h, w, lit, { pos: [x + 0.035, y, z], kind: K.neon, r: 0 });
  b.box(0.06, h, 0.05, frame, { pos: [x + 0.04, y, z], r: 0 });
  b.box(0.06, 0.05, w, frame, { pos: [x + 0.04, y, z], r: 0 });
}

function leafFan(b, n, len, y, droop, color, wide = 0.34) {
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n + (i % 2) * 0.2;
    const lift = 0.35 + (i % 3) * 0.16;
    b.at([0, y, 0], [0, a, 0], () => {
      const pts = [];
      for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([t * len, Math.sin(t * 1.7 + lift) * len * 0.3 - lift * len * 0.27 - droop * t * t * len]); }
      for (let k = 0; k < 6; k++) {
        const [p, q] = [pts[k], pts[k + 1]];
        const w0 = wide * Math.sin(Math.PI * Math.min(1, k / 6 * 0.86 + 0.14)); const w1 = wide * Math.sin(Math.PI * Math.min(1, (k + 1) / 6 * 0.86 + 0.14));
        b.both((s) => {
          const g = b.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1] - w1 * 0.45, s * w1], [p[0], p[1] - w0 * 0.45, s * w0]);
          b.add(g, i % 2 ? color : shade(color, 0.86), { part: P.sway, flat: true });
        });
      }
    });
  }
}

const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');

function blob(b, x, y, z, r, color, part = P.sway) {
  b.add(b.rock(r), color, { pos: [x, y, z], scale: [1, 0.78, 1], rot: [x * 3, z * 5, y], part, crease: 0.9 });
}

export function plants() {
  const kelapa = m('kelapa', { reach: 1, edge: 2, ground: true });
  kelapa.tube([[0, 0, 0], [0.18, 1.8, 0], [0.12, 3.8, 0.1], [0.45, 5.9, 0.12]], 0.15, '#94765a', { n: 8, steps: 9 });
  kelapa.at([0.45, 5.9, 0.12], null, () => { leafFan(kelapa, 11, 2.7, 0, 0.42, '#4f9a3c', 0.36); for (let i = 0; i < 5; i++) kelapa.sph(0.16, i % 2 ? '#a9b83c' : '#7d8f2d', { pos: [Math.cos(i * 1.3) * 0.22, -0.18, Math.sin(i * 1.3) * 0.22], n: 8, rows: 6 }); });

  const pisang = m('pisang', { reach: 0.8, edge: 1.5 });
  pisang.limb([0, 0, 0], [0, 1.5, 0], 0.15, '#9aa84f', { r2: 0.1 });
  leafFan(pisang, 8, 1.7, 1.55, 0.35, '#6fb03e', 0.42);
  pisang.at([0.55, 0, 0.4], null, () => { pisang.limb([0, 0, 0], [0, 0.8, 0], 0.1, '#9aa84f'); leafFan(pisang, 6, 1.1, 0.85, 0.25, '#7dbb45', 0.32); }, 0.9);

  const rindang = m('rindang', { reach: 1.6, edge: 2 });
  rindang.limb([0, 0, 0], [0.1, 2.2, 0], 0.2, '#6d5240', { r2: 0.14 });
  rindang.limb([0.1, 2, 0], [0.9, 3.2, 0.4], 0.11, '#6d5240'); rindang.limb([0.1, 2, 0], [-0.8, 3.1, -0.4], 0.11, '#6d5240');
  for (const [x, y, z, r, c] of [[0, 3.9, 0, 1.5, 0], [1.3, 3.5, 0.5, 1.05, 1], [-1.2, 3.5, -0.4, 1.15, 1], [0.3, 3.4, -1.2, 1.0, 0], [-0.3, 3.4, 1.25, 1.05, 2], [0.4, 4.7, 0.3, 0.95, 2]]) blob(rindang, x, y, z, r, ['#4a7f3a', '#5a9142', '#6fa04a'][c]);

  const semak = m('semak', { reach: 0.6, edge: 1 });
  for (const [x, y, z, r, c] of [[0, 0.32, 0, 0.42, '#4d8f3a'], [0.35, 0.25, 0.3, 0.32, '#69ad45'], [-0.3, 0.26, 0.25, 0.34, '#5ea544'], [0.05, 0.25, -0.4, 0.33, '#69ad45']]) blob(semak, x, y, z, r, c, 0);
  for (let i = 0; i < 9; i++) semak.sph(0.055, i % 2 ? '#ff5f8a' : '#ffd23f', { pos: [Math.cos(i * 2.4) * 0.42, 0.5 + (i % 3) * 0.06, Math.sin(i * 2.4) * 0.42], n: 6, rows: 4 });

  const padi = m('padi', { reach: 0.4, edge: 9 });
  for (let i = 0; i < 46; i++) {
    const [x, z] = [((i * 0.618) % 1 - 0.5) * 3, ((i * 0.377 + 0.1) % 1 - 0.5) * 3];
    const a = i * 2.1;
    for (let k = 0; k < 3; k++) { const b = a + k * 2.1; padi.add(padi.quad([x - Math.sin(b) * 0.05, 0, z + Math.cos(b) * 0.05], [x + Math.sin(b) * 0.05, 0, z - Math.cos(b) * 0.05], [x + Math.cos(b) * 0.2, 0.62, z + Math.sin(b) * 0.2], [x + Math.cos(b) * 0.2, 0.62, z + Math.sin(b) * 0.2]), ['#8cc63f', '#a8d24a', '#6fb23a'][k], { part: P.sway, flat: true }); }
  }
  return [kelapa, pisang, rindang, semak, padi];
}

export function houses() {
  // Kampung house: clay tiles, porch, plants in tins. Front faces +x.
  const rumah = m('rumah');
  rumah.box(4.4, 0.3, 6.4, '#cfc3ae', { pos: [0.3, 0.15, 0], r: 0.03 });
  rumah.box(3.4, 2.7, 6, WALLS, { pos: [-0.3, 1.6, 0], r: 0.02, kind: K.cloth });
  rumah.box(3.45, 0.55, 6.05, '#ffffff', { pos: [-0.3, 0.55, 0], r: 0.02 });
  tileRoof(rumah, 3.6, 6, 2.95, 1.35, { x: -0.3 });
  rumah.box(1.7, 0.07, 6.2, '#a84a32', { pos: [2.1, 2.72, 0], rot: [0, 0, -0.2], r: 0.02 });
  rumah.both((s) => rumah.box(0.12, 2.4, 0.12, '#f4efe2', { pos: [2.6, 1.4, s * 2.8], r: 0.02 }));
  rumah.box(0.08, 2.0, 0.95, '#7b4a2d', { pos: [1.42, 1.35, 0.3], r: 0.02 });
  window_(rumah, 1.42, 1.75, -1.6, 1.3, 1.1); window_(rumah, 1.42, 1.75, 2, 1.1, 1.1);
  for (let i = 0; i < 4; i++) { rumah.cyl(0.15, 0.26, ['#d8453a', '#e8e1d2', '#3c86b8', '#e0b232'][i], { pos: [2.2, 0.43, -2.6 + i * 0.5 + (i > 1 ? 2.8 : 0)], r2: 0.18, n: 10 }); rumah.add(rumah.rock(0.24), '#5ea544', { pos: [2.2, 0.72, -2.6 + i * 0.5 + (i > 1 ? 2.8 : 0)] }); }
  // Washing line
  rumah.tube([[2.45, 2.05, -2.7], [2.45, 1.95, -1.4], [2.45, 2.05, -0.3]], 0.012, '#30343a', { n: 4 });
  for (let i = 0; i < 4; i++) rumah.box(0.03, 0.55, 0.42, ['#e85d5d', '#fff4d8', '#4aa0c8', '#ffce3a'][i], { pos: [2.45, 1.7, -2.45 + i * 0.55], r: 0.01, part: P.flutter });

  const warung = m('warung');
  warung.box(2.4, 2.4, 3.8, '#5fb3a5', { pos: [-0.7, 1.2, 0], r: 0.02 });
  warung.box(0.1, 1.25, 3.3, '#2a1c14', { pos: [0.48, 1.55, 0], r: 0 });
  warung.box(0.7, 0.95, 3.6, '#e0a93c', { pos: [0.7, 0.48, 0], r: 0.03 });
  warung.box(0.85, 0.07, 3.8, WOOD, { pos: [0.7, 0.98, 0], r: 0.02 });
  warung.box(2.0, 0.07, 4.2, '#c0422c', { pos: [1.0, 2.45, 0], rot: [0, 0, -0.24], r: 0.02 });
  for (let i = 0; i < 8; i++) warung.box(2.0, 0.03, 0.1, '#8f2d1d', { pos: [1.0, 2.5, -1.9 + i * 0.54], rot: [0, 0, -0.24], r: 0 });
  warung.both((s) => warung.limb([1.8, 0, s * 1.95], [1.8, 2.25, s * 1.95], 0.05, WOOD));
  warung.print(3.7, 0.62, 'warung', { pos: [0.55, 2.95, 0], rot: [0, Math.PI / 2, 0], kind: K.neon });
  warung.box(0.06, 0.7, 3.8, '#173a63', { pos: [0.5, 2.95, 0], r: 0.01 });
  // Sachets hanging in strips, jars, gallon bottles.
  for (let i = 0; i < 9; i++) warung.box(0.03, 0.75, 0.2, ['#e8433a', '#f4c430', '#2f9e58', '#2c7fc4', '#f2f0ea', '#c04a9a'][i % 6], { pos: [0.98, 1.9, -1.5 + i * 0.37], r: 0, part: P.flutter });
  for (let i = 0; i < 6; i++) { warung.cyl(0.12, 0.28, '#e8f0f0', { pos: [0.85, 1.15, -1.3 + i * 0.36], n: 10, kind: K.metal }); warung.cyl(0.1, 0.18, ['#c07a3a', '#d8573a', '#e8c46a'][i % 3], { pos: [0.85, 1.12, -1.3 + i * 0.36], n: 10 }); warung.cyl(0.13, 0.05, '#d8281f', { pos: [0.85, 1.31, -1.3 + i * 0.36], n: 10 }); }
  for (let i = 0; i < 3; i++) warung.cyl(0.19, 0.5, '#6fb7dc', { pos: [1.35, 0.27, -1.5 + i * 0.42], n: 12, kind: K.metal });
  warung.box(0.4, 0.06, 1.8, WOOD, { pos: [1.7, 0.5, 0.7], r: 0.02 }); warung.both((s) => warung.box(0.3, 0.48, 0.08, '#6a4327', { pos: [1.7, 0.24, 0.7 + s * 0.7] }));
  warung.sph(0.1, '#fff0b8', { pos: [1.1, 2.15, 0.2], kind: K.neon, n: 10 });

  const shops = [['ruko1', 'toko1', 'tambal', 3, '#f1dfb9', '#c8553d'], ['ruko2', 'toko2', 'toko6', 2, '#bcdcd2', '#2f6f62'], ['ruko3', 'toko5', 'toko4', 3, '#e9c9bb', '#7a4a6a'], ['ruko4', 'toko3', 'pulsa', 2, '#d9dde2', '#33506b']].map(([name, a, b2, floors, wall, trim]) => {
    const b = m(name, { edge: 2.8, reach: 1.8 });
    const D = 7.6;
    const H = 3.2 + floors * 2.7;
    b.box(6, H, D, wall, { pos: [-3, H / 2, 0], r: 0.03, kind: K.matte });
    b.box(6.3, 0.35, D + 0.2, trim, { pos: [-2.95, H + 0.1, 0], r: 0.04 });
    [-1, 1].forEach((s, i) => {
      const z = s * D / 4;
      b.box(0.1, 2.35, D / 2 - 0.4, i ? '#8f9aa1' : '#241a16', { pos: [0.0, 1.2, z], r: 0 });
      if (i) for (let k = 0; k < 9; k++) b.box(0.13, 0.05, D / 2 - 0.45, '#6d777e', { pos: [0.02, 0.25 + k * 0.25, z], r: 0 });
      else { b.box(0.5, 0.9, 1.9, '#d8b27a', { pos: [0.1, 0.45, z - 0.4], r: 0.03 }); b.box(0.05, 1.1, 2.6, '#ffe2a0', { pos: [0.05, 1.65, z], kind: K.neon, r: 0 }); for (let k = 0; k < 6; k++) b.box(0.2, 0.3, 0.25, ['#e8433a', '#f4c430', '#2f9e58', '#2c7fc4'][k % 4], { pos: [0.25, 1.05, z - 1.2 + k * 0.32] }); }
      b.box(1.5, 0.08, D / 2 - 0.15, i ? '#2f6f9c' : '#c8553d', { pos: [0.75, 2.72, z], rot: [0, 0, -0.16], r: 0.02 });
      b.box(0.14, 0.86, D / 2 - 0.3, '#22252a', { pos: [0.12, 3.3, z], r: 0.02 });
      b.print(D / 2 - 0.4, 0.76, i ? b2 : a, { pos: [0.2, 3.3, z], rot: [0, Math.PI / 2, 0], kind: K.neon });
      for (let f = 0; f < floors; f++) {
        const y = 4.9 + f * 2.6;
        window_(b, 0.02, y, z, 2.1, 1.25, { frame: trim, lit: (f + i) % 3 ? '#8fb3bd' : '#ffd98a' });
        if ((f + i) % 2) { b.box(0.5, 0.5, 0.8, '#e6e8e8', { pos: [0.28, y - 1.0, z + 0.6], r: 0.04 }); b.cyl(0.19, 0.03, '#30343a', { pos: [0.54, y - 1.0, z + 0.6], rot: [0, 0, Math.PI / 2], n: 14 }); } else b.box(0.6, 0.12, 2.6, trim, { pos: [0.3, y - 0.85, z], r: 0.02 });
      }
    });
    b.cyl(0.65, 1.2, '#f0822c', { pos: [-1.6, H + 1.1, -1.5], n: 14 }); b.cyl(0.66, 0.1, '#d86a1c', { pos: [-1.6, H + 1.5, -1.5], n: 14 });
    b.box(1.2, 0.5, 1.2, '#7b858b', { pos: [-1.6, H + 0.4, -1.5] });
    return b;
  });

  const towers = [['gedung1', '#7fa6b8', '#e8eef0', 26], ['gedung2', '#c8a27a', '#6b4d3a', 20], ['gedung3', '#5d7f95', '#c3d2da', 34]].map(([name, glass, frame, H], n) => {
    const b = m(name, { edge: 5, reach: 5 });
    b.box(9, 5, 13, frame, { pos: [-5, 2.5, 0], r: 0.1 });
    b.box(0.1, 3, 10, '#ffe2a0', { pos: [-0.46, 2, 0], kind: K.neon, r: 0 });
    b.box(2, 0.3, 6, shade(frame, 0.8), { pos: [0.3, 3.9, 0], r: 0.05 });
    b.box(7.6, H, 10.5, shade(glass, 0.55), { pos: [-5, 5 + H / 2, 0], r: 0.08, kind: K.glass });
    const floors = Math.round(H / 2);
    for (let f = 0; f <= floors; f++) b.box(7.9, n === 1 ? 0.8 : 0.35, 10.8, frame, { pos: [-5, 5 + (f * H) / floors, 0], r: 0 });
    for (let f = 0; f < floors; f++) for (let k = 0; k < 5; k++) if ((f * 7 + k * 5 + n) % 4 === 0) b.box(0.05, 0.9, 1.7, '#ffe6ac', { pos: [-1.18, 5 + ((f + 0.55) * H) / floors, -4.1 + k * 2.05], kind: K.neon, r: 0 });
    if (n !== 1) for (let k = 0; k < 6; k++) b.box(7.95, H, 0.25, frame, { pos: [-5, 5 + H / 2, -5.2 + k * 2.08], r: 0 });
    b.box(4, 2, 5, shade(frame, 0.85), { pos: [-5, 6 + H, 0], r: 0.05 });
    b.limb([-5, 7 + H, 1], [-5, 11 + H, 1], 0.12, '#d8453a');
    return b;
  });

  const masjid = m('masjid', { edge: 1.6, reach: 2 });
  masjid.box(6, 4, 7, '#f4f1e6', { pos: [-3.4, 2, 0], r: 0.05 });
  masjid.box(6.4, 0.3, 7.4, '#2f8f6a', { pos: [-3.4, 4.1, 0], r: 0.05 });
  masjid.cyl(1.7, 0.7, '#f4f1e6', { pos: [-3.4, 4.6, 0], n: 18 });
  masjid.lathe([[1.75, 0], [1.95, 0.6], [1.75, 1.35], [1.1, 2.0], [0.35, 2.4], [0, 2.75]], '#2fa57a', { pos: [-3.4, 4.9, 0], n: 20, kind: K.metal, crease: 1.2 });
  masjid.limb([-3.4, 7.6, 0], [-3.4, 8.2, 0], 0.05, '#e8c14a', { kind: K.metal }); masjid.sph(0.14, '#e8c14a', { pos: [-3.4, 7.9, 0], kind: K.metal });
  for (let i = -1; i < 2; i++) { masjid.box(0.1, 2.0, 1.2, '#2f8f6a', { pos: [-0.38, 1.5, i * 2.1], r: 0 }); masjid.cyl(0.6, 0.1, '#2f8f6a', { pos: [-0.38, 2.5, i * 2.1], rot: [0, 0, Math.PI / 2], n: 16 }); masjid.box(0.05, 1.7, 0.95, '#ffe2a0', { pos: [-0.31, 1.4, i * 2.1], kind: K.neon, r: 0 }); }
  masjid.cyl(0.55, 8.5, '#f4f1e6', { pos: [-0.9, 4.25, 4.6], n: 12 }); masjid.cyl(0.85, 0.3, '#2f8f6a', { pos: [-0.9, 7.4, 4.6], n: 12 });
  masjid.lathe([[0.6, 0], [0.7, 0.35], [0.3, 0.95], [0, 1.3]], '#2fa57a', { pos: [-0.9, 8.5, 4.6], n: 14, kind: K.metal, crease: 1.2 });
  return [rumah, warung, ...shops, ...towers, masjid];
}

export function street() {
  // Pole with a transformer and a mess of cables that reaches the next pole, 24 m on.
  const tiang = m('tiang', { edge: 9, reach: 0.8 });
  tiang.cyl(0.12, 7.6, '#8f9296', { pos: [0, 3.8, 0], r2: 0.17, n: 8 });
  for (const y of [7.2, 6.6]) tiang.box(1.9, 0.1, 0.12, '#6b6f73', { pos: [0, y, 0], r: 0.02 });
  for (let i = 0; i < 4; i++) tiang.cyl(0.05, 0.16, '#d9dde0', { pos: [-0.8 + i * 0.53, 7.32, 0], n: 7 });
  tiang.cyl(0.24, 0.7, '#7c8a90', { pos: [0.34, 5.7, 0], n: 12 });
  tiang.box(0.34, 0.45, 0.22, '#9aa3a8', { pos: [-0.2, 1.6, 0.0] });
  for (let i = 0; i < 3; i++) tiang.add(new (tiang.ring())(0.24 + i * 0.06, 0.022, 5, 16), '#1b1b1e', { pos: [0.1 + i * 0.05, 5.0 - i * 0.12, 0.12], rot: [0.1 * i, 0.3, 0.2] });
  for (let i = 0; i < 11; i++) {
    const [x0, y0] = i < 4 ? [-0.8 + i * 0.53, 7.42] : [((i * 0.7) % 1 - 0.5) * 0.7, 5.3 + ((i * 0.37) % 1) * 1.1];
    const sag = i < 4 ? 0.7 : 0.8 + ((i * 0.61) % 1) * 1.1;
    tiang.tube([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((t) => [x0 + Math.sin(t * Math.PI) * ((i % 3) - 1) * 0.16, y0 - Math.sin(t * Math.PI) * sag, -t * 24]), i < 4 ? 0.02 : 0.026, '#16171a', { n: 3, steps: 8 });
  }

  const lampu = m('lampu', { edge: 9, reach: 0.6 });
  lampu.limb([0, 0, 0], [0, 6.4, 0], 0.09, '#5d6a70', { r2: 0.06 });
  lampu.tube([[0, 6.3, 0], [0.4, 6.95, 0], [1.9, 7.1, 0]], 0.05, '#5d6a70');
  lampu.box(0.8, 0.12, 0.26, '#4a555a', { pos: [2.1, 7.12, 0] });
  lampu.box(0.66, 0.05, 0.2, '#ffe9b8', { pos: [2.1, 7.05, 0], kind: K.neon });

  const bendera = m('umbul', { edge: 0.8, reach: 0.4 });
  bendera.tube([[0, 0, 0], [0, 3, 0], [0.12, 4.4, 0], [0.7, 5.1, 0]], 0.035, '#d9b878', { n: 6 });
  bendera.box(0.55, 3.0, 0.025, '#ffffff', { pos: [0.33, 2.95, 0], kind: K.cloth, r: 0, part: P.flutter });
  bendera.box(0.55, 0.3, 0.03, '#ffffff', { pos: [0.33, 3.6, 0], r: 0, part: P.flutter });

  const gapura = m('gapura', { edge: 1, reach: 1 });
  gapura.both((s) => {
    gapura.box(0.8, 5.2, 0.8, '#d3201f', { pos: [s * 6.6, 2.6, 0], r: 0.05 });
    for (let i = 0; i < 4; i++) gapura.box(0.86, 0.3, 0.86, '#ffffff', { pos: [s * 6.6, 0.8 + i * 1.2, 0], r: 0.04 });
    gapura.box(1.2, 0.3, 1.2, '#ffffff', { pos: [s * 6.6, 5.3, 0], r: 0.06 });
    gapura.lathe([[0.42, 0], [0.5, 0.25], [0.24, 0.7], [0.08, 1.0], [0, 1.3]], '#f2b21f', { pos: [s * 6.6, 5.45, 0], n: 10 });
  });
  gapura.box(12.6, 1.0, 0.35, '#8f1714', { pos: [0, 5.55, 0], r: 0.05 });
  gapura.print(7.6, 0.86, 'gapura', { pos: [0, 5.55, 0.19] });
  gapura.side([[-3.2, 6.05], [-2.6, 6.5], [-0.8, 6.6], [0, 7.3], [0.8, 6.6], [2.6, 6.5], [3.2, 6.05]], 0.3, '#ffffff', { rot: [0, Math.PI / 2, 0], bevel: 0.04 });
  gapura.sph(0.3, '#f2b21f', { pos: [0, 6.6, 0.1], scale: [1, 1, 0.6] });

  const jpo = m('jpo', { edge: 4, reach: 1.6 });
  jpo.box(17.5, 0.35, 2.4, '#8d979c', { pos: [0, 5.6, 0], r: 0.04 });
  jpo.both((s) => {
    for (let i = 0; i < 18; i++) jpo.box(0.05, 1.05, 0.05, '#dfe4e6', { pos: [-8.6 + i, 6.3, s * 1.15], r: 0 });
    jpo.box(17.5, 0.08, 0.08, '#dfe4e6', { pos: [0, 6.85, s * 1.15], r: 0.01 });
    jpo.box(17.5, 0.5, 0.06, '#2ba7a0', { pos: [0, 5.98, s * 1.17], r: 0.01 });
    jpo.box(0.6, 5.5, 1.4, '#8d979c', { pos: [s * 7.6, 2.75, 0], r: 0.05 });
    for (let i = 0; i < 14; i++) jpo.box(1.5, 0.12, 0.5, '#a9b2b6', { pos: [s * 8.6, 0.4 + i * 0.39, 1.4 + (14 - i) * 0.42], r: 0.02 });
  });
  jpo.box(17.5, 0.12, 2.9, '#3f7f9c', { pos: [0, 8.35, 0], r: 0.03 });
  for (let i = 0; i < 7; i++) jpo.both((s) => jpo.box(0.08, 1.6, 0.08, '#dfe4e6', { pos: [-8.4 + i * 2.8, 7.6, s * 1.15], r: 0 }));
  jpo.print(8.6, 1.07, 'jpo', { pos: [-2.9, 5.95, 1.24] });

  const tenda = m('tenda', { edge: 0.9, reach: 1.2 });
  // Night food tent with the printed cloth front, seen from +x and +z.
  tenda.both((s) => tenda.both((q) => tenda.limb([q * 1.25, 0, s * 2.1], [q * 1.25, 2.3, s * 2.1], 0.035, '#c9ced2')));
  tenda.box(2.9, 0.05, 4.6, '#2c6fae', { pos: [0, 2.42, 0], rot: [0, 0, -0.1], r: 0.01, part: P.flutter });
  tenda.print(4.5, 1.15, 'pecel', { pos: [1.32, 1.7, 0], rot: [0, Math.PI / 2, 0], kind: K.neon, sx: 6 });
  tenda.print(2.7, 0.75, 'soto', { pos: [0, 1.88, 2.2], kind: K.neon });
  tenda.print(4.5, 1.15, 'pecel', { pos: [1.3, 1.7, 0], rot: [0, -Math.PI / 2, 0], kind: K.neon });
  tenda.box(0.6, 0.8, 3.2, '#b98a58', { pos: [0.3, 0.42, 0], r: 0.03 });
  for (let i = 0; i < 5; i++) tenda.cyl(0.13, 0.42, ['#e8433a', '#2c7fc4'][i % 2], { pos: [0.95, 0.21, -1.3 + i * 0.62], r2: 0.17, n: 8 });
  tenda.sph(0.11, '#fff0b8', { pos: [0.4, 2.05, -0.8], kind: K.neon, n: 8 }); tenda.sph(0.11, '#fff0b8', { pos: [0.4, 2.05, 0.9], kind: K.neon, n: 8 });

  const gerobak = (name, sign, paint, trim) => {
    const b = m(name, { edge: 0.8, reach: 0.8 });
    b.box(0.95, 0.75, 1.75, paint, { pos: [0, 0.88, 0], r: 0.03 });
    b.both((s) => { b.box(0.03, 0.1, 1.7, trim, { pos: [s * 0.485, 1.18, 0], r: 0 }); b.box(0.03, 0.1, 1.7, trim, { pos: [s * 0.485, 0.6, 0], r: 0 }); b.print(1.3, 0.42, sign, { pos: [s * 0.492, 0.89, 0], rot: [0, s * Math.PI / 2, 0] }); });
    b.print(0.85, 0.34, sign, { pos: [0, 0.92, 0.882] });
    b.box(0.85, 0.72, 0.95, '#cfe3e6', { pos: [0, 1.6, -0.3], r: 0.02, kind: K.metal });
    for (let i = 0; i < 3; i++) b.box(0.88, 0.04, 0.98, paint, { pos: [0, 1.28 + i * 0.34, -0.3], r: 0.01 });
    b.cyl(0.24, 0.36, '#c9ced2', { pos: [0, 1.42, 0.5], n: 14, kind: K.metal });
    b.side([[-1.05, 2.05], [-0.9, 2.2], [0.9, 2.2], [1.05, 2.05]], 1.2, trim, { bevel: 0.03 });
    b.both((s) => b.limb([s * 0.42, 1.25, 0.8], [s * 0.42, 2.1, 0.8], 0.025, WOOD));
    b.both((s) => { b.add(new (b.ring())(0.3, 0.035, 6, 18), '#1b1b1e', { pos: [s * 0.52, 0.33, 0.25], rot: [0, Math.PI / 2, 0] }); for (let i = 0; i < 4; i++) b.limb([s * 0.52, 0.33 + Math.cos(i * 0.785) * 0.28, 0.25 + Math.sin(i * 0.785) * 0.28], [s * 0.52, 0.33 - Math.cos(i * 0.785) * 0.28, 0.25 - Math.sin(i * 0.785) * 0.28], 0.012, '#c9ced2', { n: 4 }); });
    b.both((s) => b.limb([s * 0.36, 0.95, 0.85], [s * 0.36, 1.0, 1.35], 0.03, WOOD));
    return b;
  };

  const lapak = m('lapak', { edge: 0.9, reach: 1 });
  lapak.box(1.5, 0.7, 2.5, WOOD, { pos: [0, 0.35, 0], r: 0.03 });
  const fruit = ['#e8433a', '#f2a51f', '#7fb83c', '#f4d53a', '#8c3f7a', '#d8573a'];
  for (let i = 0; i < 6; i++) { const [x, z] = [(i % 2 - 0.5) * 0.72, (Math.floor(i / 2) - 1) * 0.8]; lapak.box(0.66, 0.16, 0.72, '#c99a5e', { pos: [x, 0.8, z], rot: [0, 0, -0.2], r: 0.02 }); for (let k = 0; k < 9; k++) lapak.sph(0.11, fruit[i], { pos: [x + ((k % 3) - 1) * 0.18, 0.94 + (k > 8 ? 0.1 : 0) - ((k % 3) - 1) * 0.035, z + (Math.floor(k / 3) % 3 - 1) * 0.2], n: 6, rows: 4 }); }
  lapak.limb([0, 0.7, 0], [0, 2.5, 0], 0.035, '#e8e1d2');
  for (let i = 0; i < 8; i++) lapak.at([0, 2.75, 0], [0, (i * Math.PI) / 4, 0], () => lapak.add(lapak.quad([0, 0, 0], [0, 0, 0], [1.62, -0.5, 0.67], [1.62, -0.5, -0.67]), i % 2 ? '#ffffff' : '#ffffff', { kind: i % 2 ? 0 : K.cloth, flat: true }));

  const halte = m('halte', { edge: 1.3, reach: 1.4 });
  halte.box(2, 0.2, 5.5, '#b9bfc2', { pos: [0, 0.1, 0] });
  halte.box(2.3, 0.16, 6, '#1f63b0', { pos: [0, 2.7, 0], r: 0.04 });
  halte.both((s) => { halte.box(0.12, 2.5, 0.12, '#dfe4e6', { pos: [-0.8, 1.4, s * 2.5] }); halte.box(0.12, 2.5, 0.12, '#dfe4e6', { pos: [0.8, 1.4, s * 2.5] }); });
  halte.box(0.06, 1.7, 4.8, '#a9cbd6', { pos: [-0.85, 1.5, 0], kind: K.metal });
  halte.box(0.45, 0.08, 3.6, '#e0b232', { pos: [-0.5, 0.62, 0] }); halte.box(0.3, 0.45, 0.1, '#6b6f73', { pos: [-0.5, 0.4, 1.4] }); halte.box(0.3, 0.45, 0.1, '#6b6f73', { pos: [-0.5, 0.4, -1.4] });
  halte.print(2.0, 0.34, 'tujuan', { pos: [1.17, 2.7, 0], rot: [0, Math.PI / 2, 0], kind: K.neon });

  const layang = m('layang', { edge: 4, reach: 5 });
  // Elevated road overhead: one 24 m span with its pillar in the median.
  layang.box(2.2, 7.4, 1.9, '#b9b3aa', { pos: [0, 3.7, 0], r: 0.3, seg: 2 });
  layang.side([[-6.2, 9.2], [-6.2, 8.6], [-1.2, 7.2], [1.2, 7.2], [6.2, 8.6], [6.2, 9.2]], 1.9, '#b9b3aa', { rot: [0, Math.PI / 2, 0], bevel: 0.1 });
  layang.box(13.5, 0.9, 24, '#a8a29a', { pos: [0, 9.5, 0], r: 0.05 });
  layang.both((s) => { layang.box(0.3, 1.0, 24, '#cfc9bf', { pos: [s * 6.6, 10.2, 0], r: 0.03 }); layang.box(1.1, 0.7, 24, '#8f8981', { pos: [s * 3.2, 8.9, 0], r: 0.05 }); layang.box(0.12, 0.14, 24, '#ffb347', { pos: [s * 6.77, 9.75, 0], kind: K.neon, r: 0 }); });
  for (let i = 0; i < 6; i++) layang.box(2.24, 0.24, 1.94, i % 2 ? '#17130f' : '#ffd21f', { pos: [0, 0.3 + i * 0.24, 0], r: 0.02 });
  for (const [x, y, r, c] of [[0.0, 3.6, 0.7, '#e8433a'], [0.35, 4.3, 0.5, '#2ba7a0'], [-0.4, 4.5, 0.42, '#ffce3a'], [-0.35, 3.0, 0.4, '#8c3f9a']]) layang.both((s) => layang.cyl(r, 0.02, c, { pos: [x, y, s * 0.955], rot: [Math.PI / 2, 0, 0], n: 18 }));

  const pot = m('median', { edge: 2, reach: 0.6 });
  pot.box(0.9, 0.42, 5.8, '#e9e4da', { pos: [0, 0.21, 0], r: 0.05 });
  for (let i = 0; i < 4; i++) pot.box(0.93, 0.2, 0.72, '#1c1c1f', { pos: [0, 0.18, -2.2 + i * 1.46], r: 0.01 });
  for (let i = 0; i < 8; i++) pot.add(pot.rock(0.36), i % 3 ? '#5ea544' : '#d8518c', { pos: [((i % 2) - 0.5) * 0.28, 0.58, -2.5 + i * 0.72], scale: [1, 0.8, 1] });

  const saung = m('saung', { edge: 0.9, reach: 1 });
  saung.both((s) => saung.both((q) => saung.limb([q * 0.9, 0, s * 0.9], [q * 0.9, 2.1, s * 0.9], 0.055, WOOD)));
  saung.box(2, 0.1, 2, '#c99a5e', { pos: [0, 0.75, 0] });
  saung.lathe([[1.75, 0], [1.72, 0.08], [0.9, 0.8], [0, 1.35]], '#b98f4e', { pos: [0, 2.0, 0], n: 4, rot: [0, Math.PI / 4, 0], crease: 0.3 });

  const orang = m('memedi', { edge: 0.6, reach: 0.5 });
  orang.limb([0, 0, 0], [0, 1.7, 0], 0.03, WOOD); orang.limb([-0.75, 1.25, 0], [0.75, 1.25, 0], 0.03, WOOD);
  orang.box(0.55, 0.65, 0.2, '#d8453a', { pos: [0, 1.0, 0], part: P.flutter }); orang.both((s) => orang.box(0.45, 0.22, 0.14, '#d8453a', { pos: [s * 0.45, 1.24, 0], part: P.flutter }));
  orang.sph(0.17, '#e8d5a0', { pos: [0, 1.6, 0], n: 10 }); orang.lathe([[0.38, 0], [0, 0.26]], '#c99a4e', { pos: [0, 1.68, 0], n: 14 });

  const billboard = m('baliho', { edge: 1.5, reach: 1 });
  billboard.both((s) => billboard.limb([0, 0, s * 1.6], [0, 4, s * 1.6], 0.12, '#6b6f73'));
  billboard.box(0.2, 2.9, 5.6, '#30343a', { pos: [0, 5.2, 0], r: 0.03 });
  billboard.print(5.4, 2.7, 'truk1', { pos: [0.11, 5.2, 0], rot: [0, Math.PI / 2, 0], kind: K.neon });

  const parkir = m('parkir', { edge: 1.4, reach: 0.8 });
  parkir.box(0.05, 1.0, 0.05, WOOD, { pos: [0, 0.5, 0] });
  parkir.print(0.9, 0.36, 'stop', { pos: [0, 1.15, 0.03] });
  return [tiang, lampu, bendera, gapura, jpo, tenda, gerobak('gerobak_bakso', 'bakso', '#2f8fd0', '#ffffff'), gerobak('gerobak_nasgor', 'nasgor', '#d62f2a', '#ffe14a'), gerobak('gerobak_kelapa', 'kelapa', '#4fae54', '#fff4d6'), lapak, halte, layang, pot, saung, orang, billboard];
}

export function hazards() {
  const bump = m('polisi_tidur', { edge: 1, reach: 0.4, ground: false });
  for (let i = 0; i < 18; i++) bump.side([[-0.55, 0], [-0.35, 0.09], [-0.12, 0.14], [0.12, 0.14], [0.35, 0.09], [0.55, 0]], 0.6, i % 2 ? '#f6f2ea' : '#25252a', { pos: [-5.1 + i * 0.6, 0, 0], bevel: 0, crease: 1.2 });

  const hole = m('lubang', { edge: 9, reach: 0.5, ground: false, ao: 0 });
  const ring = (r, y) => { const out = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const k = 1 + 0.16 * Math.sin(i * 2.7) + 0.1 * Math.cos(i * 4.1); out.push([Math.cos(a) * r * k, y, Math.sin(a) * r * 1.25 * k]); } return out; };
  const rings = [ring(0.62, 0.004), ring(0.52, 0.035), ring(0.42, 0.012), ring(0.02, 0.008)];
  const inks = ['#6d675f', '#3a3733', '#191716'];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const j = (i + 1) % 14; hole.add(hole.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]), inks[k], { flat: true }); }

  const cone = m('kerucut', { edge: 2, reach: 0.4 });
  cone.box(0.42, 0.05, 0.42, '#1c1c1f', { pos: [0, 0.025, 0] });
  cone.lathe([[0.17, 0.04], [0.045, 0.72], [0, 0.72]], '#ff6a1f', { n: 14 }); cone.lathe([[0.128, 0.3], [0.092, 0.5]], '#ffffff', { n: 14, scale: [1.05, 1, 1.05] });

  const dig = m('galian', { edge: 1.2, reach: 0.8 });
  dig.both((s) => { dig.box(0.08, 1.1, 0.08, '#e8e1d2', { pos: [s * 0.95, 0.55, 1.6] }); });
  dig.box(2.2, 0.5, 0.05, '#ff8a1f', { pos: [0, 0.95, 1.64], r: 0.01 }); dig.print(2.0, 0.48, 'galian', { pos: [0, 0.95, 1.672] });
  dig.print(2.2, 0.22, 'barrier', { pos: [0, 0.48, 1.65] }); dig.print(2.2, 0.22, 'barrier', { pos: [0, 0.48, 1.6], rot: [0, Math.PI, 0] });
  for (const [x, y, z, r, c] of [[-0.2, 0.2, 0.2, 0.75, '#8a5f3c'], [0.45, 0.15, -0.6, 0.6, '#7b5434'], [-0.5, 0.1, -0.9, 0.55, '#96683f']]) dig.add(dig.rock(r), c, { pos: [x, y, z], scale: [1, 0.72, 1.1] });
  dig.limb([0.1, 0.5, 0.2], [0.5, 1.5, 0.5], 0.025, WOOD);
  dig.sph(0.08, '#ffab2e', { pos: [-0.95, 1.18, 1.6], kind: K.lamp, n: 8 }); dig.sph(0.08, '#ffab2e', { pos: [0.95, 1.18, 1.6], kind: K.lamp, n: 8 });

  const rails = m('rel', { edge: 4, reach: 0.4, ground: false });
  rails.box(46, 0.05, 3.4, '#4d4842', { pos: [0, 0.005, 0], r: 0 });
  for (const z of [-0.72, 0.72]) rails.box(46, 0.07, 0.09, '#b9bfc2', { pos: [0, 0.035, z], kind: K.metal, r: 0 });
  for (let i = 0; i < 24; i++) if (Math.abs(i - 11.5) > 3) rails.box(0.3, 0.05, 2.5, '#6b5a48', { pos: [-23 + i * 2, 0.02, 0], r: 0 });

  const post = m('pos_palang', { edge: 2, reach: 0.6 });
  post.box(0.4, 1.1, 0.4, '#ffd21f', { pos: [0, 0.55, 0], r: 0.04 }); post.box(0.43, 0.24, 0.43, '#17130f', { pos: [0, 0.5, 0], r: 0.02 });
  post.limb([0, 1, 0], [0, 3.2, 0], 0.06, '#d9dde0');
  post.box(1.5, 0.22, 0.05, '#f6f2ea', { pos: [0, 2.9, 0.06], rot: [0, 0, 0.7], r: 0.01 }); post.box(1.5, 0.22, 0.05, '#d3201f', { pos: [0, 2.9, 0.09], rot: [0, 0, -0.7], r: 0.01 });
  post.box(0.8, 0.3, 0.1, '#17130f', { pos: [0, 2.2, 0.06] });

  const arm = m('palang', { edge: 1.4, ground: false, reach: 0.3 });
  for (let i = 0; i < 12; i++) arm.box(0.92, 0.16, 0.08, i % 2 ? '#d3201f' : '#f6f2ea', { pos: [0.5 + i * 0.92, 0, 0], r: 0.01 });
  for (let i = 0; i < 5; i++) arm.sph(0.07, '#ff4a2e', { pos: [2 + i * 2.1, 0.12, 0], kind: K.lamp, n: 8, rows: 6 });
  arm.box(0.7, 0.4, 0.3, '#30343a', { pos: [-0.4, 0, 0] });

  const sekolah = m('papan_sekolah', { edge: 1.5, reach: 0.4 });
  sekolah.limb([0, 0, 0], [0, 2.6, 0], 0.05, '#d9dde0');
  sekolah.box(0.95, 0.95, 0.05, '#ffd21f', { pos: [0, 2.5, 0], rot: [0, 0, Math.PI / 4], r: 0.03 }); sekolah.print(1.2, 0.34, 'sekolah', { pos: [0, 1.72, 0.04] });
  sekolah.limb([-0.12, 2.3, 0.05], [-0.12, 2.6, 0.05], 0.05, '#17130f'); sekolah.sph(0.07, '#17130f', { pos: [-0.12, 2.76, 0.05], n: 8 }); sekolah.limb([0.14, 2.26, 0.05], [0.14, 2.48, 0.05], 0.045, '#17130f'); sekolah.sph(0.06, '#17130f', { pos: [0.14, 2.62, 0.05], n: 8 });

  const zebra = m('zebra', { edge: 9, ground: false, ao: 0 });
  for (let i = 0; i < 12; i++) zebra.add(zebra.quad([-5.05 + i * 0.9, 0.008, 1.4], [-4.55 + i * 0.9, 0.008, 1.4], [-4.55 + i * 0.9, 0.008, -1.4], [-5.05 + i * 0.9, 0.008, -1.4]), '#f2efe6', { flat: true });

  const chicken = m('ayam', { edge: 1, reach: 0.2 });
  chicken.sph(0.17, '#c9612c', { pos: [0, 0.33, 0.02], scale: [0.85, 0.9, 1.2], n: 10, rows: 8 }); chicken.limb([0, 0.42, -0.13], [0, 0.58, -0.19], 0.065, '#e08a3c'); chicken.sph(0.075, '#e08a3c', { pos: [0, 0.63, -0.2], n: 8 });
  chicken.box(0.03, 0.09, 0.12, '#d8281f', { pos: [0, 0.72, -0.2], r: 0.012 }); chicken.box(0.03, 0.03, 0.06, '#f2c53a', { pos: [0, 0.62, -0.29], r: 0.005 });
  for (let i = 0; i < 3; i++) chicken.limb([0, 0.38, 0.16], [(i - 1) * 0.07, 0.62 - Math.abs(i - 1) * 0.05, 0.33], 0.035, ['#1f4a3c', '#7a2c1c', '#1f4a3c'][i]);
  chicken.both((s) => { chicken.limb([s * 0.06, 0.2, 0], [s * 0.06, 0.02, 0], 0.013, '#e0a93c'); });
  return [bump, hole, cone, dig, rails, post, arm, sekolah, zebra, chicken];
}

export function people() {
  const make = (name, { trousers = '#3a4256', skirt, hat, kid, bag, cart, stand } = {}) => {
    const b = m(name, { edge: 0.7, reach: 0.4, low: 0.6 });
    const skin = '#a87148';
    b.at([0, 0, 0], null, () => {
      b.both((s) => {
        const part = stand ? 0 : s < 0 ? P.legL : P.legR;
        b.limb([s * 0.09, 0.8, 0], [s * 0.09, 0.14, 0], 0.075, trousers, { part, r2: 0.055 });
        b.box(0.1, 0.07, 0.24, '#5d3a28', { pos: [s * 0.09, 0.04, -0.04], part, r: 0.03 });
        const arm = stand ? 0 : s < 0 ? P.armL : P.armR;
        b.limb([s * 0.2, 1.28, 0], [s * 0.25, 0.98, -0.02], 0.055, '#ffffff', { kind: K.cloth, part: arm });
        b.limb([s * 0.25, 0.98, -0.02], [s * 0.25, 0.76, -0.07], 0.042, skin, { part: arm });
      });
      if (skirt) b.lathe([[0.27, 0.22], [0.2, 0.6], [0.16, 0.95]], skirt, { n: 14 });
      b.limb([0, 0.88, 0], [0, 1.24, 0], 0.15, '#ffffff', { kind: K.cloth, r2: 0.165, n: 12 });
      b.limb([0, 1.36, 0], [0, 1.42, 0], 0.05, skin);
      b.sph(0.155, skin, { pos: [0, 1.58, 0], scale: [0.95, 1.05, 1], n: 14 });
      if (hat === 'hijab') { b.sph(0.18, '#ffffff', { pos: [0, 1.6, 0.03], scale: [1, 1.05, 1], n: 14, kind: K.cloth }); b.lathe([[0.24, 0], [0.17, 0.2], [0.13, 0.3]], '#ffffff', { pos: [0, 1.18, 0], n: 14, kind: K.cloth }); b.sph(0.12, skin, { pos: [0, 1.58, -0.075], scale: [0.95, 1.1, 0.8], n: 12 }); }
      else { b.sph(0.165, '#201814', { pos: [0, 1.62, 0.015], sweep: 1.55, n: 14 }); }
      if (hat === 'caping') b.lathe([[0.4, 0], [0.38, 0.03], [0, 0.25]], '#dcb672', { pos: [0, 1.68, 0], n: 18 });
      if (hat === 'topi') { b.sph(0.17, '#d8281f', { pos: [0, 1.63, 0.01], sweep: 1.5, n: 14 }); b.box(0.2, 0.02, 0.16, '#d8281f', { pos: [0, 1.65, -0.2], r: 0.01 }); }
      if (bag) b.box(0.26, 0.34, 0.15, bag, { pos: [0, 1.12, 0.21], r: 0.05, seg: 2 });
    }, kid ? 0.72 : 1);
    if (cart) b.both((s) => b.limb([s * 0.2, 1.24, -0.02], [s * 0.34, 1.0, -0.42], 0.05, skin));
    return b;
  };
  return [make('orang1', {}), make('orang2', { hat: 'hijab', skirt: '#4a5f7a' }), make('orang3', { hat: 'caping', trousers: '#6b5a48' }), make('bocah', { kid: true, trousers: '#b3261e', hat: 'topi', bag: '#2c6fae' }), make('duduk', { stand: true })];
}
