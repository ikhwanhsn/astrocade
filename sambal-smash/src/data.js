// Recipe, ingredient, customer and place data for Sambal Smash!
// Everything here is original and drawn in code (no external assets).

export const ING = {
  cabai: { color: '#e0352a', juice: '#ff6a3d', hard: 1.0, r: 30 },
  cabaiHijau: { color: '#5aa535', juice: '#9bd94a', hard: 0.95, r: 30 },
  cabaiSetan: { color: '#c9141a', juice: '#ff3b2a', hard: 1.05, r: 32, hot: true },
  meteor: { color: '#ff4a1f', juice: '#ffd23a', hard: 1.25, r: 36, hot: true, glow: true },
  bawangPutih: { color: '#f4ecdd', juice: '#fff6e0', hard: 1.1, r: 26 },
  bawangMerah: { color: '#c2498a', juice: '#e37ab5', hard: 0.9, r: 24 },
  tomat: { color: '#ea4a2a', juice: '#ff7a4a', hard: 0.85, r: 34 },
  terasi: { color: '#74391f', juice: '#a55a33', hard: 1.1, r: 28 },
  garam: { color: '#f3f6f8', juice: '#ffffff', hard: 1.2, r: 20 },
  kacang: { color: '#d8a25e', juice: '#e7bd82', hard: 1.35, r: 24 },
  jeruk: { color: '#8fc53f', juice: '#cbe982', hard: 1.0, r: 28 },
  serai: { color: '#cfd978', juice: '#e9f09a', hard: 1.15, r: 24 },
  daunJeruk: { color: '#3f8f3a', juice: '#7cc35b', hard: 0.85, r: 26 },
  kencur: { color: '#e0c39a', juice: '#f3dfbd', hard: 1.2, r: 26 },
  kelapa: { color: '#fbf7ec', juice: '#ffffff', hard: 0.9, r: 28 },
  petai: { color: '#7cb642', juice: '#b6e06a', hard: 0.85, r: 26 },
  mangga: { color: '#f4c542', juice: '#ffe27a', hard: 1.05, r: 34 },
  gulaMerah: { color: '#8a4a22', juice: '#b06a38', hard: 1.15, r: 26 },
  merica: { color: '#3b3430', juice: '#6a5c52', hard: 1.15, r: 19 },
  andaliman: { color: '#5f8a3a', juice: '#93bd5a', hard: 1.0, r: 21 },
};

export const RECIPES = {
  bawang: { en: 'Garlic Sambal', id: 'Sambal Bawang', paste: '#df3a22', parts: [['cabai', 4, 1], ['bawangPutih', 2, 0.85], ['garam', 1, 0.62]] },
  terasi: { en: 'Shrimp Paste Sambal', id: 'Sambal Terasi', paste: '#b5381f', parts: [['cabai', 3, 1], ['terasi', 1, 0.9], ['tomat', 1, 1], ['garam', 1, 0.62]] },
  ijo: { en: 'Green Sambal', id: 'Sambal Ijo', paste: '#5c9a33', parts: [['cabaiHijau', 4, 1], ['tomat', 1, 0.88], ['bawangMerah', 2, 0.8], ['garam', 1, 0.62]] },
  matah: { en: 'Raw Shallot Sambal', id: 'Sambal Matah', paste: '#d9604a', parts: [['cabai', 3, 0.86], ['bawangMerah', 3, 0.8], ['serai', 1, 1], ['daunJeruk', 2, 0.7], ['jeruk', 1, 0.8]] },
  kacang: { en: 'Peanut Sambal', id: 'Sambal Kacang', paste: '#b5733a', parts: [['kacang', 4, 0.9], ['cabai', 2, 0.9], ['gulaMerah', 1, 0.86], ['garam', 1, 0.62]] },
  setan: { en: "Devil's Sambal", id: 'Sambal Setan', paste: '#c4161c', parts: [['cabaiSetan', 5, 1], ['bawangPutih', 2, 0.8], ['merica', 1, 0.8], ['terasi', 1, 0.82]] },
  petai: { en: 'Stink Bean Sambal', id: 'Sambal Petai', paste: '#7a9a2c', parts: [['petai', 3, 0.9], ['cabai', 3, 0.9], ['bawangMerah', 2, 0.8], ['terasi', 1, 0.82]] },
  rujak: { en: 'Fruit Rujak', id: 'Rujak Buah', paste: '#d98a2b', parts: [['mangga', 2, 1], ['kacang', 3, 0.9], ['gulaMerah', 1, 0.86], ['cabai', 2, 0.86], ['garam', 1, 0.62]] },
  kelapa: { en: 'Coconut Sambal', id: 'Sambal Kelapa', paste: '#e0a052', parts: [['kelapa', 3, 0.9], ['cabai', 3, 0.9], ['kencur', 1, 0.86], ['daunJeruk', 1, 0.7]] },
  andaliman: { en: 'Sichuan Pepper Sambal', id: 'Sambal Andaliman', paste: '#a5392c', parts: [['cabai', 3, 0.9], ['andaliman', 4, 0.76], ['bawangMerah', 2, 0.8], ['jeruk', 1, 0.8]] },
  meteor: { en: 'Meteor Sambal', id: 'Sambal Meteor', paste: '#e8481f', parts: [['meteor', 4, 1], ['cabaiSetan', 3, 0.9], ['bawangPutih', 2, 0.8], ['merica', 2, 0.8]] },
};

export const PLACES = [
  { bg: 'tenda', en: 'Roadside Tenda', id: 'Warung Tenda', recipes: ['bawang', 'terasi'], boss: 'bawang' },
  { bg: 'pasar', en: 'Morning Market', id: 'Pasar Pagi', recipes: ['terasi', 'ijo'], boss: 'ijo' },
  { bg: 'padang', en: 'Padang Resto', id: 'Warung Padang', recipes: ['matah', 'kacang'], boss: 'kacang' },
  { bg: 'malam', en: 'Night Market', id: 'Pasar Malam', recipes: ['setan', 'petai'], boss: 'petai' },
  { bg: 'pelabuhan', en: 'Harbour', id: 'Pelabuhan', recipes: ['rujak', 'kelapa'], boss: 'kelapa' },
  { bg: 'gunung', en: 'Volcano', id: 'Gunung Berapi', recipes: ['andaliman', 'meteor'], boss: 'meteor' },
];

export const CUSTOMERS = [
  { id: 'ibu', en: 'Bu Sari', id: 'Bu Sari', skin: '#f2c79b', hair: '#2b1b12', shirt: '#e05b7a', hat: 'bun' },
  { id: 'mas', en: 'Mas Joko', id: 'Mas Joko', skin: '#d9a06c', hair: '#1d1410', shirt: '#3f8fd0', hat: 'cap' },
  { id: 'sis', en: 'Dewi', id: 'Dewi', skin: '#f5cfa8', hair: '#16100d', shirt: '#f4f4f4', hat: 'pony' },
  { id: 'turis', en: 'Tina', id: 'Tina', skin: '#f6d3b3', hair: '#b3702e', shirt: '#49b18a', hat: 'sun' },
  { id: 'kakek', en: 'Kakek Umar', id: 'Kakek Umar', skin: '#e6b98c', hair: '#e8e6e1', shirt: '#8a6a3c', hat: 'songkok' },
  { id: 'anak', en: 'Rio', id: 'Rio', skin: '#f0c393', hair: '#20160f', shirt: '#f2b134', hat: 'kid' },
  { id: 'kok', en: 'Chef Bima', id: 'Chef Bima', skin: '#dba572', hair: '#17110d', shirt: '#ffffff', hat: 'chef' },
];

export const TEXTURES = [
  { key: 'kasar', center: 0.6, half: 0.14 },
  { key: 'sedang', center: 0.8, half: 0.12 },
  { key: 'halus', center: 0.955, half: 0.06 },
];

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EXTRA_KINDS = ['cabai', 'tomat', 'bawangMerah', 'terasi', 'kacang', 'daunJeruk', 'jeruk', 'merica'];

export function buildOrders(placeIdx, lap, seed) {
  const place = PLACES[placeIdx % PLACES.length];
  const rng = mulberry32(seed);
  const orders = [];
  const texOrder = [1, 0, 2, 1, 0];
  for (let i = 1; i < texOrder.length; i++) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = texOrder[i]; texOrder[i] = texOrder[j]; texOrder[j] = tmp;
  }
  for (let i = 0; i < 5; i++) {
    const boss = i === 4;
    const recipeId = boss ? place.boss : (i === 3 ? place.recipes[1] : place.recipes[Math.floor(rng() * place.recipes.length)]);
    const recipe = RECIPES[recipeId];
    const tex = TEXTURES[boss ? (i % 2 === 0 ? 1 : 0) + (rng() < 0.35 ? 1 : 0) : texOrder[i]];
    const hardScale = Math.max(0.55, 1 - placeIdx * 0.07);
    const nudge = (rng() - 0.5) * 0.06;
    const center = Math.min(0.97, Math.max(0.45, tex.center + nudge));
    const half = Math.max(0.028, tex.half * (boss ? 0.86 : 1) * hardScale);
    const band = [Math.max(0.38, center - half), Math.min(1, center + half)];
    const chunks = [];
    const mult = boss ? 1.7 : 1;
    recipe.parts.forEach(([kind, n]) => {
      const count = boss ? Math.max(1, Math.round(n * mult)) : n;
      for (let k = 0; k < count; k++) chunks.push({ kind });
    });
    const cust = boss ? CUSTOMERS[4] : CUSTOMERS[Math.floor(rng() * (CUSTOMERS.length - 1))];
    let pat = Math.max(11.5, 19.5 - placeIdx * 1.35) / (1 + lap * 0.22);
    if (boss) pat += 7;
    const drop = !boss && (i === 1 || rng() < (0.22 + placeIdx * 0.05)) ? { at: 1.3 + rng() * 1.8, kind: EXTRA_KINDS[Math.floor(rng() * EXTRA_KINDS.length)] } : null;
    orders.push({ recipeId, recipe, tex: tex.key, band, center, half, chunks, boss, cust, patience: pat, drop, placeIdx, lap });
  }
  return orders;
}

export const DAILY_TARGET = 6;
