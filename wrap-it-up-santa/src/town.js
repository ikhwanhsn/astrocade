// Lays out a town: dark houses, bare trees and one lost reindeer, never the same twice.
export const LOOKS = 4;

export function makeTown(n, rand, fixed, lost) {
  const R = Math.min(24, 16.5 + n * 1.1);
  const look = n === 0 ? 0 : (n + Math.floor(rand() * 2)) % LOOKS;
  if (fixed) return { R, look, foes: 0, things: fixed.map((o) => ({ ...o, face: ((o.x * 7.3 + o.z * 3.1) % 1) * 0.5, hue: Math.abs(o.x * 0.37 + o.z * 0.61) % 1 })) };
  const things = [];
  const start = { x: 0, z: R - 6 };
  const fits = (x, z, gap) => Math.hypot(x, z) < R - 2.6 && Math.hypot(x - start.x, z - start.z) > 5 && things.every((o) => Math.hypot(o.x - x, o.z - z) > gap(o));
  const put = (type, spot, gap) => {
    for (let k = 0; k < 160; k++) {
      const [x, z] = spot(k);
      if (!fits(x, z, gap)) continue;
      things.push({ type, x, z, face: (rand() - 0.5) * 0.7, hue: rand() });
      return true;
    }
    return false;
  };
  const anywhere = () => { const a = rand() * 6.283; const r = Math.sqrt(rand()) * (R - 3); return [Math.cos(a) * r, Math.sin(a) * r]; };
  const houses = Math.min(9, 3 + Math.floor(n * 0.7 + rand() * 0.8));
  const plan = Math.floor(rand() * 4);
  const tilt = rand() * 6.283;
  const spots = {
    0: anywhere,
    1: () => { const a = tilt + (things.length / houses) * 6.283 + (rand() - 0.5) * 0.7; const r = R * (0.5 + rand() * 0.2); return [Math.cos(a) * r, Math.sin(a) * r]; },
    2: () => { const s = things.length % 2 ? 1 : -1; const a = rand() * 6.283; const r = rand() * 6; return [Math.cos(tilt) * R * 0.45 * s + Math.cos(a) * r, Math.sin(tilt) * R * 0.45 * s + Math.sin(a) * r]; },
    3: () => { const s = things.length % 2 ? 1 : -1; const along = (rand() - 0.5) * R * 1.5; return [Math.cos(tilt) * along - Math.sin(tilt) * 3 * s, Math.sin(tilt) * along + Math.cos(tilt) * 3 * s]; },
  };
  for (let i = 0; i < houses; i++) put('house', (k) => (k < 90 ? spots[plan]() : anywhere()), () => 4.3);
  if (lost) put('deer', anywhere, () => 4.4);
  const gap = (o) => (o.type === 'tree' ? 1.35 : o.type === 'deer' ? 1.9 : 2.7);
  const groves = 3 + Math.floor(n / 2);
  for (let g = 0; g < groves; g++) {
    const [cx, cz] = anywhere(); const size = 3 + Math.floor(rand() * 5);
    for (let i = 0; i < size; i++) put('tree', () => { const a = rand() * 6.283; const r = rand() * 3; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }, gap);
  }
  for (const o of things.filter((t) => t.type === 'house')) if (rand() < 0.6) put('tree', () => { const a = rand() * 6.283; return [o.x + Math.cos(a) * 2.9, o.z + Math.sin(a) * 2.9]; }, gap);
  return { R, look, things, foes: Math.min(6, 1 + Math.floor(n * 0.5)) };
}
