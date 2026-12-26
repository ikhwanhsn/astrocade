// Lays out the hazards of each mission once and writes them to game_config.json, where the editor can move them.
import fs from 'node:fs';
import { AREAS } from '../src/areas.js';
import { dice } from '../src/sim.js';

const file = new URL('../game_config.json', import.meta.url);
// Ids stay with their area so old saves keep their stars; `order` is how they are ridden: six places a day, four days.
const plan = [
  // area, name, goal for days 1 to 4
  ['kampung', ['Antar nasi uduk', 'selip', 6], ['Beli galon', 'mulus', 0], ['Jemput adik', 'klakson', 3], ['Kondangan', 'selip', 26]],
  ['sawah', ['Bawa pupuk', 'kombo', 6], ['Antar bibit', 'selip', 18], ['Ke rumah nenek', 'klakson', 3], ['Panen raya', 'kombo', 14]],
  ['kota', ['Telat absen', 'selip', 9], ['Antar dokumen', 'kombo', 12], ['Wawancara kerja', 'mulus', 0], ['Rapat pagi', 'selip', 32]],
  ['pasar', ['Belanja Ibu', 'klakson', 4], ['Cari takjil', 'selip', 18], ['Obral akbar', 'mulus', 0], ['Pasar malam', 'kombo', 20]],
  ['layang', ['Kejar kereta', 'selip', 14], ['Nonton konser', 'kombo', 14], ['Kencan pertama', 'bersih', 0], ['Malam minggu', 'selip', 36]],
  ['hujan', ['Beli martabak', 'mulus', 0], ['Pulang lembur', 'klakson', 4], ['Obat buat Ibu', 'kombo', 18], ['Sampai rumah', 'bersih', 0]],
];
// Metres a second an ordinary rider keeps up in each place.
const PACE = { kampung: 13.2, sawah: 13.2, kota: 11.3, pasar: 12, layang: 10.2, hujan: 11 };
const DAY = [0, 2, 1, 3, 4, 5];
const order = [0, 1, 2, 3].flatMap((d) => DAY.map((a) => a * 4 + d));
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.order = order;
config.missions = plan.flatMap(([area, ...days]) => days.map((d) => [area, ...d])).map(([area, name, type, n], i) => {
  const place = order.indexOf(i);
  const len = 340 + place * 28;
  const heat = Math.round((0.02 + place * 0.034) * 100) / 100;
  const rnd = dice(i * 977 + 13);
  const { extras, twoWay, surprise } = AREAS[area];
  const events = [];
  // The first errand is staged: three close passes, something to steer round, a bump, a bus that sings, chickens.
  if (i === 0) events.push(
    { type: 'mobil', kind: 'angkot', lane: 1, at: 19, own: 0.15 }, { type: 'mobil', kind: 'mpv', lane: 1, at: 28, own: 0.15 }, { type: 'mobil', kind: 'hatch', lane: 1, at: 36, own: 0.15 },
    { type: 'mobil', kind: 'bajaj', lane: 1, at: 74, x: 1.65, own: 0.15 }, { type: 'polisi', at: 130 }, { type: 'mobil', kind: 'bus', lane: 1, at: 205, own: 0.5 }, { type: 'ayam', at: 285, n: 10 });
  else for (let at = 95, k = 0; at < len - 50; at += (70 - heat * 24) * (0.8 + rnd() * 0.5), k++) {
    let type = extras[(k + Math.floor(rnd() * 2)) % extras.length];
    if (k % 3 === 1) {
      const n = place + (k - 1) / 3 + (area === 'layang' ? 1 : 0);
      type = surprise[n % surprise.length];
      if (type === 'gerimis' && events.some((e) => e.type === type)) type = surprise[(n + 1) % surprise.length];
    }
    // Chasing a train needs a train.
    if (name === 'Kejar kereta' && k === 1) type = 'palang';
    if (type === 'galian' && place < 6) type = 'lubang';
    if ((type === 'palang' || type === 'sekolah') && events.some((e) => e.type === type)) type = extras[extras.length - 1] === type ? extras[0] : extras[extras.length - 1];
    const e = { type, at: Math.round(at) };
    if (type === 'kawanan') { e.type = 'ayam'; e.n = 10; }
    if (type === 'gerimis') e.len = 160;
    if (type === 'banjir') e.len = Math.round(28 + rnd() * 26);
    if (type === 'galian') e.x = twoWay ? [-3.3, 0][Math.floor(rnd() * 2)] : [-3.3, 0, 3.3][Math.floor(rnd() * 3)];
    if (type === 'lubang') e.x = [-1.65, 0, 1.65][Math.floor(rnd() * 3)];
    if (type === 'nyebrang' || type === 'zebra' || type === 'sekolah') e.dir = rnd() < 0.5 ? 1 : -1;
    if (type === 'palang') at += 40;
    events.push(e);
  }
  return { area, name, len, heat, ...(place < 2 && { gentle: true }), par: Math.round(len / PACE[area] + heat * 6 + 3), goal: { type, n }, events };
});
fs.writeFileSync(file, JSON.stringify(config, null, 1).replace(/\n\s{4,}/g, ' ').replace(/ (\}|\])/g, ' $1') + '\n');
