// Every word in the game, in English and Indonesian.
const ID = /^(id|in)\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '');
const WORDS = {
  stir: ['Stir!', 'Aduk!'], out: ['Golden? Push it out!', 'Sudah emas? Dorong keluar!'], rub: ['RUB IT!', 'GOSOK!'], brown: ['Too brown!', 'Kelamaan!'], burnt: ['Burnt!', 'Gosong!'], alarm: ['TOO MUCH SMOKE!', 'KEBANYAKAN ASAP!'],
  chilli: ['CHILLI!', 'CABAI!'], cob: ['POPCORN!', 'POPCORN!'], gold: ['GOLDEN CRACKER!', 'KERUPUK EMAS!'], ice: ["ICE? DON'T TOUCH!", 'ES! JANGAN DISENTUH!'], dough: ['POKE THE DOUGH!', 'TUSUK ADONANNYA!'], bang: ['FIRECRACKER! PUSH IT OUT!', 'PETASAN! DORONG KELUAR!'], whisk: ['WHIRLPOOL!', 'PUSARAN!'], cheese: ['CHEESE! 3x COINS!', 'KEJU! KOIN 3x!'], egg: ['TAP TAP... AN EGG?', 'KETUK KETUK... TELUR?'], hatch: ['DINO!', 'DINO!'], mirror: ['DOUBLE!', 'JADI DUA!'], hole: ['BLACK HOLE!', 'LUBANG HITAM!'],
  splash: ['SPLASH!', 'BYURR!'], boom: ['BOOM!', 'DUAR!'], wow: ['WOW!', 'WOW!'], crispy: ['CRISPY!', 'RENYAH!'], perfect: ['CRUNCH!', 'KRIUK!'],
  tower: ['Your tower', 'Menaramu'], next: ['Next', 'Berikutnya'], fry: ['FRY!', 'GORENG!'], ladle: ['Big skimmer', 'Serok besar'], pour: ['More snacks', 'Lebih banyak'], spice: ['More coins', 'Lebih laku'], max: ['MAX', 'MAKS'],
  tips: ['Tips from last time', 'Tip dari kemarin'], all: ['YOU FRIED EVERYTHING!', 'SEMUA SUDAH DIGORENG!'], again: ['Second helpings: 10x taller!', 'Tambah lagi: 10x lebih tinggi!'],
  paused: ['Paused', 'Jeda'], go: ['Keep frying', 'Lanjut goreng'], board: ['Tallest towers', 'Menara tertinggi'], none: ['No towers yet', 'Belum ada menara'], back: ['Back', 'Kembali'], sound: ['Sound', 'Suara'], music: ['Music', 'Musik'], buzz: ['Vibration', 'Getar'], share: ['Share', 'Bagikan'], wait: ['Loading', 'Memuat'],
  brag: ['I fried a {g}!', 'Aku menggoreng {g}!'], bragTower: ['My tower is {h} tall', 'Menaraku setinggi {h}'], shareText: ['What would you fry first?', 'Kamu mau goreng apa dulu?'],
  duck: ['rubber duck', 'bebek karet'], flipflop: ['pair of flip-flops', 'sandal jepit'], clock: ['alarm clock', 'jam weker'], ukulele: ['ukulele', 'ukulele'], toilet: ['toilet', 'toilet'], sofa: ['sofa', 'sofa'], piano: ['piano', 'piano'], car: ['car', 'mobil'], bus: ['bus', 'bus'], house: ['house', 'rumah'], castle: ['castle', 'istana'], volcano: ['volcano', 'gunung api'], ship: ['pirate ship', 'kapal bajak laut'], ufo: ['UFO', 'UFO'], planet: ['planet', 'planet'],
};
export const say = (k, more = {}) => { let s = (WORDS[k] || [k, k])[ID ? 1 : 0]; for (const m in more) s = s.replace('{' + m + '}', more[m]); return s; };
export const comma = (n) => { const l = ID ? [' rb', ' jt', ' M', ' T'] : ['K', 'M', 'B', 'T']; if (n < 10000) return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ID ? '.' : ','); let i = -1; while (n >= 1000 && i < 3) { n /= 1000; i++; } const s = n >= 100 ? String(Math.floor(n)) : String(Math.floor(n * 10) / 10); return (ID ? s.replace('.', ',') : s) + l[i]; };
export const metres = (h) => (h < 10000 ? comma(h) + ' m' : comma(h / 1000) + ' km');
export const lang = ID ? 'id' : 'en';
