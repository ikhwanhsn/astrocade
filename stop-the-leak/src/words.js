// Every visible string, in English and Indonesian.
let lang = 'en';
try { lang = /^id/i.test(navigator.language || '') ? 'id' : 'en'; } catch (e) { lang = 'en'; }

const W = {
  en: {
    title1: 'STOP THE', title2: 'LEAK!',
    play: 'PLAY', playAgain: 'PLAY AGAIN', resume: 'RESUME', restart: 'RESTART', quit: 'MENU',
    share: 'SHARE', board: 'TOP SAVERS', tools: 'TOOLBOX', close: 'CLOSE', sound: 'SOUND', pause: 'PAUSE',
    best: 'BEST', litres: 'LITRES', reached: 'REACHED', next: 'NEXT', lit: 'L',
    saved: 'SAVED!', flooded: 'FLOODED!', burst: 'BURST!', newTool: 'NEW TOOL!', combo: 'COMBO',
    leakOfDay: 'LEAK OF THE DAY', times2: 'x2', startFrom: 'START AT', locked: 'LOCKED',
    at: 'AT', rank: 'RANK', you: 'YOU', holdHint: 'HOLD THE LEAKS!', tapIt: 'TAP IT!', tapSkip: 'tap to skip',
    vessel: 'VESSEL', runs: 'RUNS', litSaved: 'litres saved', toolFound: 'unlocked',
    shareTitle: 'Stop the Leak!', shareDesc: 'I plugged the leaks!',
    shareText: (s, v) => `I saved ${s} litres and reached ${v} in Stop the Leak! Can you beat me?`,
    toolHow: {
      wide: 'bigger seal reach', sticky: 'holds a half-made seal', combo: 'combos last longer',
      bucket: 'one more heart', hands: 'seals 15% faster',
    },
    toolName: { wide: 'Wide Thumb', sticky: 'Sticky Plug', combo: 'Golden Spanner', bucket: 'Spare Bucket', hands: 'Quick Hands' },
    vesselNames: null,
    boardEmpty: 'No scores yet. Be the first!',
  },
  id: {
    title1: 'STOP THE', title2: 'LEAK!',
    play: 'MAIN', playAgain: 'MAIN LAGI', resume: 'LANJUT', restart: 'ULANG', quit: 'MENU',
    share: 'BAGIKAN', board: 'JUARA', tools: 'PERKAKAS', close: 'TUTUP', sound: 'SUARA', pause: 'JEDA',
    best: 'TERBAIK', litres: 'LITER', reached: 'SAMPAI', next: 'LANJUT', lit: 'L',
    saved: 'AMAN!', flooded: 'BANJIR!', burst: 'JEBOL!', newTool: 'ALAT BARU!', combo: 'KOMBO',
    leakOfDay: 'BOCOR HARI INI', times2: 'x2', startFrom: 'MULAI DI', locked: 'TERKUNCI',
    at: 'DI', rank: 'PERINGKAT', you: 'KAMU', holdHint: 'TAHAN BOCORNYA!', tapIt: 'KETUK!', tapSkip: 'ketuk untuk lewat',
    vessel: 'WADAH', runs: 'KALI MAIN', litSaved: 'liter diselamatkan', toolFound: 'terbuka',
    shareTitle: 'Stop the Leak!', shareDesc: 'Aku menyumbat semua bocornya!',
    shareText: (s, v) => `Aku menyelamatkan ${s} liter dan sampai ke ${v} di Stop the Leak! Bisa kalahkan aku?`,
    toolHow: {
      wide: 'jangkauan sumbat lebih besar', sticky: 'tahan sumbatan setengah jadi', combo: 'kombo lebih lama',
      bucket: 'satu hati tambahan', hands: 'menyumbat 15% lebih cepat',
    },
    toolName: { wide: 'Ibu Jari Lebar', sticky: 'Sumbat Lengket', combo: 'Kunci Emas', bucket: 'Ember Cadangan', hands: 'Tangan Cepat' },
    vesselNames: null,
    boardEmpty: 'Belum ada skor. Jadilah yang pertama!',
  },
};

export function getLang() { return lang; }
export function setLang(l) { if (W[l]) lang = l; }
export function say(k, ...a) {
  const v = W[lang][k];
  if (v == null) return W.en[k] || k;
  return typeof v === 'function' ? v(...a) : v;
}
export function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
