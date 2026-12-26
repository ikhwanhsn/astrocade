// Every model in the game, built from primitives. All drawn for this game.
import { Kit, ball, rod, cone, pill, ring, spin, tube, box, slab, hex } from './kit.js';

const SNOW = 0xf4f7ff; const RED = 0xd3202b; const GOLD = 0xf3b43c; const WOOD = 0x7a4a30; const COAL = 0x1d1a26;
const LIGHTS = [0xff4a4a, 0xffc53a, 0x4fe07a, 0x4aa8ff, 0xff7be0];
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

export function house(kind) {
  const k = new Kit();
  const w = 2.05; const d = 1.75; const h = kind === 1 ? 1.65 : 1.3; const peak = kind === 2 ? 1.0 : 1.25;
  // Walls take the instance tint and darken towards the ground.
  k.add(box(w, h, d, 0.06), (x, y) => lerp([0.62, 0.55, 0.62], [1, 1, 1], Math.min(1, y / 1.1)), { at: [0, h / 2, 0], tint: 1 });
  for (const s of [1, -1]) k.add(slab([[-w / 2, 0], [0, peak * 0.985], [w / 2, 0], [0, -0.01]], 0.06, 0.02, 1), 0xffffff, { at: [0, h - 0.03, (s * d) / 2 - s * 0.05], tint: 1 });
  const slope = Math.atan2(peak, w / 2); const run = Math.hypot(peak, w / 2) + 0.38;
  for (const s of [1, -1]) {
    const mid = [s * (w / 4 + 0.06), h + peak / 2 - 0.02, 0];
    k.add(box(run, 0.1, d + 0.42, 0.04), 0x8e3a3c, { at: mid, turn: [0, 0, -s * slope] });
    k.add(box(run + 0.03, 0.2, d + 0.5, 0.09), (x, y) => lerp([0.72, 0.79, 0.98], [0.98, 0.99, 1], Math.min(1, (y - h + 0.4) / 0.9)), { at: [mid[0] + s * 0.07, mid[1] + 0.12, 0], turn: [0, 0, -s * slope] });
    // Drips of snow and a string of bulbs along the front edge.
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5; const x = s * (0.08 + t * (w / 2 + 0.18)); const y = h + peak - (t * (w / 2 + 0.18) + 0.08) * (peak / (w / 2));
      k.add(ball(6, 4), SNOW, { at: [x, y + 0.03, d / 2 + 0.24], size: [0.13, 0.1 + 0.06 * (i % 2), 0.07] });
      k.add(ball(5, 4), LIGHTS[(i + (s > 0 ? 2 : 0)) % 5], { at: [x, y - 0.12, d / 2 + 0.25], size: 0.075, glow: 2 });
    }
  }
  const pane = (x, y, z, a, b, face = 0) => {
    k.add(box(face ? 0.06 : a + 0.14, b + 0.14, face ? a + 0.14 : 0.06, 0.02), 0xfff1de, { at: [x, y, z] });
    k.add(box(face ? 0.07 : a, b, face ? a : 0.07, 0.01), 0xffb347, { at: [x + (face ? face * 0.02 : 0), y, z + (face ? 0 : 0.02)], glow: 1 });
    k.add(box(face ? 0.09 : 0.04, b, face ? 0.04 : 0.09, 0.01), 0xfff1de, { at: [x + (face ? face * 0.02 : 0), y, z + (face ? 0 : 0.02)] });
    k.add(box(face ? 0.16 : a + 0.22, 0.09, face ? a + 0.22 : 0.16, 0.03), SNOW, { at: [x + face * 0.05, y - b / 2 - 0.09, z + (face ? 0 : 0.05)] });
  };
  pane(-0.6, 0.78, d / 2, 0.36, 0.42); pane(0.62, 0.78, d / 2, 0.36, 0.42);
  if (kind === 1) { pane(0, 1.62, d / 2, 0.44, 0.44); } else { k.add(rod(0.2, 0.2, 0.06, 14), 0xfff1de, { at: [0, h + 0.36, d / 2 + 0.02], turn: [Math.PI / 2, 0, 0] }); k.add(rod(0.15, 0.15, 0.08, 14), 0xffb347, { at: [0, h + 0.36, d / 2 + 0.03], turn: [Math.PI / 2, 0, 0], glow: 1 }); }
  for (const s of [1, -1]) pane((s * w) / 2, 0.78, 0, 0.5, 0.42, s);
  k.add(box(0.46, 0.8, 0.08, 0.03), 0x9b2f33, { at: [0, 0.42, d / 2 + 0.01] });
  k.add(ring(0.13, 0.05, 6, 12), 0x2f8a4d, { at: [0, 0.56, d / 2 + 0.08] }); k.add(ball(6, 4), RED, { at: [0, 0.44, d / 2 + 0.11], size: 0.05 });
  k.add(box(0.4, 0.95, 0.4, 0.04), 0xa8584c, { at: [-0.55, h + peak * 0.72, -0.35] }); k.add(box(0.52, 0.16, 0.52, 0.07), SNOW, { at: [-0.55, h + peak * 0.72 + 0.52, -0.35] });
  k.add(ball(16, 6), (x, y) => lerp([0.66, 0.73, 0.95], [0.93, 0.95, 1], Math.min(1, Math.max(0, y) * 4)), { at: [0, -0.02, 0.05], size: [1.55, 0.2, 1.4] });
  return k.done();
}

// Bands and a bow laid over a wrapped house.
export function wrapper() {
  const k = new Kit(); const w = 2.05; const h = 1.3; const peak = 1.25; const d = 1.75;
  const slope = Math.atan2(peak, w / 2); const run = Math.hypot(peak, w / 2) + 0.42;
  for (const s of [1, -1]) k.add(box(run, 0.07, 0.34, 0.03), 0xffffff, { at: [s * (w / 4 + 0.13), h + peak / 2 + 0.23, 0.12], turn: [0, 0, -s * slope], tint: 1 });
  k.add(box(0.34, 0.07, d + 0.56, 0.03), 0xffffff, { at: [0, h + peak + 0.31, 0], tint: 1 });
  bow(k, [0, h + peak + 0.34, 0.12], 1);
  return k.done();
}

function bow(k, at, s, paint = 0xffffff, tint = 1) {
  const deep = typeof paint === 'number' ? hex(paint).map((c) => c * 0.72) : paint;
  for (const a of [1, -1]) {
    k.add(ring(0.27, 0.105, 7, 14), paint, { at: [at[0] + a * 0.36 * s, at[1] + 0.24 * s, at[2]], turn: [0.2, a * 0.35, a * 0.45], size: [s * 1.25, s * 0.85, s * 1.5], tint });
    k.add(box(0.2, 0.62, 0.05, 0.02), () => deep, { at: [at[0] + a * 0.3 * s, at[1] - 0.08 * s, at[2] + 0.3 * s], turn: [-0.75, 0, a * 0.55], size: s, tint });
  }
  k.add(ball(10, 8), paint, { at: [at[0], at[1] + 0.15 * s, at[2]], size: [0.19 * s, 0.16 * s, 0.2 * s], tint });
}

export function gift() {
  const k = new Kit();
  k.add(box(1, 0.9, 1, 0.07), 0xffffff, { at: [0, 0.45, 0], tint: 1 }); k.add(box(1.12, 0.24, 1.12, 0.06), 0xffffff, { at: [0, 0.9, 0], tint: 1 });
  k.add(box(0.24, 1.0, 1.05, 0.02), GOLD, { at: [0, 0.46, 0] }); k.add(box(1.05, 1.0, 0.24, 0.02), GOLD, { at: [0, 0.46, 0] });
  k.add(box(0.25, 0.27, 1.16, 0.02), GOLD, { at: [0, 0.9, 0] }); k.add(box(1.16, 0.27, 0.25, 0.02), GOLD, { at: [0, 0.9, 0] });
  bow(k, [0, 1.02, 0], 0.8, GOLD, 0);
  return k.done();
}

export function pine(fine) {
  const k = new Kit(); const seg = fine ? 12 : 9; const tiers = fine ? 4 : 3;
  k.add(rod(0.13, 0.17, 0.5, 7), WOOD, { at: [0, 0.2, 0] });
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1); const r = 0.98 - t * 0.56; const y = 0.36 + t * 1.32; const h = 0.9 - t * 0.12;
    const g = spin([[0.02, 0.04], [r * 0.8, 0.0], [r, -0.05], [r * 0.93, 0.08], [r * 0.45, h * 0.52], [0, h]], seg);
    k.add(g, (x, yy, z, n) => { const f = Math.hypot(x, z) / r; const top = Math.max(0, n[1]); const s = top > 0.12 ? Math.max(0, Math.min(1, (yy - y - h * (0.2 + 0.13 * Math.sin(Math.atan2(z, x) * 5 + i * 2))) * 7)) : 0; return lerp(lerp([0.05, 0.22, 0.24], [0.1, 0.43, 0.35], f), [0.95, 0.97, 1], s); }, { at: [0, y, 0] });
    if (fine && i < 3) for (let j = 0; j < 7 - i; j++) { const a = (j / (7 - i)) * 6.283 + i; k.add(ball(5, 3), LIGHTS[(j + i * 2) % 5], { at: [Math.cos(a) * r * 0.97, y + 0.0, Math.sin(a) * r * 0.97], size: 0.085, glow: 2 }); }
  }
  if (fine) star(k, [0, 2.72, 0], 0.27, 1.5);
  return k.done();
}

function star(k, at, s, glow) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + Math.PI / 2; const r = i % 2 ? 0.46 : 1; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const g = slab([pts[0], ...pts.slice(1)], 0.25, 0.08, 1);
  k.add(g, 0xffd34d, { at, size: s, glow });
}
export function bigStar() { const k = new Kit(); star(k, [0, 1.1, 0], 0.85, 3); return k.done(); }

export function grump() {
  const k = new Kit(); const ice = (x, y) => lerp([0.5, 0.56, 0.86], [0.86, 0.9, 1], Math.min(1, y / 1.3));
  k.add(ball(16, 12), ice, { at: [0, 0.5, 0], size: [0.62, 0.56, 0.6] }); k.add(ball(16, 12), ice, { at: [0, 1.22, 0.02], size: [0.47, 0.44, 0.45] });
  k.add(ring(0.36, 0.1, 6, 16), 0x7d3bd0, { at: [0, 0.93, 0.02], turn: [Math.PI / 2, 0, 0] }); k.add(box(0.16, 0.46, 0.07, 0.03), 0x6a2fb8, { at: [0.2, 0.72, 0.5], turn: [-0.2, 0, 0.12] });
  for (const s of [1, -1]) {
    k.add(ball(8, 7), 0xffffff, { at: [s * 0.17, 1.3, 0.37], size: [0.125, 0.14, 0.09] }); k.add(ball(7, 6), COAL, { at: [s * 0.15, 1.28, 0.45], size: [0.06, 0.07, 0.04] });
    k.add(box(0.3, 0.09, 0.09, 0.03), 0x2c2350, { at: [s * 0.17, 1.44, 0.42], turn: [0.1, 0, s * 0.5] });
    k.add(tube([[s * 0.45, 0.75, 0.05], [s * 0.72, 0.78, 0.25], [s * 0.62, 0.85, 0.52]], 0.05, 6, 5), 0x5a3a30);
  }
  k.add(cone(0.085, 0.42, 8), 0xff8a2a, { at: [0, 1.17, 0.6], turn: [Math.PI / 2, 0, 0] });
  k.add(ring(0.14, 0.028, 5, 10, Math.PI), COAL, { at: [0, 0.98, 0.42], turn: [-0.2, 0, 0] });
  // Battered bucket hat.
  k.add(rod(0.3, 0.24, 0.34, 12), 0x4b4f7a, { at: [0.04, 1.72, -0.02], turn: [0, 0, -0.18] }); k.add(ring(0.3, 0.035, 5, 14), 0x7277a8, { at: [0.07, 1.88, -0.02], turn: [Math.PI / 2, 0.18, 0] });
  // The big scissors, held out in front.
  for (const s of [1, -1]) {
    k.add(slab([[0, 0], [0.09, 0.3], [0.03, 0.95], [-0.05, 0.4]], 0.04, 0.02, 4), 0xdfe8f5, { at: [s * 0.03, 0.86, 0.62], turn: [Math.PI / 2 - 0.25, 0, s * -0.36], size: [s, 1, 1] });
    k.add(ring(0.15, 0.05, 6, 12), 0xff6a2a, { at: [s * 0.17, 0.84, 0.46], turn: [Math.PI / 2 - 0.25, 0, 0] });
  }
  return k.done();
}

export function roller() {
  const k = new Kit(); const ice = (x, y) => lerp([0.52, 0.58, 0.88], [0.9, 0.94, 1], Math.min(1, y / 1.2));
  k.add(ball(18, 14), ice, { at: [0, 0.72, 0], size: 0.74 });
  for (const s of [1, -1]) {
    k.add(ball(8, 7), 0xffffff, { at: [s * 0.25, 0.92, 0.6], size: [0.17, 0.18, 0.12] }); k.add(ball(7, 6), COAL, { at: [s * 0.21, 0.9, 0.71], size: [0.075, 0.085, 0.05] });
    k.add(box(0.42, 0.12, 0.12, 0.04), 0x7a1f33, { at: [s * 0.25, 1.1, 0.64], turn: [-0.2, 0, s * 0.5] });
    k.add(cone(0.14, 0.46, 8), 0xffe0a8, { at: [s * 0.52, 1.36, 0], turn: [0, 0, -s * 0.6] });
  }
  k.add(box(0.5, 0.16, 0.08, 0.05), COAL, { at: [0, 0.52, 0.68], turn: [0.3, 0, 0] });
  for (const x of [-0.15, 0, 0.15]) k.add(box(0.09, 0.1, 0.05, 0.02), 0xffffff, { at: [x, 0.55, 0.73], turn: [0.3, 0, 0] });
  k.add(ring(0.745, 0.06, 6, 24), 0xc22f45, { at: [0, 0.72, 0], turn: [Math.PI / 2 - 0.15, 0, 0] });
  return k.done();
}

export function deer() {
  const k = new Kit(); const fur = (x, y, z, n) => lerp([0.45, 0.25, 0.16], [0.72, 0.45, 0.28], Math.max(0, n[1] * 0.5 + 0.5)); const cream = 0xf6e2c4;
  k.add(pill(0.25, 0.62, 12), fur, { at: [0, 0.86, 0], turn: [Math.PI / 2, 0, 0], size: [1, 1, 1.05] });
  k.add(ball(10, 7), cream, { at: [0, 0.76, 0.02], size: [0.2, 0.18, 0.42] });
  k.add(pill(0.15, 0.38, 9), fur, { at: [0, 1.2, 0.5], turn: [0.55, 0, 0] }); k.add(ball(9, 7), cream, { at: [0, 1.02, 0.58], size: [0.14, 0.2, 0.14] });
  k.add(ball(12, 10), fur, { at: [0, 1.52, 0.68], size: [0.23, 0.22, 0.27] }); k.add(ball(10, 8), cream, { at: [0, 1.45, 0.9], size: [0.145, 0.12, 0.17] }); k.add(ball(7, 6), 0x33211f, { at: [0, 1.5, 1.06], size: 0.06 });
  for (const s of [1, -1]) {
    k.add(ball(7, 6), COAL, { at: [s * 0.18, 1.58, 0.82], size: [0.045, 0.06, 0.045] }); k.add(ball(5, 4), 0xffffff, { at: [s * 0.2, 1.605, 0.85], size: 0.018 });
    k.add(cone(0.08, 0.26, 7), fur, { at: [s * 0.27, 1.65, 0.6], turn: [0, 0, -s * 1.2] });
    const horn = 0xe9c58f;
    k.add(tube([[s * 0.09, 1.68, 0.6], [s * 0.24, 1.94, 0.5], [s * 0.42, 2.1, 0.5], [s * 0.42, 2.34, 0.56]], 0.04, 8, 5), horn); k.add(tube([[s * 0.24, 1.94, 0.5], [s * 0.22, 2.14, 0.62]], 0.034, 3, 5), horn); k.add(tube([[s * 0.4, 2.08, 0.5], [s * 0.58, 2.2, 0.55]], 0.032, 3, 5), horn);
    for (const f of [1, -1]) { const leg = s * f; k.add(pill(0.075, 0.38, 7), fur, { at: [s * 0.15, 0.5, f * 0.32], leg }); k.add(rod(0.075, 0.085, 0.14, 7), 0x3b2622, { at: [s * 0.15, 0.17, f * 0.32], leg }); }
  }
  k.add(ball(8, 6), 0xffffff, { at: [0, 1.0, -0.6], size: [0.1, 0.13, 0.1] });
  k.add(ring(0.27, 0.045, 6, 16), RED, { at: [0, 0.88, 0.26] }); k.add(ring(0.18, 0.05, 6, 14), RED, { at: [0, 1.12, 0.5], turn: [1.1, 0, 0] });
  k.add(ball(8, 6), GOLD, { at: [0, 0.97, 0.72], size: 0.085 }); k.add(box(0.4, 0.07, 0.36, 0.03), RED, { at: [0, 1.12, -0.05] }); k.add(box(0.42, 0.05, 0.06, 0.02), GOLD, { at: [0, 1.13, 0.12] });
  return k.done();
}

export function iceBlock() { const k = new Kit(); k.add(box(1.25, 1.7, 1.9, 0.16), 0xbfe9ff, { at: [0, 0.85, 0.1] }); return k.done(); }

export function sleigh() {
  const k = new Kit();
  const side = [[-1.0, 0.42], [-1.12, 0.95], [-1.05, 1.28], [-0.72, 1.12], [-0.3, 0.84], [0.25, 0.78], [0.66, 0.98], [0.95, 1.2], [1.12, 1.04], [1.0, 0.62], [0.7, 0.36], [0, 0.3], [-0.7, 0.32]];
  for (const s of [1, -1]) {
    k.add(slab(side, 0.07, 0.03, 4), 0xffffff, { at: [s * 0.62, 0, 0], turn: [0, -Math.PI / 2, 0], tint: 1 });
    k.add(tube(side.slice(1, 9).map(([x, y]) => [s * 0.62, y + 0.03, x]), 0.055, 30, 6), GOLD);
    k.add(tube([[s * 0.62, 0.6, -0.8], [s * 0.67, 0.72, -0.35], [s * 0.67, 0.5, 0.05], [s * 0.67, 0.7, 0.45], [s * 0.67, 0.86, 0.72]], 0.03, 18, 5), GOLD);
    k.add(tube([[s * 0.58, 0.1, -1.2], [s * 0.58, 0.07, -0.3], [s * 0.58, 0.07, 0.8], [s * 0.58, 0.2, 1.35], [s * 0.58, 0.52, 1.55], [s * 0.58, 0.72, 1.36], [s * 0.58, 0.58, 1.22]], 0.05, 30, 6), GOLD);
    for (const z of [-0.6, 0.55]) k.add(rod(0.035, 0.035, 0.34, 6), GOLD, { at: [s * 0.58, 0.22, z] });
  }
  k.add(box(1.2, 0.1, 1.9, 0.04), 0x7e1a22, { at: [0, 0.4, 0] }); k.add(box(1.24, 0.75, 0.1, 0.05), 0xffffff, { at: [0, 0.78, -1.02], turn: [-0.12, 0, 0], tint: 1 }); k.add(box(1.24, 0.5, 0.1, 0.05), 0xffffff, { at: [0, 0.74, 0.96], turn: [0.35, 0, 0], tint: 1 });
  k.add(box(1.1, 0.24, 0.5, 0.08), 0x5a2030, { at: [0, 0.62, 0.02] });
  // Sack and parcels.
  k.add(ball(14, 11), (x, y) => lerp([0.45, 0.24, 0.14], [0.79, 0.52, 0.3], Math.min(1, (y - 0.5) / 1.1)), { at: [0.05, 1.05, -0.62], size: [0.56, 0.62, 0.44] }); k.add(ring(0.2, 0.06, 6, 12), GOLD, { at: [0.05, 1.63, -0.62], turn: [Math.PI / 2, 0, 0] }); k.add(cone(0.26, 0.26, 10), 0xc4854e, { at: [0.05, 1.76, -0.62], turn: [Math.PI, 0, 0] });
  k.add(box(0.36, 0.36, 0.36, 0.04), 0x2f9e68, { at: [-0.42, 1.3, -0.72], turn: [0.2, 0.4, 0.25] }); k.add(box(0.1, 0.38, 0.38, 0.02), 0xfff1de, { at: [-0.42, 1.3, -0.72], turn: [0.2, 0.4, 0.25] });
  k.add(box(0.32, 0.3, 0.32, 0.04), 0x3f7de0, { at: [0.45, 1.32, -0.6], turn: [0.1, -0.3, -0.3] }); k.add(box(0.34, 0.08, 0.34, 0.02), GOLD, { at: [0.45, 1.32, -0.6], turn: [0.1, -0.3, -0.3] });
  // Santa: a round coat, big beard and a floppy hat.
  k.add(ball(16, 12), RED, { at: [0, 1.08, 0.08], size: [0.44, 0.47, 0.4] }); k.add(ring(0.41, 0.055, 6, 18), COAL, { at: [0, 0.98, 0.08], turn: [Math.PI / 2, 0, 0] }); k.add(box(0.16, 0.14, 0.06, 0.03), GOLD, { at: [0, 0.99, 0.49] });
  k.add(box(0.13, 0.42, 0.07, 0.04), 0xffffff, { at: [0, 1.22, 0.43], turn: [-0.3, 0, 0] });
  for (const s of [1, -1]) { k.add(tube([[s * 0.36, 1.32, 0.08], [s * 0.52, 1.14, 0.28], [s * 0.32, 1.1, 0.6]], 0.12, 8, 8), RED); k.add(ball(9, 7), 0xffffff, { at: [s * 0.35, 1.1, 0.55], size: [0.14, 0.13, 0.09] }); k.add(ball(8, 7), 0x2e6b45, { at: [s * 0.3, 1.1, 0.66], size: 0.11 }); }
  k.add(ball(14, 10), 0xffcfae, { at: [0, 1.68, 0.12], size: [0.28, 0.28, 0.27] }); k.add(ball(14, 10), 0xffffff, { at: [0, 1.52, 0.24], size: [0.29, 0.28, 0.22] }); k.add(ball(8, 6), 0xff9d86, { at: [0, 1.69, 0.41], size: 0.065 });
  for (const s of [1, -1]) { k.add(ball(6, 5), COAL, { at: [s * 0.1, 1.77, 0.37], size: 0.034 }); k.add(ball(8, 6), 0xffffff, { at: [s * 0.1, 1.62, 0.41], size: [0.12, 0.05, 0.06], turn: [0, 0, -s * 0.3] }); k.add(ball(6, 5), 0xffffff, { at: [s * 0.1, 1.85, 0.36], size: [0.07, 0.03, 0.04] }); }
  k.add(ring(0.25, 0.085, 7, 18), 0xffffff, { at: [0, 1.9, 0.09], turn: [Math.PI / 2 - 0.12, 0, 0] });
  k.add(tube([[0, 1.92, 0.08], [0, 2.12, 0.04], [0.06, 2.24, -0.1], [0.2, 2.2, -0.28]], 0.17, 10, 9), RED, {}); k.add(ball(9, 7), 0xffffff, { at: [0.24, 2.14, -0.36], size: 0.125 });
  k.add(ball(10, 7), RED, { at: [0, 2.02, 0.07], size: [0.25, 0.2, 0.25] });
  return k.done();
}

export function lamp() {
  const k = new Kit();
  k.add(tube([[0, 0, 0], [0, 1.5, 0], [0.05, 1.85, 0], [0.28, 1.98, 0], [0.45, 1.8, 0]], 0.09, 26, 8), (x, y) => (Math.floor((y + x * 1.2) * 4.2) % 2 ? [0.9, 0.13, 0.17] : [0.98, 0.97, 0.98])); k.add(ball(10, 5), SNOW, { size: [0.34, 0.13, 0.34] });
  k.add(ball(9, 7), 0xffc864, { at: [0.45, 1.58, 0], size: 0.14, glow: 3 });
  return k.done();
}
