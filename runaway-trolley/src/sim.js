// The rules and the feel of the trolley: weight, drift, wobble, pickups, checkout. Draws nothing.
import { makeStore } from './places.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Sim {
  constructor(opts) {
    this.n = opts.n;
    this.daily = !!opts.daily;
    this.mod = opts.mod || null;
    this.map = opts.map;
    this.veh = opts.veh;
    this.up = opts.up || {};
    this.tune = opts.tuning || {};
    this.on = opts.on || function () {};
    this.t = 0;
    this.state = 'play';
    this.score = 0;
    this.combo = 0;
    this.comboT = 0;
    this.maxCombo = 0;
    this.boost = 0.25;
    this.boostT = 0;
    this.wobble = 0;
    this.bumps = 0;
    this.maxWobble = 0;
    this.time = 0;
    this.slideT = 0;
    this.skidT = 0;
    this.contactT = 0;
    this.hitCd = {};
    this.skids = [];
    this.parts = [];
    this.cargo = [];
    this.startCount = this.map.items.length;
    this.items = this.map.items.map((it, i) => ({ ...it, i, got: false, ph: i * 1.3 }));
    this.T = { x: this.map.start.x, y: this.map.start.y, ang: -Math.PI / 2, vx: 0, vy: 0, steer: 0, vl: 0, sp: 0, tip: 0, wobPh: 0 };
    this.listDone = false;
    this.surf = 1;
    this.par = this.map.def.par;
    this.vmaxBase = 500 * (this.tune.speed !== undefined ? this.tune.speed : 1) * (this.mod === 'fast' ? 1.12 : 1) * (1 + 0.06 * Math.floor(this.n / 12));
  }

  get left() { let c = 0; for (const it of this.items) if (!it.got) c++; return c; }
  get wobbleMax() { return 100 * this.veh.wob * (1 + 0.15 * (this.up.wobble || 0)); }

  step(dt, inp) {
    this.t += dt;
    const T = this.T;
    if (this.state !== 'play') {
      if (this.state === 'tipping') {
        T.tip += dt;
        if (T.tip > 0.95) { this.state = 'tipped'; this.on('tipped', { score: this.score }); }
      }
      this.stepParts(dt);
      this.shake = Math.max(0, (this.shake || 0) - dt * 2.6);
      this.flash = Math.max(0, (this.flash || 0) - dt * 3.2);
      return;
    }
    this.time += dt;
    this.shake = Math.max(0, (this.shake || 0) - dt * 3.4);
    this.flash = Math.max(0, (this.flash || 0) - dt * 4);

    // ---- inputs
    const steerIn = inp ? clamp(inp.steer, -1, 1) : 0;
    const thrIn = inp ? clamp(inp.thr, -1, 1) : 0;
    const tgt = thrIn > 0 ? 1 : thrIn < 0 ? -1 : 0;
    T.steer += (steerIn - T.steer) * Math.min(1, dt * 16);

    // ---- surface
    let surf = 1;
    for (const h of this.map.hazards) {
      const dx = T.x - h.x, dy = T.y - h.y;
      if (dx * dx + dy * dy < h.r * h.r) surf = Math.min(surf, h.kind === 'oil' ? 0.3 : 0.62);
    }
    this.surf = surf;

    // ---- vehicle axes
    const fx = Math.cos(T.ang), fy = Math.sin(T.ang), rx = -fy, ry = fx;
    let vf = T.vx * fx + T.vy * fy, vl = T.vx * rx + T.vy * ry;
    const def = this.veh, up = this.up;
    const vmax = this.vmaxBase * def.speed * (1 + 0.07 * (up.speed || 0)) * (this.boostT > 0 ? 1.36 : 1);
    const accel = 1050;
    if (tgt > 0) vf += accel * 0.95 * dt;
    else if (tgt < 0) vf -= accel * 1.45 * dt;
    else vf += accel * 0.6 * dt;
    if (this.boostT > 0) vf += accel * 0.8 * dt;
    vf -= vf * 0.42 * dt;
    if (vf > vmax) vf = Math.max(vmax, vf - accel * 2.4 * dt);
    if (vf < -170) vf = -170;

    // lateral grip: low on puddles, lower while boosting
    const grip = 7.8 * surf * def.grip * (1 + 0.15 * (up.grip || 0)) * (this.tune.grip || 1) * (this.boostT > 0 ? 1.35 : 1);
    vl *= Math.exp(-grip * dt);

    T.vx = fx * vf + rx * vl; T.vy = fy * vf + ry * vl;
    T.vl = vl; T.sp = Math.hypot(T.vx, T.vy);

    // turning works from the throttle too, so a trolley pressed against a shelf can still swing away
    const turning = Math.max(Math.abs(vf), tgt !== 0 ? 145 : 0);
    const spK = clamp(turning / 100, 0, 1) * (1 - 0.2 * clamp(turning / vmax, 0, 1)) * (1 + 0.75 * (1 - clamp(turning / 320, 0, 1)));
    T.ang += T.steer * 2.5 * def.turn * (1 + 0.12 * (up.turn || 0)) * (this.tune.turn || 1) * spK * dt * (vf < 0 ? -1 : 1);
    T.x += T.vx * dt; T.y += T.vy * dt;

    // ---- skid marks and boost charge from sliding
    if (Math.abs(vl) > 78 && T.sp > 180) {
      this.slideT += dt;
      this.skidT -= dt;
      if (this.skidT <= 0) {
        this.skidT = 0.028;
        this.skids.push({ x: T.x - fx * 14, y: T.y - fy * 14, a: T.ang, life: 1.5, max: 1.5, w: 7 });
      }
      this.boost = Math.min(1, this.boost + dt * 0.24 * clamp(Math.abs(vl) / 150, 0, 1.5));
    } else this.slideT = Math.max(0, this.slideT - dt * 3);
    if (this.boostT > 0) {
      this.boostT -= dt;
      if (this.boostT <= 0) { this.boostT = 0; this.on('boostEnd'); }
    } else if (this.boost >= 1) {
      this.boost = 0; this.boostT = 2.2 + 0.45 * (up.turbo || 0);
      this.on('turbo'); this.shake = Math.max(this.shake || 0, 0.45);
    }

    // ---- collisions
    this.collide();

    // ---- wobble
    T.wobPh += dt * (6 + this.wobble * 0.1);
    this.wobble = Math.max(0, this.wobble - dt * 7.5);
    this.maxWobble = Math.max(this.maxWobble, this.wobble);
    if (this.wobble >= this.wobbleMax) { this.tip(); return; }

    // ---- items
    this.comboT -= dt;
    if (this.comboT <= 0 && this.combo > 0) { this.combo = 0; this.on('comboEnd'); }
    const reach = 60 + 14 * (up.magnet || 0);
    for (const it of this.items) {
      if (it.got) continue;
      const dx = it.x - T.x, dy = it.y - T.y;
      if (dx * dx + dy * dy < reach * reach) this.pickup(it);
    }

    // ---- checkout
    if (this.listDone) {
      const c = this.map.checkout;
      const nx = clamp(T.x, c.x, c.x + c.w), ny = clamp(T.y, c.y, c.y + c.h);
      const ddx = T.x - nx, ddy = T.y - ny;
      if (ddx * ddx + ddy * ddy < 26 * 26) this.clearStore();
    }

    this.stepParts(dt);
  }

  collide() {
    const T = this.T, R = 25, m = this.map;
    // outer walls
    const lo = 38, hiX = m.W - 38, hiY = m.H - 38;
    let hit = 0, hx = 0, hy = 0;
    if (T.x < lo) { T.x = lo; if (T.vx < 0) { hit = Math.max(hit, -T.vx); T.vx = -T.vx * 0.32; hx = 1; } }
    if (T.x > hiX) { T.x = hiX; if (T.vx > 0) { hit = Math.max(hit, T.vx); T.vx = -T.vx * 0.32; hx = 1; } }
    if (T.y < lo) { T.y = lo; if (T.vy < 0) { hit = Math.max(hit, -T.vy); T.vy = -T.vy * 0.32; hy = 1; } }
    if (T.y > hiY) { T.y = hiY; if (T.vy > 0) { hit = Math.max(hit, T.vy); T.vy = -T.vy * 0.32; hy = 1; } }
    if (hit > 60) this.bump(hit, T.x - T.vx * 0.02, T.y - T.vy * 0.02, 'wall');
    // shelves
    for (let i = 0; i < m.shelves.length; i++) {
      const q = m.shelves[i];
      const cx = clamp(T.x, q.x, q.x + q.w), cy = clamp(T.y, q.y, q.y + q.h);
      let dx = T.x - cx, dy = T.y - cy; let d2 = dx * dx + dy * dy;
      if (d2 >= R * R) continue;
      let d = Math.sqrt(d2), nx, ny;
      if (d < 0.001) {
        // center inside the box: push out the nearest side
        const l = T.x - q.x, r = q.x + q.w - T.x, tp = T.y - q.y, bt = q.y + q.h - T.y;
        const mn = Math.min(l, r, tp, bt);
        if (mn === l) { nx = -1; ny = 0; d = -l; } else if (mn === r) { nx = 1; ny = 0; d = -r; } else if (mn === tp) { nx = 0; ny = -1; d = -tp; } else { nx = 0; ny = 1; d = -bt; }
        T.x += nx * (R + 0.5); T.y += ny * (R + 0.5);
      } else { nx = dx / d; ny = dy / d; T.x += nx * (R - d + 0.3); T.y += ny * (R - d + 0.3); }
      const vn = T.vx * nx + T.vy * ny;
      if (vn < 0) {
        T.vx -= 1.32 * vn * nx; T.vy -= 1.32 * vn * ny;
        if (-vn > 60) this.bump(-vn, cx, cy, 'shelf', i);
      }
    }
  }

  bump(speed, x, y, kind, idx) {
    const now = this.t;
    const key = kind + (idx === undefined ? '' : idx);
    if (this.hitCd[key] && now - this.hitCd[key] < 0.22) return;
    this.hitCd[key] = now;
    const s = clamp((speed - 70) / 250, 0, 1.2);
    const sidx = this.n % 12, lap = Math.floor(this.n / 12);
    const gentle = sidx < 2 ? 0.62 : sidx >= 8 ? 1 + 0.09 * (sidx - 7) : 1;
    const add = s * 22 * gentle * (1 + 0.15 * lap) / (this.veh.wob * (1 + 0.15 * (this.up.wobble || 0)) * (this.tune.wobble || 1));
    this.wobble += add;
    this.bumps += s;
    this.shake = Math.max(this.shake || 0, 0.25 + s * 0.55);
    if (s > 0.35) this.flash = Math.max(this.flash || 0, s * 0.35);
    this.on('bump', { x, y, s, kind });
    if (s > 0.4) this.burst(x, y, Math.round(4 + s * 6), { x: -this.T.vx * 0.3, y: -this.T.vy * 0.3, colors: ['#fff', '#ffd23a', '#ff8a4c'], size: 7, life: 0.45, speed: 120 + s * 260 });
  }

  pickup(it) {
    it.got = true;
    const T = this.T;
    this.combo = Math.min(this.combo + 1, 9);
    this.comboT = 2.7 + 0.55 * (this.up.combo || 0);
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const pts = 100 * this.combo;
    this.score += pts;
    this.boost = Math.min(1, this.boost + 0.09);
    this.cargo.push({ type: it.type, ox: ((this.cargo.length * 37) % 19) - 9, oy: ((this.cargo.length * 53) % 17) - 8 });
    this.on('pick', { x: it.x, y: it.y, type: it.type, combo: this.combo, pts, i: it.i });
    this.burst(it.x, it.y, 8, { colors: ['#ffd23a', '#fff', '#ff8fc8'], size: 8, life: 0.5, speed: 260, shape: 'star' });
    if (this.left === 0 && !this.listDone) {
      this.listDone = true;
      this.on('listDone', {});
    }
  }

  clearStore() {
    if (this.state !== 'play') return;
    const clean = this.bumps <= 0.85;
    const fast = this.time <= this.par;
    const stars = 1 + (clean ? 1 : 0) + (fast ? 1 : 0);
    this.state = 'cleared';
    this.on('cleared', { stars, clean, fast, time: this.time, score: this.score, par: this.par, combo: this.maxCombo, wobble: this.maxWobble });
  }

  tip() {
    this.state = 'tipping';
    this.T.tip = 0;
    this.shake = 1.1;
    this.flash = 0.35;
    const T = this.T;
    // cargo flies out
    for (let i = 0; i < this.cargo.length; i++) {
      const a = (i / Math.max(1, this.cargo.length)) * 6.28 + 0.4;
      this.parts.push({ x: T.x, y: T.y, vx: Math.cos(a) * (180 + (i * 37) % 120), vy: Math.sin(a) * (180 + (i * 53) % 120), g: 320, life: 1.1, max: 1.1, size: 15, type: this.cargo[i].type, kind: 'cargo', rot: a, vr: (i % 2 ? 5 : -5) });
    }
    this.cargo = [];
    this.on('tip', { x: T.x, y: T.y, score: this.score });
  }

  burst(x, y, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, sp = (o.speed || 240) * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * sp + (o.x || 0), vy: Math.sin(a) * sp + (o.y || 0), g: o.g === undefined ? 140 : o.g, life: o.life || 0.5, max: o.life || 0.5, size: o.size || 8, color: (o.colors || ['#fff'])[i % (o.colors || ['#fff']).length], kind: o.shape || 'dot', rot: a, vr: (Math.random() - 0.5) * 8 });
    }
  }

  stepParts(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt; if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= (1 - 1.2 * dt); p.rot += (p.vr || 0) * dt;
      if (p.kind === 'cargo') { p.vx *= (1 - 0.8 * dt); }
    }
    for (let i = this.skids.length - 1; i >= 0; i--) {
      const s = this.skids[i]; s.life -= dt; if (s.life <= 0) this.skids.splice(i, 1);
    }
  }
}
