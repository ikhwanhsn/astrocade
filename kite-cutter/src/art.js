// Procedural art for Adu Layangan. Everything here is shapes, no image files.
// Backdrops are painted once per place into an offscreen canvas and cached.

export const W = 720;
export const H = 1280;

const PAL = {
  kampung: { sky: ['#41528f', '#ff9d6b', '#ffc56b', '#ffe6a8'], sun: '#fff3c4', sunY: 0.80, hill: '#5b3a63', hill2: '#3d2a4d', roof: '#7b2d2a', roof2: '#b8442f', accent: '#ffd166', night: 0 },
  sawah: { sky: ['#3aa0e0', '#8fd6ff', '#d8f2ff', '#f6fbe5'], sun: '#fff9d6', sunY: 0.22, hill: '#7fc56b', hill2: '#4e9a4c', roof: '#8a5a2b', roof2: '#c98a3a', accent: '#ffd93d', night: 0 },
  pasar: { sky: ['#3b8fd8', '#6ec6ff', '#cdefff', '#fff6d5'], sun: '#fffbcc', sunY: 0.16, hill: '#8d99b8', hill2: '#5f6d92', roof: '#c93b4a', roof2: '#f1a33c', accent: '#35c2c2', night: 0 },
  pelabuhan: { sky: ['#3d2a6b', '#f0626a', '#ff9d5c', '#ffd98a'], sun: '#fff0b8', sunY: 0.70, hill: '#3a2a5c', hill2: '#241a40', roof: '#4c3a5a', roof2: '#7a5a6a', accent: '#ffd166', night: 0 },
  kota: { sky: ['#0e1a3f', '#1d2f6b', '#2f4b96', '#6f7fc0'], sun: '#e8f2ff', sunY: 0.14, hill: '#131c3c', hill2: '#0c1229', roof: '#1b2445', roof2: '#2b3a68', accent: '#ffd166', night: 1 },
  puncak: { sky: ['#2f74c8', '#6db2ff', '#ffd6a8', '#fff1d6'], sun: '#fff4c9', sunY: 0.42, hill: '#7b8fb8', hill2: '#4c5f8a', roof: '#4c556b', roof2: '#6d7896', accent: '#ffd166', night: 0 },
  malam: { sky: ['#070b22', '#131a45', '#2a2d68', '#5a4f8e'], sun: '#fdf6d8', sunY: 0.20, hill: '#0b1030', hill2: '#070a20', roof: '#131a3a', roof2: '#1d2752', accent: '#ffcf5c', night: 1 },
};

export function palette(placeId) {
  return PAL[placeId] || PAL.kampung;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function ridge(ctx, y, amp, color, seed, step) {
  const r = rng(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  let x = 0;
  let base = y;
  while (x < W + 80) {
    const w = 90 + r() * 120;
    const h = amp * (0.4 + r() * 0.8);
    ctx.lineTo(x, base);
    ctx.quadraticCurveTo(x + w * 0.5, base - h, x + w, base + (r() - 0.5) * amp * 0.2);
    x += w;
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, s, alpha, col) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col || '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * s, 26 * s, 0, 0, 6.3);
  ctx.ellipse(x - 42 * s, y + 8 * s, 42 * s, 20 * s, 0, 0, 6.3);
  ctx.ellipse(x + 46 * s, y + 6 * s, 46 * s, 21 * s, 0, 0, 6.3);
  ctx.ellipse(x + 8 * s, y - 18 * s, 34 * s, 24 * s, 0, 0, 6.3);
  ctx.fill();
  ctx.restore();
}

function house(ctx, x, y, w, roofCol, wallCol, roof2) {
  ctx.fillStyle = wallCol;
  ctx.fillRect(x, y, w, 60);
  ctx.fillStyle = roofCol;
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + w / 2, y - w * 0.34);
  ctx.lineTo(x + w + 10, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = roof2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y - w * 0.34);
  ctx.lineTo(x + w + 10, y);
  ctx.lineTo(x + w * 0.5, y);
  ctx.closePath();
  ctx.fill();
}

function palm(ctx, x, y, h, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(4, h * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + h * 0.12, y - h * 0.5, x + h * 0.05, y - h);
  ctx.stroke();
  ctx.lineWidth = Math.max(3, h * 0.03);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 5);
    ctx.beginPath();
    ctx.moveTo(x + h * 0.05, y - h);
    ctx.quadraticCurveTo(
      x + h * 0.05 + Math.cos(a) * h * 0.34,
      y - h + Math.sin(a) * h * 0.3 - h * 0.05,
      x + h * 0.05 + Math.cos(a) * h * 0.46,
      y - h + Math.sin(a) * h * 0.3 + h * 0.14
    );
    ctx.stroke();
  }
}

// ---------- backdrops ----------
export function buildBackdrop(placeId) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const p = palette(placeId);
  const r = rng(placeId.length * 7919 + placeId.charCodeAt(0) * 131);

  const g = ctx.createLinearGradient(0, 0, 0, H * 0.9);
  g.addColorStop(0, p.sky[0]);
  g.addColorStop(0.45, p.sky[1]);
  g.addColorStop(0.78, p.sky[2]);
  g.addColorStop(1, p.sky[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (p.night) {
    for (let i = 0; i < 90; i++) {
      const x = r() * W;
      const y = r() * H * 0.62;
      const rad = r() * 1.6 + 0.5;
      ctx.globalAlpha = 0.3 + r() * 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // sun or moon
  const sx = placeId === 'puncak' ? 520 : 360;
  const sy = H * p.sunY;
  ctx.save();
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 220);
  glow.addColorStop(0, p.night ? 'rgba(253,246,216,0.55)' : 'rgba(255,240,180,0.85)');
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 220, 0, 6.3);
  ctx.fill();
  ctx.fillStyle = p.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, p.night ? 66 : 74, 0, 6.3);
  ctx.fill();
  if (p.night) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.arc(sx - 18, sy - 16, 14, 0, 6.3);
    ctx.arc(sx + 22, sy + 12, 20, 0, 6.3);
    ctx.arc(sx + 6, sy - 30, 9, 0, 6.3);
    ctx.fill();
  }
  ctx.restore();

  // far clouds
  for (let i = 0; i < 7; i++) {
    cloud(ctx, r() * W, 120 + r() * 420, 0.7 + r() * 0.9, p.night ? 0.14 : 0.35, '#ffffff');
  }

  // place specific layers
  if (placeId === 'kampung') {
    ridge(ctx, H * 0.80, 130, p.hill, 11, 0);
    ridge(ctx, H * 0.86, 90, p.hill2, 23, 0);
    for (let i = 0; i < 3; i++) palm(ctx, 70 + i * 260 + r() * 60, H * 0.88, 190 + r() * 50, p.hill2);
    for (let i = 0; i < 9; i++) house(ctx, -20 + i * 86, H * 0.90 + (i % 2) * 12, 78, p.roof, p.roof2, p.roof);
    // mosque dome and tower
    ctx.fillStyle = p.roof2;
    ctx.beginPath();
    ctx.arc(600, H * 0.855, 30, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(574, H * 0.855, 52, 40);
    ctx.fillRect(636, H * 0.79, 12, 90);
  } else if (placeId === 'sawah') {
    ridge(ctx, H * 0.72, 110, '#a8d98c', 31, 0);
    ridge(ctx, H * 0.79, 80, p.hill, 47, 0);
    ridge(ctx, H * 0.86, 60, p.hill2, 59, 0);
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, H * (0.74 + i * 0.025));
      ctx.lineTo(W, H * (0.72 + i * 0.025));
      ctx.stroke();
    }
    palm(ctx, 120, H * 0.86, 200, '#3f7a35');
    palm(ctx, 610, H * 0.87, 175, '#3f7a35');
    // saung (hut) and scarecrow
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(280, H * 0.828, 90, 46);
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath();
    ctx.moveTo(266, H * 0.828);
    ctx.lineTo(325, H * 0.79);
    ctx.lineTo(384, H * 0.828);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(480, H * 0.865);
    ctx.lineTo(480, H * 0.79);
    ctx.moveTo(448, H * 0.82);
    ctx.lineTo(512, H * 0.82);
    ctx.stroke();
    ctx.fillStyle = '#e8c07a';
    ctx.beginPath();
    ctx.arc(480, H * 0.785, 14, 0, 6.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(462, H * 0.79);
    ctx.lineTo(498, H * 0.79);
    ctx.lineTo(480, H * 0.762);
    ctx.closePath();
    ctx.fill();
  } else if (placeId === 'pasar') {
    ridge(ctx, H * 0.84, 70, p.hill, 71, 0);
    const cols = ['#e94f37', '#f6c445', '#39a0d0', '#4caf50', '#e76fa3'];
    for (let i = 0; i < 7; i++) {
      const x = i * 108 - 20;
      const y = H * 0.86 - (i % 2) * 14;
      ctx.fillStyle = cols[i % 5];
      ctx.beginPath();
      ctx.moveTo(x, y + 40);
      ctx.lineTo(x + 56, y);
      ctx.lineTo(x + 112, y + 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 8, y + 40, 96, 70);
    }
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(40 + i * 160, H * 0.56);
      ctx.quadraticCurveTo(120 + i * 160, H * 0.63, 200 + i * 160, H * 0.56);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff'][i % 4];
      ctx.beginPath();
      ctx.arc(60 + i * 130, H * 0.6, 13, 0, 6.3);
      ctx.fill();
    }
  } else if (placeId === 'pelabuhan') {
    // sun reflection on the sea
    const sea = ctx.createLinearGradient(0, H * 0.72, 0, H);
    sea.addColorStop(0, '#ffb36b');
    sea.addColorStop(0.35, '#c9516f');
    sea.addColorStop(1, '#4d2a56');
    ctx.fillStyle = sea;
    ctx.fillRect(0, H * 0.72, W, H * 0.3);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(255,236,170,' + (0.10 + r() * 0.28) + ')';
      const yy = H * 0.74 + r() * H * 0.24;
      const ww = 20 + r() * 90;
      ctx.fillRect(360 - ww / 2 + (r() - 0.5) * 90, yy, ww, 4);
    }
    // boats
    ctx.fillStyle = '#2a1b3d';
    for (let i = 0; i < 3; i++) {
      const bx = 120 + i * 230;
      const by = H * 0.80 + i * 10;
      ctx.beginPath();
      ctx.moveTo(bx - 46, by);
      ctx.lineTo(bx + 46, by);
      ctx.lineTo(bx + 30, by + 22);
      ctx.lineTo(bx - 34, by + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(bx - 2, by - 62, 5, 62);
      ctx.beginPath();
      ctx.moveTo(bx + 3, by - 60);
      ctx.lineTo(bx + 38, by - 14);
      ctx.lineTo(bx + 3, by - 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 52);
      ctx.lineTo(bx - 32, by - 14);
      ctx.lineTo(bx - 4, by - 14);
      ctx.closePath();
      ctx.fill();
    }
    ridge(ctx, H * 0.92, 40, '#241a40', 83, 0);
  } else if (placeId === 'kota') {
    const r2 = rng(97);
    for (let i = 0; i < 16; i++) {
      const bw = 42 + r2() * 46;
      const bh = 120 + r2() * 260;
      const bx = i * 46 - 10;
      ctx.fillStyle = i % 3 === 0 ? p.roof2 : p.roof;
      ctx.fillRect(bx, H * 0.86 - bh, bw, bh + 200);
      ctx.fillStyle = 'rgba(255,214,102,0.85)';
      for (let wy = H * 0.86 - bh + 16; wy < H * 0.86 - 10; wy += 22) {
        for (let wx = bx + 8; wx < bx + bw - 8; wx += 16) {
          if (r2() > 0.45) ctx.fillRect(wx, wy, 8, 11);
        }
      }
    }
    // billboard
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(470, H * 0.40, 150, 74);
    ctx.fillStyle = '#fff';
    ctx.fillRect(482, H * 0.415, 126, 12);
    ctx.fillRect(482, H * 0.445, 90, 10);
    ctx.fillRect(510, H * 0.514, 8, 60);
    ctx.fillRect(572, H * 0.514, 8, 60);
  } else if (placeId === 'puncak') {
    // sea of clouds + mountain ridges
    ridge(ctx, H * 0.62, 250, '#93a8cf', 101, 0);
    ridge(ctx, H * 0.72, 170, '#6e84b0', 113, 0);
    ridge(ctx, H * 0.82, 110, '#4a5c86', 127, 0);
    for (let i = 0; i < 12; i++) cloud(ctx, r() * W, H * (0.64 + r() * 0.26), 1.1 + r() * 1.2, 0.75, '#ffffff');
  } else if (placeId === 'malam') {
    ridge(ctx, H * 0.80, 120, p.hill, 137, 0);
    for (let i = 0; i < 8; i++) house(ctx, -30 + i * 98, H * 0.875 + (i % 2) * 10, 88, p.roof, p.roof2, p.roof);
    // lanterns
    for (let i = 0; i < 9; i++) {
      const lx = 44 + i * 80 + (i % 2) * 14;
      const ly = 150 + (i % 3) * 44;
      const gl = ctx.createRadialGradient(lx, ly, 2, lx, ly, 44);
      gl.addColorStop(0, 'rgba(255,190,90,0.75)');
      gl.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(lx, ly, 44, 0, 6.3);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 12, 15, 0, 0, 6.3);
      ctx.fill();
    }
  }
  return c;
}

// Dynamic sky decor (drifting clouds) drawn over the cached backdrop.
export function drawSkyMotion(ctx, placeId, t) {
  const p = palette(placeId);
  for (let i = 0; i < 3; i++) {
    const x = ((t * (8 + i * 5) + i * 260) % (W + 300)) - 150;
    const y = 150 + i * 130 + Math.sin(t * 0.3 + i) * 12;
    cloud(ctx, x, y, 1.1 + i * 0.25, p.night ? 0.10 : 0.30, '#ffffff');
  }
}

// The rooftop the player stands on, at the bottom of the screen.
export function drawGround(ctx, placeId, t) {
  const p = palette(placeId);
  ctx.save();
  // roof band
  ctx.fillStyle = p.roof;
  ctx.beginPath();
  ctx.moveTo(-20, 1108);
  ctx.lineTo(W + 20, 1108);
  ctx.lineTo(W + 20, H);
  ctx.lineTo(-20, H);
  ctx.closePath();
  ctx.fill();
  // tiles
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 88 - 10, 1108);
    ctx.quadraticCurveTo(i * 88 + 34, 1140, i * 88 + 78, 1108);
    ctx.stroke();
  }
  ctx.fillStyle = p.roof2;
  ctx.fillRect(-20, 1100, W + 40, 16);
  // silhouette of the flyer with a spool
  const bob = Math.sin(t * 2.2) * 2.5;
  ctx.fillStyle = 'rgba(12,10,22,0.92)';
  // body
  ctx.beginPath();
  ctx.moveTo(322, 1264);
  ctx.lineTo(330, 1212 + bob);
  ctx.quadraticCurveTo(360, 1196 + bob, 390, 1212 + bob);
  ctx.lineTo(398, 1264);
  ctx.closePath();
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(360, 1186 + bob, 25, 0, 6.3);
  ctx.fill();
  // cap (peci / topi)
  ctx.fillStyle = 'rgba(12,10,22,0.92)';
  ctx.fillRect(336, 1154 + bob, 48, 16);
  // arm + spool
  ctx.strokeStyle = 'rgba(12,10,22,0.92)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const swing = Math.sin(t * 1.6) * 7;
  ctx.beginPath();
  ctx.moveTo(356, 1210 + bob);
  ctx.lineTo(392 + swing, 1176 + bob);
  ctx.stroke();
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(396 + swing, 1172 + bob, 13, 0, 6.3);
  ctx.fill();
  ctx.restore();
}

// ---------- kites ----------
function tail(ctx, x, y, ang, len, col, t, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang - Math.PI / 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const seg = 6;
  for (let i = 1; i <= seg; i++) {
    const px = Math.sin(t * 7 + i * 0.9 + (phase || 0)) * 7 * (i / seg);
    ctx.lineTo(px, i * (len / seg));
  }
  ctx.stroke();
  ctx.fillStyle = col;
  for (let i = 2; i <= seg; i += 2) {
    const py = i * (len / seg);
    const px = Math.sin(t * 7 + i * 0.9 + (phase || 0)) * 7 * (i / seg);
    ctx.beginPath();
    ctx.moveTo(px - 7, py);
    ctx.lineTo(px + 7, py);
    ctx.lineTo(px + 7, py + 9);
    ctx.lineTo(px - 7, py + 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Draws one kite shape centred at (x,y), its nose pointing along `ang` (radians, -PI/2 = up).
export function drawKite(ctx, shape, x, y, ang, s, col, col2, t, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4 / s * 1.2;
  ctx.strokeStyle = 'rgba(30,16,40,0.85)';
  const grad = ctx.createLinearGradient(0, -34, 0, 34);
  grad.addColorStop(0, col);
  grad.addColorStop(1, col2);
  ctx.fillStyle = grad;

  if (shape === 'rect') {
    ctx.beginPath();
    ctx.rect(-22, -30, 44, 60);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,16,40,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(0, 30);
    ctx.moveTo(-22, -8);
    ctx.lineTo(22, -8);
    ctx.stroke();
  } else if (shape === 'crescent') {
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0.5, Math.PI * 2 - 0.5);
    ctx.arc(9, 0, 26, Math.PI * 2 - 0.9, 0.9, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'bird') {
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(30, -36, 44, -6);
    ctx.quadraticCurveTo(24, -12, 10, 6);
    ctx.lineTo(0, 30);
    ctx.lineTo(-10, 6);
    ctx.quadraticCurveTo(-24, -12, -44, -6);
    ctx.quadraticCurveTo(-30, -36, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'butterfly') {
    ctx.beginPath();
    ctx.ellipse(-24, -8, 24, 30, -0.4, 0, 6.3);
    ctx.ellipse(24, -8, 24, 30, 0.4, 0, 6.3);
    ctx.ellipse(-18, 20, 16, 18, -0.3, 0, 6.3);
    ctx.ellipse(18, 20, 16, 18, 0.3, 0, 6.3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,16,40,0.8)';
    ctx.fillRect(-4, -18, 8, 44);
  } else if (shape === 'dragon') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 40, 0, 0, 6.3);
    ctx.fill();
    ctx.stroke();
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(i * 16, -12);
      ctx.quadraticCurveTo(i * 40, -34, i * 50, -4);
      ctx.quadraticCurveTo(i * 34, 2, i * 16, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-7, -28, 5, 0, 6.3);
    ctx.arc(7, -28, 5, 0, 6.3);
    ctx.fill();
  } else if (shape === 'eagle') {
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(52, -34);
    ctx.lineTo(38, -2);
    ctx.lineTo(20, 10);
    ctx.lineTo(0, 34);
    ctx.lineTo(-20, 10);
    ctx.lineTo(-38, -2);
    ctx.lineTo(-52, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(-6, -22);
    ctx.lineTo(6, -22);
    ctx.lineTo(0, -36);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 36 : 16;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // classic diamond (jangkrik)
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(28, -8);
    ctx.lineTo(0, 40);
    ctx.lineTo(-28, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,16,40,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 40);
    ctx.moveTo(-28, -8);
    ctx.lineTo(28, -8);
    ctx.stroke();
  }
  ctx.restore();
  if (phase !== null) tail(ctx, x + Math.sin(ang) * 26, y + Math.cos(ang) * 26, ang, 74 * s, col2, t, phase);
}

// A foe's string: thin from its anchor up to the blade section, then a bright knife near the kite.
export function drawFoeLine(ctx, f, def, t) {
  const ax = f.anchorX;
  const ay = f.anchorY;
  const dx = ax - f.x;
  const dy = ay - f.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const bx = f.x + ux * f.blade;
  const by = f.y + uy * f.blade;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = def.sharp ? 'rgba(255,90,70,0.55)' : 'rgba(255,255,255,0.30)';
  ctx.lineWidth = def.sharp ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  // blade section
  const pulse = 0.75 + 0.25 * Math.sin(t * 9 + f.ph);
  if (f.arm > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  } else {
    ctx.strokeStyle = def.sharp ? 'rgba(255,70,60,' + (0.85 * pulse) + ')' : 'rgba(255,255,255,' + 0.55 * pulse + ')';
  }
  ctx.lineWidth = def.sharp ? 6 : 3.5;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(bx, by);
  ctx.stroke();
  if (def.sharp && f.arm <= 0) {
    ctx.strokeStyle = 'rgba(255,230,180,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.restore();
}

// The player's string: sags, and the last `reach` px near the kite glow gold.
export function drawPlayerLine(ctx, k, reach, moving, t, hot) {
  const ax = 396;
  const ay = 1172;
  const dx = k.x - ax;
  const dy = k.y - ay;
  const L = Math.hypot(dx, dy) || 1;
  const sag = Math.max(0, 150 - (moving ? 60 : 0)) * (0.35 + 0.65 * Math.min(1, L / 800)) + Math.sin(t * 2.1) * 8;
  const mx = (ax + k.x) / 2 - (dy / L) * 0 - sag * (dx / L) * 0.25;
  const my = (ay + k.y) / 2 + sag;
  const tx = k.x - (dx / L) * reach;
  const ty = k.y - (dy / L) * reach;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(mx, my, tx, ty);
  ctx.stroke();
  // blade: a wide soft glow, then a bright core
  const g = ctx.createLinearGradient(k.x, k.y, tx, ty);
  g.addColorStop(0, hot ? 'rgba(255,255,255,0.98)' : 'rgba(255,244,190,0.98)');
  g.addColorStop(0.45, 'rgba(255,201,64,0.92)');
  g.addColorStop(1, 'rgba(255,140,40,0.04)');
  ctx.strokeStyle = 'rgba(255,190,60,0.22)';
  ctx.lineWidth = hot ? 22 : 15;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.strokeStyle = g;
  ctx.lineWidth = hot ? 10 : 7;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  // shimmer dashes travelling toward the tip
  ctx.strokeStyle = 'rgba(255,255,255,' + (hot ? 0.85 : 0.5) + ')';
  ctx.lineWidth = hot ? 4 : 3;
  ctx.setLineDash([14, 26]);
  ctx.lineDashOffset = -t * 260;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
