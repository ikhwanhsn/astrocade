// The ride itself: bike, traffic, hazards, horn and score. It draws nothing, so test/bots.mjs can ride it fast.
// s runs along the road in metres, x across it. Traffic keeps left: negative x is the kerb side.
export const LANES = [-3.3, 0, 3.3];
export const EDGE = 5.25;
const HALF = 0.3;
// What one coin on the road pays. Every whole row moves up a step; a fall starts again from the first.
export const COINS = [100, 200, 500];
export const ROW = 5;
const LONG = 0.92;
const SEEN = 135;

export const KINDS = {
  mpv: { w: 1.74, l: 4.2, v: 1 }, hatch: { w: 1.66, l: 3.6, v: 1.05 }, taksi: { w: 1.7, l: 4.2, v: 1.08 }, angkot: { w: 1.66, l: 3.8, v: 0.9 },
  bajaj: { w: 1.3, l: 2.55, v: 0.85 }, bus: { w: 2.4, l: 9.1, v: 0.75, slow: true }, metro: { w: 2.08, l: 6.3, v: 0.85, slow: true },
  truk1: { w: 2.2, l: 6.2, v: 0.75, slow: true }, truk2: { w: 2.2, l: 6.2, v: 0.75, slow: true }, pickup: { w: 1.66, l: 4.2, v: 0.95 },
  npc_matik: { w: 0.66, l: 1.8, bike: true }, npc_bonceng: { w: 0.66, l: 1.8, bike: true }, npc_kerupuk: { w: 1.05, l: 1.8, bike: true },
  gerobak_bakso: { w: 1.1, l: 2.4, v: 0.25, cart: true }, gerobak_nasgor: { w: 1.1, l: 2.4, v: 0.25, cart: true }, gerobak_kelapa: { w: 1.1, l: 2.4, v: 0.25, cart: true },
};

export const BIKES = {
  bebek: { top: 1, pull: 1, turn: 1, stop: 1 },
  matik: { top: 1, pull: 1.2, turn: 1.08, stop: 1 },
  klasik: { top: 0.94, pull: 0.95, turn: 0.98, stop: 1.12, calm: 1 },
  trail: { top: 1.06, pull: 1.1, turn: 1.1, stop: 0.95, rough: true },
};

// Hazards that traffic may drive over or through.
const LOOSE = { lubang: 1, ayam: 1, banjir: 1, gerimis: 1, mobil: 1, konvoi: 1 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Sim {
  constructor(ride, { bike = 'bebek', tuning = {}, easy = false, first = false, coins = false, seed = 1, on = () => {} } = {}) {
    this.ride = ride;
    this.rnd = dice(seed);
    this.on = on;
    this.bike = BIKES[bike] || BIKES.bebek;
    this.cruise = (tuning.speed ?? 15) * (easy ? 0.82 : 1);
    this.crowd = tuning.density ?? 1;
    this.hornMax = 4;
    this.charge = 4;
    this.chances = (tuning.chances ?? 3) + (easy ? 1 : 0);
    this.t = 0;
    this.s = 0; this.x = 1.65; this.aim = 1.65; this.v = 0; this.vx = 0; this.air = 0; this.wobble = 0; this.sway = 0;
    this.state = 'jalan';
    this.wait = 0; this.ghost = 0;
    this.combo = 0; this.comboT = 0; this.best = 0;
    this.points = 0; this.selips = 0; this.scrapes = 0; this.honks = 0; this.crashes = 0; this.calm = 0;
    this.cars = []; this.people = []; this.fixed = []; this.zones = [];
    this.angry = 0; this.hornCd = 0; this.sinceHorn = 99;
    this.nextAct = 3; this.id = 0;
    this.front = [0, 0, 0]; this.bikeFront = 30;
    this.planned = [...(ride.events || [])].map((e) => ({ ...e })).sort((a, b) => a.at - b.at);
    this.endlessAt = 90; this.odd = 0;
    // Coins have dice of their own, so they never change the traffic, and they pay money, never points.
    this.coins = []; this.worth = 0; this.rowAt = coins ? 15 : Infinity; this.rowX = 1.65; this.luck = dice(seed + 77);
    this.rain = 0;
    // Someone's very first metres: bumping into things slows the bike but does not bring it down.
    this.soft = first ? 100 : ride.gentle ? 60 : 0;
    // A gentle errand: drivers rarely do anything sudden and leave more room, brushes do not add up to a fall and late braking is a bump.
    this.kind = !!ride.gentle;
    LANES.forEach((_, i) => { this.front[i] = 16 + this.rnd() * 10 + (i === 1 ? 6 : 0); });
    this.fill(true);
  }

  // Difficulty between 0 and 1. A mission names its own; the endless ride climbs.
  get heat() { return this.ride.endless ? Math.min(1, 0.2 + this.s / 2000) : this.ride.heat; }
  get mult() { return Math.min(5, 1 + Math.floor(this.combo / 4)); }
  // Past the arch the road is clear, so arriving can roll straight on.
  get end() { return this.ride.endless ? Infinity : this.ride.len + 6; }
  get oncoming() { return this.look().twoWay; }
  look(s = this.s) { return this.ride.lookAt ? this.ride.lookAt(s) : this.ride; }

  pick(list) { return list[Math.floor(this.rnd() * list.length)]; }

  fill(first) {
    const far = this.s + SEEN;
    const heat = this.heat;
    for (let i = 0; i < 3; i++) {
      const against = i === 2 && this.look(far).twoWay;
      let edge = this.front[i];
      // Cars drive on after they spawn, so the free road starts after the furthest one.
      for (const c of this.cars) if (c.lane === i && !c.k.bike && c.dir === (against ? -1 : 1)) edge = Math.max(edge, c.s + c.k.l / 2 + 2);
      if (!first) edge = Math.max(edge, far - 12);
      while (edge < far) {
        const kind = this.pick(this.look(edge).mix);
        const k = KINDS[kind];
        const gap = against ? 26 + this.rnd() * 44 : (k.slow ? 3 : 1.7) + (this.rnd() * (5.8 - heat * 2.8) + (this.rnd() < 0.15 ? 7 : 0)) / this.crowd + (this.kind ? 2.5 : 0);
        const s = edge + gap + k.l / 2;
        this.front[i] = edge = s + k.l / 2;
        if (this.reserved(s, k.l) || s > this.end) continue;
        if (k.cart && i !== 0) continue;
        this.car(kind, i, s, against ? -1 : 1);
      }
    }
    if (this.bikeFront < far) {
      this.bikeFront = Math.max(this.bikeFront, first ? 30 : far - 5) + (34 - heat * 14) * (0.6 + this.rnd() * 0.8);
      const gap = this.look(this.bikeFront).twoWay ? -1.65 : this.rnd() < 0.5 ? -1.65 : 1.65;
      if (!this.reserved(this.bikeFront, 4) && this.bikeFront < this.end) {
        const c = this.car(this.pick(['npc_matik', 'npc_matik', 'npc_bonceng', 'npc_kerupuk']), gap < 0 ? 0.5 : 1.5, this.bikeFront, 1);
        c.x = c.home = c.tx = gap;
      }
    }
  }

  reserved(s, l) {
    return this.planned.some((e) => !LOOSE[e.type] && Math.abs(e.at - s) < l / 2 + (e.type === 'galian' ? 9 : 5)) || this.fixed.some((f) => !LOOSE[f.type] && Math.abs(f.s - s) < l / 2 + 6);
  }

  car(kind, lane, s, dir) {
    const k = KINDS[kind];
    const home = k.bike ? 0 : LANES[lane] + (this.rnd() - 0.5) * 0.16 - (k.cart ? 1.1 : 0);
    const c = { id: ++this.id, kind, k, lane, dir, s, x: home, home, tx: home, v: dir < 0 ? 7 : 3, own: 0.85 + this.rnd() * 0.3, blink: 0, brake: false, act: null, actT: 0, door: 0, yieldT: 0, yieldX: 0, hurry: 0, tone: this.rnd(), near: 9, counted: false, cool: 0 };
    this.cars.push(c);
    return c;
  }

  flow(c) {
    if (c.dir < 0) return 7.5 * c.own;
    const { flow } = this.look(c.s);
    if (c.k.bike) return (flow + 3.6) * c.own;
    const wave = 0.56 + 0.62 * Math.sin(c.s / 38 + this.t * 0.16 + c.lane * 2.1);
    return clamp(flow * wave, 0, 9) * c.k.v * c.own;
  }

  step(dt, input) {
    this.t += dt;
    if (this.state === 'habis' || this.state === 'sampai') { this.v = Math.max(this.state === 'sampai' ? 6 : 0, this.v - 9 * dt); this.s += this.v * dt; this.traffic(dt); return; }
    this.events(dt);
    this.fill(false);
    this.traffic(dt);
    this.walkers(dt);
    this.horn(dt, input);
    this.ridePart(dt, input);
    this.touch(dt);
    this.pickup();
    this.direct(dt);
    this.cars = this.cars.filter((c) => c.s > this.s - 26 && c.s < this.s + SEEN + 40);
    this.coins = this.coins.filter((c) => c.s > this.s - 8);
    this.fixed = this.fixed.filter((f) => f.s + (f.len || 0) > this.s - 26);
    this.people = this.people.filter((p) => p.s > this.s - 16 && !p.gone);
    if (!this.ride.endless && this.s >= this.ride.len) { this.state = 'sampai'; this.on('sampai'); }
  }

  ridePart(dt, input) {
    if (this.state === 'jatuh') {
      this.v = Math.max(0, this.v - 16 * dt);
      this.s += this.v * dt;
      this.wait -= dt;
      if (this.wait <= 0) this.stand();
      return;
    }
    const b = this.bike;
    const zone = this.fixed.find((f) => f.type === 'banjir' && this.s > f.s && this.s < f.s + f.len);
    if (!!zone !== !!this.wet) { this.wet = !!zone; this.on('air', { in: this.wet }); }
    let top = this.cruise * b.top * (this.ride.endless ? 1 + Math.min(0.6, this.s / 5000) : this.ride.pace ?? 1);
    if (zone) top *= b.rough ? 0.8 : 0.66;
    if (this.wobble > 0) top *= 0.8;
    this.braking = !!input.brake;
    if (input.brake) this.v = Math.max(0, this.v - 15.5 * b.stop * dt);
    else if (this.v < top) this.v = Math.min(top, this.v + 7.2 * b.pull * (1.12 - this.v / top) * dt);
    else this.v = Math.max(top, this.v - 6 * dt);
    this.aim = clamp(this.aim + (input.dx || 0), -EDGE + HALF, EDGE - HALF);
    const swift = Math.min(7.4, 0.9 + 0.58 * this.v) * b.turn;
    const want = clamp((this.aim - this.x) * 9.5, -swift, swift);
    this.vx += clamp(want - this.vx, -46 * dt, 46 * dt);
    this.x += this.vx * dt;
    // Holding a target the bike cannot reach while it stands still feels like lag, so it follows.
    if (this.v < 1) this.aim += (this.x - this.aim) * Math.min(1, dt * 3);
    if (Math.abs(this.x) > EDGE - HALF - 0.01) { this.x = clamp(this.x, -EDGE + HALF, EDGE - HALF); this.vx = 0; this.v *= 1 - 0.7 * dt; }
    this.s += this.v * dt;
    this.points += this.v * dt * 0.5;
    this.wobble = Math.max(0, this.wobble - dt);
    this.ghost = Math.max(0, this.ghost - dt);
    this.sway = Math.max(0, this.sway - dt);
    this.air = Math.max(0, this.air - dt);
    this.calm += dt;
    const held = this.fixed.some((f) => f.type === 'palang' && f.shut && f.s - this.s < 45 && f.s > this.s) || this.people.some((p) => p.walk && p.s - this.s < 12 && p.s > this.s && this.v < 3);
    if (this.combo > 0 && !held) { this.comboT -= dt; if (this.comboT <= 0) this.lose('waktu'); }
  }

  lose(why) {
    if (this.combo > 2) this.on('putus', { combo: this.combo, why });
    this.combo = 0;
  }

  award(name, base, extra = {}) {
    this.combo++;
    this.best = Math.max(this.best, this.combo);
    this.comboT = 5.2;
    if (this.combo % 10 === 0) { const bonus = this.combo * 25; this.points += bonus; this.charge = this.hornMax; this.on('puncak', { combo: this.combo, bonus }); }
    const gain = base * this.mult;
    this.points += gain;
    this.on('nilai', { name, gain, combo: this.combo, ...extra });
  }

  // Front of the bike into the back of something, or a brush along its side.
  touch(dt) {
    if (this.state !== 'jalan') return;
    let clear = true;
    for (const c of this.cars) {
      const dx = Math.abs(c.x - this.x) - c.k.w / 2 - HALF;
      const ds = Math.abs(c.s - this.s) - c.k.l / 2 - LONG;
      const beside = ds < 0;
      if (beside) c.near = Math.min(c.near, dx);
      if (beside && dx < 0) {
        clear = false;
        if (!this.ghost) this.hit(c, c.wasBeside || dx > -0.17);
      }
      // A pass counts once the bike's nose is past the other's middle.
      if (beside && !c.counted && c.dir > 0 && this.s + LONG > c.s + c.k.l * 0.2) {
        c.counted = true;
        const fast = this.v - c.v;
        if (c.near >= 0 && c.near < 0.62 && fast > 3.2 && !this.ghost && !c.bumped) this.pass(c);
      }
      if (beside && !c.counted && c.dir < 0 && c.s < this.s) { c.counted = true; if (c.near >= 0 && c.near < 0.7 && !this.ghost && !c.bumped) this.pass(c); }
      if (c.door > 0.35 && !this.ghost) {
        const px = c.x + c.k.w / 2 + 0.42 * c.door;
        if (Math.abs(px - this.x) < 0.42 * c.door + HALF - 0.04 && Math.abs(c.s + 0.3 - this.s) < 0.35 + LONG) { this.fall('pintu'); return; }
      }
      c.wasBeside = beside;
    }
    if (this.ghost > 0 && this.ghost < 0.2 && !clear) this.ghost = 0.2;
    for (const f of this.fixed) this.hazard(f);
    for (const p of this.people) {
      if (p.gone || p.startled) continue;
      const near = Math.abs(p.s - this.s) < LONG + 0.2 && Math.abs(p.x - this.x) < HALF + 0.2;
      if (!near) continue;
      if (p.kind === 'ayam') { if (!p.fled) { p.fled = 1; this.lose('ayam'); this.on('ayam', p); } continue; }
      if (this.ghost) continue;
      if (this.v < 2.6) { this.v = 0; this.s = Math.min(this.s, p.s - LONG - 0.2); continue; }
      p.startled = true;
      this.on('orang', p);
      // On an errand it costs two chances; the endless ride is over.
      this.chances = this.ride.endless ? 1 : Math.max(1, this.chances - 1);
      this.fall('orang');
      return;
    }
  }

  pass(c) {
    const other = this.lastPass;
    const thin = c.near < 0.3;
    this.selips++;
    if (other && other.c !== c && this.t - other.t < 0.4 && other.side !== Math.sign(c.x - this.x)) this.award('jepit', 150, { c });
    else if (c.dir < 0) this.award('lawan', 120, { c });
    else this.award(thin ? 'tipis' : 'selip', thin ? 80 : 40, { c });
    this.lastPass = { c, t: this.t, side: Math.sign(c.x - this.x) };
    this.charge = Math.min(this.hornMax, this.charge + 0.1);
  }

  hit(c, side) {
    const push = Math.sign(this.x - c.x) || 1;
    if (side) {
      this.x = c.x + push * (c.k.w / 2 + HALF + 0.02);
      this.x = clamp(this.x, -EDGE + HALF, EDGE - HALF);
      this.aim = this.x + push * 0.12;
      this.vx = push * 1.2;
      if (c.bumped && this.t - c.bumped < 0.7) return;
      c.bumped = this.t;
      this.scrapes++;
      // One brush sets the bike swaying; another before it settles brings it down.
      if (this.sway > 0 && !this.kind && this.s > this.soft && this.v - c.v * c.dir > 4) { this.fall('oleng', c); return; }
      this.sway = 2.6;
      this.v *= 0.62;
      this.wobble = 0.45;
      this.lose('senggol');
      this.on('senggol', { c, side: -push });
      return;
    }
    const slam = this.v - c.v * c.dir;
    // The first hard knock from behind on a gentle errand is a warning, not a fall.
    const spare = c.dir > 0 && this.kind && !this.warned;
    if (c.dir > 0 && (slam < (this.kind ? 8 : 4.2) || this.s < this.soft || spare)) {
      if (slam >= 4.2) { if (slam >= 8 && this.s >= this.soft) this.warned = true; this.lose('awas'); this.on('awas', { c }); }
      // Rolling up to a bumper is not a crash.
      this.s = Math.min(this.s, c.s - c.k.l / 2 - LONG - 0.01);
      this.v = Math.max(0, Math.min(this.v, c.v * 0.9));
      if (!this.nudged || this.t - this.nudged > 1.5) { this.nudged = this.t; this.on('mentok', { c }); }
      return;
    }
    this.s = c.s - (c.k.l / 2 + LONG) * 1;
    this.fall(c.dir < 0 ? 'lawan' : c.k.bike ? 'motor' : 'mobil', c);
  }

  fall(why, c) {
    this.crashes++;
    this.chances--;
    this.lose(why);
    this.combo = 0;
    this.why = why;
    this.worth = 0;
    this.v = Math.min(this.v, 4);
    this.on('jatuh', { why, c, last: this.chances <= 0 });
    if (this.chances <= 0) { this.state = 'habis'; this.on('habis', { why }); return; }
    this.state = 'jatuh';
    this.wait = 1.15;
  }

  stand() {
    // Get up in the nearest gap that is free around the bike.
    const spots = [-1.65, 1.65, -4.75, 4.75, -3.3, 0, 3.3].filter((x) => !(this.oncoming && x > 2));
    const free = (x) => this.cars.filter((c) => Math.abs(c.s - this.s - 3) < c.k.l / 2 + 6).reduce((m, c) => Math.min(m, Math.abs(c.x - x) - c.k.w / 2 - HALF), 3);
    spots.sort((a, b) => (free(b) > 0.1) - (free(a) > 0.1) || Math.abs(a - this.x) - Math.abs(b - this.x));
    this.x = this.aim = spots[0];
    this.vx = 0; this.v = 2;
    this.state = 'jalan';
    this.ghost = 2.4;
    this.on('bangkit');
  }

  hazard(f) {
    const d = this.s - f.s;
    if (f.type === 'polisi' && !f.done && d > -0.6) {
      f.done = true;
      if (this.v > 11.2 && !this.ghost) {
        this.air = 0.55;
        if (!this.bike.rough) { this.v *= 0.72; this.lose('polisi'); this.wobble = 0.35; }
        this.on('lompat', f);
      } else { this.points += 60; this.comboT = Math.max(this.comboT, 4); this.on('mulus', f); }
    }
    if (f.type === 'lubang' && !f.done && Math.abs(d) < 0.8 && Math.abs(this.x - f.x) < 0.62) {
      f.done = true;
      if (!this.air && !this.ghost) { this.air = 0.2; if (!this.bike.rough) { this.v *= 0.7; this.wobble = 0.6; this.lose('lubang'); } this.on('lubang', f); }
    }
    if (f.type === 'kerucut' && !f.done && Math.abs(d) < 1 && Math.abs(this.x - f.x) < 0.5) { f.done = this.t; f.push = Math.sign(f.x - this.x) || 1; this.v *= 0.88; this.lose('kerucut'); this.on('kerucut', f); }
    if (f.type === 'galian' && Math.abs(d) < 1.9 + LONG && Math.abs(this.x - f.x) < 1.15 + HALF && !this.ghost) {
      if (d > -1.9 || Math.abs(this.x - f.x) > 1.15 + HALF - 0.17) { this.x = f.x + (Math.sign(this.x - f.x) || 1) * (1.15 + HALF + 0.03); this.aim = this.x; this.v *= 0.94; }
      else if (this.v < 4.2) { this.v = 0; this.s = f.s - 1.9 - LONG; } else { this.s = f.s - 1.9 - LONG; this.fall('galian'); }
    }
    if (f.type === 'palang' && f.shut && d < 0 && d > -3.2 - LONG) {
      this.s = f.s - 3.2 - LONG;
      if (this.v < 4.5) { this.v = 0; if (!f.kind) { f.kind = true; this.points += 100; this.on('sabar', f); } } else { this.fall('palang'); this.v = 0; }
    }
  }

  horn(dt, input) {
    this.hornCd = Math.max(0, this.hornCd - dt);
    this.sinceHorn += dt;
    if (this.angry > 0) { this.angry -= dt; if (this.angry <= 0) { this.charge = 2; this.on('reda'); } }
    else this.charge = Math.min(this.hornMax, this.charge + 0.2 * dt);
    if (!input.horn || this.hornCd > 0 || this.state !== 'jalan') return;
    this.hornCd = 0.4;
    if (this.angry > 0) { this.on('bisu'); return; }
    this.honks++;
    this.sinceHorn = 0;
    const hush = this.fixed.some((f) => f.type === 'sekolah' && Math.abs(f.s - this.s) < 42);
    this.charge -= hush ? 2 : 1;
    this.on('klakson', { hush });
    let sang = false;
    for (const c of this.cars) {
      const ds = c.s - this.s;
      if (c.dir < 0 || ds < 0.5 || ds > 26 || Math.abs(c.x - this.x) > 2.6) continue;
      if (c.kind === 'bus' && ds < 20 && !c.sang) { c.sang = sang = true; this.points += 100; this.charge = Math.min(this.hornMax, this.charge + 1); this.on('telolet', { c }); }
      const side = Math.abs(c.x - this.x) < 0.25 ? (c.x < -1 ? -1 : c.x > 1 ? 1 : this.rnd() < 0.5 ? -1 : 1) : Math.sign(c.x - this.x);
      if (c.k.slow && this.rnd() < 0.3) continue;
      c.reply = 0.12 + this.rnd() * 0.3 + (c.k.slow ? 0.35 : 0);
      c.yieldX = side * (c.k.bike ? 0.5 : c.k.slow ? 0.34 : 0.5);
    }
    for (const p of this.people) {
      const ds = p.s - this.s;
      if (ds < 0 || ds > 30) continue;
      if (p.kind === 'ayam') { p.fled = p.fled || 1; this.on('ayam', p); continue; }
      // Whoever is nearly across hurries; whoever has just started steps back and waits.
      if ((p.x - this.x) * p.dir > -0.6) p.rush = 1.6; else p.hold = 1.8;
    }
    if (this.charge < 0.01) { this.charge = 0; this.angry = 7; this.lose('emosi'); this.on('emosi'); }
  }

  traffic(dt) {
    const { cars } = this;
    for (const c of cars) {
      if (c.reply > 0) { c.reply -= dt; if (c.reply <= 0) { c.yieldT = 2.4; c.hurry = 1.8; if (c.act) { c.act = null; c.stopT = 0; c.tx = c.home; c.cool = 6; } this.on('minggir', { c }); } }
      c.yieldT = Math.max(0, c.yieldT - dt);
      c.hurry = Math.max(0, c.hurry - dt);
      c.cool = Math.max(0, c.cool - dt);
      if (c.act) this.acting(c, dt);
      c.door += clamp((c.act === 'pintu' && c.actT > 1 ? 1 : 0) - c.door, -dt * 3.5, dt * 3);
      let goal = c.act === 'ganti' && c.actT > 0.8 ? c.tx : c.act && c.actT > 0.75 ? c.tx : c.home;
      if (c.yieldT > 0) goal = c.home + c.yieldX;
      if (this.angry > 0 && c.dir > 0 && !c.k.bike && c.s > this.s + 3 && c.s < this.s + 32 && Math.abs(c.x - this.x) < 2.6 && !c.act) goal = c.home + Math.sign(this.x - c.x) * 0.22;
      const half = c.k.w / 2;
      goal = clamp(goal, -EDGE + half + 0.05, EDGE - half - 0.05);
      let limit = this.flow(c);
      if (c.hurry > 0) limit += c.k.bike ? 4.5 : 2.2;
      if (c.act === 'pintu' || (c.act === 'ngetem' && c.actT > 0.9)) limit = 0;
      const gap = this.ahead(c);
      limit = Math.min(limit, Math.max(0, (gap - 1.3) * 0.95));
      const was = c.v;
      c.v += clamp(limit - c.v, -8.5 * dt, (c.k.bike ? 5 : 2.6) * dt);
      if (gap < 0.5) c.v = Math.min(c.v, Math.max(0, gap));
      c.brake = c.v < 0.35 || c.v < was - 0.6 * dt;
      c.s += c.v * dt * c.dir;
      // Wheels have to roll for a car to move over.
      const slide = clamp((goal - c.x) * 3, -1.35, 1.35) * clamp(c.v / 1.6 + (c.yieldT > 0 ? 0.55 : 0.12), 0, 1);
      if (!this.boxed(c, slide)) c.x += slide * dt;
      c.slide = slide;
      c.blink = c.act ? (c.act === 'pintu' ? 2 : Math.sign(c.tx - c.home) || 2) : 0;
    }
  }

  // Puts one vehicle on a spot, clearing whoever was there.
  place(kind, lane, s, x, own = 1) {
    const k = KINDS[kind];
    const at = x ?? LANES[lane];
    this.cars = this.cars.filter((c) => Math.abs(c.s - s) > (c.k.l + k.l) / 2 + 2 || Math.abs(c.x - at) > (c.k.w + k.w) / 2 + (x === undefined ? 0.1 : 1.2));
    const c = this.car(kind, lane, s, 1);
    c.x = c.home = c.tx = at; c.own = own; c.cool = own < 0.5 ? 99 : 6; c.v = own < 0.5 ? 0 : 3;
    return c;
  }

  // Free road ahead of a vehicle.
  ahead(c) {
    let gap = 99;
    const see = (s, half, x, w) => {
      const d = (s - c.s) * c.dir - half - c.k.l / 2;
      if (d < -half || d > gap) return;
      if (Math.abs(x - c.x) < (w + c.k.w) / 2 + 0.12 || (c.act && Math.abs(x - c.tx) < (w + c.k.w) / 2)) gap = Math.max(0, d);
    };
    for (const o of this.cars) if (o !== c) see(o.s, o.k.l / 2, o.x, o.k.w);
    for (const p of this.people) if (p.kind !== 'ayam' && !p.gone) see(p.s, 0.5, p.x + p.dir * 0.4, 1.3);
    for (const f of this.fixed) {
      if (f.type === 'palang' && (f.shut || f.warn)) { const d = (f.s - c.dir * 3.4 - c.s) * c.dir - c.k.l / 2; if (d > -0.8 && d < gap) gap = Math.max(0, d); }
      if (f.type === 'galian') see(f.s, 2.2, f.x, 2.2);
    }
    if (this.state !== 'habis' && Math.abs(this.x - c.x) < c.k.w / 2 + 0.45) see(this.s, 1, c.x, 0.4);
    return gap;
  }

  boxed(c, slide) {
    if (Math.abs(slide) < 0.01) return false;
    const x = c.x + Math.sign(slide) * 0.14;
    const room = (ox, w, os, l, extra) => (ox - c.x) * slide > 0 && Math.abs(ox - x) < (w + c.k.w) / 2 + extra && Math.abs(os - c.s) < (l + c.k.l) / 2 + 0.3;
    for (const o of this.cars) if (o !== c && room(o.x, o.k.w, o.s, o.k.l, 0.1)) return true;
    // Nobody steers into a rider who is already alongside.
    return this.state === 'jalan' && room(this.x, 0.6, this.s, 2.6, 0.14);
  }

  acting(c, dt) {
    c.actT += dt;
    if (c.act === 'ganti' && c.actT > 0.8 && Math.abs(c.x - c.tx) < 0.08) { c.home = c.tx; c.lane = c.toLane; c.act = null; c.cool = 8; }
    else if (c.act === 'potong' && c.actT > 0.8 && Math.abs(c.x - c.tx) < 0.08) { c.home = c.tx; c.act = null; c.cool = 5; }
    else if (c.actT > (c.act === 'ngetem' ? 6 : c.act === 'pintu' ? 4.6 : c.act === 'potong' ? 5 : 3.6)) { c.act = null; c.cool = 7; c.tx = c.home; }
  }

  // Picks who does something annoying next, one stretch of road at a time.
  direct(dt) {
    this.nextAct -= dt * (this.angry > 0 ? 1.8 : 1);
    if (this.nextAct > 0 || this.s < 25) return;
    const heat = this.heat;
    this.nextAct = 0.5;
    const able = this.cars.filter((c) => c.dir > 0 && !c.act && !c.cool && !c.k.cart && c.s > this.s + 17 && c.s < this.s + 46 && !this.fixed.some((f) => f.type !== 'lubang' && Math.abs(f.s - c.s) < 16) && !this.cars.some((o) => o !== c && (o.act || o.door > 0 || o.k.cart) && Math.abs(o.s - c.s) < 13 + (o.k.l + c.k.l) / 2));
    if (!able.length) return;
    const c = this.pick(able);
    const twoWay = this.look(c.s).twoWay;
    const start = (act, tx) => { c.act = act; c.actT = 0; c.tx = tx; this.nextAct = (this.kind ? 9 : 3.0 - heat * 2.1) * (0.7 + this.rnd() * 0.6); this.on('ulah', { c, act }); };
    if (c.k.bike) {
      const to = twoWay ? null : -c.home;
      if (to !== null && !this.cars.some((o) => o !== c && !o.k.bike && Math.abs(o.x) < 1.2 && Math.abs(o.s - c.s - 3) < o.k.l / 2 + 3.2)) start('potong', to);
      return;
    }
    const roll = this.rnd();
    if (c.kind === 'angkot' && c.lane === 0 && roll < 0.7) return start('ngetem', -EDGE + 0.95);
    if (c.lane === 0 && !c.k.slow && c.v < 3.4 && roll < 0.3 + heat * 0.2) return start('pintu', c.home);
    const choices = [c.lane - 1, c.lane + 1].filter((l) => l >= 0 && l <= (twoWay ? 1 : 2));
    const to = this.pick(choices);
    const room = !this.cars.some((o) => o !== c && !o.k.bike && Math.abs(o.x - LANES[to]) < 1.6 && Math.abs(o.s - c.s) < (o.k.l + c.k.l) / 2 + 3);
    if (room && roll < 0.7) { c.toLane = to; return start('ganti', LANES[to]); }
    if (c.k.w < 2.3) start('mepet', c.home + Math.sign(to - c.lane) * 0.72);
  }

  events(dt) {
    if (this.ride.endless) this.invent();
    this.scatter();
    while (this.planned.length && this.planned[0].at < this.s + SEEN) {
      const e = this.planned.shift();
      if (e.type === 'mobil') { this.place(e.kind, e.lane, e.at, e.x, e.own); continue; }
      if (e.type === 'konvoi') { for (let i = 0; i < 3; i++) this.place('bus', 1, e.at + i * 14, undefined, 0.9); continue; }
      if (e.type === 'zebra' || e.type === 'sekolah') this.fixed.push({ ...e, s: e.at });
      else if (e.type === 'ayam' || e.type === 'nyebrang') this.fixed.push({ ...e, s: e.at, hidden: true });
      else this.fixed.push({ ...e, s: e.at, x: e.x ?? this.pick([-1.65, 0, 1.65]) });
      if (e.type === 'galian') { const x = e.x ?? -3.3; const f = this.fixed[this.fixed.length - 1]; f.x = x; [-7.5, -5.2, -3].forEach((d, i) => this.fixed.push({ type: 'kerucut', s: e.at + d, x: x + (x < 0 ? -1 + i * 1 : 1 - i * 1) })); this.cars = this.cars.filter((c) => !(Math.abs(c.s - e.at) < 13 && Math.abs(c.x - x) < 2.6)); }
    }
    const cloud = this.fixed.find((f) => f.type === 'gerimis' && this.s > f.s && this.s < f.s + f.len);
    if (cloud && !cloud.told) { cloud.told = true; this.on('gerimis', cloud); }
    this.rain = clamp(this.rain + (cloud ? dt : -dt) / 1.6, 0, 1);
    for (const f of this.fixed) {
      const d = f.s - this.s;
      if ((f.type === 'zebra' || f.type === 'sekolah' || f.type === 'nyebrang') && !f.sent && d < 52 - this.heat * 8) {
        f.sent = true;
        const n = f.type === 'nyebrang' ? 1 : f.type === 'sekolah' ? 3 : 2;
        const dir = f.dir ?? (this.rnd() < 0.5 ? 1 : -1);
        for (let i = 0; i < n; i++) this.people.push({ id: ++this.id, kind: f.type === 'sekolah' ? 'bocah' : this.pick(['orang1', 'orang2', 'orang3']), s: f.s + (i % 2) * 0.9 - 0.4, x: -dir * (EDGE + 0.7 + i * 1.15), dir, v: 1.75 + this.rnd() * 0.3, walk: false, tone: this.rnd() });
        this.on('nyebrang', { f, dir });
      }
      if (f.type === 'ayam' && !f.sent && d < 34) { f.sent = true; const dir = this.rnd() < 0.5 ? 1 : -1; for (let i = 0; i < (f.n || 2); i++) this.people.push({ id: ++this.id, kind: 'ayam', s: f.s + (i % 5) * 0.8, x: -dir * (EDGE + 0.3 + i * (f.n ? 0.55 : 1)), dir, v: 2.6, tone: this.rnd() }); }
      if (f.type === 'palang') {
        if (!f.warn && !f.over && d < 82) { f.warn = true; f.t = 0; this.on('palang', f); }
        if (f.warn) {
          f.t += dt;
          f.shut = f.t > 1.4 && f.t < 6;
          if (f.t > 2 && !f.train) { f.train = true; this.on('kereta', f); }
          if (f.t > 6.2) { f.warn = false; f.over = true; f.shut = false; this.on('buka', f); }
        }
      }
    }
  }

  // Rows of coins lie in the gaps between the lanes, mostly on the other side from the row before, so they lead across the traffic.
  scatter() {
    while (this.rowAt < this.s + 105) {
      const at = this.rowAt;
      const long = (ROW - 1) * 2.7;
      if (at + long > this.end - 14) { this.rowAt = Infinity; return; }
      const near = (e, s) => (e.type === 'mobil' ? e.x === this.rowX && s > at - 14 : !LOOSE[e.type] || e.type === 'lubang') && s > at - 10 && s < at + long + 24;
      if (this.planned.some((e) => near(e, e.at)) || this.fixed.some((f) => near(f, f.s))) { this.rowAt += 6; continue; }
      const row = { left: ROW };
      for (let i = 0; i < ROW; i++) this.coins.push({ s: at + i * 2.7, x: this.rowX, row });
      this.rowAt += long + 34 + this.luck() * 16;
      if (this.luck() < 0.8) this.rowX = -this.rowX;
    }
  }

  pickup() {
    if (this.state !== 'jalan') return;
    for (const c of this.coins) {
      if (c.got || Math.abs(c.s - this.s) > LONG || Math.abs(c.x - this.x) > 0.72) continue;
      c.got = true;
      c.row.left--;
      const pay = COINS[this.worth];
      const full = c.row.left === 0;
      if (full) this.worth = Math.min(COINS.length - 1, this.worth + 1);
      this.on('koin', { c, pay, step: ROW - 1 - c.row.left, full });
    }
    this.coins = this.coins.filter((c) => !c.got);
  }

  walkers(dt) {
    for (const p of this.people) {
      if (p.kind === 'ayam') {
        if (p.fled) { p.fled += dt; p.x += p.dir * 5.5 * dt; p.up = Math.sin(Math.min(1, (p.fled - 1) * 1.1) * Math.PI) * 1.1; if (p.fled > 2) p.gone = true; } else p.x += p.dir * p.v * dt * (Math.sin(this.t * 3 + p.id) > -0.4 ? 1 : 0);
        p.walk = true;
        if (Math.abs(p.x) > EDGE + 2.5) p.gone = true;
        continue;
      }
      p.hold = Math.max(0, (p.hold || 0) - dt);
      p.rush = Math.max(0, (p.rush || 0) - dt);
      const next = p.x + p.dir * 1.0;
      // Look before stepping in front of anything that is still rolling.
      const danger = this.cars.find((c) => { const ahead = (p.s - c.s) * c.dir; return Math.abs(next - c.x) < c.k.w / 2 + 0.35 && ahead > -c.k.l / 2 - 0.5 && ahead < c.k.l / 2 + 0.5 + c.v * 1.1; });
      const go = !danger && !p.hold && !p.startled;
      // A car parked across the path is walked around, not waited for.
      const round = danger && danger.v < 0.4 && !p.hold && !p.startled;
      if (round) p.s += (Math.sign(p.s - danger.s) || 1) * 1.3 * dt;
      p.walk = go || !!round;
      if (go) p.x += p.dir * p.v * (p.rush ? 1.9 : 1) * dt;
      if (p.x * p.dir > EDGE + 2.2) p.gone = true;
    }
  }

  // The endless ride makes up its own road.
  invent() {
    while (this.endlessAt < this.s + SEEN + 60) {
      const heat = this.heat;
      const at = this.endlessAt;
      const { extras } = this.look(at);
      // Every fourth is a surprise.
      const type = this.odd++ % 4 === 3 ? this.pick(this.look(at).surprise) : this.pick(extras);
      const blocked = this.ride.edges && this.ride.edges.some((b) => Math.abs(b - at) < 24);
      if (!blocked) this.planned.push(type === 'banjir' ? { type, at, len: 30 + this.rnd() * 30 } : type === 'gerimis' ? { type, at, len: 140 } : type === 'kawanan' ? { type: 'ayam', at, n: 10 } : { type, at, x: type === 'galian' ? this.pick(this.look(at).twoWay ? [-3.3, 0] : LANES) : undefined });
      this.endlessAt += (62 - heat * 26) * (0.7 + this.rnd() * 0.6) + (type === 'palang' ? 40 : 0);
    }
  }
}
