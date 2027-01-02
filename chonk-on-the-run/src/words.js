// Everything the game says, in English and Indonesian. Indonesian when the device is set to it.
const ID = /^(id|in|ms|jv|su)\b/i.test((typeof navigator !== 'undefined' && (navigator.language || '')) || '');
export const lang = ID ? 'id' : 'en';
const T = {
  hold: ['Hold and drag to run', 'Tahan dan geser untuk lari'], leap: ['Let go<br>to leap!', 'Lepas<br>untuk lompat!'], eat: ['Eat to grow!', 'Makan biar besar!'], edible: ['Now you can<br>eat bigger things!', 'Sekarang bisa<br>makan yang lebih besar!'],
  zoom: ['ZOOMIES!', 'NGAMUK!'], calm: ['', ''], burp: ['BUUURP!', 'EEEGH!'], moon: ['Eat the moon!', 'Makan bulannya!'], ate: ['YOU ATE<br>THE MOON!', 'BULANNYA<br>HABIS!'],
  goesOn: ['Space goes on — faster every round!', 'Angkasa lanjut — makin cepat tiap putaran!'], round: ['SPACE ×{n}!', 'ANGKASA ×{n}!'], faster: ['faster every round!', 'makin cepat tiap putaran!'],
  box: ['Hidden!', 'Ngumpet!'], cuke: ['CUCUMBER!', 'TIMUN!'], milk: ['Milk magnet!', 'Magnet susu!'], heart: ['+1 life', '+1 nyawa'], close: ['Missed!', 'Meleset!'], bonk: ['BONK!', 'GUBRAK!'], crash: ['CRASH!', 'NABRAK!'],
  wanted: ['WANTED', 'DICARI'], for: ['For eating', 'Karena makan'], best: ['New record!', 'Rekor baru!'], togo: ['Best', 'Rekor'], again: ['Again!', 'Lagi!'], from: ['Start at', 'Mulai dari'], next: ['Next', 'Lanjut'], fresh: ['New cat!', 'Kucing baru!'], more: ['more bites', 'gigitan lagi'], today: ['Today', 'Hari ini'], done: ['Done!', 'Beres!'], reward: ['Reward: 1 sandal', 'Hadiah: 1 sandal jepit'],
  paused: ['Paused', 'Jeda'], settings: ['Settings', 'Setelan'], go: ['Go on', 'Lanjut'], ok: ['Done', 'Selesai'], over: ['Start over', 'Ulang dari awal'], board: ['Biggest cats', 'Kucing terbesar'], none: ['No cats yet', 'Belum ada kucing'], rank: ['World rank', 'Peringkat'], cats: ['Cats', 'Kucing'],
  orderdone: ['ORDER DONE!', 'PESANAN BERES!'], bites: ['bites', 'gigitan'], record: ['Best', 'Terbaik'],
  share: ['My cat grew to {w}. Can yours?', 'Kucingku jadi {w}. Kucingmu?'], shareText: ['Steal dinner, dodge Grandma, eat the moon.', 'Curi makan malam, hindari Nenek, makan bulannya.'], and: ['and', 'dan'], got: ['Got you!', 'Kena kamu!'], wriggle: ['TAP! TAP!<br>WRIGGLE FREE!', 'KETUK TERUS!<br>LEPASKAN DIRI!'], free: ['SPLASH!<br>FREE!', 'BYUR!<br>LOLOS!'], pick: ['Pick one!', 'Pilih satu!'], clang: ['CLANG!', 'TENG!'], stink: ['PHEW!', 'BAUUU!'],
};
export const say = (k) => T[k][ID ? 1 : 0];
const PLACE = { kitchen: ['Kitchen', 'Dapur'], garden: ['Garden', 'Kebun'], market: ['Market', 'Pasar'], town: ['Town', 'Kota kecil'], city: ['City', 'Kota besar'], islands: ['Islands', 'Kepulauan'], space: ['Space', 'Angkasa'] };
export const place = (id) => PLACE[id][ID ? 1 : 0];
const STRIP = { foot: ['MY FISH!', 'IKANKU!'], bike: ['Grandma got<br>a BICYCLE!', 'Nenek naik<br>SEPEDA!'], scooter: ['Grandma got<br>a SCOOTER!', 'Nenek naik<br>SKUTER!'], engine: ['Grandma got a<br>FIRE ENGINE!', 'Nenek bawa<br>DAMKAR!'], heli: ['Grandma got a<br>HELICOPTER!', 'Nenek naik<br>HELIKOPTER!'], robot: ['Grandma built<br>a ROBOT!', 'Nenek bikin<br>ROBOT!'], ufo: ['Grandma got<br>a UFO?!', 'Nenek naik<br>UFO?!'], bath: ['“Oyen, it’s<br>BATH TIME!”', '“Oyen, waktunya<br>MANDI!”'] };
export const strip = (k) => STRIP[k][ID ? 1 : 0];
// name and what it does
const POWER = {
  kitten: [['Kitten', 'eats along<br>with you'], ['Anak kucing', 'ikut makan<br>bareng kamu']], laser: [['Laser eyes', 'shrink big things<br>into snacks'], ['Mata laser', 'benda besar<br>jadi camilan']], wings: [['Wings', 'longer leaps,<br>bigger landings'], ['Sayap', 'lompat jauh,<br>mendarat lebar']], pan: [['Pan hat', 'blocks a hit,<br>then again later'], ['Topi wajan', 'tahan satu pukulan,<br>nanti siap lagi']],
  beans: [['Beans', 'leap to fart.<br>Grandma faints'], ['Kacang', 'lompat = kentut.<br>Nenek pingsan']], magnet: [['Magnet', 'pulls food in'], ['Magnet', 'menarik makanan']], mouth: [['Big mouth', 'eats bigger<br>things'], ['Mulut besar', 'makan yang<br>lebih besar']], chili: [['Chili', 'longer, quicker<br>zoomies'], ['Cabai', 'ngamuk lebih<br>lama dan sering']],
};
export const power = (k) => POWER[k][ID ? 1 : 0];
// one, many, Indonesian
const THING = {
  sausage: ['sausage', 'sausages', 'sosis'], egg: ['egg', 'eggs', 'telur'], donut: ['donut', 'donuts', 'donat'], prawn: ['prawn', 'prawns', 'udang'], drumstick: ['drumstick', 'drumsticks', 'paha ayam'], fish: ['fish', 'fish', 'ikan'], cake: ['cake', 'cakes', 'kue'], chickenroast: ['roast chicken', 'roast chickens', 'ayam panggang'], rice: ['rice pot', 'rice pots', 'bakul nasi'], stool: ['stool', 'stools', 'bangku'], table: ['table', 'tables', 'meja'], fridge: ['fridge', 'fridges', 'kulkas'],
  apple: ['apple', 'apples', 'apel'], chick: ['chick', 'chicks', 'anak ayam'], mushroom: ['mushroom', 'mushrooms', 'jamur'], hen: ['hen', 'hens', 'ayam'], melon: ['watermelon', 'watermelons', 'semangka'], pot: ['flower pot', 'flower pots', 'pot bunga'], laundry: ['laundry basket', 'laundry baskets', 'keranjang cucian'], bush: ['bush', 'bushes', 'semak'], palm: ['banana tree', 'banana trees', 'pohon pisang'], shed: ['shed', 'sheds', 'gudang'],
  cone: ['traffic cone', 'traffic cones', 'kerucut jalan'], satay: ['satay', 'satays', 'sate'], crate: ['crate', 'crates', 'peti buah'], cart: ['food cart', 'food carts', 'gerobak'], scooter: ['scooter', 'scooters', 'skuter'], bench: ['bench', 'benches', 'bangku taman'], car: ['car', 'cars', 'mobil'], stall: ['stall', 'stalls', 'lapak'], shop: ['shop', 'shops', 'toko'], tree: ['tree', 'trees', 'pohon'],
  minicar: ['car', 'cars', 'mobil'], treelet: ['tree', 'trees', 'pohon'], hut: ['hut', 'huts', 'rumah kecil'], bus: ['bus', 'buses', 'bus'], house: ['house', 'houses', 'rumah'], tank: ['water tower', 'water towers', 'menara air'], block: ['apartment block', 'apartment blocks', 'rusun'], wheel: ['Ferris wheel', 'Ferris wheels', 'bianglala'],
  cottage: ['house', 'houses', 'rumah'], minibus: ['minibus', 'minibuses', 'minibus'], flats: ['block of flats', 'blocks of flats', 'apartemen'], dish: ['park', 'parks', 'taman'], office: ['office tower', 'office towers', 'gedung kantor'], stadium: ['stadium', 'stadiums', 'stadion'], tower: ['skyscraper', 'skyscrapers', 'pencakar langit'], spire: ['monument', 'monuments', 'monumen'],
  skyline: ['city', 'cities', 'kota'], boat: ['boat', 'boats', 'perahu'], isle: ['island', 'islands', 'pulau'], whale: ['whale', 'whales', 'paus'], liner: ['cruise ship', 'cruise ships', 'kapal pesiar'], volcano: ['volcano', 'volcanoes', 'gunung api'], peak: ['mountain', 'mountains', 'gunung'],
  rock: ['asteroid', 'asteroids', 'asteroid'], sat: ['satellite', 'satellites', 'satelit'], planet: ['planet', 'planets', 'planet'], pink: ['pink planet', 'pink planets', 'planet pink'], ringed: ['ringed planet', 'ringed planets', 'planet cincin'], gas: ['gas giant', 'gas giants', 'planet raksasa'], sun: ['star', 'stars', 'bintang'], moon: ['moon', 'moons', 'bulan'],
};
export const count = (type, n) => { const t = THING[type]; return (type === 'moon' && !ID ? 'the moon' : n + ' ' + (ID ? t[2] : t[n === 1 ? 0 : 1])); };
// Days played in a row, and the bites they pay.
export const row = (n) => ID ? n + ' hari beruntun' : n + (n === 1 ? ' day' : ' days') + ' in a row';
export const fireDay = (n, b) => (ID ? 'Hari ke-' + n + ' beruntun! +' + b + ' gigitan' : 'Day ' + n + ' in a row! +' + b + ' bites');
export const fireNow = () => (ID ? ' — main hari ini!' : ' — play today!');
export const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ID ? '.' : ',');
export const weight = (kg) => { const t = ID ? ' ton' : ' tons'; const dot = (x) => (ID ? String(x).replace('.', ',') : String(x)); if (kg < 10) return dot(kg.toFixed(1)) + ' kg'; if (kg < 1000) return Math.round(kg) + ' kg'; const n = kg / 1000; if (n < 10) return dot(n.toFixed(1)) + t; if (n < 1e6) return comma(n) + t; const m = n / 1e6; if (m < 1000) return dot(m < 10 ? m.toFixed(1) : Math.round(m)) + (ID ? ' juta ton' : 'M tons'); return comma(m / 1000) + (ID ? ' miliar ton' : 'B tons'); };
export const document_ = () => { if (ID) document.documentElement.lang = 'id'; };
