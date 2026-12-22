import { ARENA, CHALK_SIZE, TAU, tracePath } from './geometry.js';
import { rage } from './bosses.js';

const W = 720;
const H = 1280;
export const BALL_COLOURS = { 0: '#22252b', 1: '#f2b71f', 2: '#2f6fd0', 3: '#dd3a34', 4: '#7d49b8', 5: '#f07c22', 6: '#1f9257', 7: '#8e2f3c', 8: '#17181c' };
const CREAM = '#f7efdc';
const RED = '#e0322f';
const GOLD = '#ffcf4a';
const HOT = '#7dffd6';
const FONT = "'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const bodies = new Map();
const glosses = new Map();

// The part of a ball that turns with it: barrel, colour, stripe, number disc and eyes, facing right.
function bodySprite(n, armour, r, hero) {
  const key = `${n}|${armour}|${r}|${hero}`;
  if (bodies.has(key)) return bodies.get(key);
  const size = Math.ceil(r * 3.6);
  const canvas = makeCanvas(size, size);
  const c = canvas.getContext('2d');
  c.translate(size / 2, size / 2);
  const colour = hero ? CREAM : BALL_COLOURS[n];
  const guns = r > 38 ? [-0.62, 0.62] : [hero ? 0.42 : 0.4];
  for (const g of guns) {
    c.fillStyle = '#2a211a';
    c.beginPath();
    c.roundRect(r * 0.3, g * r - r * 0.24, r * 1.25, r * 0.48, r * 0.12);
    c.fill();
    c.fillStyle = hero ? '#d8a63f' : '#8d949c';
    c.beginPath();
    c.roundRect(r * 0.5, g * r - r * 0.16, r * 0.98, r * 0.32, r * 0.08);
    c.fill();
    c.fillStyle = hero ? '#3f87d6' : '#3a3f45';
    c.fillRect(r * 1.28, g * r - r * 0.2, r * 0.2, r * 0.4);
  }
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.clip();
  c.fillStyle = armour ? CREAM : colour;
  c.fillRect(-r, -r, r * 2, r * 2);
  if (armour) {
    c.fillStyle = colour;
    c.fillRect(-r * 0.62, -r, r * 1.05, r * 2);
  }
  if (hero) {
    c.fillStyle = RED;
    c.fillRect(-r * 0.3, -r, r * 0.42, r * 2);
    c.fillStyle = '#b32020';
    c.fillRect(-r * 0.3, -r, r * 0.1, r * 2);
  }
  const eyeX = r * 0.56;
  for (const side of [-1, 1]) {
    c.save();
    c.translate(eyeX, side * r * 0.36);
    c.fillStyle = hero ? '#fff' : '#14100c';
    c.beginPath();
    c.ellipse(0, 0, r * 0.2, r * 0.26, 0, 0, TAU);
    c.fill();
    c.fillStyle = hero ? '#1a1510' : '#ffd34d';
    c.beginPath();
    c.ellipse(r * 0.05, 0, r * 0.11, r * 0.16, 0, 0, TAU);
    c.fill();
    c.rotate(side * -0.45);
    c.fillStyle = hero ? '#2b1d14' : '#0d0a08';
    c.fillRect(-r * 0.3, -r * 0.3, r * 0.17, r * 0.6);
    c.restore();
  }
  c.restore();
  if (!hero) {
    c.fillStyle = '#fdf8ec';
    c.beginPath();
    c.arc(-r * 0.22, 0, r * 0.42, 0, TAU);
    c.fill();
  }
  c.lineWidth = Math.max(2.5, r * 0.09);
  c.strokeStyle = 'rgba(20,12,8,0.75)';
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
  bodies.set(key, canvas);
  return canvas;
}

function glossSprite(r) {
  if (glosses.has(r)) return glosses.get(r);
  const canvas = makeCanvas(r * 2 + 4, r * 2 + 4);
  const c = canvas.getContext('2d');
  c.translate(r + 2, r + 2);
  const dark = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.3, 0, 0, r);
  dark.addColorStop(0, 'rgba(0,0,0,0)');
  dark.addColorStop(0.7, 'rgba(0,0,0,0.1)');
  dark.addColorStop(1, 'rgba(0,0,0,0.42)');
  c.fillStyle = dark;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.beginPath();
  c.ellipse(-r * 0.36, -r * 0.55, r * 0.26, r * 0.13, -0.6, 0, TAU);
  c.fill();
  glosses.set(r, canvas);
  return canvas;
}

export function drawBall(c, { x, y, r, n, armour = false, face = Math.PI / 2, hero = false, boss = false, scale = 1, shadow = true }) {
  const R = Math.round(r);
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  if (shadow) {
    c.fillStyle = 'rgba(0,0,0,0.32)';
    c.beginPath();
    c.ellipse(5, 9, R * 1.04, R * 0.96, 0, 0, TAU);
    c.fill();
  }
  const body = bodySprite(n, armour, R, hero);
  c.save();
  c.rotate(face);
  c.drawImage(body, -body.width / 2, -body.height / 2);
  c.restore();
  if (!hero) {
    c.fillStyle = '#17120e';
    c.font = `800 ${Math.round(R * (armour ? 0.5 : 0.62))}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n === 0 ? '?' : armour && !boss ? n + 8 : n, -Math.cos(face) * R * 0.22, -Math.sin(face) * R * 0.22 + 1);
  }
  const gloss = glossSprite(R);
  c.drawImage(gloss, -gloss.width / 2, -gloss.height / 2);
  c.restore();
}

export function ballIcon(n, armour, size, boss = false) {
  const canvas = makeCanvas(size, size);
  canvas.className = 'ball';
  drawBall(canvas.getContext('2d'), { x: size / 2, y: size / 2 - 2, r: size * (boss ? 0.36 : 0.34), n, armour, boss, face: Math.PI / 2 });
  return canvas;
}

function tracePoly(c, points) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

export function drawObstacle(c, shape, felt) {
  const { item } = shape;
  c.save();
  if (shape.circle) {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.arc(shape.x + 6, shape.y + 10, shape.r, 0, TAU);
    c.fill();
    const g = c.createRadialGradient(shape.x - shape.r * 0.35, shape.y - shape.r * 0.4, 2, shape.x, shape.y, shape.r);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(0.45, '#d29a35');
    g.addColorStop(1, '#7a4d14');
    c.fillStyle = g;
    c.beginPath();
    c.arc(shape.x, shape.y, shape.r, 0, TAU);
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#3c240c';
    c.stroke();
    c.strokeStyle = 'rgba(60,36,12,0.45)';
    c.beginPath();
    c.arc(shape.x, shape.y, shape.r * 0.55, 0, TAU);
    c.stroke();
    c.restore();
    return;
  }
  c.save();
  c.translate(6, 10);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  tracePoly(c, shape.points);
  c.fill();
  c.restore();
  if (item.t === 'chalk') {
    c.translate(shape.x, shape.y);
    c.rotate(((item.a || 0) * Math.PI) / 180);
    const s = CHALK_SIZE;
    c.fillStyle = '#1d5f9f';
    c.fillRect(-s / 2, -s / 2, s, s);
    c.fillStyle = '#4fa8ee';
    c.fillRect(-s / 2 + 5, -s / 2 + 5, s - 10, s - 10);
    c.fillStyle = '#8accff';
    c.beginPath();
    c.arc(0, 0, s * 0.24, 0, TAU);
    c.fill();
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.moveTo(3, -13);
    c.lineTo(-9, 3);
    c.lineTo(-1, 3);
    c.lineTo(-3, 13);
    c.lineTo(9, -3);
    c.lineTo(1, -3);
    c.closePath();
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#0d2f52';
    c.strokeRect(-s / 2, -s / 2, s, s);
    c.restore();
    return;
  }
  tracePoly(c, shape.points);
  c.fillStyle = shade(felt, 0.17);
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(20,10,5,0.7)';
  c.stroke();
  const inner = shape.points.map(([x, y]) => {
    const d = Math.hypot(shape.x - x, shape.y - y);
    const k = 13 / d;
    return [x + (shape.x - x) * k, y + (shape.y - y) * k];
  });
  tracePoly(c, inner);
  c.fillStyle = '#7b4522';
  c.fill();
  c.strokeStyle = '#a5683a';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

function drawWood(c, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = '#5c3218';
  c.fillRect(x, y, w, h);
  for (let i = 0; i < h; i += 7) {
    c.fillStyle = `rgba(${i % 21 ? '30,14,5' : '150,90,45'},${0.1 + ((i * 37) % 11) / 90})`;
    c.fillRect(x, y + i, w, 3);
  }
  c.restore();
}

// The table never moves, so it is painted once per layout and reused every frame.
export function paintTable(shapes, table) {
  const canvas = makeCanvas(W, H);
  const c = canvas.getContext('2d');
  drawWood(c, 0, 0, W, H);
  const { l, t, r, b } = ARENA;
  c.fillStyle = '#1a0d06';
  c.fillRect(l - 6, t - 6, r - l + 12, b - t + 12);
  const g = c.createRadialGradient(360, 480, 80, 360, 560, 620);
  g.addColorStop(0, shade(table.felt, 0.07));
  g.addColorStop(0.55, table.felt);
  g.addColorStop(1, table.dark);
  c.fillStyle = g;
  c.fillRect(l, t, r - l, b - t);
  c.globalAlpha = 0.05;
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 2 ? '#fff' : '#000';
    c.fillRect(l + ((i * 7919) % (r - l)), t + ((i * 104729) % (b - t)), 2, 2);
  }
  c.globalAlpha = 0.16;
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(l, 800);
  c.lineTo(r, 800);
  c.moveTo(450, 800);
  c.arc(360, 800, 90, 0, Math.PI);
  c.stroke();
  c.globalAlpha = 1;
  c.strokeStyle = shade(table.felt, 0.17);
  c.lineWidth = 7;
  c.strokeRect(l - 1, t - 1, r - l + 2, b - t + 2);
  c.fillStyle = '#f3e3bd';
  for (let i = 1; i < 6; i++) {
    for (const x of [13, W - 13]) {
      const y = t + ((b - t) * i) / 6;
      c.beginPath();
      c.moveTo(x, y - 7);
      c.lineTo(x + 5, y);
      c.lineTo(x, y + 7);
      c.lineTo(x - 5, y);
      c.fill();
    }
  }
  for (const s of shapes) drawObstacle(c, s, table.felt);
  return canvas;
}

function drawPath(c, points, { from = 0, colours, width, dash }) {
  c.lineCap = 'round';
  c.setLineDash(dash || []);
  c.lineDashOffset = from;
  for (let i = 1; i < points.length; i++) {
    c.strokeStyle = colours[Math.min(i - 1, colours.length - 1)];
    c.lineWidth = width + (i - 1) * 1.5;
    c.beginPath();
    c.moveTo(points[i - 1][0], points[i - 1][1]);
    c.lineTo(points[i][0], points[i][1]);
    c.stroke();
  }
  c.setLineDash([]);
}

function drawWarnings(c, world) {
  for (const b of world.bots) {
    if (b.spawn > 0) {
      const k = Math.max(0, b.spawn / 0.8);
      c.strokeStyle = `rgba(255,255,255,${0.7 - k * 0.4})`;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(b.x, b.y, b.r + k * 40, 0, TAU);
      c.stroke();
      continue;
    }
    const lines = b.lines || (b.line && [b.line]);
    if (b.phase !== 'wind') continue;
    const k = 1 - b.wind / b.windFor;
    if (lines) {
      const charge = b.boss && b.doing === 'charge';
      for (const line of lines) {
        c.globalAlpha = 0.25 + k * 0.6;
        const colour = line.length > 2 && !charge ? '#ff6ad5' : '#ff4038';
        drawPath(c, line, { colours: [colour], width: charge ? b.r * 1.6 : 2 + k * 3, dash: k > 0.72 || charge ? null : [10, 14], from: 0 });
      }
      c.globalAlpha = 1;
    }
    if (b.boss) {
      c.strokeStyle = b.doing === 'ring' ? '#ffb020' : b.doing === 'stripe' ? '#ffffff' : '#ff4038';
      c.lineWidth = 6;
      c.globalAlpha = 0.9;
      c.beginPath();
      c.arc(b.x, b.y, b.r + 14 + (1 - k) * 46, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
  }
}

function drawAim(c, world, clock) {
  const p = world.player;
  if (!p.aiming || p.hp <= 0) return;
  const targets = world.bots.filter((b) => b.spawn <= 0);
  const path = tracePath(world.shapes, p.x, p.y, p.aim, world.bounces, Math.min(world.weapon.reach, 1500), targets, 0);
  const blocked = path.target?.armour && path.bounces === 0;
  c.globalAlpha = path.target && !blocked ? 0.95 : 0.55;
  drawPath(c, path.points, { colours: ['#ffffff', GOLD, HOT, HOT, HOT], width: 3, dash: [4, 13], from: -clock * 60 });
  c.globalAlpha = 1;
  if (!path.target) return;
  const b = path.target;
  c.lineWidth = 5;
  c.strokeStyle = blocked ? '#c9ced6' : path.bounces ? GOLD : '#fff';
  c.beginPath();
  c.arc(b.x, b.y, b.r + 11, 0, TAU);
  c.stroke();
  if (blocked) {
    const [x, y] = path.points[path.points.length - 1];
    c.strokeStyle = '#ff5a4f';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x - 11, y - 11);
    c.lineTo(x + 11, y + 11);
    c.moveTo(x + 11, y - 11);
    c.lineTo(x - 11, y + 11);
    c.stroke();
  }
}

function drawBots(c, world, clock) {
  for (const b of world.bots) {
    if (b.spawn > 0) {
      c.globalAlpha = 0.45;
      drawBall(c, { ...b, scale: 1 + b.spawn * 0.5 });
      c.globalAlpha = 1;
      continue;
    }
    const shake = b.phase === 'wind' ? Math.sin(clock * 60) * (1 - b.wind / b.windFor) * 2 : 0;
    const face = b.phase === 'roll' || b.dizzy > 0 ? clock * 12 : b.face;
    drawBall(c, { ...b, x: b.x + shake, face });
    if (b.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${b.flash * 6})`;
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, TAU);
      c.fill();
    }
    if (b.n === 7 && !b.boss) {
      c.strokeStyle = GOLD;
      c.lineWidth = 4;
      c.setLineDash([12, 8]);
      c.lineDashOffset = clock * 20;
      c.beginPath();
      c.arc(b.x, b.y, b.r + 9, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    if (b.wanted) {
      const y = b.y - b.r - 40 + Math.sin(clock * 6) * 5;
      c.fillStyle = RED;
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(b.x - 15, y - 12);
      c.lineTo(b.x + 15, y - 12);
      c.lineTo(b.x, y + 12);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (b.dizzy > 0) {
      c.fillStyle = GOLD;
      for (let i = 0; i < 4; i++) {
        const a = clock * 5 + (i / 4) * TAU;
        c.beginPath();
        c.arc(b.x + Math.cos(a) * b.r * 0.95, b.y - b.r * 0.7 + Math.sin(a) * 12, 7, 0, TAU);
        c.fill();
      }
    }
    if (!b.boss && b.hp < b.maxHp) {
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.beginPath();
      c.arc(b.x, b.y, b.r + 7, Math.PI * 0.2, Math.PI * 0.8);
      c.stroke();
      c.strokeStyle = '#ffe9c4';
      c.beginPath();
      c.arc(b.x, b.y, b.r + 7, Math.PI * (0.8 - 0.6 * (b.hp / b.maxHp)), Math.PI * 0.8);
      c.stroke();
    }
  }
}

function drawPlayer(c, world, clock) {
  const p = world.player;
  if (p.decoy) {
    c.globalAlpha = 0.85;
    drawBall(c, { ...p.decoy, n: 0, hero: true, face: p.decoy.aim, scale: 1 + Math.sin(clock * 8) * 0.05 });
    c.globalAlpha = p.gadget > 0 ? 0.6 : 1;
  }
  if (p.hp <= 0) return;
  const back = p.aim + Math.PI;
  c.strokeStyle = RED;
  c.lineCap = 'round';
  c.lineWidth = 7;
  for (const side of [-0.28, 0.28]) {
    const wave = Math.sin(clock * 9 + side * 6) * 0.25;
    const x = p.x + Math.cos(back + side) * p.r * 0.9;
    const y = p.y + Math.sin(back + side) * p.r * 0.9;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(back + wave) * 14 - p.vx * 0.03, y + Math.sin(back + wave) * 14 - p.vy * 0.03, x + Math.cos(back - wave + side) * 26 - p.vx * 0.05, y + Math.sin(back - wave + side) * 26 - p.vy * 0.05);
    c.stroke();
  }
  if (p.safe <= 0 || p.dash > 0 || Math.floor(clock * 14) % 2) drawBall(c, { x: p.x, y: p.y, r: p.r, n: 0, hero: true, face: p.aim });
  c.globalAlpha = 1;
  const mag = world.magazine;
  const from = Math.PI * 0.15;
  const span = Math.PI * 0.7;
  c.lineWidth = 6;
  c.lineCap = 'butt';
  c.strokeStyle = 'rgba(0,0,0,0.45)';
  c.beginPath();
  c.arc(p.x, p.y, p.r + 12, from, from + span);
  c.stroke();
  if (p.reload > 0) {
    const k = 1 - p.reload / world.reloadTime;
    c.strokeStyle = '#6cc0ff';
    c.beginPath();
    c.arc(p.x, p.y, p.r + 12, from + span * (1 - k), from + span);
    c.stroke();
  } else {
    c.strokeStyle = '#fff';
    for (let i = 0; i < p.ammo; i++) {
      const a = from + span - (span * (i + 0.12)) / mag;
      c.beginPath();
      c.arc(p.x, p.y, p.r + 12, a - (span * 0.76) / mag, a);
      c.stroke();
    }
  }
  if (p.guard) {
    c.strokeStyle = 'rgba(140,210,255,0.8)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(p.x, p.y, p.r + 22, 0, TAU);
    c.stroke();
  }
  if (p.gadget > 0 && world.loadout.gadget === 'rack') {
    c.strokeStyle = GOLD;
    c.fillStyle = 'rgba(255,207,74,0.18)';
    c.lineWidth = 7;
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = clock * 1.6 + (i / 3) * TAU;
      c.lineTo(p.x + Math.cos(a) * (p.r + 44), p.y + Math.sin(a) * (p.r + 44));
    }
    c.closePath();
    c.fill();
    c.stroke();
  }
}

function drawShots(c, world) {
  for (const s of world.shots) {
    const colour = s.mine ? [CREAM, GOLD, HOT, '#c8ff5e'][Math.min(3, s.bounced)] : s.bounces ? '#ff6ad5' : '#ff4a3d';
    const r = s.mine ? (s.splash ? 11 : 5.5 + s.bounced * 2) : s.size;
    const [tx, ty] = s.trail[s.trail.length - 1];
    const d = Math.min(s.mine ? 70 : 30, Math.hypot(s.x - tx, s.y - ty));
    c.globalAlpha = 0.45;
    c.strokeStyle = colour;
    c.lineCap = 'round';
    c.lineWidth = r * 1.5;
    c.beginPath();
    c.moveTo(s.x - Math.cos(s.a) * d, s.y - Math.sin(s.a) * d);
    c.lineTo(s.x, s.y);
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = s.splash ? '#4fa8ee' : colour;
    c.strokeStyle = s.mine ? 'rgba(40,20,5,0.7)' : '#fff';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(s.x, s.y, r, 0, TAU);
    c.fill();
    c.stroke();
  }
}

function drawZone(c, world, clock) {
  const { zone } = world.mission;
  if (world.mission.goal !== 'hold') return;
  c.fillStyle = world.inZone ? 'rgba(255,207,74,0.2)' : 'rgba(255,255,255,0.1)';
  c.strokeStyle = world.inZone ? GOLD : '#fff';
  c.lineWidth = 5;
  c.setLineDash([22, 14]);
  c.lineDashOffset = -clock * 24;
  c.beginPath();
  c.arc(zone[0], zone[1], zone[2], 0, TAU);
  c.fill();
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 12;
  c.beginPath();
  c.arc(zone[0], zone[1], zone[2] - 12, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, world.progress));
  c.stroke();
}

function heart(c, x, y, s, full) {
  c.beginPath();
  c.moveTo(x, y + s * 0.42);
  c.bezierCurveTo(x - s * 0.95, y - s * 0.2, x - s * 0.45, y - s * 0.75, x, y - s * 0.28);
  c.bezierCurveTo(x + s * 0.45, y - s * 0.75, x + s * 0.95, y - s * 0.2, x, y + s * 0.42);
  c.fillStyle = full ? RED : 'rgba(0,0,0,0.45)';
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = full ? '#fff0dc' : 'rgba(255,240,220,0.35)';
  c.stroke();
}

function drawHud(c, world) {
  const p = world.player;
  const step = Math.min(42, 330 / p.maxHp);
  for (let i = 0; i < p.maxHp; i++) heart(c, 38 + i * step, 50, 30, i < p.hp);
  const bosses = world.bots.filter((b) => b.boss);
  const bar = (k, colour, y = 38, h = 24) => {
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.beginPath();
    c.roundRect(370, y, 210, h, h / 2);
    c.fill();
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(373, y + 3, Math.max(h - 6, 204 * Math.max(0, k)), h - 6, h / 2 - 3);
    c.fill();
  };
  const { mission } = world;
  if (bosses.length) {
    const top = bosses.reduce((n, b) => n + b.maxHp, 0);
    bar(bosses.reduce((n, b) => n + b.hp, 0) / top, rage(bosses[0]) === 2 ? '#ff5a30' : RED);
  } else if (mission.goal === 'survive' || mission.goal === 'hold') bar(world.progress, GOLD);
  else if (mission.goal === 'target') bar(1 - world.progress, RED);
  else if (mission.endless) {
    c.fillStyle = CREAM;
    c.font = `800 44px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`Wave ${Math.max(1, world.wave + 1)}`, 475, 52);
  } else {
    const n = mission.waves.length;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.arc(475 + (i - (n - 1) / 2) * 40, 50, i === world.wave ? 14 : 10, 0, TAU);
      c.fillStyle = i < world.wave ? GOLD : i === world.wave ? CREAM : 'rgba(0,0,0,0.5)';
      c.fill();
    }
  }
}

function drawControls(c, world, pad, icons) {
  const p = world.player;
  for (const [stick, home] of [[pad.move, [140, 1140]], [pad.aim, [580, 1140]]]) {
    const [x, y] = stick.active ? stick.from : home;
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.strokeStyle = stick.active ? 'rgba(255,240,215,0.75)' : 'rgba(255,240,215,0.32)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, 92, 0, TAU);
    c.fill();
    c.stroke();
    if (stick === pad.aim) {
      c.strokeStyle = 'rgba(255,90,70,0.65)';
      c.lineWidth = 3;
      c.setLineDash([8, 8]);
      c.beginPath();
      c.arc(x, y, pad.fireAt, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    c.fillStyle = stick === pad.aim && pad.firing ? '#ff6a4a' : CREAM;
    c.globalAlpha = stick.active ? 1 : 0.55;
    c.beginPath();
    c.arc(x + stick.dx, y + stick.dy, 38, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }
  const button = (spot, k, icon, live) => {
    c.fillStyle = live ? '#f0b93a' : '#3b2415';
    c.beginPath();
    c.arc(spot.x, spot.y, spot.r, 0, TAU);
    c.fill();
    if (!live) {
      c.fillStyle = 'rgba(240,185,58,0.45)';
      c.beginPath();
      c.moveTo(spot.x, spot.y);
      c.arc(spot.x, spot.y, spot.r, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      c.fill();
    }
    c.lineWidth = 5;
    c.strokeStyle = live ? '#fff3d2' : '#1c0f07';
    c.beginPath();
    c.arc(spot.x, spot.y, spot.r, 0, TAU);
    c.stroke();
    c.globalAlpha = live ? 1 : 0.6;
    icon(spot.x, spot.y);
    c.globalAlpha = 1;
  };
  button(pad.dashButton, 1 - p.dashCooldown / world.dashDelay, (x, y) => {
    c.strokeStyle = '#2a170b';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const o of [-16, 8]) {
      c.beginPath();
      c.moveTo(x + o - 4, y - 18);
      c.lineTo(x + o + 13, y);
      c.lineTo(x + o - 4, y + 18);
      c.stroke();
    }
  }, p.dashCooldown <= 0);
  const { gadget } = world.loadout;
  if (gadget) {
    button(pad.gadgetButton, p.charge, (x, y) => {
      const image = icons[`gad_${gadget}`];
      if (image) c.drawImage(image, x - 36, y - 36, 72, 72);
    }, p.charge >= 1 || p.gadget > 0);
  }
}

export class Painter {
  constructor(canvas, icons) {
    this.ctx = canvas.getContext('2d');
    this.icons = icons;
    this.table = null;
    this.clock = 0;
  }

  setTable(shapes, table) {
    this.shapes = shapes;
    this.felt = table;
    this.table = paintTable(shapes, table);
  }

  draw(world, effects, pad, dt) {
    const c = this.ctx;
    this.clock += dt;
    if (this.shapes !== world.shapes) this.setTable(world.shapes, this.felt);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.table, 0, 0);
    c.save();
    c.beginPath();
    c.rect(0, 92, W, 912);
    c.clip();
    c.translate(effects.shakeX, effects.shakeY);
    drawZone(c, world, this.clock);
    effects.drawUnder(c);
    drawWarnings(c, world);
    drawAim(c, world, this.clock);
    drawBots(c, world, this.clock);
    drawPlayer(c, world, this.clock);
    drawShots(c, world);
    effects.drawOver(c);
    c.restore();
    const slow = world.player.gadget > 0 && world.loadout.gadget === 'focus';
    if (slow) {
      c.fillStyle = 'rgba(70,140,255,0.14)';
      c.fillRect(ARENA.l, ARENA.t, ARENA.r - ARENA.l, ARENA.b - ARENA.t);
    }
    if (effects.redness > 0) {
      c.strokeStyle = `rgba(230,40,30,${effects.redness})`;
      c.lineWidth = 34;
      c.strokeRect(ARENA.l + 10, ARENA.t + 10, ARENA.r - ARENA.l - 20, ARENA.b - ARENA.t - 20);
    }
    drawHud(c, world);
    drawControls(c, world, pad, this.icons);
  }
}
