// Vessels, leak kinds and tool data for Stop the Leak!

export const KINDS = {
  drip: { key: 'drip', need: 0.30, press: 1.5, r: 26, litres: 30, plugs: 1, name: 'drip' },
  spray: { key: 'spray', need: 0.52, press: 3.1, r: 34, litres: 55, plugs: 1, name: 'spray' },
  geyser: { key: 'geyser', need: 1.10, press: 6.2, r: 48, litres: 110, plugs: 1, name: 'geyser' },
  crawl: { key: 'crawl', need: 0.44, press: 2.8, r: 30, litres: 70, plugs: 1, name: 'crawler' },
  spitter: { key: 'spitter', need: 0.58, press: 2.5, r: 36, litres: 90, plugs: 1, name: 'spitter' },
  crack: { key: 'crack', need: 0.5, press: 2.8, r: 46, litres: 160, plugs: 3, name: 'crack' },
  gate: { key: 'gate', need: 0.85, press: 5.0, r: 76, litres: 600, plugs: 3, name: 'floodgate' },
};

// zone = where leaks may appear on the 720x1280 canvas (inside the vessel's body)
export const VESSELS = [
  {
    key: 'can', art: 'can', en: 'WATERING CAN', id: 'GEMBOK',
    zone: { x0: 190, y0: 470, x1: 560, y1: 800 },
    acts: [
      { kinds: ['drip', 'drip'], conc: 1, gap: 0.45 },
      { kinds: ['drip', 'spray', 'drip'], conc: 1, gap: 0.45 },
      { kinds: ['spray', 'spray', 'drip'], conc: 2, gap: 0.45 },
    ],
  },
  {
    key: 'tub', art: 'tub', en: 'BATHTUB', id: 'BAK MANDI',
    zone: { x0: 130, y0: 560, x1: 590, y1: 880 },
    acts: [
      { kinds: ['spray', 'spray'], conc: 1, gap: 0.45 },
      { kinds: ['spray', 'drip', 'spray'], conc: 2, gap: 0.45 },
      { kinds: ['spray', 'spray', 'spray'], conc: 2, gap: 0.45 },
    ],
  },
  {
    key: 'sink', art: 'sink', en: 'KITCHEN SINK', id: 'CUCI PIRING',
    zone: { x0: 150, y0: 560, x1: 570, y1: 800 },
    acts: [
      { kinds: ['geyser', 'spray'], conc: 1, gap: 0.50 },
      { kinds: ['geyser', 'geyser', 'spray'], conc: 2, gap: 0.50 },
      { kinds: ['geyser', 'spray', 'spray'], conc: 2, gap: 0.50 },
    ],
  },
  {
    key: 'float', art: 'float', en: 'POOL FLOAT', id: 'PELAMPUNG',
    zone: { x0: 160, y0: 430, x1: 560, y1: 900 },
    acts: [
      { kinds: ['crawl', 'crawl'], conc: 1, gap: 0.50 },
      { kinds: ['crawl', 'spray', 'crawl'], conc: 2, gap: 0.50 },
      { kinds: ['crawl', 'geyser', 'crawl', 'spray'], conc: 2, gap: 0.50 },
    ],
  },
  {
    key: 'boat', art: 'boat', en: 'TIN BOAT', id: 'PERAHU KALENG',
    zone: { x0: 150, y0: 660, x1: 570, y1: 860 },
    acts: [
      { kinds: ['crack', 'drip'], conc: 1, gap: 0.50 },
      { kinds: ['spray', 'crack', 'spray'], conc: 2, gap: 0.50 },
      { kinds: ['crack', 'crack', 'spray'], conc: 2, gap: 0.50 },
    ],
  },
  {
    key: 'tank', art: 'tank', en: 'FISH TANK', id: 'AKUARIUM',
    zone: { x0: 130, y0: 500, x1: 590, y1: 840 },
    acts: [
      { kinds: ['spitter', 'spray'], conc: 1, gap: 0.50 },
      { kinds: ['spitter', 'spitter', 'spray'], conc: 2, gap: 0.50 },
      { kinds: ['spitter', 'geyser', 'spray', 'drip'], conc: 2, gap: 0.50 },
    ],
  },
  {
    key: 'tower', art: 'tower', en: 'WATER TOWER', id: 'MENARA AIR',
    zone: { x0: 180, y0: 330, x1: 540, y1: 690 },
    acts: [
      { kinds: ['geyser', 'drip'], conc: 1, gap: 0.50 },
      { kinds: ['crack', 'geyser', 'spray'], conc: 2, gap: 0.55 },
      { kinds: ['geyser', 'geyser', 'crack'], conc: 2, gap: 0.60 },
    ],
  },
  {
    key: 'sub', art: 'sub', en: 'SUBMARINE', id: 'KAPAL SELAM',
    zone: { x0: 110, y0: 520, x1: 610, y1: 760 },
    acts: [
      { kinds: ['crawl', 'spray', 'crawl', 'drip'], conc: 2, gap: 0.45 },
      { kinds: ['geyser', 'spitter', 'spray'], conc: 2, gap: 0.60 },
      { kinds: ['crack', 'crawl', 'geyser'], conc: 2, gap: 0.70 },
    ],
  },
  {
    key: 'whale', art: 'whale', en: 'MEGA WHALE', id: 'IKAN PAUS RAKSASA',
    zone: { x0: 130, y0: 520, x1: 590, y1: 850 },
    acts: [
      { kinds: ['spitter', 'spitter', 'crawl'], conc: 2, gap: 0.50 },
      { kinds: ['geyser', 'geyser', 'crawl'], conc: 2, gap: 0.60 },
      { kinds: ['crack', 'spitter', 'geyser', 'spray'], conc: 3, gap: 0.60 },
    ],
  },
  {
    key: 'dam', art: 'dam', en: 'GIANT DAM', id: 'BENDUNGAN',
    zone: { x0: 140, y0: 360, x1: 580, y1: 800 },
    acts: [
      { kinds: ['geyser', 'spray', 'geyser'], conc: 2, gap: 0.50 },
      { kinds: ['crack', 'crack', 'geyser'], conc: 2, gap: 0.70 },
      { kinds: ['gate', 'spray', 'spray'], conc: 2, gap: 1.10 },
    ],
  },
  {
    key: 'station', art: 'station', en: 'SPACE STATION', id: 'STASIUN ANTARIKSA',
    zone: { x0: 150, y0: 470, x1: 570, y1: 800 },
    acts: [
      { kinds: ['crawl', 'spray', 'crawl', 'spray'], conc: 2, gap: 0.50 },
      { kinds: ['crack', 'geyser', 'spitter'], conc: 2, gap: 0.65 },
      { kinds: ['gate', 'geyser', 'spray'], conc: 3, gap: 1.00 },
    ],
  },
];

export const TOOLS = [
  { key: 'wide', at: 2, icon: 'hand', en: 'Wide Thumb', id: 'Ibu Jari Lebar', how: '+22% seal reach' },
  { key: 'sticky', at: 4, icon: 'plug', en: 'Sticky Plug', id: 'Sumbat Lengket', how: 'holds a half-made seal' },
  { key: 'combo', at: 6, icon: 'star', en: 'Golden Spanner', id: 'Kunci Emas', how: 'combo waits longer' },
  { key: 'bucket', at: 8, icon: 'bucket', en: 'Spare Bucket', id: 'Ember Cadangan', how: '+1 heart' },
  { key: 'hands', at: 10, icon: 'bolt', en: 'Quick Hands', id: 'Tangan Cepat', how: 'seals 15% faster' },
];

export const HEART_MAX = 3;
export const GAP_DEFAULT = { conc: 1, gap: 0.5 };

export function vesselAt(i) {
  const n = VESSELS.length;
  const lap = Math.floor(i / n);
  const v = VESSELS[((i % n) + n) % n];
  return { v, lap, index: i };
}

export function vesselLabel(i, lang) {
  const { v, lap } = vesselAt(i);
  const nm = lang === 'id' ? v.id : v.en;
  return lap > 0 ? nm + ' ' + (lap + 1) + 'x' : nm;
}
