// All player-facing text, English by default and Indonesian when the device is set to it.

export const TEXT = {
  en: {
    title: 'KITE CUTTER!',
    titleSub: 'Adu Layangan',
    dragFly: 'Drag to fly',
    cutThem: 'Cut their string!',
    cut: 'CUT!',
    caught: 'GOT IT!',
    ouch: 'SNAP!',
    combo: 'COMBO',
    newFoe: 'NEW KITE!',
    clear: 'CLEARED!',
    gameOver: 'GAME OVER',
    score: 'SCORE',
    best: 'BEST',
    newBest: 'NEW BEST!',
    cutCount: 'kites cut',
    coins: 'coins',
    playAgain: 'PLAY AGAIN',
    kites: 'MY KITES',
    share: 'SHARE',
    next: 'Next',
    owned: 'ON',
    use: 'USE',
    buy: 'GET',
    locked: 'Locked',
    daily: 'Today: cut {n} kites',
    dailyDone: 'Today: done! Bonus claimed',
    pause: 'PAUSED',
    resume: 'RESUME',
    sound: 'SOUND',
    lang: 'LANGUAGE',
    langName: 'English',
    close: 'CLOSE',
    shareMsg: 'I cut {n} kites in Kite Cutter!',
    shareDesc: 'Fly a kampung kite, slice the rivals!',
    tapStart: 'TAP TO FLY',
    newKiteGot: 'NEW KITE UNLOCKED',
    placeDone: 'PLACE CLEARED',
    lap: 'LAP',
    rank: 'RANK',
    bestAt: 'Best place',
  },
  id: {
    title: 'ADU LAYANGAN!',
    titleSub: 'Kite Cutter',
    dragFly: 'Geser untuk terbang',
    cutThem: 'Potong talinya!',
    cut: 'POTONG!',
    caught: 'SEROBOT!',
    ouch: 'PUTUS!',
    combo: 'KOMBO',
    newFoe: 'LAYANGAN BARU!',
    clear: 'BERES!',
    gameOver: 'SELESAI',
    score: 'SKOR',
    best: 'TERBAIK',
    newBest: 'REKOR BARU!',
    cutCount: 'layangan dipotong',
    coins: 'koin',
    playAgain: 'MAIN LAGI',
    kites: 'LAYANGANKU',
    share: 'BAGIKAN',
    next: 'Berikutnya',
    owned: 'DIPAKAI',
    use: 'PAKAI',
    buy: 'AMBIL',
    locked: 'Terkunci',
    daily: 'Hari ini: potong {n} layangan',
    dailyDone: 'Hari ini: selesai! Bonus diambil',
    pause: 'JEDA',
    resume: 'LANJUT',
    sound: 'SUARA',
    lang: 'BAHASA',
    langName: 'Indonesia',
    close: 'TUTUP',
    shareMsg: 'Aku potong {n} layangan di Adu Layangan!',
    shareDesc: 'Terbangkan layangan kampung, potong lawannya!',
    tapStart: 'SENTUH UNTUK TERBANG',
    newKiteGot: 'LAYANGAN BARU TERBUKA',
    placeDone: 'TEMPAT SELESAI',
    lap: 'PUTARAN',
    rank: 'PERINGKAT',
    bestAt: 'Tempat terbaik',
  },
};

export function detectLang() {
  try {
    const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    if (String(l).toLowerCase().indexOf('id') === 0) return 'id';
  } catch (e) {}
  return 'en';
}

export function t(lang, key, vars) {
  const pack = TEXT[lang] || TEXT.en;
  let s = pack[key] !== undefined ? pack[key] : TEXT.en[key];
  if (s === undefined) s = key;
  if (vars) {
    for (const k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
  }
  return s;
}
