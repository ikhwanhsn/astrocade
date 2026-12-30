// Stages, wishes, scoring and the save. No drawing here.
import { makeWish, recipeColour, emptyRecipe, seedOf, matchOf } from './paint.js';

export const ALL_TUBES = ['red', 'yellow', 'blue', 'white', 'black', 'sparkle'];

export const STAGES = [
  { key: 'morning', place: 0, pose: 'stretch', name: { en: 'Morning Stretch', id: 'Peregangan Pagi' }, kinds: ['red', 'yellow', 'blue'], supply: 12, timer: 0 },
  { key: 'snowball', place: 1, pose: 'snowball', name: { en: 'Snowball Day', id: 'Hari Bola Salju' }, kinds: ['red', 'yellow', 'blue'], supply: 5, timer: 0, note: { en: 'Paint is limited now!', id: 'Cat sekarang terbatas!' } },
  { key: 'tea', place: 2, pose: 'tea', name: { en: 'Tea with Granny', id: 'Teh dengan Nenek' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 6, timer: 0, unlock: ['white', 'black'] },
  { key: 'disco', place: 3, pose: 'disco', name: { en: 'Disco Cave', id: 'Gua Disko' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 6, timer: 0, sparkle: true, unlock: ['sparkle'] },
  { key: 'rush', place: 4, pose: 'rush', name: { en: 'Rush Hour', id: 'Jam Sibuk' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 6, timer: 30, sparkle: true, note: { en: 'Quick! Beat the clock!', id: 'Cepat! Kejar waktu!' } },
  { key: 'surf', place: 5, pose: 'surf', name: { en: 'Surf\'s Up', id: 'Main Ombak' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 6, timer: 26, sparkle: true, deep: true, note: { en: 'Tricky deep colours!', id: 'Warna campuran rumit!' } },
  { key: 'space', place: 6, pose: 'space', name: { en: 'Space Yeti', id: 'Yeti Angkasa' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 6, timer: 0, sparkle: true, blind: true, note: { en: 'No match meter here — trust your eyes!', id: 'Tanpa meter — andalkan matamu!' } },
  { key: 'date', place: 7, pose: 'date', name: { en: 'Date Night', id: 'Kencan Malam' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 7, timer: 28, sparkle: true, note: { en: 'Make it special, on time!', id: 'Harus istimewa dan tepat waktu!' } },
  { key: 'star', place: 8, pose: 'star', name: { en: 'Superstar', id: 'Bintang Panggung' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 7, timer: 28, sparkle: true, deep: true, note: { en: 'Crowd favourite colours!', id: 'Warna favorit penonton!' } },
  { key: 'birthday', place: 9, pose: 'birthday', name: { en: 'Yeti\'s Birthday', id: 'Ulang Tahun Yeti' }, kinds: ['red', 'yellow', 'blue', 'white', 'black'], supply: 8, timer: 30, sparkle: true, deep: true, note: { en: 'The big party wish!', id: 'Wish pesta besar!' } },
];

export const WISHES_PER_STAGE = 3;

// The first two wishes are always the same so a newcomer meets orange and purple before anything can go wrong.
const FIXED = {
  '0-0': { recipe: { red: 0, yellow: 2, blue: 1, white: 0, black: 0 }, name: { en: 'Slime Green', id: 'Hijau Lendir' } },
  '0-1': { recipe: { red: 2, yellow: 1, blue: 0, white: 0, black: 0 }, name: { en: 'Tangy Tangerine', id: 'Jeruk Asam' } },
  '0-2': { recipe: { red: 1, yellow: 0, blue: 2, white: 0, black: 0 }, name: { en: 'Cosmic Grape', id: 'Anggur Kosmik' } },
};

export function stageFor(index) {
  if (index < STAGES.length) return { ...STAGES[index], index, lap: 0, endless: false };
  // Endless lap: every place and pose comes round again, a little faster.
  const lap = Math.floor((index - STAGES.length) / STAGES.length) + 1;
  const place = Math.floor(seedOf('end', index) % 10);
  const base = STAGES[(index - STAGES.length) % STAGES.length];
  return {
    ...base, index, key: base.key, place, lap, endless: true,
    name: { en: 'YetiStar Lap ' + lap, id: 'YetiStar Putaran ' + lap },
    supply: 7, timer: Math.max(22, 30 - lap * 2), sparkle: true, deep: true, blind: false,
    note: { en: 'Endless wishes — chase a high score!', id: 'Wish tanpa akhir — kejar skor tinggi!' },
  };
}

export function wishFor(stageIndex, wishIndex, opts = {}) {
  const stage = stageFor(stageIndex);
  const lap = stage.lap || 0;
  const lang = opts.lang || 'en';
  let wish;
  const fixed = (lap === 0 && !opts.daily) ? FIXED[stageIndex + '-' + wishIndex] : null;
  if (opts.daily) {
    const dk = opts.kinds && opts.kinds.length ? opts.kinds.slice() : ['red', 'yellow', 'blue'];
    wish = makeWish(seedOf('daily', opts.date), dk, { deep: dk.includes('white') && dk.includes('black') });
  } else if (fixed) {
    const rgb = recipeColour(fixed.recipe);
    const paints = Object.keys(fixed.recipe).filter((k) => fixed.recipe[k] > 0);
    const units = paints.reduce((a, k) => a + fixed.recipe[k], 0);
    wish = { recipe: Object.assign({}, fixed.recipe), rgb, name: fixed.name[lang] || fixed.name.en, paints, units };
  } else {
    const kinds = stage.kinds.slice();
    if (stage.sparkle && !kinds.includes('white')) kinds.push('white', 'black');
    const o = { deep: !!stage.deep || wishIndex === WISHES_PER_STAGE - 1 };
    wish = makeWish(seedOf('w', stageIndex, wishIndex, opts.salt || 0), kinds, o);
  }
  const full = Object.assign({}, wish);
  full.sparkle = !!(stage.sparkle && (opts.daily || wishIndex >= 1));
  full.kinds = (opts.daily && opts.kinds && opts.kinds.length ? opts.kinds : stage.kinds).slice();
  full.supply = stage.supply;
  full.timer = stage.timer || 0;
  full.blind = !!stage.blind;
  full.stage = stage;
  full.wishIndex = wishIndex;
  full.daily = !!opts.daily;
  return full;
}

export function starsFor(match, hintUsed) {
  let s = match >= 0.945 ? 3 : match >= 0.87 ? 2 : match >= 0.74 ? 1 : 0;
  if (hintUsed && s > 2) s = 2;
  return s;
}

export function pointsFor(match, stars, streak, daily) {
  if (stars <= 0) return 0;
  const base = Math.round(match * 1000);
  const mult = 1 + Math.min(5, streak) * 0.15;
  return Math.round(base * mult * (daily ? 3 : 1));
}

export function dayString(d) {
  const dt = d || new Date();
  const y = dt.getFullYear(), m = ('0' + (dt.getMonth() + 1)).slice(-2), dd = ('0' + dt.getDate()).slice(-2);
  return y + '-' + m + '-' + dd;
}

export function defaultSave() {
  return { v: 1, stage: 0, wish: 0, score: 0, best: 0, streak: 0, album: [], dailyDate: '', dailyDone: false, sound: true, music: true, lang: 'auto', plays: 0 };
}

export function cleanSave(s) {
  const base = defaultSave();
  if (!s || typeof s !== 'object') return base;
  const out = Object.assign(base, s);
  out.stage = Math.max(0, Math.min(200, Number(out.stage) || 0));
  out.wish = Math.max(0, Math.min(WISHES_PER_STAGE - 1, Number(out.wish) || 0));
  out.score = Math.max(0, Math.floor(Number(out.score) || 0));
  out.best = Math.max(0, Number(out.best) || 0);
  out.streak = Math.max(0, Math.min(20, Number(out.streak) || 0));
  out.album = Array.isArray(out.album) ? out.album.filter((a) => a && Array.isArray(a.rgb)).slice(0, 12) : [];
  out.lang = ['auto', 'en', 'id'].includes(out.lang) ? out.lang : 'auto';
  return out;
}

export { matchOf };
