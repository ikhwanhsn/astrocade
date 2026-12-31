// Grandpa: a soft outline of springs for the belly, a head on a spring, and noodle arms and legs. All in screen space, y down.
import { INK, S, box, dot, el, line, poly, rr, soft, star, svg } from './pen.js';

const N = 24; // outline points: 10 round the top, 2 at the right of the neck, 10 round the bottom, 2 at the left
const mix = (a, b, k) => a + (b - a) * k; const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const blend = (a, b, k) => { const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const A = p(a); const B = p(b); return 'rgb(' + A.map((v, i) => Math.round(mix(v, B[i], k))).join() + ')'; };
export const SUITS = { stripes: 0, dots: 2, bee: 5, tiger: 9, ninja: 13, gold: 18, zebra: 24, rainbow: 30 };
export const HATS = { none: 0, cap: 3, bow: 7, chef: 11, party: 15, king: 21, unicorn: 27, halo: 34 };

export class Grandpa {
  constructor() { this.hat = 'none'; this.suit = 'stripes'; this.reset(); }
  reset() { this.p = null; this.x = 0; this.y = 0; this.head = { x: 0, y: -90, vx: 0, vy: 0, a: 0 }; this.feet = [-1, 1].map((s) => ({ x: s * 20, y: 110, vx: 0, vy: 0 })); this.hands = [-1, 1].map((s) => ({ x: s * 80, y: 0, vx: 0, vy: 0 })); this.phi = 0; this.t = 0; this.blink = 2; this.spin = 0; this.fluff = 0; }

  // pose: { x, y, vx, vy, hole, a, barrel, pull: {x, y, s}, cram: 0..1, fat, mood, pass, floor }
  aim(o) {
    const fat = o.fat || 0; const R = 64 + 23 * fat; const out = []; const arc = (cx, cy, r1, r2, from, to, n, rot = 0) => { for (let i = 0; i < n; i++) { const t = from + ((to - from) * i) / (n - 1); const x = Math.cos(t) * r1; const y = Math.sin(t) * r2; out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } };
    if (o.hole) {
      const c = o.cram ?? null; const pull = o.pull || { x: 0, y: 0, s: 0 }; let r1 = mix(43, 25, pull.s) + 6 * fat; let r2 = R * mix(0.98, 0.9, pull.s); if (c !== null) { r1 = mix(36, 72, c) * mix(1, 0.72, pull.s); r2 = mix(76, 22, c); } const low = o.barrel ? 88 : 54; const px = pull.x * 0.95; const py = low + r2 * 0.12 + Math.max(-20, pull.y) * 0.95; const uy = -r1 * mix(0.95, 0.35, pull.s) - (o.barrel ? 26 : 6); const neck = 29; const da = Math.atan2(px, py); const long = 1 + pull.s * 0.42; this.top = [0, uy - r1]; this.sh = [r1 * 0.8, uy - r1 * 0.1]; this.bum = [px + Math.sin(da) * r2 * long, py + Math.cos(da) * r2 * long]; this.hip = [r2 * 0.5, da];
      arc(0, uy, r1, r1, Math.PI * 0.86, Math.PI * 2.14, 10); out.push([neck, -8], [neck, 16]); arc(px, py, r2, r2 * long, -0.55, Math.PI + 0.55, 10, -da); out.push([-neck, 16], [-neck, -8]); this.phiTo = o.a || 0;
    } else {
      const v = Math.hypot(o.vx, o.vy); const s = 1 + Math.min(0.42, v / 3600); const up = o.vy < 0; this.phiTo = up ? clamp(o.vx / 1100, -0.95, 0.95) : clamp(o.vx / 1500, -0.5, 0.5); const r1 = R * 0.9 / Math.sqrt(s); const r2 = R * 1.06 * s; this.top = [0, -r2]; this.sh = [r1 * 0.86, -r2 * 0.42]; this.bum = [0, r2]; this.hip = [r1 * 0.46, 0];
      arc(0, 0, r1, r2, Math.PI + 0.25, Math.PI * 2 - 0.25, 10); out.push([r1 * 1.08, r2 * -0.08], [r1 * 1.18, r2 * 0.12]); arc(0, 0, r1 * 1.2, r2, 0.25, Math.PI - 0.25, 10); out.push([r1 * -1.18, r2 * 0.12], [r1 * -1.08, r2 * -0.08]);
    }
    return out;
  }
  step(dt, o) {
    this.t += dt; const pts = this.aim(o); const dx = this.p ? o.x - this.x : 0; const dy = this.p ? o.y - this.y : 0; this.x = o.x; this.y = o.y; this.spin *= Math.exp(-dt * 3.2); this.phi += (this.phiTo + this.spin - this.phi) * Math.min(1, dt * 14); const ca = Math.cos(this.phi); const sa = Math.sin(this.phi); const turn = ([x, y]) => [x * ca - y * sa, x * sa + y * ca]; const far = Math.hypot(dx, dy) > 260;
    if (!this.p || far) { this.p = pts.map((q) => { const [x, y] = turn(q); return { x, y, vx: 0, vy: 0 }; }); }
    // Straps through a narrow place: nothing is wider than the opening near it.
    const squeeze = o.pass; const n = Math.max(1, Math.ceil(dt / 0.012)); const h = dt / n; const lagx = clamp(dx * 0.12, -9, 9); const lagy = clamp(dy * 0.12, -9, 9);
    pts.forEach((q, i) => { let [x, y] = turn(q); if (squeeze) { const d = y - squeeze.y; const near = Math.abs(d); if (near < 60) { const lim = 30 + near * 0.85; x = clamp(x, squeeze.x - lim, squeeze.x + lim); y += d * 0.25; } } const p = this.p[i]; p.x -= lagx; p.y -= lagy; for (let k = 0; k < n; k++) { p.vx += ((x - p.x) * 620 - p.vx * 17) * h; p.vy += ((y - p.y) * 620 - p.vy * 17) * h; p.x += p.vx * h; p.y += p.vy * h; } });
    // the head follows the top of the body
    const [tx, ty] = turn([this.top[0], this.top[1] - 26 + (o.pull ? o.pull.s * 16 : 0)]); const H = this.head; H.x -= lagx * 1.4; H.y -= lagy * 1.4; for (let k = 0; k < n; k++) { H.vx += ((tx - H.x) * 520 - H.vx * 19) * h; H.vy += ((ty - H.y) * 520 - H.vy * 19) * h; H.x += H.vx * h; H.y += H.vy * h; } if (far) { H.x = tx; H.y = ty; } H.a += (this.phi * 0.8 + clamp(H.vx / 1500, -0.3, 0.3) - H.a) * Math.min(1, dt * 12);
    const wave = this.t; const m = o.mood; const calm = o.hole ? 1 : 0;
    this.feet.forEach((f, i) => { const s = i ? 1 : -1; const [bx, by] = turn(this.bum); const kick = o.hole ? Math.sin(wave * (m === 'strain' ? 24 : 5) + i * 3.1) * (m === 'strain' ? 13 : 9) : Math.sin(wave * 13 + i * 3.14) * 24; const fx = bx + ca * s * 26 - sa * 56 + kick * 0.6; const fy = by + sa * s * 26 + ca * 56 + (o.hole ? Math.abs(kick) * -0.5 : -Math.abs(kick) * 0.4); f.x -= lagx * 2; f.y -= lagy * 2; for (let k = 0; k < n; k++) { f.vx += ((fx - f.x) * 260 - f.vx * 13) * h; f.vy += ((fy - f.y) * 260 - f.vy * 13) * h; f.x += f.vx * h; f.y += f.vy * h; } if (far) { f.x = fx; f.y = fy; } });
    this.hands.forEach((f, i) => { const s = i ? 1 : -1; let q; if (o.hole && m === 'strain') q = [s * (92 + Math.sin(wave * 30 + i) * 6), -92 + Math.cos(wave * 27 + i * 2) * 10]; else if (o.hole && m === 'wave') q = i ? [84 + Math.sin(wave * 9) * 22, -150] : [-74, -20]; else if (calm) q = [s * 76, (o.barrel ? -34 : -4) + Math.sin(wave * 3 + i) * 3]; else if (m === 'fall') q = [s * (92 + Math.sin(wave * 26 + i * 2) * 24), -70 + Math.cos(wave * 26 + i * 2) * 46]; else if (m === 'pop' || m === 'joy') q = [s * 46, this.top[1] - 98 + Math.sin(wave * 18 + i) * 8]; else q = [s * 104, -40 + Math.sin(wave * 14 + i * 3) * 26]; const [hx, hy] = turn(q); f.x -= lagx * 1.6; f.y -= lagy * 1.6; for (let k = 0; k < n; k++) { f.vx += ((hx - f.x) * 330 - f.vx * 17) * h; f.vy += ((hy - f.y) * 330 - f.vy * 17) * h; f.x += f.vx * h; f.y += f.vy * h; } if (far) { f.x = hx; f.y = hy; } });
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 2.5; this.o = o;
  }

  suitPaint(c, x, y) {
    const st = this.over || this.suit; const rows = (cols, h) => { for (let i = -10; i < 14; i++) box(c, cols[((i % cols.length) + cols.length) % cols.length], x - 260, y + i * h, 520, h + 0.6); };
    if (st === 'stripes') rows(['#ef3b4e', '#fff7ee'], 20); else if (st === 'bee') rows(['#ffd23a', '#3a2a3a'], 21); else if (st === 'zebra') rows(['#fff', '#2a1a30'], 12); else if (st === 'rainbow') rows(['#ef4b4b', '#ff9a3a', '#ffd23a', '#5fd07a', '#56b9ea', '#8a5ad8'], 16);
    else if (st === 'sweater') rows(['#8a5ad8', '#ff8fb8', '#fff'], 17);
    else if (st === 'ninja') { rows(['#3a3f63', '#3a3f63'], 30); box(c, '#ef4b4b', x - 260, y + 6, 520, 17); } else if (st === 'gold') rows(['#ffd23a', '#ffc21a', '#ffe88a'], 24);
    else if (st === 'tiger') { rows(['#ff9a2e', '#ff9a2e'], 30); for (let i = -7; i < 8; i++) for (const s of [-1, 1]) { c.fillStyle = INK; c.beginPath(); c.moveTo(x + s * 130, y + i * 24 - 8); c.lineTo(x + s * 20, y + i * 24); c.lineTo(x + s * 130, y + i * 24 + 8); c.fill(); } }
    else { rows(['#56b9ea', '#56b9ea'], 30); for (let i = -6; i < 7; i++) for (let j = -5; j < 6; j++) dot(c, '#fff', x + j * 34 + (i & 1 ? 17 : 0), y + i * 26, 8); }
  }
  // Legs, belly and arms; then the head. The front of a hole goes between body() and top().
  body(c) {
    const o = this.o; c.save(); c.translate(this.x, this.y); const { phi } = this; const ca = Math.cos(phi); const sa = Math.sin(phi); const turn = (x, y) => [x * ca - y * sa, x * sa + y * ca]; const [bx, by] = turn(...this.bum); const wet = this.fluff ? '#ffd6ea' : '#ffc9a4';
    this.feet.forEach((f, i) => { const s = i ? 1 : -1; const hx = bx + ca * s * 24 + sa * 26; const hy = by + sa * s * 24 - ca * 26; line(c, [[hx, hy], [(hx + f.x) / 2 + s * 9, (hy + f.y) / 2], [f.x, f.y]], wet, 17, 6); const a = Math.atan2(f.y - hy, f.x - hx) - Math.PI / 2; c.save(); c.translate(f.x, f.y); c.rotate(a); S(c, rr(-13, -16, 26, 20, 7), '#fff', { lw: 5, k: 3 }); S(c, el(s * 7, 6, 21, 12), '#8a5a3a', { lw: 6, k: 4 }); line(c, [[s * 7 - 10, 2], [s * 7 + 10, 2]], '#e2b06a', 5, 0); c.restore(); });
    const path = soft(this.p.map((p) => [p.x, p.y])); S(c, path, '#ef3b4e', { k: 11, lw: 8, in: (q) => { q.save(); q.rotate(phi); this.suitPaint(q, 0, 0); q.restore(); } });
    if (!o.hole) { const [ux, uy] = turn(0, this.bum[1] * 0.2); dot(c, 'rgba(60,10,50,.28)', ux, uy, 5, 6); }
    c.restore();
  }
  arms(c) { const o = this.o; const { phi } = this; const ca = Math.cos(phi); const sa = Math.sin(phi); const skin = this.fluff ? '#ffd6ea' : blend('#ffc9a4', '#ff7a6a', o.red || 0); c.save(); c.translate(this.x, this.y); this.hands.forEach((f, i) => { const s = i ? 1 : -1; const lx = this.sh[0] * s; const ly = this.sh[1]; const x = lx * ca - ly * sa; const y = lx * sa + ly * ca; const mx = (x + f.x) / 2 + s * 16; const my = (y + f.y) / 2 + 16; line(c, [[x, y], [mx, my], [f.x, f.y]], skin, 17, 6); S(c, el(f.x, f.y, 14), skin, { lw: 6, k: 4 }); }); c.restore(); }
  top_(c) {
    const o = this.o; const H = this.head; const red = o.red || 0; const skin = this.fluff ? '#ffd6ea' : blend('#ffc9a4', '#ff5f52', red); const m = o.mood; c.save(); c.translate(this.x + H.x, this.y + H.y); c.rotate(H.a); const sq = clamp(1 - H.vy / 6000, 0.82, 1.2); const puff = 1 + red * 0.13; c.scale((1.12 * puff) / sq, 1.12 * sq * (1 - red * 0.05)); this.face(c, m, skin, red); c.restore();
  }
  face(c, m, skin, red) {
    for (const s of [-1, 1]) { S(c, el(s * 45, 0, 11, 14), skin, { lw: 6, k: 4 }); S(c, soft([[s * 36, -20], [s * 56, -26], [s * 60, -10], [s * 58, 6], [s * 44, 10]]), '#fff', { lw: 6, k: 3 }); }
    S(c, svg('M-44,6 Q-48,-50 0,-52 Q48,-50 44,6 Q40,36 0,36 Q-40,36 -44,6 Z'), skin, { lw: 7, k: 8 }); line(c, [[-3, -50], [-10, -72], [8, -66]], '#fff', 5, 4);
    const open = m === 'pop' || m === 'joy' || m === 'fall' || m === 'burp' || m === 'wave';
    S(c, soft([[-46, 0], [-52, 26], [-40, 46], [-26, 62], [-8, 70], [10, 70], [28, 61], [42, 45], [52, 25], [46, 0], [26, 13], [0, 15], [-26, 13]]), '#fff', { lw: 7, k: 8 });
    if (open) { const big = m === 'burp' ? 1.5 : m === 'fall' ? 1.15 : 1; S(c, el(0, 38, 15 * big, 14 * big), '#8a1f30', { lw: 5, flat: true, in: (q) => dot(q, '#ff7a8a', 0, 38 + 11 * big, 12 * big, 8 * big) }); } else if (m === 'strain') { S(c, rr(-19, 28, 38, 18, 7), '#fff', { lw: 5, flat: true, in: (q) => { q.strokeStyle = INK; q.lineWidth = 3; q.beginPath(); q.moveTo(-20, 37); q.lineTo(20, 37); for (const x of [-9, 0, 9]) { q.moveTo(x, 26); q.lineTo(x, 48); } q.stroke(); } }); } else { c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); if (m === 'dizzy' || m === 'sad') c.arc(0, 48, 11, Math.PI + 0.5, -0.5); else c.arc(0, 28, 13, 0.4, Math.PI - 0.4); c.stroke(); }
    S(c, svg('M0,8 C-10,2 -34,6 -44,24 C-30,30 -10,28 0,18 C10,28 30,30 44,24 C34,6 10,2 0,8 Z'), '#fff', { lw: 6, k: 4 });
    // eyes behind round glasses
    for (const s of [-1, 1]) {
      const wide = m === 'fall' || m === 'pop' ? 1.16 : 1; S(c, el(s * 19, -14, 17 * wide), '#fff', { flat: true, lw: 0 });
      if (m === 'strain' || (m === 'joy' && s) || m === 'burp') { c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); if (m === 'strain') { c.moveTo(s * 28, -23); c.lineTo(s * 13, -14); c.lineTo(s * 28, -5); } else { c.moveTo(s * 10, -10); c.quadraticCurveTo(s * 19, -26, s * 28, -10); } c.stroke(); } else if (m === 'dizzy') { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (let a = 0; a < 11; a += 0.4) c.lineTo(s * 19 + Math.cos(a + this.t * 9) * a, -14 + Math.sin(a + this.t * 9) * a); c.stroke(); } else if (this.blink < 0) { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(s * 10, -13); c.lineTo(s * 28, -13); c.stroke(); } else { const lx = clamp((this.o.lookx || 0), -1, 1) * 6; const ly = clamp((this.o.looky || 0), -1, 1) * 6; const r = m === 'fall' || m === 'pop' ? 6 : 8; dot(c, INK, s * 19 + lx, -14 + ly, r); dot(c, '#fff', s * 19 + lx + 3, -17 + ly, 3); }
      c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.ellipse(s * 19, -14, 18 * wide, 18 * wide, 0, 0, 6.3); c.stroke(); c.strokeStyle = '#ffc53a'; c.lineWidth = 4; c.stroke(); const lift = m === 'strain' ? 5 : m === 'fall' || m === 'pop' ? -7 : 0; line(c, [[s * 7, -38 + lift + (m === 'strain' ? 5 : 0)], [s * 32, -40 + lift - (m === 'strain' ? 5 : 0)]], '#fff', 7, 4);
    }
    S(c, el(0, 0, 13, 11), blend('#ff9a8a', '#ff3f3f', red), { lw: 6, k: 4 }); if (red > 0.45 || m === 'strain') for (const s of [-1, 1]) dot(c, 'rgba(255,60,60,.5)', s * 34, 8, 10, 7); this.wear(c);
  }
  wear(c) {
    const h = this.fluff ? 'towel' : this.hat; if (h === 'cap') { S(c, svg('M-46,-22 Q-44,-62 0,-62 Q44,-62 46,-22 Q0,-38 -46,-22 Z'), '#56b9ea', { in: (q) => { for (let i = -3; i < 4; i++) dot(q, '#fff', i * 17, -42 + (i & 1) * 9, 5); } }); } if (h === 'bow') { S(c, poly([[0, -56], [-36, -76], [-36, -38]]), '#ff5a9a', { k: 4, lw: 6 }); S(c, poly([[0, -56], [36, -76], [36, -38]]), '#ff5a9a', { k: 4, lw: 6 }); S(c, el(0, -56, 10), '#ffd0e2', { k: 3, lw: 6 }); }
    if (h === 'chef') { S(c, soft([[-34, -44], [-56, -68], [-40, -100], [-8, -108], [24, -106], [52, -88], [50, -62], [34, -44]]), '#fff'); S(c, rr(-37, -60, 74, 24, 7), '#f1f4fb'); } if (h === 'party') { S(c, poly([[-27, -44], [27, -44], [0, -112]]), '#ffd23a', { in: (q) => { for (let i = 0; i < 5; i++) box(q, '#ff5a9a', -40, -104 + i * 17, 80, 7); } }); S(c, el(0, -114, 10), '#fff', { k: 3, lw: 5 }); }
    if (h === 'king') { S(c, poly([[-36, -40], [-42, -84], [-19, -64], [0, -94], [19, -64], [42, -84], [36, -40]]), '#ffc53a'); for (const x of [-22, 0, 22]) dot(c, x ? '#56b9ea' : '#ef4b4b', x, -51, 6); } if (h === 'unicorn') { S(c, poly([[-13, -46], [13, -46], [0, -116]]), '#fff', { in: (q) => { ['#ff8fb8', '#ffd23a', '#7fd0f5', '#b9a0ff'].forEach((k, i) => box(q, k, -30, -104 + i * 16, 60, 8)); } }); for (const s of [-1, 1]) S(c, poly([[s * 20, -46], [s * 40, -36], [s * 38, -72]]), '#fff', { k: 3, lw: 6 }); }
    if (h === 'halo') { c.strokeStyle = INK; c.lineWidth = 17; c.beginPath(); c.ellipse(0, -84, 38, 12, 0, 0, 6.3); c.stroke(); c.strokeStyle = '#ffe36a'; c.lineWidth = 8; c.stroke(); } if (h === 'towel') { S(c, soft([[-46, -26], [-52, -52], [-28, -82], [6, -92], [36, -78], [50, -50], [44, -26], [0, -36]]), '#ff8fc0'); line(c, [[-34, -44], [2, -70], [30, -50]], '#ffd0e2', 7, 0); }
  }
}
// A still picture of him, for the wardrobe and the share card.
export function portrait(c, g, mood = 'joy') { const o = { x: 0, y: 0, vx: 0, vy: 0, fat: 0.3, mood, hole: false, lookx: 0.3 }; const keep = g.t; g.p = null; g.step(0.016, o); g.t = keep; for (let i = 0; i < 40; i++) g.step(0.016, o); g.body(c); g.arms(c); g.top_(c); }
