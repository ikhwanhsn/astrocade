// One picture for everything printed: signs, stickers, truck art, cloth. Shared by the model builder and the game.
export const SIZE = 1024;
export const REGIONS = {
  truk1: [0, 0, 512, 256], truk2: [512, 0, 512, 256],
  pecel: [0, 256, 512, 128], soto: [512, 256, 512, 128],
  warung: [0, 384, 512, 96], pulsa: [512, 384, 256, 96], tambal: [768, 384, 256, 96],
  bakso: [0, 480, 256, 96], nasgor: [256, 480, 256, 96], kelapa: [512, 480, 256, 96], kopi: [768, 480, 256, 96],
  tujuan: [0, 576, 384, 64], trayek: [384, 576, 256, 64], sekolah: [640, 576, 256, 64], stop: [896, 576, 128, 64],
  doa: [0, 640, 256, 64], sabar: [256, 640, 256, 64], plat1: [512, 640, 128, 64], plat2: [640, 640, 128, 64], galian: [768, 640, 256, 64],
  batik: [0, 704, 256, 256], kawung: [256, 704, 256, 256],
  toko1: [512, 704, 256, 64], toko2: [768, 704, 256, 64], toko3: [512, 768, 256, 64], toko4: [768, 768, 256, 64], toko5: [512, 832, 256, 64], toko6: [768, 832, 256, 64],
  jpo: [512, 896, 512, 64], gapura: [512, 960, 448, 64], speedo: [0, 960, 64, 64], hatched: [64, 960, 192, 64], barrier: [256, 960, 256, 64],
  white: [976, 976, 32, 32],
};

const display = (size) => size + "px 'Titan One', 'Arial Black', sans-serif";

export function paintAtlas(trucks) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, SIZE, SIZE);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  const sign = (name, text, back, ink, { edge, size = 0.62, under, stripe } = {}) => {
    const [x, y, w, h] = REGIONS[name];
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = back; g.fillRect(x, y, w, h);
    if (stripe) { g.fillStyle = stripe; g.fillRect(x, y, w, h * 0.13); g.fillRect(x, y + h * 0.87, w, h * 0.13); }
    let px = h * size;
    g.font = display(px);
    const wide = g.measureText(text).width;
    if (wide > w * 0.9) { px *= (w * 0.9) / wide; g.font = display(px); }
    const ty = y + h * (under ? 0.4 : 0.53);
    if (edge) { g.strokeStyle = edge; g.lineWidth = px * 0.24; g.strokeText(text, x + w / 2, ty); }
    g.fillStyle = ink; g.fillText(text, x + w / 2, ty);
    if (under) { g.font = "700 " + h * 0.24 + "px 'Baloo 2', sans-serif"; g.fillStyle = edge || ink; g.fillText(under, x + w / 2, y + h * 0.83); }
    g.restore();
  };

  sign('pecel', 'PECEL LELE', '#fdf6e3', '#e4322b', { edge: '#ffd21f', under: 'AYAM · TAHU · TEMPE · SAMBAL' });
  sign('soto', 'SOTO AYAM', '#1f9e58', '#ffe14a', { edge: '#14361f', under: 'NASI UDUK · TEH MANIS' });
  sign('warung', 'WARUNG BU TINI', '#1d5fae', '#ffffff', { stripe: '#ffcf2e' });
  sign('pulsa', 'PULSA', '#ff5a36', '#fff', { edge: '#8c1f0d' });
  sign('tambal', 'TAMBAL BAN', '#f4ead2', '#c3271f');
  sign('bakso', 'BAKSO', '#2f8fd0', '#fff', { edge: '#123c66' });
  sign('nasgor', 'NASI GORENG', '#d62f2a', '#ffe14a');
  sign('kelapa', 'ES KELAPA', '#fff4d6', '#238a3b');
  sign('kopi', 'KOPI', '#4a2a19', '#ffd9a0');
  sign('tujuan', 'TERMINAL ABADI', '#17130f', '#ffb52e');
  sign('trayek', '07 PASAR MELATI', '#fff', '#1a1a1a');
  sign('sekolah', 'SEKOLAH', '#ffd21f', '#161616');
  sign('stop', 'STOP', '#d3201f', '#fff');
  sign('doa', 'DOA IBU', '#ffffff', '#d3201f');
  sign('sabar', 'SABAR, BOS', '#ffffff', '#1a5fb4');
  sign('plat1', 'SLP 07', '#17181a', '#f3f3f3');
  sign('plat2', 'SLP 45', '#f4f4f4', '#17181a');
  sign('galian', 'ADA GALIAN', '#ff8a1f', '#1a1206');
  sign('toko1', 'TOKO MAJU', '#e8b32a', '#6d1613');
  sign('toko2', 'APOTEK WARAS', '#0f8f6d', '#ffffff');
  sign('toko3', 'BENGKEL JAYA', '#24324f', '#ffd21f');
  sign('toko4', 'FOTOKOPI', '#f2f0ea', '#1c55a5');
  sign('toko5', 'WARTEG BERKAH', '#2ba7a0', '#ffffff');
  sign('toko6', 'LAUNDRY KILAT', '#d44f8d', '#ffffff');
  sign('jpo', 'HATI-HATI DI JALAN', '#0f7a4a', '#ffffff');
  sign('gapura', 'SELAMAT DATANG', '#b3201c', '#ffe08a');

  ['truk1', 'truk2'].forEach((name, i) => {
    const [x, y, w, h] = REGIONS[name];
    if (trucks) g.drawImage(trucks, 0, (trucks.height / 2) * i, trucks.width, trucks.height / 2, x, y, w, h);
    else { const s = g.createLinearGradient(x, y, x, y + h); s.addColorStop(0, i ? '#ffb648' : '#4aa8d8'); s.addColorStop(1, i ? '#a3341f' : '#1c6b4a'); g.fillStyle = s; g.fillRect(x, y, w, h); }
    g.font = display(h * 0.17);
    g.lineWidth = 9;
    g.strokeStyle = '#1a0f0a';
    g.fillStyle = i ? '#fff04a' : '#ffffff';
    const text = i ? 'PULANG BAWA RINDU' : 'ALON-ALON WAE';
    g.strokeText(text, x + w / 2, y + h * 0.86);
    g.fillText(text, x + w / 2, y + h * 0.86);
  });

  const cloth = (name, back, draw) => {
    const [x, y, w, h] = REGIONS[name];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = back; g.fillRect(0, 0, w, h); draw(w, h); g.restore();
  };
  // Cloud bands in the manner of Cirebon batik.
  cloth('batik', '#b3261e', (w) => {
    for (let r = 0; r < 5; r++) for (let q = -1; q < 4; q++) {
      const cx = q * 86 + (r % 2) * 43; const cy = r * 56 + 34;
      ['#f6e3c0', '#d98b4a', '#a83a2a', '#6f1712'].forEach((ink, k) => {
        const s = 1 - k * 0.23;
        g.fillStyle = ink; g.beginPath();
        for (const [dx, dy, rr] of [[-24, 6, 17], [0, -6, 24], [25, 5, 17], [0, 10, 20]]) { g.moveTo(cx + dx * s + rr * s, cy + dy * s); g.arc(cx + dx * s, cy + dy * s, rr * s, 0, 7); }
        g.fill();
      });
    }
  });
  cloth('kawung', '#3b2416', () => {
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) for (let k = 0; k < 4; k++) {
      g.save(); g.translate(x * 64 + 0, y * 64 + 0); g.rotate(Math.PI / 4 + (k * Math.PI) / 2); g.fillStyle = '#e9cf9c'; g.beginPath(); g.ellipse(22, 0, 17, 10, 0, 0, 7); g.fill(); g.fillStyle = '#3b2416'; g.beginPath(); g.arc(18, 0, 3, 0, 7); g.arc(27, 0, 3, 0, 7); g.fill(); g.restore();
    }
  });
  cloth('hatched', '#ffd21f', (w, h) => { g.fillStyle = '#17130f'; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, h); g.lineTo(i * 48 + 24, h); g.lineTo(i * 48 + 24 + h, 0); g.lineTo(i * 48 + h, 0); g.fill(); } });
  cloth('barrier', '#f6f2ea', (w, h) => { g.fillStyle = '#d3201f'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, h); });
  cloth('speedo', '#101418', () => {
    g.strokeStyle = '#e9eef0'; g.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) { const a = 2.36 + i * 0.59; g.beginPath(); g.moveTo(32 + Math.cos(a) * 21, 32 + Math.sin(a) * 21); g.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); g.stroke(); }
    g.strokeStyle = '#ff4a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(20, 14); g.stroke();
  });
  return c;
}
