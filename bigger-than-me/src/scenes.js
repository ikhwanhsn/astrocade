// The nine places to fish, each with its own sky, water, far shapes and foreground.
import { OUT, roundRect } from './fish.js';

export const HORIZON = 470;
export const FG_Y = 1004;

export const SPOTS = [
  { key: 'puddle', name: { en: 'Puddle', id: 'Genangan' }, fish: ['boot', 'sardine', 'goldfish', 'king'], sky: ['#63c8ff', '#c9f2ff'], water: ['#4fb4e8', '#1c6fb0'], far: 'houses', fg: 'curb', sun: '#fff3a0', cel: 'sun' },
  { key: 'tub', name: { en: 'Bathtub', id: 'Bak Mandi' }, fish: ['soap', 'guppy', 'duck', 'bass'], sky: ['#ffd8ea', '#fff3f8'], water: ['#6fe0e8', '#2f9fd6'], far: 'tiles', fg: 'tub', sun: '#fff', cel: 'bubbles' },
  { key: 'koi', name: { en: 'Koi Garden', id: 'Taman Koi' }, fish: ['lily', 'koi', 'palmtail', 'dragon'], sky: ['#8fe3c0', '#e6ffe9'], water: ['#3fbfa0', '#136a6a'], far: 'trees', fg: 'rocks', sun: '#fff7c2', cel: 'sun' },
  { key: 'plaza', name: { en: 'Fountain Plaza', id: 'Alun-Alun Air Mancur' }, fish: ['coin', 'brass', 'trout', 'fountain'], sky: ['#ffb56b', '#ffe9b8'], water: ['#56b9e8', '#2559a8'], far: 'city', fg: 'plaza', sun: '#fff0a0', cel: 'sun' },
  { key: 'pier', name: { en: 'Midnight Pier', id: 'Dermaga Tengah Malam' }, fish: ['eel', 'moonfish', 'angler', 'tuna'], sky: ['#131a4a', '#39418a'], water: ['#243a7a', '#0c1640'], far: 'night', fg: 'pier', sun: '#f4f1c8', cel: 'moon' },
  { key: 'reef', name: { en: 'Coral Reef', id: 'Karang Laut' }, fish: ['star', 'clown', 'puffer', 'kraken'], sky: ['#1b9ad6', '#63e0f2'], water: ['#1480c8', '#0a3f8a'], far: 'coral', fg: 'reef', sun: '#bff6ff', cel: 'bubbles' },
  { key: 'lava', name: { en: 'Lava Lake', id: 'Danau Lava' }, fish: ['cinder', 'ember', 'magma', 'inferno'], sky: ['#3a0f1c', '#a3261a'], water: ['#ff8a2a', '#b81e00'], far: 'volcano', fg: 'lava', sun: '#ffd27a', cel: 'sun' },
  { key: 'cloud', name: { en: 'Cloud Nine', id: 'Awan Kesembilan' }, fish: ['cloud', 'raindrop', 'kite', 'skywhale'], sky: ['#9c7bff', '#ffc4e8'], water: ['#b8e6ff', '#6f8cff'], far: 'clouds', fg: 'cloud', sun: '#fff6d0', cel: 'sun' },
  { key: 'space', name: { en: 'Space Pond', id: 'Kolam Angkasa' }, fish: ['moonboot', 'comets', 'starfish', 'cosmic'], sky: ['#120a33', '#3a1a6e'], water: ['#4a2bb0', '#160a4a'], far: 'space', fg: 'moonrock', sun: '#e8dcff', cel: 'moon' },
];

function sky(ctx, s, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, s.sky[0]); g.addColorStop(1, s.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 720, HORIZON + 4);
}

function water(ctx, s, t) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, 1280);
  g.addColorStop(0, s.water[0]); g.addColorStop(1, s.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, 720, 1280 - HORIZON);
}

function clouds(ctx, t, col, n, y0) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = ((i * 233 + t * (6 + i * 2)) % 900) - 90, y = y0 + (i % 3) * 46;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, 6.2832); ctx.arc(x + 38, y - 12, 42, 0, 6.2832); ctx.arc(x + 84, y, 32, 0, 6.2832);
    ctx.fill();
  }
}

function sun(ctx, s, t) {
  const x = 566, y = 150;
  const g = ctx.createRadialGradient(x, y, 10, x, y, 150);
  g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.35, s.sun + 'aa'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 150, 0, 6.2832); ctx.fill();
  ctx.fillStyle = s.sun; ctx.beginPath(); ctx.arc(x, y, 62, 0, 6.2832); ctx.fill();
}

function moon(ctx, s, t) {
  const x = 560, y = 140;
  const g = ctx.createRadialGradient(x, y, 10, x, y, 140);
  g.addColorStop(0, 'rgba(255,255,230,0.35)'); g.addColorStop(1, 'rgba(255,255,230,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 140, 0, 6.2832); ctx.fill();
  ctx.fillStyle = s.sun; ctx.beginPath(); ctx.arc(x, y, 56, 0, 6.2832); ctx.fill();
  ctx.fillStyle = s.sky[0]; ctx.beginPath(); ctx.arc(x + 26, y - 16, 48, 0, 6.2832); ctx.fill();
}

function stars(ctx, t, n) {
  for (let i = 0; i < n; i++) {
    const x = (i * 197 + 61) % 720, y = (i * 83 + 23) % 360;
    const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 6.2832); ctx.fill();
  }
}

function far(ctx, s, t) {
  const H = HORIZON;
  ctx.fillStyle = s.sky[0];
  switch (s.far) {
    case 'houses': {
      ctx.fillStyle = 'rgba(70,110,160,0.40)';
      const xs = [20, 110, 200, 300, 380, 470, 560, 650];
      for (let i = 0; i < xs.length; i++) { const w = 70 + (i % 3) * 18, h = 70 + (i * 37) % 90; ctx.fillRect(xs[i], H - h, w, h); ctx.beginPath(); ctx.moveTo(xs[i] - 6, H - h); ctx.lineTo(xs[i] + w / 2, H - h - 34); ctx.lineTo(xs[i] + w + 6, H - h); ctx.fill(); }
      break;
    }
    case 'tiles': {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
      for (let x = 0; x <= 720; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 40; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,140,190,0.55)'; roundRect(ctx, 48, H - 104, 56, 104, 14); ctx.fill();
      ctx.fillStyle = 'rgba(120,200,255,0.55)'; roundRect(ctx, 112, H - 78, 44, 78, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,90,0.55)'; roundRect(ctx, 590, H - 92, 50, 92, 14); ctx.fill();
      break;
    }
    case 'trees': {
      ctx.fillStyle = 'rgba(40,130,90,0.42)';
      for (let i = 0; i < 6; i++) { const x = 50 + i * 130; ctx.beginPath(); ctx.arc(x, H - 26, 62, 0, 6.2832); ctx.arc(x + 46, H - 48, 46, 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = 'rgba(90,60,30,0.35)'; for (let i = 0; i < 3; i++) { ctx.fillRect(168 + i * 180, H - 96, 16, 96); }
      break;
    }
    case 'city': {
      ctx.fillStyle = 'rgba(120,70,90,0.36)';
      for (let i = 0; i < 7; i++) { const x = i * 108 - 10, h = 90 + ((i * 53) % 120); ctx.fillRect(x, H - h, 86, h); }
      ctx.fillStyle = 'rgba(255,240,180,0.5)';
      for (let i = 0; i < 7; i++) { const x = i * 108 - 10, h = 90 + ((i * 53) % 120); for (let k = 0; k < 3; k++) ctx.fillRect(x + 14 + k * 22, H - h + 20 + k * 26, 12, 14); }
      break;
    }
    case 'night': {
      stars(ctx, t, 40);
      ctx.fillStyle = 'rgba(10,14,44,0.75)';
      for (let i = 0; i < 8; i++) { const x = i * 96 - 8, h = 60 + ((i * 47) % 100); ctx.fillRect(x, H - h, 80, h); }
      ctx.fillStyle = 'rgba(255,225,140,0.7)';
      for (let i = 0; i < 8; i++) { const x = i * 96 - 8, h = 60 + ((i * 47) % 100); for (let k = 0; k < 3; k++) ctx.fillRect(x + 12 + k * 22, H - h + 18 + k * 24, 10, 12); }
      break;
    }
    case 'coral': {
      ctx.fillStyle = 'rgba(255,120,170,0.45)';
      for (let i = 0; i < 7; i++) { const x = 40 + i * 106, h = 70 + (i * 37) % 70; ctx.beginPath(); ctx.ellipse(x, H, 26, h, 0, 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,210,90,0.4)';
      for (let i = 0; i < 5; i++) { const x = 86 + i * 140; ctx.beginPath(); ctx.ellipse(x, H, 18, 60 + (i * 31) % 60, 0, 0, 6.2832); ctx.fill(); }
      for (let i = 0; i < 9; i++) { const x = (i * 177) % 720, y = 380 - ((i * 59) % 220) + Math.sin(t * 1.4 + i) * 8; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 8 + (i % 3) * 4, 0, 6.2832); ctx.stroke(); }
      break;
    }
    case 'volcano': {
      ctx.fillStyle = 'rgba(40,8,16,0.75)';
      ctx.beginPath(); ctx.moveTo(-20, H); ctx.lineTo(190, 180); ctx.lineTo(280, 300); ctx.lineTo(420, 150); ctx.lineTo(560, 340); ctx.lineTo(740, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,40,0.85)';
      ctx.beginPath(); ctx.moveTo(400, 168); ctx.lineTo(420, 150); ctx.lineTo(446, 196); ctx.lineTo(432, 262); ctx.lineTo(410, 214); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,90,0.45)'; for (let i = 0; i < 6; i++) { const a = t * 0.4 + i; ctx.beginPath(); ctx.arc(420 + Math.sin(a * 3 + i) * 26, 120 - ((a * 46) % 110), 8 + (i % 3) * 4, 0, 6.2832); ctx.fill(); }
      break;
    }
    case 'clouds': {
      clouds(ctx, t, 'rgba(255,255,255,0.6)', 4, 120);
      clouds(ctx, t * 1.4, 'rgba(255,235,255,0.5)', 4, 250);
      ctx.fillStyle = 'rgba(120,90,220,0.35)'; ctx.beginPath(); ctx.ellipse(360, H + 10, 520, 70, 0, 0, 6.2832); ctx.fill();
      break;
    }
    case 'space': {
      stars(ctx, t, 70);
      const g = ctx.createRadialGradient(140, 190, 10, 140, 190, 170);
      g.addColorStop(0, 'rgba(160,110,255,0.65)'); g.addColorStop(1, 'rgba(160,110,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(140, 190, 170, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ff9edb'; ctx.beginPath(); ctx.arc(150, 190, 44, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,0.9)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(150, 190, 84, 22, -0.3, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = 'rgba(20,10,60,0.75)'; ctx.beginPath(); ctx.ellipse(360, H + 24, 540, 56, 0, 0, 6.2832); ctx.fill();
      break;
    }
  }
}

function waterLines(ctx, s, t) {
  const base = HORIZON;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let r = 0; r < 8; r++) {
    const y = base + 28 + r * r * 11 + (r % 2) * 6;
    const amp = 4 + r * 1.6, wl = 120 + r * 26, sp = 14 + r * 8;
    ctx.beginPath();
    for (let x = -20; x <= 740; x += 24) {
      const yy = y + Math.sin((x + t * sp * (r % 2 ? 1 : -1)) / wl) * amp;
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(0, HORIZON - 4, 720, 6);
  ctx.restore();
}

export function drawScene(ctx, spotIdx, t, air) {
  const s = SPOTS[spotIdx] || SPOTS[0];
  sky(ctx, s, t);
  if (s.cel === 'moon') moon(ctx, s, t); else if (s.cel === 'sun') sun(ctx, s, t);
  if (s.cel === 'bubbles') {
    for (let i = 0; i < 12; i++) {
      const x = (i * 131 + 30) % 720, y = 420 - ((t * (18 + i * 3) + i * 70) % 420);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 10 + (i % 4) * 7, 0, 6.2832); ctx.stroke();
    }
  }
  far(ctx, s, t);
  water(ctx, s, t);
  // reflected sun / moon glow on water
  const g = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 190);
  g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, 720, 190);
  waterLines(ctx, s, t);
  fg(ctx, s, t, air || 0);
}

function fg(ctx, s, t, air) {
  const y = FG_Y + air;
  switch (s.fg) {
    case 'curb': {
      ctx.fillStyle = '#9aa3ad'; ctx.fillRect(0, y, 720, 70);
      ctx.fillStyle = '#b9c2cc'; ctx.fillRect(0, y, 720, 16);
      ctx.fillStyle = '#6f7883'; for (let x = 20; x < 720; x += 110) ctx.fillRect(x, y + 20, 60, 8);
      ctx.fillStyle = '#7e8a6a'; ctx.fillRect(0, y + 70, 720, 300);
      ctx.fillStyle = '#8fa06f'; for (let i = 0; i < 40; i++) { const gx = (i * 173) % 720, gy = y + 84 + ((i * 61) % 170); ctx.fillRect(gx, gy, 6, 18); }
      break;
    }
    case 'tub': {
      ctx.fillStyle = '#f4f8ff'; roundRect(ctx, -40, y - 14, 800, 90, 44); ctx.fill();
      ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#dfe8f6'; ctx.fillRect(0, y + 68, 720, 300);
      ctx.fillStyle = '#c7d4e8'; for (let x = 0; x < 720; x += 90) ctx.fillRect(x, y + 70, 4, 300);
      break;
    }
    case 'rocks': {
      ctx.fillStyle = '#5f6f66';
      ctx.beginPath(); ctx.moveTo(0, y + 60);
      ctx.quadraticCurveTo(120, y - 20, 260, y + 10); ctx.quadraticCurveTo(430, y - 30, 560, y + 16); ctx.quadraticCurveTo(660, y - 4, 720, y + 40); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6f9a5a'; ctx.beginPath(); ctx.ellipse(120, y + 22, 80, 18, 0.1, 0, 6.2832); ctx.ellipse(600, y + 26, 70, 16, -0.1, 0, 6.2832); ctx.fill();
      break;
    }
    case 'plaza': {
      ctx.fillStyle = '#d9c3a5'; ctx.fillRect(0, y, 720, 300);
      ctx.strokeStyle = '#c2a887'; ctx.lineWidth = 4;
      for (let x = 0; x < 720; x += 90) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 30, 1280); ctx.stroke(); }
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(0, y + k * 48 + 10); ctx.lineTo(720, y + k * 48 + 10); ctx.stroke(); }
      break;
    }
    case 'pier': {
      ctx.fillStyle = '#7a5230'; ctx.fillRect(0, y, 720, 300);
      ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 5; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(0, y + 16 + k * 44); ctx.lineTo(720, y + 16 + k * 44); ctx.stroke(); }
      ctx.fillStyle = '#8f6238'; for (let x = 30; x < 720; x += 120) { ctx.beginPath(); ctx.arc(x, y + 20 + (x % 3) * 30, 6, 0, 6.2832); ctx.fill(); }
      break;
    }
    case 'reef': {
      ctx.fillStyle = '#f2d9a0';
      ctx.beginPath(); ctx.moveTo(0, y + 40); ctx.quadraticCurveTo(200, y - 10, 400, y + 22); ctx.quadraticCurveTo(600, y - 6, 720, y + 34); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8fb1'; ctx.beginPath(); ctx.ellipse(96, y + 26, 34, 50, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(628, y + 24, 26, 44, 0, 0, 6.2832); ctx.fill();
      break;
    }
    case 'lava': {
      ctx.fillStyle = '#3a1418';
      ctx.beginPath(); ctx.moveTo(0, y + 30); ctx.quadraticCurveTo(180, y - 14, 360, y + 16); ctx.quadraticCurveTo(560, y - 16, 720, y + 26); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff8a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const x = 60 + i * 150; ctx.beginPath(); ctx.moveTo(x, y + 46); ctx.lineTo(x + 30, y + 110); ctx.lineTo(x - 14, y + 170); ctx.stroke(); }
      break;
    }
    case 'cloud': {
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(40 + i * 108, y + 26 + Math.sin(t * 1.1 + i) * 5, 72, 0, 6.2832); ctx.fill(); }
      ctx.fillRect(0, y + 20, 720, 300);
      break;
    }
    case 'moonrock': {
      ctx.fillStyle = '#6a6f93';
      ctx.beginPath(); ctx.moveTo(0, y + 40); ctx.quadraticCurveTo(160, y - 12, 340, y + 12); ctx.quadraticCurveTo(560, y - 18, 720, y + 32); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#565b7c';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(60 + i * 150, y + 56 + (i % 2) * 26, 26, 10, 0, 0, 6.2832); ctx.fill(); }
      break;
    }
  }
}
