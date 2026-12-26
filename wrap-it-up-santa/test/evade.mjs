// Can every threat be dodged? A player that only avoids grumps rides each town for a minute.
// node test/evade.mjs [towns] [rides]; a second pass with grumps three times as fast proves hits are counted.
import fs from 'node:fs';
import { Sim } from '../src/sim.js';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
const [towns, rides] = [Number(process.argv[2] || 14), Number(process.argv[3] || 12)];

function ride(town, seed, pace) {
  const s = new Sim({ tuning: config.tuning, firstTown: null, seed });
  s.town = town; s.deer = Math.min(8, town + 1); s.enter(); s.nightMax = 1e9;
  let dir = null; let wait = 0;
  for (let i = 0; i < 3600; i++) {
    s.time = 100;
    if ((wait -= 1 / 60) <= 0) {
      wait = 0.12; let best = -1e9;
      // Look 1.4 seconds along each of 24 headings and take the roomiest.
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283; let x = s.x; let z = s.z; let h = s.h; let room = 9;
        for (let t = 0; t < 1.4; t += 0.1) {
          let d = (a - h) % 6.283; if (d > 3.1416) d -= 6.283; if (d < -3.1416) d += 6.283; h += Math.max(-0.35, Math.min(0.35, d));
          x += Math.cos(h) * s.speed * 0.1; z += Math.sin(h) * s.speed * 0.1; const far = Math.hypot(x, z); if (far > s.R) { x *= s.R / far; z *= s.R / far; room -= 0.15; }
          for (const f of s.foes) { if (f.mood === 'daze') continue; const v = f.mood === 'dash' ? 12 : f.mood === 'aim' && t > f.wait ? 12 : f.v || 0; const m = f.mood === 'aim' ? Math.max(0, t - f.wait) : t; room = Math.min(room, Math.hypot(x - f.x - Math.cos(f.h) * v * m, z - f.z - Math.sin(f.h) * v * m) - f.r); }
        }
        if (room > best) { best = room; dir = { x: Math.cos(a), z: Math.sin(a) }; }
      }
    }
    s.step(1 / 60, dir);
    if (pace > 1) for (const f of s.foes) if (f.mood === 'walk') { const a = Math.atan2(s.z - f.z, s.x - f.x); f.x += Math.cos(a) * 9 * pace / 60; f.z += Math.sin(a) * 9 * pace / 60; }
    if (s.state !== 'play') break;
  }
  return s.hits;
}
for (const pace of [1, 3]) { let hits = 0; const by = []; for (let n = 1; n <= towns; n++) { let h = 0; for (let i = 0; i < rides; i++) h += ride(n, i * 31 + n, pace); by.push(h); hits += h; } console.log(pace === 1 ? 'real grumps ' : 'chasing fast', hits, 'hits in', towns * rides, 'minutes; by town', by.join(' ')); }
