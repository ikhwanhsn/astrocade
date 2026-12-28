import { W, H, FONT, INK, GIANT_W } from './config.js';
import { drawSweater, giantBox } from './sweaters.js';

// Older Android browsers have no canvas roundRect.
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRectPath(x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

const RAINBOW = ['#ff5f5f', '#ffb13d', '#ffe45c', '#5fe08a', '#5fb8ff', '#b98bff'];

// A moving rainbow that works anywhere a thread colour does.
export function rainbowInk(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 420, 420);
  const shift = (time * 0.6) % 1;
  const at = (k) => RAINBOW[Math.floor((((k + shift) % 1) + 1) % 1 * RAINBOW.length)];
  for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, at(i / 12));
  return g;
}

const shades = new Map();

// A sprite as a flat dark shape, for sheep the player has not caught yet.
export function silhouette(img, color) {
  if (!img) return null;
  if (!shades.has(img)) {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    shades.set(img, canvas);
  }
  return shades.get(img);
}

export function halo(ctx, x, y, radius, rgb, alpha) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius);
  glow.addColorStop(0, `rgba(${rgb},${alpha})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function label(ctx, text, x, y, size, color = '#fff', { align = 'center', stroke = 0.2, strokeColor = INK } = {}) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = size * stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function sprite(ctx, img, x, y, width, { flip = false, rotate = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
  if (!img) return;
  const h = (width * img.height) / img.width;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rotate);
  ctx.scale(flip ? -sx : sx, sy);
  ctx.drawImage(img, -width / 2, -h / 2, width, h);
  ctx.restore();
}

export function backdrop(ctx, img) {
  if (img) ctx.drawImage(img, 0, 0, W, H);
  else {
    ctx.fillStyle = '#1b2a6b';
    ctx.fillRect(0, 0, W, H);
  }
}

export function giant(ctx, img, design, fraction, { x, y, scale = 1, time = 0, cold = 0, awake = 0, look = null }) {
  const breathe = 1 + Math.sin(time * 1.8) * 0.008;
  const shiver = cold * Math.sin(time * 55) * 4;
  const box = giantBox(x + shiver, y, scale);
  box.y -= box.h * (breathe - 1);
  box.h *= breathe;
  ctx.save();
  if (img) ctx.drawImage(img, box.x, box.y, box.w, box.h);
  drawSweater(ctx, box, design, fraction);
  if (img) {
    ctx.save();
    ctx.beginPath();
    for (const side of [0.125, 0.875]) {
      ctx.moveTo(box.x + box.w * (side + 0.14), box.y + box.h * 0.865);
      ctx.ellipse(box.x + box.w * side, box.y + box.h * 0.865, box.w * 0.14, box.h * 0.145, 0, 0, 7);
    }
    ctx.clip();
    ctx.drawImage(img, box.x, box.y, box.w, box.h);
    ctx.restore();
  }
  if (awake > 0) {
    const r = box.w * 0.062 * Math.min(1, awake);
    for (const ex of [0.345, 0.655]) {
      const cx = box.x + box.w * ex;
      const cy = box.y + box.h * 0.235;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 7);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = r * 0.22;
      ctx.strokeStyle = INK;
      ctx.stroke();
      const a = look ? Math.atan2(look.y - cy, look.x - cx) : 0;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4, r * 0.4, 0, 7);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }
  ctx.restore();
  return box;
}

export function headTop(config) {
  return { x: config.giant.x + GIANT_W * 0.02, y: config.giant.y - 262 };
}

export function thread(ctx, points, color, width = 8) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + points[i + 1].x) / 2, (points[i].y + points[i + 1].y) / 2);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 6;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([5, 9]);
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = width * 0.35;
  ctx.stroke();
  ctx.setLineDash([]);
}

export function button(ctx, b, pressed) {
  const drop = pressed ? 3 : 10;
  const y = b.y + (pressed ? 7 : 0);
  roundRect(ctx, b.x, b.y + 10, b.w, b.h, b.r ?? 34);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, b.x, y, b.w, b.h, b.r ?? 34);
  ctx.fillStyle = b.color;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (drop > 3) {
    roundRect(ctx, b.x + 14, y + 10, b.w - 28, b.h * 0.24, 14);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fill();
  }
  const cx = b.x + b.w / 2;
  const cy = y + b.h / 2;
  if (b.icon) ICONS[b.icon](ctx, cx, cy, Math.min(b.w, b.h) * 0.27, b);
  if (b.text) label(ctx, b.text, cx, cy + 2, b.size ?? 52, '#fff', { stroke: 0.16 });
}

const path = (ctx, points, close = true) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
};

const white = (ctx, r) => {
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = r * 0.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
};

const ICONS = {
  play(ctx, x, y, r) {
    white(ctx, r);
    path(ctx, [[x - r * 0.7, y - r], [x + r, y], [x - r * 0.7, y + r]]);
    ctx.fill();
    ctx.stroke();
  },
  retry(ctx, x, y, r) {
    white(ctx, r);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.9, 0.3, 5.1);
    ctx.stroke();
    path(ctx, [[x + r * 1.05, y - r * 0.55], [x + r * 0.15, y - r * 1.4], [x + r * 0.12, y - r * 0.28]]);
    ctx.fill();
  },
  back(ctx, x, y, r) {
    white(ctx, r);
    path(ctx, [[x + r * 0.5, y - r], [x - r * 0.6, y], [x + r * 0.5, y + r]], false);
    ctx.stroke();
  },
  home(ctx, x, y, r) {
    white(ctx, r);
    path(ctx, [[x - r, y], [x, y - r], [x + r, y], [x + r * 0.65, y], [x + r * 0.65, y + r * 0.9], [x - r * 0.65, y + r * 0.9], [x - r * 0.65, y]]);
    ctx.fill();
    ctx.stroke();
  },
  trophy(ctx, x, y, r) {
    white(ctx, r);
    path(ctx, [[x - r * 0.65, y - r], [x + r * 0.65, y - r], [x + r * 0.4, y + r * 0.2], [x - r * 0.4, y + r * 0.2]]);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.arc(x - r * 0.75, y - r * 0.5, r * 0.4, 1.4, 4.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.75, y - r * 0.5, r * 0.4, -1.8, 1.7);
    ctx.stroke();
    ctx.fillRect(x - r * 0.14, y + r * 0.2, r * 0.28, r * 0.6);
    ctx.fillRect(x - r * 0.6, y + r * 0.75, r * 1.2, r * 0.3);
  },
  sweater(ctx, x, y, r) {
    white(ctx, r * 0.6);
    path(ctx, [[x - r * 0.45, y - r], [x + r * 0.45, y - r], [x + r * 1.25, y - r * 0.2], [x + r * 0.85, y + r * 0.25], [x + r * 0.65, y + r * 0.05], [x + r * 0.65, y + r], [x - r * 0.65, y + r], [x - r * 0.65, y + r * 0.05], [x - r * 0.85, y + r * 0.25], [x - r * 1.25, y - r * 0.2]]);
    ctx.fill();
    ctx.stroke();
  },
  sheep(ctx, x, y, r) {
    white(ctx, r);
    ctx.beginPath();
    for (const [dx, dy] of [[-0.75, 0.1], [-0.45, -0.5], [0.15, -0.6], [0.5, -0.1], [0.1, 0.45], [-0.45, 0.45]]) {
      ctx.moveTo(x + (dx + 0.5) * r, y + dy * r);
      ctx.arc(x + dx * r, y + dy * r, r * 0.5, 0, 7);
    }
    ctx.fill();
    ctx.fillRect(x - r * 0.65, y + r * 0.6, r * 0.26, r * 0.65);
    ctx.fillRect(x + r * 0.1, y + r * 0.6, r * 0.26, r * 0.65);
    ctx.beginPath();
    ctx.ellipse(x + r * 0.95, y - r * 0.1, r * 0.38, r * 0.5, -0.3, 0, 7);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.lineWidth = r * 0.14;
    ctx.stroke();
  },
  sound(ctx, x, y, r, b) {
    white(ctx, r);
    path(ctx, [[x - r, y - r * 0.35], [x - r * 0.45, y - r * 0.35], [x, y - r * 0.85], [x, y + r * 0.85], [x - r * 0.45, y + r * 0.35], [x - r, y + r * 0.35]]);
    ctx.fill();
    ctx.lineWidth = r * 0.24;
    if (b.off) {
      path(ctx, [[x + r * 0.45, y - r * 0.4], [x + r * 1.15, y + r * 0.4]], false);
      ctx.stroke();
      path(ctx, [[x + r * 1.15, y - r * 0.4], [x + r * 0.45, y + r * 0.4]], false);
      ctx.stroke();
      return;
    }
    for (const k of [0.5, 0.95]) {
      ctx.beginPath();
      ctx.arc(x + r * 0.1, y, r * k, -0.8, 0.8);
      ctx.stroke();
    }
  },
};
