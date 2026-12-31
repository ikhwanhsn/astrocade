// Code-drawn art for the 24 snacks, plus small drawing helpers shared with the scene.
export const TAU = Math.PI * 2;
export const INK = '#2b2233';

export function path(ctx, fn) { ctx.beginPath(); fn(ctx); }
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
export function paint(ctx, fill, lw, stroke) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke || INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export function circ(ctx, x, y, r, fill, lw, stroke) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); paint(ctx, fill, lw, stroke); }
export function ell(ctx, x, y, rx, ry, fill, lw, stroke) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); paint(ctx, fill, lw, stroke); }
export function poly(ctx, pts, fill, lw, stroke) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); paint(ctx, fill, lw, stroke); }
function line(ctx, x1, y1, x2, y2, lw, col) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = lw; ctx.strokeStyle = col || INK; ctx.lineCap = 'round'; ctx.stroke(); }

const GOLD = '#ffd23a';

function glazed(ctx, golden) { // pops a golden glow behind daily snacks
  if (!golden) return;
  const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 110);
  g.addColorStop(0, 'rgba(255,224,90,.95)'); g.addColorStop(1, 'rgba(255,214,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 110, 0, TAU); ctx.fill();
}

// Each snack is drawn in a ~150px box centred on (0,0) once the context is scaled.
const DRAW = {
  cookie(ctx) {
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); paint(ctx, '#c98a4b', 8);
    ctx.beginPath(); ctx.arc(-8, -8, 54, 3.5, 5.2); paint(ctx, '#d9a15f', 0);
    [[-22, -18, 9], [16, -24, 8], [24, 12, 9], [-8, 18, 10], [-30, 14, 7], [4, -2, 7]].forEach(([x, y, r]) => circ(ctx, x, y, r, '#4d2e1f', 3));
  },
  banana(ctx) {
    ctx.beginPath(); ctx.moveTo(-52, -10); ctx.quadraticCurveTo(-36, 52, 44, 42); ctx.quadraticCurveTo(60, 34, 56, 12); ctx.quadraticCurveTo(30, 30, 4, 16); ctx.quadraticCurveTo(-16, 2, -22, -22); ctx.closePath(); paint(ctx, '#ffe05a', 8);
    line(ctx, 50, 18, 62, 4, 9); line(ctx, -22, -20, -30, -36, 9);
    ctx.beginPath(); ctx.moveTo(-30, -6); ctx.quadraticCurveTo(-14, 28, 22, 32); paint(ctx, null, 4, '#d9ad2a');
  },
  sandwich(ctx) {
    poly(ctx, [[-60, 44], [58, 44], [30, -46], [-30, -46]], '#e8b56a', 8);
    poly(ctx, [[-52, 22], [50, 22], [44, 6], [-46, 6]], '#7bc950', 5);
    poly(ctx, [[-46, 8], [46, 8], [42, -6], [-42, -6]], '#e94f4f', 5);
    poly(ctx, [[-40, -4], [40, -4], [34, -16], [-34, -16]], '#ffd23a', 5);
    ctx.beginPath(); ctx.moveTo(-32, 38); ctx.lineTo(30, 38); paint(ctx, null, 4, '#c08b45');
  },
  bar(ctx) {
    rr(ctx, -58, -26, 116, 52, 10); paint(ctx, '#6b3d22', 8);
    [0, 1, 2].forEach((i) => line(ctx, -20 + i * 20, -22, -20 + i * 20, 22, 4, '#4a2915'));
    rr(ctx, -66, -26, 24, 52, 8); paint(ctx, '#e94f4f', 7);
    rr(ctx, 42, -26, 24, 52, 8); paint(ctx, '#e94f4f', 7);
    ctx.beginPath(); ctx.moveTo(-46, -14); ctx.lineTo(30, -14); paint(ctx, null, 4, '#8f5a34');
  },
  donut(ctx) {
    for (let i = 0; i < 4; i++) {
      const a = -0.6 + i * 0.95;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 44, Math.sin(a) * 44 + 18, 42, 0, TAU); paint(ctx, '#e0a55e', 7);
    }
    ctx.beginPath(); ctx.arc(0, -8, 58, 0, TAU); ctx.arc(0, -8, 20, 0, TAU, true); paint(ctx, '#f2b46b', 8);
    ctx.beginPath(); ctx.arc(0, -8, 56, 2.6, 5.6); ctx.arc(0, -8, 22, 5.4, 2.8, true); paint(ctx, '#ff7fb0', 0);
    ['#fff', '#5ad1ff', '#ffe05a', '#7bc950'].forEach((c, i) => {
      const a = 0.4 + i * 1.2; ctx.save(); ctx.translate(Math.cos(a) * 38, Math.sin(a) * 38 - 8); ctx.rotate(a); rr(ctx, -8, -3, 16, 6, 3); paint(ctx, c, 0); ctx.restore();
    });
  },
  bag(ctx) {
    poly(ctx, [[-42, -44], [42, -44], [52, 50], [-52, 50]], '#5ac86a', 8);
    poly(ctx, [[-42, -44], [-34, -56], [-24, -44], [-14, -56], [-4, -44], [6, -56], [16, -44], [26, -56], [36, -44]], '#ffd23a', 7);
    circ(ctx, 0, 8, 26, '#ffd23a', 6); circ(ctx, 0, 8, 12, '#ff9f3a', 3);
    line(ctx, -46, 40, 46, 40, 5, '#3f9c4c');
    ctx.save(); ctx.translate(20, -44); ctx.rotate(0.4); circ(ctx, 0, 0, 22, '#ffe38a', 7); ctx.restore();
  },
  cup(ctx) {
    poly(ctx, [[-44, -8], [44, -8], [32, 56], [-32, 56]], '#fff8e8', 8);
    poly(ctx, [[-40, 8], [40, 8], [36, 30], [-36, 30]], '#e94f4f', 5);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 4, -14 + i * 3); ctx.bezierCurveTo(-20, -30 - i * 3, 0, -2, 18 + i * 5, -18 - (i % 2) * 6); paint(ctx, null, 5, '#f5c84a'); }
    line(ctx, 30, -26, 56, -56, 7, '#c0c8d0'); line(ctx, 36, -30, 44, -20, 6, '#c0c8d0');
    ell(ctx, 0, -10, 46, 12, '#e94f4f', 7);
  },
  slice(ctx) {
    ctx.beginPath(); ctx.moveTo(-64, 30); ctx.arc(0, 30, 64, Math.PI, 0); ctx.closePath(); paint(ctx, '#ff5f6d', 8);
    ctx.beginPath(); ctx.arc(0, 30, 64, Math.PI, 0); paint(ctx, null, 13, '#4fb25e');
    ctx.beginPath(); ctx.arc(0, 30, 55, Math.PI, 0); paint(ctx, null, 5, '#e8f5c8');
    [[-28, 6], [-8, -4], [14, 4], [30, 12], [-4, 14]].forEach(([x, y]) => ell(ctx, x, y, 4, 7, '#2b2233', 0));
  },
  pizza(ctx) {
    circ(ctx, 0, 0, 62, '#e8a94a', 8); circ(ctx, 0, 0, 52, '#ffd23a', 5);
    [[-24, -20], [18, -26], [26, 12], [-14, 18], [0, -4], [-34, 6]].forEach(([x, y]) => circ(ctx, x, y, 11, '#d94a3a', 4));
    [[10, 30], [-30, -4], [8, -8]].forEach(([x, y]) => circ(ctx, x, y, 4, '#4fb25e', 2));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(44, -44); paint(ctx, null, 4, '#b9782a');
  },
  burger(ctx) {
    ctx.beginPath(); ctx.moveTo(-58, -14); ctx.quadraticCurveTo(0, -74, 58, -14); ctx.closePath(); paint(ctx, '#e8a94a', 8);
    [[-24, -30], [0, -38], [22, -28]].forEach(([x, y]) => ell(ctx, x, y + 8, 5, 3, '#fff3c4', 0));
    ctx.beginPath(); ctx.moveTo(-60, -8); for (let i = 0; i < 6; i++) ctx.quadraticCurveTo(-52 + i * 20, 8 + (i % 2) * 10, -42 + i * 20, -8); ctx.lineTo(60, -8); ctx.closePath(); paint(ctx, '#5fbf4a', 7);
    rr(ctx, -56, -6, 112, 26, 12); paint(ctx, '#7a4526', 8);
    poly(ctx, [[-50, 20], [48, 20], [28, 36], [-60, 36]], '#ffd23a', 6);
    ctx.beginPath(); ctx.moveTo(-52, 36); ctx.lineTo(52, 36); ctx.quadraticCurveTo(54, 64, 30, 58); ctx.lineTo(-30, 58); ctx.quadraticCurveTo(-54, 64, -52, 36); ctx.closePath(); paint(ctx, '#e8a94a', 8);
  },
  melon(ctx) {
    circ(ctx, 0, 0, 62, '#3f9c4c', 8);
    [[-34, -30, 0.5], [8, -40, 0.3], [40, -6, 0.2], [-44, 12, 0.4], [-8, 2, 0.3], [20, 28, 0.5], [-22, 40, 0.3]].forEach(([x, y, rot]) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, 8, 26, 0, 0, TAU); paint(ctx, '#2f7a3c', 4); ctx.restore();
    });
    ell(ctx, -24, -28, 16, 8, 'rgba(255,255,255,.35)', 0);
  },
  drumstick(ctx) {
    ctx.beginPath(); ctx.moveTo(-52, 4); ctx.bezierCurveTo(-58, -42, 4, -62, 34, -34); ctx.bezierCurveTo(62, -8, 46, 40, 10, 44); ctx.bezierCurveTo(-14, 48, -42, 34, -52, 4); ctx.closePath(); paint(ctx, '#c9743a', 8);
    ctx.beginPath(); ctx.moveTo(-20, -20); ctx.quadraticCurveTo(10, -36, 30, -18); paint(ctx, null, 6, '#e39a5e');
    line(ctx, 38, 32, 62, 56, 14, '#fff6e0'); line(ctx, 38, 32, 62, 56, 14, INK);
    circ(ctx, 62, 56, 13, '#fff6e0', 7); circ(ctx, 50, 62, 9, '#fff6e0', 6);
  },
  bowl(ctx) {
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 15, -16 + (i % 2) * 5, 40, 22, 0.1 * i, 0, TAU); paint(ctx, '#ffd980', 6, '#c98a3a'); }
    [[-22, -10], [16, -14], [34, -4]].forEach(([x, y]) => circ(ctx, x, y, 13, '#b9522e', 6));
    ctx.beginPath(); ctx.moveTo(-64, -2); ctx.lineTo(64, -2); ctx.quadraticCurveTo(58, 56, 0, 58); ctx.quadraticCurveTo(-58, 56, -64, -2); ctx.closePath(); paint(ctx, '#5aa8e8', 8);
    ctx.beginPath(); ctx.moveTo(-52, 16); ctx.lineTo(52, 16); paint(ctx, null, 5, '#fff');
    ctx.beginPath(); ctx.moveTo(40, -22); ctx.bezierCurveTo(60, -50, 20, -60, 26, -34); paint(ctx, null, 5, '#e8f0f5');
  },
  icecream(ctx) {
    poly(ctx, [[-50, -6], [50, -6], [38, 56], [-38, 56]], '#7fd6ff', 8);
    poly(ctx, [[-54, -12], [54, -12], [50, 4], [-50, 4]], '#fff', 8);
    circ(ctx, -22, -30, 26, '#ff8fb8', 7); circ(ctx, 18, -34, 26, '#ffe05a', 7); circ(ctx, 0, -62, 26, '#8fdc7a', 7);
    circ(ctx, 0, -86, 10, '#e94f4f', 6);
    line(ctx, -20, 24, 20, 24, 5, '#fff');
  },
  jelly(ctx) {
    ctx.beginPath(); ctx.moveTo(-60, 48); ctx.bezierCurveTo(-66, -14, -30, -52, 0, -58); ctx.bezierCurveTo(30, -52, 66, -14, 60, 48); ctx.closePath(); paint(ctx, '#ff6fb0', 8);
    ctx.beginPath(); ctx.moveTo(-34, -28); ctx.quadraticCurveTo(-20, -48, 0, -50); paint(ctx, null, 8, 'rgba(255,255,255,.7)');
    ell(ctx, 0, 46, 66, 14, '#ffd7ea', 7);
    [[-24, 18], [18, 8], [30, 28]].forEach(([x, y]) => circ(ctx, x, y, 7, 'rgba(255,255,255,.6)', 0));
  },
  cake(ctx) {
    rr(ctx, -62, -8, 124, 56, 14); paint(ctx, '#f7b6c8', 8);
    ctx.beginPath(); ctx.moveTo(-62, 8); for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-52 + i * 24, 26 + (i % 2) * 12, -38 + i * 24, 8); paint(ctx, '#fff5f0', 6);
    rr(ctx, -62, -40, 124, 38, 14); paint(ctx, '#8a5230', 8);
    ctx.beginPath(); ctx.moveTo(-60, -36); for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-48 + i * 24, -18 + (i % 2) * 10, -36 + i * 24, -36); ctx.lineTo(60, -40); ctx.lineTo(-60, -40); ctx.closePath(); paint(ctx, '#ff8fb8', 6);
    [-28, 0, 28].forEach((x, i) => { rr(ctx, x - 5, -62 - (i === 1 ? 8 : 0), 10, 26, 4); paint(ctx, i === 1 ? '#5ad1ff' : '#ffe05a', 5); circ(ctx, x, -70 - (i === 1 ? 8 : 0), 7, '#ffcf3a', 4); });
  },
  cheese(ctx) {
    poly(ctx, [[-62, -6], [24, -46], [60, -10], [60, 44], [-62, 44]], '#ffd23a', 8);
    ctx.beginPath(); ctx.moveTo(-62, -6); ctx.lineTo(24, -46); ctx.lineTo(60, -10); paint(ctx, null, 5, '#e0a92a');
    [[-36, 8], [-10, 26], [26, 6], [36, 28]].forEach(([x, y]) => circ(ctx, x, y, 10, '#e8b020', 4));
  },
  popcorn(ctx) {
    for (let i = 0; i < 6; i++) circ(ctx, -46 + i * 18, -24 - (i % 3) * 10, 18, '#fff6d8', 6);
    poly(ctx, [[-52, -12], [52, -12], [42, 58], [-42, 58]], '#e94f4f', 8);
    for (let i = 0; i < 4; i++) poly(ctx, [[-44 + i * 24, -12], [-34 + i * 24, -12], [-28 + i * 24, 58], [-38 + i * 24, 58]], '#fff', 0);
  },
  lunchbox(ctx) {
    ctx.beginPath(); ctx.arc(0, -44, 22, Math.PI, 0); paint(ctx, null, 9, '#5a5f6b');
    rr(ctx, -60, -44, 120, 96, 16); paint(ctx, '#5a9be8', 8);
    rr(ctx, -60, -16, 120, 10, 3); paint(ctx, '#2f6fb8', 4);
    rr(ctx, -12, -22, 24, 22, 6); paint(ctx, '#fff', 5);
    circ(ctx, 0, 26, 16, '#ffe05a', 5); circ(ctx, 0, 26, 6, '#e94f4f', 0);
  },
  slime(ctx) {
    ctx.beginPath(); ctx.moveTo(-56, 48); ctx.bezierCurveTo(-66, -10, -40, -50, -16, -46); ctx.bezierCurveTo(-8, -70, 26, -66, 22, -40); ctx.bezierCurveTo(54, -46, 68, 0, 56, 48); ctx.closePath(); paint(ctx, '#7fe36a', 8);
    [[-26, 8, 10], [12, 20, 14], [30, -8, 8], [-6, -20, 9]].forEach(([x, y, r]) => circ(ctx, x, y, r, '#b8f7a8', 4));
    ell(ctx, -30, -16, 10, 6, 'rgba(255,255,255,.6)', 0);
    ctx.beginPath(); ctx.moveTo(-54, 46); ctx.quadraticCurveTo(0, 62, 54, 46); paint(ctx, null, 6, '#4f9c42');
  },
  machine(ctx) {
    rr(ctx, -50, -62, 100, 124, 10); paint(ctx, '#e94f4f', 8);
    rr(ctx, -36, -48, 72, 62, 6); paint(ctx, '#bfe9ff', 6);
    [[-22, -34], [0, -34], [22, -34], [-22, -16], [0, -16], [22, -16]].forEach(([x, y], i) => { rr(ctx, x - 7, y - 7, 14, 14, 3); paint(ctx, ['#ffd23a', '#7bc950', '#ff8fb8', '#5ad1ff'][i % 4], 3); });
    rr(ctx, -40, 18, 34, 14, 4); paint(ctx, '#2b2233', 0);
    circ(ctx, 34, 26, 8, '#ffd23a', 4); circ(ctx, 34, 46, 8, '#7bc950', 4);
    rr(ctx, -40, 38, 40, 14, 4); paint(ctx, '#7a1f2a', 4);
  },
  board(ctx) {
    rr(ctx, -64, -48, 128, 96, 8); paint(ctx, '#8a5a34', 8);
    rr(ctx, -52, -36, 104, 72, 4); paint(ctx, '#2f5a45', 5);
    ctx.beginPath(); ctx.moveTo(-40, -14); ctx.quadraticCurveTo(-28, -24, -16, -14); ctx.quadraticCurveTo(-4, -4, 8, -14); paint(ctx, null, 4, '#fff');
    ctx.beginPath(); ctx.moveTo(-40, 6); ctx.lineTo(2, 6); ctx.moveTo(-40, 22); ctx.lineTo(-8, 22); ctx.moveTo(22, 8); ctx.arc(24, 4, 10, 0, TAU); paint(ctx, null, 4, '#fff');
    rr(ctx, -54, 44, 108, 10, 4); paint(ctx, '#5a3a22', 4);
  },
  trophy(ctx) {
    ctx.beginPath(); ctx.moveTo(-40, -54); ctx.lineTo(40, -54); ctx.quadraticCurveTo(36, 8, 0, 12); ctx.quadraticCurveTo(-36, 8, -40, -54); ctx.closePath(); paint(ctx, '#ffd23a', 8);
    ctx.beginPath(); ctx.arc(-40, -32, 18, Math.PI * 0.5, Math.PI * 1.5); paint(ctx, null, 8, '#ffd23a');
    ctx.beginPath(); ctx.arc(40, -32, 18, -Math.PI * 0.5, Math.PI * 0.5); paint(ctx, null, 8, '#ffd23a');
    rr(ctx, -8, 10, 16, 22, 3); paint(ctx, '#e0a92a', 6);
    rr(ctx, -34, 30, 68, 22, 6); paint(ctx, '#8a5a34', 7);
    circ(ctx, 0, -30, 12, '#fff3b0', 4);
    ell(ctx, -22, -42, 6, 14, 'rgba(255,255,255,.55)', 0);
  },
  table(ctx) {
    rr(ctx, -66, -6, 132, 16, 6); paint(ctx, '#b9783a', 8);
    rr(ctx, -54, 10, 12, 50, 4); paint(ctx, '#8a5a2a', 6); rr(ctx, 42, 10, 12, 50, 4); paint(ctx, '#8a5a2a', 6);
    ell(ctx, 0, -14, 44, 12, '#fff', 6);
    circ(ctx, -12, -30, 18, '#ff8fb8', 6); circ(ctx, 16, -26, 14, '#ffe05a', 5);
    ctx.beginPath(); ctx.moveTo(28, -18); ctx.lineTo(44, -44); paint(ctx, null, 6, '#5ad1ff');
  },
};

export function drawSnack(ctx, kind, cx, cy, size, eaten, opts) {
  opts = opts || {};
  const shrink = 1 - 0.58 * (eaten || 0);
  ctx.save();
  ctx.translate(cx, cy);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(size / 150 * shrink, size / 150 * shrink);
  glazed(ctx, opts.golden);
  const f = DRAW[kind] || DRAW.cookie;
  ctx.save(); f(ctx, 1); ctx.restore();
  ctx.restore();
}

export { DRAW as SNACK_DRAW };
