// What hangs on the walls of each place, and the edge along their tops. Drawn only; nothing here can be hit.
import { Kit, ball, box, rod, ring } from './kit.js';
import { BoxGeometry } from '../vendor/three.js';

const GOLD = 0xffc53a;
const block = (k, c, x, y, z, w, h, d, glow = 0) => k.add(new BoxGeometry(w, h, d), c, { at: [x, y, z], glow });
const frame = (k, x, y, z, w, h, inside, edge = GOLD) => { k.add(box(w, h, 0.14, 0.05), edge, { at: [x, y, z] }); block(k, inside, x, y, z + 0.08, w - 0.2, h - 0.2, 0.03); };
const dot = (k, c, x, y, z, r, glow = 0) => k.add(ball(9, 6), c, { at: [x, y, z], size: r, glow });

export function decorate(k, look, W, D, H) {
  const z = -D + 0.08; const cap = [0xfff3dc, 0xffffff, 0xffc53a, 0x4f9a45, 0x7a4326, 0x3a2a5c, 0xffffff, 0xffc53a, 0xffffff, 0xd98a5c, 0xffffff, 0x8a8aa0][look];
  block(k, cap, 0, H, -D - 0.1, W * 2 + 0.4, 0.16, 0.36); for (const s of [-1, 1]) block(k, cap, s * (W + 0.1), H, 1.5, 0.36, 0.16, D * 2 + 3.3);
  if (look === 0) { frame(k, -3.2, 2.15, z, 1.9, 1.5, 0x8fd8f5, 0xffffff); block(k, 0xffffff, -3.2, 2.15, z + 0.12, 0.08, 1.4, 0.04); frame(k, 2.1, 2.2, z, 1.1, 1.3, 0xef7a5a); dot(k, 0xffe0c0, 2.1, 2.25, z + 0.1, 0.28); k.add(ring(0.42, 0.08, 6, 20), 0x7a4326, { at: [-0.3, 2.4, z] }); block(k, 0xffffff, -0.3, 2.4, z, 0.6, 0.6, 0.05); }
  if (look === 1) for (const x of [-1.85, 1.85]) frame(k, x, 2.5, z, 1.1, 0.9, 0x9ad4e8); 
  if (look === 2) { for (let i = 0; i < 7; i++) block(k, [0xef4b4b, 0xffc53a, 0xffffff][i % 3], -4.5 + i * 1.5, 2.6, z, 0.9, 0.9, 0.05); block(k, 0x2a2636, 0, 1.9, z + 0.05, 3, 1, 0.12); for (let i = 0; i < 6; i++) block(k, 0xffe066, -1.1 + i * 0.44, 1.9, z + 0.13, 0.28, 0.5, 0.03, 3); }
  if (look === 3) for (let i = 0; i < 12; i++) { const x = -W + 0.5 + i * ((W * 2 - 1) / 11); dot(k, i % 2 ? 0xffffff : 0xffb3cc, x, 3 - Math.sin((i % 4) * 1.05) * 0.4, z + 0.1, 0.16); }
  if (look === 4) { frame(k, 0, 2.5, z, 1.3, 1.2, 0xe8d0a0); for (const x of [-4.8, 4.8]) { k.add(rod(0.05, 0.05, 0.5, 6), GOLD, { at: [x, 2.3, z + 0.1] }); dot(k, 0xffe39a, x, 2.65, z + 0.15, 0.2, 3); } }
  if (look === 5) for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) { const u = i / 10; const x = -W + u * W * 2; dot(k, [0xffd76a, 0xff7a5a, 0x7fe0d0][i % 3], x, 3.5 - Math.sin(u * Math.PI) * 0.9, z + 0.3 + r * 0.01, 0.13, 3); }
  if (look === 6) { frame(k, -3.6, 2.3, z, 1.5, 1.3, 0x5fa8c8); frame(k, 0, 2.4, z, 2.2, 1.4, 0xe8a05a); dot(k, 0x5a7a4a, 0.3, 2.2, z + 0.06, 0.4); frame(k, 3.6, 2.3, z, 1.5, 1.3, 0xc86a8a); }
  if (look === 7) { block(k, 0xffc53a, 0, H - 0.35, z + 0.1, W * 2, 0.4, 0.15); for (let i = 0; i < 14; i++) dot(k, 0xb51a2c, -W + 0.4 + i * ((W * 2 - 0.8) / 13), H - 0.65, z + 0.15, 0.36); }
  if (look === 8) { block(k, 0xffffff, 0, 2.2, z, 2.2, 1.3, 0.08); for (let i = 0; i < 4; i++) block(k, [0x5fb24a, 0xffc53a, 0xef7a3a, 0xe8364a][i], -0.7 + i * 0.46, 1.8 + (3 - i) * 0.14, z + 0.06, 0.3, (4 - i) * 0.28, 0.04); }
  if (look === 10) { for (const x of [-4, 4]) { k.add(rod(0.7, 0.7, 0.5, 20), 0xffffff, { at: [x, 2.3, z + 0.2], turn: [Math.PI / 2, 0, 0] }); k.add(rod(0.22, 0.22, 0.56, 12), 0xc98b4e, { at: [x, 2.3, z + 0.2], turn: [Math.PI / 2, 0, 0] }); } for (const x of [-1.6, 1.6]) k.add(rod(0.18, 0.18, H, 10), 0xffc53a, { at: [x, H / 2, z + 0.1] }); }
  if (look === 9) for (const s of [-1, 1]) { block(k, 0xc8485a, s * 2.1, 1.7, -4.6, 0.3, 3.4, 0.3); block(k, 0xe8687a, s * 2.1, 3.3, -4.6, 0.7, 0.2, 0.5); }
}
export { Kit };
