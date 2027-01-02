// The tower: stones, the held stone, and the rules for "settled" and "fallen". No drawing or sound.
// Everything moves in one upright plane, so a tower never fails in a direction the player cannot see.
import { Chain, Polygon, Settings, Vec2, World } from '../vendor/planck.js';
import { plinthLedge } from './plinth.js';
import { bounds } from './shapes.js';

Settings.maxPolygonVertices = 12;

export const STEP = 1 / 120;
const STILL = 0.05;
const CENTRED = 0.13;

export class Tower {
  constructor(tuning = {}) {
    this.t = { gravity: 16, grip: 0.85, steady: 1, slips: 2, ...tuning };
    this.world = new World({ gravity: new Vec2(0, -this.t.gravity), allowSleep: true });
    this.stones = [];
    this.held = null;
    this.waiting = null;
    this.events = [];
    this.height = 0;
    this.best = 0;
    this.time = 0;
    this.spare = 0;
    this.fallen = false;
    this.slips = this.t.slips;
    this.streak = 0;
    this.keeper = null;
    this.paid = false;
    this.broke = false;
    this.lostAt = 0;
    const ground = this.world.createBody();
    const { points } = plinthLedge();
    const line = [[points[0][0] - 0.25, -3], ...points, [points[points.length - 1][0] + 0.25, -3]];
    ground.createFixture({ shape: new Chain(line.map(([x, y]) => new Vec2(x, y))), friction: 0.95 });
    this.ground = ground;
    this.world.on('post-solve', (contact, impulse) => {
      const hit = Math.max(...impulse.normalImpulses);
      if (hit > 0.12) {
        const p = contact.getWorldManifold(null)?.points[0];
        this.events.push({ type: 'hit', power: Math.min(1, hit / 3), x: p?.x || 0, y: p?.y || 0 });
      }
    });
  }

  place(stone, x, y, angle) {
    const body = this.world.createBody({ type: 'dynamic', position: new Vec2(x, y), angle, linearDamping: 0.15, angularDamping: 0.7 * this.t.steady });
    for (const part of stone.shape.parts || [stone.shape.outline]) {
      body.createFixture({
        shape: new Polygon(part.map(([px, py]) => new Vec2(px, py))),
        density: stone.weight ?? 1,
        friction: this.t.grip * (stone.grip ?? 1),
        restitution: 0.02,
      });
    }
    body.setUserData(stone);
    stone.body = body;
    this.stones.push(stone);
    return stone;
  }

  hold(stone, x, y, angle) {
    this.place(stone, x, y, angle);
    stone.body.setGravityScale(0);
    stone.body.setSleepingAllowed(false);
    this.held = { stone, x, y, angle };
  }

  aim(x, y, angle) {
    Object.assign(this.held, { x, y, angle });
  }

  drop() {
    const { stone } = this.held;
    stone.body.setGravityScale(1);
    stone.body.setSleepingAllowed(true);
    const v = stone.body.getLinearVelocity();
    stone.body.setLinearVelocity(new Vec2(v.x * 0.12, v.y * 0.12));
    stone.body.setAngularVelocity(stone.body.getAngularVelocity() * 0.2);
    this.held = null;
    this.paid = false;
    this.broke = false;
    this.waiting = { stone, quiet: 0, time: 0 };
  }

  takeBack() {
    const { stone } = this.held;
    this.world.destroyBody(stone.body);
    this.stones.pop();
    stone.body = null;
    this.held = null;
  }

  // The hand: a soft spring, so a held stone can lean on the tower without bulldozing it.
  guide() {
    const { stone, x, y, angle } = this.held;
    const b = stone.body;
    const m = b.getMass();
    const p = b.getPosition();
    const v = b.getLinearVelocity();
    let fx = (x - p.x) * 420 - v.x * 38;
    let fy = (y - p.y) * 420 - v.y * 38;
    const f = Math.hypot(fx, fy);
    const cap = 34;
    if (f > cap && this.touching(stone).length) {
      fx *= cap / f;
      fy *= cap / f;
    } else if (f > 900) {
      fx *= 900 / f;
      fy *= 900 / f;
    }
    b.applyForceToCenter(new Vec2(fx * m, fy * m), true);
    let turn = angle - b.getAngle();
    turn = Math.max(-0.5, Math.min(0.5, turn));
    b.applyTorque(b.getInertia() * (turn * 300 - b.getAngularVelocity() * 34), true);
  }

  touching(stone) {
    const out = [];
    for (let c = stone.body.getContactList(); c; c = c.next) if (c.contact.isTouching()) out.push(c.other.getUserData());
    return out;
  }

  // The stone directly under a point, for the plumb line. Null means the boulder or nothing.
  under(x, y, skip) {
    let found = null;
    for (const s of this.stones) {
      if (s === skip || s.lost) continue;
      const p = s.body.getPosition();
      const box = bounds(s.shape.outline, s.body.getAngle(), p.x, p.y);
      if (p.y < y && x > box.left && x < box.right && (!found || p.y > found.y)) found = { stone: s, x: p.x, y: p.y, top: box.top };
    }
    return found;
  }

  centred(stone) {
    const p = stone.body.getPosition();
    const below = this.under(p.x, p.y, stone);
    return !!below && Math.abs(below.x - p.x) < CENTRED;
  }

  measure() {
    let top = 0;
    for (const s of this.stones) {
      if (s === this.held?.stone || s.lost) continue;
      const p = s.body.getPosition();
      top = Math.max(top, bounds(s.shape.outline, s.body.getAngle(), p.x, p.y).top);
    }
    return top;
  }

  update(dt) {
    this.spare = Math.min(this.spare + dt, 0.11);
    while (this.spare >= STEP) {
      this.spare -= STEP;
      this.tick();
    }
  }

  tick() {
    this.time += STEP;
    if (this.held) this.guide();
    this.world.step(STEP, 10, 8);
    for (const s of this.stones) {
      if (s === this.held?.stone || s.lost) continue;
      if (s.body.getPosition().y < -0.95) {
        s.lost = true;
        if (this.fallen) continue;
        // A stone that never settled is only a slip. Losing one the tower stood on ends the run, unless a thing
        // still holds the part below. However many stones go down together, it costs one chance.
        const saved = !s.settled || !!this.keeper;
        if (saved && (this.paid || this.slips > 0)) {
          this.lostAt = this.time;
          if (!this.paid) {
            this.paid = true;
            this.slips--;
            this.streak = 0;
            this.events.push({ type: 'slip', stone: s, left: this.slips });
          }
          if (s.settled && !this.broke) {
            this.broke = true;
            this.events.push({ type: 'held', stone: this.keeper });
          }
        } else {
          this.fallen = true;
          this.waiting = null;
          for (const each of this.stones) each.body.setType('dynamic');
          this.events.push({ type: 'fall' });
        }
      }
    }
    if (this.fallen) return;
    const w = this.waiting;
    // A collapse between two drops has nothing waiting to settle, so it ends on time alone.
    if (this.paid && !w && this.time - this.lostAt > 2) {
      this.paid = false;
      this.broke = false;
      this.height = this.measure();
      this.events.push({ type: 'rest' });
    }
    if (!w) return;
    w.time += STEP;
    const calm = this.stones.every((s) => {
      if (s === this.held?.stone || s.lost) return true;
      const v = s.body.getLinearVelocity();
      return Math.hypot(v.x, v.y) < STILL && Math.abs(s.body.getAngularVelocity()) < STILL;
    });
    w.quiet = calm ? w.quiet + STEP : 0;
    if (w.quiet < 0.45 && w.time < 7) return;
    this.waiting = null;
    this.height = this.measure();
    this.best = Math.max(this.best, this.height);
    if (w.stone.lost) {
      this.events.push({ type: 'recovered' });
      return;
    }
    w.stone.settled = true;
    const centred = this.centred(w.stone);
    this.streak = centred ? this.streak + 1 : 0;
    if (centred) {
      w.stone.body.setAngularDamping(3);
      w.stone.body.setLinearDamping(1.2);
      for (let f = w.stone.body.getFixtureList(); f; f = f.getNext()) f.setFriction(1.1);
    }
    if (w.stone.thing) this.anchor(w.stone);
    this.events.push({ type: 'settled', stone: w.stone, centred, streak: this.streak, height: this.height });
  }

  // A thing set down safely anchors the tower: it and everything below it no longer moves, until the run ends.
  // A later collapse stops there.
  // It also gives back one lost chance.
  anchor(thing) {
    this.slips = Math.min(this.t.slips, this.slips + 1);
    const { y } = thing.body.getPosition();
    this.keeper = thing;
    for (const s of this.stones) if (s.settled && !s.lost && s.body.getPosition().y <= y) s.body.setType('static');
  }
}
