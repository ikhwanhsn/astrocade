// The player's hand, and the ones it can become. The fingertips are the origin; the palm hangs below them.
import * as T from '../vendor/three.js';
import { rgbOf } from './cast.js';
import { Kit, ball, box, cone, ring, rod } from './kit.js';
import { fur, press, solid } from './shade.js';
import { skin } from './skin.js';

const W = 0xffffff;
// at = friends needed. Every hand is only a look: the rules stay the same.
export const HANDS = { glove: { at: 0, c: W, cuff: 0xff5a6e }, paw: { at: 8, c: 0xf0a04a, pads: 0xff9fb0, fur: 0.07, cuff: 0xf0a04a, stub: 1 }, robot: { at: 20, c: 0x9fb4c8, cuff: 0x5a6a80, joints: 0x3a4658 }, foam: { at: 36, c: 0x2f7ff0, cuff: 0xffd23a, point: 1 }, dino: { at: 56, c: 0x6cc04a, nails: 0xfff3d6, cuff: 0x4a8a3a }, fancy: { at: 80, c: 0xf2c7a5, nails: 0xe0305a, cuff: 0xe8c33a, gem: 0x4ad0ff }, monster: { at: 110, c: 0x9a6af0, fur: 0.13, nails: 0xf5f0ff, cuff: 0x9a6af0 }, golden: { at: 150, c: 0xffc832, cuff: 0xd99a10, shine: 1 } };

export class Hand {
  constructor(id = 'glove') { this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); this.own = press(); this.s = { x: 0, y: -1.2, z: 1.6, rx: 0, rz: 0, puff: 0, flat: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.t = 0; this.wear(id); this.bandage(0); }
  wear(id) {
    if (this.id === id) return; this.id = id; if (this.mesh) for (const c of this.tilt.children.slice()) if (c !== this.tape) this.tilt.remove(c); const h = HANDS[id] || HANDS.glove; const c = rgbOf(h.c); const long = h.stub ? 0.62 : 1; const tips = [[-0.31, -0.1], [-0.11, 0], [0.1, 0.0], [0.3, -0.12]]; this.tips = tips;
    const blobs = [{ p: [0, -0.56, 0], r: [0.31, 0.32, 0.14], c }, { a: [0.24, -0.56, 0.02], b: [0.52, -0.38, 0.04], r1: 0.1, r2: 0.088, c }, ...tips.map(([x, y], i) => (h.point && i !== 1 && i !== 2 ? { a: [x * 0.8, -0.42, 0], b: [x * 0.85, -0.34, 0.08], r1: 0.1, r2: 0.1, c } : { a: [x * 0.8, -0.5, 0], b: [x * (h.point ? 0.6 : 1), -0.5 + (y + 0.42) * long, -0.02], r1: 0.088, r2: h.stub ? 0.12 : 0.082, c, k: 0.045 }))];
    const g = skin(blobs, { n: 34, k: 0.07 }); this.mesh = new T.InstancedMesh(g, fur(this.own, { len: h.fur || 0, glow: h.shine ? 0.2 : 0.06 }), h.fur ? 8 : 1); this.own.uShells.value = h.fur ? 8 : 1; for (let i = 0; i < this.mesh.count; i++) this.mesh.setMatrixAt(i, new T.Matrix4()); this.mesh.frustumCulled = false; this.tilt.add(this.mesh);
    const kit = new Kit(); kit.add(rod(0.23, 0.27, 0.24, 18), h.cuff, { at: [0, -0.95, 0], size: [1, 1, 0.62] }); kit.add(ring(0.245, 0.05, 8, 22), h.cuff, { at: [0, -0.85, 0], turn: [Math.PI / 2, 0, 0], size: [1, 0.62, 1] });
    if (h.nails) tips.forEach(([x, y]) => kit.add(h.c === 0xf2c7a5 ? ball(10, 8) : cone(0.05, 0.16, 8), h.nails, { at: [x, y + (h.c === 0xf2c7a5 ? 0.0 : 0.13), 0.05], size: h.c === 0xf2c7a5 ? [0.055, 0.085, 0.05] : 1 })); if (h.gem) { kit.add(ring(0.1, 0.03, 8, 18), 0xffd23a, { at: [0.075, -0.24, 0], turn: [Math.PI / 2, 0, 0] }); kit.add(ball(8, 5), h.gem, { at: [0.075, -0.24, 0.13], size: 0.07, glow: 1 }); }
    if (h.joints) for (const [x, y] of tips) for (const k of [0.13, 0.28]) kit.add(ring(0.09, 0.02, 6, 14), h.joints, { at: [x * 0.92, y - k, 0], turn: [Math.PI / 2, 0, 0] }); if (h.point) kit.add(box(0.2, 0.2, 0.02, 0.01), 0xffffff, { at: [0, -0.56, 0.14] });
    this.extra = new T.Mesh(kit.done(), solid(this.own)); this.extra.frustumCulled = false; this.tilt.add(this.extra);
  }
  // One plaster for every knock taken
  bandage(n) { if (this.taped === n) return; this.taped = n; if (this.tape) this.tilt.remove(this.tape); this.tape = null; if (!n) return; const kit = new Kit(); const at = [[0, -0.52, 0.5], [0.08, -0.2, -0.3], [-0.24, -0.26, 0.4], [-0.12, -0.7, -0.6], [0.36, -0.42, 0.9]]; for (const [x, y, a] of at.slice(0, n)) { kit.add(box(0.36, 0.13, 0.04, 0.018), 0xffb48a, { at: [x, y, 0.15], turn: [0, 0, a] }); kit.add(box(0.12, 0.12, 0.05, 0.02), 0xfff0dc, { at: [x, y, 0.16], turn: [0, 0, a] }); } this.tape = new T.Mesh(kit.done(), solid(this.own)); this.tape.frustumCulled = false; this.tilt.add(this.tape); }
  hurt(dx = 0) { this.s.puff = 1; this.s.flat = 1; this.v.x = (dx > 0 ? 5 : -5); this.v.y = -5; this.s.rz = dx > 0 ? -1.6 : 1.6; this.own.uFlash.value = 1; }
  // to: where the fingertips should be; vx, vy: the stroke
  move(dt, to, { touch = false, vx = 0, vy = 0, size = 0.86, turn = 0 } = {}) {
    this.t += dt; const { s } = this; const k = touch ? 34 : 7; const e = 1 - Math.exp(-k * dt); if (s.puff > 0.72) { s.x += this.v.x * dt; s.y += this.v.y * dt; } else { s.x += (to[0] - s.x) * e; s.y += (to[1] - s.y) * e; s.z += (to[2] - s.z) * e; }
    s.puff = Math.max(0, s.puff - dt * 0.62); s.flat = Math.max(0, s.flat - dt * 5); const f = 1 - Math.exp(-14 * dt); s.rz += (turn + Math.max(-0.5, Math.min(0.5, -vx * 0.09)) - s.rz) * (1 - Math.exp(-10 * dt)); s.rx += ((touch ? 0.35 : 0.12) + Math.max(-0.35, Math.min(0.35, vy * 0.05)) - s.rx) * f; const throb = s.puff * (0.35 + 0.16 * Math.sin(this.t * 22)); this.root.position.set(s.x, s.y, s.z); this.root.scale.setScalar(size * (1 + throb)); this.tilt.rotation.set(-s.rx, 0, s.rz); this.tilt.scale.set(1 + s.flat * 0.5, 1 - s.flat * 0.4, 1 - s.flat * 0.6);
    this.own.uTintC.value.set(1.2, 0.25, 0.25); this.own.uTintA.value = s.puff * 0.55; this.own.uFlash.value *= Math.exp(-10 * dt);
  }
}
