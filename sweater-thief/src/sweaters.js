import { GIANT_W, GIANT_H, INK } from './config.js';

const ROWS = 15;
const COLS = 21;
const mod = (a, n) => ((a % n) + n) % n;

// Each design picks a palette index for the stitch at (row, column).
export const SWEATERS = [
  { colors: ['#ff6b57', '#ffe3b8'], pick: (r) => (r % 5 === 2 ? 1 : 0) },
  { colors: ['#2fb5a0', '#fff3cf', '#ffb13d'], pick: (r, c) => (mod(c + (r % 6 < 3 ? r : -r), 6) === 0 ? 1 : r % 6 === 5 ? 2 : 0) },
  { colors: ['#f7b733', '#7a3fb0'], pick: (r, c) => (mod(r, 4) < 2 === mod(c, 6) < 3 ? 0 : 1) },
  { colors: ['#e85a9b', '#ffffff', '#6a2c91'], pick: (r, c) => { const x = mod(c, 7) - 3, y = mod(r, 7); return y < 5 && Math.abs(x) <= [2, 3, 2, 1, 0][y] && !(y === 0 && x === 0) ? 1 : y === 6 ? 2 : 0; } },
  { colors: ['#3a63d8', '#bfe9ff'], pick: (r, c) => { const x = mod(c, 7) - 3, y = mod(r, 7) - 3; return (x === 0 || y === 0 || Math.abs(x) === Math.abs(y)) && Math.abs(x) + Math.abs(y) < 5 ? 1 : 0; } },
  { colors: ['#f3543f', '#ff9f40', '#ffe45c', '#4cc26a', '#3f8cf0', '#9b5de5'], pick: (r) => Math.floor(r / 2.5) % 6 },
  { colors: ['#20264f', '#ffe45c', '#7fd8ff'], pick: (r, c) => (mod(r * 7 + c * 5, 17) === 0 ? 1 : mod(r * 3 + c * 11, 23) === 0 ? 2 : 0) },
  { colors: ['#f6c945', '#fff6c9', '#d4822a'], pick: (r, c) => { const d = Math.hypot(c - 10, (r - 7) * 1.2); return Math.floor(d / 2) % 3; } },
];

// Stitch positions in giant units (0..1), in knitting order: the rows zigzag,
// so removing stitches from the end unravels the hem the way real yarn does.
const STITCHES = [];
for (let r = 0; r < ROWS; r++) {
  const v = r / (ROWS - 1);
  const half = 0.29 + 0.075 * Math.sin(Math.PI * Math.min(1, v * 0.95)) - 0.035 * v;
  const row = [];
  for (let c = 0; c < COLS; c++) {
    const u = (c - (COLS - 1) / 2) * 0.0345;
    if (Math.abs(u) > half) continue;
    const sag = 0.05 * (1 - (u / half) ** 2);
    row.push({ r, c, x: 0.5 + u, y: 0.435 + v * 0.45 + sag });
  }
  if (r % 2) row.reverse();
  STITCHES.push(...row);
}

const visibleCount = (fraction) => Math.round(Math.max(0, Math.min(1, fraction)) * STITCHES.length);

export function hemPoint(box, fraction) {
  const s = STITCHES[Math.max(0, visibleCount(fraction) - 1)];
  return { x: box.x + s.x * box.w, y: box.y + s.y * box.h };
}

export function giantBox(cx, cy, scale = 1) {
  const w = GIANT_W * scale;
  const h = GIANT_H * scale;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

export function drawSweater(ctx, box, design, fraction) {
  const count = visibleCount(fraction);
  if (!count) return;
  const sw = box.w * 0.0345;
  const sh = (box.h * 0.45) / (ROWS - 1);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const s = STITCHES[i];
    ctx.rect(box.x + s.x * box.w - sw * 0.85, box.y + s.y * box.h - sh * 0.95, sw * 1.7, sh * 1.9);
  }
  ctx.fill();

  design.colors.forEach((color, index) => {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const s = STITCHES[i];
      if (design.pick(s.r, s.c) !== index) continue;
      const x = box.x + s.x * box.w;
      const y = box.y + s.y * box.h;
      ctx.moveTo(x - sw * 0.3, y - sh * 0.4);
      ctx.lineTo(x, y + sh * 0.35);
      ctx.lineTo(x + sw * 0.3, y - sh * 0.4);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = sw * 0.5;
    ctx.stroke();
  });

  const collar = (width, color) => {
    ctx.beginPath();
    ctx.moveTo(box.x + box.w * 0.22, box.y + box.h * 0.425);
    ctx.quadraticCurveTo(box.x + box.w * 0.5, box.y + box.h * 0.525, box.x + box.w * 0.78, box.y + box.h * 0.425);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  collar(box.h * 0.075, INK);
  collar(box.h * 0.05, design.colors[1]);
  ctx.restore();
}
