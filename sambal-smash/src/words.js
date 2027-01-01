// Text in English and Indonesian. Indonesian is used when the device language is Indonesian,
// or when the player picks it with the in-game toggle.
const STR = {
  en: {
    pedas: 'PEDAS',
    serve: 'SERVE!',
    texture: 'TEXTURE',
    target: 'TARGET',
    kasar: 'CHUNKY', sedang: 'MEDIUM', halus: 'FINE',
    drag: 'Drag in the cobek!',
    drop: 'EXTRA INGREDIENT!',
    combo: 'COMBO',
    mantap: 'PERFECT!', enak: 'TASTY!', kurang: 'TOO CHUNKY!', lembek: 'TOO MUSHY!', telat: 'TOO SLOW!',
    over: 'TOO FAR!',
    warungClosed: 'WARUNG CLOSED!',
    best: 'BEST', score: 'SCORE', served: 'SERVED', place: 'PLACE',
    again: 'TAP TO OPEN AGAIN',
    startAt: 'Open at',
    share: 'SHARE',
    shared: 'SAMBAL SMASH!',
    shareSub: 'I just smashed sambal for',
    newRecipe: 'NEW RECIPE',
    opened: 'OPENED!',
    boss: 'BIG ORDER',
    daily: 'TODAY\'S ORDER',
    dailyDone: 'DONE! +150',
    dailyAsk: 'perfect serves',
    lap: 'LAP',
    tapServe: 'Tap SERVE when the needle is in the green!',
    edit: 'EDIT MODE - drag the cobek and the customer, changes are saved to the game',
    bossName: 'Juragan',
    go: 'GO!',
    sound: 'SOUND',
  },
  id: {
    pedas: 'PEDAS',
    serve: 'SAJIKAN!',
    texture: 'TEKSTUR',
    target: 'TARGET',
    kasar: 'KASAR', sedang: 'SEDANG', halus: 'HALUS',
    drag: 'Geser di cobek!',
    drop: 'BAHAN TAMBAHAN!',
    combo: 'KOMBO',
    mantap: 'MANTAP!', enak: 'ENAK!', kurang: 'KURANG HALUS!', lembek: 'KELAMBEKAN!', telat: 'KELAMAAN!',
    over: 'KELEWATAN!',
    warungClosed: 'WARUNG TUTUP!',
    best: 'TERBAIK', score: 'SKOR', served: 'DILAYANI', place: 'TEMPAT',
    again: 'KETUK UNTUK BUKA LAGI',
    startAt: 'Buka di',
    share: 'BAGIKAN',
    shared: 'SAMBAL SMASH!',
    shareSub: 'Aku baru saja mengulek sambal untuk',
    newRecipe: 'RESEP BARU',
    opened: 'BUKA!',
    boss: 'PESANAN JURAGAN',
    daily: 'PESANAN HARI INI',
    dailyDone: 'SELESAI! +150',
    dailyAsk: 'sajian mantap',
    lap: 'PUTARAN',
    tapServe: 'Tekan SAJIKAN saat jarum di zona hijau!',
    edit: 'MODE EDIT - geser cobek dan pelanggan, perubahan tersimpan ke game',
    bossName: 'Juragan',
    go: 'AYO!',
    sound: 'SUARA',
  },
};

export function initialLang() {
  try {
    const l = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return l.indexOf('id') === 0 ? 'id' : 'en';
  } catch (e) { return 'en'; }
}

export function W(lang, key) {
  const t = STR[lang] || STR.en;
  return t[key] !== undefined ? t[key] : (STR.en[key] !== undefined ? STR.en[key] : key);
}
