// The game is written in Indonesian; players whose phone is in another language read English.
// Signs, truck slogans and voices stay Indonesian everywhere.
const EN = {
  'Papan skor': 'Leaderboard', 'Papan Skor': 'Leaderboard', Setelan: 'Settings', Antaran: 'Errands', Bebas: 'Endless', Garasi: 'Garage', Kembali: 'Back', 'Gas!': 'Ride!',
  Selip: 'Slip!', 'Polisi tidur mulus': 'Smooth bumps', Jarak: 'Distance', Jepit: 'Squeezes', 'Antaran sampai': 'Errands done', Telolet: 'Bus horns', Kombo: 'Combo',
  'Tipis!': 'So close!', 'Jepit!': 'Squeeze!', 'Nekat!': 'Daring!', Mulus: 'Smooth', Sabar: 'Patient', 'Telolet!': 'Telolet!', 'Emosi!': 'Too angry!', 'Warga emosi!': 'Street is angry!', 'Sekolah, ssst!': 'School, shhh!', 'Mantap!': 'Awesome!', 'Borong!': 'All five!', 'Bisa dibeli!': 'You can buy it!', 'Awas!': 'Careful!',
  'Aduh, spion gue!': 'Ouch, my mirror!', 'Eh, maaf!': 'Oops, sorry!', 'Woi! Sabar dong, Bang!': 'Hey! Easy there, mate!', 'Berisik amat, sih!': 'So noisy!', 'Iya, iya, minggir nih!': 'OK, OK, moving over!', 'Hati-hati, Mas!': 'Careful there!', 'Pelan-pelan, Mas!': 'Slow down, mister!',
  Jeda: 'Pause', 'Ganti kamera': 'Change camera', Klakson: 'Horn', Rem: 'Brake', REM: 'BRAKE', 'km/j': 'km/h', Geser: 'Slide', 'Tahan rem': 'Hold to brake', 'Klakson!': 'Honk!',
  Belakang: 'Behind', Setang: 'Handlebar', Atas: 'Above', Sinema: 'Low',
  Rehat: 'Paused', Lanjut: 'Next', Teruskan: 'Resume', Ulang: 'Restart', Pulang: 'Home', Bagikan: 'Share', 'Lagi!': 'Again!',
  'Sampai!': 'Delivered!', 'Jatuh!': 'You fell!', 'Dahulukan pejalan kaki': 'People go first', 'Rekor baru!': 'New record!', Terbaik: 'Best', 'Sampai tujuan': 'Arrive', Sebelum: 'Within', 'Klakson maks': 'Honks, at most', 'Tanpa jatuh': 'No falls', 'Tanpa senggol': 'No scrapes', selip: 'close passes', jepit: 'squeezes',
  Hari: 'Day', selesai: 'done', 'Misi harian': 'Daily errand', 'Misi harian selesai!': 'Daily errand done!', 'Besok balik lagi': 'Come back tomorrow', 'hari beruntun': 'days in a row', 'Helm cadangan': 'Spare helmet', Beli: 'Buy', Dipakai: 'Wearing', Pakai: 'Wear', Motor: 'Bike', Cat: 'Paint', Helm: 'Helmet', Batik: 'Batik',
  'Kepekaan geser': 'Steering', Tombol: 'Buttons', Kiri: 'Left', Kanan: 'Right', Kamera: 'Camera', 'Mode santai': 'Relaxed mode', 'Kurangi guncangan': 'Less shake', Suara: 'Sound', Musik: 'Music', Getar: 'Vibration', Grafis: 'Graphics', Otomatis: 'Auto', Hemat: 'Light', Bagus: 'Full', Bahasa: 'Language',
  'Belum ada skor': 'No scores yet', Pemain: 'Player',
  Bebek: 'Underbone', Matik: 'Scooter', 'Skuter Klasik': 'Classic', Trail: 'Trail', Merah: 'Red', Kuning: 'Yellow', Biru: 'Blue', Hijau: 'Green', Putih: 'White', Ungu: 'Purple', Hitam: 'Black', Polos: 'Plain', Retro: 'Retro', Penuh: 'Full face', Semangka: 'Watermelon', Jago: 'Rooster', Caping: 'Straw hat', Sogan: 'Sogan', Emas: 'Gold',
  'Kampung Melati': 'Jasmine Village', 'Jalur Sawah': 'Rice Fields', 'Jalan Raya Merdeka': 'Merdeka Avenue', 'Pasar Senggol': 'Street Market', 'Kolong Layang': 'Under the Flyover', 'Kali Meluap': 'Flooded Night',
  'Antar nasi uduk': 'Breakfast run', 'Beli galon': 'Water refill', 'Jemput adik': 'School pickup', Kondangan: 'Wedding guest', 'Bawa pupuk': 'Farm supplies', 'Antar bibit': 'Seedling run', 'Ke rumah nenek': "To Grandma's", 'Panen raya': 'Harvest day', 'Telat absen': 'Late for work', 'Antar dokumen': 'Urgent papers', 'Wawancara kerja': 'Job interview', 'Rapat pagi': 'Morning meeting', 'Belanja Ibu': "Mum's shopping", 'Cari takjil': 'Sunset snacks', 'Obral akbar': 'Big sale', 'Pasar malam': 'Night market', 'Kejar kereta': 'Catch the train', 'Nonton konser': 'Concert night', 'Kencan pertama': 'First date', 'Malam minggu': 'Saturday night', 'Beli martabak': 'Martabak run', 'Pulang lembur': 'Late shift home', 'Obat buat Ibu': 'Medicine for Mum', 'Sampai rumah': 'Home at last',
  'Aku lolos dari kemacetan ini!': 'I squeezed through this traffic jam!', 'Skorku': 'My score:', 'Berani selip?': 'Can you beat it?',
};

let english = false;
export const speaks = () => (english ? 'en' : 'id');
// Phones report Indonesian as id, or in on older Androids.
export function choose(want) {
  const own = /^(id|in|jv|su)\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'en') ? 'id' : 'en';
  english = (want === 'id' || want === 'en' ? want : own) === 'en';
  document.documentElement.lang = speaks();
}
export const t = (words) => (english && EN[words]) || words;
export const number = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, english ? ',' : '.');
export const rupiah = (n) => 'Rp ' + number(n);
export const km = (m) => (m / 1000).toFixed(1).replace('.', english ? '.' : ',') + ' km';
