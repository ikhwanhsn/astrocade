// Everything on wheels. Models face -z (the way traffic drives), stand on y = 0, and are in metres.
import { K, Model, P } from './kit.mjs';

const TYRE = '#1b1b1e';
const DARK = '#23252a';
const GLASS = '#26343d';
const CHROME = '#c9ced2';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function wheel(m, x, y, z, r, w, hub = '#aeb4b8') {
  m.cyl(r, w, TYRE, { pos: [x, y, z], rot: [0, 0, Math.PI / 2], n: 18, crease: 0.5 });
  const s = Math.sign(x) || 1;
  m.cyl(r * 0.62, 0.03, hub, { pos: [x + s * w * 0.5, y, z], rot: [0, 0, Math.PI / 2], n: 14, kind: K.metal });
  m.cyl(r * 0.2, 0.05, DARK, { pos: [x + s * w * 0.52, y, z], rot: [0, 0, Math.PI / 2], n: 8 });
}

// Cabin narrows upward, nose and tail round off in plan.
const shape = ({ belt, top, lean = 0.16, L, nose = 0.75, round = 0.1 }) => (v) => {
  v.x *= 1 - lean * smooth(belt, top, v.y) * 1;
  const e = Math.max(0, Math.abs(v.z) - (L / 2 - nose)) / nose;
  v.x *= 1 - round * e * e;
};

function lights(m, { L, w, y, head = [0.3, 0.14], tail = [0.14, 0.3], tailY = y, inset = 0.02 }) {
  m.both((s) => {
    m.box(head[0], head[1], 0.1, '#fff6dd', { pos: [s * (w / 2 - head[0] / 2 - 0.05), y, -L / 2 + inset], kind: K.head, r: 0.04 });
    m.box(0.1, head[1], 0.12, '#ffab2e', { pos: [s * (w / 2 - 0.05), y, -L / 2 + inset + 0.08], kind: s < 0 ? K.left : K.right, r: 0.03 });
    m.box(tail[0], tail[1], 0.08, '#c3150f', { pos: [s * (w / 2 - tail[0] / 2 - 0.05), tailY, L / 2 - inset], kind: K.tail, r: 0.03 });
    m.box(tail[0], tail[1] * 0.36, 0.09, '#ffab2e', { pos: [s * (w / 2 - tail[0] / 2 - 0.05), tailY - tail[1] * 0.68, L / 2 - inset], kind: s < 0 ? K.left : K.right, r: 0.02 });
  });
}

function car(name, { L, W, body, cabin, belt, top, wheelR = 0.31, axle, plate = 'plat1', tailY, tail, rack, pillars, stripe, roof = '#ffffff' }) {
  const m = new Model(name, { edge: 1.1, reach: 0.6, low: 0.8, ao: 0.5 });
  const warp = shape({ belt, top, L });
  m.side(body, W, '#ffffff', { kind: K.paint, bevel: 0.09, warp, seg: 2 });
  m.side(cabin.map(([z, y]) => [z, Math.min(y, top - 0.06)]), W - 0.1, GLASS, { kind: K.glass, bevel: 0.05, warp });
  const [f, ft, rt, r] = cabin;
  // Roof and pillars over the glass.
  m.side([[ft[0] - 0.05, top - 0.09], [ft[0] + 0.12, top], [rt[0] - 0.1, top], [rt[0] + 0.05, top - 0.09]], W - 0.02, roof, { kind: K.paint, bevel: 0.035, warp });
  m.both((s) => {
    const x = s * (W / 2 - 0.045);
    const post = (a, b, wide = 0.07) => m.side([[a[0] - wide / 2, a[1]], [b[0] - wide / 2, b[1]], [b[0] + wide / 2, b[1]], [a[0] + wide / 2, a[1]]], 0.05, '#ffffff', { pos: [x, 0, 0], kind: K.paint, bevel: 0.01, warp: (v) => { v.x += x; warp(v); v.x -= x; } });
    post([f[0], belt], [ft[0], top - 0.06], 0.08);
    post([r[0], belt], [rt[0], top - 0.06], 0.12);
    for (const z of pillars) post([z, belt], [z + 0.02, top - 0.05], 0.08);
    m.box(0.12, 0.13, 0.17, '#ffffff', { pos: [s * (W / 2 + 0.07), belt + 0.07, f[0] + 0.28], kind: K.paint, r: 0.04 });
    for (const z of axle) {
      m.cyl(wheelR + 0.06, 0.05, '#0d0d0f', { pos: [s * (W / 2 - 0.01), wheelR + 0.02, z], rot: [0, 0, Math.PI / 2], n: 18 });
      wheel(m, s * (W / 2 - 0.07), wheelR, z, wheelR, 0.2);
    }
    if (stripe) m.box(0.02, 0.1, L * 0.62, stripe, { pos: [s * (W / 2 + 0.003), belt - 0.2, 0.1], r: 0 });
    m.box(0.02, 0.03, 0.14, CHROME, { pos: [s * (W / 2 + 0.006), belt - 0.1, 0.1], kind: K.metal, r: 0.005 });
  });
  m.box(W * 0.9, 0.16, 0.12, DARK, { pos: [0, 0.32, -L / 2 + 0.03], r: 0.05 });
  m.box(W * 0.92, 0.17, 0.12, DARK, { pos: [0, 0.34, L / 2 - 0.03], r: 0.05 });
  m.box(W * 0.42, 0.13, 0.05, '#15181b', { pos: [0, belt - 0.26, -L / 2 + 0.03], r: 0.02 });
  lights(m, { L, w: W * 0.94, y: belt - 0.24, tailY: tailY ?? belt - 0.18, tail });
  m.print(0.42, 0.14, plate, { pos: [0, 0.45, L / 2 + 0.035] });
  m.print(0.42, 0.14, plate, { pos: [0, 0.36, -L / 2 - 0.035], rot: [0, Math.PI, 0] });
  if (rack) m.both((s) => m.tube([[s * W * 0.33, top + 0.05, -0.5], [s * W * 0.33, top + 0.08, 0.3], [s * W * 0.33, top + 0.05, 1.3]], 0.025, CHROME, { kind: K.metal, n: 5 }));
  return m;
}

export function cars() {
  // The family people carrier everybody has.
  const mpv = car('mpv', {
    L: 4.2, W: 1.72, belt: 0.98, top: 1.7, axle: [-1.33, 1.32], pillars: [-0.15, 0.85], tail: [0.16, 0.42], tailY: 1.0, rack: true, plate: 'plat1',
    body: [[-2.1, 0.3], [-2.1, 0.72], [-1.95, 0.88], [-1.2, 1.0], [2.0, 1.02], [2.1, 0.9], [2.1, 0.3]],
    cabin: [[-1.28, 0.95], [-0.55, 1.7], [1.75, 1.7], [2.02, 0.95]],
  });
  const hatch = car('hatch', {
    L: 3.6, W: 1.64, belt: 0.93, top: 1.5, axle: [-1.13, 1.15], pillars: [0.15], tail: [0.2, 0.26], plate: 'plat2',
    body: [[-1.8, 0.28], [-1.8, 0.66], [-1.62, 0.8], [-0.95, 0.95], [1.62, 1.0], [1.8, 0.85], [1.8, 0.28]],
    cabin: [[-1.05, 0.9], [-0.35, 1.5], [1.1, 1.5], [1.65, 0.9]],
  });
  const taxi = car('taksi', {
    L: 4.2, W: 1.68, belt: 0.92, top: 1.45, axle: [-1.3, 1.25], pillars: [0.2], tail: [0.34, 0.18], stripe: '#ffd21f', plate: 'plat2',
    body: [[-2.1, 0.28], [-2.1, 0.68], [-1.95, 0.8], [-1.05, 0.93], [1.35, 0.97], [2.02, 0.93], [2.1, 0.8], [2.1, 0.28]],
    cabin: [[-1.12, 0.9], [-0.42, 1.45], [0.85, 1.45], [1.5, 0.9]],
  });
  taxi.box(0.5, 0.17, 0.2, '#ffe27a', { pos: [0, 1.53, 0.15], kind: K.neon, r: 0.05 });

  // Little public van: side door always open, stickers behind.
  const angkot = car('angkot', {
    L: 3.75, W: 1.6, belt: 1.03, top: 1.86, wheelR: 0.29, axle: [-1.22, 1.15], pillars: [-0.62, 0.55], tail: [0.13, 0.4], tailY: 0.98, stripe: '#ffffff', plate: 'plat2',
    body: [[-1.87, 0.3], [-1.87, 0.82], [-1.72, 1.02], [1.8, 1.05], [1.87, 0.9], [1.87, 0.3]],
    cabin: [[-1.74, 1.0], [-1.28, 1.86], [1.62, 1.86], [1.8, 1.0]],
  });
  angkot.box(0.05, 1.2, 0.95, '#14100e', { pos: [-0.79, 1.08, 0.02], r: 0.02 });
  angkot.box(0.16, 0.16, 0.8, '#7d2f28', { pos: [-0.72, 0.85, 0.05], r: 0.04 });
  angkot.box(0.09, 0.05, 1.05, '#8f979c', { pos: [-0.83, 0.42, 0.02], kind: K.metal });
  angkot.print(1.12, 0.26, 'trayek', { pos: [0, 1.74, -1.36], rot: [0.42, Math.PI, 0] });
  angkot.print(0.95, 0.24, 'doa', { pos: [0, 1.62, 1.79], rot: [-0.17, 0, 0] });
  angkot.box(0.9, 0.1, 0.5, '#d9dde0', { pos: [0, 1.94, 0.3], kind: K.metal });
  return [mpv, hatch, taxi, angkot];
}

export function bajaj() {
  const m = new Model('bajaj', { edge: 1, reach: 0.9, low: 0.75 });
  const L = 2.55;
  const warp = (v) => { const e = Math.max(0, -v.z - 0.35) / 0.9; v.x *= 1 - 0.36 * e * e; };
  m.side([[-1.22, 0.38], [-1.12, 0.92], [-0.85, 1.0], [-0.6, 0.62], [0.1, 0.62], [0.2, 0.98], [1.2, 0.98], [1.27, 0.38]], 1.28, '#ffffff', { kind: K.paint, bevel: 0.07, warp });
  m.side([[-1.1, 0.95], [-0.78, 1.6], [-0.7, 1.6], [-0.98, 0.95]], 1.06, GLASS, { kind: K.glass, bevel: 0.02, warp });
  // Canvas hood.
  m.side([[-0.85, 1.58], [-0.6, 1.72], [0.95, 1.72], [1.25, 1.5], [1.27, 0.95], [1.12, 0.95], [1.05, 1.45], [0.75, 1.58]], 1.26, '#2a2c30', { bevel: 0.05, crease: 1 });
  m.both((s) => {
    m.limb([s * 0.5, 0.95, -0.86], [s * 0.56, 1.6, -0.62], 0.025, '#ffffff', { kind: K.paint });
    m.limb([s * 0.6, 0.95, 0.35], [s * 0.6, 1.62, 0.35], 0.025, DARK);
    m.box(0.04, 0.46, 0.8, '#2a2c30', { pos: [s * 0.6, 1.32, 0.78], r: 0.02 });
    wheel(m, s * 0.56, 0.25, 0.85, 0.25, 0.14);
    m.box(0.13, 0.13, 0.06, '#c3150f', { pos: [s * 0.5, 0.78, L / 2], kind: K.tail });
    m.box(0.13, 0.07, 0.06, '#ffab2e', { pos: [s * 0.5, 0.66, L / 2], kind: s < 0 ? K.left : K.right });
    m.box(0.03, 0.09, 0.13, DARK, { pos: [s * 0.62, 1.14, -0.95] });
  });
  m.box(1.0, 0.42, 0.14, '#1c1d20', { pos: [0, 1.05, 0.98], r: 0.05 });
  m.box(1.0, 0.14, 0.5, '#6d3a2a', { pos: [0, 0.8, 0.66], r: 0.05 });
  m.box(0.42, 0.12, 0.4, '#3a3d42', { pos: [0, 0.78, -0.3], r: 0.05 });
  m.limb([0, 0.95, -0.25], [0, 1.24, -0.28], 0.17, '#5d7fa6'); m.sph(0.14, '#9c6a45', { pos: [0, 1.52, -0.3] }); m.sph(0.15, '#2a2320', { pos: [0, 1.56, -0.28], sweep: 1.5 });
  wheel(m, 0.001, 0.25, -1.0, 0.25, 0.13);
  m.sph(0.11, '#fff6dd', { pos: [0, 0.8, -1.2], kind: K.head });
  m.box(0.5, 0.3, 0.05, '#1f2226', { pos: [0, 0.75, L / 2 + 0.02] });
  m.print(0.4, 0.13, 'plat1', { pos: [0, 0.5, L / 2 + 0.06] });
  m.print(0.8, 0.2, 'sabar', { pos: [0, 1.2, L / 2 + 0.055] });
  return m;
}

export function buses() {
  const make = (name, { L, W, H, two, sign }) => {
    const m = new Model(name, { edge: 1.7, reach: 1, low: 0.8, ao: 0.6 });
    const warp = (v) => { const e = Math.max(0, Math.abs(v.z) - (L / 2 - 0.5)) / 0.5; v.x *= 1 - 0.05 * e * e; };
    m.side([[-L / 2, 0.35], [-L / 2, 1.3], [-L / 2 + 0.16, H - 0.18], [-L / 2 + 0.45, H], [L / 2 - 0.2, H], [L / 2, H - 0.25], [L / 2, 0.35]], W, '#ffffff', { kind: K.paint, bevel: 0.1, warp });
    m.both((s) => {
      m.box(0.03, H * 0.29, L * 0.84, GLASS, { pos: [s * (W / 2 + 0.005), H * 0.66, 0.05], kind: K.glass, r: 0.01 });
      for (let i = 0; i < Math.round(L / 1.2); i++) m.box(0.03, H * 0.3, 0.07, '#ffffff', { pos: [s * (W / 2 + 0.014), H * 0.66, -L * 0.4 + i * 1.2], kind: K.paint, r: 0.01 });
      m.box(0.02, 0.22, L * 0.96, two, { pos: [s * (W / 2 + 0.004), 0.98, 0], r: 0 });
      m.box(0.02, 0.07, L * 0.96, '#ffffff', { pos: [s * (W / 2 + 0.005), 0.8, 0], r: 0 });
      for (const z of [-L * 0.31, L * 0.27]) { m.cyl(0.5, 0.04, '#0d0d0f', { pos: [s * W / 2, 0.44, z], rot: [0, 0, Math.PI / 2], n: 18 }); wheel(m, s * (W / 2 - 0.1), 0.44, z, 0.44, 0.26); }
      m.box(0.1, 0.36, 0.18, DARK, { pos: [s * (W / 2 + 0.16), H * 0.66, -L / 2 + 0.05], r: 0.03 });
    });
    m.box(0.04, H * 0.62, 0.9, '#15181b', { pos: [-W / 2 - 0.005, H * 0.44, -L * 0.42 + 0.35], r: 0.01 });
    m.box(W * 0.86, H * 0.34, 0.05, GLASS, { pos: [0, H * 0.6, -L / 2 + 0.05], rot: [-0.13, 0, 0], kind: K.glass, r: 0.02 });
    m.box(W * 0.8, H * 0.24, 0.05, GLASS, { pos: [0, H * 0.7, L / 2 - 0.015], kind: K.glass, r: 0.02 });
    m.box(W * 0.62, 0.24, 0.05, '#17130f', { pos: [0, H - 0.23, -L / 2 + 0.2], kind: K.matte });
    m.print(W * 0.6, 0.22, 'tujuan', { pos: [0, H - 0.23, -L / 2 + 0.165], rot: [0, Math.PI, 0], kind: K.neon });
    m.print(W * 0.6, 0.22, 'tujuan', { pos: [0, H - 0.22, L / 2 + 0.012], kind: K.neon });
    if (sign) m.print(W * 0.66, 0.36, sign, { pos: [0, H * 0.44, L / 2 + 0.012] });
    m.box(W * 0.98, 0.24, 0.12, two, { pos: [0, 0.45, L / 2], r: 0.05 }); m.box(W * 0.98, 0.24, 0.12, two, { pos: [0, 0.45, -L / 2], r: 0.05 });
    m.box(W * 0.5, 0.34, 0.03, '#2a2d31', { pos: [0, 0.82, L / 2 + 0.005], r: 0.01 });
    for (let i = 0; i < 4; i++) m.box(W * 0.46, 0.025, 0.05, '#4a4e53', { pos: [0, 0.7 + i * 0.08, L / 2 + 0.01], r: 0 });
    lights(m, { L, w: W, y: 0.78, tailY: 0.95, tail: [0.18, 0.46], head: [0.38, 0.2] });
    m.print(0.46, 0.16, 'plat2', { pos: [0, 0.46, L / 2 + 0.065] });
    m.box(W * 0.5, 0.2, L * 0.3, '#e9ecee', { pos: [0, H + 0.08, 0.6], r: 0.06 });
    return m;
  };
  return [make('bus', { L: 9, W: 2.4, H: 2.95, two: '#f2b21f', sign: 'sabar' }), make('metro', { L: 6.2, W: 2.05, H: 2.55, two: '#1f63b0', sign: 'doa' })];
}

export function trucks() {
  const cab = (m, W, z, h = 2.05) => {
    m.side([[z - 0.75, 0.55], [z - 0.78, 1.2], [z - 0.55, h], [z + 0.6, h + 0.04], [z + 0.65, 0.55]], W, '#ffffff', { kind: K.paint, bevel: 0.08 });
    m.box(W * 0.86, 0.62, 0.05, GLASS, { pos: [0, h - 0.48, z - 0.66], rot: [-0.26, 0, 0], kind: K.glass, r: 0.02 });
    m.both((s) => {
      m.box(0.03, 0.5, 0.74, GLASS, { pos: [s * (W / 2 + 0.004), h - 0.46, z], kind: K.glass, r: 0.02 });
      m.box(0.1, 0.3, 0.16, DARK, { pos: [s * (W / 2 + 0.14), h - 0.4, z - 0.6], r: 0.03 });
      m.box(0.34, 0.18, 0.08, '#fff6dd', { pos: [s * (W / 2 - 0.27), 0.86, z - 0.8], kind: K.head, r: 0.04 });
      m.box(0.09, 0.18, 0.1, '#ffab2e', { pos: [s * (W / 2 - 0.05), 0.86, z - 0.77], kind: s < 0 ? K.left : K.right });
    });
    m.box(W * 0.98, 0.26, 0.14, DARK, { pos: [0, 0.55, z - 0.78], r: 0.05 });
  };
  const tails = (m, W, z, y) => m.both((s) => {
    m.box(0.26, 0.13, 0.07, '#c3150f', { pos: [s * (W / 2 - 0.2), y, z], kind: K.tail, r: 0.02 });
    m.box(0.13, 0.13, 0.07, '#ffab2e', { pos: [s * (W / 2 - 0.42), y, z], kind: s < 0 ? K.left : K.right, r: 0.02 });
  });
  const list = [1, 2].map((n) => {
    const m = new Model('truk' + n, { edge: 1.5, reach: 1.3, low: 0.75 });
    const W = 2.15;
    cab(m, W * 0.94, -2.2);
    m.box(W, 0.14, 4.3, '#3a2c22', { pos: [0, 0.95, 0.95], r: 0.02 });
    const wood = n === 1 ? '#c8842f' : '#2f7f9c';
    m.both((s) => {
      for (let i = 0; i < 4; i++) m.box(0.06, 0.24, 4.2, i % 2 ? '#e8d9b0' : wood, { pos: [s * (W / 2 - 0.03), 1.17 + i * 0.27, 0.95], r: 0.02 });
      for (let i = 0; i < 5; i++) m.box(0.09, 1.2, 0.1, '#5d3a22', { pos: [s * (W / 2), 1.58, -1.05 + i * 1], r: 0.01 });
      wheel(m, s * (W / 2 - 0.2), 0.42, -2.25, 0.42, 0.24);
      wheel(m, s * (W / 2 - 0.22), 0.42, 1.75, 0.42, 0.4);
      m.box(0.44, 0.42, 0.04, '#17181a', { pos: [s * (W / 2 - 0.24), 0.42, 2.3], r: 0.01 });
    });
    m.box(W, 1.16, 0.06, '#5d3a22', { pos: [0, 1.58, 3.05], r: 0.02 });
    m.print(W - 0.08, 1.06, 'truk' + n, { pos: [0, 1.58, 3.086] });
    m.box(W, 1.15, 0.06, wood, { pos: [0, 1.58, -1.17], r: 0.02 });
    // Load under a tarpaulin, or sacks.
    if (n === 1) m.side([[-1.1, 1.9], [-0.95, 2.45], [0.9, 2.62], [2.85, 2.4], [2.95, 1.9]], W - 0.1, '#2c6fae', { bevel: 0.12, crease: 1.1 });
    else for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.box(0.62, 0.36, 0.95, ['#d9c79c', '#cdb98a', '#e2d3ab'][(i + j) % 3], { pos: [(j - 1) * 0.65, 2.12 + ((i * j) % 2) * 0.1, -0.65 + i * 0.98], r: 0.12 });
    m.box(0.8, 0.3, 4.2, '#232427', { pos: [0, 0.72, 0.9], r: 0.02 });
    tails(m, W, 3.06, 0.86);
    m.print(0.44, 0.15, 'plat1', { pos: [0, 0.76, 3.02] });
    return m;
  });
  const m = new Model('pickup', { edge: 1.2, reach: 1, low: 0.75 });
  const W = 1.62;
  cab(m, W, -1.15, 1.78);
  m.box(W, 0.1, 2.5, '#ffffff', { pos: [0, 0.72, 0.8], kind: K.paint });
  m.both((s) => {
    m.box(0.05, 0.38, 2.5, '#ffffff', { pos: [s * (W / 2 - 0.025), 0.95, 0.8], kind: K.paint, r: 0.015 });
    wheel(m, s * (W / 2 - 0.08), 0.3, -1.25, 0.3, 0.19); wheel(m, s * (W / 2 - 0.08), 0.3, 1.25, 0.3, 0.19);
  });
  m.box(W, 0.38, 0.05, '#ffffff', { pos: [0, 0.95, 2.05], kind: K.paint, r: 0.015 });
  m.box(0.6, 0.2, 2.6, '#232427', { pos: [0, 0.55, 0.7] });
  // Chicken crates, bananas and a rolled mattress.
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.box(0.7, 0.34, 0.62, ['#38a05a', '#e0b232', '#d8573a'][(i + j) % 3], { pos: [(j - 0.5) * 0.76, 1.32 + (i % 2) * 0.0, 0.0 + i * 0.68], r: 0.04 });
  m.cyl(0.32, 1.35, '#e9a3b8', { pos: [0, 1.78, 0.3], rot: [0, 0, Math.PI / 2], n: 14 });
  m.cyl(0.325, 0.2, '#f6e8ea', { pos: [0.2, 1.78, 0.3], rot: [0, 0, Math.PI / 2], n: 14 });
  for (let i = 0; i < 5; i++) m.limb([-0.4 + i * 0.2, 1.5, 1.35], [-0.42 + i * 0.21, 1.78, 1.5], 0.07, '#f2cf3a');
  tails(m, W, 2.07, 0.62);
  m.print(0.42, 0.14, 'plat2', { pos: [0, 0.6, 2.06] });
  return [...list, m];
}

/* Two-wheelers share one riding position: seat top at y 0.78 z 0.25, grips at x 0.3 y 1.02 z -0.38, pegs at x 0.2 y 0.34 z 0.02. */
export const STEER = [0, 0.9, -0.42];
const FRONT = -0.66;
const REAR = 0.6;

export function bikeWheel() {
  const m = new Model('roda', { edge: 9, ground: false, reach: 0.3 });
  m.lathe([[0.2, -0.045], [0.265, -0.045], [0.285, -0.02], [0.285, 0.02], [0.265, 0.045], [0.2, 0.045], [0.2, -0.045]], TYRE, { rot: [0, 0, Math.PI / 2], n: 22 });
  m.lathe([[0.185, -0.03], [0.215, -0.034], [0.215, 0.034], [0.185, 0.03], [0.185, -0.03]], CHROME, { rot: [0, 0, Math.PI / 2], n: 22, kind: K.metal });
  m.cyl(0.05, 0.1, '#8d949a', { rot: [0, 0, Math.PI / 2], kind: K.metal });
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; m.limb([0, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [0, Math.cos(a) * 0.19, Math.sin(a) * 0.19], 0.012, CHROME, { kind: K.metal, n: 5 }); }
  return m;
}

function staticWheel(m, z) {
  m.cyl(0.285, 0.1, TYRE, { pos: [0, 0.285, z], rot: [0, 0, Math.PI / 2], n: 16, crease: 0.5 });
  m.cyl(0.19, 0.11, '#b8bec2', { pos: [0, 0.285, z], rot: [0, 0, Math.PI / 2], n: 14, kind: K.metal });
}

// Body parts by style; paint takes the bike's own colour.
export const STYLES = {
  bebek(m) {
    m.side([[-0.36, 0.95], [-0.44, 0.62], [-0.3, 0.36], [0.12, 0.34], [0.2, 0.5], [-0.12, 0.5], [-0.24, 0.92]], 0.2, '#ffffff', { kind: K.paint, bevel: 0.05 });
    m.both((s) => m.side([[-0.44, 0.92], [-0.52, 0.5], [-0.34, 0.3], [-0.22, 0.46], [-0.3, 0.92]], 0.05, '#f3f0e8', { pos: [s * 0.17, 0, 0], rot: [0, s * 0.18, 0], bevel: 0.02 }));
    m.side([[0.02, 0.5], [0.0, 0.68], [0.86, 0.8], [0.92, 0.72], [0.5, 0.5]], 0.24, '#ffffff', { kind: K.paint, bevel: 0.07 });
    m.side([[-0.02, 0.7], [0.0, 0.78], [0.45, 0.8], [0.88, 0.86], [0.9, 0.78], [0.4, 0.7]], 0.27, '#1c1c1f', { bevel: 0.05 });
    m.box(0.2, 0.22, 0.34, '#8d949a', { pos: [0, 0.32, 0.0], kind: K.metal, r: 0.05 });
  },
  matik(m) {
    m.side([[-0.5, 0.98], [-0.52, 0.6], [-0.36, 0.28], [-0.28, 0.3], [-0.34, 0.62], [-0.3, 0.98]], 0.42, '#ffffff', { kind: K.paint, bevel: 0.06, warp: (v) => { v.x *= 1 - 0.3 * Math.max(0, (-v.z - 0.36) / 0.16); } });
    m.box(0.38, 0.08, 0.5, '#2a2c30', { pos: [0, 0.3, -0.1], r: 0.03 });
    m.side([[0.02, 0.32], [0.04, 0.7], [0.9, 0.84], [0.96, 0.74], [0.56, 0.42], [0.3, 0.32]], 0.36, '#ffffff', { kind: K.paint, bevel: 0.1 });
    m.side([[0.02, 0.7], [0.04, 0.8], [0.45, 0.8], [0.55, 0.86], [0.9, 0.9], [0.9, 0.82], [0.4, 0.7]], 0.32, '#1c1c1f', { bevel: 0.06 });
    m.both((s) => m.side([[0.3, 0.52], [0.36, 0.6], [0.86, 0.76], [0.8, 0.68]], 0.02, '#17181a', { pos: [s * 0.185, 0, 0], bevel: 0 }));
  },
  klasik(m) {
    m.side([[-0.46, 0.98], [-0.5, 0.55], [-0.36, 0.24], [-0.3, 0.26], [-0.4, 0.58], [-0.38, 0.98]], 0.52, '#ffffff', { kind: K.paint, bevel: 0.03, warp: (v) => { v.z += v.x * v.x * 1.1; } });
    m.box(0.4, 0.06, 0.55, '#ffffff', { pos: [0, 0.27, -0.08], kind: K.paint, r: 0.02 });
    m.both((s) => {
      m.sph(0.3, '#ffffff', { pos: [s * 0.13, 0.5, 0.58], scale: [0.62, 0.74, 1.28], kind: K.paint, n: 18, rows: 12 });
      m.box(0.015, 0.05, 0.36, CHROME, { pos: [s * 0.318, 0.5, 0.56], kind: K.metal, r: 0.005 });
    });
    m.side([[0.02, 0.28], [0.04, 0.72], [0.85, 0.74], [0.9, 0.5], [0.6, 0.3]], 0.2, '#ffffff', { kind: K.paint, bevel: 0.06 });
    m.box(0.27, 0.12, 0.4, '#7a4a2c', { pos: [0, 0.77, 0.2], r: 0.05, seg: 2 });
    m.box(0.25, 0.12, 0.32, '#7a4a2c', { pos: [0, 0.8, 0.62], r: 0.05, seg: 2 });
    m.tube([[-0.14, 0.72, 0.8], [-0.14, 0.86, 1.0], [0.14, 0.86, 1.0], [0.14, 0.72, 0.8]], 0.014, CHROME, { kind: K.metal, n: 6 });
  },
  trail(m) {
    m.side([[-0.32, 0.86], [-0.38, 0.96], [0.1, 0.86], [0.12, 0.62], [-0.1, 0.56]], 0.24, '#ffffff', { kind: K.paint, bevel: 0.06 });
    m.both((s) => m.side([[-0.5, 0.92], [-0.3, 0.62], [-0.05, 0.62], [-0.2, 0.92]], 0.03, '#ffffff', { pos: [s * 0.15, 0, 0], rot: [0, s * 0.14, 0], kind: K.paint, bevel: 0.01 }));
    m.side([[-0.04, 0.78], [0, 0.86], [0.75, 0.88], [0.8, 0.8], [0.3, 0.74]], 0.22, '#1c1c1f', { bevel: 0.05 });
    m.side([[0.55, 0.78], [0.6, 0.86], [1.05, 0.96], [1.05, 0.93], [0.7, 0.76]], 0.2, '#ffffff', { kind: K.paint, bevel: 0.02 });
    m.tube([[0, 0.9, -0.36], [0, 0.5, -0.3], [0, 0.3, 0.0], [0, 0.55, 0.35], [0, 0.78, 0.7]], 0.035, '#3a3d42');
    m.box(0.22, 0.3, 0.32, '#8d949a', { pos: [0, 0.46, -0.02], kind: K.metal, r: 0.06 });
  },
};

export const FRONTS = {
  bebek(m) {
    m.box(0.3, 0.16, 0.2, '#ffffff', { pos: [0, 0.99, -0.45], kind: K.paint, r: 0.06, seg: 2 });
    m.box(0.17, 0.13, 0.08, '#fff6dd', { pos: [0, 0.98, -0.55], kind: K.head, r: 0.04, seg: 2 });
    m.side([[-0.92, 0.5], [-0.72, 0.63], [-0.46, 0.58], [-0.4, 0.46], [-0.5, 0.5], [-0.72, 0.58]], 0.15, '#ffffff', { kind: K.paint, bevel: 0.02 });
  },
  matik(m) {
    m.box(0.26, 0.13, 0.2, '#ffffff', { pos: [0, 1.02, -0.44], kind: K.paint, r: 0.05, seg: 2 });
    m.box(0.3, 0.12, 0.08, '#fff6dd', { pos: [0, 0.82, -0.62], kind: K.head, r: 0.05, seg: 2 });
    m.side([[-0.98, 0.42], [-0.76, 0.62], [-0.48, 0.6], [-0.42, 0.44], [-0.6, 0.54], [-0.78, 0.56]], 0.17, '#ffffff', { kind: K.paint, bevel: 0.03 });
  },
  klasik(m) {
    m.box(0.24, 0.14, 0.2, '#ffffff', { pos: [0, 1.02, -0.45], kind: K.paint, r: 0.06, seg: 2 });
    m.cyl(0.085, 0.09, '#fff6dd', { pos: [0, 1.03, -0.56], rot: [Math.PI / 2, 0, 0], kind: K.head, n: 16 });
    m.cyl(0.1, 0.07, CHROME, { pos: [0, 1.03, -0.53], rot: [Math.PI / 2, 0, 0], kind: K.metal, n: 16 });
    m.sph(0.33, '#ffffff', { pos: [0, 0.36, -0.66], scale: [0.42, 1, 1.08], sweep: 1.45, kind: K.paint, n: 18 });
  },
  trail(m) {
    m.side([[-0.62, 0.86], [-0.6, 1.08], [-0.5, 1.12], [-0.48, 0.84]], 0.2, '#ffffff', { kind: K.paint, bevel: 0.03 });
    m.box(0.14, 0.12, 0.05, '#fff6dd', { pos: [0, 0.97, -0.63], kind: K.head, r: 0.03 });
    m.side([[-1.05, 0.68], [-0.6, 0.76], [-0.36, 0.72], [-0.36, 0.69], [-0.6, 0.72]], 0.15, '#ffffff', { kind: K.paint, bevel: 0.01 });
  },
};

function fork(m) {
  m.both((s) => {
    m.limb([s * 0.08, 0.29, FRONT], [s * 0.08, 0.86, -0.44], 0.024, '#aeb4b8', { kind: K.metal, n: 7 });
    m.tube([[0, 0.98, -0.42], [s * 0.14, 1.03, -0.42], [s * 0.35, 1.02, -0.36]], 0.014, '#5d6368', { kind: K.metal, n: 6 });
    m.limb([s * 0.25, 1.025, -0.385], [s * 0.36, 1.02, -0.36], 0.024, '#17181a', { n: 7 });
    m.tube([[s * 0.2, 1.03, -0.4], [s * 0.24, 1.15, -0.44], [s * 0.28, 1.2, -0.44]], 0.008, '#17181a', { n: 5 });
    m.box(0.12, 0.08, 0.025, '#17181a', { pos: [s * 0.31, 1.22, -0.44], r: 0.012, seg: 2 });
    m.box(0.1, 0.062, 0.01, '#a9c4d4', { pos: [s * 0.31, 1.22, -0.424], r: 0.004, kind: K.metal });
    m.sph(0.03, '#ffab2e', { pos: [s * 0.2, 0.94, -0.5], n: 8, rows: 6, kind: s < 0 ? K.left : K.right });
  });
}

function rear(m) {
  m.both((s) => {
    m.limb([s * 0.1, 0.32, 0.1], [s * 0.1, 0.29, REAR], 0.025, '#3a3d42', { n: 6 });
    m.limb([s * 0.13, 0.34, 0.55], [s * 0.13, 0.66, 0.46], 0.022, '#d8453a', { n: 6 });
    m.limb([s * 0.1, 0.33, 0.02], [s * 0.26, 0.33, 0.02], 0.018, '#17181a', { n: 5 });
    m.sph(0.032, '#ffab2e', { pos: [s * 0.16, 0.7, 0.9], n: 8, rows: 6, kind: s < 0 ? K.left : K.right });
  });
  m.limb([0.15, 0.3, 0.2], [0.16, 0.38, 0.82], 0.045, '#b8bec2', { kind: K.metal, r2: 0.055 });
  m.side([[0.5, 0.62], [0.72, 0.66], [0.98, 0.42], [0.94, 0.4], [0.7, 0.6]], 0.14, '#1c1c1f', { bevel: 0.01 });
  m.box(0.18, 0.09, 0.07, '#c3150f', { pos: [0, 0.75, 0.93], kind: K.tail, r: 0.03 });
  m.print(0.2, 0.09, 'plat1', { pos: [0, 0.6, 0.98], rot: [-0.2, 0, 0] });
}

export function playerBikes() {
  return Object.keys(STYLES).flatMap((s) => {
    const body = new Model('motor_' + s, { edge: 0.4, reach: 0.5 });
    STYLES[s](body);
    rear(body);
    const front = new Model('setang_' + s, { edge: 0.4, reach: 0.4, ground: false });
    front.at(STEER.map((v) => -v), null, () => {
      FRONTS[s](front);
      fork(front);
      front.cyl(0.055, 0.03, '#17181a', { pos: [0, 1.075, -0.42], rot: [0.35, 0, 0], n: 16 });
      front.add(new (front.disc())(0.05, 20), '#ffffff', { pos: [0, 1.0925, -0.414], rot: [-Math.PI / 2 + 0.35, 0, 0], region: 'speedo', flat: true });
    });
    return [body, front];
  });
}

// arms: false leaves them for the separate front model.
export function person(m, { shirt = '#ffffff', trousers = '#31425e', skin = '#a87148', shoes = '#ece8e0', arms = true, legs = true, kind = K.cloth, poncho = false, print }) {
  if (legs) m.both((s) => {
    m.limb([s * 0.1, 0.86, 0.22], [s * 0.19, 0.76, -0.18], 0.085, trousers, { r2: 0.07 });
    m.limb([s * 0.19, 0.76, -0.18], [s * 0.2, 0.42, 0.02], 0.068, trousers, { r2: 0.055 });
    m.box(0.1, 0.09, 0.26, shoes, { pos: [s * 0.21, 0.36, -0.03], r: 0.035, seg: 2 });
  });
  m.limb([0, 0.92, 0.22], [0, 1.28, 0.1], 0.155, shirt, { kind, r2: 0.175, n: 14, region: print });
  m.limb([-0.13, 1.31, 0.08], [0.13, 1.31, 0.08], 0.085, shirt, { kind, region: print });
  m.limb([0, 1.38, 0.07], [0, 1.46, 0.05], 0.055, skin);
  if (arms) limbs(m, { shirt, skin, kind });
  if (poncho) m.side([[-0.34, 1.0], [-0.02, 1.4], [0.14, 1.42], [0.62, 0.62], [0.5, 0.56], [0.1, 0.7], [-0.3, 0.9]], 0.66, shirt, { kind, bevel: 0.05, warp: (v) => { v.x *= 0.42 + 0.7 * Math.max(0, Math.min(1, (1.42 - v.y) / 0.7)); }, part: P.none });
}

export function limbs(m, { shirt, skin, kind = K.cloth, glove, print }) {
  m.both((s) => {
    m.limb([s * 0.2, 1.3, 0.07], [s * 0.3, 1.12, -0.12], 0.062, shirt, { kind, r2: 0.052, region: print });
    m.limb([s * 0.3, 1.12, -0.12], [s * 0.3, 1.05, -0.33], 0.048, shirt, { kind, r2: 0.04, region: print });
    m.sph(0.052, glove || skin, { pos: [s * 0.3, 1.045, -0.375], scale: [1.05, 0.95, 1.15], n: 10, rows: 8 });
  });
}

export const HELMETS = {
  polos(m) {
    m.sph(0.19, '#ffffff', { pos: [0, 0.02, 0.01], scale: [1, 1.03, 1.1], sweep: 1.95, kind: K.paint, n: 20, rows: 12 });
    m.sph(0.175, '#28343c', { pos: [0, -0.01, -0.045], scale: [1, 1, 1], kind: K.glass, n: 18, rows: 10 });
    m.box(0.3, 0.02, 0.1, '#1c1c1f', { pos: [0, 0.09, -0.2], rot: [0.25, 0, 0], r: 0.008 });
  },
  retro(m) {
    m.sph(0.19, '#ffffff', { pos: [0, 0.03, 0.02], scale: [1, 1, 1.05], sweep: 1.75, kind: K.paint, n: 20, rows: 12 });
    m.sph(0.15, '#a87148', { pos: [0, -0.03, -0.03], n: 14 });
    m.add(new (m.ring())(0.186, 0.02, 6, 22), '#6d3a22', { pos: [0, 0.03, 0.02], rot: [Math.PI / 2 - 0.12, 0, 0] });
    m.both((s) => { m.cyl(0.058, 0.05, '#c9a15a', { pos: [s * 0.068, 0.05, -0.18], rot: [Math.PI / 2, 0, 0], kind: K.metal, n: 14 }); m.cyl(0.045, 0.054, '#2f4b57', { pos: [s * 0.068, 0.05, -0.182], rot: [Math.PI / 2, 0, 0], kind: K.glass, n: 14 }); });
  },
  penuh(m) {
    m.sph(0.2, '#ffffff', { pos: [0, 0, 0], scale: [0.98, 1.08, 1.14], sweep: 2.5, kind: K.paint, n: 20, rows: 14 });
    m.box(0.29, 0.12, 0.12, '#17212a', { pos: [0, 0.03, -0.16], r: 0.05, seg: 2, kind: K.glass });
    m.box(0.2, 0.05, 0.08, '#1c1c1f', { pos: [0, -0.12, -0.17], r: 0.02 });
  },
  jago(m) {
    HELMETS.polos(m);
    for (let i = 0; i < 4; i++) m.sph(0.06, '#d8281f', { pos: [0, 0.22 - i * i * 0.012, -0.1 + i * 0.075], scale: [0.45, 1.25 - i * 0.1, 0.8], n: 10, rows: 8 });
    m.lathe([[0.04, 0], [0.028, 0.05], [0, 0.12]], '#f2a51f', { pos: [0, -0.02, -0.2], rot: [-Math.PI / 2, 0, 0], n: 8 });
    m.both((s) => { m.sph(0.035, '#ffffff', { pos: [s * 0.105, 0.12, -0.155], n: 10, rows: 8 }); m.sph(0.018, '#17130f', { pos: [s * 0.112, 0.122, -0.185], n: 8, rows: 6 }); });
  },
  semangka(m) {
    m.sph(0.2, '#e2413a', { pos: [0, 0.0, 0], scale: [1, 0.35, 1.08], n: 18 });
    m.sph(0.195, '#2f8f3a', { pos: [0, 0.03, 0.01], scale: [1, 1, 1.08], sweep: 1.7, n: 20, rows: 12 });
    for (let i = 0; i < 7; i++) { const a = (i * Math.PI * 2) / 7; const p = []; for (let k = 0; k < 6; k++) { const t = 0.15 + k * 0.28; p.push([Math.sin(a + (k % 2) * 0.09) * Math.sin(t) * 0.197, 0.03 + Math.cos(t) * 0.197, 0.01 + Math.cos(a + (k % 2) * 0.09) * Math.sin(t) * 0.212]); } m.tube(p, 0.011, '#17502a', { n: 5 }); }
    m.sph(0.17, '#28343c', { pos: [0, -0.02, -0.045], kind: K.glass, n: 18, rows: 10 });
  },
  caping(m) {
    m.sph(0.18, '#d8453a', { pos: [0, 0.01, 0.01], scale: [1, 1, 1.05], sweep: 1.95, kind: K.paint, n: 18 });
    m.sph(0.168, '#28343c', { pos: [0, -0.01, -0.04], kind: K.glass, n: 18, rows: 10 });
    m.lathe([[0.4, 0.05], [0.41, 0.06], [0.2, 0.19], [0, 0.31]], '#dcb672', { pos: [0, 0.02, 0.01], n: 24 });
    for (let i = 1; i < 4; i++) m.add(new (m.ring())(0.1 * i + 0.02, 0.006, 4, 24), '#a97a3c', { pos: [0, 0.335 - i * 0.062, 0.01], rot: [Math.PI / 2, 0, 0] });
  },
};

export function riders() {
  const out = [];
  for (const wet of [false, true]) {
    const m = new Model(wet ? 'rider_ponco' : 'rider', { edge: 0.3, reach: 0.4, ground: false });
    person(m, { arms: false, poncho: wet, print: wet ? undefined : 'batik' });
    out.push(m);
    const a = new Model(wet ? 'lengan_ponco' : 'lengan', { edge: 0.3, reach: 0.3, ground: false });
    limbs(a, { shirt: '#ffffff', skin: '#a87148', glove: '#2b2320', print: wet ? undefined : 'batik' });
    out.push(a);
  }
  for (const [name, make] of Object.entries(HELMETS)) {
    const m = new Model('helm_' + name, { edge: 0.4, reach: 0.25, ground: false });
    make(m);
    out.push(m);
  }
  return out;
}

export function npcBikes() {
  const base = (name, style) => {
    const m = new Model(name, { edge: 0.9, reach: 0.7, low: 0.5 });
    STYLES[style](m);
    FRONTS[style](m);
    fork(m);
    rear(m);
    staticWheel(m, FRONT);
    staticWheel(m, REAR);
    return m;
  };
  const head = (m, z = 0.03, y = 1.6, color = '#ffffff') => m.at([0, y, z], null, () => {
    m.sph(0.18, color, { pos: [0, 0.02, 0.01], scale: [1, 1.03, 1.08], sweep: 1.95, kind: color === '#ffffff' ? K.cloth : K.paint, n: 14, rows: 8 });
    m.sph(0.166, '#28343c', { pos: [0, -0.01, -0.04], kind: K.glass, n: 12, rows: 8 });
  });
  const solo = base('npc_matik', 'matik');
  person(solo, { trousers: '#3b3f4a' });
  head(solo);
  solo.box(0.2, 0.3, 0.14, '#33506b', { pos: [0, 1.14, 0.36], rot: [-0.3, 0, 0], r: 0.05, seg: 2 });

  const two = base('npc_bonceng', 'bebek');
  person(two, { trousers: '#2c2f36' });
  head(two);
  two.at([0, 0.06, 0.42], null, () => { person(two, { shirt: '#f2dfb8', trousers: '#7d4a63', arms: false, kind: K.matte }); two.both((s) => two.limb([s * 0.2, 1.28, 0.05], [s * 0.19, 1.08, -0.2], 0.05, '#f2dfb8')); });
  head(two, 0.45, 1.66, '#e8b32a');

  // Crackers for sale, stacked higher than the rider.
  const snack = base('npc_kerupuk', 'bebek');
  person(snack, { trousers: '#4a3a2c' });
  head(snack);
  snack.both((s) => {
    snack.box(0.4, 0.95, 0.62, '#f3dfa8', { pos: [s * 0.36, 0.98, 0.66], r: 0.09, seg: 2 });
    for (let i = 0; i < 3; i++) snack.box(0.41, 0.03, 0.63, '#d9573f', { pos: [s * 0.36, 0.7 + i * 0.3, 0.66], r: 0.01 });
  });
  snack.box(0.95, 0.5, 0.5, '#f7e9c2', { pos: [0, 1.7, 0.68], r: 0.1, seg: 2 });
  return [solo, two, snack];
}

export function door() {
  const m = new Model('pintu', { edge: 0.6, ground: false, reach: 0.4 });
  // Hinge at the origin, swings back along +z.
  m.side([[0, -0.3], [0, 0.3], [0.9, 0.3], [0.95, -0.25], [0.85, -0.35], [0.1, -0.35]], 0.07, '#ffffff', { kind: K.paint, bevel: 0.02 });
  m.side([[0.05, 0.3], [0.35, 0.86], [0.9, 0.86], [0.9, 0.3]], 0.04, GLASS, { kind: K.glass, bevel: 0.01 });
  m.side([[0.02, 0.28], [0.32, 0.9], [0.95, 0.9], [0.95, 0.28], [0.88, 0.28], [0.88, 0.83], [0.37, 0.83], [0.1, 0.28]], 0.06, '#ffffff', { kind: K.paint, bevel: 0.01 });
  return m;
}

export function train() {
  const m = new Model('kereta', { edge: 3, reach: 2, ground: false });
  // Runs along x so it can cross the road.
  m.at([0, 0, 0], [0, Math.PI / 2, 0], () => {
    m.box(2.9, 2.6, 19, '#e9ecef', { pos: [0, 2.35, 0], r: 0.25, seg: 2, kind: K.metal });
    m.both((s) => {
      m.box(0.04, 0.8, 17.6, GLASS, { pos: [s * 1.45, 2.75, 0], kind: K.glass, r: 0 });
      m.box(0.05, 0.75, 18.6, '#d3372b', { pos: [s * 1.45, 1.75, 0], r: 0 });
      m.box(0.055, 0.16, 18.6, '#ffcf2e', { pos: [s * 1.45, 2.22, 0], r: 0 });
      for (let i = 0; i < 4; i++) m.box(0.06, 1.9, 1.3, '#c9ced2', { pos: [s * 1.45, 2.15, -7 + i * 4.66], r: 0.02, kind: K.metal });
    });
    m.box(2.4, 0.6, 18, '#2a2c30', { pos: [0, 0.75, 0], r: 0.05 });
    for (const z of [-7, -5, 5, 7]) m.both((s) => m.cyl(0.42, 0.14, '#3a3d42', { pos: [s * 0.8, 0.42, z], rot: [0, 0, Math.PI / 2], n: 14 }));
    m.box(1.4, 0.35, 5, '#aeb4b8', { pos: [0, 3.8, 0], r: 0.08 });
  });
  return m;
}
