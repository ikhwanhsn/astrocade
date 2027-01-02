// The rules. Draws nothing and makes no sound, so simulated players can play whole runs in a moment.
import { CHUNK, GRANS, GROW, KINDS, LAST, LEVELS, PALS, PLACES, POWERS, SMALL, TREATS } from './places.js';

export const randomizer = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const turnTo = (a, b, by) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + Math.max(-by, Math.min(by, d)); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const FIT = 0.92; const AIR = 0.6; const T_SLIDE = 0.75; const HEARTS = 3;

export class Sim {
  constructor({ tuning, firstRoom = null, seed = 1, start = 0, taught = true, gift = false, powers = true, wriggles = 1, ease = 1, on = () => {} }) {
    Object.assign(this, { tuning, firstRoom, on, taught, ease, seed }); this.rand = randomizer(seed);
    this.x = 0; this.z = 0; this.h = -Math.PI / 2; this.y = 0; this.air = 0; this.airs = AIR; this.rest = 0; this.super = false;
    this.place = start; this.start = start; this.loop = 0; this.p = 0; this.hearts = HEARTS; this.safe = 1.5; this.t = 0; this.stay = 0;
    this.combo = 0; this.comboT = 0; this.fizz = 0; this.zoom = 0; this.box = 0; this.milk = 0; this.over = false; this.won = false; this.grown = 0; this.peak = 0; this.stolen = 0; this.dodged = 0; this.bonks = 0; this.eaten = {}; this.total = 0;
    this.things = []; this.chunks = new Map(); this.shots = []; this.pals = []; this.treats = []; this.moon = null; this.treatIn = 9; this.palIn = 12; this.speedNow = 0;
    this.power = {}; this.picks = []; this.owed = !powers ? -99 : start ? 2 : gift ? 1 : 0; this.pickIn = start ? 3 : 1.4; this.half = false; this.kits = []; this.clouds = []; this.panIn = 0; this.zapIn = 2; this.zoomFor = 5; this.wriggles = wriggles; this.grab = null; this.wet = 0;
    this.hold = 0; this.fill(); this.gran = this.enter(start === 0 ? { x: 0, z: 5.2, wait: 0.9 } : { wait: 1.4 }); this.peak = this.kg;
  }

  get R() { return SMALL * GROW ** clamp(this.p, 0, 1); }
  get at() { return PLACES[this.place]; }
  get heat() { return Math.min(this.place === LAST ? 5 + this.might * 0.5 : 5, this.stay / 55 + this.loop * 0.9 + (this.place === LAST ? this.might * 0.13 : 0)); }
  get kg() { const a = this.at.kg * 4 ** this.loop; const b = this.place < LAST ? PLACES[this.place + 1].kg : a * 4; return Math.round(a * (b / a) ** clamp(this.p, 0, 1) * 10) / 10; }
  get flying() { return this.air > 0; }
  has(k) { return this.power[k] || 0; }
  get might() { let n = 0; for (const k in this.power) n += this.power[k]; return n; }
  fits(r, k = 1) { return r <= this.R * FIT * k * (1 + 0.13 * this.has('mouth')); }

  enter({ x, z, wait = 1.6 } = {}) {
    const g = GRANS[this.at.gran]; const a = this.h + Math.PI + (this.rand() - 0.5) * 1.6;
    return { ...g, type: this.at.gran, x: x ?? this.x + Math.cos(a) * 15, z: z ?? this.z + Math.sin(a) * 15, h: this.h, wait, next: g.every * 0.7 + 0.6, daze: 0, mood: 'chase', t: 0, v: 0, side: 0 };
  }

  // ---- the endless floor: square after square of things, made as the cat comes near
  fill(hole = 0) {
    const cx = Math.floor(this.x / CHUNK); const cz = Math.floor(this.z / CHUNK); let gone = false;
    for (const k of this.chunks.keys()) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - cx) > 2 || b > cz + 2 || b < cz - 4) { this.chunks.delete(k); gone = true; } }
    if (gone) this.things = this.things.filter((o) => o.c === null ? Math.abs(o.x - this.x) < 34 && Math.abs(o.z - this.z) < 48 : this.chunks.has(o.c));
    for (let a = cx - 2; a <= cx + 2; a++) for (let b = cz - 3; b <= cz + 2; b++) { const k = a + ',' + b; if (!this.chunks.has(k)) { this.chunks.set(k, 1); this.lay(a, b, k, hole); } }
  }

  lay(a, b, c, hole) {
    const r = randomizer((a * 73856093) ^ (b * 19349663) ^ (this.place * 83492791) ^ (this.loop * 1299709) ^ (this.seed * 7919)); const P = this.at; const x0 = a * CHUNK; const z0 = b * CHUNK; const mine = [];
    if (this.firstRoom && this.place === 0 && this.start === 0 && (a === 0 || a === -1) && (b === 0 || b === -1)) { if (a === 0 && b === 0) for (const o of this.firstRoom) this.put(o.type, o.x, o.z, r() * 6.28, c); return; }
    const pick = (l) => l[Math.floor(r() * l.length)];
    const put = (type, x, z, face = r() * 6.28) => {
      const R = KINDS[type].r; const X = x0 + clamp(x, R + 0.8, CHUNK - R - 0.8); const Z = z0 + clamp(z, R + 0.8, CHUNK - R - 0.8);
      if (hole && Math.hypot(X - this.x, Z - this.z) < hole + R) return; if (Math.hypot(X - this.x, Z - this.z) < R + 2.4 && R > 1.2) return;
      if (mine.some((o) => Math.hypot(o.x - X, o.z - Z) < (o.r + R) * 1.04)) return; mine.push(this.put(type, X, Z, face, c));
    };
    const kind = r(); const mid = CHUNK / 2; const q = Math.floor(r() * 4) * Math.PI / 2;
    const spin = (x, z) => [mid + Math.cos(q) * x - Math.sin(q) * z, mid + Math.sin(q) * x + Math.cos(q) * z];
    if (kind < 0.26) { // a big one with a trail round it
      put(pick(P.xl), ...spin(-2 + r() * 4, -2 + r() * 4), P.road ? 0 : r() * 6.28); const s = pick(P.s); for (let i = 0; i < 9; i++) { const g = (i / 9) * 6.28; put(s, mid + Math.cos(g) * 5.2, mid + Math.sin(g) * 5.2); }
    } else if (kind < 0.5) { // a trail that leads to something good
      const s = pick(P.s); const w = r() * 3; for (let i = 0; i < 8; i++) put(s, ...spin(-5.4 + i * 1.15, Math.sin(i * 0.7 + w) * 1.7)); put(pick(P.m), ...spin(4.8, 0)); put(pick(P.l), ...spin(-2, 4.6), 0);
    } else if (kind < 0.76) { // a row, like a street or a shelf
      const l = pick(P.l); for (let i = 0; i < 3; i++) put(r() < 0.75 ? l : pick(P.m), ...spin(-4.4 + i * 4.4, -3.4), P.road ? 0 : r()); const s = pick(P.s); for (let i = 0; i < 6; i++) put(s, ...spin(-4.5 + i * 1.8, 0.4)); for (let i = 0; i < 2; i++) put(pick(P.m), ...spin(-3 + i * 6, 3.8));
    } else { // a feast
      put(pick(P.m), mid, mid); const s = pick(P.s); for (let i = 0; i < 7; i++) put(s, mid + Math.cos(i * 0.898) * 2.5, mid + Math.sin(i * 0.898) * 2.5); for (let i = 0; i < 3; i++) put(pick(P.m), mid + Math.cos(i * 2.1 + q) * 5.2, mid + Math.sin(i * 2.1 + q) * 5.2);
    }
    for (let i = 0; i < 4; i++) put(pick(P.s), r() * CHUNK, r() * CHUNK);
  }

  put(type, x, z, face, c) { const k = KINDS[type]; const o = { type, r: k.r, hard: k.hard || 0.8, run: k.run || 0, x, z, face, c, hue: Math.abs(Math.sin(x * 12.9 + z * 78.2)) % 1, big: k.r > 2.2 ? 3 : k.r > 1.3 ? 2 : k.r > 0.7 ? 1 : 0, born: this.t, k: 1 }; this.things.push(o); return o; }

  // ---- one moment of play. dir is where the thumb points or null; leap is true when it has just let go; taps counts the kicks while caught
  step(dt, dir, leap, taps = 0) {
    if (this.over) return;
    if (this.grab) { this.wriggle(dt, taps); return; }
    if (this.hold > 0) { this.hold -= dt; return; }
    this.t += dt; this.stay += dt; this.safe = Math.max(0, this.safe - dt); this.rest = Math.max(0, this.rest - dt); this.box = Math.max(0, this.box - dt); this.milk = Math.max(0, this.milk - dt);
    if (this.zoom > 0) { this.zoom -= dt; if (this.zoom <= 0) { this.zoom = 0; this.safe = Math.max(this.safe, 1); this.on('calm'); } } else this.fizz = Math.max(0, this.fizz - dt * 0.03);
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    const T = this.tuning; const top = T.speed * (this.zoom ? 1.4 : 1) * (this.flying ? (this.super ? 1.9 : 1.25 + 0.08 * this.has('wings')) : 1);
    if (dir) this.h = turnTo(this.h, Math.atan2(dir.z, dir.x), dt * (this.flying ? 3 : 9));
    this.speedNow += (top - this.speedNow) * Math.min(1, dt * 9); this.x += Math.cos(this.h) * this.speedNow * dt; this.z += Math.sin(this.h) * this.speedNow * dt;
    if (leap) this.leap();
    if (this.flying) { this.air -= dt; const k = clamp(1 - this.air / this.airs, 0, 1); this.y = Math.sin(k * Math.PI) * (this.super ? 7 : 2.5 + 0.5 * this.has('wings')); if (this.air <= 0) this.land(); }
    // The moon comes along rather than getting lost.
    if (this.moon && Math.hypot(this.moon.x - this.x, this.moon.z - this.z) > 22) { this.moon.x = this.x + Math.cos(this.h) * 14; this.moon.z = this.z + Math.sin(this.h) * 14; this.moon.born = this.t; if (!this.things.includes(this.moon)) this.things.push(this.moon); }
    this.fill(); this.eat(dt); this.chase(dt); this.help(dt); this.fly(dt); this.offer(dt); this.choose(dt); this.use(dt);
    const kg = this.kg; if (kg > this.peak) this.peak = kg;
  }

  leap(far = false) { if (!far && (this.flying || this.rest > 0)) return false; this.super = far; this.airs = this.air = far ? 1.25 : AIR * (1 + 0.28 * this.has('wings')); this.on('leap', far); if (this.has('beans')) { const c = { x: this.x, z: this.z, r: 1.8 + 0.5 * this.has('beans'), t: 0 }; this.clouds.push(c); this.on('toot', c); } return true; }
  land() {
    const far = this.super; this.air = 0; this.y = 0; this.super = false; this.rest = 0.18; const reach = this.R * (far ? 2.7 : 1.45 + 0.3 * this.has('wings')); this.on('land', { far, reach });
    for (const o of this.things) if (Math.hypot(o.x - this.x, o.z - this.z) < reach + o.r * 0.6 && this.fits(o.r, far ? 1.35 : 1.18)) this.gulp(o);
    if (far) { this.safe = Math.max(this.safe, 0.5); if (Math.hypot(this.gran.x - this.x, this.gran.z - this.z) < reach + 1.4 && !(this.wet > 0)) this.bonk(this.gran); for (const f of this.pals) if (Math.hypot(f.x - this.x, f.z - this.z) < reach + 1) this.bonk(f); }
    this.sweep();
  }

  sweep() { if (this.things.some((o) => o.gone)) this.things = this.things.filter((o) => !o.gone); }

  eat(dt) {
    const { R } = this; const low = !this.flying; const pull = this.milk > 0 ? 5.5 : (this.zoom ? 1.5 : 0.35) + 1.3 * this.has('magnet');
    for (const o of this.things) {
      const dx = o.x - this.x; const dz = o.z - this.z; const d = Math.hypot(dx, dz);
      if (o.run && d < 26) { const near = d < 5 + R; if (near && o.big < 2 && KINDS[o.type].run) { o.face = turnTo(o.face, Math.atan2(dz, dx), dt * 5); o.scared = 1; } else o.scared = 0; const v = o.run * (near ? 1 : 0.35); o.x += Math.cos(o.face) * v * dt; o.z += Math.sin(o.face) * v * dt; }
      if (d > R + o.r + 6) continue;
      const fits = this.zoom > 0 || this.fits(o.r);
      if (fits && d < R * 0.95 + o.r * 0.45 + (low ? 0 : -0.3)) { if (low || o.r > 1.4 || this.y < 1.2) { this.gulp(o); continue; } }
      if (fits && o.r < R * 0.8 && d < R + pull && low) { const k = Math.min(1, dt * (this.milk > 0 ? 5 : 9)); o.x -= dx * k; o.z -= dz * k; }
      if (!fits && low) { const wall = R * 0.72 + o.r * o.hard; if (d < wall && d > 0.01) { const nx = dx / d; const nz = dz / d; this.x = o.x - nx * wall; this.z = o.z - nz * wall; // slide round it instead of sticking
        const side = Math.cos(this.h) * -nz + Math.sin(this.h) * nx; const into = Math.cos(this.h) * nx + Math.sin(this.h) * nz; if (into > 0.3) { const w = (side < 0 ? -1 : 1) * T_SLIDE * this.speedNow * into * dt; this.x -= nz * w; this.z += nx * w; } if (!o.knock || this.t - o.knock > 0.6) { o.knock = this.t; this.on('bump', o); } } }
    }
    this.sweep();
  }

  // kit: the kitten that ate it, if it was not the cat. meat: how big it was before the laser.
  gulp(o, kit = null) {
    if (o.gone) return; o.gone = true; const crumb = o.r < 0.3; const worth = (crumb ? 0.25 : clamp(((o.meat || o.r) / 0.45) ** 1.6, 0.7, 9)) * (this.zoom ? 0.55 : 1) * (kit || o.meat ? 0.6 : 1);
    if (!crumb) { if (!kit) { this.combo++; this.comboT = 1.5; } this.total++; if (!o.old) this.eaten[o.type] = (this.eaten[o.type] || 0) + 1; }
    this.grown += worth; const need = this.at.need * (this.tuning.appetite || 1) * (this.place === LAST ? 1 + this.might * (0.12 + 0.08 * this.loop) : 1); // powers must not blow the weights up
    this.p += (worth * (1 + Math.min(40, this.combo) * 0.008)) / need; if (!this.zoom) this.fizz += (crumb ? 0.002 : 0.013 + o.big * 0.01) * (this.place < 2 ? 1.8 : 1) * (1 + 0.12 * this.has('chili')) * (kit || o.meat ? 0.4 : 1) / (this.place === LAST ? 1 + this.might * 0.1 : 1);
    this.on('eat', { o, crumb, combo: this.combo, kit });
    if (o.type === 'moon') { this.won = true; this.moon = null; this.on('moon'); this.up(); return; }
    if (this.fizz >= 1 && !this.zoom) this.zoomies();
    if (this.p >= 1) { if (this.place === LAST - 1) { this.p = 1; if (!this.moon) { const a = this.h; this.moon = this.put('moon', this.x + Math.cos(a) * 13, this.z + Math.sin(a) * 13, 0, null); this.moon.r = 1.45; this.moon.big = 3; this.on('moonfall', this.moon); } } else this.up(); }
  }

  zoomies() { this.zoom = this.zoomFor = 5 + 0.9 * this.has('chili'); this.fizz = 0; this.safe = Math.max(this.safe, 0.3); this.on('zoomies'); }

  // Too big for this place: burp, and everything around is suddenly small.
  up() {
    const g = GROW; if (this.place < LAST) { this.place++; } else this.loop++;
    const { x, z } = this; this.things = this.things.filter((o) => !o.gone && Math.hypot(o.x - x, o.z - z) < 30);
    for (const o of this.things) { o.x = x + (o.x - x) / g; o.z = z + (o.z - z) / g; o.r /= g; o.k /= g; o.c = null; o.old = true; o.run /= g; o.big = o.r > 1.3 ? 2 : o.r > 0.7 ? 1 : 0; }
    this.chunks.clear(); this.box = 0; this.p = 0; this.stay = 0; this.shots = []; this.pals = []; this.treats = []; this.moon = null; this.hearts = Math.min(HEARTS, this.hearts + 1); this.safe = 2.5; this.palIn = 10; this.treatIn = this.place === 1 ? 4 : 6; this.fill(8.5);
    for (const k of this.kits) { k.x = x + (k.x - x) / g; k.z = z + (k.z - z) / g; k.go = null; } this.clouds = []; this.picks = []; if (!this.loop) this.owed = Math.min(3, this.owed + 1); this.pickIn = 3.2; this.half = false;
    this.gran = this.enter({ wait: 2.2 }); this.on('up', { place: this.place, loop: this.loop });
  }

  hurt(by) {
    if (this.safe > 0 || this.zoom > 0 || this.over || this.grab) return false;
    if (this.has('pan') && this.panIn <= 0) { this.panIn = (28 - 6 * this.has('pan')) * (this.place === LAST ? 2 : 1); this.safe = 1.4; this.on('clang', { by }); return true; }
    this.hearts--; this.safe = 2.6; this.p = Math.max(this.moon ? 0.9 : 0, this.p - 0.05); this.combo = 0; this.fizz *= 0.5; this.by = by; const last = this.hearts <= 0; if (last && this.wriggles > 0 && this.place < LAST) this.catch_(); this.on('hurt', { by }); if (this.grab) this.on('grab', this.grab); else if (last) { this.over = true; this.on('over'); } return true;
  }

  // Out of hearts, once a run and never in space, where the records are made: Grandma holds the cat over a bath, and every kick lifts it.
  catch_() {
    this.wriggles--; this.grab = { t: 0, lift: 0.5, kick: 0 }; this.air = this.y = 0; this.super = false; this.box = this.milk = 0; this.shots = []; this.pals = []; this.clouds = [];
    for (const o of this.things) if (o.type !== 'moon') { const dx = Math.abs(o.x - this.x); const dz = o.z - this.z; if (dx < o.r + 3 && dz > -o.r - 3.4 && dz < o.r + 5) { o.gone = true; this.on('poof', o); } }
  }
  wriggle(dt, taps) {
    const g = this.grab; g.t += dt; g.kick = Math.max(0, g.kick - dt * 5); if (taps) { g.kick = 1; g.lift += 0.12 * taps; this.on('kick', g); }
    if (g.t > 0.9) g.lift -= dt * (0.15 + 0.03 * this.place) * this.ease * (1 + (g.t - 0.9) * 0.1);
    if (g.lift >= 1) { this.grab = null; this.hearts = 1; this.wet = 2.2; this.leap(true); this.zoomies(); this.on('free'); } else if (g.lift <= 0) { g.lift = 0; this.over = true; this.on('over'); }
  }

  bonk(f) { if (f.daze > 0) return; f.daze = 3.2; f.fling = 1; f.fa = Math.atan2(f.z - this.z, f.x - this.x); this.bonks++; f.mood = 'chase'; f.jet = 0; this.p = Math.min(0.999, this.p + 0.02); this.on('bonk', f); }

// Gentler for a player whose runs end early, and in the first places.
  get easy() { return this.place < 3 ? this.ease : Math.min(1, this.ease + 0.1); }

  // ---- Grandma
  chase(dt) {
    if (this.wet > 0) { this.wet -= dt; if (this.wet <= 0) this.gran = this.enter({ wait: 0 }); return; }
    const g = this.gran; const T = this.tuning; g.t += dt; if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) this.on('gran', g); if (g.type !== 'foot') return; }
    let dx = this.x - g.x; let dz = this.z - g.z; let d = Math.hypot(dx, dz) || 1;
    if (g.fling > 0) { g.fling -= dt; g.x += Math.cos(g.fa) * 16 * dt; g.z += Math.sin(g.fa) * 16 * dt; }
    if (g.daze > 0) { g.daze -= dt; return; }
    if (d > 21) { const a = this.h + (this.rand() - 0.5) * 2.6; g.x = this.x + Math.cos(a) * 15; g.z = this.z + Math.sin(a) * 15; g.h = a + Math.PI; g.v = 0; dx = this.x - g.x; dz = this.z - g.z; d = 15; }
    if (this.box > 0) { g.v *= 0.94; g.x += Math.cos(g.h) * g.v * dt; g.z += Math.sin(g.h) * g.v * dt; g.lost = true; return; } g.lost = false;
    const hot = 1 + this.heat * 0.09; const top = T.speed * g.speed * T.grandma * hot * this.easy;
    if (g.mood === 'jet') return this.jet(g, dt);
    const want = Math.atan2(dz, dx) + g.side; g.side *= 0.98; g.h = turnTo(g.h, want, g.turn * dt); g.v += (top * (g.mood === 'aim' ? 0.25 : 1) - g.v) * Math.min(1, dt * 2.5);
    if (g.type === 'heli') { const k = Math.min(1, dt * 1.6); g.vx = (g.vx || 0) + (dx / d * top - (g.vx || 0)) * k; g.vz = (g.vz || 0) + (dz / d * top - (g.vz || 0)) * k; if (d > 3) { g.x += g.vx * dt; g.z += g.vz * dt; } } else if (g.type !== 'robot') { g.x += Math.cos(g.h) * g.v * dt; g.z += Math.sin(g.h) * g.v * dt; }
    if (g.solid) for (const o of this.things) if (o.r > 1.35 && Math.hypot(o.x - g.x, o.z - g.z) < o.r * o.hard + g.r * 0.6) { const a = Math.atan2(g.z - o.z, g.x - o.x); const w = o.r * o.hard + g.r * 0.62; g.x = o.x + Math.cos(a) * w; g.z = o.z + Math.sin(a) * w; if (g.v > top * 0.6 && Math.cos(a - g.h) < -0.6 && g.type !== 'foot') { g.daze = 1.5; g.v = 0; g.side = this.rand() < 0.5 ? 1.3 : -1.3; this.on('crash', g); return; } g.side = g.side || (this.rand() < 0.5 ? 0.9 : -0.9); }
    if (!g.air && g.type !== 'robot' && d < this.R * 0.58 + g.r * 0.6) { if (this.zoom > 0) return this.bonk(g); if (this.y < 1) { if (this.hurt(g.type)) { g.daze = 2; g.v = 0; } } } else if (this.zoom > 0 && d < this.R + g.r && g.type !== 'heli' && g.type !== 'ufo') return this.bonk(g);
    g.next -= dt * (1 + this.heat * 0.35) * this.easy; if (g.next > 0 || d > 17) return;
    g.next = g.every * (0.85 + this.rand() * 0.3);
    const lead = 0.25 + this.rand() * 0.85; const aim = (k, off = 0, r = 1.15) => this.shoot(g, this.x + Math.cos(this.h) * T.speed * k + Math.cos(this.h + 1.57) * off, this.z + Math.sin(this.h) * T.speed * k + Math.sin(this.h + 1.57) * off, r + this.R * 0.18);
    if (g.type === 'foot' || g.type === 'bike') aim(lead).wait *= g.type === 'foot' ? 1.15 : 1;
    if (g.type === 'scooter') { aim(lead, -1.5); aim(lead + 0.12, 1.5); }
    if (g.type === 'engine') { g.mood = 'jet'; g.aim = 0.95; g.jet = 0; g.jh = Math.atan2(dz, dx); this.on('aim', g); }
    if (g.type === 'heli') for (let i = 0; i < 3; i++) this.shoot(g, this.x + Math.cos(this.h) * (1.5 + i * 2.9) + (this.rand() - 0.5) * 1.5, this.z + Math.sin(this.h) * (1.5 + i * 2.9) + (this.rand() - 0.5) * 1.5, 1.45, 0.95 + i * 0.16, 'water');
    if (g.type === 'robot') { const go = Math.min(8.5, d); const far = Math.max(0, d - 1); const k = far > 0 ? Math.min(go, far) / d : 0; g.to = [g.x + dx * k + Math.cos(this.h) * 1.6, g.z + dz * k + Math.sin(this.h) * 1.6]; g.from = [g.x, g.z]; g.hop = 0; this.shoot(g, g.to[0], g.to[1], 2.1, 1.0, 'stomp'); if (this.rand() < 0.25 + this.heat * 0.25) aim(1.15, (this.rand() < 0.5 ? -1 : 1) * (2.4 + this.rand() * 2), 1.45); }
    if (g.type === 'ufo') { this.shots.push({ type: 'beam', x: g.x, z: g.z, r: 1.9, t: 0, wait: 1, life: 3.6 }); this.on('aim', g); }
  }

  jet(g, dt) {
    if (g.aim > 0) { g.aim -= dt; if (g.aim > 0.4) g.jh = turnTo(g.jh, Math.atan2(this.z - g.z, this.x - g.x), dt * 2.5); if (g.aim <= 0) { g.jet = 1.1; this.on('jet', g); } g.h = turnTo(g.h, g.jh, dt * 2); return; }
    g.jet -= dt; const dx = this.x - g.x; const dz = this.z - g.z; const along = dx * Math.cos(g.jh) + dz * Math.sin(g.jh); const off = Math.abs(-dx * Math.sin(g.jh) + dz * Math.cos(g.jh));
    if (along > 0 && along < 13 && off < 0.6 + this.R * 0.5 && this.y < 1) this.hurt('water'); if (g.jet <= 0) { g.mood = 'chase'; g.jet = 0; }
  }

  shoot(g, x, z, r, wait = 0.95, type = 'sandal') { const w = wait / this.easy; const s = { type, x, z, r, t: 0, wait: w, life: w + 0.45, from: [g.x, g.z], id: Math.floor(this.rand() * 1e6) }; this.shots.push(s); this.on('throw', s); return s; }

  fly(dt) {
    for (const s of this.shots) {
      s.t += dt; const d = Math.hypot(s.x - this.x, s.z - this.z); const reach = s.r + this.R * 0.32;
      if (s.type === 'beam') { const g = this.gran; if (g.daze > 0) { s.t = 99; continue; } s.x = g.x; s.z = g.z; if (s.t > s.wait && d < reach && this.y < 1) this.hurt('beam'); continue; }
      if (s.type === 'stomp') { const g = this.gran; const k = clamp(s.t / s.wait, 0, 1); if (g.type === 'robot' && g.daze <= 0) { g.x = g.from[0] + (g.to[0] - g.from[0]) * k; g.z = g.from[1] + (g.to[1] - g.from[1]) * k; g.lift = Math.sin(k * Math.PI) * 2; } if (this.zoom && s.t < s.wait && d < this.R + 1) { this.bonk(g); s.t = 99; s.done = true; continue; } }
      if (!s.done && s.t >= s.wait) { s.done = true; let hit = false; if (d < reach && this.y < 1.1) hit = this.hurt(s.type); this.on('smack', s); if (!hit && d < reach + 1.5) { this.dodged++; if (!this.zoom) this.fizz = Math.min(0.99, this.fizz + 0.07); this.on('dodge', s); } }
    }
    this.shots = this.shots.filter((s) => s.t < Math.max(s.life, s.type === 'beam' ? 0 : s.wait + 0.45));
  }

  // ---- Grandma's helpers
  help(dt) {
    const kind = this.at.pal; const T = this.tuning;
    if (kind) {
      this.palIn -= dt * (1 + this.heat * 0.5); const K = PALS[kind];
      if (this.palIn <= 0 && this.pals.length < (K.way === 'follow' ? 2 : 1) + Math.floor(this.heat)) {
        this.palIn = K.way === 'follow' ? 6 : 7; const a = this.h + (this.rand() < 0.5 ? 1 : -1) * (0.5 + this.rand() * 1.1);
        this.pals.push({ ...K, type: kind, x: this.x + Math.cos(a) * 11, z: this.z + Math.sin(a) * 11, h: a + Math.PI, mood: K.way === 'follow' ? 'follow' : 'come', t: 0, life: 9, daze: 0 }); this.on('pal', kind);
      }
    }
    for (const f of this.pals) {
      f.t += dt; const dx = this.x - f.x; const dz = this.z - f.z; const d = Math.hypot(dx, dz) || 1;
      if (f.fling > 0) { f.fling -= dt; f.x += Math.cos(f.fa) * 18 * dt; f.z += Math.sin(f.fa) * 18 * dt; if (f.fling <= 0) f.life = 0; continue; }
      if (f.way === 'follow') { f.life -= dt; const v = T.speed * 0.64 * this.easy; f.h = turnTo(f.h, Math.atan2(dz, dx), dt * 2.6); if (this.box <= 0) { f.x += Math.cos(f.h) * v * dt; f.z += Math.sin(f.h) * v * dt; } }
      else if (f.mood === 'come') { f.h = turnTo(f.h, Math.atan2(dz, dx), dt * 4); if (d > 8.5) { f.x += Math.cos(f.h) * T.speed * 1.15 * dt; f.z += Math.sin(f.h) * T.speed * 1.15 * dt; } else { f.mood = 'aim'; f.t = 0; this.on('aim', f); } }
      else if (f.mood === 'aim') { if (f.t < 0.5) f.h = turnTo(f.h, Math.atan2(dz + Math.sin(this.h) * 2, dx + Math.cos(this.h) * 2), dt * 4); if (f.t > (f.type === 'plane' ? 1.15 : 0.95) / this.easy) { f.mood = 'dash'; f.t = 0; this.on('dash', f); } }
      else if (f.mood === 'dash') { f.x += Math.cos(f.h) * 17 * dt; f.z += Math.sin(f.h) * 17 * dt; if (f.t > 1.15) { f.n = (f.n || 0) + 1; if (f.n > 1 || f.type === 'plane' || f.type === 'comet') f.life = 0; else { f.mood = 'come'; f.t = 0; } } }
      if (d > 30) f.life = 0;
      if (d < this.R * 0.62 + f.r * 0.65) { if (this.zoom > 0) this.bonk(f); else if (this.y < 1 && f.mood !== 'aim' && this.hurt(f.type)) f.life = Math.min(f.life, 1.2); }
    }
    this.pals = this.pals.filter((f) => f.life > 0);
  }

  // ---- powers: three on the floor, side by side so all can be seen, and only one to take
  choose(dt) {
    if (this.place >= 2 && this.place < LAST && !this.half && this.p > 0.5) { this.half = true; this.owed = Math.min(3, this.owed + 1); }
    this.pickIn -= dt;
    if (this.owed > 0 && !this.picks.length && this.pickIn <= 0 && !this.moon && !this.super && !this.zoom) {
      const can = POWERS.filter((k) => this.has(k) < LEVELS); if (!can.length) return; const few = !this.taught && !this.might ? can.splice(0, 3) : [];
      while (few.length < 3 && can.length) few.push(can.splice(Math.floor(this.rand() * can.length), 1)[0]); this.owed--; this.picks = few.map((type) => ({ type, t: 0 })); this.lineUp(); this.on('picks', this.picks);
    }
    const { picks } = this; if (!picks.length) return; for (const o of picks) o.t += dt; if (this.moon) return;
    if (Math.hypot(picks[picks.length >> 1].x - this.x, picks[0].z - this.z) > 17) this.lineUp();
    for (const o of picks) if (Math.hypot(o.x - this.x, o.z - this.z) < this.R * 0.7 + 1 && this.y < 3) { this.power[o.type] = this.has(o.type) + 1; this.picks = []; this.pickIn = 5; if (o.type === 'pan') this.panIn = 0; if (o.type === 'kitten') this.kits.push({ x: o.x, z: o.z, h: this.h, go: null, n: this.kits.length }); this.on('power', o); return; }
  }
  lineUp() {
    const down = Math.sin(this.h) > 0.5; const gap = down ? 3.2 : 3.9; let best = 1e9; let x = 0; let z = 0; // less of the floor shows below the cat than above it
    const hides = (o, X, Z) => o.type !== 'moon' && !this.fits(o.r) && [-gap, 0, gap].some((q) => Math.abs(o.x - X - q) < o.r + 0.8 && o.z - Z > -o.r - 0.9 && o.z - Z < o.r + 2.2);
    for (const b of down ? [5, 5.8] : [-8, -7.2]) for (const a of [0, 1.5, -1.5]) { const X = this.x + Math.cos(this.h) * 2 + a; const Z = this.z + b; const n = this.things.filter((o) => hides(o, X, Z)).length + Math.abs(a) * 0.1; if (n < best) { best = n; x = X; z = Z; } }
    for (const o of this.things) if (hides(o, x, z)) { o.gone = true; this.on('poof', o); } this.sweep(); // whatever still stands in the way goes up in smoke
    this.picks.forEach((o, i) => { o.x = x + (i - 1) * gap; o.z = z; o.t = 0; });
  }

  use(dt) {
    this.panIn = Math.max(0, this.panIn - dt); const L = this.has('laser');
    if (L) { this.zapIn -= dt; if (this.zapIn <= 0) { let o = null; let near = 10; for (const q of this.things) { const d = Math.hypot(q.x - this.x, q.z - this.z) - q.r; if (!q.gone && q.type !== 'moon' && !this.fits(q.r) && d < near) { near = d; o = q; } } this.zapIn = o ? [0, 3.4, 2.3, 1.5][L] : 0.3; if (o) { const k = (this.R * 0.7) / o.r; o.meat = o.r; o.r *= k; o.k *= k; o.big = o.r > 1.3 ? 2 : o.r > 0.7 ? 1 : 0; this.on('zap', o); } } }
    const v = this.tuning.speed * 1.35;
    for (const k of this.kits) {
      if (k.go && (k.go.gone || Math.hypot(k.go.x - this.x, k.go.z - this.z) > 9)) k.go = null; k.look = (k.look || 0) - dt;
      if (!k.go && k.look <= 0) { k.look = 0.35; let near = 4; for (const o of this.things) { if (o.gone || o.r < 0.3 || o.r > this.R * 0.62 || this.kits.some((q) => q.go === o) || Math.hypot(o.x - this.x, o.z - this.z) > 6) continue; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < near) { near = d; k.go = o; } } }
      const x = k.go ? k.go.x : this.x - Math.cos(this.h + (k.n - 1) * 0.6) * (1.6 + this.R); const z = k.go ? k.go.z : this.z - Math.sin(this.h + (k.n - 1) * 0.6) * (1.6 + this.R); const d = Math.hypot(x - k.x, z - k.z);
      if (d > 0.1) { k.h = turnTo(k.h, Math.atan2(z - k.z, x - k.x), dt * 12); const s = Math.min(d, v * (d > 8 ? 2.5 : 1) * dt); k.x += ((x - k.x) / d) * s; k.z += ((z - k.z) / d) * s; } if (k.go && d < 0.5) { this.gulp(k.go, k); k.go = null; k.look = 0.25; if (this.pickIn === 3.2) return; }
    }
    if (this.kits.length) this.sweep();
    for (const c of this.clouds) { c.t += dt; const g = this.gran; if (g.daze <= 0 && !(g.wait > 0) && !(g.nose > this.t) && Math.hypot(g.x - c.x, g.z - c.z) < c.r + g.r * 0.5) { g.daze = 1.2 + 0.4 * this.has('beans'); g.nose = this.t + 6; g.v = 0; g.mood = 'chase'; g.jet = 0; this.on('stink', g); } for (const f of this.pals) if (!(f.fling > 0) && Math.hypot(f.x - c.x, f.z - c.z) < c.r) this.bonk(f); }
    this.clouds = this.clouds.filter((c) => c.t < 2);
  }

  // ---- things cats cannot resist
  offer(dt) {
    this.treatIn -= dt; if (this.picks.length) this.treatIn = Math.max(this.treatIn, 2);
    if (this.treatIn <= 0) {
      this.treatIn = 9 + this.rand() * 4; const can = Object.keys(TREATS).filter((k) => TREATS[k] <= this.place || this.taught); let type = can[Math.floor(this.rand() * can.length)];
      if (!this.taught && this.place === 1 && !this.tasted) { this.tasted = true; type = 'nip'; } else if (this.hearts < HEARTS && this.rand() < 0.3) type = 'heart'; const a = this.h + (this.rand() - 0.5) * 0.7; this.treats.push({ type, x: this.x + Math.cos(a) * 12, z: this.z + Math.sin(a) * 12, t: 0 });
      this.on('treat', type);
    }
    for (const o of this.treats) {
      o.t += dt; const d = Math.hypot(o.x - this.x, o.z - this.z); if (d > this.R * 0.8 + 0.9 || this.y > 1.6) continue; o.gone = true;
      if (o.type === 'box') { this.box = 5; this.gran.mood = 'chase'; this.gran.jet = 0; } if (o.type === 'nip') this.zoomies(); if (o.type === 'milk') this.milk = 7; if (o.type === 'heart') this.hearts = Math.min(HEARTS, this.hearts + 1); if (o.type === 'cuke') { this.air = 0; this.leap(true); }
      this.on('got', o);
    }
    this.treats = this.treats.filter((o) => !o.gone && o.t < 14);
  }
}
