// One tower, from the first stone to the splash. Turns touches into stone moves and tower events into feedback.
import { bounds } from './shapes.js';
import { WATER } from './shading.js';
import { Tower } from './tower.js';

const TRAY_TOP = 925;
const FREE = 860;
const ABOVE = 120;
const BACK = 1030;
const haptic = (effect) => window.lib.haptics?.play(effect);

export class Round {
  constructor({ stage, sound, deck, mode, tuning, best, goal, found, notify }) {
    Object.assign(this, { stage, sound, deck, mode, notify, found });
    this.tower = new Tower({ ...tuning, slips: mode === 'daily' ? Infinity : tuning?.slips });
    this.tray = [null, null, null];
    this.angles = [0, 0, 0];
    this.turning = [0, 0, 0];
    this.lift = [0, 0, 0];
    this.finger = null;
    this.second = null;
    this.placed = 0;
    this.cm = 0;
    this.after = 0;
    this.over = false;
    this.slow = 1;
    this.idle = 0;
    this.sunk = new Set();
    stage.clear();
    stage.zoom = 1;
    stage.sway = 0;
    stage.focus = 0.9;
    stage.plank.visible = true;
    stage.pole.visible = true;
    stage.mark('best', best / 10, true);
    stage.mark('goal', (goal || 0) / 10, true);
    for (let i = 0; i < 3; i++) this.deal(i);
  }

  deal(slot) {
    const stone = this.deck.next(this.found(), this.tray.some((s) => s?.thing));
    this.tray[slot] = stone;
    this.angles[slot] = 0;
    this.turning[slot] = 0;
    this.lift[slot] = 0.7;
    if (stone) {
      this.stage.piece(stone);
      this.stage.rest(stone, slot, 0, 0.7);
      if (stone.thing) this.sound.play('sfx_splash', 0.3, 1.3);
    }
  }

  refill() {
    this.deal(this.lastSlot);
    if (this.tray.some(Boolean)) return;
    this.over = true;
    this.complete = true;
    this.stage.zoom = 1.18;
  }

  get busy() {
    return !!this.tower.waiting || this.tower.fallen || this.over;
  }

  down(id, x, y) {
    if (this.finger) {
      if (!this.second && !this.finger.released && this.finger.mode === 'lift') this.second = { id, x, angle: this.finger.angle };
      return;
    }
    if (this.tower.fallen || this.over || y < TRAY_TOP || y > 1200) return;
    const slot = Math.max(0, Math.min(2, Math.floor(x / 240)));
    if (!this.tray[slot]) return;
    this.idle = 0;
    this.finger = { id, slot, x0: x, y0: y, x, y, mode: 'touch', angle: this.angles[slot], from: this.angles[slot] };
  }

  move(id, x, y) {
    if (this.second?.id === id && this.finger) {
      this.finger.angle = this.second.angle - (x - this.second.x) * 0.012;
      return;
    }
    const f = this.finger;
    if (!f || f.id !== id || f.released) return;
    f.x = x;
    f.y = y;
    const dx = x - f.x0;
    const dy = y - f.y0;
    if (f.mode === 'touch' && Math.hypot(dx, dy) > 14) f.mode = Math.abs(dx) > Math.abs(dy) * 1.1 ? 'turn' : 'lift';
    if (f.mode === 'turn') {
      f.angle = f.from - dx * 0.0125;
      this.angles[f.slot] = f.angle;
      this.turning[f.slot] = f.angle;
      const notch = Math.round(f.angle / 0.26);
      if (notch !== f.notch) {
        if (f.notch !== undefined) haptic({ intensity: 0.25, sharpness: 0.9 });
        f.notch = notch;
      }
      if (dy < -80) f.mode = 'lift';
    }
  }

  up(id) {
    if (this.second?.id === id) {
      this.second = null;
      return;
    }
    const f = this.finger;
    if (!f || f.id !== id) return;
    this.second = null;
    this.stage.showPlumb(null);
    if (f.mode === 'touch') {
      this.finger = null;
      this.turning[f.slot] = this.angles[f.slot] - Math.PI / 6;
      this.sound.play('sfx_scrape', 0.12, 1.5);
      haptic('tick');
    } else if (f.mode === 'turn') {
      this.finger = null;
      this.notify('turned');
    } else if (f.inPlane && f.y <= BACK) {
      this.finger = null;
      this.letGo(f);
    } else if (!f.inPlane && this.tower.waiting && f.y <= FREE + 80 && f.t >= 0.35) {
      // The last stone is still settling, so this one stays in the air until the tower is ready and then sets down.
      f.released = true;
    } else {
      this.finger = null;
      if (f.inPlane) this.tower.takeBack();
      this.angles[f.slot] = f.angle;
      this.turning[f.slot] = f.angle;
      this.lift[f.slot] = 0.3;
    }
  }

  letGo(f) {
    this.tower.drop();
    this.tray[f.slot] = null;
    this.lastSlot = f.slot;
    if (!this.placed && !this.started) this.notify('first');
    this.started = true;
  }

  // Turning with keys or a mouse wheel.
  turn(amount) {
    if (this.finger) this.finger.angle += amount;
  }

  carry(dt) {
    const f = this.finger;
    if (!f || f.mode !== 'lift') return;
    const { stage, tower } = this;
    const stone = this.tray[f.slot];
    // The next stone can be picked up at once, but hovers in front until the last one has settled.
    // One let go during that wait sets down as soon as the tower is ready, however far it was lifted.
    const want = f.released ? (tower.waiting ? 0.8 : 1) : Math.min(tower.waiting ? 0.8 : 1, Math.max(0, (f.y0 - f.y) / Math.max(60, f.y0 - FREE)));
    f.t = (f.t || 0) + Math.max(-dt * 7, Math.min(dt * 7, want - (f.t || 0)));
    const p = stage.point(f.x, Math.min(f.y, FREE + 60) - ABOVE);
    if (!f.inPlane) {
      const e = f.t * f.t * (3 - 2 * f.t);
      stage.carry(stone, f.slot, f.angle, p.x, p.y, e);
      if (f.t >= 1) {
        const box = bounds(stone.shape.outline, f.angle, p.x, p.y);
        const crowded = tower.stones.some((s) => {
          const q = s.body.getPosition();
          const b = bounds(s.shape.outline, s.body.getAngle(), q.x, q.y);
          return box.left < b.right && box.right > b.left && box.bottom < b.top && box.top > b.bottom;
        }) || (box.bottom < 0.05 && Math.abs(p.x) < 2.4);
        const y = crowded ? tower.measure() + p.y - box.bottom + 0.12 : p.y;
        tower.hold(stone, p.x, y, f.angle);
        f.inPlane = true;
        haptic({ intensity: 0.3, sharpness: 0.6 });
        this.notify('lifted');
      }
      if (f.released && f.inPlane) {
        this.finger = null;
        this.letGo(f);
      }
      return;
    }
    if (f.y > BACK) {
      tower.takeBack();
      f.inPlane = false;
      stage.showPlumb(null);
      return;
    }
    tower.aim(p.x, p.y, f.angle);
    const q = stone.body.getPosition();
    const below = tower.under(q.x, q.y, stone);
    const good = !!below && Math.abs(below.x - q.x) < 0.13;
    if (good && !f.good) haptic('tick');
    f.good = good;
    stage.showPlumb({ x: q.x, y: q.y, floor: below ? below.y : Math.min(q.y - 0.02, 0), good, centre: below?.x, centreY: below?.y });
  }

  handle(e) {
    const { sound, stage, tower } = this;
    if (e.type === 'hit') {
      if (tower.held && e.power < 0.25) return;
      sound.play(Math.random() < 0.5 ? 'sfx_place1' : 'sfx_place2', 0.12 + e.power * 0.75, 0.88 + Math.random() * 0.28, 0.07);
      if (!tower.fallen && e.power > 0.15) haptic({ intensity: 0.25 + e.power * 0.6, sharpness: 0.45 });
    } else if (e.type === 'settled') {
      this.placed++;
      this.cm = Math.round(tower.best * 10);
      if (e.centred) {
        sound.play('sfx_chime', 0.45, Math.min(1.9, 0.85 + e.streak * 0.12));
        haptic('success');
      }
      if (e.stone.rare || e.stone.thing) {
        this.notify('kept', { stone: e.stone });
        sound.play('sfx_chime', 0.7, 1.5, 0);
      }
      this.notify('height', { cm: this.cm, now: tower.height * 10, centred: e.centred, streak: e.streak, at: e.stone.body.getPosition() });
      stage.focus = Math.max(0.9, tower.height + 0.6);
      this.refill();
      this.notify('photo');
    } else if (e.type === 'slip') {
      stage.shake = 0.35;
      haptic('warning');
      this.notify('slip', { left: e.left });
    } else if (e.type === 'recovered') {
      this.lower();
      this.refill();
    } else if (e.type === 'rest') this.lower();
    else if (e.type === 'held') {
      this.slow = 0.4;
      stage.shake = 0.9;
      sound.play('sfx_collapse', 0.6, 1.1);
      this.notify('held', { stone: e.stone });
    } else if (e.type === 'fall') {
      if (this.finger?.inPlane) {
        tower.held.stone.body.setGravityScale(1);
        tower.held = null;
        this.tray[this.finger.slot] = null;
      }
      this.finger = null;
      stage.showPlumb(null);
      this.slow = 0.35;
      stage.shake = 1;
      sound.play('sfx_collapse', 0.75);
      haptic('error');
      stage.zoom = 1.22;
      this.over = true;
      this.notify('fell');
    }
  }

  // A collapse that stopped at a thing leaves a lower tower: the camera and the number come down to it.
  lower() {
    this.stage.focus = Math.max(0.9, this.tower.height + 0.6);
    this.notify('height', { cm: this.cm, now: this.tower.height * 10 });
  }

  update(dt) {
    const { stage, tower } = this;
    this.idle += dt;
    this.slow += (1 - this.slow) * (1 - Math.exp(-dt * 1.6));
    this.carry(dt);
    tower.update(dt * this.slow);
    for (const e of tower.events.splice(0)) this.handle(e);
    stage.follow(tower, dt * this.slow);
    for (const s of tower.stones) {
      if (!s.lost) continue;
      const p = s.body.getPosition();
      if (p.y < WATER && !this.sunk.has(s.id)) {
        this.sunk.add(s.id);
        const v = s.body.getLinearVelocity();
        const piece = stage.pieces.get(s.id);
        stage.splash(p.x, piece?.z || 0, Math.min(1, 0.35 + Math.abs(v.y) * 0.09));
        this.sound.play('sfx_splash', 0.6, 0.85 + Math.random() * 0.35, 0.06);
        s.body.setLinearDamping(6);
        s.body.setAngularDamping(4);
      }
      if (p.y < -6) s.body.setActive(false);
    }
    if (tower.fallen) {
      const top = Math.max(0, ...tower.stones.filter((s) => !s.lost).map((s) => s.body.getPosition().y));
      stage.focus = Math.max(0.9, Math.min(stage.focus, top + 0.6));
    }
    this.tray.forEach((stone, i) => {
      if (!stone || (this.finger?.slot === i && this.finger.mode === 'lift')) return;
      const k = 1 - Math.exp(-dt * 14);
      this.angles[i] += (this.turning[i] - this.angles[i]) * k;
      if (stage.pieces.get(stone.id)?.paint.done) this.lift[i] *= Math.exp(-dt * 9);
      stage.rest(stone, i, this.angles[i], this.lift[i]);
    });
    if (this.over) this.after += dt;
    if (this.over && !this.told && this.after > (this.complete ? 1.6 : 2.3)) this.end();
  }

  end() {
    if (this.told) return;
    this.told = true;
    this.notify('over', { cm: this.cm, complete: !!this.complete });
  }
}
