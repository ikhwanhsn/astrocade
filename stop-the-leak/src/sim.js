// Pure game logic for Stop the Leak! No DOM, no canvas: it can be run in node by bots.
import { KINDS, VESSELS, HEART_MAX, vesselAt } from './data.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Sim {
  constructor(opts) {
    opts = opts || {};
    this.lang = opts.lang || 'en';
    this.tools = opts.tools || {};
    this.tune = Object.assign({ pressure: 1, speed: 1 }, opts.tune || {});
    this.maxHearts = HEART_MAX + (this.tools.bucket ? 1 : 0);
    this.hearts = this.maxHearts;
    this.score = 0;
    this.bestCombo = 1;
    this.combo = 0;
    this.comboT = 0;
    this.pressure = 0;
    this.events = [];
    this.leaks = [];
    this.critters = [];
    this.finger = { x: -999, y: -999, down: false, active: null, t: 0 };
    this.nextId = 1;
    this.state = 'card';
    this.stateT = 0;
    this.vesselIndex = 0;
    this.dailyDouble = false;
    this.startVessel(opts.startVessel || 0);
  }

  emit(e) { this.events.push(e); }

  startVessel(i) {
    this.vesselIndex = i;
    const { v, lap } = vesselAt(i);
    this.v = v;
    this.lap = lap;
    this.diff = 1 + (this.tune.di || 0.08) * i + (this.tune.dl || 0.25) * lap;
    this.state = 'card';
    this.stateT = 0;
    this.pressure = 0;
    this.leaks = [];
    this.critters = [];
    this.combo = 0;
    this.comboT = 0;
    this.actIdx = 0;
    this.act = null;
    this.actWait = 0;
    this.spawnT = 0;
    this.burstT = 0;
    this.total = 0;
    this.done = 0;
    for (const a of v.acts) this.total += a.kinds.length;
    this.finger.active = null;
  }

  loadAct(idx) {
    const a = this.v.acts[idx];
    this.actIdx = idx;
    this.act = { kinds: a.kinds.slice(), conc: a.conc, gap: a.gap };
    this.spawnT = 0.25;
  }

  grabRadius() { return 68 + (this.tools.wide ? 18 : 0); }

  // ---- input --------------------------------------------------------------
  pointerDown(x, y) {
    const f = this.finger;
    f.x = x; f.y = y; f.down = true;
    if (this.state !== 'play') return;
    this.bonkAt(x, y);
  }
  pointerMove(x, y) { this.finger.x = x; this.finger.y = y; }
  pointerUp() { this.finger.down = false; }

  bonkAt(x, y) {
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      if (c.t > 0.15 && Math.hypot(c.x - x, c.y - y) < 62) {
        this.critters.splice(i, 1);
        const gain = Math.round(20 * this.mult());
        this.score += gain;
        this.emit({ type: 'bonk', x: c.x, y: c.y, gain, crit: c.crit });
        return true;
      }
    }
    return false;
  }

  mult() { return 1 + 0.1 * Math.min(Math.max(this.combo - 1, 0), 20); }

  // ---- spawning -----------------------------------------------------------
  spawnLeak(kind) {
    const k = KINDS[kind];
    const z = this.v.zone;
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 26 && !ok; tries++) {
      x = z.x0 + Math.random() * (z.x1 - z.x0);
      y = z.y0 + Math.random() * (z.y1 - z.y0);
      ok = true;
      for (const l of this.leaks) {
        if (Math.hypot(l.x - x, l.y - y) < 150) { ok = false; break; }
      }
    }
    const need = k.need * (1 + (this.tune.dn || 0.02) * this.vesselIndex) / (this.tools.hands ? 1.15 : 1);
    const leak = {
      id: this.nextId++, kind, x, y, r: k.r, need, press: k.press, plugs: k.plugs, step: 0, prog: 0,
      sealed: false, sealT: 0, held: false, slipT: 0, spitT: 0.4, age: 0, wob: Math.random() * 6.28,
    };
    if (kind === 'crawl') {
      const ang = Math.random() * 6.28;
      leak.vx = Math.cos(ang) * 105; leak.vy = Math.sin(ang) * 105;
    }
    this.leaks.push(leak);
    this.emit({ type: 'spawn', leak });
    return leak;
  }

  spawnCritter(from) {
    const a = Math.random() * 6.28;
    const dist = 120 + Math.random() * 70;
    let x = clamp(from.x + Math.cos(a) * dist, 70, 650);
    let y = clamp(from.y + Math.sin(a) * dist, 240, 1030);
    const c = {
      x, y, vx: Math.cos(a + 1.3) * 90, vy: Math.sin(a + 1.3) * 90, t: 0, life: 7.5, r: 30,
      crit: from.kind === 'spitter' ? (Math.random() < 0.5 ? 'fish' : 'crab') : 'fish', wob: Math.random() * 6.28,
      bornX: from.x, bornY: from.y, fly: 0.42,
    };
    this.critters.push(c);
    this.emit({ type: 'critter', c, from });
    return c;
  }

  // ---- main step ----------------------------------------------------------
  update(dt) {
    if (dt > 0.11) dt = 0.11;
    this.stateT += dt;
    this.finger.t += dt;
    if (this.state === 'card') {
      if (this.stateT > 0.95) { this.state = 'play'; this.stateT = 0; this.loadAct(0); this.emit({ type: 'go' }); }
      this.updateSealedOnly(dt);
      return;
    }
    if (this.state === 'clear') {
      this.updateSealedOnly(dt);
      if (this.stateT > 1.05) this.nextVessel();
      return;
    }
    if (this.state !== 'play') { this.updateSealedOnly(dt); return; }

    const playDt = dt;
    this.comboT = Math.max(0, this.comboT - playDt);
    if (this.comboT === 0 && this.combo > 0) this.combo = 0;

    // act flow
    if (!this.act) {
      if (this.actIdx < this.v.acts.length) {
        this.actWait -= dt;
        if (this.actWait <= 0) this.loadAct(this.actIdx);
      }
      return;
    }

    // spawn
    const active = this.leaks.filter((l) => !l.sealed);
    if (this.burstT > 0) {
      this.burstT -= dt;
    } else {
      this.spawnT -= dt;
      if (this.act.kinds.length > 0 && active.length < this.act.conc && this.spawnT <= 0) {
        this.spawnLeak(this.act.kinds.shift());
        this.spawnT = this.act.gap;
      }
    }

    // choose the leak under the finger
    let target = null;
    if (this.finger.down) {
      let best = 1e9;
      const grab = this.grabRadius();
      for (const l of active) {
        const d = Math.hypot(l.x - this.finger.x, l.y - this.finger.y);
        if (d < grab + l.r && d < best) { best = d; target = l; }
      }
    }
    if (target !== this.finger.active) {
      const old = this.finger.active;
      if (old && !old.sealed && old.prog > 0.04) this.emit({ type: 'slip', leak: old, amount: old.prog });
      this.finger.active = target;
    }

    let pressSum = 0;
    for (let i = this.leaks.length - 1; i >= 0; i--) {
      const l = this.leaks[i];
      if (l.sealed) {
        l.sealT += dt;
        continue;
      }
      l.age += dt;
      l.held = l === target;
      if (l.kind === 'crawl') {
        l.x += l.vx * dt; l.y += l.vy * dt;
        const z = this.v.zone;
        if (l.x < z.x0) { l.x = z.x0; l.vx = Math.abs(l.vx); }
        if (l.x > z.x1) { l.x = z.x1; l.vx = -Math.abs(l.vx); }
        if (l.y < z.y0) { l.y = z.y0; l.vy = Math.abs(l.vy); }
        if (l.y > z.y1) { l.y = z.y1; l.vy = -Math.abs(l.vy); }
      }
      if (l.kind === 'spitter') {
        l.spitT -= dt;
        const mine = this.critters.filter((c) => c.src === l.id).length;
        if (l.spitT <= 0 && mine < 1 && l.age > 0.5) {
          l.spitT = 1.5;
          const c = this.spawnCritter(l);
          c.src = l.id;
        }
      }
      if (l.held) {
        l.slipT = 0;
        l.prog += dt / l.need;
        if (l.prog >= 1) this.completeStep(l);
      } else if (l.prog > 0) {
        const decay = this.tools.sticky ? 0.45 : 1.2;
        l.prog = Math.max(0, l.prog - dt * decay);
      }
      if (!l.sealed) pressSum += l.press * (l.held ? 0.45 : 1);
    }
    if (this.finger.active && this.finger.active.sealed) this.finger.active = null;

    // critters hop about
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      c.t += dt;
      if (c.fly > 0) { c.fly -= dt; continue; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.x < 60 || c.x > 660) c.vx *= -1;
      if (c.y < 250 || c.y > 1040) c.vy *= -1;
      if (c.t > c.life) this.critters.splice(i, 1);
    }

    // pressure
    const cr = this.critters.filter((c) => c.fly <= 0).length;
    const rise = (pressSum * (this.tune.pk || 1) + cr * 1.3) * this.diff * this.tune.pressure;
    if (rise > 0) this.pressure += rise * dt;
    else this.pressure -= 15 * dt;
    this.pressure = clamp(this.pressure, 0, 100);
    if (this.pressure >= 100) { this.burst(); return; }

    // act complete?
    if (this.act.kinds.length === 0 && this.leaks.every((l) => l.sealed)) {
      if (this.actIdx + 1 < this.v.acts.length) {
        this.actIdx += 1;
        this.act = null;
        this.actWait = 0.55;
        this.emit({ type: 'act', n: this.actIdx });
      } else {
        this.vesselClear();
      }
    }
  }

  updateSealedOnly(dt) {
    for (const l of this.leaks) if (l.sealed) l.sealT += dt;
  }

  completeStep(l) {
    const k = KINDS[l.kind];
    l.step += 1;
    if (l.step < l.plugs) {
      l.prog = 0;
      const gain = Math.round(k.litres * 0.2 * this.mult());
      this.score += gain;
      this.emit({ type: 'step', leak: l, gain, left: l.plugs - l.step });
      return;
    }
    l.sealed = true;
    l.prog = 1;
    l.sealT = 0;
    this.done += 1;
    if (this.comboT > 0) this.combo += 1; else this.combo = 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboT = 3.4 + (this.tools.combo ? 1.6 : 0);
    const m = this.mult() * (this.dailyDouble ? 2 : 1);
    const gain = Math.round(k.litres * m);
    this.score += gain;
    this.pressure = Math.max(0, this.pressure - 6);
    this.emit({ type: 'plug', leak: l, gain, combo: this.combo, mult: m });
    if (this.finger.active === l) this.finger.active = null;
  }

  burst() {
    const un = this.leaks.filter((l) => !l.sealed);
    this.emit({ type: 'burst', leaks: un, x: un.length ? un[0].x : 360, y: un.length ? un[0].y : 640 });
    // the unsealed leaks return to the front of the act's queue
    if (this.act) this.act.kinds = un.map((l) => l.kind).concat(this.act.kinds);
    this.leaks = this.leaks.filter((l) => l.sealed);
    this.critters = [];
    this.pressure = 0;
    this.combo = 0; this.comboT = 0;
    this.hearts -= 1;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.state = 'over'; this.stateT = 0;
      this.emit({ type: 'over' });
      return;
    }
    this.burstT = 1.0;
    this.spawnT = 0.2;
    this.finger.active = null;
  }

  vesselClear() {
    const bonus = Math.round(250 * (1 + this.vesselIndex * 0.5) * (this.dailyDouble ? 2 : 1));
    this.score += bonus;
    this.hearts = Math.min(this.maxHearts, this.hearts + 1);
    this.state = 'clear'; this.stateT = 0;
    this.leaks = [];
    this.critters = [];
    this.pressure = 0;
    this.emit({ type: 'clear', bonus, vesselIndex: this.vesselIndex });
  }

  nextVessel() {
    // a new vessel; tools are handed to the app via the event so it can update the save
    this.startVessel(this.vesselIndex + 1);
    this.emit({ type: 'vessel', vesselIndex: this.vesselIndex });
  }

  skipCard() {
    if (this.state === 'card') { this.state = 'play'; this.stateT = 0; this.loadAct(0); this.emit({ type: 'go' }); }
    else if (this.state === 'clear') { this.nextVessel(); }
  }
}
