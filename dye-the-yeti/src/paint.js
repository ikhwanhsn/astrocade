/*
 * Paint maths and the vat.
 *
 * Colours live in RYB (red-yellow-blue, the painter's wheel) so that blending
 * behaves the way people expect: yellow + blue gives green, red + yellow gives
 * orange, white makes pastels and black makes mud.  The conversion between RGB
 * and RYB follows the published Gossett & Chen painterly model.
 *
 * The vat is a small grid (48 x 48) of paint carried by a decaying velocity
 * field.  The thumb pushes the field; a semi-Lagrangian step carries the paint
 * along it; paint carries its own density so blobs keep their body until they
 * meet, then average.  A low-resolution image is smoothed up onto the screen,
 * which is what makes the swirls look wet and soft.
 */

export const TUBES = [
  { id: 'red', rgb: [0.88, 0.16, 0.22], gloss: '#ff8a95' },
  { id: 'yellow', rgb: [1.0, 0.84, 0.12], gloss: '#fff6a6' },
  { id: 'blue', rgb: [0.14, 0.38, 0.88], gloss: '#9dc4ff' },
  { id: 'white', rgb: [0.97, 0.97, 0.95], gloss: '#ffffff' },
  { id: 'black', rgb: [0.13, 0.12, 0.16], gloss: '#8a8797' },
];

export const TUBE_MAX = 12;

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

export function rgbToRyb(r, g, b) {
  const w = Math.min(r, g, b);
  let R = r - w, G = g - w, B = b - w;
  const mg = Math.max(R, G, B);
  let Y = Math.min(R, G);
  R -= Y; G -= Y;
  if (B > 0 && G > 0) { B *= 0.5; G *= 0.5; }
  Y += G; B += G;
  const my = Math.max(R, G, B, Y);
  if (my > 0) { const n = mg / my; R *= n; Y *= n; B *= n; }
  return [clamp01(R + w), clamp01(Y + w), clamp01(B + w)];
}

export function rybToRgb(R, Y, B) {
  const w = Math.min(R, Y, B);
  R -= w; Y -= w; B -= w;
  const mg = Math.max(R, Y, B);
  let G = Math.min(Y, B);
  Y -= G; B -= G;
  if (B > 0 && G > 0) { B *= 2; G *= 2; }
  R += Y; G += Y;
  const my = Math.max(R, G, B);
  if (my > 0) { const n = mg / my; R *= n; G *= n; B *= n; }
  return [clamp01(R + w), clamp01(G + w), clamp01(B + w)];
}

export function mixRyb(parts) {
  let total = 0, R = 0, Y = 0, B = 0;
  for (const [full, w] of parts) {
    total += w;
    const ryb = rgbToRyb(full[0], full[1], full[2]);
    R += ryb[0] * w; Y += ryb[1] * w; B += ryb[2] * w;
  }
  if (total <= 0) return [0.96, 0.97, 0.98];
  return rybToRgb(R / total, Y / total, B / total);
}

export function rgbToCss(c, a) {
  const r = Math.round(clamp01(c[0]) * 255), g = Math.round(clamp01(c[1]) * 255), b = Math.round(clamp01(c[2]) * 255);
  return a == null ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}

export function shade(c, k) {
  return [clamp01(c[0] * k), clamp01(c[1] * k), clamp01(c[2] * k)];
}

export function hslOf(c) {
  const r = c[0], g = c[1], b = c[2];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 1e-5) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  const l = (mx + mn) / 2;
  const s = d < 1e-5 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return [h, s, l];
}

export function colourDistance(a, b) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((0.84 * dr * dr + 1.5 * dg * dg + 0.9 * db * db) / 3.24);
}

export function matchOf(a, b) {
  const d = colourDistance(a, b);
  return Math.max(0, Math.min(1, 1 - d / 0.62));
}

export const VAT_N = 64;

export class Vat {
  constructor(n = VAT_N) {
    this.n = n;
    const N = n * n;
    this.m = new Float32Array(N);
    this.ry = new Float32Array(N);
    this.yy = new Float32Array(N);
    this.by = new Float32Array(N);
    this.vx = new Float32Array(N);
    this.vy = new Float32Array(N);
    this.m2 = new Float32Array(N);
    this.r2 = new Float32Array(N);
    this.y2 = new Float32Array(N);
    this.b2 = new Float32Array(N);
    this.mask = new Uint8Array(N);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / n - 0.5, dy = (y + 0.5) / n - 0.5;
      this.mask[y * n + x] = (dx * dx + dy * dy) <= 0.25 ? 1 : 0;
    }
    this.img = new Uint8ClampedArray(N * 4);
    this.pixels = new Uint8Array(N * 4);
    this.total = [0, 0, 0];
    this.totalM = 0;
    this.agit = 0;
    this.ag = new Float32Array(N);
    this.clear();
  }

  clear() {
    this.m.fill(0); this.ry.fill(0); this.yy.fill(0); this.by.fill(0);
    this.vx.fill(0); this.vy.fill(0);
    this.glitter = 0;
    this.total = [0, 0, 0]; this.totalM = 0; this.agit = 0;
    this.ag.fill(0);
    this.dirty = true;
  }

  idx(x, y) { return y * this.n + x; }

  // Drop paint at normalised position (0..1 inside the square) with a colour in RGB.
  blob(ux, uy, rgb, radius = 0.1, strength = 1) {
    const n = this.n;
    const cy = rgbToRyb(rgb[0], rgb[1], rgb[2]);
    const x0 = Math.max(0, Math.floor((ux - radius * 2.2) * n)), x1 = Math.min(n - 1, Math.ceil((ux + radius * 2.2) * n));
    const y0 = Math.max(0, Math.floor((uy - radius * 2.2) * n)), y1 = Math.min(n - 1, Math.ceil((uy + radius * 2.2) * n));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * n + x; if (!this.mask[i]) continue;
      const dx = (x + 0.5) / n - ux, dy = (y + 0.5) / n - uy;
      const d2 = (dx * dx + dy * dy) / (radius * radius);
      if (d2 > 4) continue;
      const w = Math.exp(-d2 * 1.6) * strength;
      const oldM = this.m[i];
      const add = 0.62 * Math.min(1, w);
      const total = oldM + add;
      const newM = Math.min(1, total);
      const sc = total > 1 ? 1 / total : 1;
      const dM = newM - oldM;
      if (dM > 0) {
        this.total[0] += cy[0] * dM; this.total[1] += cy[1] * dM; this.total[2] += cy[2] * dM;
        this.totalM += dM;
      }
      this.ry[i] = (this.ry[i] + cy[0] * add) * sc;
      this.yy[i] = (this.yy[i] + cy[1] * add) * sc;
      this.by[i] = (this.by[i] + cy[2] * add) * sc;
      this.m[i] = newM;
      // push outward a little
      const push = 0.6 * Math.exp(-d2);
      this.vx[i] += dx * push * 6; this.vy[i] += dy * push * 6;
      const l = Math.hypot(this.vx[i], this.vy[i]);
      if (l > 3.5) { this.vx[i] *= 3.5 / l; this.vy[i] *= 3.5 / l; }
    }
    this.dirty = true;
  }

  // The thumb drags from (ax, ay) to (bx, by) in normalised vat coordinates.
  stir(ax, ay, bx, by) {
    const n = this.n;
    const dx = bx - ax, dy = by - ay;
    const speed = Math.hypot(dx, dy);
    if (speed < 1e-4) return;
    const r = 0.14 + Math.min(0.08, speed * 0.35);
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) * n)), x1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + r) * n));
    const y0 = Math.max(0, Math.floor((Math.min(ay, by) - r) * n)), y1 = Math.min(n - 1, Math.ceil((Math.max(ay, by) + r) * n));
    const push = Math.min(5.5, 1.4 + speed * 30);
    const nx = dx / speed, ny = dy / speed;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * n + x; if (!this.mask[i]) continue;
      const px = (x + 0.5) / n - ax, py = (y + 0.5) / n - ay;
      const along = px * nx + py * ny;
      const across = -px * ny + py * nx;
      const spanned = along < 0 ? Math.hypot(px, py) : along > speed ? Math.hypot(px - dx, py - dy) : Math.abs(across);
      if (spanned > r) continue;
      const fall = Math.pow(1 - spanned / r, 1.6);
      // drag along the finger plus a curl around the finger so the paint rolls
      this.vx[i] += (nx * 0.75 - py / Math.max(0.05, Math.hypot(px, py)) * 0.55) * push * fall;
      this.vy[i] += (ny * 0.75 + px / Math.max(0.05, Math.hypot(px, py)) * 0.55) * push * fall;
      const l = Math.hypot(this.vx[i], this.vy[i]);
      if (l > 6) { this.vx[i] *= 6 / l; this.vy[i] *= 6 / l; }
    }
    this.agit = Math.min(1.2, this.agit + 0.05 + speed * 0.4);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * n + x; if (!this.mask[i]) continue;
      const px = (x + 0.5) / n - ax, py = (y + 0.5) / n - ay;
      const dist = Math.hypot(px, py);
      if (dist < r + 0.05) this.ag[i] = Math.min(1.4, this.ag[i] + (0.5 + speed * 2.5) * Math.max(0.2, 1 - dist / (r + 0.05)));
    }
    this.dirty = true;
  }

  addGlitter(amount) { this.glitter = Math.min(1, this.glitter + amount); this.dirty = true; }

  step(dt) {
    const n = this.n, N = n * n;
    const decay = Math.exp(-dt * 3.1);
    const m = this.m, ry = this.ry, yy = this.yy, by = this.by, vx = this.vx, vy = this.vy;
    const m2 = this.m2, r2 = this.r2, y2 = this.y2, b2 = this.b2;
    const scale = 60 * dt; // velocity is in grid cells per 1/60 s
    let moved = false;
    let M0 = 0;
    for (let i = 0; i < N; i++) M0 += m[i];
    for (let y = 0; y < n; y++) {
      const yy0 = y * n;
      for (let x = 0; x < n; x++) {
        const i = yy0 + x;
        if (!this.mask[i]) { m2[i] = 0; r2[i] = 0; y2[i] = 0; b2[i] = 0; continue; }
        let vxi = vx[i] * scale, vyi = vy[i] * scale;
        vx[i] *= decay; vy[i] *= decay;
        if (Math.abs(vx[i]) < 0.01) vx[i] = 0;
        if (Math.abs(vy[i]) < 0.01) vy[i] = 0;
        if (vxi === 0 && vyi === 0) {
          // still cell: gentle diffusion with neighbours happens below
          m2[i] = m[i]; r2[i] = ry[i]; y2[i] = yy[i]; b2[i] = by[i];
          continue;
        }
        let sx = x - vxi, sy = y - vyi;
        let qx = (sx + 0.5) / n - 0.5, qy = (sy + 0.5) / n - 0.5;
        const qr2 = qx * qx + qy * qy;
        if (qr2 > 0.24) { const kq = Math.sqrt(0.24 / qr2); qx *= kq; qy *= kq; sx = (qx + 0.5) * n - 0.5; sy = (qy + 0.5) * n - 0.5; }
        moved = true;
        const ix = Math.floor(sx), iy = Math.floor(sy);
        const fx = sx - ix, fy = sy - iy;
        let M = 0, R = 0, Y = 0, B = 0;
        for (let k = 0; k < 4; k++) {
          const cx = ix + (k & 1), cy = iy + (k >> 1);
          const w = ((k & 1) ? fx : 1 - fx) * ((k >> 1) ? fy : 1 - fy);
          if (w <= 0 || cx < 0 || cy < 0 || cx >= n || cy >= n) continue;
          const j = cy * n + cx;
          if (!this.mask[j]) continue;
          M += m[j] * w; R += ry[j] * w; Y += yy[j] * w; B += by[j] * w;
        }
        m2[i] = M; r2[i] = R; y2[i] = Y; b2[i] = B;
      }
    }
    // diffuse a little so colours soften and edges of blobs melt together
    this.agit *= Math.exp(-dt * 1.1);
    const ag = this.ag;
    const agDecay = Math.exp(-dt * 0.9);
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x; if (!this.mask[i]) continue;
      ag[i] *= agDecay;
      if (m[i] < 1e-4 && m2[i] < 1e-4 && ag[i] < 0.02 && !moved) continue;
      const l = i - 1, r = i + 1, u = i - n, d = i + n;
      if (!this.mask[l] || !this.mask[r] || !this.mask[u] || !this.mask[d]) {
        m[i] = m2[i]; ry[i] = r2[i]; yy[i] = y2[i]; by[i] = b2[i]; continue;
      }
      const diff = Math.min(0.5, dt * (0.5 + 110 * ag[i]));
      const mm = (m2[i] * (1 - diff) + (m2[l] + m2[r] + m2[u] + m2[d]) * 0.25 * diff);
      const rr = (r2[i] * (1 - diff) + (r2[l] + r2[r] + r2[u] + r2[d]) * 0.25 * diff);
      const yc = (y2[i] * (1 - diff) + (y2[l] + y2[r] + y2[u] + y2[d]) * 0.25 * diff);
      const bb = (b2[i] * (1 - diff) + (b2[l] + b2[r] + b2[u] + b2[d]) * 0.25 * diff);
      m[i] = mm; ry[i] = rr; yy[i] = yc; by[i] = bb;
    }
    // keep the total amount of paint constant: the average colour is exactly what was squeezed in
    let M1 = 0;
    for (let i = 0; i < N; i++) M1 += m[i];
    if (M1 > 1e-6 && Math.abs(M1 - M0) > 1e-5) {
      const k = M0 / M1;
      for (let i = 0; i < N; i++) {
        const mk = m[i] * k;
        if (mk > 1) {
          const r = 1 / m[i];
          ry[i] *= r; yy[i] *= r; by[i] *= r; m[i] = 1;
        } else {
          ry[i] *= k; yy[i] *= k; by[i] *= k; m[i] = mk;
        }
      }
    }
    // colour correction: keep the vat's average exactly the mixture that was squeezed in
    if (this.totalM > 0.8) {
      let GR = 0, GY = 0, GB = 0, GM = 0;
      for (let i = 0; i < N; i++) { GM += m[i]; GR += ry[i]; GY += yy[i]; GB += by[i]; }
      if (GM > 1e-5) {
        const fR = GR > 1e-5 ? Math.min(6, (this.total[0] / this.totalM) * GM / GR) : 1;
        const fY = GY > 1e-5 ? Math.min(6, (this.total[1] / this.totalM) * GM / GY) : 1;
        const fB = GB > 1e-5 ? Math.min(6, (this.total[2] / this.totalM) * GM / GB) : 1;
        if (Math.abs(fR - 1) + Math.abs(fY - 1) + Math.abs(fB - 1) > 0.01) {
          for (let i = 0; i < N; i++) {
            const mm = m[i]; if (mm <= 0) continue;
            ry[i] = Math.min(mm, ry[i] * fR); yy[i] = Math.min(mm, yy[i] * fY); by[i] = Math.min(mm, by[i] * fB);
          }
        }
      }
    }
    this.dirty = true;
  }

  average() {
    const n = this.n, N = n * n;
    const M = this.totalM;
    const cells = Math.round(N * Math.PI * 0.25);
    if (M < 0.8) return { rgb: [0.93, 0.96, 0.98], paint: 0, ryb: [0, 0, 0], cells, uniform: 0, dev: 1 };
    const ryb = [this.total[0] / M, this.total[1] / M, this.total[2] / M];
    const rgb = rybToRgb(ryb[0], ryb[1], ryb[2]);
    let gm = 0, dev = 0;
    const m = this.m, ry = this.ry, yy = this.yy, by = this.by;
    for (let i = 0; i < N; i++) {
      const d = m[i];
      if (d < 1e-3 || !this.mask[i]) continue;
      gm += d;
      dev += (Math.abs(ry[i] / d - ryb[0]) + Math.abs(yy[i] / d - ryb[1]) + Math.abs(by[i] / d - ryb[2])) / 3 * d;
    }
    dev = gm > 1e-5 ? dev / gm : 1;
    const uniform = Math.max(0, Math.min(1, 1 - dev / 0.15));
    return { rgb, paint: M / cells, ryb, cells, uniform, dev };
  }

  render(waterA, waterB) {
    const n = this.n, N = n * n;
    const img = this.img;
    const m = this.m, ry = this.ry, yy = this.yy, by = this.by;
    for (let i = 0; i < N; i++) {
      const o = i * 4;
      if (!this.mask[i]) { img[o + 3] = 0; continue; }
      const d = m[i];
      if (d < 0.02) {
        img[o] = waterA[0] * 255; img[o + 1] = waterA[1] * 255; img[o + 2] = waterA[2] * 255; img[o + 3] = 255;
        continue;
      }
      const R = ry[i] / d, Y = yy[i] / d, B = by[i] / d;
      const rgb = rybToRgb(R, Y, B);
      const a = Math.min(1, d * 5.0);
      const wr = waterB[0], wg = waterB[1], wb = waterB[2];
      img[o] = (rgb[0] + (wr - rgb[0]) * (1 - a)) * 255;
      img[o + 1] = (rgb[1] + (wg - rgb[1]) * (1 - a)) * 255;
      img[o + 2] = (rgb[2] + (wb - rgb[2]) * (1 - a)) * 255;
      img[o + 3] = 255;
    }
    return img;
  }
}

/* ---------- targets: colour recipes, names and generation ---------- */

const WATER = [0.90, 0.955, 0.975];

// Build the palette in RYB once.
const PIG = TUBES.map((t) => ({ id: t.id, rgb: t.rgb, ryb: rgbToRyb(t.rgb[0], t.rgb[1], t.rgb[2]) }));

export function recipeColour(recipe) {
  // recipe: { red, yellow, blue, white, black } weights
  let w = 0, R = 0, Y = 0, B = 0;
  for (const p of PIG) {
    const k = recipe[p.id] || 0;
    w += k; R += p.ryb[0] * k; Y += p.ryb[1] * k; B += p.ryb[2] * k;
  }
  return rybToRgb(R / w, Y / w, B / w);
}

export function emptyRecipe() { return { red: 0, yellow: 0, blue: 0, white: 0, black: 0 }; }

// A target colour: a small recipe with pretty, nameable results.
const NAMES = [
  'Slime Green', 'Tangy Tangerine', 'Bubblegum', 'Lavender Haze', 'Sunny Side', 'Minty Fresh',
  'Deep Sea', 'Pickle', 'Hot Cocoa', 'Peachy', 'Blueberry Milk', 'Sunset',
  'Grandma\'s Curtains', 'Yeti\'s Bathwater', 'Frog Pond', 'Cosmic Grape', 'Honey Bear', 'Rose Quartz',
  'Mossy Rock', 'Cotton Candy', 'Pumpkin Spice', 'Storm Cloud', 'Lemon Fizz', 'Cherry Cola',
  'Sea Foam', 'Plum Pudding', 'Terracotta', 'Avocado Toast', 'Midnight', 'Snow Cone',
  'Coral Reef', 'Treasure Gold', 'Melon Pop', 'Tea Stain', 'Moon Dust', 'Wisteria',
  'Tequila Sunrise', 'Radioactive', 'Snickerdoodle', 'Frozen Pea', 'Blue Lagoon', 'Dusk',
  'Canned Peaches', 'Monster Punch', 'Caveman Socks', 'Elderberry', 'Mermaid Tail', 'Sweet Potato',
];

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedOf(...parts) { return hashString(parts.join('|')); }

/*
 * Creates a wish: a target colour from `kinds` paints (ids), with a recipe in
 * halves so that taps can always approximate it, plus a comedic name chosen to
 * fit the colour family.
 */
export function makeWish(seed, kinds, opts = {}) {
  const rnd = mulberry(seed);
  const prim = ['red', 'yellow', 'blue'];
  const avail = kinds.length ? kinds : prim;
  const neutrals = avail.filter((k) => k === 'white' || k === 'black');
  const colours = avail.filter((k) => k !== 'white' && k !== 'black');
  let best = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const recipe = emptyRecipe();
    if (!colours.length) continue;
    // pick 1 to 3 paint colours, favouring two for pretty mixes
    const r = rnd();
    let want = colours.length >= 2 ? (r < 0.15 ? 1 : colours.length >= 3 && r < (opts.deep ? 0.75 : 0.28) ? 3 : 2) : 1;
    const picked = colours.slice();
    for (let i = picked.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = picked[i]; picked[i] = picked[j]; picked[j] = t; }
    const use = picked.slice(0, want);
    for (let i = 0; i < use.length; i++) {
      const id = use[i];
      if (i === 0) recipe[id] = 2 + Math.floor(rnd() * 2); // 2 or 3
      else if (use.length === 3 && i === 2) recipe[id] = 1;
      else recipe[id] = 1 + Math.floor(rnd() * 2);
    }
    // add a neutral for pastel / dark wishes
    if (neutrals.length && rnd() < (opts.pastel || opts.dark ? 0.95 : 0.45)) {
      const allowDark = neutrals.includes('black') && !opts.pastel;
      const allowWhite = neutrals.includes('white') && !opts.dark;
      if (opts.pastel && allowWhite) recipe.white = 1 + Math.floor(rnd() * 2);
      else if (opts.dark && allowDark) recipe.black = 1 + Math.floor(rnd() * 2);
      else if (allowWhite && rnd() < 0.65) recipe.white = 1;
      else if (allowDark) recipe.black = 1;
    }
    const rgb = recipeColour(recipe);
    const [h, s, l] = hslOf(rgb);
    const parts = Object.keys(recipe).reduce((a, k) => a + recipe[k], 0);
    if (l < (opts.dark ? 0.15 : 0.27) || l > 0.84) continue;
    if (opts.pastel && (l < 0.58 || s < 0.16)) continue;
    if (opts.dark && l > 0.42) continue;
    if (!opts.pastel && !opts.dark && s < 0.2 && !(recipe.white >= 2 || recipe.black >= 1)) continue;
    if (parts < 2) continue;
    // reject muddy three-primary mixes
    if (recipe.red && recipe.yellow && recipe.blue) {
      const tot = recipe.red + recipe.yellow + recipe.blue;
      const m = Math.min(recipe.red, recipe.yellow, recipe.blue);
      if (m / tot > 0.26) continue;
    }
    best = { recipe, rgb, hue: h, sat: s, light: l, paints: avail.filter((p) => recipe[p] > 0), units: parts };
    if (s >= 0.27) break;
  }
  if (!best) {
    const r = emptyRecipe(); r.yellow = 2; r.blue = 1;
    const rgb = recipeColour(r);
    best = { recipe: r, rgb, hue: hslOf(rgb)[0], sat: 0.5, light: 0.5, paints: ['yellow', 'blue'], units: 3 };
  }
  best.name = nameFor(best, seed, opts);
  return best;
}

function nameFor(wish, seed, opts) {
  if (opts.name) return opts.name;
  const [h, s, l] = hslOf(wish.rgb);
  const pools = {
    red: ['Cherry Cola', 'Caveman Socks', 'Terracotta', 'Monster Punch', 'Sweet Potato'],
    orange: ['Tangy Tangerine', 'Sunny Side', 'Pumpkin Spice', 'Canned Peaches', 'Honey Bear'],
    yellow: ['Lemon Fizz', 'Treasure Gold', 'Snickerdoodle', 'Melon Pop', 'Sunny Side'],
    green: ['Slime Green', 'Pickle', 'Frog Pond', 'Avocado Toast', 'Frozen Pea', 'Minty Fresh', 'Sea Foam'],
    teal: ['Sea Foam', 'Mermaid Tail', 'Yeti\'s Bathwater', 'Minty Fresh', 'Radioactive'],
    blue: ['Deep Sea', 'Blueberry Milk', 'Blue Lagoon', 'Storm Cloud', 'Moon Dust', 'Rainy Tuesday'],
    purple: ['Lavender Haze', 'Cosmic Grape', 'Plum Pudding', 'Wisteria', 'Elderberry', 'Dusk'],
    pink: ['Bubblegum', 'Rose Quartz', 'Cotton Candy', 'Peachy', 'Coral Reef', 'Mermaid Tail'],
  };
  let pool;
  if (s < 0.16) {
    if (l > 0.66) pool = ['Snow Cone', 'Cotton Candy', 'Blueberry Milk', 'Yeti\'s Bathwater', 'Minty Fresh'];
    else if (l < 0.36) pool = ['Midnight', 'Storm Cloud', 'Tea Stain', 'Hot Cocoa', 'Grandma\'s Curtains'];
    else pool = ['Mossy Rock', 'Tea Stain', 'Dusk', 'Storm Cloud', 'Mossy Rock'];
  } else if (h < 18) pool = pools.red;
  else if (h < 44) pool = pools.orange;
  else if (h < 72) pool = pools.yellow;
  else if (h < 170) pool = pools.green;
  else if (h < 200) pool = pools.teal;
  else if (h < 262) pool = pools.blue;
  else if (h < 305) pool = pools.purple;
  else pool = pools.pink;
  const pick = pool[Math.floor(mulberry(seed ^ 0x9e3779b9)() * pool.length)];
  // dedupe so the name matches the colour family it lands in
  return pick;
}

export function recipeText(recipe, zh) {
  const parts = [];
  for (const t of TUBES) {
    const v = recipe[t.id];
    if (!v) continue;
    const n = Math.max(1, Math.round(v));
    parts.push(n + ' x ' + t.id);
  }
  return parts;
}
