// Everything you see is drawn in code: the bubble, the 29 things it swallows, the 15 sharp things, and the
// eight backdrops. Cartoon style: thick plum outlines, flat fills, a little highlight, always a cheeky face.
import { THINGS } from './places.js';

const TAU = Math.PI * 2;
const INK = '#2a1a3a';

export function rgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function ink(ctx, w) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = INK; }
function fillInk(ctx, fill, w) { ctx.fillStyle = fill; ctx.fill(); if (w) { ink(ctx, w); ctx.stroke(); } }

// Two eyes and a mouth. mood: 0 happy, 1 worried, 2 cross. s is the face size.
export function face(ctx, x, y, s, mood, look) {
  const lx = look ? look.x : 0, ly = look ? look.y : 0;
  ctx.save(); ctx.translate(x, y);
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * s * 0.34, -s * 0.1, s * 0.24, s * 0.28, 0, 0, TAU);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, Math.max(2, s * 0.09)); ctx.stroke();
    ctx.beginPath(); ctx.arc(side * s * 0.34 + lx * s * 0.1, -s * 0.08 + ly * s * 0.1, s * 0.12, 0, TAU);
    ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(side * s * 0.34 - s * 0.03 + lx * s * 0.1, -s * 0.13 + ly * s * 0.1, s * 0.04, 0, TAU);
    ctx.fillStyle = '#fff'; ctx.fill();
  }
  ink(ctx, Math.max(2, s * 0.1));
  ctx.beginPath();
  if (mood === 1) { ctx.arc(0, s * 0.5, s * 0.2, Math.PI * 1.15, Math.PI * 1.85); }
  else if (mood === 2) { ctx.moveTo(-s * 0.22, s * 0.34); ctx.lineTo(s * 0.22, s * 0.28); }
  else { ctx.arc(0, s * 0.16, s * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); }
  ctx.stroke();
  if (mood === 2) {
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * s * 0.52, -s * 0.44); ctx.lineTo(side * s * 0.16, -s * 0.26); ctx.stroke(); }
  }
  ctx.restore();
}

function glaze(ctx, x, y, r, hi) {
  ctx.beginPath(); ctx.ellipse(x - r * 0.32, y - r * 0.42, r * 0.3, r * 0.17, -0.6, 0, TAU);
  ctx.fillStyle = hi || 'rgba(255,255,255,0.55)'; ctx.fill();
}

function drawBall(ctx, r, st, t) {
  if (st.lid === 'ring') {
    ctx.save(); ctx.rotate(-0.25);
    ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 1.45, r * 0.34, 0, 0, TAU); ink(ctx, r * 0.14); ctx.strokeStyle = st.leaf; ctx.stroke(); ink(ctx, r * 0.05); ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); fillInk(ctx, st.body, r * 0.11);
  if (st.lid === 'stripe') {
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, TAU); ctx.clip();
    ctx.strokeStyle = st.leaf; ctx.lineWidth = r * 0.14;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.35 * Math.abs(i) + r * 0.1, r * 1.1, 0, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  if (st.lid === 'leaf') {
    ctx.beginPath(); ctx.moveTo(r * 0.05, -r * 0.9); ctx.quadraticCurveTo(r * 0.2, -r * 1.4, r * 0.45, -r * 1.25); ctx.quadraticCurveTo(r * 0.35, -r * 0.9, r * 0.05, -r * 0.9);
    fillInk(ctx, st.leaf, r * 0.07);
    ctx.beginPath(); ctx.moveTo(r * 0.02, -r * 0.92); ctx.lineTo(-r * 0.06, -r * 1.2); ink(ctx, r * 0.09); ctx.strokeStyle = '#8a5a2b'; ctx.stroke();
  }
  glaze(ctx, 0, 0, r, st.hi);
  face(ctx, 0, r * 0.06, r * 0.62, 0, { x: 0.4, y: 0.2 });
}

function drawCritter(ctx, r, st, t) {
  const b = st.bulk || 1;
  const wag = st.tail ? Math.sin(t * 9) * 0.35 : 0;
  // tail
  if (st.tail === 'wag') { ctx.save(); ctx.translate(-r * 0.95 * b, r * 0.1); ctx.rotate(-0.6 + wag); ctx.beginPath(); ctx.ellipse(-r * 0.2, 0, r * 0.2, r * 0.42, 0.3, 0, TAU); fillInk(ctx, st.body, r * 0.1); ctx.restore(); }
  if (st.tail === 'fan') { ctx.save(); ctx.translate(-r * 0.95, r * 0.02); ctx.rotate(-0.35); ctx.beginPath(); ctx.ellipse(-r * 0.15, 0, r * 0.22, r * 0.42, 0, 0, TAU); fillInk(ctx, st.ear || st.hi, r * 0.09); ctx.restore(); }
  if (st.tail === 'flip') { ctx.save(); ctx.translate(-r * 0.9 * b, r * 0.3); ctx.rotate(0.5 + Math.sin(t * 6) * 0.3); ctx.beginPath(); ctx.ellipse(-r * 0.15, 0, r * 0.22, r * 0.36, 0, 0, TAU); fillInk(ctx, st.body, r * 0.1); ctx.restore(); }
  // legs
  if (st.legs) {
    ink(ctx, r * 0.12); ctx.strokeStyle = st.legs;
    for (const dx of [-0.42, 0.02]) { ctx.beginPath(); ctx.moveTo(dx * r * b, r * 0.5); ctx.lineTo(dx * r * b, r * 0.95); ctx.stroke(); }
    ctx.strokeStyle = st.body; for (const dx of [-0.36, 0.08]) { ctx.beginPath(); ctx.moveTo(dx * r * b, r * 0.5); ctx.lineTo(dx * r * b, r * 0.93); ctx.stroke(); }
  }
  // body
  ctx.beginPath(); ctx.ellipse(-r * 0.12 * b, r * 0.16, r * 0.92 * b, r * 0.62, 0, 0, TAU); fillInk(ctx, st.body, r * 0.1);
  // head
  const hx = r * 0.42, hy = -r * 0.42, hr = r * 0.56;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); fillInk(ctx, st.hi || st.body, r * 0.1);
  if (st.comb) { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(hx - hr * 0.5 + i * hr * 0.42, hy - hr * 0.92, hr * 0.24, 0, TAU); fillInk(ctx, st.comb, r * 0.07); } }
  if (st.ear) { ctx.beginPath(); ctx.ellipse(hx - hr * 0.72, hy - hr * 0.1, hr * 0.3, hr * 0.52, -0.5, 0, TAU); fillInk(ctx, st.ear, r * 0.09); }
  if (st.horn) { ctx.beginPath(); ctx.moveTo(hx - hr * 0.3, hy - hr * 0.8); ctx.quadraticCurveTo(hx - hr * 0.9, hy - hr * 1.6, hx - hr * 0.15, hy - hr * 1.5); ctx.quadraticCurveTo(hx - hr * 0.2, hy - hr * 1.15, hx + hr * 0.05, hy - hr * 0.95); fillInk(ctx, st.horn, r * 0.07); }
  // beak / nose
  if (st.beak) {
    if (st.nose) { ctx.beginPath(); ctx.arc(hx + hr * 0.75, hy + hr * 0.1, hr * 0.2, 0, TAU); fillInk(ctx, st.beak, r * 0.06); }
    else { ctx.beginPath(); ctx.moveTo(hx + hr * 0.55, hy + hr * 0.02); ctx.lineTo(hx + hr * 1.15, hy + hr * 0.2); ctx.lineTo(hx + hr * 0.55, hy + hr * 0.38); fillInk(ctx, st.beak, r * 0.07); }
  }
  face(ctx, hx - hr * 0.12, hy, hr * 0.62, 0, { x: 0.5, y: 0.1 });
  glaze(ctx, -r * 0.1, r * 0.16, r * 0.8, 'rgba(255,255,255,0.35)');
}

function drawPlant(ctx, r, st, t) {
  if (st.style === 'flower') {
    ink(ctx, r * 0.16); ctx.strokeStyle = st.stem; ctx.beginPath(); ctx.moveTo(0, r * 1.05); ctx.quadraticCurveTo(r * 0.12, r * 0.4, 0, 0); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.55, r * 0.3, r * 0.15, -0.6, 0, TAU); fillInk(ctx, st.stem, r * 0.09);
    for (let i = 0; i < st.petals; i++) {
      const a = (i / st.petals) * TAU + Math.sin(t * 2) * 0.08;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.62, -r * 0.25 + Math.sin(a) * r * 0.62, r * 0.36, 0, TAU); fillInk(ctx, st.head, r * 0.09);
    }
    ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.44, 0, TAU); fillInk(ctx, st.core, r * 0.09);
    face(ctx, -r * 0.02, -r * 0.26, r * 0.5, 0, { x: 0.3, y: 0 });
  } else {
    rr(ctx, -r * 0.12, r * 0.45, r * 0.24, r * 0.6, r * 0.06); fillInk(ctx, st.stem, r * 0.1);
    for (let i = 0; i < 3; i++) {
      const w = r * (1 - i * 0.24), y0 = r * (0.55 - i * 0.42);
      ctx.beginPath(); ctx.moveTo(0, y0 - r * 0.85); ctx.lineTo(-w, y0); ctx.quadraticCurveTo(0, y0 + r * 0.14, w, y0); ctx.closePath(); fillInk(ctx, i === 1 ? st.hi : st.head, r * 0.1);
    }
    face(ctx, -r * 0.02, r * 0.02, r * 0.42, 0, { x: 0.3, y: 0.2 });
  }
}

function drawThingArchetype(ctx, r, st, t) {
  if (st.style === 'gnome') {
    ctx.beginPath(); ctx.ellipse(0, r * 0.42, r * 0.72, r * 0.62, 0, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.ellipse(0, r * 0.14, r * 0.55, r * 0.5, 0, 0, TAU); fillInk(ctx, st.beard, r * 0.1);
    ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.42, 0, TAU); fillInk(ctx, '#ffd9b0', r * 0.09);
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.28); ctx.lineTo(0, -r * 1.25); ctx.lineTo(r * 0.55, -r * 0.28); ctx.closePath(); fillInk(ctx, st.hat, r * 0.1);
    face(ctx, 0, -r * 0.1, r * 0.46, 0, { x: 0.3, y: 0 });
    ctx.beginPath(); ctx.arc(0, -r * 0.45, r * 0.14, 0, TAU); fillInk(ctx, '#ffffff', r * 0.07);
  } else if (st.style === 'postbox') {
    rr(ctx, -r * 0.68, -r * 0.85, r * 1.36, r * 1.8, r * 0.3); fillInk(ctx, st.body, r * 0.11);
    rr(ctx, -r * 0.42, -r * 0.5, r * 0.84, r * 0.18, r * 0.08); fillInk(ctx, st.slot, r * 0.06);
    face(ctx, 0, r * 0.18, r * 0.56, 0, { x: 0.4, y: 0.3 });
    rr(ctx, -r * 0.8, r * 0.85, r * 1.6, r * 0.2, r * 0.08); fillInk(ctx, st.hi, r * 0.08);
  } else if (st.style === 'balloon') {
    ink(ctx, r * 0.07); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, r * 0.62); ctx.quadraticCurveTo(r * 0.3, r * 1.0, 0, r * 1.35); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -r * 0.08, r * 0.78, r * 0.9, 0, 0, TAU); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.75); ctx.lineTo(r * 0.16, r * 0.75); ctx.lineTo(0, r * 0.92); fillInk(ctx, st.body, r * 0.09);
    glaze(ctx, 0, -r * 0.08, r * 0.9, st.hi);
    face(ctx, 0, -r * 0.02, r * 0.54, 0, { x: 0.3, y: 0.2 });
  } else if (st.style === 'sack') {
    ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.95); ctx.quadraticCurveTo(-r * 1.05, -r * 0.2, -r * 0.34, -r * 0.75); ctx.lineTo(r * 0.34, -r * 0.75); ctx.quadraticCurveTo(r * 1.05, -r * 0.2, r * 0.7, r * 0.95); ctx.closePath(); fillInk(ctx, st.body, r * 0.11);
    rr(ctx, -r * 0.36, -r * 1.02, r * 0.72, r * 0.3, r * 0.12); fillInk(ctx, st.tie, r * 0.09);
    face(ctx, 0, r * 0.1, r * 0.6, 2, { x: 0.3, y: 0 });
  } else if (st.style === 'icecream') {
    ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.2); ctx.lineTo(0, r * 1.25); ctx.lineTo(r * 0.5, r * 0.2); ctx.closePath(); fillInk(ctx, st.cone, r * 0.1);
    ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.02, r * 0.46, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.arc(r * 0.28, -r * 0.02, r * 0.46, 0, TAU); fillInk(ctx, st.hi, r * 0.1);
    ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.46, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    face(ctx, 0, -r * 0.48, r * 0.46, 0, { x: 0.2, y: 0.3 });
  } else if (st.style === 'floss') {
    ink(ctx, r * 0.07); ctx.fillStyle = st.cone; ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.35); ctx.lineTo(0, r * 1.25); ctx.lineTo(r * 0.16, r * 0.35); ctx.closePath(); fillInk(ctx, st.cone, r * 0.09);
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.12, r * 0.56, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.18, r * 0.5, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.52, 0, TAU); fillInk(ctx, st.hi, r * 0.1);
    face(ctx, 0, -r * 0.16, r * 0.52, 0, { x: 0.3, y: 0.3 });
  } else if (st.style === 'cloud') {
    const bob = Math.sin(t * 2) * r * 0.04;
    for (const [dx, dy, rr2] of [[-0.62, 0.16, 0.5], [0, -0.12, 0.68], [0.62, 0.16, 0.5], [0.2, 0.3, 0.52], [-0.3, 0.3, 0.5]]) {
      ctx.beginPath(); ctx.arc(dx * r, dy * r + bob, rr2 * r, 0, TAU); fillInk(ctx, st.body, r * 0.1);
    }
    ctx.beginPath(); ctx.ellipse(0, r * 0.34 + bob, r * 0.9, r * 0.3, 0, 0, TAU); ctx.fillStyle = st.body; ctx.fill();
    face(ctx, 0, r * 0.02 + bob, r * 0.62, 0, { x: 0.3, y: 0.5 });
  } else if (st.style === 'ufo') {
    ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.56, Math.PI, TAU); fillInk(ctx, st.dome, r * 0.1);
    ctx.beginPath(); ctx.ellipse(0, r * 0.02, r * 1.02, r * 0.38, 0, 0, TAU); fillInk(ctx, st.body, r * 0.11);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * r * 0.36, r * 0.1, r * 0.09, 0, TAU); ctx.fillStyle = i % 2 ? '#ffe14d' : '#ff5a8a'; ctx.fill(); }
    face(ctx, 0, -r * 0.22, r * 0.4, 0, { x: 0.1, y: 0.4 });
  }
}

function wheel(ctx, x, y, r, hub) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); fillInk(ctx, '#3a2a4a', r * 0.3);
  ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, TAU); fillInk(ctx, hub || '#d0d0e0', r * 0.16);
}

function drawRide(ctx, r, st, t) {
  const s = st.style;
  if (s === 'scooter' || s === 'bike') {
    const wr = s === 'bike' ? r * 0.32 : r * 0.26;
    wheel(ctx, -r * 0.66, r * 0.62, wr); wheel(ctx, r * 0.66, r * 0.62, wr);
    rr(ctx, -r * 0.68, -r * 0.08, r * 1.36, r * 0.62, r * 0.26); fillInk(ctx, st.body, r * 0.1);
    if (s === 'bike') { rr(ctx, -r * 0.55, -r * 0.42, r * 0.62, r * 0.34, r * 0.14); fillInk(ctx, '#3a2a4a', r * 0.09); }
    ink(ctx, r * 0.1); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.05); ctx.lineTo(r * 0.62, -r * 0.62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.44, -r * 0.64); ctx.lineTo(r * 0.8, -r * 0.64); ink(ctx, r * 0.12); ctx.strokeStyle = INK; ctx.stroke();
    face(ctx, -r * 0.1, r * 0.2, r * 0.6, 0, { x: 0.5, y: 0 });
  } else if (s === 'car' || s === 'bus') {
    const long = s === 'bus' ? 1.5 : 1.0;
    for (const dx of [-0.5, 0.5]) wheel(ctx, dx * r * long, r * 0.56, r * 0.26);
    if (s === 'bus') { rr(ctx, -r * long * 1.0, -r * 0.55, r * long * 2, r * 1.1, r * 0.26); fillInk(ctx, st.body, r * 0.1); }
    else { rr(ctx, -r * 0.98, -r * 0.2, r * 1.96, r * 0.78, r * 0.26); fillInk(ctx, st.body, r * 0.1); }
    rr(ctx, -r * 0.62, -r * 0.82, r * 1.2, r * 0.66, r * 0.22); fillInk(ctx, st.hi, r * 0.1);
    rr(ctx, -r * 0.46, -r * 0.68, r * 0.42, r * 0.38, r * 0.08); fillInk(ctx, '#dff3ff', r * 0.06);
    rr(ctx, r * 0.04, -r * 0.68, r * 0.42, r * 0.38, r * 0.08); fillInk(ctx, '#dff3ff', r * 0.06);
    face(ctx, -r * 0.15, r * 0.24, r * 0.56, 0, { x: 0.6, y: 0 });
    glaze(ctx, 0, r * 0.2, r * 0.8, 'rgba(255,255,255,0.4)');
  } else if (s === 'cart') {
    wheel(ctx, -r * 0.5, r * 0.6, r * 0.24); wheel(ctx, r * 0.5, r * 0.6, r * 0.24);
    rr(ctx, -r * 0.72, -r * 0.12, r * 1.44, r * 0.72, r * 0.14); fillInk(ctx, st.body, r * 0.1);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.85 + i * r * 0.5, -r * 0.82); ctx.lineTo(-r * 0.6 + i * r * 0.5, -r * 0.82); ctx.lineTo(-r * 0.44 + i * r * 0.5, -r * 0.24); ctx.lineTo(-r * 0.69 + i * r * 0.5, -r * 0.24); ctx.closePath(); fillInk(ctx, i % 2 ? st.top : st.hi, r * 0.08); }
    rr(ctx, -r * 0.9, -r * 0.9, r * 1.8, r * 0.18, r * 0.08); fillInk(ctx, st.body, r * 0.08);
    face(ctx, 0, r * 0.2, r * 0.56, 0, { x: 0.3, y: 0.2 });
  } else if (s === 'boat') {
    ctx.beginPath(); ctx.moveTo(-r * 1.0, r * 0.1); ctx.lineTo(r * 1.0, r * 0.1); ctx.lineTo(r * 0.62, r * 0.8); ctx.lineTo(-r * 0.62, r * 0.8); ctx.closePath(); fillInk(ctx, st.body, r * 0.1);
    ink(ctx, r * 0.09); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, r * 0.1); ctx.lineTo(0, -r * 0.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.08, -r * 0.9); ctx.lineTo(r * 0.86, -r * 0.2); ctx.lineTo(r * 0.08, -r * 0.1); ctx.closePath(); fillInk(ctx, st.sail, r * 0.09);
    ctx.beginPath(); ctx.moveTo(-r * 0.08, -r * 0.72); ctx.lineTo(-r * 0.6, -r * 0.18); ctx.lineTo(-r * 0.08, -r * 0.1); ctx.closePath(); fillInk(ctx, st.hi, r * 0.09);
    face(ctx, -r * 0.02, r * 0.46, r * 0.5, 0, { x: 0.3, y: 0.2 });
  } else if (s === 'cable') {
    ink(ctx, r * 0.1); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, -r * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 1.02); ctx.lineTo(r * 0.5, -r * 1.02); ink(ctx, r * 0.12); ctx.strokeStyle = INK; ctx.stroke();
    rr(ctx, -r * 0.78, -r * 0.5, r * 1.56, r * 1.36, r * 0.26); fillInk(ctx, st.body, r * 0.11);
    rr(ctx, -r * 0.56, -r * 0.3, r * 1.12, r * 0.46, r * 0.1); fillInk(ctx, '#dff3ff', r * 0.08);
    face(ctx, 0, r * 0.42, r * 0.52, 0, { x: 0.3, y: 0.2 });
  } else if (s === 'plane') {
    ctx.beginPath(); ctx.moveTo(-r * 0.2, r * 0.1); ctx.lineTo(-r * 1.1, r * 0.62); ctx.lineTo(r * 0.2, r * 0.4); ctx.closePath(); fillInk(ctx, st.wing, r * 0.1);
    ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(-r * 0.9, -r * 0.6); ctx.lineTo(r * 0.2, -r * 0.3); ctx.closePath(); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.0, r * 0.46, 0, 0, TAU); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(-r * 0.86, -r * 0.14); ctx.lineTo(-r * 1.22, -r * 0.62); ctx.lineTo(-r * 0.7, -r * 0.3); ctx.closePath(); fillInk(ctx, st.wing, r * 0.09);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * r * 0.3, -r * 0.02, r * 0.12, 0, TAU); fillInk(ctx, '#8bd4ff', r * 0.06); }
    face(ctx, r * 0.48, r * 0.02, r * 0.46, 0, { x: 0.6, y: 0 });
  }
}

function drawHome(ctx, r, st, t) {
  const s = st.style;
  if (s === 'ferris') {
    const rot = t * 0.35;
    ink(ctx, r * 0.1); ctx.strokeStyle = INK;
    for (const dx of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(dx * r, r * 1.05); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.86, 0, TAU); ink(ctx, r * 0.14); ctx.strokeStyle = INK; ctx.stroke();
    const cols = [st.roof, st.roof2, st.body, st.hi];
    for (let i = 0; i < 8; i++) {
      const a = rot + (i / 8) * TAU, cx = Math.cos(a) * r * 0.86, cy = -r * 0.1 + Math.sin(a) * r * 0.86;
      ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(cx, cy); ink(ctx, r * 0.05); ctx.strokeStyle = 'rgba(42,26,58,.45)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.2, 0, TAU); fillInk(ctx, cols[i % 4], r * 0.08);
    }
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.3, 0, TAU); fillInk(ctx, st.roof, r * 0.09);
    face(ctx, 0, -r * 0.1, r * 0.4, 0, { x: 0.3, y: 0 });
  } else if (s === 'tent') {
    ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.lineTo(r * 1.02, r * 0.9); ctx.lineTo(-r * 1.02, r * 0.9); ctx.closePath(); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.lineTo(r * 0.44, r * 0.9); ctx.lineTo(-r * 0.44, r * 0.9); ctx.closePath(); fillInk(ctx, st.roof2, r * 0.08);
    ctx.beginPath(); ctx.moveTo(0, -r * 0.3); ctx.lineTo(r * 0.26, r * 0.9); ctx.lineTo(-r * 0.26, r * 0.9); ctx.closePath(); fillInk(ctx, '#5a2a4a', r * 0.08);
    ink(ctx, r * 0.08); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.lineTo(0, -r * 1.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.lineTo(r * 0.32, -r * 1.25); ctx.lineTo(0, -r * 1.15); ctx.closePath(); fillInk(ctx, st.roof, r * 0.07);
    face(ctx, 0, -r * 0.42, r * 0.42, 0, { x: 0.2, y: 0.4 });
  } else if (s === 'castle') {
    rr(ctx, -r * 0.9, -r * 0.1, r * 1.8, r * 1.0, r * 0.06); fillInk(ctx, st.body, r * 0.1);
    for (const dx of [-0.66, 0.66]) { rr(ctx, dx * r - r * 0.26, -r * 0.6, r * 0.52, r * 1.5, r * 0.06); fillInk(ctx, st.body, r * 0.1); ctx.beginPath(); ctx.moveTo(dx * r - r * 0.34, -r * 0.6); ctx.lineTo(dx * r, -r * 1.05); ctx.lineTo(dx * r + r * 0.34, -r * 0.6); ctx.closePath(); fillInk(ctx, st.roof, r * 0.09); }
    ctx.beginPath(); ctx.arc(0, r * 0.44, r * 0.3, Math.PI, TAU); ctx.lineTo(r * 0.3, r * 0.9); ctx.lineTo(-r * 0.3, r * 0.9); ctx.closePath(); fillInk(ctx, st.roof, r * 0.08);
    face(ctx, 0, -r * 0.02, r * 0.44, 0, { x: 0.3, y: 0.4 });
  } else if (s === 'stall') {
    rr(ctx, -r * 0.86, -r * 0.1, r * 1.72, r * 1.0, r * 0.08); fillInk(ctx, st.body, r * 0.1);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.96 + i * r * 0.38, -r * 0.66); ctx.lineTo(-r * 0.74 + i * r * 0.38, -r * 0.66); ctx.lineTo(-r * 0.62 + i * r * 0.38, -r * 0.14); ctx.lineTo(-r * 0.84 + i * r * 0.38, -r * 0.14); ctx.closePath(); fillInk(ctx, i % 2 ? st.roof : st.roof2, r * 0.07); }
    rr(ctx, -r * 0.96, -r * 0.78, r * 1.92, r * 0.2, r * 0.08); fillInk(ctx, st.roof, r * 0.08);
    face(ctx, 0, r * 0.34, r * 0.5, 0, { x: 0.3, y: 0.2 });
  } else {
    // house / cabin
    rr(ctx, -r * 0.8, -r * 0.08, r * 1.6, r * 0.98, r * 0.08); fillInk(ctx, st.body, r * 0.1);
    ctx.beginPath(); ctx.moveTo(-r * 1.02, -r * 0.04); ctx.lineTo(0, -r * 1.0); ctx.lineTo(r * 1.02, -r * 0.04); ctx.closePath(); fillInk(ctx, st.roof, r * 0.11);
    rr(ctx, r * 0.24, r * 0.18, r * 0.36, r * 0.72, r * 0.06); fillInk(ctx, s === 'cabin' ? st.roof : '#8a5a3a', r * 0.07);
    rr(ctx, -r * 0.56, r * 0.16, r * 0.46, r * 0.4, r * 0.06); fillInk(ctx, '#bfe8ff', r * 0.07);
    face(ctx, -r * 0.1, r * 0.5, r * 0.46, 0, { x: 0.4, y: 0 });
  }
}

function drawSpike(ctx, r, st, t) {
  const thorns = st.thorns || 9;
  const puff = 1 + Math.sin(t * 6) * 0.03;
  ctx.save(); ctx.scale(puff, puff);
  if (st.tall) {
    // a tall pointed hazard (antenna, rocket, firework, icicle)
    ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.lineTo(r * 0.62, r * 0.75); ctx.lineTo(-r * 0.62, r * 0.75); ctx.closePath(); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.lineTo(r * 0.28, -r * 0.5); ctx.lineTo(-r * 0.28, -r * 0.5); ctx.closePath(); fillInk(ctx, st.tips, r * 0.08);
    if (st.top === 'cone') { ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.75); ctx.lineTo(-r * 0.9, r * 0.98); ctx.lineTo(-r * 0.3, r * 0.9); ctx.closePath(); fillInk(ctx, st.hi, r * 0.08); }
    face(ctx, 0, r * 0.25, r * 0.5, 2, { x: 0, y: 0.3 });
    glaze(ctx, 0, 0.2 * r, r * 0.6, 'rgba(255,255,255,0.35)');
  } else if (st.nose) {
    ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 0.1); ctx.lineTo(r * 1.95, r * 0.18); ctx.lineTo(r * 0.4, r * 0.44); ctx.closePath(); fillInk(ctx, st.tips, r * 0.1);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.62, 0, 0, TAU); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.4); ctx.lineTo(-r * 0.95, -r * 0.95); ctx.lineTo(-r * 0.1, -r * 0.55); ctx.closePath(); fillInk(ctx, st.hi, r * 0.09);
    face(ctx, r * 0.1, 0, r * 0.5, 2, { x: 0.5, y: 0 });
  } else if (st.wings) {
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(side * r * 1.25, -r * 0.55 + Math.sin(t * 7) * r * 0.12); ctx.lineTo(side * r * 0.75, r * 0.3); ctx.closePath(); fillInk(ctx, st.hi, r * 0.1); }
    ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.55, r * 0.72, 0, 0, TAU); fillInk(ctx, st.body, r * 0.11);
    ctx.beginPath(); ctx.moveTo(r * 0.26, 0); ctx.lineTo(r * 0.95, r * 0.2); ctx.lineTo(r * 0.26, r * 0.34); ctx.closePath(); fillInk(ctx, st.tips, r * 0.09);
    face(ctx, -r * 0.04, -r * 0.06, r * 0.5, 2, { x: 0.5, y: 0 });
  } else {
    ctx.beginPath();
    for (let i = 0; i < thorns * 2; i++) {
      const a = (i / (thorns * 2)) * TAU - Math.PI / 2, rad = i % 2 === 0 ? r * 1.24 : r * 0.86;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); fillInk(ctx, st.body, r * 0.11);
    for (let i = 0; i < thorns; i++) {
      const a = (i / thorns) * TAU - Math.PI / 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, r * 0.13, 0, TAU); fillInk(ctx, st.tips, r * 0.06);
    }
    if (st.leaf) { ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.95); ctx.quadraticCurveTo(-r * 0.3, -r * 1.7, r * 0.25, -r * 1.55); ctx.quadraticCurveTo(r * 0.15, -r * 1.05, -r * 0.2, -r * 0.95); fillInk(ctx, st.leaf, r * 0.08); }
    face(ctx, 0, r * 0.02, r * 0.6, 2, { x: 0, y: 0.2 });
    glaze(ctx, 0, 0, r * 0.6, 'rgba(255,255,255,0.3)');
  }
  ctx.restore();
}

// Draws one thing (item or hazard) centred at x, y, rotated by rot, at radius r.
export function drawThing(ctx, kind, x, y, r, rot, t, extra) {
  const def = THINGS[kind]; if (!def) return;
  const st = def.st;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  if (extra && extra.sx) ctx.scale(extra.sx, extra.sy || 1);
  if (def.art === 'ball') drawBall(ctx, r, st, t);
  else if (def.art === 'critter') drawCritter(ctx, r, st, t);
  else if (def.art === 'plant') drawPlant(ctx, r, st, t);
  else if (def.art === 'thing') drawThingArchetype(ctx, r, st, t);
  else if (def.art === 'ride') drawRide(ctx, r, st, t);
  else if (def.art === 'home') drawHome(ctx, r, st, t);
  else drawSpike(ctx, r, st, t);
  ctx.restore();
}

// The bubble itself: a jelly ball of gum with a rainbow skin, two shine spots and a shine ring.
export function drawBubble(ctx, x, y, r, o) {
  o = o || {};
  const tint = o.tint || '#ff7bb0';
  const t = o.t || 0;
  const sq = o.squeeze || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.4) * 0.025 + (o.rot || 0));
  ctx.scale(1 + sq, 1 - sq);
  const g = ctx.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.05, 0, 0, r * 1.02);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.28, rgba(tint, 0.34));
  g.addColorStop(0.78, rgba(tint, 0.52));
  g.addColorStop(1, rgba(tint, 0.82));
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
  // rainbow skin
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  const hues = o.rainbow ? ['#ff5a5a', '#ffb03a', '#ffe14d', '#5ee6a0', '#4bb6ff', '#a26bff'] : [tint, '#ffffff', tint];
  ctx.lineWidth = Math.max(4, r * 0.1);
  for (let i = 0; i < hues.length; i++) {
    const a0 = t * 0.5 + i * (TAU / hues.length);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.86, a0, a0 + TAU / hues.length * 0.92);
    ctx.strokeStyle = rgba(hues[i], 0.5); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.lineWidth = Math.max(3, r * 0.045); ctx.strokeStyle = rgba('#ffffff', 0.85); ctx.stroke();
  ink(ctx, Math.max(2.5, r * 0.035)); ctx.strokeStyle = INK; ctx.stroke();
  // gloss
  ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.46, r * 0.3, r * 0.15, -0.7, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  ctx.beginPath(); ctx.arc(-r * 0.16, -r * 0.66, r * 0.07, 0, TAU); ctx.fill();
  if (o.warn > 0) {
    ctx.beginPath(); ctx.arc(0, 0, r * 1.06, 0, TAU);
    ctx.lineWidth = Math.max(5, r * 0.09); ctx.strokeStyle = 'rgba(255,70,70,' + (0.35 + 0.55 * Math.abs(Math.sin(t * 18))) + ')'; ctx.stroke();
  }
  ctx.restore();
}

// The kid at the bottom corner of the HUD: puffed cheeks that swell with the bubble, and a cheeky wink on a gulp.
export function drawKid(ctx, x, y, r, blow, gulpT, t) {
  ctx.save(); ctx.translate(x, y);
  // pigtails
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * r * 0.95, -r * 0.15, r * 0.36, 0, TAU); fillInk(ctx, '#3a2a5a', r * 0.12);
    ctx.beginPath(); ctx.arc(side * r * 1.05, r * 0.22, r * 0.2, 0, TAU); fillInk(ctx, '#ff5a8a', r * 0.1);
  }
  // hair + face
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); fillInk(ctx, '#ffd9b0', r * 0.12);
  ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 1.02, Math.PI * 1.06, Math.PI * 1.94); ctx.lineTo(r * 0.86, -r * 0.18); ctx.quadraticCurveTo(0, -r * 0.6, -r * 0.86, -r * 0.18); ctx.closePath(); fillInk(ctx, '#3a2a5a', r * 0.12);
  // cheeks puffed out with the blow
  const p = 0.72 + blow * 0.5;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * r * 0.46 * p, r * 0.28, r * 0.3 * p, 0, TAU); ctx.fillStyle = 'rgba(255,120,140,' + (0.55 + 0.35 * blow) + ')'; ctx.fill(); }
  // eyes
  ink(ctx, r * 0.12);
  if (gulpT > 0) { for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * r * 0.36 - r * 0.14, r * 0.02); ctx.lineTo(side * r * 0.36, -r * 0.1); ctx.lineTo(side * r * 0.36 + r * 0.14, r * 0.02); ctx.stroke(); } }
  else { for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * r * 0.34, -r * 0.04, r * 0.13, 0, TAU); ctx.fillStyle = INK; ctx.fill(); ctx.beginPath(); ctx.arc(side * r * 0.34 - r * 0.04, -r * 0.09, r * 0.05, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); } }
  // mouth: pursed to blow, wide when swallowing
  ink(ctx, r * 0.12); ctx.strokeStyle = INK;
  if (gulpT > 0) { ctx.beginPath(); ctx.arc(0, r * 0.4, r * 0.22, 0, TAU); ctx.fillStyle = '#e0405a'; ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(0, r * 0.42, r * 0.13 + blow * r * 0.06, r * 0.13, 0, 0, TAU); ctx.fillStyle = '#e0405a'; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

// The backdrop of a place: sky, a far skyline, and the ground. Everything is simple, big shapes.
export function drawBackdrop(ctx, def, t, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, def.sky[0]); sky.addColorStop(1, def.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const id = def.id;
  const groundY = h * (id === 'space' ? 1.02 : 0.86);
  if (id === 'space') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5 + 40) % w, sy = ((i * 79.3 + 11) % 1) * h;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.globalAlpha = tw; ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i % 3), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // far planets
    ctx.fillStyle = 'rgba(255,160,80,.55)'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.2, 70, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(120,200,255,.35)'; ctx.beginPath(); ctx.arc(w * 0.14, h * 0.32, 44, 0, TAU); ctx.fill();
    // the little earth far below
    ctx.fillStyle = 'rgba(60,150,255,.8)'; ctx.beginPath(); ctx.arc(w * 0.5, groundY + 200, 300, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(90,210,120,.85)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(w * (0.18 + i * 0.13), groundY + 150 - (i % 2) * 40, 46, 22, i * 0.6, 0, TAU); ctx.fill(); }
    return;
  }
  if (id === 'garden') { cloudStrip(ctx, t, w, h, '#ffffff', 0.55); hillRow(ctx, w, groundY, 0.34 * h, '#9bea9b', 0.7, 2.2, true); hillRow(ctx, w, groundY, 0.2 * h, '#7fdc86', 0.9, 1.6, true); }
  else if (id === 'street') { cloudStrip(ctx, t, w, h, '#ffffff', 0.5); hillRow(ctx, w, groundY, 0.46 * h, '#a9a3c4', 0.55, 3); hillRow(ctx, w, groundY, 0.3 * h, '#8a86a9', 0.9, 2.4); }
  else if (id === 'market') { sunDot(ctx, w * 0.8, h * 0.16, 62, '#fff2a0'); hillRow(ctx, w, groundY, 0.34 * h, '#e6b078', 0.9, 2.2); awnings(ctx, w, groundY - 40, t); }
  else if (id === 'beach') { sunDot(ctx, w * 0.78, h * 0.16, 64, '#fff6b0'); seaWaves(ctx, w, h * 0.66, t, '#2bbad6', '#7fe6f5'); }
  else if (id === 'city') { sunDot(ctx, w * 0.76, h * 0.2, 80, '#fff0a0'); hillRow(ctx, w, groundY, 0.56 * h, '#8a6fa8', 0.6, 5); hillRow(ctx, w, groundY, 0.4 * h, '#6a4f8a', 0.95, 3.4); }
  else if (id === 'fair') { stars(ctx, w, h * 0.6); hillRow(ctx, w, groundY, 0.36 * h, '#9b5fc0', 0.6, 2.4, true); ferrisFar(ctx, w * 0.2, h * 0.62, 120, t, '#ffb03a'); ferrisFar(ctx, w * 0.86, h * 0.56, 96, -t, '#ff7bb0'); }
  else if (id === 'mountain') { cloudStrip(ctx, t, w, h, '#ffffff', 0.5); peakRow(ctx, w, groundY, 0.55 * h, '#cfe2f7', '#ffffff'); }
  // ground
  ctx.fillStyle = def.ground; ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, groundY, w, 14);
  if (id === 'street' || id === 'city') { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) ctx.fillRect(i * 84 + 20, groundY + 52, 44, 10); }
  if (id === 'beach') { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(60 + i * 130, groundY + 40, 26, 0, TAU); ctx.fill(); } }
}

function cloudStrip(ctx, t, w, h, col, a) {
  ctx.fillStyle = col; ctx.globalAlpha = a;
  for (let i = 0; i < 5; i++) {
    const cw = 120 + (i % 3) * 70, cx = ((i * 190 + t * (10 + i * 4)) % (w + 300)) - 150, cy = 90 + (i % 3) * 90;
    ctx.beginPath();
    for (const [dx, dy, r] of [[-cw * 0.4, 0, cw * 0.34], [0, -cw * 0.18, cw * 0.46], [cw * 0.4, 0, cw * 0.34]]) { ctx.moveTo(cx + dx + r, cy + dy); ctx.arc(cx + dx, cy + dy, r, 0, TAU); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function hillRow(ctx, w, groundY, hgt, col, at, step, round) {
  ctx.fillStyle = col;
  const n = Math.ceil(w / (110 * step)) + 2;
  for (let i = 0; i < n; i++) {
    const x = i * 110 * step + (i % 2) * 40, top = groundY - hgt * (0.55 + ((i * 37) % 7) / 12) * at;
    if (round) {
      ctx.beginPath(); ctx.ellipse(x + 45 * step, groundY + 10, 110 * step, groundY - top, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.ellipse(x + 10 * step, top + (groundY - top) * 0.35, 26 * step, 12 * step, -0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = col; continue;
    }
    ctx.fillRect(x, top, 90 * step * 0.9, groundY - top + 6);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    for (let k = 0; k < 2; k++) ctx.fillRect(x + 12 + (k % 2) * 34 * step, top + 26 + k * 40, 14 * step, 18);
    ctx.fillStyle = col;
  }
}
function peakRow(ctx, w, groundY, hgt, col, snow) {
  for (let i = 0; i < 5; i++) {
    const cx = i * 190 - 30 + (i % 2) * 60, base = groundY + 10, hh = hgt * (0.6 + ((i * 53) % 5) / 9);
    ctx.beginPath(); ctx.moveTo(cx - 170, base); ctx.lineTo(cx, base - hh); ctx.lineTo(cx + 170, base); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 52, base - hh * 0.66); ctx.lineTo(cx, base - hh); ctx.lineTo(cx + 52, base - hh * 0.66); ctx.lineTo(cx + 20, base - hh * 0.6); ctx.lineTo(cx, base - hh * 0.7); ctx.lineTo(cx - 20, base - hh * 0.6); ctx.closePath(); ctx.fillStyle = snow; ctx.fill();
  }
}
function sunDot(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
function seaWaves(ctx, w, y, t, c1, c2) {
  ctx.fillStyle = c1; ctx.fillRect(0, y, w, 400);
  ctx.fillStyle = c2;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath(); ctx.moveTo(-20, y + 16 + k * 38);
    for (let x = -20; x <= w + 20; x += 40) ctx.lineTo(x, y + 16 + k * 38 + Math.sin(x * 0.02 + t * 1.6 + k) * 9);
    ctx.lineTo(w + 20, y + 30 + k * 38); ctx.lineTo(-20, y + 30 + k * 38); ctx.closePath(); ctx.fill();
  }
}
function stars(ctx, w, h) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.3 + ((i * 7) % 10) / 15; ctx.beginPath(); ctx.arc((i * 173) % w, ((i * 97) % h) / 1.6, 2.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
function awnings(ctx, w, y, t) {
  for (let i = 0; i < 5; i++) {
    const x = i * 150 - 10, c = ['#ff7a5a', '#ffd15a', '#5ad1a0', '#ff8fc0', '#8fa8ff'][i % 5];
    ctx.fillStyle = '#c08a5a'; ctx.fillRect(x + 14, y, 104, 90);
    ctx.fillStyle = c; ctx.fillRect(x, y - 20, 132, 26);
    ctx.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 8 + k * 34, y - 20, 14, 26);
  }
}
function ferrisFar(ctx, x, y, r, t, col) {
  ctx.globalAlpha = 0.5; ctx.strokeStyle = col; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = t * 0.4 + i * TAU / 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 12, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
}
