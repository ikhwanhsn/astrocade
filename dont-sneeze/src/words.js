// Everything the game says, in English and Indonesian. Indonesian when the device is set to it.
const ID = /^(id|in|ms|jv|su)\b/i.test((typeof navigator !== 'undefined' && (navigator.language || '')) || '');
export const lang = ID ? 'id' : 'en';
const T = {
  hold: ['Hold…', 'Tahan…'], let: ['LET GO!', 'LEPAS!'], aim: ['Drag to aim', 'Geser untuk mengarahkan'], start: ['Hold to breathe in', 'Tahan, tarik napas'],
  achoo: ['ACHOO!', 'HACHIII!'], tiny: ['tchi', 'tsi'], perfect: ['PERFECT ×2', 'PAS ×2'], wild: ['OOPS!', 'KEBABLASAN!'], bless: ['BLESS YOU!', 'SEHAT SELALU!'],
  mega: ['PEPPER!', 'MERICA!'], fire: ['CHILI!', 'CABAI!'], ice: ['BRAIN FREEZE!', 'BEKU!'], bubble: ['BUBBLEGUM!', 'PERMEN KARET!'], chain: ['CHAIN', 'BERUNTUN'], caught: ['Wipe!', 'Dilap!'], bonk: ['BONK!', 'GUBRAK!'], strike: ['STRIKE!', 'KENA SEMUA!'], launch: ['LIFT-OFF!', 'MELUNCUR!'], more: ['{n} more!', '{n} lagi!'],
  lap1: ['NOW IT’S CATCHING!', 'SEKARANG MENULAR!'], lap2: ['LIGHT-HEADED!', 'KEPALA RINGAN!'], lap3: ['CATCHING AND LIGHT!', 'MENULAR DAN RINGAN!'],
  paper: ['THE DAILY SNIFFLE', 'HARIAN PILEK'], damage: ['Damage', 'Kerugian'], record: ['New record!', 'Rekor baru!'], best: ['Best', 'Rekor'], longest: ['Longest chain', 'Beruntun'], next: ['Next', 'Lanjut'], again: ['Again!', 'Lagi!'], nose: ['New nose', 'Hidung baru'], today: ['Double today', 'Hari ini dobel'],
  lost: ['SNEEZER WIPED OUT', 'TUKANG BERSIN DIBUNGKUS TISU'], paused: ['Paused', 'Jeda'], settings: ['Settings', 'Setelan'], go: ['Go on', 'Lanjut'], ok: ['Done', 'Selesai'], over: ['Start this place again', 'Ulangi tempat ini'], board: ['Most damage', 'Paling merusak'], none: ['Nobody yet', 'Belum ada'], rank: ['World rank', 'Peringkat'], noses: ['Noses', 'Hidung'], places: ['Places', 'Tempat'], total: ['All damage', 'Total kerugian'],
  catch: ['Catch one', 'Tertular apa?'], fresh: ['NEW', 'BARU'], worse: ['Even worse!', 'Makin parah!'], hic: ['HIC!', 'HIK!'], toot: ['TOOT!', 'BRUUT!'], slip: ['SLIP!', 'PELESET!'],
  encore: ['ENCORE!', 'TAMBAH LAGI!'], take: ['TAKE', 'AMBIL'], leave: ['LEAVE', 'PULANG'], greed: ['Take it before they get you!', 'Ambil sebelum tertangkap!'], greedy: ['GOT GREEDY, GOT WIPED OUT', 'SERAKAH, AKHIRNYA DIBUNGKUS'], dropped: ['Lost', 'Hilang'],
  share: ['I sneezed. {m} gone.', 'Aku bersin. {m} lenyap.'], shareText: ['Hold it in. Then don’t.', 'Tahan. Lalu jangan.'], beds: ['Now everyone is watching you', 'Sekarang semua mengawasimu'],
};
export const say = (k, o = {}) => T[k][ID ? 1 : 0].replace(/\{(\w)\}/g, (_, x) => o[x]);
const PLACES = {
  cards: ['House of cards', 'Rumah kartu', 'HOUSE OF CARDS SNEEZED DOWN', 'RUMAH KARTU AMBRUK KENA BERSIN'], china: ['China shop', 'Toko keramik', 'NOT ONE PLATE LEFT IN CHINA SHOP', 'TOKO KERAMIK TINGGAL SERPIHAN'], domino: ['Domino record', 'Rekor domino', 'WORLD RECORD FALLS TOO EARLY', 'REKOR DOMINO ROBOH KECEPATAN'], wedding: ['Wedding', 'Pernikahan', 'BRIDE WEARS THE CAKE', 'PENGANTIN MANDI KUE'], library: ['Library', 'Perpustakaan', 'LOUDEST “SHHH” IN HISTORY', '“SSST” PALING KERAS SEDUNIA'],
  market: ['Night market', 'Pasar malam', 'NIGHT MARKET CLOSES VERY EARLY', 'PASAR MALAM BUBAR SEKETIKA'], museum: ['Museum', 'Museum', 'DINOSAUR EXTINCT AGAIN', 'DINOSAURUS PUNAH LAGI'], concert: ['Concert', 'Konser', 'ONE NOSE PLAYS EVERY INSTRUMENT', 'SATU HIDUNG MAINKAN SEMUA ALAT'], office: ['Office', 'Kantor', 'WHOLE OFFICE OFF SICK', 'SEKANTOR IZIN SAKIT'], factory: ['Tissue factory', 'Pabrik tisu', 'NO TISSUES LEFT ANYWHERE', 'TISU LANGKA DI MANA-MANA'], moon: ['The Moon', 'Bulan', '“ACHOO” HEARD FROM SPACE', 'BERSIN DARI BULAN TERDENGAR DI BUMI'], rocket: ['Rocket base', 'Pangkalan roket', 'ROCKET LAUNCHED BY A NOSE', 'ROKET MELUNCUR GARA-GARA HIDUNG'],
};
export const place = (id) => PLACES[id][ID ? 1 : 0];
export const headline = (id) => PLACES[id][ID ? 3 : 2];
const NOSES = { red: ['Sniffles', 'Pilek'], berry: ['Strawberry', 'Stroberi'], carrot: ['Carrot', 'Wortel'], clown: ['Honk', 'Badut'], long: ['Whopper', 'Mancung'], bulb: ['Bright idea', 'Lampu'], horn: ['Fanfare', 'Terompet'], gold: ['Solid gold', 'Emas'] };
export const nose = (id) => NOSES[id][ID ? 1 : 0];
const SYMPTOMS = {
  double: ['Double sneeze', 'Bersin dobel', 'One more blast', 'Meledak lagi'], toot: ['Toot', 'Kentut', 'Blasts behind too', 'Belakang ikut meledak'], rubber: ['Rubber bones', 'Tulang karet', 'Bounces off walls', 'Mantul di tembok'], lungs: ['Giant lungs', 'Paru raksasa', 'Reaches further', 'Jangkauan lebih jauh'], germs: ['Super germs', 'Super kuman', 'They sneeze too', 'Orang ikut bersin'], soup: ['Hot soup', 'Sup hangat', 'One more heart', 'Tambah satu hati'],
  hiccup: ['Hiccups', 'Cegukan', 'Little blasts nonstop', 'Ledakan kecil terus'], slime: ['Runny nose', 'Ingus licin', 'Chasers slip over', 'Pengejar terpeleset'], fever: ['Fever', 'Demam', 'Fire sneezes', 'Bersin api'], bubbles: ['Snot bubbles', 'Ingus balon', 'Things float away', 'Barang melayang'], shivers: ['Shivers', 'Menggigil', 'Freezes people', 'Orang membeku'],
};
export const symptom = (id) => SYMPTOMS[id][ID ? 1 : 0];
export const does = (id) => SYMPTOMS[id][ID ? 3 : 2];
const cut = (v) => (v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10).toString().replace('.', ID ? ',' : '.');
export const comma = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ID ? '.' : ',');
export const money = (n) => '$' + (n >= 1e9 ? cut(n / 1e9) + (ID ? ' M' : 'B') : n >= 1e6 ? cut(n / 1e6) + (ID ? ' jt' : 'M') : comma(n));
export const page = () => { document.documentElement.lang = lang; };
