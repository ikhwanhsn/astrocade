// The rules of Adu Layangan: your kite, its glass-coated string, the rivals.
// Every kite's string is a blade for the length that glows. If your blade crosses a
// rival kite, its line snaps and it falls. If a rival's blade crosses yours, you are cut.
import { FOES, KITES, PLACES, buildScript } from './data.js';

export const W = 720;
export const H = 1280;
export const ANCHOR = { x: 360, y: 1152 };
export const SKY = { x0: 54, x1: 666, y0: 112, y1: 1000 };
export const HOVER = { x: 360, y: 540 };
export const PLAYER_R = 24;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const L = dx * dx + dy * dy;
  let t = L > 0 ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

let foeId = 1;

export class Sim {
  constructor() {
    this.kiteDef = KITES[0];
    this.events = [];
    this.phase = 'play';
    this.setPlace(0, 0);
    this.newRun();
  }

  // ---------- run management ----------
  newRun() {
    this.score = 0;
    this.coins = 0;
    this.cuts = 0;
    this.bestCombo = 0;
    this.time = 0;
    this.placeTime = 0;
    this.hearts = 3;
    this.maxHearts = 6;
    this.combo = 0;
    this.comboT = 0;
    this.kite = {
      x: HOVER.x, y: HOVER.y, vx: 0, vy: 0, tx: HOVER.x, ty: HOVER.y,
      state: 'fly', invul: 1.2, tumble: 0, spin: 0, facing: 0, flutter: 0,
    };
    this.foes = [];
    this.waveGap = 0.5;
    this.setPlace(0, 0);
    this.newRun_afterPlace = true;
    this.phase = 'play';
    this.events.length = 0;
    this.drag = null;
    this.seen = {};
    this.spawnLog = [];
  }

  setPlace(placeIdx, lap) {
    this.placeIdx = placeIdx;
    this.lap = lap || 0;
    this.script = buildScript(placeIdx, this.lap);
    this.waveIdx = 0;
    this.pending = [];
    this.waveGap = 0.35;
    this.placeTime = 0;
    this.foes = [];
    this.waveStarted = false;
  }

  aliveCount() {
    let n = 0;
    for (const f of this.foes) if (!f.dead && !f.falling) n++;
    return n;
  }

  // ---------- input ----------
  pointerDown(x, y) {
    const k = this.kite;
    this.drag = { px: x, py: y, kx: k.tx, ky: k.ty };
  }

  pointerMove(x, y) {
    const d = this.drag;
    if (!d) return;
    const k = this.kite;
    k.tx = clamp(d.kx + (x - d.px) * 1.3, SKY.x0, SKY.x1);
    k.ty = clamp(d.ky + (y - d.py) * 1.3, SKY.y0, SKY.y1);
  }

  pointerUp() {
    this.drag = null;
  }

  // ---------- spawning ----------
  spawnFoe(kind, hpOverride) {
    const def = FOES[kind];
    const k = this.kite;
    let x = rnd(180, 540);
    let y = rnd(230, 520);
    if (kind === 'hunter') {
      const side = k.x > 360 ? -1 : 1;
      x = clamp(k.x + side * rnd(170, 260), SKY.x0 + 40, SKY.x1 - 40);
      y = rnd(SKY.y0 + 10, 170);
    } else if (kind === 'gold') {
      x = rnd(140, 580);
      y = rnd(180, 430);
    } else if (kind === 'boss') {
      x = 360;
      y = 190;
    } else if (kind === 'twin') {
      x = rnd(230, 490);
      y = rnd(220, 440);
    } else if (kind === 'armor') {
      x = rnd(190, 530);
      y = rnd(230, 450);
    }
    // never drop a kite on top of the player
    if (kind !== 'boss' && Math.hypot(x - k.x, y - k.y) < 250) {
      x = clamp(720 - x, 150, 570);
      y = clamp(y + 120, 180, 600);
    }
    const f = {
      id: foeId++, kind, x, y, bx: x, by: y, vx: 0, vy: 0,
      r: def.r, hp: hpOverride || def.hp, maxHp: hpOverride || def.hp,
      blade: def.blade, age: 0, life: def.life, ph: rnd(0, 6.28),
      anchorX: clamp(x + rnd(-240, 240), 20, 700), anchorY: 1330,
      dead: false, falling: false, fallT: 0, fvx: 0, fvy: 0, spin: rnd(-1, 1),
      inv: 0, lunge: 2.2 + rnd(0, 1.4), lungeT: 0, arm: def.sharp ? 0.8 : 0,
    };
    this.foes.push(f);
    this.spawnLog.push({ t: this.time, kind });
    if (kind !== 'boss' && !this.seen[kind]) {
      this.seen[kind] = true;
      this.events.push({ type: 'newfoe', kind, x: f.x, y: f.y });
    }
    this.events.push({ type: 'spawn', kind, x: f.x, y: f.y });
    return f;
  }

  startWave() {
    const wave = this.script[this.waveIdx] || [];
    this.pending = wave.map((s) => ({ t: s[1], kind: s[0], hp: s[2] || 0 }));
    this.waveStarted = true;
  }

  // ---------- tick ----------
  tick(dt) {
    this.time += dt;
    this.placeTime += dt;
    const k = this.kite;

    if (this.phase === 'over') {
      this.tickTumble(dt);
      return;
    }
    if (this.phase === 'clear') {
      this.clearT -= dt;
      if (this.clearT <= 0) this.nextPlace();
      return;
    }

    this.tickPlayer(dt);
    this.tickFoes(dt);
    this.tickBlades(dt);
    this.tickFalling(dt);
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    this.tickDirector(dt);
  }

  tickTumble(dt) {
    const k = this.kite;
    if (k.state === 'tumble') {
      k.tumble -= dt;
      k.vy += 1600 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.spin += dt * 8;
      if (k.tumble <= 0 && k.y > 1200) k.state = 'down';
    }
    for (const f of this.foes) if (f.falling) this.moveFalling(f, dt);
  }

  tickPlayer(dt) {
    const k = this.kite;
    if (k.state === 'tumble') {
      k.tumble -= dt;
      k.vy += 1600 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.spin += dt * 8;
      if (k.tumble <= 0) {
        k.state = 'fly';
        k.x = clamp(k.tx, SKY.x0, SKY.x1);
        k.y = clamp(k.ty, SKY.y0, SKY.y1);
        k.vx = 0;
        k.vy = 0;
        k.invul = 1.6;
      }
      return;
    }
    if (k.invul > 0) k.invul -= dt;
    const K = 46 * this.kiteDef.speed;
    const C = 12.6;
    const tx = clamp(k.tx, SKY.x0, SKY.x1);
    const ty = clamp(k.ty, SKY.y0, SKY.y1);
    k.vx += ((tx - k.x) * K - k.vx * C) * dt;
    k.vy += ((ty - k.y) * K - k.vy * C) * dt;
    const sp = Math.hypot(k.vx, k.vy);
    const MAX = 1300;
    if (sp > MAX) {
      k.vx *= MAX / sp;
      k.vy *= MAX / sp;
    }
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    if (k.x < SKY.x0) { k.x = SKY.x0; if (k.vx < 0) k.vx = 0; }
    if (k.x > SKY.x1) { k.x = SKY.x1; if (k.vx > 0) k.vx = 0; }
    if (k.y < SKY.y0) { k.y = SKY.y0; if (k.vy < 0) k.vy = 0; }
    if (k.y > SKY.y1) { k.y = SKY.y1; if (k.vy > 0) k.vy = 0; }
    if (k.tx < SKY.x0) k.tx = SKY.x0;
    if (k.tx > SKY.x1) k.tx = SKY.x1;
    if (k.ty < SKY.y0) k.ty = SKY.y0;
    if (k.ty > SKY.y1) k.ty = SKY.y1;
    k.flutter += dt;
  }

  tickFoes(dt) {
    const k = this.kite;
    const spd = 1 + this.placeIdx * 0.07 + this.lap * 0.18;
    for (const f of this.foes) {
      if (f.dead || f.falling) continue;
      f.age += dt;
      if (f.arm > 0) f.arm -= dt;
      if (f.inv > 0) {
        f.inv -= dt;
        f.spin += dt * 12;
      }
      const t = f.age;
      if (f.kind === 'novice') {
        f.x = f.bx + 110 * Math.sin(0.9 * t + f.ph);
        f.y = f.by + 55 * Math.sin(1.4 * t + f.ph * 1.7);
      } else if (f.kind === 'drifter') {
        f.x = f.bx + 185 * Math.sin(0.72 * t * spd + f.ph);
        f.y = f.by + 105 * Math.sin(1.02 * t * spd + f.ph * 0.6);
      } else if (f.kind === 'twin') {
        f.x = f.bx + 150 * Math.sin(0.8 * t * spd + f.ph);
        f.y = f.by + 95 * Math.cos(0.86 * t * spd + f.ph);
      } else if (f.kind === 'armor') {
        f.x = f.bx + 130 * Math.sin(0.62 * t * spd + f.ph);
        f.y = f.by + 80 * Math.sin(0.9 * t * spd + f.ph * 0.6);
      } else if (f.kind === 'gold') {
        let fx = 0;
        let fy = 0;
        const dx = f.x - k.x;
        const dy = f.y - k.y;
        const d = Math.hypot(dx, dy);
        if (d < 250 && d > 1) {
          fx = (dx / d) * 90;
          fy = (dy / d) * 90;
        }
        f.x = clamp(f.bx + fx + 170 * Math.sin(1.9 * t + f.ph), SKY.x0 + 20, SKY.x1 - 20);
        f.y = clamp(f.by + fy + 115 * Math.sin(2.4 * t + f.ph * 1.3), SKY.y0 + 10, 640);
      } else if (f.kind === 'hunter') {
        f.ct = (f.ct === undefined ? 1.2 + rnd(0, 0.8) : f.ct) - dt;
        if (f.ct <= 0) {
          f.diving = !f.diving;
          if (f.diving) {
            f.wind = 0.62;
            f.diveX = k.x;
            f.diveY = k.y;
            this.events.push({ type: 'dive', x: f.x, y: f.y });
            f.ct = 1.45;
          } else {
            f.ct = 1.7 + Math.random() * 0.7;
            f.arm = 1.1;
          }
        }
        let tx;
        let ty;
        if (f.diving) {
          if (f.wind > 0) {
            f.wind -= dt;
            tx = f.x + 60 * Math.sin(t * 9);
            ty = f.y - 12;
            this.steer(f, tx, ty, 90, dt);
          } else {
            tx = f.diveX;
            ty = Math.max(SKY.y0 + 6, f.diveY - 10);
            this.steer(f, tx, ty, 340 * spd, dt);
          }
        } else {
          // keep a stand-off of ~340 px and drift around the player, never inside its own reach
          const ddx = f.x - k.x;
          const ddy = f.y - k.y;
          const dd = Math.hypot(ddx, ddy) || 1;
          let vx;
          let vy;
          if (dd < 330) {
            vx = (ddx / dd) * 175 * spd;
            vy = (ddy / dd) * 175 * spd;
          } else {
            vx = Math.cos(f.ph + t * 0.55) * 125 * spd;
            vy = Math.sin(f.ph * 1.3 + t * 0.45) * 85 * spd;
          }
          if (f.x < SKY.x0 + 70 && vx < 0) vx = -vx;
          if (f.x > SKY.x1 - 70 && vx > 0) vx = -vx;
          if (f.y < SKY.y0 + 40 && vy < 0) vy = -vy;
          if (f.y > 600 && vy > 0) vy = -vy;
          const kk = Math.min(1, dt * 3);
          f.vx += (vx - f.vx) * kk;
          f.vy += (vy - f.vy) * kk;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
        }
      } else if (f.kind === 'boss') {
        const tx = 360 + 240 * Math.sin(0.45 * t + f.ph);
        const ty = 285 + 72 * Math.sin(0.7 * t + f.ph);
        this.steer(f, tx, ty, (f.inv > 0 ? 60 : 150) * spd, dt);
      }
      // drift away when its time is up
      if (f.age > f.life) {
        f.y -= dt * 700;
        f.x += Math.sin(t * 3) * dt * 80;
        if (f.y < -90) {
          f.dead = true;
          this.events.push({ type: 'escape', kind: f.kind, x: f.x, y: 100 });
          continue;
        }
      } else {
        f.x = clamp(f.x, SKY.x0 - 10, SKY.x1 + 10);
        f.y = clamp(f.y, SKY.y0 - 14, 760);
      }
    }
  }

  steer(f, tx, ty, speed, dt) {
    const dx = tx - f.x;
    const dy = ty - f.y;
    const d = Math.hypot(dx, dy) || 1;
    const dvx = (dx / d) * speed;
    const dvy = (dy / d) * speed;
    const k = Math.min(1, dt * 3.2);
    f.vx += (dvx - f.vx) * k;
    f.vy += (dvy - f.vy) * k;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }

  bladeOf(f) {
    const dx = f.anchorX - f.x;
    const dy = f.anchorY - f.y;
    const d = Math.hypot(dx, dy) || 1;
    return { ax: f.x, ay: f.y, bx: f.x + (dx / d) * f.blade, by: f.y + (dy / d) * f.blade };
  }

  tickBlades(dt) {
    const k = this.kite;
    if (k.state !== 'fly') return;
    const ksp = Math.hypot(k.vx, k.vy);
    const dx = ANCHOR.x - k.x;
    const dy = ANCHOR.y - k.y;
    const dl = Math.hypot(dx, dy) || 1;
    const reach = this.kiteDef.reach;
    const bx = k.x + (dx / dl) * reach;
    const by = k.y + (dy / dl) * reach;

    // 1) my blade against rival kites
    if (ksp > 55) {
      for (const f of this.foes) {
        if (f.dead || f.falling || f.inv > 0) continue;
        const pts = f.kind === 'twin' ? [[f.x - 44, f.y - 8], [f.x + 44, f.y + 8]] : [[f.x, f.y]];
        let hit = false;
        for (const c of pts) {
          if (segDist(c[0], c[1], k.x, k.y, bx, by) <= f.r + 14) { hit = true; break; }
        }
        if (hit) this.cutFoe(f);
      }
    }

    // 2) rival blades against my kite
    if (k.invul <= 0) {
      for (const f of this.foes) {
        if (f.dead || f.falling || !FOES[f.kind].sharp || f.arm > 0) continue;
        const b = this.bladeOf(f);
        const cx = f.kind === 'twin' ? f.x - 44 : f.x;
        const cy = f.kind === 'twin' ? f.y - 8 : f.y;
        const d2 = f.kind === 'twin' ? segDist(k.x, k.y, f.x + 44, f.y + 8, b.bx, b.by) : 9999;
        if (segDist(k.x, k.y, cx, cy, b.bx, b.by) <= PLAYER_R + 12 || d2 <= PLAYER_R + 12) {
          this.hurtPlayer(f);
          break;
        }
      }
    }
  }

  cutFoe(f) {
    const def = FOES[f.kind];
    f.hp -= 1;
    if (f.hp > 0) {
      f.inv = 0.9;
      this.events.push({ type: 'clang', x: f.x, y: f.y });
      return;
    }
    this.combo = this.comboT > 0 ? Math.min(9, this.combo + 1) : 1;
    this.comboT = 2.4;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const mult = 1 + this.lap;
    const pts = Math.round(def.pts * this.combo * mult);
    this.score += pts;
    const cn = def.coins + (this.combo >= 3 ? 1 : 0);
    this.coins += cn;
    this.cuts += 1;
    f.falling = true;
    f.fallT = 1.55;
    f.fvx = rnd(-90, 90);
    f.fvy = rnd(-140, -40);
    f.catchable = true;
    f.caught = false;
    if (f.kind === 'boss') {
      this.events.push({ type: 'bossdown', x: f.x, y: f.y, pts });
      this.placeCleared();
    } else {
      this.events.push({ type: 'cut', x: f.x, y: f.y, pts, combo: this.combo, kind: f.kind, coins: cn });
    }
  }

  moveFalling(f, dt) {
    f.fallT -= dt;
    f.fvy += 900 * dt;
    f.x += f.fvx * dt;
    f.y += f.fvy * dt;
    f.spin += dt * (f.kind === 'boss' ? 2 : 6);
    if (f.fallT <= 0 || f.y > 1260) f.dead = true;
  }

  tickFalling(dt) {
    const k = this.kite;
    for (const f of this.foes) {
      if (f.dead || !f.falling) continue;
      this.moveFalling(f, dt);
      if (f.catchable && k.state === 'fly' && f.y > 90) {
        const cx = f.kind === 'twin' ? f.x - 44 : f.x;
        const cy = f.kind === 'twin' ? f.y - 8 : f.y;
        if (Math.hypot(k.x - cx, k.y - cy) < f.r + PLAYER_R + 30) {
          f.catchable = false;
          f.caught = true;
          const bonus = Math.round(60 * Math.max(1, this.combo) * (1 + this.lap));
          this.score += bonus;
          this.coins += 1;
          this.events.push({ type: 'catch', x: f.x, y: f.y, pts: bonus });
        }
      }
    }
    // keep the list small
    if (this.foes.length > 24) this.foes = this.foes.filter((f) => !f.dead);
  }

  hurtPlayer(f) {
    const k = this.kite;
    this.hearts -= 1;
    this.combo = 0;
    this.comboT = 0;
    k.state = 'tumble';
    k.tumble = 0.85;
    k.invul = 0;
    k.vx = rnd(-180, 180);
    k.vy = -60;
    k.spin = 0;
    this.events.push({ type: 'hurt', x: k.x, y: k.y, kind: f ? f.kind : 'x' });
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.phase = 'over';
      this.events.push({ type: 'over' });
    }
  }

  placeCleared() {
    this.hearts = Math.min(this.maxHearts, this.hearts + 1);
    this.events.push({ type: 'clear', place: this.placeIdx });
    this.phase = 'clear';
    this.clearT = 1.9;
    this.clearPlace = this.placeIdx;
  }

  nextPlace() {
    let p = this.placeIdx + 1;
    let lap = this.lap;
    if (p >= PLACES.length) {
      p = 0;
      lap += 1;
    }
    this.setPlace(p, lap);
    this.phase = 'play';
    this.kite.state = 'fly';
    this.kite.invul = 1.4;
    this.events.push({ type: 'place', place: p, lap });
  }

  tickDirector(dt) {
    // pending spawns
    for (let i = this.pending.length - 1; i >= 0; i--) {
      this.pending[i].t -= dt;
      if (this.pending[i].t <= 0) {
        const p = this.pending.splice(i, 1)[0];
        this.spawnFoe(p.kind, p.hp);
      }
    }
    if (!this.waveStarted) {
      this.waveGap -= dt;
      if (this.waveGap <= 0) this.startWave();
      return;
    }
    if (this.pending.length === 0 && this.aliveCount() === 0) {
      // wave finished; only advance if it is not the boss wave (boss ends the place)
      const wave = this.script[this.waveIdx] || [];
      const hasBoss = wave.some((s) => s[0] === 'boss');
      if (hasBoss && this.phase === 'play') {
        // boss escaped: send it back
        this.waveStarted = false;
        this.waveGap = 0.9;
        this.script = this.script.slice();
        this.script[this.waveIdx] = [['boss', 0.2, FOES.boss.hp + this.placeIdx]];
        return;
      }
      this.waveGap = 0.4;
      this.waveStarted = false;
      this.waveIdx = Math.min(this.waveIdx + 1, this.script.length - 1);
    }
  }
}
