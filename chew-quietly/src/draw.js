// Everything the player sees: classroom, teacher, kid, desk, effects. All shapes are drawn in code.
import { W, H } from './sim.js';
import { drawSnack, rr, circ, ell, poly, paint, TAU, INK } from './snacks.js';

export { rr, circ, ell, poly, paint, TAU, INK };

// --- small helpers ---------------------------------------------------------
export function text(ctx, str, x, y, size, fill, stroke, align) {
  ctx.save();
  ctx.font = '900 ' + size + 'px "Titan One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = Math.max(4, size * 0.16); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = fill || '#fff'; ctx.fillText(str, x, y);
  ctx.restore();
}

// --- room ------------------------------------------------------------------
function windowView(ctx, x, y, w, h, t, night) {
  rr(ctx, x - 8, y - 8, w + 16, h + 16, 12); paint(ctx, '#f7f1e3', 7);
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  if (night) { sky.addColorStop(0, '#1c2450'); sky.addColorStop(1, '#3b3f7a'); } else { sky.addColorStop(0, '#7fd0ff'); sky.addColorStop(1, '#cdefff'); }
  rr(ctx, x, y, w, h, 6); paint(ctx, sky, 5);
  if (night) {
    circ(ctx, x + w * 0.72, y + h * 0.3, 18, '#fff3b0', 0);
    for (let i = 0; i < 5; i++) circ(ctx, x + 14 + ((i * 47) % (w - 20)), y + 20 + ((i * 31) % (h - 30)), 2.5, '#fff', 0);
  } else {
    const sx = x + w * 0.72 + Math.sin(t * 0.3) * 3, sy = y + h * 0.28;
    circ(ctx, sx, sy, 20, '#ffe05a', 0);
    const c = (t * 12) % (w + 60) - 30;
    ell(ctx, x + c, y + h * 0.6, 24, 10, '#ffffff', 0); ell(ctx, x + c + 22, y + h * 0.62, 18, 8, '#ffffff', 0);
  }
  line2(ctx, x + w / 2, y, x + w / 2, y + h, 6, '#f7f1e3');
  line2(ctx, x, y + h / 2, x + w, y + h / 2, 6, '#f7f1e3');
}
function line2(ctx, x1, y1, x2, y2, lw, col) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); }

function poster(ctx, x, y, w, h, fill, drawFn, rot) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); if (rot) ctx.rotate(rot);
  rr(ctx, -w / 2, -h / 2, w, h, 8); paint(ctx, fill, 7);
  if (drawFn) drawFn(ctx, w, h);
  ctx.restore();
}

function clock(ctx, x, y, r, t) {
  circ(ctx, x, y, r, '#fff8e8', 7); circ(ctx, x, y, r * 0.82, '#ffe9b8', 3);
  const a = t * 0.6, b = t * 0.08;
  line2(ctx, x, y, x + Math.sin(a) * r * 0.45, y - Math.cos(a) * r * 0.45, 5, INK);
  line2(ctx, x, y, x + Math.sin(b) * r * 0.62, y - Math.cos(b) * r * 0.62, 6, '#e94f4f');
  circ(ctx, x, y, 5, INK, 0);
}

function shelf(ctx, x, y, w, h, cols, seed) {
  rr(ctx, x, y, w, h, 8); paint(ctx, '#8a5a34', 8);
  const rows = Math.max(2, Math.round(h / 62));
  for (let r = 0; r < rows; r++) {
    const ry = y + 10 + r * ((h - 14) / rows);
    rr(ctx, x + 8, ry + 3, w - 16, (h - 14) / rows - 8, 4); paint(ctx, '#6e4426', 3);
    let bx = x + 12;
    for (let i = 0; bx < x + w - 26; i++) {
      const bw = 12 + ((i * 7 + seed * 13 + r * 5) % 12);
      const bh = 30 + ((i * 11 + r * 17 + seed * 5) % 16);
      rr(ctx, bx, ry + ((h - 14) / rows) - bh - 6, bw, bh, 3); paint(ctx, cols[(i + r * 3 + seed) % cols.length], 3);
      bx += bw + 3;
    }
  }
}

// Chalkboard with progressive squiggle "writing"
function board(ctx, p, lines, t, writing) {
  const x = 122, y = 108, w = 476, h = 318;
  rr(ctx, x - 12, y - 12, w + 24, h + 24, 14); paint(ctx, '#9a6a3c', 8);
  rr(ctx, x - 12, y - 12, w + 24, h + 24, 14); paint(ctx, null, 4, '#c9995e');
  rr(ctx, x, y, w, h, 8); paint(ctx, p.board || '#2f5a45', 6);
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,.86)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const rows = Math.min(6, lines);
  for (let r = 0; r < rows; r++) {
    const ry = y + 46 + r * 44; let px = x + 26;
    const wig = Math.sin(t * 7 + r) * (writing && r === rows - 1 ? 4 : 0);
    ctx.beginPath(); ctx.moveTo(px, ry);
    for (let i = 0; i < 13; i++) {
      const nx = px + 30; const ny = ry + ((((r * 7 + i * 3) % 5) - 2) * 5) + ((r === rows - 1 && i === 12) ? wig : 0);
      ctx.quadraticCurveTo(px + 15, ry - 9 + ((i + r) % 3) * 7, nx, ny); px = nx;
      if (px > x + w - 40) break;
    }
    ctx.stroke();
  }
  ctx.restore();
  rr(ctx, x - 6, y + h + 4, w + 12, 16, 6); paint(ctx, '#c9995e', 6);
  // chalk + eraser on the ledge
  rr(ctx, x + w * 0.3, y + h - 10, 36, 12, 4); paint(ctx, '#fffdf2', 4);
  rr(ctx, x + w * 0.62, y + h - 14, 50, 20, 5); paint(ctx, '#ff8fb8', 5);
}

export function drawRoom(ctx, place, o) {
  const t = o.t || 0;
  ctx.save();
  // wall
  const wg = ctx.createLinearGradient(0, 0, 0, 760);
  wg.addColorStop(0, place.wall); wg.addColorStop(1, place.wall2);
  ctx.fillStyle = wg; ctx.fillRect(0, 0, W, 760);
  // wainscot
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, 648, W, 112);
  ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(0, 640, W, 10);
  // floor
  const fg = ctx.createLinearGradient(0, 760, 0, H);
  fg.addColorStop(0, place.floor); fg.addColorStop(1, place.floor2);
  ctx.fillStyle = fg; ctx.fillRect(0, 760, W, H - 760);
  line2(ctx, 0, 760, W, 760, 8, 'rgba(0,0,0,.25)');

  board(ctx, place, o.lines === undefined ? 2 : o.lines, t, !!o.writing);
  const kind = place.props;
  const night = o.night;
  if (kind === 'class') {
    windowView(ctx, 16, 96, 84, 190, t, night);
    windowView(ctx, 620, 96, 84, 190, t, night);
    poster(ctx, 604, 330, 96, 116, '#fff8e8', (c, w, h) => { text(c, 'A', -24, -26, 34, '#e94f4f'); text(c, 'B', 22, -26, 34, '#3a9be8'); circ(c, -24, 24, 16, '#ffd23a', 4); poly(c, [[6, 40], [38, 40], [22, 8]], '#7bc950', 4); }, 0.05);
    poster(ctx, 26, 330, 92, 112, '#ffe9b8', (c, w, h) => { text(c, '1+1', 0, -16, 26, '#7a4530'); text(c, '=2', 0, 20, 30, '#e94f4f'); }, -0.05);
  } else if (kind === 'library') {
    shelf(ctx, 6, 250, 108, 390, ['#e94f4f', '#5a9be8', '#ffd23a', '#7bc950', '#b44bd6', '#ff8fb8'], 1);
    shelf(ctx, 606, 250, 108, 390, ['#5a9be8', '#ffd23a', '#7bc950', '#e94f4f', '#8a5fd0', '#ffb05a'], 4);
    poster(ctx, 26, 110, 70, 86, '#fff8e8', (c) => { text(c, 'SHH', 0, 0, 26, '#e94f4f'); }, -0.04);
  } else if (kind === 'art') {
    // easels with paintings
    const paintEasel = (ex, cols, seed) => {
      line2(ctx, ex - 46, 660, ex, 470, 10, '#9a6a3c'); line2(ctx, ex + 46, 660, ex, 470, 10, '#9a6a3c'); line2(ctx, ex, 650, ex, 470, 10, '#b07c48');
      rr(ctx, ex - 56, 480, 112, 92, 6); paint(ctx, '#fff8e8', 7);
      for (let i = 0; i < 5; i++) circ(ctx, ex - 30 + ((i * 37 + seed * 23) % 62), 500 + ((i * 29 + seed * 11) % 56), 16, cols[(i + seed) % cols.length], 3);
    };
    paintEasel(80, ['#ff6f91', '#ffd23a', '#5ad1ff', '#7bc950'], 1);
    paintEasel(642, ['#b44bd6', '#ff9f3a', '#5ad1ff', '#e94f4f'], 2);
    [[200, 640, 26, '#ffb3c7'], [560, 600, 22, '#bfe9a8'], [300, 690, 16, '#ffe08a']].forEach(([x, y, r, c]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); });
    poster(ctx, 604, 90, 100, 130, '#fff8e8', (c) => { circ(c, 0, -16, 28, '#ff8fb8', 5); poly(c, [[-30, 16], [30, 16], [0, 48]], '#5ad1ff', 5); }, 0.08);
  } else if (kind === 'canteen') {
    // menu board
    rr(ctx, 598, 160, 110, 224, 12); paint(ctx, '#33262b', 8);
    text(ctx, 'MENU', 653, 188, 26, '#ffd23a');
    ['#ffd23a', '#ff8fb8', '#7bc950', '#5ad1ff', '#ff9f3a'].forEach((c, i) => { rr(ctx, 612, 212 + i * 32, 82, 18, 6); paint(ctx, c, 3); });
    // trays & bunting
    for (let i = 0; i < 9; i++) poly(ctx, [[26 + i * 80, 40], [86 + i * 80, 40], [56 + i * 80, 76]], ['#e94f4f', '#ffd23a', '#5ad1ff', '#7bc950'][i % 4], 4);
    line2(ctx, 0, 42, W, 42, 6, '#8a5a34');
    // counter
    rr(ctx, 596, 560, 130, 210, 14); paint(ctx, '#d8c3a0', 8); rr(ctx, 596, 548, 130, 26, 10); paint(ctx, '#b99b72', 7);
    circ(ctx, 644, 620, 20, '#ff8fb8', 6); circ(ctx, 690, 620, 20, '#ffd23a', 6); ell(ctx, 662, 690, 36, 16, '#fff', 6);
  } else if (kind === 'exam') {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const dx = 72 + c * 220 + (r ? 60 : 0), dy = 690 - r * 0;
      rr(ctx, dx - 56, dy, 112, 18, 6); paint(ctx, '#8a6a4a', 6); rr(ctx, dx - 44, dy + 16, 14, 44, 4); paint(ctx, '#72563a', 5); rr(ctx, dx + 30, dy + 16, 14, 44, 4); paint(ctx, '#72563a', 5);
      rr(ctx, dx - 30, dy - 14, 44, 16, 3); paint(ctx, '#fff', 4);
    }
    poster(ctx, 606, 100, 96, 116, '#fff8e8', (c) => { text(c, 'QUIET', 0, -14, 22, '#e94f4f'); text(c, '!!', 0, 24, 34, '#2b2233'); }, 0.03);
    poster(ctx, 20, 100, 96, 116, '#ffe9b8', (c) => { text(c, 'EXAM', 0, -14, 26, '#7a4530'); text(c, 'TODAY', 0, 22, 20, '#3a9be8'); }, -0.03);
  } else if (kind === 'lab') {
    shelf(ctx, 8, 470, 108, 170, ['#5ad1ff', '#7bc950', '#ff8fb8', '#ffd23a'], 2);
    shelf(ctx, 604, 470, 108, 170, ['#b44bd6', '#5ad1ff', '#ffd23a', '#ff8fb8'], 5);
    for (let i = 0; i < 4; i++) { const bx = 34 + i * 14, by = 650 - ((t * 40 + i * 33) % 130); circ(ctx, bx, by, 8 + (i % 3) * 2, ['#7fe36a', '#5ad1ff', '#ff8fb8'][i % 3], 4); }
    for (let i = 0; i < 4; i++) { const bx = 630 + i * 14, by = 650 - ((t * 34 + i * 41 + 60) % 130); circ(ctx, bx, by, 8 + (i % 3) * 2, ['#5ad1ff', '#ffd23a', '#b8f7a8'][i % 3], 4); }
    poster(ctx, 604, 96, 100, 120, '#fff8e8', (c) => {
      for (let i = 0; i < 4; i++) { rr(c, -36 + (i % 2) * 40, -34 + Math.floor(i / 2) * 36, 30, 28, 4); paint(c, ['#5ad1ff', '#7bc950', '#ffd23a', '#ff8fb8'][i], 3); }
    }, 0.03);
  } else if (kind === 'music') {
    rr(ctx, 24, 500, 120, 250, 10); paint(ctx, '#3b2f4a', 8);
    for (let i = 0; i < 9; i++) { rr(ctx, 30 + i * 12, 590, 9, 96, 2); paint(ctx, '#fff', 0); rr(ctx, 30 + i * 12, 590, 9, 42, 2); paint(ctx, '#2b2233', 0); }
    rr(ctx, 576, 560, 130, 200, 10); paint(ctx, '#5a3d6b', 8);
    for (let i = 0; i < 3; i++) { circ(ctx, 600 + i * 42, 620, 16, '#fff', 5); circ(ctx, 600 + i * 42, 620, 6, '#2b2233', 0); }
    ['\u266A', '\u266B', '\u2669'].forEach((n, i) => text(ctx, n, 90 + i * 260 + Math.sin(t * 1.4 + i) * 10, 210 + (i % 2) * 30 + Math.cos(t * 1.1 + i) * 8, 50, ['#e94f4f', '#3a9be8', '#ffd23a'][i], INK));
  } else { // office
    shelf(ctx, 8, 420, 120, 230, ['#8a5a34', '#b44bd6', '#e94f4f', '#3a9be8', '#ffd23a'], 3);
    rr(ctx, 596, 420, 112, 250, 8); paint(ctx, '#6e4426', 8);
    for (let i = 0; i < 3; i++) { rr(ctx, 608, 436 + i * 74, 88, 60, 6); paint(ctx, '#bfe9ff', 5); drawSnack(ctx, ['trophy', 'cheese', 'cake'][i], 652, 466 + i * 74, 60, 0, {}); }
    poster(ctx, 606, 100, 96, 116, '#fff8e8', (c) => { text(c, 'BEST', 0, -18, 24, '#7a4530'); text(c, 'BOSS', 0, 18, 26, '#e94f4f'); }, 0.03);
  }
  ctx.restore();
}

// --- teacher ---------------------------------------------------------------
export function drawTeacher(ctx, T, o) {
  const t = o.t || 0, kin = o.kin || 0, x = o.x || 360, y = o.y || 700;
  const writing = !!o.writing, watch = !!o.watching, shout = o.shout || 0;
  const bob = writing ? Math.sin(t * 9) * 3 : (watch ? Math.sin(t * 4) * 2 : 0);
  ctx.save();
  ctx.translate(x, y + (o.jump || 0));
  ctx.scale(o.scale || 1, o.scale || 1);
  // shadow
  ell(ctx, 0, 8, 120, 22, 'rgba(0,0,0,.22)', 0);
  // legs / shoes
  rr(ctx, -56, -84, 44, 84, 14); paint(ctx, '#3d3550', 8); rr(ctx, 12, -84, 44, 84, 14); paint(ctx, '#3d3550', 8);
  ell(ctx, -36, 0, 32, 14, '#2b2233', 6); ell(ctx, 34, 0, 32, 14, '#2b2233', 6);
  // body (dress / coat)
  ctx.beginPath(); ctx.moveTo(-68, -90); ctx.lineTo(-80, -268); ctx.quadraticCurveTo(-82, -300, -48, -302); ctx.lineTo(48, -302); ctx.quadraticCurveTo(82, -300, 80, -268); ctx.lineTo(68, -90); ctx.closePath(); paint(ctx, T.top, 9);
  // tie / scarf
  poly(ctx, [[-10, -296], [10, -296], [17, -244], [0, -224], [-17, -244]], T.tie, 6);
  // buttons
  circ(ctx, 0, -160, 6, 'rgba(0,0,0,.3)', 0); circ(ctx, 0, -126, 6, 'rgba(0,0,0,.3)', 0);
  // arms
  const shoulderY = -280;
  if (writing) {
    // raised arm with chalk against the board
    const ax = 92 + Math.sin(t * 7) * 22, ay = -392 + Math.cos(t * 11) * 16;
    ctx.beginPath(); ctx.moveTo(58, shoulderY + 6); ctx.quadraticCurveTo(120, -330, ax, ay); paint(ctx, null, 34, INK);
    ctx.beginPath(); ctx.moveTo(58, shoulderY + 6); ctx.quadraticCurveTo(120, -330, ax, ay); paint(ctx, null, 20, T.top);
    circ(ctx, ax, ay, 16, T.skin, 7);
    line2(ctx, ax + 6, ay - 6, ax + 20, ay - 22, 9, '#fffdf2');
  } else {
    // arms on hips when facing the class
    ctx.beginPath(); ctx.moveTo(-64, shoulderY + 20); ctx.quadraticCurveTo(-118, -230, -76, -176); paint(ctx, null, 32, INK);
    ctx.beginPath(); ctx.moveTo(-64, shoulderY + 20); ctx.quadraticCurveTo(-118, -230, -76, -176); paint(ctx, null, 18, T.top);
    ctx.beginPath(); ctx.moveTo(64, shoulderY + 20); ctx.quadraticCurveTo(118, -230, 76, -176); paint(ctx, null, 32, INK);
    ctx.beginPath(); ctx.moveTo(64, shoulderY + 20); ctx.quadraticCurveTo(118, -230, 76, -176); paint(ctx, null, 18, T.top);
    circ(ctx, -76, -172, 16, T.skin, 7); circ(ctx, 76, -172, 16, T.skin, 7);
  }
  // neck
  rr(ctx, -22, -318, 44, 34, 12); paint(ctx, T.skin, 8);
  // head: turns around by squashing horizontally; back view for kin < 0.5
  const front = kin >= 0.5;
  const sq = 0.42 + 0.58 * Math.abs(Math.cos(kin * Math.PI));
  ctx.save();
  ctx.translate(0, -368 + bob);
  ctx.scale(sq, 1);
  const hx = 0, hy = 0;
  if (!front) {
    circ(ctx, hx, hy, 62, T.hair === 'bald' ? T.skin : T.skin, 9);
    // back of the hair
    if (T.style === 'bald') {
      ctx.beginPath(); ctx.arc(hx, hy, 62, Math.PI * 0.95, Math.PI * 2.05); paint(ctx, null, 12, T.hair);
      circ(ctx, hx, hy - 4, 30, 'rgba(255,255,255,.16)', 0);
    } else if (T.style === 'robot') {
      rr(ctx, -58, -56, 116, 112, 26); paint(ctx, T.skin, 9); rr(ctx, -40, -34, 80, 40, 8); paint(ctx, '#394b5c', 6);
      for (let i = 0; i < 4; i++) circ(ctx, -28 + i * 20, -14 + (i % 2) * 16, 5, '#59e3ff', 0);
    } else {
      ctx.beginPath(); ctx.arc(hx, hy, 64, Math.PI * 0.98, Math.PI * 2.02); ctx.lineTo(58, 12); ctx.quadraticCurveTo(0, 26, -58, 12); ctx.closePath(); paint(ctx, T.hair, 8);
      // ears peeking out, a hint that this is the back of a head
      circ(ctx, -62, 6, 12, T.skin, 7); circ(ctx, 62, 6, 12, T.skin, 7);
    }
    // hat from the back
    hatBack(ctx, T);
  } else {
    circ(ctx, hx, hy, 62, T.skin, 9);
    // ears
    if (T.style !== 'robot') { circ(ctx, -64, 4, 13, T.skin, 7); circ(ctx, 64, 4, 13, T.skin, 7); }
    // hair front
    hatFront(ctx, T);
    if (T.style !== 'robot') {
      // eyes
      const dir = watch ? Math.sin(t * 6) * 5 : 0;
      const ey = watch ? 0 : 4;
      ell(ctx, -22, ey, 12, watch ? 15 : 12, '#fff', 6); ell(ctx, 22, ey, 12, watch ? 15 : 12, '#fff', 6);
      circ(ctx, -22 + (watch ? dir : 0), ey + (watch ? 2 : 3), 6, INK, 0); circ(ctx, 22 + (watch ? dir : 0), ey + (watch ? 2 : 3), 6, INK, 0);
      // brows: angry when watching
      ctx.lineWidth = 9; ctx.strokeStyle = T.brow || INK; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-36, watch ? -14 : -18); ctx.lineTo(-10, watch ? -2 : -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, watch ? -14 : -18); ctx.lineTo(10, watch ? -2 : -22); ctx.stroke();
    } else {
      // robot visor
      rr(ctx, -46, -24, 92, 40, 12); paint(ctx, '#22303c', 7);
      const glow = watch ? '#ff5a4f' : '#59e3ff';
      circ(ctx, -20, -4, 10, glow, 0); circ(ctx, 20, -4, 10, glow, 0);
      rr(ctx, -20, 26, 40, 10, 4); paint(ctx, watch ? '#ff5a4f' : '#7f97a8', 4);
    }
    // mouth
    if (shout > 0.05) { ell(ctx, 0, 38, 22 + 10 * shout, 14 + 16 * shout, '#7a1f2a', 7); ell(ctx, 0, 46 + 6 * shout, 10, 7, '#ff8fb8', 0); }
    else if (watch) { ctx.beginPath(); ctx.moveTo(-18, 38); ctx.lineTo(18, 38); paint(ctx, null, 8, INK); }
    else { ctx.beginPath(); ctx.arc(0, 28, 16, 0.2, Math.PI - 0.2); paint(ctx, null, 8, INK); }
    // glasses
    if (T.glasses) {
      circ(ctx, -22, 2, 20, 'rgba(255,255,255,.25)', 6); circ(ctx, 22, 2, 20, 'rgba(255,255,255,.25)', 6);
      line2(ctx, -2, 2, 2, 2, 6, INK); line2(ctx, -42, 0, -60, -4, 6, INK); line2(ctx, 42, 0, 60, -4, 6, INK);
    }
    // accessories
    if (T.acc === 'whistle') { line2(ctx, -20, 30, 20, 30, 5, '#e94f4f'); rr(ctx, -46, 40, 26, 16, 6); paint(ctx, '#ffd23a', 5); }
    if (T.acc === 'antenna') { line2(ctx, 0, -62, 0, -92, 7, '#4a5a6a'); circ(ctx, 0, -98, 10, watch ? '#ff5a4f' : '#59e3ff', 5); }
  }
  ctx.restore();
  ctx.restore();
}

function hatBack(ctx, T) {
  const top = { bald: -66, bun: -78, beret: -72, cap: -72, short: -68, robot: -62, wild: -78 }[T.style] || -68;
  if (T.style === 'bun') circ(ctx, 0, top + 6, 26, T.hair, 8);
  else if (T.style === 'beret') { ell(ctx, -4, top + 16, 52, 22, T.hair, 8); circ(ctx, 0, top - 4, 8, T.hair, 5); }
  else if (T.style === 'cap') { ctx.beginPath(); ctx.arc(0, top + 28, 56, Math.PI, 0); ctx.closePath(); paint(ctx, T.top === '#e85d3a' ? '#2d5fa8' : T.hair, 8); }
  else if (T.style === 'wild') { for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; poly(ctx, [[Math.cos(a - 0.18) * 52, top + 50 + Math.sin(a - 0.18) * 52], [Math.cos(a) * 82, top + 50 + Math.sin(a) * 82], [Math.cos(a + 0.18) * 52, top + 50 + Math.sin(a + 0.18) * 52]], T.hair, 6); } }
  else if (T.style === 'robot') { line2(ctx, 0, top + 26, 0, top - 12, 8, '#4a5a6a'); circ(ctx, 0, top - 18, 11, '#59e3ff', 5); }
}
function hatFront(ctx, T) {
  if (T.style === 'bun') { ctx.beginPath(); ctx.arc(0, 0, 64, Math.PI * 1.06, Math.PI * 1.94); ctx.closePath(); paint(ctx, T.hair, 8); circ(ctx, 0, -76, 24, T.hair, 8); }
  else if (T.style === 'beret') { ctx.beginPath(); ctx.arc(0, 0, 64, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); paint(ctx, T.hair, 8); ell(ctx, -6, -66, 50, 20, T.hair, 8); circ(ctx, 0, -86, 8, T.hair, 5); }
  else if (T.style === 'cap') { ctx.beginPath(); ctx.arc(0, 0, 64, Math.PI, 0); ctx.closePath(); paint(ctx, '#2d5fa8', 8); rr(ctx, -8, -14, 70, 14, 7); paint(ctx, '#1e4780', 6); circ(ctx, 0, -36, 10, '#ffd23a', 4); }
  else if (T.style === 'short') { ctx.beginPath(); ctx.arc(0, 0, 64, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); paint(ctx, T.hair, 8); line2(ctx, 30, -44, 58, -32, 8, T.hair); }
  else if (T.style === 'wild') { for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; poly(ctx, [[Math.cos(a - 0.2) * 52, Math.sin(a - 0.2) * 52 - 18], [Math.cos(a) * 88, Math.sin(a) * 88 - 18], [Math.cos(a + 0.2) * 52, Math.sin(a + 0.2) * 52 - 18]], T.hair, 6); } }
  else if (T.style === 'bald') { ctx.beginPath(); ctx.arc(-46, -18, 20, Math.PI * 0.5, Math.PI * 1.6); paint(ctx, null, 10, T.hair); ctx.beginPath(); ctx.arc(46, -18, 20, -Math.PI * 0.6, Math.PI * 0.5); paint(ctx, null, 10, T.hair); }
  else if (T.style === 'robot') { line2(ctx, 0, -62, 0, -92, 8, '#4a5a6a'); circ(ctx, 0, -98, 11, '#59e3ff', 5); }
}

// --- kid -------------------------------------------------------------------
export function drawKid(ctx, look, o) {
  const t = o.t || 0, x = o.x || 360, y = o.y || 735;
  const chew = o.chew || 0;             // bite progress 0..1
  const mood = o.mood || 'idle';        // idle | chew | gulp | caught | happy
  const puff = o.puff || 0;             // 0..1.4 cheek bulge
  const lookUp = o.lookUp ? 1 : 0;
  const scared = mood === 'caught' ? 1 : 0;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.2) * 3 + (mood === 'gulp' ? -6 : 0));
  // torso
  rr(ctx, -112, 70, 224, 150, 44); paint(ctx, look.color, 9);
  rr(ctx, -112, 70, 224, 150, 44); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(-112, 150, 224, 90); ctx.restore();
  // collar
  poly(ctx, [[-36, 74], [36, 74], [0, 112]], '#fff', 7);
  // neck
  rr(ctx, -24, 46, 48, 40, 12); paint(ctx, '#f6c9a0', 8);
  // ears
  circ(ctx, -96, 6, 18, '#f6c9a0', 8); circ(ctx, 96, 6, 18, '#f6c9a0', 8);
  // head
  ell(ctx, 0, 0, 98, 88, '#f6c9a0', 10);
  // hair fringe
  ctx.beginPath(); ctx.moveTo(-92, -18); ctx.quadraticCurveTo(-70, -80, 0, -86); ctx.quadraticCurveTo(70, -80, 92, -18); ctx.quadraticCurveTo(50, -44, 16, -34); ctx.quadraticCurveTo(-20, -50, -92, -18); ctx.closePath(); paint(ctx, '#4b3324', 8);
  // cheeks (puff up with chewing)
  const cr = 20 + 34 * Math.min(1.3, puff);
  ell(ctx, -66 - puff * 8, 30, cr, cr * 0.82, '#ff9f8a', 0);
  ell(ctx, 66 + puff * 8, 30, cr, cr * 0.82, '#ff9f8a', 0);
  ell(ctx, -66 - puff * 8, 30, cr, cr * 0.82, null, 6, '#e07a66');
  ell(ctx, 66 + puff * 8, 30, cr, cr * 0.82, null, 6, '#e07a66');
  // shine
  ell(ctx, -70 - puff * 10, 20, 9, 6, 'rgba(255,255,255,.55)', 0);
  // eyes
  const ex = 36, ey = -8;
  if (mood === 'happy' || (mood === 'chew' && chew > 0.5 && chew < 0.85)) {
    ctx.beginPath(); ctx.arc(-ex, ey, 16, Math.PI * 0.1, Math.PI * 0.9, true); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 16, Math.PI * 0.1, Math.PI * 0.9, true); ctx.stroke();
  } else {
    const r = scared ? 22 : 17;
    circ(ctx, -ex, ey - lookUp * 4, r, '#fff', 7); circ(ctx, ex, ey - lookUp * 4, r, '#fff', 7);
    const px = lookUp ? -3 : 0, py = lookUp ? -9 : 2;
    circ(ctx, -ex + px, ey + py, scared ? 6 : 8, INK, 0); circ(ctx, ex + px, ey + py, scared ? 6 : 8, INK, 0);
    circ(ctx, -ex + px - 3, ey + py - 4, 3, '#fff', 0); circ(ctx, ex + px - 3, ey + py - 4, 3, '#fff', 0);
  }
  // brows when scared
  if (scared) { line2(ctx, -54, -38, -22, -30, 8, INK); line2(ctx, 54, -38, 22, -30, 8, INK); }
  // mouth
  const open = mood === 'chew' ? (0.35 + 0.65 * Math.abs(Math.sin(o.chompT || 0))) * (0.6 + 0.6 * chew) : 0;
  if (mood === 'caught') {
    ell(ctx, 0, 36, 26, 22, '#7a1f2a', 8); ell(ctx, 0, 46, 14, 10, '#ff8fb8', 0);
  } else if (mood === 'gulp') {
    ctx.beginPath(); ctx.moveTo(-22, 36); ctx.quadraticCurveTo(0, 22, 22, 36); ctx.quadraticCurveTo(0, 52, -22, 36); ctx.closePath(); paint(ctx, '#7a1f2a', 8);
  } else if (mood === 'happy') {
    ctx.beginPath(); ctx.arc(0, 26, 28, 0.15, Math.PI - 0.15); ctx.closePath(); paint(ctx, '#7a1f2a', 8); ell(ctx, 0, 44, 14, 8, '#ff8fb8', 0);
  } else if (open > 0.1) {
    ell(ctx, 0, 34, 22 + 10 * open, 8 + 20 * open, '#7a1f2a', 8);
    ell(ctx, 0, 38 + 8 * open, 12, 4 + 6 * open, '#ff8fb8', 0);
  } else {
    ctx.beginPath(); ctx.moveTo(-20, 34); ctx.quadraticCurveTo(0, 44, 20, 34); paint(ctx, null, 8, INK);
  }
  // hats
  const hatC = look.hatColor || '#ffd23a';
  if (look.hat === 'cap') {
    ctx.beginPath(); ctx.moveTo(-88, -40); ctx.quadraticCurveTo(0, -130, 88, -40); ctx.closePath(); paint(ctx, look.color === '#ffcb2e' ? '#ffcb2e' : '#e94f4f', 9);
    rr(ctx, 10, -52, 92, 20, 10); paint(ctx, look.color === '#ffcb2e' ? '#e0a92a' : '#c93b3b', 8);
    circ(ctx, 0, -98, 12, hatC, 6);
  } else if (look.hat === 'chef') {
    rr(ctx, -60, -92, 120, 34, 10); paint(ctx, '#fff', 8);
    circ(ctx, -42, -110, 30, '#fff', 8); circ(ctx, 0, -122, 34, '#fff', 8); circ(ctx, 42, -110, 30, '#fff', 8);
    rr(ctx, -14, -96, 28, 20, 6); paint(ctx, '#e94f4f', 5);
  } else if (look.hat === 'ninja') {
    rr(ctx, -98, -50, 196, 34, 12); paint(ctx, '#e94f4f', 8);
    poly(ctx, [[-98, -44], [-150, -12], [-118, 6], [-94, -12]], '#e94f4f', 8);
    rr(ctx, -80, 22, 160, 40, 16); paint(ctx, '#3b3f5c', 7);
  } else if (look.hat === 'astro') {
    ctx.beginPath(); ctx.arc(0, 0, 118, 0, TAU); ctx.fillStyle = 'rgba(160,220,255,.35)'; ctx.fill(); paint(ctx, null, 9, '#bfe9ff');
    rr(ctx, -86, -86, 172, 40, 16); paint(ctx, '#dfe9f5', 8); circ(ctx, 60, -92, 12, '#e94f4f', 5);
    ell(ctx, -52, -60, 24, 12, 'rgba(255,255,255,.7)', 0);
  } else if (look.hat === 'crown') {
    poly(ctx, [[-62, -64], [-72, -118], [-34, -88], [0, -128], [34, -88], [72, -118], [62, -64]], '#ffd23a', 9);
    circ(ctx, 0, -84, 9, '#e94f4f', 4); circ(ctx, -42, -80, 7, '#5ad1ff', 4); circ(ctx, 42, -80, 7, '#5ad1ff', 4);
  }
  ctx.restore();
}

// Desk drawn in front of the kid's lower body.
export function drawDesk(ctx, o) {
  const t = o.t || 0, hit = o.hit || 0, x = o.x || 360;
  ctx.save();
  // top
  rr(ctx, x - 286, 892, 572, 40, 12); paint(ctx, '#e0a766', 10);
  // front panel
  rr(ctx, x - 262, 926, 524, 190, 16); paint(ctx, '#c58a4c', 10);
  rr(ctx, x - 244, 944, 488, 154, 12); paint(ctx, '#d59a5b', 5);
  // doodles on the desk
  ctx.save(); ctx.globalAlpha = 0.55;
  text(ctx, 'A+', -170, 1006, 40, '#8a5a2a'); text(ctx, '\u2665', -90, 1012, 34, '#e94f4f');
  ctx.beginPath(); ctx.moveTo(60, 1000); ctx.quadraticCurveTo(100, 966, 140, 1000); ctx.quadraticCurveTo(180, 1034, 220, 1000); paint(ctx, null, 6, '#8a5a2a');
  ctx.restore();
  // legs
  rr(ctx, x - 246, 1110, 36, 150, 10); paint(ctx, '#a06a35', 9); rr(ctx, x + 210, 1110, 36, 150, 10); paint(ctx, '#a06a35', 9);
  ctx.restore();
}

export { drawSnack };
