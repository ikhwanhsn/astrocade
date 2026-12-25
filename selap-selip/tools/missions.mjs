// Lays out the hazards of each mission once and writes them to game_config.json, where the editor can move them.
import fs from 'node:fs';
import { AREAS } from '../src/areas.js';
import { dice } from '../src/sim.js';

const file = new URL('../game_config.json', import.meta.url);
const plan = [
  // area, name, metres, heat, goal
  ['kampung', 'Antar nasi uduk', 380, 0.02, 'selip', 5], ['kampung', 'Beli galon', 480, 0.12, 'mulus', 0], ['kampung', 'Jemput adik', 560, 0.2, 'klakson', 2], ['kampung', 'Kondangan', 640, 0.28, 'selip', 18],
  ['sawah', 'Bawa pupuk', 600, 0.24, 'kombo', 8], ['sawah', 'Antar bibit', 680, 0.32, 'bersih', 0], ['sawah', 'Ke rumah nenek', 740, 0.38, 'klakson', 3], ['sawah', 'Panen raya', 820, 0.45, 'selip', 26],
  ['kota', 'Telat absen', 640, 0.34, 'selip', 22], ['kota', 'Antar dokumen', 720, 0.42, 'mulus', 0], ['kota', 'Wawancara kerja', 800, 0.48, 'bersih', 0], ['kota', 'Rapat pagi', 880, 0.55, 'kombo', 16],
  ['pasar', 'Belanja Ibu', 600, 0.42, 'klakson', 4], ['pasar', 'Cari takjil', 680, 0.5, 'selip', 26], ['pasar', 'Obral akbar', 740, 0.56, 'mulus', 0], ['pasar', 'Pasar malam', 820, 0.62, 'kombo', 18],
  ['layang', 'Kejar kereta', 760, 0.5, 'selip', 30], ['layang', 'Nonton konser', 840, 0.58, 'kombo', 20], ['layang', 'Kencan pertama', 900, 0.64, 'bersih', 0], ['layang', 'Malam minggu', 980, 0.7, 'selip', 42],
  ['hujan', 'Beli martabak', 760, 0.6, 'mulus', 0], ['hujan', 'Pulang lembur', 860, 0.68, 'klakson', 4], ['hujan', 'Obat buat Ibu', 960, 0.76, 'kombo', 24], ['hujan', 'Sampai rumah', 1100, 0.85, 'bersih', 0],
];
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.missions = plan.map(([area, name, len, heat, type, n], i) => {
  const rnd = dice(i * 977 + 13);
  const { extras, twoWay } = AREAS[area];
  const events = [];
  if (i === 0) events.push({ type: 'polisi', at: 150 }, { type: 'nyebrang', at: 265, dir: 1 });
  else for (let at = 95, k = 0; at < len - 50; at += (74 - heat * 26) * (0.8 + rnd() * 0.5), k++) {
    let type = extras[(k + Math.floor(rnd() * 2)) % extras.length];
    if ((type === 'palang' || type === 'sekolah') && events.some((e) => e.type === type)) type = extras[extras.length - 1] === type ? extras[0] : extras[extras.length - 1];
    const e = { type, at: Math.round(at) };
    if (type === 'banjir') e.len = Math.round(28 + rnd() * 26);
    if (type === 'galian') e.x = twoWay ? [-3.3, 0][Math.floor(rnd() * 2)] : [-3.3, 0, 3.3][Math.floor(rnd() * 3)];
    if (type === 'lubang') e.x = [-1.65, 0, 1.65][Math.floor(rnd() * 3)];
    if (type === 'nyebrang' || type === 'zebra' || type === 'sekolah') e.dir = rnd() < 0.5 ? 1 : -1;
    if (type === 'palang') at += 40;
    events.push(e);
  }
  return { area, name, len, heat, par: Math.round(len / 12.2 + heat * 13 + 2), goal: { type, n }, events };
});
fs.writeFileSync(file, JSON.stringify(config, null, 1).replace(/\n\s{4,}/g, ' ').replace(/ (\}|\])/g, ' $1') + '\n');
