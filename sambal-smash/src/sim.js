// Core rule of Sambal Smash! (no drawing here, so it can be tested headless).
// A run is a list of warung places, each with five orders. Drag the ulekan over the
// ingredients: each chunk shrinks as it is ground, and the texture meter is the share
// of the ingredients already turned to paste. Stop the needle in the target band and
// serve, before the customer runs out of patience and before the sambal goes too far.
import { ING, PLACES, buildOrders, mulberry32 } from './data.js';

export const COBEK_R = 226;

export class SambalSim {
  constructor(opts = {}) {
    this.heartsMax = opts.hearts || 3;
    this.hearts = this.heartsMax;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.served = 0;
    this.placeIdx = 0;
    this.lap = 0;
    this.phase = 'order';
    this.timer = 0;
    this.orderIdx = 0;
    this.time = 0;
    this.seed = opts.seed || 20270101;
    this.chunks = [];
    this.order = null;
    this.patience = 1;
    this.patienceMax = 1;
    this.orderTime = 0;
    this.result = null;
    this.totalInit = 1;
    this.remain = 1;
    this.orders = [];
    this.stats = { serves: 0, mantap: 0, failures: 0, drops: 0 };
    this.thisOrder = { mantap: false, drop: false };
  }

  newRun(placeIdx, lap, seed) {
    this.hearts = this.heartsMax;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.served = 0;
    this.seed = (seed === undefined || seed === null) ? ((Date.now() & 0xffffff) + 7) : seed;
    this.startPlace(placeIdx || 0, lap || 0);
  }

  startPlace(placeIdx, lap) {
    this.placeIdx = placeIdx;
    this.lap = lap;
    this.orders = buildOrders(placeIdx, lap, this.seed + placeIdx * 131 + lap * 17);
    this.orderIdx = 0;
    this.beginOrder();
  }

  nextPlace() {
    let p = this.placeIdx + 1, l = this.lap;
    if (p >= PLACES.length) { p = 0; l++; }
    this.hearts = Math.min(this.heartsMax, this.hearts + 1);
    this.startPlace(p, l);
  }

  beginOrder() {
    const o = this.orders[this.orderIdx];
    this.order = o;
    const rng = mulberry32(this.seed + this.orderIdx * 53 + this.placeIdx * 7);
    this.rng = rng;
    this.chunks = [];
    this.totalInit = 0; this.remain = 0;
    this.orderTime = 0;
    this.patienceMax = o.patience;
    this.patience = o.patience;
    this.dropDone = !o.drop;
    this.result = null;
    this.phase = 'order';
    this.thisOrder = { mantap: false, drop: false };
    const R = COBEK_R;
    const scale = (o.boss ? 1.1 : 1) * (0.9 + rng() * 0.18);
    for (const spec of o.chunks) {
      const kind = spec.kind;
      const r0 = Math.min(ING[kind].r * scale, 40);
      let bx = 0, by = 0, best = -1;
      for (let t = 0; t < 24; t++) {
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * Math.max(20, R - r0 - 16);
        const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
        let minD = 1e9;
        for (const c of this.chunks) minD = Math.min(minD, Math.hypot(c.x - x, c.y - y) - (c.r0 + r0));
        if (minD > best) { best = minD; bx = x; by = y; }
        if (minD > 14) break;
      }
      this.addChunk(kind, bx, by, r0, 1);
    }
  }

  addChunk(kind, x, y, r0, m, hardMul) {
    const r = r0 || ING[kind].r;
    const c = { kind, r0: r, x, y, vx: 0, vy: 0, m: m === undefined ? 1 : m, w: Math.pow(r / 30, 2) * (hardMul || 1), hardMul: hardMul || 1, wob: this.rng ? this.rng() * 6.28 : 0 };
    this.chunks.push(c);
    this.totalInit += c.w;
    this.remain += c.w * c.m;
    return c;
  }

  chunkR(c) { return c.r0 * (0.42 + 0.58 * Math.max(0, c.m)); }

  meter() { return Math.max(0, Math.min(1, 1 - this.remain / this.totalInit)); }

  inBand() {
    const g = this.meter();
    return g >= this.order.band[0] && g <= this.order.band[1];
  }

  over() { return this.meter() > this.order.band[1]; }

  update(dt, pestle) {
    const ev = [];
    this.time += dt;
    if (this.phase === 'order') {
      this.orderTime += dt;
      if (!this.dropDone && this.orderTime >= this.order.drop.at) {
        this.dropDone = true;
        const kind = this.order.drop.kind;
        const a = this.rng() * Math.PI * 2, rad = 70 + this.rng() * 90;
        const c = this.addChunk(kind, Math.cos(a) * rad, Math.sin(a) * rad, ING[kind].r * 1.05, 1);
        c.vx = -Math.cos(a) * 260; c.vy = -Math.sin(a) * 260;
        this.thisOrder.drop = true;
        ev.push({ type: 'drop', kind });
      }
      this.grind(dt, pestle, ev);
      this.patience -= dt;
      if (this.patience <= 0) {
        this.patience = 0;
        const res = this.resolveServe('telat');
        ev.push({ type: 'served', result: res });
      }
    } else if (this.phase === 'serving') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.hearts <= 0) { this.phase = 'over'; ev.push({ type: 'over' }); }
        else if (this.result && this.result.good) {
          if (this.order.boss) { this.phase = 'placeclear'; this.timer = 1.9; ev.push({ type: 'placeclear' }); }
          else { this.orderIdx++; this.beginOrder(); ev.push({ type: 'order' }); }
        } else {
          this.beginOrder();
          ev.push({ type: 'order', retry: true });
        }
      }
    } else if (this.phase === 'placeclear') {
      this.timer -= dt;
      if (this.timer <= 0) ev.push({ type: 'nextplace' });
    }
    return ev;
  }

  grind(dt, pestle, ev) {
    const R = COBEK_R;
    const active = pestle && pestle.active && pestle.speed > 35;
    const speed = pestle ? Math.min(1700, pestle.speed) : 0;
    let dead = false;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const damp = Math.exp(-3.4 * dt);
      c.vx *= damp; c.vy *= damp;
      c.x += c.vx * dt; c.y += c.vy * dt;
      const r = this.chunkR(c);
      const d = Math.hypot(c.x, c.y) || 0.001;
      const lim = R - r - 3;
      if (d > lim) {
        const nx = c.x / d, ny = c.y / d;
        c.x = nx * lim; c.y = ny * lim;
        const vn = c.vx * nx + c.vy * ny;
        if (vn > 0) { c.vx -= 1.4 * vn * nx; c.vy -= 1.4 * vn * ny; }
        c.vx *= 0.72; c.vy *= 0.72;
      }
      if (active) {
        const dx = c.x - pestle.x, dy = c.y - pestle.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const reach = pestle.r + r * 0.5;
        if (dist < reach) {
          const hard = ING[c.kind].hard * c.hardMul;
          let dmg = (speed * dt * 0.0017 / hard) * (1.3 - 0.45 * c.m);
          if (dmg > 0.3) dmg = 0.3;
          c.m -= dmg;
          this.remain -= dmg * c.w;
          const nx = dx / dist, ny = dy / dist;
          const push = (0.3 + (reach - dist) / reach) * (0.45 * speed + 30);
          c.vx += nx * push; c.vy += ny * push;
          ev.push({ type: 'grind', x: c.x, y: c.y, kind: c.kind, power: dmg, r });
          if (c.m <= 0.12) {
            c.m = 0; c.dead = true; dead = true;
            this.remain -= 0;
            ev.push({ type: 'mash', x: c.x, y: c.y, kind: c.kind, r });
          }
        }
      }
    }
    if (dead) {
      this.chunks = this.chunks.filter((c) => !c.dead);
      for (const c of this.chunks) { c.w = c.w; }
      this.recount();
    }
  }

  recount() {
    let rem = 0;
    for (const c of this.chunks) rem += c.w * Math.max(0, c.m);
    this.remain = rem;
  }

  serve() {
    if (this.phase !== 'order') return null;
    return this.resolveServe(null);
  }

  resolveServe(forced) {
    const g = this.meter();
    const o = this.order;
    let quality, level = 0;
    if (forced === 'telat') quality = 'telat';
    else if (g < o.band[0]) quality = 'kurang';
    else if (g > o.band[1]) quality = 'lembek';
    else {
      level = Math.max(0, 1 - Math.abs(g - o.center) / o.half);
      quality = level > 0.4 ? 'mantap' : 'enak';
    }
    const good = quality === 'mantap' || quality === 'enak';
    let pts = 0;
    if (good) {
      const base = 10 * (1 + this.placeIdx * 0.5 + this.lap) * (o.boss ? 5 : 1);
      pts = Math.round(base * (quality === 'mantap' ? 2 : 1) * (1 + 0.15 * Math.min(this.combo, 10)));
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += pts;
      this.served++;
      this.stats.serves++;
      if (quality === 'mantap') { this.stats.mantap++; this.thisOrder.mantap = true; }
    } else {
      this.combo = 0;
      this.hearts--;
      this.stats.failures++;
    }
    const res = {
      quality, level, points: pts, good, boss: o.boss, recipeId: o.recipeId, cust: o.cust,
      band: o.band, meter: g, servedBoss: o.boss && good,
    };
    this.result = res;
    this.phase = 'serving';
    this.timer = 0.95;
    return res;
  }
}
