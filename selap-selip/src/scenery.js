// What stands beside the road, dealt out in 24 m pieces from a seed, so a stretch always looks the same.
import { AREAS } from './areas.js';
import { linear } from './look.js';
import { dice } from './sim.js';

export const PIECE = 24;
const ink = (list) => list.map(linear);
const WALLS = ink(['#f3e2bd', '#a9d3c4', '#f0b89a', '#e9d27a', '#b9cfe6', '#efc7cf', '#dfe6d2']);
const FLAGS = ink(['#e4322b', '#ffcf2e', '#2f9e58', '#2c7fc4', '#ffffff', '#f07a2a']);
const SHIRTS = ink(['#e8584a', '#3f86c0', '#f2c544', '#5aa86a', '#f3efe4', '#a65fae', '#f08a3c', '#4a5a78']);
const SHADES = ink(['#e4322b', '#2c7fc4', '#2f9e58', '#ffb52e']);
const WHITE = linear('#ffffff');
export { SHIRTS };

export function piece(id, k) {
  const rnd = dice(k * 7919 + id.charCodeAt(0) * 31 + id.length);
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const s0 = k * PIECE;
  const out = [];
  const area = AREAS[id];
  const put = (kind, x, s, { yaw = 0, y = 0.15, size = 1, tint = WHITE, phase = 0 } = {}) => out.push({ kind, x, y, s, yaw, size, tint, phase });
  const away = Math.PI;
  const far = area.wide ? 16.8 : 8.6;
  // Side -1 is the kerb we ride along, side 1 the other. Fronts turn to the road.
  const both = (fn) => { fn(-1, (d) => -8.6 - d, 0); fn(1, (d) => far + d, away); };
  const folk = (x, s) => put(pick(['orang1', 'orang2', 'orang3', 'duduk']), x, s, { yaw: rnd() * 6.3, tint: pick(SHIRTS) });

  if (id === 'kampung') {
    both((side, at, yaw) => {
      for (let i = 0; i < 3; i++) {
        const s = s0 + 4 + i * 8;
        const roll = rnd();
        if (roll < 0.5) put('rumah', at(3.2), s, { yaw, tint: pick(WALLS) });
        else if (roll < 0.68) { put('warung', at(2), s, { yaw }); folk(at(-1.3), s + 1.4); }
        else if (roll < 0.73 && i === 1) put('masjid', at(3), s, { yaw });
        else { put(pick(['pisang', 'kelapa', 'rindang']), at(1.6 + rnd() * 2), s + rnd() * 2, { yaw: rnd() * 6, size: 0.85 + rnd() * 0.3 }); put('pisang', at(4 + rnd() * 3), s - 2, { yaw: rnd() * 6 }); put('semak', at(0.4), s + 2.5, { yaw: rnd() * 6 }); }
        if (rnd() < 0.5) put('kelapa', at(9 + rnd() * 5), s, { yaw: rnd() * 6, size: 1 + rnd() * 0.4 });
        if (rnd() < 0.45) put('semak', at(-0.2), s + 3.6, { yaw: rnd() * 6, size: 0.8 });
      }
      if (rnd() < 0.5) put('umbul', at(-1.6) , s0 + 9, { tint: pick(FLAGS), yaw: yaw });
      if (rnd() < 0.3) folk(at(-1), s0 + 17);
    });
    put('tiang', -6.3, s0 + 12);
    if (rnd() < 0.3) put(pick(['gerobak_bakso', 'gerobak_kelapa']), 6.8, s0 + 6, { yaw: 0.1 });
  }

  if (id === 'sawah') {
    both((side, at) => {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (rnd() < 0.9) put('padi', at(1.8 + j * 3.1), s0 + 2 + i * 4 + rnd() * 0.4, { y: 0.05, yaw: Math.floor(rnd() * 4) * 1.57, size: 0.95 + rnd() * 0.35 });
      if (rnd() < 0.55) put('kelapa', at(-0.7), s0 + 6 + rnd() * 10, { yaw: rnd() * 6, size: 0.95 + rnd() * 0.45 });
      if (rnd() < 0.4) put('pisang', at(-0.4), s0 + 18, { yaw: rnd() * 6 });
      if (rnd() < 0.35) put('saung', at(4.5), s0 + 10, { yaw: rnd(), y: 0.05 });
      if (rnd() < 0.45) put('memedi', at(3 + rnd() * 5), s0 + 15, { yaw: rnd() * 2 - 1, y: 0.05 });
      if (rnd() < 0.5) put('kelapa', at(16 + rnd() * 9), s0 + rnd() * 24, { yaw: rnd() * 6, size: 1.2, y: 0 });
      if (rnd() < 0.5) put('semak', at(-0.5), s0 + 3, { yaw: rnd() * 6 });
      if (rnd() < 0.25) put('orang3', at(3 + rnd() * 4), s0 + 20, { yaw: rnd() * 6, tint: pick(SHIRTS), y: -0.1 });
    });
    if (k % 7 === 3) { put('warung', 10.6, s0 + 12, { yaw: away }); folk(7.4, s0 + 13); }
    put('tiang', -6.4, s0 + 12);
  }

  if (id === 'kota') {
    put(pick(['gedung1', 'gedung2', 'gedung3']), -11.4 - rnd() * 2, s0 + 9, { yaw: 0 });
    put(pick(['gedung1', 'gedung2', 'gedung3']), 20 + rnd() * 3, s0 + 14, { yaw: away });
    if (rnd() < 0.4) put(pick(['ruko2', 'ruko4']), -9, s0 + 20, {});
    if (rnd() < 0.5) put('gedung3', -30, s0 + 12, { size: 1.25 });
    if (rnd() < 0.5) put('gedung1', 40, s0 + 4, { yaw: away, size: 1.3 });
    for (let i = 0; i < 2; i++) { put('rindang', -7.4, s0 + 3 + i * 12, { yaw: rnd() * 6, size: 0.8 + rnd() * 0.25 }); put('rindang', 15.6, s0 + 9 + i * 12, { yaw: rnd() * 6, size: 0.85 }); put('semak', -7.3, s0 + 7 + i * 12, { yaw: rnd() * 6, size: 0.8 }); }
    if (k % 7 === 4) put('jpo', 4.1, s0 + 8, { size: 1.42, y: 0 });
    else if (k % 5 === 1) { put('halte', -7.1, s0 + 9, {}); folk(-6.6, s0 + 8); folk(-6.9, s0 + 10.4); }
    if (k % 4 === 2) put('baliho', -8.6, s0 + 17, { yaw: -0.9 });
    put('lampu', -5.9, s0 + 18); put('lampu', 6, s0 + 6, { yaw: 0 });
    for (let i = 0; i < 4; i++) put('median', 6, s0 + 3 + i * 6);
    if (rnd() < 0.7) folk(-6.8, s0 + rnd() * 24);
  }

  if (id === 'pasar') {
    both((side, at, yaw) => {
      for (let i = 0; i < 3; i++) put(k % 9 === 4 && i === 1 && side < 0 ? 'masjid' : pick(['ruko1', 'ruko2', 'ruko3', 'ruko4']), at(0.4 + rnd() * 0.3), s0 + 4 + i * 8, { yaw });
      for (let i = 0; i < 4; i++) { const s = s0 + 3 + i * 6; if (rnd() < 0.62) { put('lapak', at(-1.45), s, { tint: pick(SHADES), yaw }); if (rnd() < 0.8) folk(at(-1.2), s + 1.9); } else if (rnd() < 0.6) put(pick(['gerobak_bakso', 'gerobak_nasgor', 'gerobak_kelapa']), at(-1.7), s, { yaw: 0.05 }); else { folk(at(-1.6), s); folk(at(-1.1), s + 1); } }
      put('umbul', at(-2.45), s0 + 6, { tint: pick(FLAGS), yaw }); put('umbul', at(-2.45), s0 + 18, { tint: pick(FLAGS), yaw });
      if (rnd() < 0.5) put('kelapa', at(9), s0 + 10, { size: 1.5, yaw: rnd() * 6 });
    });
    put('tiang', -6.1, s0 + 12); if (k % 2) put('tiang', 6.2, s0 + 12);
  }

  if (id === 'layang') {
    put('layang', 6, s0 + 12, { y: 0 });
    both((side, at, yaw) => {
      for (let i = 0; i < 3; i++) if (rnd() < 0.8) put(pick(['ruko1', 'ruko3', 'ruko4', 'ruko2']), at(0.5), s0 + 4 + i * 8, { yaw }); else { put('tenda', at(-0.5), s0 + 4 + i * 8, { yaw }); folk(at(0.6), s0 + 4 + i * 8); }
      if (rnd() < 0.6) put(pick(['gedung1', 'gedung3', 'gedung2']), at(12 + rnd() * 6), s0 + 12, { yaw, size: 1.1 });
      if (rnd() < 0.5) put('gerobak_nasgor', at(-1.4), s0 + 9, { yaw: 0.1 });
    });
    put('lampu', -5.9, s0 + 18); put('tiang', -6.4, s0 + 12);
    if (rnd() < 0.6) folk(-7.2, s0 + 14);
  }

  if (id === 'hujan') {
    both((side, at, yaw) => {
      for (let i = 0; i < 3; i++) { const s = s0 + 4 + i * 8; const roll = rnd(); if (roll < 0.62) put(pick(['ruko1', 'ruko2', 'ruko3', 'ruko4']), at(0.6), s, { yaw }); else if (roll < 0.8) put('rindang', at(2), s, { yaw: rnd() * 6 }); else put('warung', at(1.4), s, { yaw }); }
      put('tenda', at(-1.25), s0 + 6 + rnd() * 8, { yaw }); folk(at(-0.4), s0 + 8);
      if (rnd() < 0.5) put('gedung1', at(14), s0 + 12, { yaw });
      if (rnd() < 0.5) put(pick(['gerobak_nasgor', 'gerobak_bakso']), at(-1.5), s0 + 20, { yaw: 0 });
    });
    put('lampu', -5.9, s0 + 18); put('tiang', -6.3, s0 + 12);
    if (rnd() < 0.5) put('lampu', 5.9, s0 + 6, { yaw: away });
  }
  return out;
}
