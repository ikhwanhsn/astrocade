// Every fish in the game: its stats, its looks and how it is drawn (canvas paths only).
// Rarities: 0 junk, 1 common, 2 uncommon, 3 rare, 4 BIG ONE.

export const OUT = '#22182f';

export const FISH = {
  // 1. Puddle
  boot:     { en: 'Old Boot',      id: 'Sepatu Bot',     fam: 'boot',   c1: '#9a6b3c', c2: '#6a4522', c3: '#d9a15b', rar: 0, kg: 0.9,  coins: 8,  str: 0.444, stam: 0.5,  run: 'none' },
  sardine:  { en: 'Sardine',       id: 'Sarden',         fam: 'slim',   c1: '#8fc4e8', c2: '#e8f6ff', c3: '#4f7fb8', rar: 1, kg: 0.15, coins: 5,  str: 0.546, stam: 0.65, run: 'none' },
  goldfish: { en: 'Goldfish',      id: 'Ikan Mas',       fam: 'round',  c1: '#ff9a1f', c2: '#ffd257', c3: '#ff6a1a', rar: 2, kg: 0.7,  coins: 14, str: 0.693, stam: 0.85, run: 'dash' },
  king:     { en: 'Puddle King',   id: 'Raja Genangan',  fam: 'fish',   c1: '#ffb52e', c2: '#fff0b8', c3: '#e8590c', rar: 4, kg: 5.5,  coins: 90, str: 0.922, stam: 1.5,  run: 'dash',  acc: 'crown' },
  // 2. Bathtub
  duck:     { en: 'Rubber Duck',   id: 'Bebek Karet',    fam: 'duck',   c1: '#ffd83a', c2: '#fff3b0', c3: '#ff8a1f', rar: 0, kg: 0.4,  coins: 8,  str: 0.443, stam: 0.45, run: 'none' },
  soap:     { en: 'Soap Bar',      id: 'Sabun Mandi',    fam: 'soap',   c1: '#ff9ecb', c2: '#ffe3f1', c3: '#ff6fb5', rar: 0, kg: 0.25, coins: 9,  str: 0.442, stam: 0.4,  run: 'none' },
  guppy:    { en: 'Bubble Guppy',  id: 'Gupi Gelembung', fam: 'round',  c1: '#59d3ff', c2: '#d6f6ff', c3: '#2e86ff', rar: 1, kg: 0.3,  coins: 7,  str: 0.547, stam: 0.65, run: 'wiggle' },
  bass:     { en: 'Bubble Bass',   id: 'Bass Bergelembung', fam: 'fish', c1: '#3d8bff', c2: '#bfe0ff', c3: '#1f4fc4', rar: 4, kg: 15, coins: 150, str: 0.932, stam: 1.7, run: 'wiggle', acc: 'crown' },
  // 3. Koi garden
  koi:      { en: 'Koi',           id: 'Ikan Koi',       fam: 'fish',   c1: '#ff7043', c2: '#fff4e6', c3: '#ff9e2c', rar: 1, kg: 2.2,  coins: 12, str: 0.552, stam: 0.85, run: 'dash', pat: 'spots' },
  palmtail: { en: 'Fan-Tail Koi',  id: 'Koi Kipas',      fam: 'round',  c1: '#ffe066', c2: '#fff9cf', c3: '#ff8a5c', rar: 2, kg: 1.2,  coins: 18, str: 0.7, stam: 0.95, run: 'wiggle' },
  lily:     { en: 'Lily Pad',      id: 'Daun Teratai',   fam: 'pad',    c1: '#5cc45a', c2: '#a9e88f', c3: '#2f8f3f', rar: 0, kg: 0.3,  coins: 10, str: 0.443, stam: 0.45, run: 'none' },
  dragon:   { en: 'Dragon Koi',    id: 'Naga Koi',       fam: 'fish',   c1: '#ff4d4d', c2: '#ffe9a8', c3: '#ffb703', rar: 4, kg: 22, coins: 220, str: 0.936, stam: 1.85, run: 'jump', acc: 'crown', pat: 'spots' },
  // 4. Fountain plaza
  coin:     { en: 'Wishing Coin',  id: 'Koin Harapan',   fam: 'coin',   c1: '#ffd23f', c2: '#fff3b0', c3: '#d99a00', rar: 0, kg: 0.05, coins: 16, str: 0.443, stam: 0.35, run: 'none' },
  brass:    { en: 'Brass Minnow',  id: 'Wader Kuningan', fam: 'slim',   c1: '#d9a441', c2: '#ffe9b0', c3: '#8c5a12', rar: 1, kg: 1.5,  coins: 12, str: 0.55, stam: 0.8, run: 'dash' },
  trout:    { en: 'Golden Trout',  id: 'Trout Emas',     fam: 'fish',   c1: '#ffc832', c2: '#fff6d0', c3: '#e08a00', rar: 2, kg: 4.5,  coins: 28, str: 0.707, stam: 1.1, run: 'plunge', pat: 'stripes' },
  fountain: { en: 'Fountain Giant', id: 'Raksasa Air Mancur', fam: 'fish', c1: '#7ee0ff', c2: '#e6fbff', c3: '#2c7bd6', rar: 4, kg: 32, coins: 320, str: 0.941, stam: 1.95, run: 'plunge', acc: 'crown' },
  // 5. Midnight pier
  eel:      { en: 'Slippery Eel',  id: 'Bel Licin',      fam: 'eel',    c1: '#5c7a5e', c2: '#c9e0a8', c3: '#33452f', rar: 0, kg: 1.2,  coins: 12, str: 0.446, stam: 0.5, run: 'wiggle' },
  moonfish: { en: 'Moonfish',      id: 'Ikan Bulan',     fam: 'round',  c1: '#dfe6ff', c2: '#ffffff', c3: '#8fa3ff', rar: 1, kg: 3,    coins: 15, str: 0.554, stam: 0.9, run: 'dash' },
  angler:   { en: 'Lantern Angler', id: 'Ikan Lampu',    fam: 'fish',   c1: '#5b4b8a', c2: '#b9a6ff', c3: '#ffe066', rar: 2, kg: 6,    coins: 30, str: 0.709, stam: 1.15, run: 'jump', acc: 'lamp' },
  tuna:     { en: 'Tidal Tuna',    id: 'Tuna Pasang',    fam: 'fish',   c1: '#2b4c9b', c2: '#cfe0ff', c3: '#7fd3ff', rar: 4, kg: 45, coins: 420, str: 0.945, stam: 2.1, run: 'jump', acc: 'crown' },
  // 6. Coral reef
  clown:    { en: 'Clownfish',     id: 'Ikan Badut',     fam: 'round',  c1: '#ff7a1f', c2: '#ffffff', c3: '#ff3b1f', rar: 1, kg: 0.6,  coins: 13, str: 0.552, stam: 0.8, run: 'wiggle', pat: 'stripes' },
  puffer:   { en: 'Puffer',        id: 'Ikan Buntal',    fam: 'puff',   c1: '#ffd35c', c2: '#fff6c9', c3: '#c97a1a', rar: 2, kg: 2.5,  coins: 26, str: 0.704, stam: 1.0, run: 'plunge' },
  star:     { en: 'Starfish',      id: 'Bintang Laut',   fam: 'star',   c1: '#ff8fb1', c2: '#ffd6e2', c3: '#d9467a', rar: 1, kg: 1.2,  coins: 14, str: 0.546, stam: 0.7, run: 'none' },
  kraken:   { en: 'Reef Kraken',   id: 'Kraken Karang',  fam: 'kraken', c1: '#b46bff', c2: '#ecd6ff', c3: '#6d2fc4', rar: 4, kg: 60, coins: 550, str: 0.95, stam: 2.2, run: 'two', acc: 'crown' },
  // 7. Lava lake
  ember:    { en: 'Ember Eel',     id: 'Bel Bara',       fam: 'eel',    c1: '#ff6a1f', c2: '#ffd23f', c3: '#a81a00', rar: 1, kg: 4,    coins: 16, str: 0.554, stam: 0.9, run: 'wiggle' },
  cinder:   { en: 'Cinder Crab',   id: 'Kepiting Bara',  fam: 'crab',   c1: '#e8342a', c2: '#ffb199', c3: '#7a1208', rar: 0, kg: 2,    coins: 12, str: 0.449, stam: 0.6, run: 'dash' },
  magma:    { en: 'Magma Koi',     id: 'Koi Magma',      fam: 'fish',   c1: '#ff3d1f', c2: '#ffdf6b', c3: '#ff9d00', rar: 2, kg: 9,    coins: 34, str: 0.714, stam: 1.25, run: 'dash', pat: 'spots' },
  inferno:  { en: 'Inferno Whale', id: 'Paus Neraka',    fam: 'whale',  c1: '#ff5722', c2: '#ffe08a', c3: '#8b1400', rar: 4, kg: 80, coins: 700, str: 0.954, stam: 2.35, run: 'two', acc: 'crown' },
  // 8. Cloud nine
  raindrop: { en: 'Raindrop',      id: 'Tetes Hujan',    fam: 'round',  c1: '#8fd8ff', c2: '#e8fbff', c3: '#3d8bff', rar: 1, kg: 0.8,  coins: 14, str: 0.552, stam: 0.85, run: 'wiggle' },
  kite:     { en: 'Kite Fish',     id: 'Ikan Layangan',  fam: 'fish',   c1: '#ff5fa2', c2: '#ffe3f0', c3: '#7a3dff', rar: 2, kg: 3,    coins: 28, str: 0.704, stam: 1.05, run: 'jump', acc: 'lamp' },
  cloud:    { en: 'Cloudfish',     id: 'Ikan Awan',      fam: 'cloud',  c1: '#ffffff', c2: '#dff1ff', c3: '#9bb9ff', rar: 1, kg: 5,    coins: 16, str: 0.552, stam: 0.8, run: 'none' },
  skywhale: { en: 'Sky Whale',     id: 'Paus Langit',    fam: 'whale',  c1: '#7fb8ff', c2: '#ffffff', c3: '#3d63d6', rar: 4, kg: 110, coins: 900, str: 0.956, stam: 2.5, run: 'jump', acc: 'crown' },
  // 9. Space pond
  moonboot: { en: 'Moon Boot',     id: 'Sepatu Bulan',   fam: 'boot',   c1: '#c9d3e8', c2: '#8a97b8', c3: '#ffd23f', rar: 0, kg: 1.5,  coins: 18, str: 0.449, stam: 0.55, run: 'none' },
  comets:   { en: 'Comet Carp',    id: 'Karper Komet',   fam: 'fish',   c1: '#7c5cff', c2: '#e2d9ff', c3: '#ffd23f', rar: 1, kg: 15,   coins: 20, str: 0.56, stam: 1.0, run: 'dash', acc: 'lamp' },
  starfish: { en: 'Star Snack',    id: 'Camilan Bintang', fam: 'star',  c1: '#ffe066', c2: '#fff8cf', c3: '#ff9d00', rar: 2, kg: 6,    coins: 30, str: 0.707, stam: 1.1, run: 'wiggle' },
  cosmic:   { en: 'Cosmic Colossus', id: 'Kolosus Kosmik', fam: 'whale', c1: '#9a6bff', c2: '#ffe9ff', c3: '#22d3ee', rar: 4, kg: 160, coins: 1200, str: 0.959, stam: 2.7, run: 'two', acc: 'crown' },
};

// Lengths in centimetres, for the "how big is it next to me" drawing.
export function buildFish(id, spotIdx) {
  const f = FISH[id];
  const scale = 1 + spotIdx * 0.012;
  return Object.assign({ id }, f, {
    str: f.str * (1 + spotIdx * 0.035),
    stam: f.stam + spotIdx * 0.07,
  });
}

export function runParams(run) {
  switch (run) {
    case 'dash':   return { calm: 1.4, dur: 0.9, str: 0.95 };
    case 'wiggle': return { calm: 0.64, dur: 0.45, str: 0.50 };
    case 'plunge': return { calm: 1.6, dur: 1.05, str: 0.85 };
    case 'jump':   return { calm: 1.3, dur: 0.7, str: 0.8 };
    case 'two':    return { calm: 1.0, dur: 0.85, str: 1.1 };
    default:       return { calm: 99, dur: 0, str: 0 };
  }
}

// ---------- drawing ----------
function outline(ctx, w) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = OUT; }

function eye(ctx, x, y, r, look) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, r * 0.32);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUT;
  ctx.beginPath(); ctx.arc(x + (look || 0) * r * 0.35, y + r * 0.05, r * 0.48, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + (look || 0) * r * 0.35 - r * 0.16, y - r * 0.18, r * 0.16, 0, 6.2832); ctx.fill();
}

function smile(ctx, x, y, w, open) {
  ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2.5, w * 0.16); ctx.lineCap = 'round';
  ctx.beginPath();
  if (open) { ctx.fillStyle = '#5c2330'; ctx.ellipse(x, y, w * 0.5, w * 0.42, 0, 0, 6.2832); ctx.fill(); ctx.stroke(); }
  else { ctx.arc(x, y - w * 0.2, w * 0.5, 0.25, Math.PI - 0.25); ctx.stroke(); }
}

function crown(ctx, x, y, w) {
  outline(ctx, Math.max(2.5, w * 0.07)); ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y); ctx.lineTo(x - w * 0.56, y - w * 0.5); ctx.lineTo(x - w * 0.24, y - w * 0.22);
  ctx.lineTo(x, y - w * 0.6); ctx.lineTo(x + w * 0.24, y - w * 0.22); ctx.lineTo(x + w * 0.56, y - w * 0.5);
  ctx.lineTo(x + w * 0.5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(x, y - w * 0.2, w * 0.09, 0, 6.2832); ctx.fill();
}

function bodyFish(ctx, len, h, def, t) {
  // tail
  const wag = Math.sin(t * 9) * 0.32;
  ctx.save(); ctx.translate(-len * 0.46, 0); ctx.rotate(wag);
  ctx.fillStyle = def.c3;
  ctx.beginPath(); ctx.moveTo(len * 0.06, 0); ctx.lineTo(-len * 0.26, -h * 0.55); ctx.quadraticCurveTo(-len * 0.16, 0, -len * 0.26, h * 0.55); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  // dorsal fin
  ctx.fillStyle = def.c3;
  ctx.beginPath(); ctx.moveTo(-len * 0.14, -h * 0.42); ctx.quadraticCurveTo(0, -h * 0.95, len * 0.16, -h * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // body
  ctx.fillStyle = def.c1;
  ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, h * 0.5, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  // belly
  ctx.fillStyle = def.c2;
  ctx.beginPath(); ctx.ellipse(len * 0.04, h * 0.2, len * 0.36, h * 0.24, 0, 0, 6.2832); ctx.fill();
  // pattern
  if (def.pat === 'stripes') {
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, h * 0.5, 0, 0, 6.2832); ctx.clip();
    ctx.fillStyle = def.c3;
    for (let i = -1; i <= 2; i++) ctx.fillRect(i * len * 0.2 - len * 0.035, -h * 0.6, len * 0.07, h * 1.2);
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, h * 0.5, 0, 0, 6.2832); ctx.stroke();
  } else if (def.pat === 'spots') {
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, h * 0.5, 0, 0, 6.2832); ctx.clip();
    ctx.fillStyle = def.c2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-len * 0.28 + i * len * 0.16, -h * 0.16 + ((i % 2) * h * 0.3), len * 0.09, h * 0.13, 0.3, 0, 6.2832); ctx.fill(); }
    ctx.restore();
  }
  // side fin
  ctx.fillStyle = def.c3;
  ctx.beginPath(); ctx.ellipse(len * 0.05, h * 0.12, len * 0.14, h * 0.11, -0.5, 0, 6.2832); ctx.fill(); ctx.stroke();
}

function accOn(ctx, acc, x, y, s, t) {
  if (acc === 'crown') crown(ctx, x, y, s);
  else if (acc === 'lamp') {
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2.5, s * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.3); ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.5, x - s * 0.5, y - s * 0.5); ctx.stroke();
    const g = ctx.createRadialGradient(x - s * 0.56, y - s * 0.42, 1, x - s * 0.56, y - s * 0.42, s * 0.65);
    g.addColorStop(0, 'rgba(255,236,140,0.85)'); g.addColorStop(1, 'rgba(255,236,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x - s * 0.56, y - s * 0.42, s * 0.65, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath(); ctx.arc(x - s * 0.56, y - s * 0.42, s * 0.15, 0, 6.2832); ctx.fill(); ctx.stroke();
  }
}

// Draws a fish centred at (x, y). len is the body's long axis in pixels.
export function drawFish(ctx, def, x, y, len, opt) {
  const o = opt || {};
  const t = o.t || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.angle || 0); ctx.scale(o.dir || 1, 1);
  if (o.sil) {
    // album silhouette for a fish not caught yet
    ctx.fillStyle = 'rgba(20,12,40,0.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, len * 0.27, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-len * 0.44, 0); ctx.lineTo(-len * 0.72, -len * 0.24); ctx.lineTo(-len * 0.72, len * 0.24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = 'bold ' + Math.round(len * 0.42) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', -len * 0.02, len * 0.02);
    ctx.restore(); return;
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2.5, len * 0.032);
  outline(ctx, Math.max(2.5, len * 0.032));
  const fam = def.fam;
  if (fam === 'junk' || fam === 'boot') { drawBoot(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'duck') { drawDuck(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'soap') { drawSoap(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'coin') { drawCoin(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'pad') { drawPad(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'eel') { drawEel(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'whale') { drawWhale(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'star') { drawStar(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'crab') { drawCrab(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'kraken') { drawKraken(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'cloud') { drawCloud(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'puff') { drawPuff(ctx, len, def, t); ctx.restore(); return; }
  if (fam === 'round') { const h = len * 0.78; bodyFish(ctx, len * 0.9, h, def, t); }
  else if (fam === 'slim') { bodyFish(ctx, len, len * 0.34, def, t); }
  else { bodyFish(ctx, len, len * 0.52, def, t); }
  const h = fam === 'round' ? len * 0.78 : fam === 'slim' ? len * 0.34 : len * 0.52;
  eye(ctx, len * 0.26, -h * 0.12, Math.max(4, h * 0.14), 1);
  smile(ctx, len * 0.4, h * 0.12, Math.max(8, len * 0.11), o.mood === 'grin');
  if (def.acc) accOn(ctx, def.acc, len * 0.02, -h * 0.48, Math.max(24, len * 0.26), t);
  ctx.restore();
}

function drawBoot(ctx, len, def, t) {
  const w = len * 0.5, h = len * 0.72;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.5); ctx.lineTo(w * 0.1, -h * 0.5); ctx.lineTo(w * 0.12, h * 0.05);
  ctx.lineTo(w * 0.62, h * 0.12); ctx.quadraticCurveTo(w * 0.78, h * 0.4, w * 0.42, h * 0.5);
  ctx.lineTo(-w * 0.42, h * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.fillRect(-w * 0.42, h * 0.34, w * 1.06, h * 0.16);
  ctx.strokeStyle = def.c3; ctx.lineWidth = Math.max(2, len * 0.025);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.12, -h * 0.32 + i * h * 0.14); ctx.lineTo(w * 0.07, -h * 0.32 + i * h * 0.14); ctx.stroke(); }
  eye(ctx, -w * 0.14, -h * 0.1, Math.max(5, len * 0.08), 1);
  eye(ctx, w * 0.03, -h * 0.1, Math.max(5, len * 0.08), 1);
  smile(ctx, -w * 0.05, h * 0.08, Math.max(10, len * 0.12), false);
}

function drawDuck(ctx, len, def, t) {
  const w = len * 0.56, h = len * 0.5;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.ellipse(-w * 0.05, h * 0.12, w * 0.5, h * 0.42, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(w * 0.28, -h * 0.28, w * 0.3, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c3; ctx.beginPath(); ctx.ellipse(w * 0.6, -h * 0.24, w * 0.2, h * 0.1, 0.1, 0, 6.2832); ctx.fill(); ctx.stroke();
  eye(ctx, w * 0.3, -h * 0.36, Math.max(5, len * 0.07), 1);
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.ellipse(-w * 0.14, h * 0.14, w * 0.27, h * 0.2, 0, 0, 6.2832); ctx.fill();
}

function drawSoap(ctx, len, def, t) {
  const w = len * 0.56, h = len * 0.34;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.42); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; roundRect(ctx, -w * 0.36, -h * 0.3, w * 0.3, h * 0.16, h * 0.1); ctx.fill();
  eye(ctx, -w * 0.08, -h * 0.02, Math.max(5, len * 0.075), 1);
  eye(ctx, w * 0.16, -h * 0.02, Math.max(5, len * 0.075), 1);
  smile(ctx, w * 0.04, h * 0.16, Math.max(10, len * 0.12), false);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const a = t * 1.4 + i * 2.1; ctx.beginPath(); ctx.arc(w * 0.42 + Math.cos(a) * 10, -h * 0.55 + Math.sin(a) * 8, 5 + i * 2, 0, 6.2832); ctx.stroke(); }
}

function drawCoin(ctx, len, def, t) {
  const r = len * 0.32;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, 6.2832); ctx.fill();
  eye(ctx, -r * 0.28, -r * 0.12, Math.max(4, r * 0.2), 1);
  eye(ctx, r * 0.28, -r * 0.12, Math.max(4, r * 0.2), 1);
  smile(ctx, 0, r * 0.3, Math.max(8, r * 0.5), false);
}

function drawPad(ctx, len, def, t) {
  const r = len * 0.5;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.72, 0, 0.25, 6.2832 - 0.25); ctx.lineTo(r * 0.3, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  eye(ctx, -r * 0.1, -r * 0.12, Math.max(5, r * 0.16), 1);
  eye(ctx, r * 0.32, -r * 0.12, Math.max(5, r * 0.16), 1);
  smile(ctx, r * 0.1, r * 0.16, Math.max(10, r * 0.3), false);
  ctx.fillStyle = '#ff9ecb'; ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.35, r * 0.22, r * 0.12, -0.4, 0, 6.2832); ctx.fill(); ctx.stroke();
}

function drawEel(ctx, len, def, t) {
  const n = 14, w = len * 0.9;
  ctx.strokeStyle = OUT; ctx.lineWidth = len * 0.2; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, x = -w * 0.5 + w * u, y = Math.sin(u * 6 + t * 5) * len * 0.12; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
  ctx.strokeStyle = def.c1; ctx.lineWidth = len * 0.14;
  ctx.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, x = -w * 0.5 + w * u, y = Math.sin(u * 6 + t * 5) * len * 0.12; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
  const hx = w * 0.5, hy = Math.sin(6 + t * 5) * len * 0.12;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.ellipse(hx, hy, len * 0.15, len * 0.13, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  eye(ctx, hx + len * 0.04, hy - len * 0.03, Math.max(4, len * 0.055), 1);
  smile(ctx, hx + len * 0.07, hy + len * 0.05, Math.max(8, len * 0.1), false);
}

function drawWhale(ctx, len, def, t) {
  const w = len * 0.5, h = len * 0.46;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.03);
  ctx.beginPath();
  ctx.moveTo(-w * 1.05, 0); ctx.quadraticCurveTo(-w * 1.1, -h * 0.35, -w * 0.7, -h * 0.25);
  ctx.quadraticCurveTo(-w * 0.3, -h * 0.85, w * 0.3, -h * 0.5); ctx.quadraticCurveTo(w * 1.02, -h * 0.2, w * 0.86, h * 0.22);
  ctx.quadraticCurveTo(w * 0.3, h * 0.62, -w * 0.45, h * 0.34); ctx.quadraticCurveTo(-w * 0.9, h * 0.38, -w * 1.05, 0); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.ellipse(w * 0.08, h * 0.3, w * 0.66, h * 0.24, -0.05, 0, 6.2832); ctx.fill();
  ctx.save(); ctx.translate(-w * 0.98, 0); ctx.rotate(Math.sin(t * 5) * 0.25); ctx.fillStyle = def.c3; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.03);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-w * 0.3, -h * 0.5, -w * 0.5, -h * 0.28); ctx.quadraticCurveTo(-w * 0.3, 0, -w * 0.5, h * 0.28); ctx.quadraticCurveTo(-w * 0.3, h * 0.5, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore();
  eye(ctx, w * 0.5, -h * 0.12, Math.max(5, len * 0.055), 1);
  smile(ctx, w * 0.74, h * 0.14, Math.max(12, len * 0.13), true);
  if (def.acc) accOn(ctx, def.acc, -w * 0.12, -h * 0.58, Math.max(34, len * 0.22), t);
}

function drawStar(ctx, len, def, t) {
  const r = len * 0.42; const rot = Math.sin(t * 3) * 0.15;
  ctx.save(); ctx.rotate(rot); ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, 6.2832); ctx.fill();
  eye(ctx, -r * 0.16, -r * 0.04, Math.max(4, r * 0.15), 1);
  eye(ctx, r * 0.16, -r * 0.04, Math.max(4, r * 0.15), 1);
  smile(ctx, 0, r * 0.2, Math.max(8, r * 0.3), false);
  ctx.restore();
}

function drawCrab(ctx, len, def, t) {
  const w = len * 0.5, h = len * 0.36;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.6, h * 0.6, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.ellipse(0, h * 0.18, w * 0.36, h * 0.2, 0, 0, 6.2832); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.035); ctx.beginPath(); ctx.moveTo(s * w * 0.5, -h * 0.2); ctx.lineTo(s * w * 0.8, -h * 0.6); ctx.stroke();
    ctx.fillStyle = def.c1; ctx.beginPath(); ctx.ellipse(s * w * 0.86, -h * 0.68, w * 0.2, h * 0.24, s * 0.5, 0, 6.2832); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(s * w * 0.36, h * 0.35 + i * h * 0.14); ctx.lineTo(s * w * 0.7, h * 0.55 + i * h * 0.18); ctx.stroke(); }
  }
  eye(ctx, -w * 0.16, -h * 0.16, Math.max(4, len * 0.065), 1);
  eye(ctx, w * 0.16, -h * 0.16, Math.max(4, len * 0.065), 1);
  smile(ctx, 0, h * 0.12, Math.max(8, len * 0.1), false);
}

function drawKraken(ctx, len, def, t) {
  const r = len * 0.32;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.035);
  for (let i = 0; i < 5; i++) {
    const bx = -r * 0.9 + i * r * 0.45, sway = Math.sin(t * 3 + i) * r * 0.18;
    ctx.beginPath(); ctx.moveTo(bx, r * 0.3); ctx.quadraticCurveTo(bx + sway, r * 0.9, bx + sway * 2 + (i - 2) * r * 0.12, r * 1.25); ctx.lineWidth = r * 0.28; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.lineWidth = r * 0.2; ctx.strokeStyle = def.c1; ctx.stroke();
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.035); ctx.fillStyle = def.c1;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 0.95, r * 0.9, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.55, r * 0.38, 0, 0, 6.2832); ctx.fill();
  eye(ctx, -r * 0.32, -r * 0.2, Math.max(5, r * 0.2), 1);
  eye(ctx, r * 0.32, -r * 0.2, Math.max(5, r * 0.2), 1);
  smile(ctx, 0, r * 0.22, Math.max(10, r * 0.4), false);
  if (def.acc) accOn(ctx, def.acc, 0, -r * 0.92, Math.max(30, r * 0.7), t);
}

function drawCloud(ctx, len, def, t) {
  const r = len * 0.24;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.035);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + t * 0.2; ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.45 - r * 0.1, r * 0.62, 0, 6.2832); }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.72, 0, 0, 6.2832); ctx.fill();
  eye(ctx, -r * 0.3, -r * 0.05, Math.max(4, r * 0.2), 1);
  eye(ctx, r * 0.3, -r * 0.05, Math.max(4, r * 0.2), 1);
  smile(ctx, 0, r * 0.26, Math.max(8, r * 0.34), false);
}

function drawPuff(ctx, len, def, t) {
  const r = len * 0.34;
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.04);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.fillStyle = def.c2; ctx.beginPath(); ctx.arc(0, r * 0.16, r * 0.68, 0, 6.2832); ctx.fill();
  for (let i = 0; i < 10; i++) { const a = i * 0.628; ctx.fillStyle = def.c3; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.1, 0, 6.2832); ctx.fill(); }
  eye(ctx, -r * 0.3, -r * 0.16, Math.max(4, r * 0.2), 1);
  eye(ctx, r * 0.3, -r * 0.16, Math.max(4, r * 0.2), 1);
  smile(ctx, 0, r * 0.28, Math.max(8, r * 0.34), true);
  ctx.fillStyle = def.c1; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, len * 0.03);
  ctx.beginPath(); ctx.moveTo(-r * 0.9, 0); ctx.lineTo(-r * 1.4, -r * 0.3); ctx.lineTo(-r * 1.4, r * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath();
}
