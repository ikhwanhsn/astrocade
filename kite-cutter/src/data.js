// Content tables: places, rival kites, your kite collection, wave scripts, daily order.

export const PLACES = [
  { id: 'kampung', name: 'KAMPUNG', sub: { en: 'Rooftops at dusk', id: 'Atap rumah saat senja' } },
  { id: 'sawah', name: 'SAWAH', sub: { en: 'Above the rice fields', id: 'Di atas sawah' } },
  { id: 'pasar', name: 'PASAR', sub: { en: 'Over the morning market', id: 'Di atas pasar pagi' } },
  { id: 'pelabuhan', name: 'PELABUHAN', sub: { en: 'Harbour at sunset', id: 'Pelabuhan saat senja' } },
  { id: 'kota', name: 'KOTA', sub: { en: 'City lights', id: 'Lampu lampu kota' } },
  { id: 'puncak', name: 'PUNCAK', sub: { en: 'Above the clouds', id: 'Di atas awan' } },
  { id: 'malam', name: 'MALAM', sub: { en: 'Full moon, lanterns', id: 'Bulan purnama, lampion' } },
];

// Rival kites. r = radius, blade = how far back from the kite its line still cuts.
export const FOES = {
  novice: { r: 26, hp: 1, pts: 100, coins: 1, blade: 110, life: 15, color: '#7ee36b', color2: '#2f9d3f', name: 'Jangkrik' },
  drifter: { r: 27, hp: 1, pts: 150, coins: 1, blade: 130, life: 15, color: '#5bc8ff', color2: '#1e6fbf', name: 'Gapangan' },
  hunter: { r: 28, hp: 1, pts: 250, coins: 2, blade: 210, life: 18, color: '#ff5f4d', color2: '#b0211c', name: 'Merah', sharp: true },
  gold: { r: 25, hp: 1, pts: 450, coins: 3, blade: 100, life: 12, color: '#ffd93d', color2: '#c98b0a', name: 'Emas' },
  twin: { r: 24, hp: 1, pts: 300, coins: 2, blade: 130, life: 16, color: '#c88bff', color2: '#7136c8', name: 'Kembar' },
  armor: { r: 30, hp: 2, pts: 400, coins: 2, blade: 150, life: 20, color: '#b9c2cc', color2: '#55606e', name: 'Baja' },
  boss: { r: 62, hp: 3, pts: 900, coins: 6, blade: 290, life: 30, color: '#ff8a3d', color2: '#a3230e', name: 'Naga', sharp: true },
};

// Your kites: unlock with coins. speed = how quickly the kite answers the finger, reach = blade length.
export const KITES = [
  { id: 'jangkrik', name: 'Jangkrik', price: 0, speed: 1.0, reach: 280, color: '#ffd23f', color2: '#d94f04', shape: 'diamond' },
  { id: 'gapangan', name: 'Gapangan', price: 150, speed: 0.95, reach: 330, color: '#7ee36b', color2: '#1f7a3d', shape: 'rect' },
  { id: 'bulan', name: 'Bulan', price: 350, speed: 1.1, reach: 280, color: '#ffe9a8', color2: '#e08a1e', shape: 'crescent' },
  { id: 'merpati', name: 'Merpati', price: 700, speed: 1.0, reach: 360, color: '#eaf6ff', color2: '#4a8fd6', shape: 'bird' },
  { id: 'kupu', name: 'Kupu-kupu', price: 1200, speed: 1.15, reach: 310, color: '#ff9ad5', color2: '#a52b8a', shape: 'butterfly' },
  { id: 'naga', name: 'Naga', price: 2000, speed: 1.05, reach: 400, color: '#ff7a5c', color2: '#8e1c1c', shape: 'dragon' },
  { id: 'garuda', name: 'Garuda', price: 3500, speed: 1.15, reach: 390, color: '#ffd166', color2: '#7a3d0a', shape: 'eagle' },
  { id: 'bintang', name: 'Bintang', price: 5000, speed: 1.25, reach: 430, color: '#9ef7ff', color2: '#2a4fb8', shape: 'star' },
];

export const DAILY_GOAL = 20;
export const DAILY_COINS = 60;

// A wave is a list of [kind, delaySeconds]. The wave ends when every kite in it is cut or flies off.
export function buildScript(placeIndex, lap) {
  const extra = (lap || 0) * 2;
  const pace = Math.min(1, (lap || 0));
  switch (placeIndex) {
    case 0:
      return [
        [['novice', 0], ['novice', 0.8]],
        [['novice', 0], ['novice', 0.6], ['drifter', 1.2]],
        [['drifter', 0], ['drifter', 0.7], ['novice', 1.4], ['novice', 1.9]],
        [['boss', 0.2, 2 + extra], ['novice', 1.2], ['drifter', 2.0]],
      ];
    case 1:
      return [
        [['drifter', 0], ['drifter', 0.7], ['novice', 1.4]],
        [['hunter', 0], ['novice', 0.6], ['drifter', 1.4]],
        [['boss', 0.2, 3 + extra], ['drifter', 2.4], ['novice', 3.1]],
      ];
    case 2:
      return [
        [['gold', 0], ['drifter', 0.8], ['drifter', 1.4]],
        [['hunter', 0], ['novice', 0.6], ['drifter', 1.4]],
        [['boss', 0.2, 4 + extra], ['hunter', 2.4], ['drifter', 3.0]],
      ];
    case 3:
      return [
        [['twin', 0], ['drifter', 0.8], ['hunter', 1.6]],
        [['twin', 0], ['twin', 0.9], ['novice', 1.7]],
        [['boss', 0.2, 5 + extra], ['twin', 2.2], ['hunter', 3.0]],
      ];
    case 4:
      return [
        [['armor', 0], ['drifter', 0.9], ['hunter', 1.8]],
        [['hunter', 0], ['gold', 0.7], ['twin', 1.4], ['drifter', 2.0]],
        [['drifter', 0], ['armor', 0.6], ['hunter', 1.5], ['drifter', 2.1]],
        [['boss', 0.2, 6 + extra], ['armor', 2.4], ['hunter', 3.1]],
      ];
    case 5:
      return [
        [['armor', 0], ['gold', 0.9], ['hunter', 1.7]],
        [['twin', 0], ['twin', 0.9], ['hunter', 2.0]],
        [['armor', 0], ['drifter', 0.7], ['gold', 1.4], ['hunter', 2.1]],
        [['boss', 0.2, 7 + extra], ['armor', 2.3], ['twin', 3.0], ['hunter', 3.8]],
      ];
    default:
      return [
        [['hunter', 0], ['hunter', 0.7], ['armor', 1.6]],
        [['gold', 0], ['gold', 0.8], ['twin', 1.7], ['armor', 2.3]],
        [['armor', 0], ['twin', 0.9], ['hunter', 1.7], ['gold', 2.4]],
        [['boss', 0.2, 9 + extra], ['hunter', 2.2], ['gold', 3.0], ['armor', 3.8]],
      ];
  }
}
