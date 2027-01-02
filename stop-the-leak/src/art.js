// Everything you see is drawn here in code: the eleven vessels, their rooms, faces, leaks and water.
const INK = '#2a2238';

export function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}
export function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.closePath(); }
export function ellipse(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); ctx.closePath(); }
function fillStroke(ctx, fill, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = lw || 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
}
function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  return g;
}
function sky(ctx, c0, c1, y1) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, y1 || 1280, [[0, c0], [1, c1]]);
  ctx.fillRect(0, 0, 720, 1280);
}
function cloud(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(-46, 8, 34, 0, 6.3); ctx.arc(0, -12, 46, 0, 6.3); ctx.arc(52, 6, 36, 0, 6.3); ctx.rect(-46, 6, 100, 34);
  ctx.fill(); ctx.restore();
}
function bubbles(ctx, t, n, color, seed) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const k = i * 1.7 + seed;
    const x = (Math.sin(k * 12.9) * 0.5 + 0.5) * 720;
    const sp = 34 + (i % 5) * 16;
    const y = 1280 - ((t * sp + i * 190 + seed * 40) % 1400);
    const r = 6 + (i % 4) * 5;
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.globalAlpha = 0.6;
    circle(ctx, x + Math.sin(t * 1.4 + i) * 12, y, r); ctx.stroke();
  }
  ctx.restore();
}

// ---- the face on every vessel ------------------------------------------------
export function drawFace(ctx, cx, cy, s, mood, px, py, t) {
  const look = px == null ? 0 : Math.max(-1, Math.min(1, (px - cx) / 260));
  const lookY = py == null ? 0 : Math.max(-1, Math.min(1, (py - cy) / 260));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const eyeY = -18, eyeX = 62;
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  if (mood === 'dizzy') {
    // X eyes and a wobbly mouth
    ctx.strokeStyle = INK; ctx.lineWidth = 12;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * eyeX - 24, eyeY - 26); ctx.lineTo(sx * eyeX + 24, eyeY + 22);
      ctx.moveTo(sx * eyeX + 24, eyeY - 26); ctx.lineTo(sx * eyeX - 24, eyeY + 22);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-46, 66);
    ctx.quadraticCurveTo(-22, 46, 0, 66); ctx.quadraticCurveTo(22, 86, 46, 64); ctx.stroke();
  } else if (mood === 'happy') {
    ctx.strokeStyle = INK; ctx.lineWidth = 13;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.arc(sx * eyeX, eyeY + 8, 26, 3.34, 6.08); ctx.stroke();
    }
    ctx.fillStyle = '#7a1f3a';
    ctx.beginPath(); ctx.moveTo(-52, 54); ctx.quadraticCurveTo(0, 126, 52, 54); ctx.closePath();
    ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
    ctx.fillStyle = '#ff7d9c';
    ctx.beginPath(); ctx.ellipse(0, 92, 26, 14, 0, 0, 6.3); ctx.fill();
  } else {
    const scared = mood === 'scared';
    const wide = scared ? 1.16 : 1;
    // eyes
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ellipse(ctx, sx * eyeX, eyeY, 38 * wide, 42 * wide); fillStroke(ctx, null, 9);
      ctx.fillStyle = INK;
      circle(ctx, sx * eyeX + look * 14, eyeY + lookY * 12 + (scared ? 2 : 0), scared ? 13 : 16); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      circle(ctx, sx * eyeX + look * 14 - 5, eyeY + lookY * 12 - 6, 5); ctx.fill();
    }
    // brows when scared
    if (scared) {
      ctx.strokeStyle = INK; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(-104, -78); ctx.lineTo(-30, -62);
      ctx.moveTo(104, -78); ctx.lineTo(30, -62); ctx.stroke();
    }
    // mouth
    ctx.strokeStyle = INK; ctx.lineWidth = 11;
    if (scared) {
      ctx.fillStyle = '#7a1f3a';
      ellipse(ctx, 0, 68, 36, 44 + Math.sin(t * 18) * 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff7d9c';
      ellipse(ctx, 0, 92, 20, 14); ctx.fill();
    } else if (mood === 'worried') {
      ctx.beginPath(); ctx.moveTo(-40, 70); ctx.quadraticCurveTo(0, 40, 40, 70); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-42, 56); ctx.quadraticCurveTo(0, 96, 42, 56); ctx.stroke();
    }
  }
  if (mood === 'scared' || mood === 'worried') {
    // sweat drops
    for (let i = 0; i < 2; i++) {
      const k = (t * 1.6 + i * 0.5) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = '#8fe3ff';
      const dx = (i ? 118 : -126), dy = -86 + k * 50;
      ctx.beginPath(); ctx.moveTo(dx, dy - 16); ctx.quadraticCurveTo(dx + 12, dy + 6, dx, dy + 12);
      ctx.quadraticCurveTo(dx - 12, dy + 6, dx, dy - 16); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// ---- rooms --------------------------------------------------------------------
function room(ctx, key, t) {
  switch (key) {
    case 'can':
      sky(ctx, '#8fd8ff', '#dcf6ff', 760);
      ctx.fillStyle = '#ffe45c'; circle(ctx, 590, 130, 62); ctx.fill();
      cloud(ctx, 150, 180, 1.1); cloud(ctx, 520, 300, 0.8);
      ctx.fillStyle = '#79d957'; ctx.fillRect(0, 800, 720, 480);
      ctx.fillStyle = '#5dbf3e';
      for (let i = 0; i < 9; i++) { const x = i * 86 + 20; ctx.beginPath(); ctx.moveTo(x, 1280); ctx.lineTo(x + 14, 1000); ctx.lineTo(x + 28, 1280); ctx.fill(); }
      // fence
      ctx.fillStyle = '#f4ead2'; ctx.strokeStyle = '#e0d2b4'; ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) { rr(ctx, 14 + i * 100, 690, 62, 140, 14); ctx.fill(); ctx.stroke(); }
      break;
    case 'tub':
      sky(ctx, '#cfeeff', '#a6daf5', 960);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5;
      for (let x = 40; x < 720; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 960); ctx.stroke(); }
      for (let y = 60; y < 960; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
      rr(ctx, 470, 120, 210, 190, 22); fillStroke(ctx, '#e9fbff', 8);
      ctx.fillStyle = '#7fd0ff'; ctx.fillRect(486, 136, 178, 158);
      ctx.fillStyle = '#9be7a5'; ctx.fillRect(486, 136, 178, 70);
      ctx.fillStyle = '#f6efe2'; ctx.fillRect(0, 960, 720, 320);
      ctx.strokeStyle = '#e3d8c4'; ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 150 - 60, 960); ctx.lineTo(i * 150 - 120, 1280); ctx.stroke(); }
      break;
    case 'sink':
      sky(ctx, '#ffe9bd', '#ffd99a', 900);
      ctx.fillStyle = '#fff6e0'; ctx.fillRect(0, 0, 720, 520);
      ctx.strokeStyle = '#ecd9b0'; ctx.lineWidth = 6;
      for (let x = 0; x <= 720; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke(); }
      for (let y = 0; y <= 520; y += 130) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
      rr(ctx, 60, 120, 220, 200, 20); fillStroke(ctx, '#bfe9ff', 8);
      ctx.fillStyle = '#8bd98a'; ctx.fillRect(74, 134, 192, 90);
      ctx.fillStyle = '#c98b52'; ctx.fillRect(0, 940, 720, 340);
      ctx.fillStyle = '#a86c39'; ctx.fillRect(0, 940, 720, 26);
      break;
    case 'float':
      sky(ctx, '#54d3f2', '#1e9bd6', 1280);
      ctx.fillStyle = '#eaf7ff'; ctx.fillRect(0, 0, 720, 90);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 7;
      for (let i = 0; i < 7; i++) {
        const y = 130 + i * 170;
        ctx.beginPath();
        for (let x = -20; x <= 740; x += 30) {
          const yy = y + Math.sin((x + t * 60 + i * 60) / 70) * 16;
          if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      break;
    case 'boat':
      sky(ctx, '#bfe9ff', '#e9f8ff', 760);
      cloud(ctx, 130, 160, 1); cloud(ctx, 560, 110, 0.75); cloud(ctx, 380, 300, 0.9);
      ctx.fillStyle = '#8ed97c';
      ctx.beginPath(); ctx.moveTo(0, 720); ctx.quadraticCurveTo(160, 600, 320, 720); ctx.quadraticCurveTo(520, 560, 720, 720); ctx.lineTo(720, 780); ctx.lineTo(0, 780); ctx.fill();
      ctx.fillStyle = lin(ctx, 0, 740, 0, 1280, [[0, '#59bdf0'], [1, '#2f7fc4']]);
      ctx.fillRect(0, 740, 720, 540);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 8;
      for (let i = 0; i < 5; i++) {
        const y = 900 + i * 80;
        ctx.beginPath();
        for (let x = 0; x <= 720; x += 40) { const yy = y + Math.sin((x + t * 90 + i * 50) / 60) * 9; if (!x) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.stroke();
      }
      break;
    case 'tank':
      sky(ctx, '#10395e', '#0a2238', 1280);
      for (let i = 0; i < 22; i++) {
        const x = (i * 137 + 40) % 720, y = (i * 211 + 30) % 1280;
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; circle(ctx, x, y, 3 + (i % 3) * 2); ctx.fill();
      }
      break;
    case 'tower':
      sky(ctx, '#ffb069', '#7a6ce6', 1280);
      ctx.fillStyle = '#ffe08a'; circle(ctx, 140, 210, 74); ctx.fill();
      ctx.fillStyle = '#5a4b8f';
      for (let i = 0; i < 9; i++) {
        const x = i * 96 - 30, h = 120 + ((i * 53) % 110);
        ctx.fillRect(x, 1030 - h, 90, h + 260);
        ctx.beginPath(); ctx.moveTo(x - 8, 1030 - h); ctx.lineTo(x + 45, 1000 - h); ctx.lineTo(x + 98, 1030 - h); ctx.fill();
      }
      ctx.fillStyle = '#3f3470';
      for (let i = 0; i < 14; i++) { ctx.fillRect(14 + i * 52, 1130 + (i % 3) * 28, 22, 26); }
      break;
    case 'sub':
      sky(ctx, '#0d3f74', '#03182e', 1280);
      bubbles(ctx, t, 14, 'rgba(180,235,255,0.8)', 3);
      break;
    case 'whale':
      sky(ctx, '#37b7e8', '#0d5ea8', 1280);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(80 + i * 140, 0); ctx.lineTo(180 + i * 140, 0); ctx.lineTo(60 + i * 140, 1280); ctx.lineTo(-40 + i * 140, 1280); ctx.fill(); }
      bubbles(ctx, t, 10, 'rgba(220,250,255,0.75)', 8);
      break;
    case 'dam':
      sky(ctx, '#9ddcff', '#e6f7ff', 900);
      ctx.fillStyle = '#8fce9a';
      ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(190, 220); ctx.lineTo(400, 520); ctx.lineTo(560, 280); ctx.lineTo(720, 520); ctx.lineTo(720, 900); ctx.lineTo(0, 900); ctx.fill();
      ctx.fillStyle = '#f7fbff';
      ctx.beginPath(); ctx.moveTo(190, 220); ctx.lineTo(245, 320); ctx.lineTo(190, 360); ctx.lineTo(140, 310); ctx.fill();
      ctx.beginPath(); ctx.moveTo(560, 280); ctx.lineTo(605, 356); ctx.lineTo(560, 390); ctx.lineTo(518, 350); ctx.fill();
      ctx.fillStyle = '#4a86b8'; ctx.fillRect(0, 0, 720, 300);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2f6d8c'; ctx.beginPath(); ctx.moveTo(i * 140 - 20, 300); ctx.lineTo(i * 140 + 50, 150); ctx.lineTo(i * 140 + 120, 300); ctx.fill(); }
      break;
    case 'station':
      sky(ctx, '#080d2a', '#1a1f52', 1280);
      for (let i = 0; i < 46; i++) {
        const x = (i * 173 + 30) % 720, y = (i * 97 + 20) % 1280;
        ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.8)' : 'rgba(160,200,255,0.9)';
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i);
        circle(ctx, x, y, 2 + (i % 3)); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = lin(ctx, 0, 1020, 0, 1280, [[0, '#3f9adf'], [1, '#1c5a9a']]);
      ctx.beginPath(); ctx.arc(360, 1660, 560, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(140,220,140,0.85)';
      ctx.beginPath(); ctx.ellipse(250, 1140, 150, 60, -0.2, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.ellipse(520, 1070, 90, 40, 0.3, 0, 6.3); ctx.fill();
      break;
  }
}

// ---- vessel bodies ---------------------------------------------------------------
function vesselCan(ctx, t, S) {
  // handle
  ctx.strokeStyle = INK; ctx.lineWidth = 54; ctx.beginPath(); ctx.arc(150, 660, 120, 1.72, 4.55); ctx.stroke();
  ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(150, 660, 120, 1.72, 4.55); ctx.stroke();
  // spout
  ctx.save(); ctx.translate(560, 560); ctx.rotate(-0.62);
  rr(ctx, 0, -44, 210, 88, 30); fillStroke(ctx, '#ff6f61', 8);
  ctx.restore();
  ctx.save(); ctx.translate(672, 452); ctx.rotate(-0.62);
  rr(ctx, -20, -70, 60, 140, 22); fillStroke(ctx, '#ffd23a', 8);
  ctx.restore();
  // body
  rr(ctx, 168, 430, 420, 450, 64); fillStroke(ctx, '#ff6f61', 10);
  rr(ctx, 190, 452, 150, 330, 60); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
  rr(ctx, 168, 430, 420, 70, 34); fillStroke(ctx, '#ff8a7a', 8);
  drawFace(ctx, 372, 640, 1.05, S.mood, S.look.x, S.look.y, t);
}

function vesselTub(ctx, t, S) {
  // feet
  ctx.fillStyle = '#f2c14e';
  for (const x of [210, 510]) { circle(ctx, x, 905, 34); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); }
  // faucet
  ctx.strokeStyle = INK; ctx.lineWidth = 38; ctx.beginPath(); ctx.moveTo(150, 500); ctx.lineTo(150, 360); ctx.quadraticCurveTo(150, 320, 200, 320); ctx.lineTo(240, 320); ctx.stroke();
  ctx.strokeStyle = '#c9d8e6'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(150, 500); ctx.lineTo(150, 360); ctx.quadraticCurveTo(150, 320, 200, 320); ctx.lineTo(240, 320); ctx.stroke();
  // body
  ctx.beginPath();
  ctx.moveTo(104, 520); ctx.lineTo(616, 520);
  ctx.quadraticCurveTo(606, 890, 470, 900); ctx.lineTo(250, 900);
  ctx.quadraticCurveTo(114, 890, 104, 520); ctx.closePath();
  fillStroke(ctx, '#ffffff', 10);
  ctx.fillStyle = 'rgba(150,205,235,0.35)';
  rr(ctx, 140, 560, 80, 280, 40); ctx.fill();
  // rim
  rr(ctx, 88, 470, 544, 76, 38); fillStroke(ctx, '#eaf6ff', 10);
  drawFace(ctx, 360, 730, 1.0, S.mood, S.look.x, S.look.y, t);
}

function vesselSink(ctx, t, S) {
  // faucet
  ctx.strokeStyle = INK; ctx.lineWidth = 44; ctx.beginPath(); ctx.moveTo(360, 470); ctx.lineTo(360, 330); ctx.quadraticCurveTo(360, 290, 410, 290); ctx.stroke();
  ctx.strokeStyle = '#cfd8e3'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(360, 470); ctx.lineTo(360, 330); ctx.quadraticCurveTo(360, 290, 410, 290); ctx.stroke();
  ctx.fillStyle = '#ff5e5b'; circle(ctx, 210, 430, 44); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = '#4aa8ff'; circle(ctx, 510, 430, 44); ctx.fill(); ctx.stroke();
  // basin
  rr(ctx, 110, 480, 500, 420, 90);
  ctx.fillStyle = lin(ctx, 110, 480, 610, 900, [[0, '#e3edf7'], [0.5, '#b8c8d8'], [1, '#8fa3b8']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  rr(ctx, 150, 520, 420, 300, 70); ctx.fillStyle = 'rgba(120,150,180,0.35)'; ctx.fill();
  // highlight
  rr(ctx, 160, 520, 70, 260, 34); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  drawFace(ctx, 360, 690, 1.0, S.mood, S.look.x, S.look.y, t);
}

function vesselFloat(ctx, t, S) {
  // duck head
  ctx.save(); ctx.translate(560, 470);
  ctx.rotate(Math.sin(t * 1.6) * 0.05);
  ellipse(ctx, -40, -100, 54, 44, -0.3); fillStroke(ctx, '#ffd23a', 9);
  circle(ctx, 0, 0, 96); fillStroke(ctx, '#ffd23a', 9);
  // beak
  ctx.beginPath(); ctx.moveTo(70, 10); ctx.quadraticCurveTo(150, 18, 146, 52); ctx.quadraticCurveTo(110, 70, 74, 50); ctx.closePath();
  fillStroke(ctx, '#ff8a1f', 8);
  ctx.fillStyle = '#fff'; circle(ctx, 18, -26, 26); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = INK; circle(ctx, 24, -26, 12); ctx.fill();
  ctx.restore();
  // ring
  ellipse(ctx, 360, 660, 262, 240); ctx.fillStyle = '#ffd23a'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  ellipse(ctx, 360, 660, 130, 112); ctx.fillStyle = '#2aa7dc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  // stripes
  ctx.save(); ctx.beginPath(); ctx.ellipse(360, 660, 262, 240, 0, 0, 6.3); ctx.ellipse(360, 660, 130, 112, 0, 0, 6.3); ctx.clip('evenodd');
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(360, 660); ctx.rotate(i * 0.785); ctx.fillRect(-26, 130, 52, 130); ctx.restore(); }
  ctx.restore();
  drawFace(ctx, 360, 850, 0.72, S.mood, S.look.x, S.look.y, t);
}

function vesselBoat(ctx, t, S) {
  const bob = Math.sin(t * 1.8) * 7;
  ctx.save(); ctx.translate(0, bob);
  // mast
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(360, 660); ctx.lineTo(360, 500); ctx.stroke();
  ctx.fillStyle = '#ff5e5b'; ctx.beginPath(); ctx.moveTo(366, 502); ctx.lineTo(452, 536); ctx.lineTo(366, 570); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '26px "Titan One", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SOS', 404, 548);
  // hull
  ctx.beginPath();
  ctx.moveTo(128, 650); ctx.lineTo(592, 650); ctx.lineTo(520, 900); ctx.quadraticCurveTo(360, 940, 200, 900); ctx.closePath();
  ctx.fillStyle = lin(ctx, 128, 650, 592, 900, [[0, '#e9eff5'], [1, '#a9b8c8']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(150, 706); ctx.lineTo(570, 706); ctx.lineWidth = 22; ctx.strokeStyle = '#ff5e5b'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; rr(ctx, 170, 660, 46, 30, 10); ctx.fill(); rr(ctx, 240, 660, 46, 30, 10); ctx.fill();
  drawFace(ctx, 360, 800, 0.95, S.mood, S.look.x, S.look.y, t);
  ctx.restore();
  // water line splash
  ctx.fillStyle = 'rgba(80,180,240,0.35)';
  ellipse(ctx, 360, 930, 260, 22); ctx.fill();
}

function vesselTank(ctx, t, S) {
  // glass
  rr(ctx, 104, 400, 512, 520, 26);
  ctx.fillStyle = lin(ctx, 0, 400, 0, 920, [[0, '#6bd6ff'], [1, '#1f7fc8']]); ctx.fill();
  // water plants
  ctx.strokeStyle = '#2fbf6e'; ctx.lineWidth = 18; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(150 + i * 24, 916);
    ctx.quadraticCurveTo(120 + i * 30 + Math.sin(t * 2 + i) * 16, 820, 160 + i * 26, 760); ctx.stroke();
  }
  // sand
  ctx.fillStyle = '#f2d08a'; ctx.beginPath(); ctx.moveTo(104, 900); ctx.quadraticCurveTo(220, 860, 360, 890); ctx.quadraticCurveTo(520, 920, 616, 880); ctx.lineTo(616, 920); ctx.lineTo(104, 920); ctx.fill();
  // little fish (decor)
  ctx.save(); ctx.translate(190 + ((t * 70) % 420), 470 + Math.sin(t * 3) * 12);
  ctx.fillStyle = '#ffb03a'; ellipse(ctx, 0, 0, 34, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(58, -18); ctx.lineTo(58, 18); ctx.closePath(); ctx.fillStyle = '#ffb03a'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; circle(ctx, -14, -4, 4); ctx.fill();
  ctx.restore();
  // frame
  rr(ctx, 104, 400, 512, 520, 26); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
  rr(ctx, 84, 370, 552, 70, 26); fillStroke(ctx, '#2b4a6b', 10);
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; rr(ctx, 130, 420, 44, 470, 22); ctx.fill();
  drawFace(ctx, 360, 610, 0.95, S.mood, S.look.x, S.look.y, t);
}

function vesselTower(ctx, t, S) {
  // legs
  ctx.strokeStyle = '#6b7b8f'; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(220, 690); ctx.lineTo(170, 1030); ctx.moveTo(500, 690); ctx.lineTo(550, 1030);
  ctx.moveTo(190, 860); ctx.lineTo(530, 860); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.moveTo(220, 690); ctx.lineTo(170, 1030); ctx.moveTo(500, 690); ctx.lineTo(550, 1030); ctx.stroke(); ctx.globalAlpha = 1;
  // tank
  rr(ctx, 180, 300, 360, 400, 70);
  ctx.fillStyle = lin(ctx, 180, 300, 540, 700, [[0, '#bfeaff'], [0.5, '#79cbf3'], [1, '#4b9ed6']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  ctx.fillStyle = '#8fa3b8';
  for (let i = 0; i < 5; i++) { rr(ctx, 190 + i * 82, 316, 16, 368, 8); ctx.fill(); }
  // cap
  ctx.beginPath(); ctx.moveTo(196, 300); ctx.quadraticCurveTo(360, 190, 524, 300); ctx.closePath(); fillStroke(ctx, '#ff6f61', 10);
  drawFace(ctx, 360, 520, 0.95, S.mood, S.look.x, S.look.y, t);
}

function vesselSub(ctx, t, S) {
  // periscope
  ctx.strokeStyle = INK; ctx.lineWidth = 44; ctx.beginPath(); ctx.moveTo(380, 500); ctx.lineTo(380, 400); ctx.lineTo(450, 400); ctx.stroke();
  ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(380, 500); ctx.lineTo(380, 400); ctx.lineTo(450, 400); ctx.stroke();
  // propeller
  ctx.save(); ctx.translate(650, 640); ctx.rotate(t * 7);
  ctx.fillStyle = '#8fa3b8'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  for (let i = 0; i < 3; i++) { ctx.rotate(2.094); rr(ctx, -14, -14, 28, 70, 14); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  // fins
  ctx.beginPath(); ctx.moveTo(150, 560); ctx.lineTo(80, 500); ctx.lineTo(160, 640); ctx.lineTo(80, 780); ctx.lineTo(160, 720); ctx.closePath(); fillStroke(ctx, '#ffb03a', 10);
  // body
  rr(ctx, 100, 480, 530, 330, 165);
  ctx.fillStyle = lin(ctx, 0, 480, 0, 810, [[0, '#ffe45c'], [1, '#f2a81c']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  // porthole ring
  circle(ctx, 520, 580, 34); fillStroke(ctx, '#bfe9ff', 9);
  rr(ctx, 120, 520, 60, 250, 30); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  drawFace(ctx, 350, 640, 0.95, S.mood, S.look.x, S.look.y, t);
}

function vesselWhale(ctx, t, S) {
  // tail
  ctx.save(); ctx.translate(620, 620); ctx.rotate(Math.sin(t * 2.2) * 0.18);
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(60, -120, 120, -110); ctx.quadraticCurveTo(70, -40, 80, 0);
  ctx.quadraticCurveTo(70, 40, 120, 110); ctx.quadraticCurveTo(60, 120, 0, 20); ctx.closePath();
  fillStroke(ctx, '#3f8ff0', 10);
  ctx.restore();
  // spout
  ctx.save(); ctx.translate(300, 480);
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = 'rgba(220,250,255,0.85)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    const k = (t * 0.9 + i * 0.5) % 1;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo((i ? 70 : -70) * k, -110 * k - 40, (i ? 150 : -150) * k, -30 + 60 * k); ctx.stroke();
  }
  ctx.restore();
  // body
  ctx.beginPath();
  ctx.moveTo(110, 690);
  ctx.quadraticCurveTo(130, 470, 360, 470);
  ctx.quadraticCurveTo(600, 470, 610, 680);
  ctx.quadraticCurveTo(600, 900, 360, 900);
  ctx.quadraticCurveTo(120, 900, 110, 690); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 470, 0, 900, [[0, '#4a9bf5'], [1, '#2a6fd0']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  // belly lines
  ctx.strokeStyle = 'rgba(180,225,255,0.6)'; ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(220, 840 + i * 18); ctx.quadraticCurveTo(360, 876 + i * 18, 500, 840 + i * 18); ctx.stroke(); }
  // fin
  ctx.beginPath(); ctx.moveTo(160, 760); ctx.quadraticCurveTo(60, 860, 130, 930); ctx.quadraticCurveTo(200, 880, 240, 800); ctx.closePath(); fillStroke(ctx, '#2a6fd0', 10);
  drawFace(ctx, 360, 650, 1.05, S.mood, S.look.x, S.look.y, t);
}

function vesselDam(ctx, t, S) {
  // reservoir
  ctx.fillStyle = '#4aa3dd'; ctx.fillRect(0, 240, 720, 90);
  // wall
  rr(ctx, 110, 300, 500, 640, 46);
  ctx.fillStyle = lin(ctx, 0, 300, 0, 940, [[0, '#d7dfe8'], [1, '#9aa9ba']]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
  ctx.strokeStyle = 'rgba(80,100,120,0.35)'; ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) { const y = 400 + i * 140; ctx.beginPath(); ctx.moveTo(120, y); ctx.lineTo(600, y); ctx.stroke(); }
  for (let i = 0; i < 3; i++) { const x = 240 + i * 120; ctx.beginPath(); ctx.moveTo(x, 310); ctx.lineTo(x, 930); ctx.stroke(); }
  // top spillway lip
  rr(ctx, 90, 280, 540, 50, 24); fillStroke(ctx, '#c2ccd8', 10);
  drawFace(ctx, 360, 620, 1.0, S.mood, S.look.x, S.look.y, t);
}

function vesselStation(ctx, t, S) {
  // solar wings
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(360 + s * 275, 640);
    rr(ctx, -70, -110, 140, 220, 14); fillStroke(ctx, '#3b5bdb', 9);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 5;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-70, i * 70); ctx.lineTo(70, i * 70); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, 110); ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#9aa9ba'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(120, 640); ctx.lineTo(600, 640); ctx.stroke();
  ellipse(ctx, 360, 640, 190, 178); fillStroke(ctx, '#eef3fa', 10);
  ellipse(ctx, 360, 640, 190, 178, 0); ctx.save(); ctx.beginPath(); ctx.ellipse(360, 640, 190, 178, 0, 0, 6.3); ctx.clip();
  ctx.fillStyle = 'rgba(160,190,220,0.5)'; ctx.fillRect(360, 440, 220, 400); ctx.restore();
  circle(ctx, 360, 500, 28); fillStroke(ctx, '#8fd8ff', 8);
  circle(ctx, 360, 780, 28); fillStroke(ctx, '#8fd8ff', 8);
  drawFace(ctx, 360, 640, 0.95, S.mood, S.look.x, S.look.y, t);
}

const BODIES = { can: vesselCan, tub: vesselTub, sink: vesselSink, float: vesselFloat, boat: vesselBoat, tank: vesselTank, tower: vesselTower, sub: vesselSub, whale: vesselWhale, dam: vesselDam, station: vesselStation };

export function drawVesselScene(ctx, artKey, t, S) {
  room(ctx, artKey, t);
  ctx.save();
  if (S.shake) ctx.translate(S.shake * Math.sin(t * 90), S.shake * Math.cos(t * 76));
  if (S.bob) ctx.translate(0, Math.sin(t * 1.5) * S.bob);
  (BODIES[artKey] || vesselTub)(ctx, t, S);
  ctx.restore();
}

// ---- water -------------------------------------------------------------------------
const KIND_COL = {
  drip: '#7fdcff', spray: '#8fe6ff', geyser: '#b8f2ff', crawl: '#7fdcff',
  spitter: '#c9f7c0', crack: '#9fe9ff', gate: '#c8f6ff',
};

export function drawJet(ctx, x, y, ang, len, power, t, kind, seed) {
  const col = KIND_COL[kind] || '#8fe6ff';
  const n = kind === 'gate' ? 26 : kind === 'geyser' ? 16 : kind === 'drip' ? 5 : 10;
  const spread = kind === 'geyser' || kind === 'gate' ? 0.55 : kind === 'drip' ? 0.05 : 0.26;
  const cone = kind === 'drip' ? 0 : (kind === 'gate' ? 210 : kind === 'geyser' ? 170 : kind === 'crack' ? 150 : kind === 'spitter' ? 70 : 150) * power;
  ctx.save();
  if (cone > 0) {
    const w0 = (kind === 'gate' ? 40 : kind === 'geyser' ? 30 : kind === 'crack' ? 30 : 20) * power;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, cone, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(170,238,255,0.8)');
    g.addColorStop(1, 'rgba(140,225,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -w0 * 0.45);
    ctx.quadraticCurveTo(cone * 0.45, -w0 * 0.9, cone, -w0 * 1.9);
    ctx.lineTo(cone, w0 * 1.9);
    ctx.quadraticCurveTo(cone * 0.45, w0 * 0.9, 0, w0 * 0.45);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < n; i++) {
    const life = kind === 'drip' ? 1.1 : 0.8;
    const ph = ((t / life) + i / n + (seed || 0)) % 1;
    const a = ang + (Math.sin(i * 12.9 + (seed || 0) *7) * 0.5) * spread * (0.3 + ph);
    const v = len * (0.55 + 0.45 * Math.sin(i * 3.3 + 1));
    const d = ph * v;
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d + (kind === 'drip' ? ph * ph * 300 : ph * ph * 110);
    const r = (kind === 'gate' ? 19 : kind === 'geyser' ? 15 : kind === 'drip' ? 12 : kind === 'spitter' ? 13 : 12) * (1 - ph * 0.4) * (0.6 + 0.4 * power);
    ctx.globalAlpha = (1 - ph * 0.7) * 0.95;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}

export function drawLeak(ctx, l, t, vesselCx, vesselCy, held) {
  const k = l.kind;
  const dirx = l.x - vesselCx, diry = l.y - vesselCy;
  const dl = Math.hypot(dirx, diry) || 1;
  // jet direction, biased outward from the vessel's middle and up
  let ang;
  if (k === 'geyser' || k === 'gate') ang = -Math.PI / 2 + (l.x - vesselCx) * 0.0012;
  else if (k === 'drip') ang = Math.PI / 2;
  else if (k === 'spitter') ang = Math.atan2(diry, dirx) * 0.4 - Math.PI / 2;
  else ang = Math.atan2(diry * 0.5 - 1, dirx);
  const big = k === 'gate';
  // the hole
  ctx.save();
  ctx.translate(l.x, l.y);
  const pulse = 1 + Math.sin(t * 9 + l.wob) * 0.06;
  ctx.fillStyle = '#12233a';
  ctx.beginPath();
  const pts = k === 'crack' ? 7 : 9;
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * 6.2832;
    const rad = l.r * pulse * (0.8 + 0.28 * Math.sin(i * 2.7 + l.wob));
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a2238'; ctx.lineWidth = 6; ctx.stroke();
  ctx.restore();
  // water
  if (l.age > 0.03) {
    const inten = held ? 0.55 : 1;
    const len = big ? 420 : k === 'geyser' ? 280 : k === 'drip' ? 90 : k === 'crack' ? 180 : 150;
    drawJet(ctx, l.x, l.y, ang, len, inten * (big ? 1.5 : 1), t, k, l.wob);
    if (k === 'gate' || k === 'geyser') {
      drawJet(ctx, l.x, l.y, ang - 0.45, len * 0.7, inten, t, k, l.wob + 0.3);
      drawJet(ctx, l.x, l.y, ang + 0.45, len * 0.7, inten, t, k, l.wob + 0.6);
    }
  }
}

export function drawSeal(ctx, l, t) {
  const pop = Math.min(1, l.sealT / 0.14);
  const sc = 0.6 + 0.4 * pop + (l.sealT < 0.3 ? Math.sin(l.sealT * 40) * 0.08 : 0);
  ctx.save(); ctx.translate(l.x, l.y); ctx.scale(sc, sc);
  // plug of putty
  ctx.fillStyle = l.kind === 'gate' ? '#ffb03a' : '#f2c14e';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.2832; const r = l.r * (1.15 + (l.kind === 'gate' ? 0.35 : 0.2) + 0.1 * Math.sin(i * 3.1));
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.ellipse(-l.r * 0.3, -l.r * 0.35, l.r * 0.32, l.r * 0.2, -0.5, 0, 6.3); ctx.fill();
  ctx.restore();
}

export function drawRing(ctx, l, t) {
  const r = l.r + 26;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,30,50,0.35)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(l.x, l.y, r, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = '#fff36b'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(l.x, l.y, r, -1.5708, -1.5708 + 6.2832 * Math.min(1, l.prog)); ctx.stroke();
  if (l.plugs > 1) {
    // step pips above the leak
    for (let i = 0; i < l.plugs; i++) {
      circle(ctx, l.x - (l.plugs - 1) * 14 + i * 28, l.y - r - 30, 10);
      ctx.fillStyle = i < l.step ? '#ffd23a' : (i === l.step ? '#ffffff' : 'rgba(255,255,255,0.35)');
      ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCritter(ctx, c, t) {
  const k = c.fly > 0 ? 1 - c.fly / 0.42 : 1;
  const px = c.fly > 0 ? c.bornX + (c.x - c.bornX) * k : c.x;
  const py = c.fly > 0 ? c.bornY + (c.y - c.bornY) * k - Math.sin(k * 3.14) * 90 : c.y;
  ctx.save(); ctx.translate(px, py);
  const hop = Math.abs(Math.sin(t * 8 + c.wob)) * 12;
  ctx.translate(0, -hop);
  const wob = Math.sin(t * 9 + c.wob) * 0.16;
  ctx.rotate(wob);
  if (c.crit === 'fish') {
    ellipse(ctx, 0, 0, 44, 28); fillStroke(ctx, '#ff9d3a', 7);
    ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(66, -22); ctx.lineTo(66, 22); ctx.closePath(); fillStroke(ctx, '#ff9d3a', 7);
    ctx.fillStyle = '#fff'; circle(ctx, -18, -6, 12); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = INK; circle(ctx, -16, -6, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, 4); ctx.quadraticCurveTo(-52, 14, -38, 16); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  } else {
    ellipse(ctx, 0, 0, 38, 28); fillStroke(ctx, '#ff5e5b', 7);
    for (const s of [-1, 1]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 22, -14); ctx.lineTo(s * 44, -38); ctx.stroke();
      ctx.fillStyle = '#fff'; circle(ctx, s * 20, -14, 11); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = INK; circle(ctx, s * 20, -14, 5); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 8, 12, 0.2, 2.9); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.restore();
}
