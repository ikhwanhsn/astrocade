// Every word the player can read, in English and in Indonesian.
let lang = 'en';
try { lang = /^id/i.test(navigator.language || '') ? 'id' : 'en'; } catch (e) { lang = 'en'; }
if (document && document.documentElement) document.documentElement.lang = lang;
export function getLang() { return lang; }
export function setLang(l) { lang = l === 'id' ? 'id' : 'en'; }

const L = {
  en: {
    title: ['CHEW', 'QUIETLY!'],
    hold: 'HOLD TO CHEW',
    stop: 'STOP!',
    phew: 'PHEW!',
    close: 'CLOSE CALL!',
    gulp: 'GULP!',
    caught: 'CAUGHT!',
    detention: 'DETENTION!',
    play: 'PLAY',
    again: 'ONE MORE!',
    pause: 'PAUSED',
    resume: 'GO ON',
    menu: 'MENU',
    share: 'SHARE',
    board: 'TOP',
    sound: 'Sound',
    buzz: 'Vibrate',
    back: 'BACK',
    score: 'SCORE',
    best: 'BEST',
    newBest: 'NEW BEST!',
    snack: 'Snack',
    snackN: 'Snack %s',
    bestSnack: 'Best snack: %s',
    pick: 'PICK ONE!',
    daily: 'TODAY x2',
    dailyName: 'TODAY\'S DOUBLE: %s',
    tech: 'Technical Foxtrot',
    none: 'No scores yet',
    you: 'You',
    looks: 'LOOKS',
    locked: 'Eat %s snacks to unlock',
    nextLook: 'Next look in %s snacks',
    hint: 'Let go when the chalk stops!',
    hintIdle: 'Hold to chew. Let go before the teacher looks.',
    shareTitle: 'My lunch never ends!',
    shareDesc: 'Hold to chew in class. Let go when the chalk stops!',
    shareText: 'I ate a %s in class without getting caught!',
    shareSnack: 'I munched my way to snack %s in Chew Quietly!',
    caughtBy: 'spotted!',
    tapHint: 'TAP TO PLAY',
    choose: 'CHOOSE AN UPGRADE',
    over: 'spotted by %s',
    mega: 'MEGA LAP %s',
    lap: 'LAP %s',
    snackName: '%s',
    points: 'pts',
    upgrade: 'UPGRADE!',
    next: 'NEXT: %s',
    teacherTag: 'TEACHER',
  },
  id: {
    title: ['KUNYAH', 'PELAN-PELAN!'],
    hold: 'TAHAN UNTUK KUNYAH',
    stop: 'BERHENTI!',
    phew: 'FIUH!',
    close: 'HAMPIR KETAHUAN!',
    gulp: 'TELAN!',
    caught: 'KETANGKAPAN!',
    detention: 'HUKUMAN!',
    play: 'MAIN',
    again: 'LAGI!',
    pause: 'JEDA',
    resume: 'LANJUT',
    menu: 'MENU',
    share: 'BAGIKAN',
    board: 'TOP',
    sound: 'Suara',
    buzz: 'Getar',
    back: 'KEMBALI',
    score: 'SKOR',
    best: 'TERBAIK',
    newBest: 'REKOR BARU!',
    snack: 'Camilan',
    snackN: 'Camilan %s',
    bestSnack: 'Camilan terbaik: %s',
    pick: 'PILIH SATU!',
    daily: 'HARI INI x2',
    dailyName: 'DOBEL HARI INI: %s',
    tech: 'Foxtrot Teknis',
    none: 'Belum ada skor',
    you: 'Kamu',
    looks: 'TAMPILAN',
    locked: 'Makan %s camilan untuk membuka',
    nextLook: 'Tampilan baru dalam %s camilan',
    hint: 'Lepas saat suara kapur berhenti!',
    hintIdle: 'Tahan untuk kunyah. Lepas sebelum guru menoleh.',
    shareTitle: 'Makanku tak pernah habis!',
    shareDesc: 'Tahan untuk kunyah di kelas. Lepas saat kapur berhenti!',
    shareText: 'Aku makan %s di kelas tanpa ketahuan!',
    shareSnack: 'Aku berhasil sampai camilan %s di Kunyah Pelan-Pelan!',
    caughtBy: 'ketahuan!',
    tapHint: 'SENTUH UNTUK MAIN',
    choose: 'PILIH PENINGKATAN',
    over: 'ketahuan %s',
    mega: 'PUTARAN MEGA %s',
    lap: 'PUTARAN %s',
    snackName: '%s',
    points: 'poin',
    upgrade: 'PENINGKATAN!',
    next: 'BERIKUTNYA: %s',
    teacherTag: 'GURU',
  },
};

export function say(key, arg) {
  const t = L[lang] || L.en;
  let s = t[key] !== undefined ? t[key] : L.en[key];
  if (s === undefined) return key;
  if (arg !== undefined && String(s).indexOf('%s') >= 0) s = String(s).replace('%s', arg);
  if (Array.isArray(s) && arg !== undefined) s = s.join(' ');
  return s;
}
export function sayPair(key) {
  const t = L[lang] || L.en;
  return t[key] !== undefined ? t[key] : L.en[key];
}
export function fill(template, arg) { return String(template).indexOf('%s') >= 0 ? String(template).replace('%s', arg) : template; }
