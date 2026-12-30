// Both languages. The device language picks Indonesian; everything else is English.
const STR = {
  en: {
    play: 'PLAY', again: 'AGAIN!', next: 'NEXT', back: 'BACK', close: 'CLOSE',
    stores: 'STORES', trolleys: 'TROLLEYS', board: 'TOP SCORES', settings: 'SETTINGS', daily: 'DAILY DASH',
    sound: 'Sound', music: 'Music', buzz: 'Vibration',
    score: 'SCORE', best: 'BEST', streak: 'STREAK', starsTotal: 'STARS',
    cleared: 'KA-CHING!', tipped: 'TIPPED OVER!', listDone: 'TO THE CHECKOUT!', turbo: 'TURBO!',
    combo: 'COMBO', steer: 'Hold & drag to steer', go: 'Drag up to go', brake: 'Drag down to slow',
    upgrade: 'PICK AN UPGRADE', pick: 'PICK A TROLLEY', locked: 'Locked', unlock: 'Unlocks at {n} ★',
    nextStore: 'NEXT', retry: 'AGAIN!', home: 'MENU', share: 'SHARE', sharing: 'SHARE THIS!',
    shareTitle: 'I tipped a trolley over in {s}!', shareDesc: 'One-thumb shopping trolley drifting. How far can you get?', shareText: 'My streak: {n} points!',
    dailyDone: 'Today\'s dash done', dailyStreak: 'Daily best', newBest: 'NEW BEST!',
    storeWord: 'STORE', listWord: 'LIST', clean3: 'Clean run', clean2: 'Under par',
    starsLeft: '{n} ★ to next trolley', allTrolleys: 'Every trolley unlocked!',
    by: 'Best run', noScores: 'No scores yet. Be the first!', you: 'You', rank: 'RANK',
    startStore: 'START HERE', current: 'IN USE', wear: 'USE', tapOpen: 'TAP TO OPEN',
    pause: 'PAUSED', resume: 'RESUME', quality: 'Graphics',
    tipShare: 'SHARE THIS FLIP', tippedBy: 'Tipped on aisle {n}',
  },
  id: {
    play: 'MAIN', again: 'LAGI!', next: 'LANJUT', back: 'KEMBALI', close: 'TUTUP',
    stores: 'TOKO', trolleys: 'TROLI', board: 'SKOR TERATAS', settings: 'PENGATURAN', daily: 'TANTA TANTANGAN',
    sound: 'Suara', music: 'Musik', buzz: 'Getar',
    score: 'SKOR', best: 'TERBAIK', streak: 'RENTETAN', starsTotal: 'BINTANG',
    cleared: 'KA-CHING!', tipped: 'TERGULING!', listDone: 'KE KASIR!', turbo: 'TURBO!',
    combo: 'KOMBO', steer: 'Tahan & geser untuk belok', go: 'Geser ke atas untuk ngebut', brake: 'Geser ke bawah untuk pelan',
    upgrade: 'PILIH UPGRADE', pick: 'PILIH TROLI', locked: 'Terkunci', unlock: 'Terbuka di {n} ★',
    nextStore: 'LANJUT', retry: 'LAGI!', home: 'MENU', share: 'BAGIKAN', sharing: 'BAGIKAN INI!',
    shareTitle: 'Troliku terguling di {s}!', shareDesc: 'Troli belanja nge-drift pakai satu jempol. Sampai mana kamu bisa?', shareText: 'Rentetanku: {n} poin!',
    dailyDone: 'Tantangan hari ini selesai', dailyStreak: 'Terbaik harian', newBest: 'REKOR BARU!',
    storeWord: 'TOKO', listWord: 'DAFTAR', clean3: 'Mulus', clean2: 'Di bawah par',
    starsLeft: '{n} ★ lagi ke troli berikutnya', allTrolleys: 'Semua troli terbuka!',
    by: 'Skor terbaik', noScores: 'Belum ada skor. Jadi yang pertama!', you: 'Kamu', rank: 'PERINGKAT',
    startStore: 'MULAI DI SINI', current: 'DIPAKAI', wear: 'PAKAI', tapOpen: 'KETUK UNTUK BUKA',
    pause: 'JEDA', resume: 'LANJUT', quality: 'Grafis',
    tipShare: 'BAGIKAN GULINGAN', tippedBy: 'Terguling di lorong {n}',
  },
};

let cur = 'en';
export function pickLang() {
  const l = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').toLowerCase();
  cur = l.indexOf('id') === 0 ? 'id' : 'en';
  document.documentElement.lang = cur;
  return cur;
}
export function lang() { return cur; }
export function say(key, vars) {
  let s = (STR[cur] && STR[cur][key]) || STR.en[key] || key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
export function storeName(def) { return cur === 'id' ? def.idn : def.en; }
export function itemName(item) { return cur === 'id' ? item.idn : item.en; }

export const UPGRADES = [
  { id: 'turn', en: 'Greased Caster', idn: 'Roda Licin', enD: 'Steer 12% sharper', idnD: 'Belok 12% lebih tajam' },
  { id: 'grip', en: 'Sticky Tyres', idn: 'Ban Lengket', enD: '15% more grip', idnD: 'Cengkeraman +15%' },
  { id: 'speed', en: 'Silly Fast', idn: 'Ngebut Banget', enD: '7% more speed', idnD: 'Kecepatan +7%' },
  { id: 'wobble', en: 'Steady Basket', idn: 'Keranjang Kokoh', enD: 'Take 15% less wobble', idnD: 'Goyangan -15%' },
  { id: 'magnet', en: 'Long Arms', idn: 'Tangan Panjang', enD: 'Grab things from further', idnD: 'Jangkauan ambil +' },
  { id: 'combo', en: 'Lucky Clip', idn: 'Klip Hoki', enD: 'Combos last longer', idnD: 'Kombo lebih lama' },
  { id: 'turbo', en: 'Fizzy Boosts', idn: 'Turbo Bersoda', enD: 'Turbo lasts longer', idnD: 'Turbo lebih lama' },
];
export function upgName(u) { return cur === 'id' ? u.idn : u.en; }
export function upgDesc(u) { return cur === 'id' ? u.idnD : u.enD; }
export function comma(n) {
  const s = String(Math.round(n));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
