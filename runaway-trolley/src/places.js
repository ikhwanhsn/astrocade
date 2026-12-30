// The twelve stores: their look, their shopping list, their shelves and their hazards.
export const COUNT = 12;

export const STORES = [
  { en: 'Corner Store', idn: 'Toko Pojok', size: 's', layout: 'open', floor: ['#ffe9c2', '#ffdca2'], wall: '#e26a3c', accent: '#ff8a4c', shelf: ['#e8e1d2', '#c9bfa9'], items: ['apple', 'bread', 'milk', 'egg', 'banana'], n: 5, water: 0, oil: 0, friction: 1, par: 24, puddles: 1 },
  { en: 'Fish Market', idn: 'Pasar Ikan', size: 's', layout: 'islands', floor: ['#cfeee8', '#bfe4de'], wall: '#2b8fa8', accent: '#42b6c9', shelf: ['#9fc9d6', '#7faabb'], items: ['fish', 'tomato', 'banana', 'bread', 'soda'], n: 5, water: 2, oil: 0, friction: 0.97, par: 26, puddles: 2 },
  { en: 'Bakery', idn: 'Toko Roti', size: 's', layout: 'open', floor: ['#ffe2bd', '#f8d3a4'], wall: '#b8612e', accent: '#e08a4c', shelf: ['#f2d9b4', '#dab98a'], items: ['bread', 'cake', 'donut', 'egg', 'milk', 'cheese'], n: 6, water: 1, oil: 0, friction: 1, par: 28, puddles: 1 },
  { en: 'Big Supermarket', idn: 'Supermarket', size: 'm', layout: 'aisles', floor: ['#e9f1fb', '#dbe7f6'], wall: '#3b6fd8', accent: '#5a8af0', shelf: ['#cdd8e8', '#aab9d1'], items: ['milk', 'soda', 'cheese', 'roll', 'tomato', 'bread'], n: 6, water: 2, oil: 1, friction: 1, par: 30, puddles: 2 },
  { en: 'Toy Store', idn: 'Toko Mainan', size: 'm', layout: 'ring', floor: ['#ffe3ef', '#ffd2e5'], wall: '#d63b7d', accent: '#ff6aa8', shelf: ['#ffe9a8', '#f0c96a'], items: ['duck', 'ball', 'rocket', 'robot', 'donut', 'ball'], n: 6, water: 0, oil: 1, friction: 1.03, par: 30, puddles: 1 },
  { en: 'Hardware Store', idn: 'Toko Bangunan', size: 'm', layout: 'islands', floor: ['#e6e2da', '#d8d2c6'], wall: '#c9862a', accent: '#f0a63c', shelf: ['#c9b18a', '#a98f68'], items: ['hammer', 'paint', 'bulb', 'battery', 'jar', 'paint'], n: 6, water: 0, oil: 2, friction: 1, par: 30, puddles: 2 },
  { en: 'Pharmacy', idn: 'Apotek', size: 'm', layout: 'rows', floor: ['#e9fff2', '#d6f7e4'], wall: '#2fae5c', accent: '#4fd07a', shelf: ['#d9f0e3', '#b3dcc6'], items: ['pill', 'roll', 'milk', 'apple', 'soda', 'pill'], n: 6, water: 1, oil: 1, friction: 0.94, par: 34, puddles: 2 },
  { en: 'Electronics', idn: 'Toko Elektronik', size: 'm', layout: 'aisles', floor: ['#e0e6f5', '#ccd6ee'], wall: '#4a4ad8', accent: '#6f6ff0', shelf: ['#aab6d8', '#8896c2'], items: ['tv', 'phone', 'battery', 'bulb', 'soda', 'phone'], n: 6, water: 0, oil: 2, friction: 0.98, par: 34, puddles: 2 },
  { en: 'Flower Shop', idn: 'Toko Bunga', size: 'l', layout: 'islands', floor: ['#f3ffe0', '#e5f7c8'], wall: '#2f9e3c', accent: '#57c95a', shelf: ['#d8e8b8', '#b8cf8e'], items: ['flower', 'pot', 'mushroom', 'apple', 'roll', 'flower', 'bread'], n: 7, water: 2, oil: 0, friction: 0.97, par: 36, puddles: 2 },
  { en: 'Warehouse Club', idn: 'Gudang Grosir', size: 'l', layout: 'aisles', floor: ['#efe6d8', '#e0d3c0'], wall: '#8a6a3a', accent: '#b08a4a', shelf: ['#c9b08a', '#9c8259'], items: ['jar', 'roll', 'soda', 'cheese', 'bread', 'milk', 'banana'], n: 7, water: 0, oil: 2, friction: 1, par: 38, puddles: 2 },
  { en: 'Night Market', idn: 'Pasar Malam', size: 'l', layout: 'rows', floor: ['#3b3560', '#2f2a50'], wall: '#ff8a3c', accent: '#ffd23a', shelf: ['#5a4a8a', '#43366a'], items: ['noodle', 'durian', 'banana', 'fish', 'soda', 'roll', 'noodle'], n: 7, water: 1, oil: 2, friction: 0.95, par: 38, puddles: 2, dark: true },
  { en: 'Mega Mart', idn: 'Mega Mart', size: 'l', layout: 'mixed', floor: ['#e6edff', '#d3dffb'], wall: '#e23b6a', accent: '#ff5a88', shelf: ['#d8d0e8', '#b8aed0'], items: ['milk', 'tv', 'rocket', 'flower', 'durian', 'noodle', 'cheese', 'soda'], n: 8, water: 2, oil: 2, friction: 1.02, par: 42, puddles: 3 },
];

export function rngFor(seed) {
  let a = seed >>> 0 || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SIZES = { s: { W: 760, H: 1300 }, m: { W: 880, H: 1480 }, l: { W: 880, H: 1480 } };

function bounds(W, H) { return { x0: 72, x1: W - 72, y0: 200, y1: H - 300 }; }

function jitter(rng, a) { return (rng() - 0.5) * a; }

function layoutShelves(kind, W, H, rng) {
  const b = bounds(W, H), out = [];
  const push = (x, y, w, h) => out.push({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  if (kind === 'open') {
    const cw = (b.x1 - b.x0 - 170) / 2, rh = (b.y1 - b.y0 - 300) / 3;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      if (rng() < 0.28) continue;
      push(b.x0 + c * (cw + 170) + jitter(rng, 26), b.y0 + r * (rh + 150) + jitter(rng, 26), cw * 0.72, rh * 0.68);
    }
  } else if (kind === 'islands') {
    const cw = (b.x1 - b.x0 - 150) / 2, rh = (b.y1 - b.y0 - 320) / 3;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      if (rng() < 0.12) continue;
      push(b.x0 + c * (cw + 150) + jitter(rng, 20), b.y0 + r * (rh + 160) + jitter(rng, 20), cw * 0.92, rh * 0.84);
    }
  } else if (kind === 'rows') {
    const rows = 4, sh = 78, gap = (b.y1 - b.y0 - rows * sh) / (rows - 1);
    for (let r = 0; r < rows; r++) {
      const w = (b.x1 - b.x0) * (0.56 + rng() * 0.14);
      const left = r % 2 === 0;
      push(left ? b.x0 + jitter(rng, 18) : b.x1 - w + jitter(rng, 18), b.y0 + r * (sh + gap), w, sh);
    }
  } else if (kind === 'aisles') {
    const cols = 3, sw = 86, gap = (b.x1 - b.x0 - cols * sw) / (cols - 1);
    const top = b.y0 + 30, bot = b.y1 - 30, h = (bot - top) * 0.82, y = top + (bot - top - h) / 2;
    for (let c = 0; c < cols; c++) push(b.x0 + c * (sw + gap) + jitter(rng, 10), y + jitter(rng, 18), sw, h * (0.86 + rng() * 0.16));
  } else if (kind === 'ring') {
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, S = Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.72;
    push(cx - S * 0.27, cy - S / 2, S * 0.54, 82);
    push(cx - S * 0.27, cy + S / 2 - 82, S * 0.54, 82);
    push(cx - S / 2, cy - S * 0.27, 82, S * 0.54);
    push(cx + S / 2 - 82, cy - S * 0.27, 82, S * 0.54);
  } else if (kind === 'maze') {
    const rows = 5, sh = 72, gap = (b.y1 - b.y0 - rows * sh) / (rows - 1);
    for (let r = 0; r < rows; r++) {
      const w = (b.x1 - b.x0) * (0.54 + rng() * 0.1);
      const left = r % 2 === 0;
      push(left ? b.x0 : b.x1 - w, b.y0 + r * (sh + gap), w, sh);
    }
  } else {
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, S = Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.62;
    push(cx - S * 0.24, cy - S / 2, S * 0.48, 78);
    push(cx - S * 0.24, cy + S / 2 - 78, S * 0.48, 78);
    push(cx - S / 2, cy - S * 0.24, 78, S * 0.48);
    push(cx + S / 2 - 78, cy - S * 0.24, 78, S * 0.48);
    push(b.x0 + 20, b.y0 + 10, 120, 96);
    push(b.x1 - 140, b.y0 + 10, 120, 96);
  }
  return out;
}

function nearRect(x, y, r, rects, pad) {
  for (const q of rects) if (x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad && y < q.y + q.h + pad) return true;
  return false;
}

function insideRect(x, y, r, pad) { return x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad; }

export function makeStore(n, extra, seed, dailyMod) {
  const idx = ((n % COUNT) + COUNT) % COUNT;
  const def = STORES[idx];
  const rng = rngFor(seed || ((idx + 1) * 7919));
  const sz = SIZES[def.size];
  const W = sz.W, H = sz.H;
  const shelves = layoutShelves(def.layout, W, H, rng);
  const start = { x: W * 0.34 + (rng() - 0.5) * 40, y: H - 128 };
  const checkout = { x: W - 240, y: H - 190, w: 196, h: 122 };
  const hazards = [];
  const wantHaz = (def.puddles || 0) + (dailyMod === 'slick' ? 2 : 0);
  for (let tries = 0; hazards.length < wantHaz && tries < 400; tries++) {
    const x = 110 + rng() * (W - 220), y = 230 + rng() * (H - 440), r = 62 + rng() * 28;
    if (nearRect(x, y, r, shelves, 10)) continue;
    if (Math.hypot(x - start.x, y - start.y) < r + 90) continue;
    if (hazards.some((q) => Math.hypot(q.x - x, q.y - y) < r + q.r + 30)) continue;
    hazards.push({ x, y, r, kind: (def.oil || 0) > hazards.length % 2 ? 'oil' : 'water' });
  }
  const ckPad = { x: checkout.x - 26, y: checkout.y - 26, w: checkout.w + 52, h: checkout.h + 52 };
  // cells the trolley can actually reach from its start, so no grocery ever spawns in a sealed pocket
  const GR = 40;
  const GW = Math.ceil(W / GR), GH = Math.ceil(H / GR);
  const cellFree = (gx, gy) => {
    const x = gx * GR + GR / 2, y = gy * GR + GR / 2;
    if (x < 26 || y < 26 || x > W - 26 || y > H - 26) return false;
    for (const q of shelves) if (x > q.x - 26 && x < q.x + q.w + 26 && y > q.y - 26 && y < q.y + q.h + 26) return false;
    return true;
  };
  const reach = new Uint8Array(GW * GH);
  {
    const sx = Math.min(GW - 1, Math.max(0, Math.floor(start.x / GR))), sy = Math.min(GH - 1, Math.max(0, Math.floor(start.y / GR)));
    const q = [sy * GW + sx]; reach[q[0]] = 1;
    for (let h = 0; h < q.length; h++) {
      const cur = q[h], cx = cur % GW, cy = (cur / GW) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const ni = ny * GW + nx; if (reach[ni] || !cellFree(nx, ny)) continue;
        reach[ni] = 1; q.push(ni);
      }
    }
  }
  const reachableFrom = (x, y, r) => {
    const r2 = r * r;
    const gx0 = Math.max(0, Math.floor((x - r - GR) / GR)), gx1 = Math.min(GW - 1, Math.floor((x + r) / GR));
    const gy0 = Math.max(0, Math.floor((y - r - GR) / GR)), gy1 = Math.min(GH - 1, Math.floor((y + r) / GR));
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      if (!reach[gy * GW + gx]) continue;
      const dx = gx * GR + GR / 2 - x, dy = gy * GR + GR / 2 - y;
      if (dx * dx + dy * dy <= r2) return true;
    }
    return false;
  };
  const spots = [];
  const takeSpot = (minGap) => {
    for (let k = 0; k < 240; k++) {
      const x = 92 + rng() * (W - 184), y = 214 + rng() * (H - 312);
      if (insideRect(x, y, { x: 60, y: 96, w: W - 120, h: H - 150 }, 0) === false) continue;
      if (nearRect(x, y, 34, shelves, 34)) continue;
      if (insideRect(x, y, ckPad, 0)) continue;
      if (Math.hypot(x - start.x, y - start.y) < 92) continue;
      if (spots.some((q) => Math.hypot(q.x - x, q.y - y) < minGap)) continue;
      if (!reachableFrom(x, y, 48)) continue;
      return { x, y };
    }
    return { x: W / 2, y: H / 2 };
  };
  const items = [];
  const list = def.items.slice(0);
  for (let i = 0; i < list.length; i++) {
    let spot;
    if (i === 0) { spot = { x: start.x + 8, y: start.y - 158 }; if (nearRect(spot.x, spot.y, 30, shelves, 36)) spot = takeSpot(84); }
    else spot = takeSpot(84);
    spots.push(spot);
    items.push({ type: list[i], x: spot.x, y: spot.y, extra: false });
  }
  if (extra && extra.length) {
    for (const e of extra) {
      const type = e.t || 'milk';
      const x = Math.max(84, Math.min(W - 84, e.x)), y = Math.max(140, Math.min(H - 70, e.y));
      if (nearRect(x, y, 26, shelves, 20)) continue;
      spots.push({ x, y });
      items.push({ type, x, y, extra: true });
    }
  }
  return { idx, def, W, H, shelves, start, checkout, hazards, items, scale: 720 / W, offY: Math.max(0, (1280 - H * (720 / W)) / 2) };
}
