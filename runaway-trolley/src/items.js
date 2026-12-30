// The groceries. Each one is a small vector drawing, so the whole catalogue ships as code.
export const INK = '#2a1a30';
export function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function fill(c, col, lw) { c.fillStyle = col; c.fill(); if (lw !== 0) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
function circ(c, x, y, r, col, lw) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); fill(c, col, lw); }
function el(c, x, y, rx, ry, col, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); fill(c, col, lw); }

const D = {
  milk(c, s) { const w = s * 1.1, h = s * 1.7, l = s * 0.17; rr(c, -w / 2, -h / 2 + s * 0.25, w, h - s * 0.25, s * 0.12); fill(c, '#f7f4ec', l); c.beginPath(); c.moveTo(-w / 2, -h / 2 + s * 0.25); c.lineTo(0, -h / 2); c.lineTo(w / 2, -h / 2 + s * 0.25); c.closePath(); fill(c, '#3b7fd8', l); c.fillStyle = '#3b7fd8'; rr(c, -w / 2 + l, -s * 0.15, w - 2 * l, s * 0.42, 0); c.fill(); },
  apple(c, s) { const l = s * 0.16; circ(c, 0, s * 0.12, s * 0.82, '#ff3b3b', l); el(c, s * 0.3, -s * 0.62, s * 0.34, s * 0.17, '#4fbf4a', l); c.strokeStyle = INK; c.lineWidth = l; c.beginPath(); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.06, -s * 0.95); c.stroke(); el(c, -s * 0.3, -s * 0.1, s * 0.14, s * 0.24, 'rgba(255,255,255,.55)', 0); },
  bread(c, s) { const l = s * 0.16; rr(c, -s * 0.95, -s * 0.45, s * 1.9, s * 1.05, s * 0.5); fill(c, '#e8a34c', l); c.strokeStyle = '#a5651f'; c.lineWidth = l * 0.9; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.45 - s * 0.14, -s * 0.18); c.lineTo(i * s * 0.45 + s * 0.14, s * 0.1); c.stroke(); } },
  egg(c, s) { const l = s * 0.15; rr(c, -s * 0.95, -s * 0.25, s * 1.9, s * 0.85, s * 0.16); fill(c, '#d9c3a0', l); for (let i = 0; i < 3; i++) el(c, (-0.55 + i * 0.55) * s, -s * 0.25, s * 0.3, s * 0.38, '#fff8ea', l); },
  banana(c, s) { const l = s * 0.16; c.beginPath(); c.moveTo(-s * 0.85, -s * 0.5); c.quadraticCurveTo(-s * 0.5, s * 0.8, s * 0.9, s * 0.35); c.quadraticCurveTo(s * 0.2, s * 0.2, -s * 0.45, -s * 0.6); c.closePath(); fill(c, '#ffd934', l); c.fillStyle = '#6b4a1f'; rr(c, -s * 0.95, -s * 0.68, s * 0.2, s * 0.22, s * 0.05); c.fill(); },
  fish(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(s * 0.7, 0); c.lineTo(s * 1.0, -s * 0.45); c.lineTo(s * 1.0, s * 0.45); c.closePath(); fill(c, '#4fa3e8', l); el(c, -s * 0.05, 0, s * 0.8, s * 0.5, '#5fb4f2', l); circ(c, -s * 0.42, -s * 0.1, s * 0.12, INK, 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.45, -s * 0.14, s * 0.04, 0, 6.28); c.fill(); c.strokeStyle = '#2f74b8'; c.lineWidth = l * 0.8; c.beginPath(); c.arc(s * 0.02, 0, s * 0.28, -0.9, 0.9); c.stroke(); },
  cake(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(-s * 0.9, s * 0.8); c.lineTo(0, -s * 0.8); c.lineTo(s * 0.9, s * 0.8); c.closePath(); fill(c, '#ffb7d5', l); rr(c, -s * 0.7, s * 0.15, s * 1.4, s * 0.3, 0); fill(c, '#fff4e0', 0); circ(c, 0, -s * 0.72, s * 0.2, '#ff3b3b', l); },
  donut(c, s) { const l = s * 0.15; circ(c, 0, 0, s * 0.88, '#f0b060', l); circ(c, 0, 0, s * 0.64, '#ff8fc8', 0); circ(c, 0, 0, s * 0.24, '#f0b060', l); const dots = [[-0.38, -0.25, '#fff'], [0.35, -0.36, '#3b7fd8'], [0.42, 0.32, '#fff'], [-0.3, 0.4, '#ffd23a'], [0.05, -0.58, '#4fbf4a']]; for (const d of dots) { circ(c, d[0] * s, d[1] * s, s * 0.07, d[2], 0); } },
  soda(c, s) { const l = s * 0.16; rr(c, -s * 0.48, -s * 0.9, s * 0.96, s * 1.8, s * 0.18); fill(c, '#ef3b4e', l); rr(c, -s * 0.48, -s * 0.16, s * 0.96, s * 0.34, 0); fill(c, '#fff4e0', 0); el(c, 0, -s * 0.78, s * 0.36, s * 0.12, '#c0c6d0', l); },
  cheese(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(-s * 0.9, s * 0.55); c.lineTo(-s * 0.3, -s * 0.55); c.lineTo(s * 0.95, -s * 0.1); c.lineTo(s * 0.75, s * 0.55); c.closePath(); fill(c, '#ffd23a', l); circ(c, -s * 0.1, s * 0.05, s * 0.15, '#e0a800', 0); circ(c, s * 0.4, s * 0.2, s * 0.11, '#e0a800', 0); },
  roll(c, s) { const l = s * 0.15; rr(c, -s * 0.75, -s * 0.7, s * 1.5, s * 1.4, s * 0.28); fill(c, '#fbf7ee', l); el(c, 0, -s * 0.45, s * 0.6, s * 0.26, '#fbf7ee', l); el(c, 0, -s * 0.45, s * 0.3, s * 0.13, '#c9bfae', l); },
  tomato(c, s) { const l = s * 0.15; circ(c, 0, s * 0.12, s * 0.84, '#f2382e', l); for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.moveTo(0, -s * 0.5); c.lineTo(Math.cos(a) * s * 0.42, -s * 0.5 + Math.sin(a) * s * 0.24); c.lineTo(Math.cos(a + 0.5) * s * 0.3, -s * 0.5 + Math.sin(a + 0.5) * s * 0.16); c.closePath(); c.fillStyle = '#3d9c3a'; c.fill(); } circ(c, 0, -s * 0.5, s * 0.12, '#3d9c3a', 0); },
  duck(c, s) { const l = s * 0.15; el(c, -s * 0.05, s * 0.25, s * 0.75, s * 0.55, '#ffd934', l); circ(c, s * 0.35, -s * 0.35, s * 0.45, '#ffd934', l); c.beginPath(); c.moveTo(s * 0.72, -s * 0.32); c.lineTo(s * 1.0, -s * 0.2); c.lineTo(s * 0.72, -s * 0.1); c.closePath(); fill(c, '#ff8a2a', l); circ(c, s * 0.42, -s * 0.45, s * 0.09, INK, 0); },
  ball(c, s) { const l = s * 0.15; circ(c, 0, 0, s * 0.85, '#fff4e0', l); c.save(); c.beginPath(); c.arc(0, 0, s * 0.85, 0, 6.2832); c.clip(); c.fillStyle = '#ef3b4e'; c.fillRect(-s, -s * 0.85, s * 2, s * 0.55); c.fillStyle = '#33b6ff'; c.fillRect(-s, s * 0.3, s * 2, s * 0.55); c.restore(); circ(c, 0, 0, s * 0.85, 'rgba(0,0,0,0)', l); },
  rocket(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(0, -s * 0.95); c.quadraticCurveTo(s * 0.55, -s * 0.3, s * 0.42, s * 0.55); c.lineTo(-s * 0.42, s * 0.55); c.quadraticCurveTo(-s * 0.55, -s * 0.3, 0, -s * 0.95); c.closePath(); fill(c, '#f2f2f5', l); c.beginPath(); c.moveTo(s * 0.42, s * 0.1); c.lineTo(s * 0.78, s * 0.62); c.lineTo(s * 0.42, s * 0.55); c.closePath(); fill(c, '#ef3b4e', l); c.beginPath(); c.moveTo(-s * 0.42, s * 0.1); c.lineTo(-s * 0.78, s * 0.62); c.lineTo(-s * 0.42, s * 0.55); c.closePath(); fill(c, '#ef3b4e', l); circ(c, 0, -s * 0.2, s * 0.22, '#33b6ff', l); c.beginPath(); c.moveTo(-s * 0.24, s * 0.55); c.quadraticCurveTo(0, s * 1.05, s * 0.24, s * 0.55); c.closePath(); fill(c, '#ffd23a', l); },
  robot(c, s) { const l = s * 0.15; rr(c, -s * 0.6, -s * 0.55, s * 1.2, s * 1.05, s * 0.2); fill(c, '#9fb2c9', l); c.strokeStyle = INK; c.lineWidth = l; c.beginPath(); c.moveTo(0, -s * 0.55); c.lineTo(0, -s * 0.95); c.stroke(); circ(c, 0, -s * 0.98, s * 0.13, '#ef3b4e', l); circ(c, -s * 0.26, -s * 0.1, s * 0.14, '#ffd23a', l); circ(c, 0.26 * s, -s * 0.1, s * 0.14, '#ffd23a', l); rr(c, -s * 0.28, s * 0.22, s * 0.56, s * 0.12, s * 0.05); fill(c, INK, 0); },
  hammer(c, s) { const l = s * 0.15; c.save(); c.rotate(-0.6); rr(c, -s * 0.13, -s * 0.5, s * 0.26, s * 1.45, s * 0.1); fill(c, '#c98a4a', l); rr(c, -s * 0.55, -s * 0.82, s * 1.1, s * 0.42, s * 0.12); fill(c, '#8a94a6', l); c.restore(); },
  paint(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(-s * 0.72, -s * 0.35); c.lineTo(s * 0.72, -s * 0.35); c.lineTo(s * 0.55, s * 0.75); c.lineTo(-s * 0.55, s * 0.75); c.closePath(); fill(c, '#a9b6c7', l); el(c, 0, -s * 0.35, s * 0.72, s * 0.22, '#33b6ff', l); c.strokeStyle = INK; c.lineWidth = l; c.beginPath(); c.arc(0, -s * 0.62, s * 0.6, 3.34, 6.08); c.stroke(); c.fillStyle = '#33b6ff'; rr(c, s * 0.28, s * 0.25, s * 0.2, s * 0.55, s * 0.1); c.fill(); },
  bulb(c, s) { const l = s * 0.15; circ(c, 0, -s * 0.15, s * 0.62, '#ffe14a', l); rr(c, -s * 0.3, s * 0.4, s * 0.6, s * 0.42, s * 0.1); fill(c, '#b9c2cf', l); c.strokeStyle = '#c9a800'; c.lineWidth = l * 0.8; c.beginPath(); c.moveTo(-s * 0.2, -s * 0.15); c.lineTo(0, s * 0.06); c.lineTo(s * 0.2, -s * 0.15); c.moveTo(-s * 0.2, s * 0.12); c.lineTo(0, s * 0.3); c.stroke(); },
  battery(c, s) { const l = s * 0.15; c.save(); c.rotate(0.25); rr(c, -s * 0.38, -s * 0.72, s * 0.76, s * 1.5, s * 0.14); fill(c, '#3d4a5c', l); rr(c, -s * 0.18, -s * 0.9, s * 0.36, s * 0.22, s * 0.06); fill(c, '#c0c6d0', l); c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(s * 0.06, -s * 0.45); c.lineTo(-s * 0.2, s * 0.08); c.lineTo(-s * 0.02, s * 0.08); c.lineTo(-s * 0.12, s * 0.55); c.lineTo(s * 0.22, -s * 0.04); c.lineTo(s * 0.03, -s * 0.04); c.closePath(); c.fill(); c.restore(); },
  pill(c, s) { const l = s * 0.15; rr(c, -s * 0.5, -s * 0.5, s * 1.0, s * 1.35, s * 0.16); fill(c, '#f2f7ff', l); rr(c, -s * 0.34, -s * 0.82, s * 0.68, s * 0.36, s * 0.1); fill(c, '#3b9be8', l); c.fillStyle = '#2fae5c'; rr(c, -s * 0.5, 0, s * 1.0, s * 0.4, 0); c.fill(); circ(c, 0, -s * 0.85 + s * 1.02, s * 0.2, '#fff', 0); circ(c, 0, s * 0.17, s * 0.12, '#2fae5c', 0); },
  tv(c, s) { const l = s * 0.15; rr(c, -s * 0.92, -s * 0.68, s * 1.84, s * 1.3, s * 0.16); fill(c, '#3d4a5c', l); rr(c, -s * 0.72, -s * 0.5, s * 1.44, s * 0.94, s * 0.08); fill(c, '#5fd0ff', 0); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(-s * 0.6, -s * 0.5); c.lineTo(-s * 0.2, -s * 0.5); c.lineTo(-s * 0.6, s * 0.1); c.closePath(); c.fill(); rr(c, -s * 0.44, s * 0.62, s * 0.88, s * 0.16, s * 0.05); fill(c, '#8a94a6', l); },
  phone(c, s) { const l = s * 0.15; rr(c, -s * 0.5, -s * 0.92, s * 1.0, s * 1.84, s * 0.22); fill(c, '#232a36', l); rr(c, -s * 0.37, -s * 0.72, s * 0.74, s * 1.34, s * 0.08); fill(c, '#7fd0f5', 0); c.fillStyle = '#fff'; rr(c, -s * 0.12, -s * 0.84, s * 0.24, s * 0.06, s * 0.03); c.fill(); for (let i = 0; i < 3; i++) { circ(c, -s * 0.18 + i * s * 0.18, s * 0.2 + (i % 2) * s * 0.18, s * 0.09, ['#ffd23a', '#ff8fc8', '#4fbf4a'][i], 0); } },
  flower(c, s) { const l = s * 0.14; c.strokeStyle = '#2f8f3c'; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(0, s * 0.2); c.lineTo(0, s * 0.85); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * 1.0472; circ(c, Math.cos(a) * s * 0.38, -s * 0.3 + Math.sin(a) * s * 0.38, s * 0.28, '#ff7ab8', l); } circ(c, 0, -s * 0.3, s * 0.24, '#ffd23a', l); },
  pot(c, s) { const l = s * 0.15; c.beginPath(); c.moveTo(-s * 0.7, s * 0.05); c.lineTo(s * 0.7, s * 0.05); c.lineTo(s * 0.5, s * 0.85); c.lineTo(-s * 0.5, s * 0.85); c.closePath(); fill(c, '#c96a3a', l); rr(c, -s * 0.82, -s * 0.12, s * 1.64, s * 0.24, s * 0.08); fill(c, '#e08a55', l); el(c, 0, -s * 0.2, s * 0.55, s * 0.28, '#4fbf4a', l); el(c, -s * 0.32, -s * 0.42, s * 0.18, s * 0.3, '#5fd06a', l); el(c, s * 0.34, -s * 0.38, s * 0.18, s * 0.28, '#5fd06a', l); },
  mushroom(c, s) { const l = s * 0.15; rr(c, -s * 0.28, -s * 0.05, s * 0.56, s * 0.85, s * 0.14); fill(c, '#fff0d6', l); c.beginPath(); c.arc(0, 0, s * 0.88, Math.PI, 0); c.closePath(); fill(c, '#ef3b4e', l); circ(c, -s * 0.42, -s * 0.32, s * 0.14, '#fff', 0); circ(c, s * 0.32, -s * 0.45, s * 0.12, '#fff', 0); circ(c, s * 0.05, -s * 0.6, s * 0.09, '#fff', 0); },
  jar(c, s) { const l = s * 0.15; rr(c, -s * 0.62, -s * 0.62, s * 1.24, s * 1.42, s * 0.18); fill(c, '#bfe6f2', l); rr(c, -s * 0.66, -s * 0.85, s * 1.32, s * 0.28, s * 0.1); fill(c, '#e0a02a', l); rr(c, -s * 0.62, 0.05 * s, s * 1.24, s * 0.52, 0); fill(c, '#8bc34a', 0); circ(c, -s * 0.2, s * 0.3, s * 0.13, '#6aa33a', 0); circ(c, s * 0.2, s * 0.24, s * 0.13, '#6aa33a', 0); },
  noodle(c, s) { const l = s * 0.15; c.beginPath(); c.arc(0, s * 0.05, s * 0.86, 0, Math.PI); c.closePath(); fill(c, '#e8473b', l); el(c, 0, s * 0.05, s * 0.86, s * 0.26, '#ffd98a', l); c.strokeStyle = '#e8b24a'; c.lineWidth = s * 0.13; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.34, s * 0.05); c.quadraticCurveTo(i * s * 0.34 + s * 0.2, -s * 0.4, i * s * 0.34 - s * 0.05, -s * 0.72); c.stroke(); } },
  durian(c, s) { const l = s * 0.15; c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; const r = i % 2 ? s * 0.78 : s * 1.0; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.94; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); fill(c, '#b8c94a', l); c.strokeStyle = '#8a9a2e'; c.lineWidth = l * 0.8; c.beginPath(); c.moveTo(-s * 0.3, -s * 0.2); c.lineTo(s * 0.3, s * 0.2); c.moveTo(s * 0.3, -s * 0.25); c.lineTo(-s * 0.3, s * 0.25); c.stroke(); c.strokeStyle = INK; c.lineWidth = l; c.beginPath(); c.moveTo(0, -s * 0.9); c.lineTo(s * 0.1, -s * 1.1); c.stroke(); },
};

export const ITEMS = {
  milk: { en: 'Milk', idn: 'Susu', draw: D.milk },
  apple: { en: 'Apple', idn: 'Apel', draw: D.apple },
  bread: { en: 'Bread', idn: 'Roti', draw: D.bread },
  egg: { en: 'Eggs', idn: 'Telur', draw: D.egg },
  banana: { en: 'Bananas', idn: 'Pisang', draw: D.banana },
  fish: { en: 'Fish', idn: 'Ikan', draw: D.fish },
  cake: { en: 'Cake', idn: 'Kue', draw: D.cake },
  donut: { en: 'Donut', idn: 'Donat', draw: D.donut },
  soda: { en: 'Soda', idn: 'Soda', draw: D.soda },
  cheese: { en: 'Cheese', idn: 'Keju', draw: D.cheese },
  roll: { en: 'Toilet Roll', idn: 'Tisu Gulung', draw: D.roll },
  tomato: { en: 'Tomato', idn: 'Tomat', draw: D.tomato },
  duck: { en: 'Rubber Duck', idn: 'Bebek Karet', draw: D.duck },
  ball: { en: 'Ball', idn: 'Bola', draw: D.ball },
  rocket: { en: 'Toy Rocket', idn: 'Roket Mainan', draw: D.rocket },
  robot: { en: 'Toy Robot', idn: 'Robot Mainan', draw: D.robot },
  hammer: { en: 'Hammer', idn: 'Palu', draw: D.hammer },
  paint: { en: 'Paint', idn: 'Cat', draw: D.paint },
  bulb: { en: 'Light Bulb', idn: 'Bohlam', draw: D.bulb },
  battery: { en: 'Batteries', idn: 'Baterai', draw: D.battery },
  pill: { en: 'Vitamins', idn: 'Vitamin', draw: D.pill },
  tv: { en: 'Television', idn: 'Televisi', draw: D.tv },
  phone: { en: 'Phone', idn: 'Ponsel', draw: D.phone },
  flower: { en: 'Flower', idn: 'Bunga', draw: D.flower },
  pot: { en: 'Potted Plant', idn: 'Tanaman Pot', draw: D.pot },
  mushroom: { en: 'Mushroom', idn: 'Jamur', draw: D.mushroom },
  jar: { en: 'Pickle Jar', idn: 'Toples Acar', draw: D.jar },
  noodle: { en: 'Noodles', idn: 'Mie', draw: D.noodle },
  durian: { en: 'Durian', idn: 'Durian', draw: D.durian },
};
export function drawItem(c, key, x, y, s, rot) {
  const it = ITEMS[key] || ITEMS.milk;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.lineJoin = 'round'; it.draw(c, s); c.restore();
}
