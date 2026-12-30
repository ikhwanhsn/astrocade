// Ten backdrops, each the yeti's studio for a stage. Everything is drawn with canvas paths.
import { rgbToCss, mulberry } from './paint.js';

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function hill(ctx, x0, x1, baseY, peak, colour) {
  ctx.fillStyle = colour; ctx.beginPath();
  ctx.moveTo(x0, 1280); ctx.lineTo(x0, baseY);
  ctx.quadraticCurveTo((x0 + x1) / 2, peak, x1, baseY);
  ctx.lineTo(x1, 1280); ctx.closePath(); ctx.fill();
}
function ridge(ctx, pts, colour) {
  ctx.fillStyle = colour; ctx.beginPath();
  ctx.moveTo(pts[0][0], 1280);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], 1280); ctx.closePath(); ctx.fill();
}
function pine(ctx, x, y, s, col, snow) {
  ctx.fillStyle = col;
  for (let i = 0; i < 3; i++) {
    const w = (70 - i * 14) * s, h = 90 * s, ty = y - i * 52 * s;
    ctx.beginPath(); ctx.moveTo(x, ty - h); ctx.lineTo(x + w, ty); ctx.lineTo(x - w, ty); ctx.closePath(); ctx.fill();
    if (snow) {
      ctx.fillStyle = snow; ctx.beginPath();
      ctx.moveTo(x, ty - h); ctx.lineTo(x + w * 0.52, ty - h * 0.24); ctx.lineTo(x + w * 0.16, ty - h * 0.38);
      ctx.lineTo(x - w * 0.1, ty - h * 0.16); ctx.lineTo(x - w * 0.5, ty - h * 0.28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col;
    }
  }
  ctx.fillStyle = '#7a5236'; ctx.fillRect(x - 11 * s, y - 8, 22 * s, 40 * s);
}
function star5(ctx, x, y, r, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
function twinkle(ctx, x, y, r, col) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.28, Math.sin(a + Math.PI / 4) * r * 0.28); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function morning(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#ffcf9c'], [0.42, '#ffe6c2'], [0.75, '#bde3f5'], [1, '#e8f6ff']]);
  ctx.fillRect(0, 0, 720, 1280);
  const g = ctx.createRadialGradient(520, 300, 20, 520, 300, 260);
  g.addColorStop(0, 'rgba(255,245,190,.95)'); g.addColorStop(0.35, 'rgba(255,214,130,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g; ctx.fillRect(200, 60, 520, 520);
  circle(ctx, 520, 300, 86); ctx.fillStyle = '#fff3b0'; ctx.fill();
  ridge(ctx, [[0, 760], [150, 610], [280, 740], [390, 660], [520, 770], [720, 650]], '#c9dcec');
  ridge(ctx, [[0, 830], [120, 720], [300, 820], [460, 740], [620, 830], [720, 780]], '#e4eff8');
  ctx.fillStyle = grad(ctx, 0, 780, 0, 1280, [[0, '#f6fbff'], [1, '#cfe6f6']]); ctx.fillRect(0, 800, 720, 480);
  // icicles on the cave mouth
  ctx.fillStyle = '#9cc6e2';
  for (let i = 0; i < 9; i++) { const x = 22 + i * 42; ctx.beginPath(); ctx.moveTo(x - 18, 104); ctx.lineTo(x + 18, 104); ctx.lineTo(x + 2, 170 + (i % 3) * 26); ctx.closePath(); ctx.fill(); }
}

function snowball(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#9cd7f7'], [0.55, '#d9f2ff'], [1, '#f4fbff']]);
  ctx.fillRect(0, 0, 720, 1280);
  hill(ctx, -100, 300, 770, 640, '#e9f5fd');
  hill(ctx, 380, 820, 780, 620, '#dcecf8');
  pine(ctx, 100, 870, 1.15, '#2f7d63', '#ffffff');
  pine(ctx, 640, 900, 0.95, '#2b7359', '#ffffff');
  pine(ctx, 560, 820, 0.6, '#357f68', '#ffffff');
  ctx.fillStyle = grad(ctx, 0, 820, 0, 1280, [[0, '#ffffff'], [1, '#c9e4f6']]); ctx.fillRect(0, 830, 720, 460);
  // snowman
  circle(ctx, 96, 900, 52); ctx.fillStyle = '#ffffff'; ctx.fill();
  circle(ctx, 96, 832, 38); ctx.fill();
  circle(ctx, 96, 780, 28); ctx.fill();
  ctx.fillStyle = '#2b2b3d'; circle(ctx, 86, 774, 4); ctx.fill(); circle(ctx, 106, 774, 4); ctx.fill();
  ctx.fillStyle = '#ff9d3c'; ctx.beginPath(); ctx.moveTo(96, 784); ctx.lineTo(122, 790); ctx.lineTo(96, 796); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2574c'; ctx.fillRect(64, 812, 64, 14); ctx.fillRect(104, 814, 16, 44);
  // falling snow
  const rnd = mulberry(77);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 720, sp = 20 + rnd() * 40, y = ((rnd() * 1100 + t * sp) % 1050) + 60;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + rnd() * 0.5) + ')';
    circle(ctx, x + Math.sin(t * 0.8 + i) * 14, y, 2.5 + rnd() * 3.5); ctx.fill();
  }
}

function tea(ctx, t) {
  ctx.fillStyle = '#f2c98c'; ctx.fillRect(0, 0, 720, 1280);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#e9b878' : '#f6d49e'; ctx.fillRect(i * 62, 0, 34, 1280); }
  // window with a snowy view
  ctx.fillStyle = '#f8ecd5'; ctx.fillRect(36, 190, 226, 290);
  ctx.fillStyle = grad(ctx, 0, 200, 0, 470, [[0, '#a9d8f5'], [1, '#e8f6ff']]); ctx.fillRect(52, 206, 194, 258);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(52, 400, 194, 64);
  pine(ctx, 100, 430, 0.5, '#307a61', '#ffffff'); pine(ctx, 196, 430, 0.42, '#2f735c', '#ffffff');
  ctx.fillStyle = '#f8ecd5'; ctx.fillRect(142, 206, 14, 258); ctx.fillRect(52, 328, 194, 14);
  // curtains
  ctx.fillStyle = '#d96a7a';
  ctx.beginPath(); ctx.moveTo(24, 178); ctx.quadraticCurveTo(92, 300, 44, 490); ctx.lineTo(24, 490); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(274, 178); ctx.quadraticCurveTo(206, 300, 254, 490); ctx.lineTo(274, 490); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8ecd5'; ctx.fillRect(18, 170, 264, 16);
  // granny portrait in an oval frame
  ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.ellipse(590, 300, 96, 120, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7e7c5'; ctx.beginPath(); ctx.ellipse(590, 300, 80, 102, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f1f6'; ctx.beginPath(); ctx.ellipse(590, 330, 54, 60, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9c2d8'; ctx.beginPath(); ctx.ellipse(590, 270, 38, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b3550'; circle(ctx, 576, 300, 5); ctx.fill(); circle(ctx, 604, 300, 5); ctx.fill();
  ctx.strokeStyle = '#b5566b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(590, 350, 82, 0.15, Math.PI - 0.15); ctx.stroke();
  // wainscot
  ctx.fillStyle = '#a86b3c'; ctx.fillRect(0, 880, 720, 400);
  ctx.fillStyle = '#8d572e'; ctx.fillRect(0, 868, 720, 18);
  // sideboard with a teapot
  ctx.fillStyle = '#7a4a27'; ctx.fillRect(430, 800, 264, 34);
  ctx.fillStyle = '#e85a72'; ctx.beginPath(); ctx.ellipse(560, 770, 40, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(596, 764); ctx.lineTo(628, 748); ctx.lineTo(628, 766); ctx.closePath(); ctx.fill();
  circle(ctx, 560, 728, 8); ctx.fill();
}

function disco(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#1b0f3a'], [0.55, '#3c1c68'], [1, '#180d33']]);
  ctx.fillRect(0, 0, 720, 1280);
  // light beams
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const cols = ['rgba(255,90,190,', 'rgba(90,220,255,', 'rgba(255,220,90,', 'rgba(140,255,150,'];
  for (let i = 0; i < 4; i++) {
    const a = t * (0.55 + i * 0.13) + i * 1.7;
    ctx.fillStyle = cols[i] + '0.16)';
    ctx.beginPath(); ctx.moveTo(360, 130); ctx.lineTo(360 + Math.cos(a - 0.16) * 900, 130 + Math.sin(a - 0.16) * 1100);
    ctx.lineTo(360 + Math.cos(a + 0.16) * 900, 130 + Math.sin(a + 0.16) * 1100); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // disco ball
  ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(360, 0); ctx.lineTo(360, 128); ctx.stroke();
  circle(ctx, 360, 178, 70); ctx.fillStyle = '#b9c2d8'; ctx.fill();
  ctx.save(); circle(ctx, 360, 178, 70); ctx.clip();
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const lit = (i * 7 + j * 3 + Math.floor(t * 4 + i * 0.7 + j)) % 5 === 0;
    ctx.fillStyle = lit ? '#ffffff' : (i + j) % 2 ? '#9aa6c4' : '#7c88a6';
    ctx.fillRect(290 + i * 18, 108 + j * 18, 18, 18);
  }
  ctx.restore();
  twinkle(ctx, 360 + Math.cos(t) * 120, 210 + Math.sin(t * 1.3) * 60, 14 + Math.sin(t * 6) * 4, 'rgba(255,255,255,.85)');
  twinkle(ctx, 230, 280 + Math.sin(t) * 20, 10, 'rgba(255,230,140,.8)');
  twinkle(ctx, 520, 250 + Math.cos(t * 1.1) * 20, 11, 'rgba(150,230,255,.8)');
  // dance floor
  ctx.fillStyle = '#2a1650'; ctx.fillRect(0, 900, 720, 380);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const on = (Math.floor(t * 2.2) + r + c) % 4 === 0;
    ctx.fillStyle = on ? ['#ff67c4', '#58d9ff', '#ffe066', '#8aff9a'][(r + c) % 4] : 'rgba(255,255,255,.07)';
    ctx.fillRect(c * 90 + (r % 2) * 45, 920 + r * 68, 82, 60);
  }
}

function rush(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#ffb26b'], [0.4, '#ff8f7a'], [0.72, '#7a7fd8'], [1, '#3d3a70']]);
  ctx.fillRect(0, 0, 720, 1280);
  circle(ctx, 560, 300, 76); ctx.fillStyle = '#fff1c4'; ctx.fill();
  const rnd = mulberry(21);
  for (let i = 0; i < 11; i++) {
    const w = 50 + rnd() * 70, x = i * 68 - 14, h = 150 + rnd() * 260;
    ctx.fillStyle = i % 2 ? '#3d3d72' : '#4a4a86'; ctx.fillRect(x, 860 - h, w, h + 120);
    ctx.fillStyle = '#ffd977';
    for (let wy = 0; wy < h - 26; wy += 40) for (let wx = 0; wx < w - 18; wx += 24) if ((i * 13 + wy * 7 + wx) % 5 < 2) ctx.fillRect(x + wx + 6, 860 - h + wy + 14, 12, 16);
  }
  ctx.fillStyle = '#2c2b4d'; ctx.fillRect(0, 880, 720, 400);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(i * 140 - 60, 1000); ctx.lineTo(i * 140 + 30, 1000); ctx.lineTo(i * 140 - 20, 1280); ctx.lineTo(i * 140 - 160, 1280); ctx.closePath(); ctx.fill(); }
  // traffic light
  ctx.fillStyle = '#24243c'; ctx.fillRect(46, 640, 26, 250);
  ctx.fillStyle = '#1b1b2e'; ctx.fillRect(26, 560, 66, 150);
  ctx.fillStyle = '#ff5a4d'; circle(ctx, 59, 592, 17); ctx.fill();
  ctx.fillStyle = '#ffd54a'; circle(ctx, 59, 636, 17); ctx.fill();
  ctx.fillStyle = '#4be08c'; circle(ctx, 59, 680, 17); ctx.fill();
  // clock hint
  circle(ctx, 650, 240, 46); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
  ctx.strokeStyle = '#3b3a64'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(650, 240, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(650, 240); ctx.lineTo(650 + Math.cos(t * 1.2) * 26, 240 + Math.sin(t * 1.2) * 26); ctx.stroke();
}

function surf(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#5fd2f5'], [0.5, '#b8f0ff'], [1, '#e9fbff']]);
  ctx.fillRect(0, 0, 720, 1280);
  circle(ctx, 590, 250, 70); ctx.fillStyle = '#fff6a8'; ctx.fill();
  ctx.fillStyle = '#27b3d6'; ctx.fillRect(0, 700, 720, 260);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath();
    for (let x = 0; x <= 720; x += 12) { const y = 730 + i * 52 + Math.sin(x * 0.02 + t * (1.1 + i * 0.2) + i) * 9; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.lineTo(720, 740 + i * 52); ctx.lineTo(0, 740 + i * 52); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = grad(ctx, 0, 930, 0, 1280, [[0, '#ffe7a8'], [1, '#f4cd7a']]); ctx.fillRect(0, 930, 720, 350);
  // palm
  ctx.fillStyle = '#9a6a3c'; ctx.beginPath(); ctx.moveTo(90, 960); ctx.quadraticCurveTo(60, 760, 110, 620); ctx.lineTo(140, 630); ctx.quadraticCurveTo(100, 780, 126, 960); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f9c62';
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.2) * 0.06; ctx.save(); ctx.translate(122, 622); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(110, -44, 190, 6); ctx.quadraticCurveTo(100, -6, 0, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // gulls
  ctx.strokeStyle = 'rgba(40,60,90,.55)'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) { const x = 300 + i * 110 + Math.sin(t * 0.5 + i) * 24, y = 300 + i * 46; ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x - 8, y - 12, x, y); ctx.quadraticCurveTo(x + 8, y - 12, x + 18, y); ctx.stroke(); }
}

function space(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#080b22'], [0.6, '#1b1550'], [1, '#2b1e62']]);
  ctx.fillRect(0, 0, 720, 1280);
  const rnd = mulberry(5);
  for (let i = 0; i < 80; i++) {
    const x = rnd() * 720, y = rnd() * 950, r = 1 + rnd() * 2.4, tw = 0.5 + 0.5 * Math.sin(t * (1 + rnd() * 2) + i);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + tw * 0.65) + ')'; circle(ctx, x, y, r); ctx.fill();
  }
  // ringed planet
  ctx.save(); ctx.translate(560, 260); ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(255,205,140,.85)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, 162, 34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  const g = ctx.createRadialGradient(520, 230, 12, 560, 260, 96); g.addColorStop(0, '#ffd08a'); g.addColorStop(1, '#e2754a');
  circle(ctx, 560, 260, 88); ctx.fillStyle = g; ctx.fill();
  // moon ground
  ctx.fillStyle = grad(ctx, 0, 880, 0, 1280, [[0, '#cfd4ea'], [1, '#8f93b8']]);
  ctx.beginPath(); ctx.ellipse(360, 1060, 600, 220, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,95,140,.35)'; circle(ctx, 150, 960, 34); ctx.fill(); circle(ctx, 600, 980, 22); ctx.fill();
  twinkle(ctx, 110, 300 + Math.sin(t) * 8, 12, 'rgba(255,255,255,.8)');
}

function date(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#43112c'], [0.6, '#712040'], [1, '#3a0f26']]);
  ctx.fillRect(0, 0, 720, 1280);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.09)';
    ctx.beginPath(); ctx.moveTo(i * 96, 0); ctx.quadraticCurveTo(i * 96 + 34, 520, i * 96 - 8, 1000); ctx.lineTo(i * 96 + 120, 1000); ctx.quadraticCurveTo(i * 96 + 130, 520, i * 96 + 96, 0); ctx.closePath(); ctx.fill();
  }
  // fairy lights
  for (let i = 0; i < 13; i++) {
    const x = 30 + i * 55, y = 150 + Math.sin(i * 0.6) * 36 + 28;
    const glow = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.3);
    const g = ctx.createRadialGradient(x, y, 2, x, y, 32); g.addColorStop(0, 'rgba(255,220,130,' + (0.75 * glow) + ')'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; circle(ctx, x, y, 32); ctx.fill();
    ctx.fillStyle = '#ffe6a0'; circle(ctx, x, y, 7); ctx.fill();
  }
  // little table with a candle and a rose
  ctx.fillStyle = '#2c0a1c'; ctx.fillRect(60, 820, 200, 16); ctx.fillRect(152, 836, 16, 200);
  ctx.fillStyle = '#ffe9c2'; ctx.fillRect(150, 776, 20, 46);
  const fg = ctx.createRadialGradient(160, 764, 4, 160, 764, 52); fg.addColorStop(0, 'rgba(255,225,140,' + (0.6 + 0.15 * Math.sin(t * 9)) + ')'); fg.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = fg; circle(ctx, 160, 764, 52); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(160, 762, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
  // hearts
  for (let i = 0; i < 5; i++) { const x = 520 + Math.sin(t * 0.7 + i * 2) * 40 + i * 20, y = 260 + ((t * 26 + i * 160) % 660); heart(ctx, x, y, 15 + (i % 2) * 6, 'rgba(255,120,160,' + (0.55 - (y - 260) / 1200) + ')'); }
}
function heart(ctx, x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  ctx.fill();
}

function starPlace(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#22051b'], [0.5, '#5c0d35'], [1, '#2a0620']]);
  ctx.fillRect(0, 0, 720, 1280);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const a = -0.9 - i * 0.35 + Math.sin(t * 0.8 + i) * 0.12;
    ctx.fillStyle = 'rgba(255,222,145,0.10)';
    ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(260 + i * 130, 1040); ctx.lineTo(60 + i * 130, 1040); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // red carpet
  ctx.fillStyle = grad(ctx, 0, 880, 0, 1280, [[0, '#c1123c'], [1, '#8d0b2c']]);
  ctx.beginPath(); ctx.moveTo(250, 880); ctx.lineTo(470, 880); ctx.lineTo(680, 1280); ctx.lineTo(40, 1280); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(256, 880); ctx.lineTo(50, 1280); ctx.moveTo(464, 880); ctx.lineTo(670, 1280); ctx.stroke();
  // gold stars on curtains
  for (let i = 0; i < 5; i++) star5(ctx, 90 + i * 34, 260 + (i % 2) * 40 + Math.sin(t + i) * 5, 10, t * 0.3 + i, 'rgba(255,215,110,.65)');
  // paparazzi flashes
  for (let i = 0; i < 3; i++) {
    const ph = (t * 1.7 + i * 0.37) % 1;
    if (ph < 0.16) { const r = 40 + ph * 480; const g = ctx.createRadialGradient(90 + i * 270, 820, 2, 90 + i * 270, 820, r); g.addColorStop(0, 'rgba(255,255,255,' + (0.95 * (1 - ph / 0.16)) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; circle(ctx, 90 + i * 270, 820, r); ctx.fill(); }
  }
}

function birthday(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 1280, [[0, '#542a86'], [0.45, '#a83f9c'], [0.8, '#ff8fb6'], [1, '#ffd3c0']]);
  ctx.fillRect(0, 0, 720, 1280);
  // bunting
  const cols = ['#ffd23f', '#ff5c7c', '#4cd4f0', '#8be26a'];
  for (let i = 0; i < 11; i++) {
    const x = 20 + i * 70, y = 150 + Math.sin(i * 0.55) * 28 + 20;
    ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 62); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; ctx.beginPath();
  for (let x = 0; x <= 720; x += 20) { const y = 150 + Math.sin((x / 720) * 7) * 28 + 20; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  // balloons
  const bal = [[80, 360, '#ff5c7c', 0], [630, 330, '#ffd23f', 1], [150, 520, '#4cd4f0', 2], [580, 500, '#8be26a', 3]];
  for (const [x, y, c, i] of bal) {
    const yy = y + Math.sin(t * 1.3 + i) * 12;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, yy + 68); ctx.quadraticCurveTo(x + 16, yy + 160, x - 6, yy + 250); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, yy, 44, 54, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(x - 14, yy - 18, 12, 20, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  // confetti
  const rnd = mulberry(11);
  for (let i = 0; i < 38; i++) {
    const x = rnd() * 720, y = ((rnd() * 1000 + t * (40 + rnd() * 50)) % 1050) + 100;
    ctx.save(); ctx.translate(x + Math.sin(t + i) * 18, y); ctx.rotate(t * (2 + rnd() * 3) + i);
    ctx.fillStyle = cols[i % 4]; ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  }
}

const PLACES = [morning, snowball, tea, disco, rush, surf, space, date, starPlace, birthday];

export function drawPlace(ctx, index, t) {
  const fn = PLACES[Math.max(0, Math.min(PLACES.length - 1, index))] || morning;
  fn(ctx, t);
  // soften the very top and bottom so the HUD and paint bench read clearly
  ctx.fillStyle = grad(ctx, 0, 0, 0, 160, [[0, 'rgba(20,10,40,.42)'], [1, 'rgba(20,10,40,0)']]);
  ctx.fillRect(0, 0, 720, 160);
}
