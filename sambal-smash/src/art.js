// All artwork is drawn in code: cobek, ulekan, ingredients with faces, customers and backdrops.
import { ING } from './data.js';

export const FONT = '"Arial Black", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function txt(ctx, s, x, y, size, color, o) {
  o = o || {};
  ctx.font = (o.weight || 900) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.base || 'middle';
  if (o.stroke !== false) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.lw || Math.max(5, size * 0.22);
    ctx.strokeStyle = o.stroke || '#2a140d';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- backdrops
export function drawBackground(ctx, placeId, t) {
  const W = 720, H = 1280;
  let g = ctx.createLinearGradient(0, 0, 0, H);
  if (placeId === 'tenda') { g.addColorStop(0, '#ffb24a'); g.addColorStop(0.45, '#ff8a3d'); g.addColorStop(1, '#7a3418'); }
  else if (placeId === 'pasar') { g.addColorStop(0, '#8fd6e8'); g.addColorStop(0.45, '#c9e9c4'); g.addColorStop(1, '#4d6b3a'); }
  else if (placeId === 'padang') { g.addColorStop(0, '#ffe08a'); g.addColorStop(0.45, '#f2b84b'); g.addColorStop(1, '#6b3c12'); }
  else if (placeId === 'malam') { g.addColorStop(0, '#241546'); g.addColorStop(0.5, '#5b2a6e'); g.addColorStop(1, '#1d0f2e'); }
  else if (placeId === 'pelabuhan') { g.addColorStop(0, '#8fd8f0'); g.addColorStop(0.45, '#4fa9d6'); g.addColorStop(1, '#123a5a'); }
  else { g.addColorStop(0, '#3a0f1c'); g.addColorStop(0.45, '#a52b1c'); g.addColorStop(1, '#2a0a10'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  if (placeId === 'tenda') {
    // tent canopy stripes and bulbs
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#e8482f' : '#fff3d8';
      ctx.beginPath();
      ctx.moveTo(i * 88 - 20, 0); ctx.lineTo(i * 88 + 88 - 20, 0); ctx.lineTo(i * 88 + 40 - 20, 66); ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    for (let i = 0; i < 8; i++) {
      const bx = 50 + i * 90, by = 92 + Math.sin(t * 2 + i) * 3;
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, 6.3); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60,20,10,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 84);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 84 + Math.sin((x / W) * Math.PI) * 22);
    ctx.stroke();
  } else if (placeId === 'pasar') {
    for (let i = 0; i < 6; i++) {
      const cols = ['#e8482f', '#f2a13a', '#3f9d6b', '#3b78c2', '#d24a8a', '#f4c542'];
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.moveTo(i * 130 - 20, 30); ctx.lineTo(i * 130 + 118, 30); ctx.lineTo(i * 130 + 70, 112); ctx.lineTo(i * 130 + 28, 112); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(i * 130 + 30, 30); ctx.lineTo(i * 130 + 62, 30); ctx.lineTo(i * 130 + 54, 112); ctx.lineTo(i * 130 + 44, 112); ctx.closePath(); ctx.fill();
    }
  } else if (placeId === 'padang') {
    // rack of plates and rendang bowls on the wall
    ctx.fillStyle = 'rgba(120,60,15,0.35)';
    roundRect(ctx, 120, 96, 480, 16, 8); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const px = 160 + i * 67;
      ctx.fillStyle = '#fdf6e6'; ctx.beginPath(); ctx.arc(px, 66, 24, 0, 6.3); ctx.fill();
      ctx.fillStyle = ['#c23a1f', '#e8a020', '#6a9a33', '#b0521f'][i % 4];
      ctx.beginPath(); ctx.arc(px, 66, 12, 0, 6.3); ctx.fill();
    }
  } else if (placeId === 'malam') {
    for (let i = 0; i < 40; i++) {
      const sx = (i * 197 + 31) % 720, sy = (i * 113) % 420;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.35 * Math.abs(Math.sin(t + i))) + ')';
      ctx.beginPath(); ctx.arc(sx, sy * 0.8 + 20, 2.2, 0, 6.3); ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const lx = 80 + i * 140, ly = 120 + Math.sin(t * 1.5 + i * 1.2) * 8;
      const gg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 70);
      gg.addColorStop(0, 'rgba(255,190,80,0.85)'); gg.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(lx, ly, 70, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.ellipse(lx, ly, 16, 22, 0, 0, 6.3); ctx.fill();
    }
  } else if (placeId === 'pelabuhan') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 4; i++) {
      const cx = 90 + i * 190 + Math.sin(t * 0.4 + i) * 20, cy = 120 + i * 14;
      ctx.beginPath(); ctx.ellipse(cx, cy, 54, 18, 0, 0, 6.3); ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,60,90,0.55)';
    ctx.fillRect(0, 300, 720, 12);
    for (let i = 0; i < 3; i++) {
      const bx = 140 + i * 230, by = 288 + Math.sin(t + i) * 5;
      ctx.beginPath(); ctx.moveTo(bx - 50, by); ctx.lineTo(bx + 50, by); ctx.lineTo(bx + 34, by + 26); ctx.lineTo(bx - 34, by + 26); ctx.closePath(); ctx.fill();
      ctx.fillRect(bx - 4, by - 56, 8, 56);
      ctx.beginPath(); ctx.moveTo(bx + 4, by - 54); ctx.lineTo(bx + 54, by - 10); ctx.lineTo(bx + 4, by - 10); ctx.closePath(); ctx.fill();
    }
  } else {
    // volcano
    ctx.fillStyle = 'rgba(20,8,12,0.85)';
    ctx.beginPath(); ctx.moveTo(-40, 460); ctx.lineTo(360, 120 + Math.sin(t * 0.8) * 3); ctx.lineTo(760, 460); ctx.closePath(); ctx.fill();
    const lg = ctx.createLinearGradient(0, 100, 0, 260);
    lg.addColorStop(0, '#ffd23a'); lg.addColorStop(1, '#ff3a1f');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(320, 130); ctx.lineTo(400, 130); ctx.lineTo(430, 230); ctx.lineTo(380, 200); ctx.lineTo(350, 260); ctx.lineTo(300, 200); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,140,40,0.4)';
    for (let i = 0; i < 5; i++) {
      const px = 360 + Math.sin(t * 0.7 + i * 1.7) * (30 + i * 14), py = 120 - ((t * 40 + i * 60) % 160);
      ctx.beginPath(); ctx.arc(px, py, 26 - i * 2, 0, 6.3); ctx.fill();
    }
  }
  ctx.restore();

  // woven mat the cobek sits on
  ctx.fillStyle = 'rgba(70, 38, 16, 0.55)';
  ctx.beginPath(); ctx.ellipse(360, 800, 356, 322, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.10)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.ellipse(360, 800, 340 - i * 6, 300 - i * 6, 0, 0, 6.3); ctx.stroke();
  }
}

// ---------------------------------------------------------------- cobek
export function drawCobek(ctx, cx, cy, R) {
  // outer stone rim
  let g = ctx.createRadialGradient(cx - 40, cy - 60, 40, cx, cy, R + 34);
  g.addColorStop(0, '#8c8377'); g.addColorStop(0.6, '#5f5850'); g.addColorStop(1, '#37322d');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R + 26, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#221d19'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, R + 26, 0, 6.3); ctx.stroke();
  // speckles on the rim
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R + 24, 0, 6.3); ctx.arc(cx, cy, R + 2, 0, 6.3, true); ctx.clip('evenodd');
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399, rr = R + 6 + (i % 5) * 4;
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.5 + (i % 3), 0, 6.3); ctx.fill();
  }
  ctx.restore();
  // inner bowl
  g = ctx.createRadialGradient(cx - 30, cy - 50, 20, cx, cy, R);
  g.addColorStop(0, '#4b443d'); g.addColorStop(0.75, '#3a342f'); g.addColorStop(1, '#241f1c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#1b1613'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, 6.3); ctx.stroke();
  // inner rough grooves
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(cx, cy, 52 + i * 40, 0.4 + i, 2.2 + i); ctx.stroke();
  }
}

// ---------------------------------------------------------------- ingredients
function face(ctx, r, m, look, blink) {
  const ey = -r * 0.12, ex = r * 0.32, er = r * 0.27;
  const lx = look ? Math.max(-1, Math.min(1, look.x)) * er * 0.35 : 0;
  const ly = look ? Math.max(-1, Math.min(1, look.y)) * er * 0.35 : 0;
  if (m < 0.25) {
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2.5, r * 0.1); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = s * ex;
      ctx.beginPath(); ctx.moveTo(x - er * 0.7, ey - er * 0.7); ctx.lineTo(x + er * 0.7, ey + er * 0.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + er * 0.7, ey - er * 0.7); ctx.lineTo(x - er * 0.7, ey + er * 0.7); ctx.stroke();
    }
  } else {
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s * ex, ey, er, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2, r * 0.07); ctx.stroke();
      if (blink) {
        ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2.5, r * 0.1);
        ctx.beginPath(); ctx.moveTo(s * ex - er * 0.7, ey); ctx.lineTo(s * ex + er * 0.7, ey); ctx.stroke();
      } else {
        ctx.fillStyle = '#2a140d';
        ctx.beginPath(); ctx.arc(s * ex + lx, ey + ly, er * 0.5, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s * ex + lx - er * 0.16, ey + ly - er * 0.18, er * 0.16, 0, 6.3); ctx.fill();
      }
    }
    // worried brows
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2, r * 0.075); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-ex - er * 0.6, ey - er * 1.15); ctx.lineTo(-ex + er * 0.5, ey - er * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + er * 0.6, ey - er * 1.15); ctx.lineTo(ex - er * 0.5, ey - er * 0.85); ctx.stroke();
  }
  // mouth
  ctx.fillStyle = '#3a120c';
  if (m < 0.5) {
    ctx.beginPath(); ctx.ellipse(0, r * 0.36, r * 0.3, r * (0.36 - m * 0.2), 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#ff8a8a';
    ctx.beginPath(); ctx.ellipse(0, r * 0.46, r * 0.16, r * 0.1, 0, 0, 6.3); ctx.fill();
  } else {
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2, r * 0.085); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, r * 0.42, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
}

export function drawChunk(ctx, kind, x, y, r, m, th, look, t) {
  const info = ING[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(th);
  const squish = 1 + (1 - m) * 0.12;
  ctx.scale(squish, 2 - squish);
  if (info.glow) {
    const gg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
    gg.addColorStop(0, 'rgba(255,170,40,0.75)'); gg.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, 6.3); ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, r * 0.11);
  ctx.strokeStyle = '#2a140d';
  const body = (fill) => { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.stroke(); };
  switch (kind) {
    case 'cabai': case 'cabaiHijau': case 'cabaiSetan': case 'meteor': {
      const col = info.color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, -r * 0.9);
      ctx.bezierCurveTo(r * 0.95, -r * 0.7, r * 1.0, r * 0.45, r * 0.15, r * 0.95);
      ctx.bezierCurveTo(-r * 0.7, r * 1.2, -r * 1.0, r * 0.2, -r * 0.5, -r * 0.7);
      ctx.closePath(); body(col);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.1, r * 0.18, r * 0.45, 0.3, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = Math.max(3, r * 0.16); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.85); ctx.quadraticCurveTo(-r * 0.1, -r * 1.12, r * 0.18, -r * 1.05); ctx.stroke();
      break;
    }
    case 'bawangPutih': case 'bawangMerah': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.bezierCurveTo(r * 1.0, -r * 0.7, r * 1.05, r * 0.85, 0, r * 0.9);
      ctx.bezierCurveTo(-r * 1.05, r * 0.85, -r * 1.0, -r * 0.7, 0, -r * 0.95);
      ctx.closePath(); body(info.color);
      ctx.strokeStyle = kind === 'bawangPutih' ? 'rgba(140,120,90,0.5)' : 'rgba(90,20,60,0.55)';
      ctx.lineWidth = Math.max(2, r * 0.08);
      for (const dx of [-0.32, 0.32]) { ctx.beginPath(); ctx.moveTo(dx * r, -r * 0.55); ctx.quadraticCurveTo(dx * r * 1.5, r * 0.2, dx * r * 0.6, r * 0.8); ctx.stroke(); }
      break;
    }
    case 'tomat': case 'jeruk': case 'mangga': {
      if (kind === 'mangga') {
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 1.05, 0, 0, 6.3); body(info.color);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); body(info.color);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.22, r * 0.14, -0.6, 0, 6.3); ctx.fill();
      if (kind === 'tomat') {
        ctx.fillStyle = '#3f9d3a'; ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2, r * 0.08);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.256 + 0.4;
          ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.34, -r * 0.66 + Math.sin(a) * r * 0.2, r * 0.3, r * 0.12, a, 0, 6.3); ctx.fill(); ctx.stroke();
        }
      }
      break;
    }
    case 'terasi': case 'gulaMerah': {
      if (kind === 'terasi') { roundRect(ctx, -r * 0.9, -r * 0.7, r * 1.8, r * 1.4, r * 0.28); body(info.color); }
      else { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.95, r * 0.8); ctx.lineTo(-r * 0.95, r * 0.8); ctx.closePath(); body(info.color); }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((i - 2) * r * 0.3, r * 0.3, r * 0.07, 0, 6.3); ctx.fill(); }
      break;
    }
    case 'garam': case 'kelapa': {
      ctx.beginPath(); ctx.moveTo(-r, r * 0.7); ctx.quadraticCurveTo(0, -r * 1.1, r, r * 0.7); ctx.closePath(); body(info.color);
      ctx.fillStyle = kind === 'garam' ? 'rgba(120,160,190,0.6)' : 'rgba(190,160,120,0.5)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((i - 1.5) * r * 0.36, r * 0.25 + (i % 2) * 4, r * 0.07, 0, 6.3); ctx.fill(); }
      break;
    }
    case 'kacang': {
      ctx.beginPath(); ctx.ellipse(-r * 0.38, 0, r * 0.64, r * 0.8, 0, 0, 6.3); body(info.color);
      ctx.beginPath(); ctx.ellipse(r * 0.38, 0, r * 0.64, r * 0.8, 0, 0, 6.3); body(info.color);
      ctx.strokeStyle = 'rgba(120,80,30,0.55)'; ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.5); ctx.lineTo(-r * 0.3, r * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.35, -r * 0.5); ctx.lineTo(r * 0.35, r * 0.5); ctx.stroke();
      break;
    }
    case 'serai': {
      ctx.save(); ctx.rotate(-0.5);
      roundRect(ctx, -r * 0.28, -r * 1.05, r * 0.56, r * 2.1, r * 0.26); body(info.color);
      ctx.strokeStyle = 'rgba(140,150,60,0.6)'; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.2, i * r * 0.5); ctx.lineTo(r * 0.2, i * r * 0.5); ctx.stroke(); }
      ctx.restore();
      break;
    }
    case 'daunJeruk': {
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 1.05, r, 0); ctx.quadraticCurveTo(0, r * 1.05, -r, 0); ctx.closePath(); body(info.color);
      ctx.strokeStyle = 'rgba(20,70,20,0.6)'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(r * 0.8, 0); ctx.stroke();
      break;
    }
    case 'petai': {
      for (const p of [[-0.5, 0.2], [0.35, -0.35], [0.45, 0.45]]) {
        ctx.beginPath(); ctx.ellipse(p[0] * r, p[1] * r, r * 0.5, r * 0.34, p[0], 0, 6.3); body(info.color);
      }
      break;
    }
    case 'merica': case 'andaliman': {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257, d = i === 0 ? 0 : r * 0.55;
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.42, 0, 6.3); body(info.color);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(Math.cos(a) * d - r * 0.12, Math.sin(a) * d - r * 0.14, r * 0.1, 0, 6.3); ctx.fill();
      }
      break;
    }
    case 'kencur': default: {
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r * 1.0, 0.2, 0, 6.3); body(info.color);
      ctx.strokeStyle = 'rgba(150,110,60,0.5)'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0.2, 2.4); ctx.stroke();
      break;
    }
  }
  // tiny face
  if (r >= 15) face(ctx, r * 0.92, m, look, (Math.floor(t * 2.3 + th * 3) % 7) === 0 && m > 0.5);
  ctx.restore();
}

// ---------------------------------------------------------------- pestle
export function drawPestle(ctx, x, y, ang, press) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(14, 22, 62, 46, 0, 0, 6.3); ctx.fill();
  // handle
  ctx.lineJoin = 'round';
  const stem = ctx.createLinearGradient(-20, 0, 20, 0);
  stem.addColorStop(0, '#c98f4d'); stem.addColorStop(0.5, '#a5703a'); stem.addColorStop(1, '#7a4d25');
  ctx.fillStyle = stem; ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(8, -6);
  ctx.lineTo(64, -92);
  ctx.quadraticCurveTo(82, -122, 100, -118);
  ctx.quadraticCurveTo(124, -112, 118, -84);
  ctx.lineTo(48, 18);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // head
  const head = ctx.createRadialGradient(-14, -8, 8, 0, 0, 54);
  head.addColorStop(0, press ? '#e7b06a' : '#d69a52'); head.addColorStop(0.7, '#a06430'); head.addColorStop(1, '#6f4320');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(-40, -22);
  ctx.quadraticCurveTo(-52, 14, -10, 40);
  ctx.quadraticCurveTo(42, 48, 48, 6);
  ctx.quadraticCurveTo(44, -34, 4, -40);
  ctx.quadraticCurveTo(-24, -42, -40, -22);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,30,10,0.45)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-22, -10); ctx.quadraticCurveTo(6, -2, 26, -14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, 12); ctx.quadraticCurveTo(8, 20, 30, 8); ctx.stroke();
  ctx.restore();
}

// small ingredient icon (no face) for order bubbles
export function drawIngIcon(ctx, kind, x, y, r) {
  const info = ING[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, 6.3);
  ctx.fillStyle = 'rgba(255,250,235,0.92)'; ctx.fill();
  ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2.5, r * 0.14); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, 6.3);
  ctx.fillStyle = info.color; ctx.fill();
  ctx.strokeStyle = '#2a140d'; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.22, r * 0.18, 0, 6.3); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- customers
export function drawCustomer(ctx, cust, x, y, s, mood, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const bob = mood === 'happy' ? Math.sin(t * 9) * 5 : Math.sin(t * 2) * 2;
  ctx.translate(0, bob);
  ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#2a140d';
  // shoulders
  ctx.fillStyle = cust.shirt;
  ctx.beginPath(); ctx.moveTo(-96, 190); ctx.quadraticCurveTo(-104, 66, -30, 46); ctx.lineTo(30, 46); ctx.quadraticCurveTo(104, 66, 96, 190); ctx.closePath(); ctx.fill(); ctx.stroke();
  // neck
  ctx.fillStyle = cust.skin; roundRect(ctx, -22, 18, 44, 44, 14); ctx.fill(); ctx.stroke();
  // head
  const hs = mood === 'fire' ? 1 : 1;
  ctx.fillStyle = cust.skin;
  ctx.beginPath(); ctx.ellipse(0, -52, 74 * hs, 78 * hs, 0, 0, 6.3); ctx.fill(); ctx.stroke();
  // hair + hat
  ctx.fillStyle = cust.hair;
  if (cust.hat === 'bun') {
    ctx.beginPath(); ctx.arc(0, -118, 30, 0, 6.3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -84, 76, 44, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'cap') {
    ctx.fillStyle = '#1f2430';
    ctx.beginPath(); ctx.ellipse(0, -112, 74, 40, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -106, 92, 16, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'pony') {
    ctx.beginPath(); ctx.ellipse(-74, -40, 22, 52, 0.2, 0, 6.3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -92, 78, 44, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'sun') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.ellipse(0, -112, 110, 20, 0, 0, 6.3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -136, 56, 36, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'songkok') {
    ctx.fillStyle = '#191414';
    roundRect(ctx, -56, -164, 112, 66, 16); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'kid') {
    ctx.fillStyle = '#e8482f';
    ctx.beginPath(); ctx.ellipse(0, -110, 78, 44, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(70, -108, 46, 14, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
  } else if (cust.hat === 'chef') {
    ctx.fillStyle = '#ffffff';
    for (const dx of [-44, 0, 44]) { ctx.beginPath(); ctx.arc(dx, -150, 38, 0, 6.3); ctx.fill(); ctx.stroke(); }
    roundRect(ctx, -64, -146, 128, 40, 10); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(0, -86, 78, 46, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  }
  // face
  const ey = -58;
  ctx.fillStyle = mood === 'fire' ? '#e8402a' : cust.skin;
  if (mood === 'fire' || mood === 'wow') {
    ctx.fillStyle = 'rgba(230,60,30,0.35)';
    ctx.beginPath(); ctx.ellipse(0, -52, 74, 78, 0, 0, 6.3); ctx.fill();
  }
  if (mood === 'happy') {
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const sx of [-26, 26]) { ctx.beginPath(); ctx.arc(sx, ey + 4, 12, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.fillStyle = '#3a120c';
    ctx.beginPath(); ctx.arc(0, -22, 24, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ff8a8a'; ctx.beginPath(); ctx.ellipse(0, -8, 14, 8, 0, 0, 6.3); ctx.fill();
  } else if (mood === 'sad') {
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const sx of [-26, 26]) { ctx.beginPath(); ctx.arc(sx, ey - 12, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -6, 20, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#6fc4ff'; ctx.beginPath(); ctx.ellipse(-44, -34, 7, 13, 0, 0, 6.3); ctx.fill();
  } else if (mood === 'fire') {
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const sx of [-26, 26]) { ctx.beginPath(); ctx.arc(sx, ey + 6, 10, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    ctx.fillStyle = '#3a120c';
    ctx.beginPath(); ctx.ellipse(0, -18, 24, 26 + Math.sin(t * 18) * 3, 0, 0, 6.3); ctx.fill();
    // steam jets
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 6;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const off = (t * 260 + i * 40) % 80;
        ctx.beginPath(); ctx.moveTo(sx * 76, -84); ctx.lineTo(sx * (84 + off * 0.5), -90 - off * 0.5); ctx.stroke();
      }
    }
  } else {
    for (const sx of [-26, 26]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, ey, 14, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#2a140d'; ctx.beginPath(); ctx.arc(sx + (mood === 'wow' ? 0 : 2), ey + 2, mood === 'wow' ? 4 : 7, 0, 6.3); ctx.fill();
    }
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -26, 16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (mood === 'wow') { ctx.fillStyle = '#3a120c'; ctx.beginPath(); ctx.ellipse(0, -16, 12, 15, 0, 0, 6.3); ctx.fill(); }
  }
  ctx.restore();
}

// chili-shaped life icon
export function drawChiliHeart(ctx, x, y, r, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r);
  ctx.bezierCurveTo(r * 0.95, -r * 0.85, r * 1.05, r * 0.3, r * 0.1, r);
  ctx.bezierCurveTo(-r * 0.5, r * 1.15, -r * 1.05, r * 0.75, -r * 0.95, r * 0.1);
  ctx.bezierCurveTo(-r * 0.7, -r * 0.55, -r * 0.4, -r * 0.9, -r * 0.2, -r);
  ctx.closePath();
  ctx.fillStyle = full ? '#e6291f' : 'rgba(60,30,20,0.55)';
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.22); ctx.strokeStyle = '#2a140d'; ctx.stroke();
  if (full) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.25, r * 0.16, r * 0.36, 0.3, 0, 6.3); ctx.fill();
  }
  ctx.strokeStyle = full ? '#3f8f3a' : '#5a4a3a'; ctx.lineWidth = Math.max(3, r * 0.2); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.95); ctx.lineTo(-r * 0.5, -r * 1.35); ctx.stroke();
  ctx.restore();
}

export function drawSeed(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0.6, 0, 6.3); ctx.fill();
}
