import { ARENA, NavGrid, angleDiff, buildShape, castRay, isClear, pushOut, rayCircle, tracePath } from './geometry.js';
import { GADGETS, PERKS, WEAPONS, damageAt } from './arsenal.js';
import { botBrain, makeBot, stepBot } from './bots.js';
import { BOSSES, makeBoss, stepBoss } from './bosses.js';
import { endlessWave } from './missions.js';

const PLAYER_RADIUS = 26;
const DASH_TIME = 0.18;
const DASH_SPEED = 900;
const BANK_CAP = 3;

/*
 * The whole fight without any drawing or sound. It reads an input object and
 * pushes events, so the same code runs on the phone and in the test players.
 */
export class World {
  constructor({ config, mission, loadout, random = Math.random }) {
    this.tuning = config.tuning;
    this.mission = mission;
    this.loadout = loadout;
    this.random = random;
    this.shapes = config.layouts[mission.layout].items.map(buildShape);
    this.nav = new NavGrid(this.shapes);
    this.time = 0;
    this.status = 'fight';
    this.events = [];
    this.bots = [];
    this.shots = [];
    this.pending = [];
    this.wave = -1;
    this.waveTimer = 0.6;
    this.progress = 0;
    this.spawnTimer = 0;
    this.spawnIndex = 0;
    this.perkGiven = false;
    this.offers = [];
    this.stats = { hits: 0, kills: 0, bankKills: 0, coins: 0, shots: 0, landed: 0 };
    this.volleyTimer = 5;
    this.volley = 0;
    this.setLevel(mission.level);
    const weapon = WEAPONS[loadout.weapon];
    const start = config.layouts[mission.layout].start || [360, 890];
    const hearts = this.tuning.hearts + (loadout.hearts || 0);
    this.player = {
      x: start[0], y: start[1], r: PLAYER_RADIUS, vx: 0, vy: 0, aim: -Math.PI / 2, aiming: false,
      hp: hearts, maxHp: hearts, safe: 0, ammo: weapon.mag, reload: 0, cooldown: 0,
      dash: 0, dashX: 0, dashY: -1, dashCooldown: 0, charge: 0.5, gadget: 0, decoy: null, guard: false,
      perks: {},
    };
    pushOut(this.shapes, this.player);
  }

  setLevel(level) {
    this.brain = botBrain(level, this.tuning.botSkill);
  }

  emit(type, data) {
    this.events.push({ type, ...data });
  }

  perk(id) {
    return this.player.perks[id] || 0;
  }

  get weapon() {
    return WEAPONS[this.loadout.weapon];
  }

  get magazine() {
    return this.weapon.mag;
  }

  get bounces() {
    return this.weapon.bounces + this.perk('cushion');
  }

  bankPower(bounces) {
    return Math.min(BANK_CAP + this.perk('english') * 1.25, 1 + bounces * (1 + this.perk('english') * 0.5));
  }

  get reloadTime() {
    return this.weapon.reload * (1 - 0.28 * this.perk('chalkup'));
  }

  get dashDelay() {
    return this.tuning.dashCooldown * (1 - 0.12 * (this.loadout.dash || 0)) * (1 - 0.25 * this.perk('slick'));
  }

  // What the bots believe the player is: the decoy fools them while it stands.
  get mark() {
    return this.player.decoy || this.player;
  }

  step(dt, input) {
    if (this.status !== 'fight') return;
    this.time += dt;
    const slow = this.player.gadget > 0 && this.loadout.gadget === 'focus' ? 0.35 : 1;
    this.stepPlayer(dt * (slow < 1 ? 0.85 : 1), input);
    this.stepSpawns(dt * slow);
    this.stepVolley(dt * slow);
    this.shooting = this.bots.reduce((n, b) => n + (b.phase === 'wind' || b.phase === 'burst' ? 1 : 0), 0);
    for (const bot of [...this.bots]) {
      if (bot.hp <= 0) continue;
      if (bot.spawn > 0) bot.spawn -= dt * slow;
      else if (bot.boss) stepBoss(this, bot, dt * slow);
      else stepBot(this, bot, dt * slow);
    }
    this.separate();
    this.stepShots(dt, slow);
    this.bots = this.bots.filter((b) => b.hp > 0);
    if (this.status === 'fight') this.stepGoal(dt * slow);
  }

  stepPlayer(dt, input) {
    const p = this.player;
    p.safe = Math.max(0, p.safe - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.cooldown -= dt;
    p.charge = Math.min(1, p.charge + dt * 0.012);
    if (p.gadget > 0) {
      p.gadget -= dt;
      if (p.gadget <= 0) {
        p.decoy = null;
        this.emit('gadgetEnd', { x: p.x, y: p.y });
      }
    }
    const push = Math.min(1, Math.hypot(input.mx, input.my));
    const speed = this.tuning.playerSpeed * (1 + 0.12 * this.perk('slick'));
    const heading = Math.atan2(input.my, input.mx);
    if (input.dash && p.dashCooldown <= 0) {
      p.dash = DASH_TIME;
      p.dashCooldown = this.dashDelay;
      const a = push > 0.2 ? heading : p.aim + Math.PI;
      p.dashX = Math.cos(a);
      p.dashY = Math.sin(a);
      p.safe = Math.max(p.safe, DASH_TIME + 0.08);
      this.emit('dash', { x: p.x, y: p.y });
      if (this.perk('blastdash')) this.explode(p.x, p.y, 100, 28, 1);
    }
    if (p.dash > 0) {
      p.dash -= dt;
      p.vx = p.dashX * DASH_SPEED;
      p.vy = p.dashY * DASH_SPEED;
    } else {
      const k = Math.min(1, dt * 16);
      p.vx += (Math.cos(heading) * push * speed - p.vx) * k;
      p.vy += (Math.sin(heading) * push * speed - p.vy) * k;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    pushOut(this.shapes, p);

    if (input.gadget && this.loadout.gadget && p.charge >= 1 && p.gadget <= 0) this.useGadget();

    p.aiming = input.aim !== null && input.aim !== undefined;
    if (p.aiming) p.aim = this.assistedAim(input.aim);
    else if (push > 0.2) p.aim += angleDiff(heading, p.aim) * Math.min(1, dt * 10);

    if (p.reload > 0) {
      p.reload -= dt;
      if (p.reload <= 0) {
        p.ammo = this.magazine;
        this.emit('loaded', { x: p.x, y: p.y });
      }
    } else if (p.ammo <= 0 || (!input.fire && p.ammo < this.magazine && p.cooldown < -0.7)) {
      p.reload = this.reloadTime;
    }
    if (input.fire && p.aiming && p.cooldown <= 0 && p.ammo > 0) {
      p.reload = 0;
      this.playerFire();
    }
  }

  // Nudges the aim onto the closest path that would really score, bounced or straight.
  assistedAim(raw) {
    const range = this.tuning.aimAssist;
    if (range <= 0) return raw;
    const p = this.player;
    const targets = this.bots.filter((b) => b.spawn <= 0);
    if (!targets.length) return raw;
    for (let i = 0; i <= 4; i++) {
      for (const side of i ? [1, -1] : [1]) {
        const angle = raw + (side * i * range) / 4;
        const path = tracePath(this.shapes, p.x, p.y, angle, this.bounces, this.weapon.reach, targets, 0);
        if (path.target && !(path.target.armour && path.bounces === 0)) return angle;
      }
    }
    return raw;
  }

  playerFire() {
    const p = this.player;
    const w = this.weapon;
    p.ammo--;
    p.cooldown = 1 / (w.rate * (1 + 0.25 * this.perk('trigger')));
    this.stats.shots++;
    const mx = p.x + Math.cos(p.aim) * 6;
    const my = p.y + Math.sin(p.aim) * 6;
    for (let i = 0; i < w.pellets; i++) {
      const offset = w.pellets > 1 ? (i / (w.pellets - 1) - 0.5) * w.spread : (this.random() - 0.5) * w.spread;
      this.shots.push({
        mine: true, x: mx, y: my, a: p.aim + offset, speed: w.speed, damage: damageAt(this.loadout.weapon, this.loadout.level || 0),
        bounced: 0, bounces: this.bounces, reach: w.reach, splash: w.splash || 0, pierce: !!w.pierce, hit: null, trail: [[mx, my]],
      });
    }
    this.emit('shoot', { x: mx, y: my, a: p.aim, weapon: this.loadout.weapon });
  }

  botFire(bot, angle, { speed = this.brain.shotSpeed, bounces = 0, size = 8 } = {}) {
    const x = bot.x + Math.cos(angle) * bot.r;
    const y = bot.y + Math.sin(angle) * bot.r;
    this.shots.push({ mine: false, x: bot.x, y: bot.y, a: angle, speed, bounced: 0, bounces, reach: 2600, size, from: bot.n, trail: [[x, y]] });
    this.emit('botShoot', { x, y, a: angle, n: bot.n });
  }

  useGadget() {
    const p = this.player;
    p.charge = 0;
    p.gadget = GADGETS[this.loadout.gadget].seconds;
    if (this.loadout.gadget === 'decoy') p.decoy = { x: p.x, y: p.y, vx: 0, vy: 0, r: p.r, aim: p.aim };
    this.emit('gadget', { x: p.x, y: p.y, id: this.loadout.gadget });
  }

  stepShots(dt, slow) {
    const p = this.player;
    const shield = p.gadget > 0 && this.loadout.gadget === 'rack';
    const alive = [];
    for (let i = 0; i < this.shots.length; i++) {
      const s = this.shots[i];
      if (this.advance(s, s.speed * dt * (s.mine ? Math.max(slow, 0.6) : slow), shield)) alive.push(s);
    }
    this.shots = alive;
  }

  advance(s, distance, shield) {
    const p = this.player;
    while (distance > 0) {
      const dx = Math.cos(s.a);
      const dy = Math.sin(s.a);
      const wall = castRay(this.shapes, s.x, s.y, dx, dy, 5);
      let reach = Math.min(wall.t, distance, s.reach);
      let body = null;
      if (s.mine) {
        for (const b of this.bots) {
          if (b.hp <= 0 || b.spawn > 0 || s.hit?.includes(b)) continue;
          const d = rayCircle(s.x, s.y, dx, dy, b.x, b.y, b.r + 6);
          if (d < reach) { reach = d; body = b; }
        }
      } else {
        const d = rayCircle(s.x, s.y, dx, dy, p.x, p.y, shield ? p.r + 34 : p.r + s.size - 10);
        if (d < reach) { reach = d; body = p; }
      }
      s.x += dx * reach;
      s.y += dy * reach;
      s.reach -= reach;
      distance -= reach;
      if (body === p) {
        if (shield) {
          s.mine = true;
          s.a = Math.atan2(s.y - p.y, s.x - p.x);
          s.damage = 16;
          s.bounced = 1;
          s.bounces = 2;
          s.splash = 0;
          s.hit = null;
          this.emit('clank', { x: s.x, y: s.y });
          continue;
        }
        if (p.safe > 0) {
          s.x += dx * (p.r * 2);
          s.y += dy * (p.r * 2);
          if (castRay(this.shapes, s.x - dx * p.r * 2, s.y - dy * p.r * 2, dx, dy, 5).t < p.r * 2) return false;
          continue;
        }
        this.hurtPlayer(s.x, s.y);
        return false;
      }
      if (body) {
        if (s.splash) {
          this.explode(s.x, s.y, s.splash, s.damage, s.bounced);
          return false;
        }
        this.stats.landed++;
        const through = this.hitBot(body, s.damage, s.bounced, s.a, s.x, s.y);
        if (!s.pierce || !through) return false;
        (s.hit ||= []).push(body);
        continue;
      }
      if (s.reach <= 0) return false;
      if (wall.t > reach + 1e-6) break;
      if (wall.shape?.item.t === 'chalk') {
        this.breakChalk(wall.shape, s.mine ? s.bounced : 0);
        return false;
      }
      if (s.bounced >= s.bounces) {
        if (s.splash) this.explode(s.x, s.y, s.splash, s.damage, s.bounced);
        else this.emit('fizzle', { x: s.x, y: s.y, mine: s.mine });
        return false;
      }
      const dot = dx * wall.nx + dy * wall.ny;
      s.a = Math.atan2(dy - 2 * dot * wall.ny, dx - 2 * dot * wall.nx);
      s.x += wall.nx * 0.05;
      s.y += wall.ny * 0.05;
      s.bounced++;
      s.hit = null;
      s.trail.push([s.x, s.y]);
      if (s.trail.length > 4) s.trail.shift();
      this.emit('bounce', { x: s.x, y: s.y, mine: s.mine, bounced: s.bounced });
      if (s.mine && this.perk('magnet')) this.steer(s);
      if (s.mine && this.perk('split') && s.bounced === 1 && !s.twin) {
        s.twin = true;
        this.shots.push({ ...s, a: s.a + 0.16, damage: s.damage * 0.6, hit: null, trail: [[s.x, s.y]] });
        s.a -= 0.05;
      }
    }
    return true;
  }

  steer(s) {
    let best = 0.4;
    let turn = 0;
    for (const b of this.bots) {
      if (b.spawn > 0 || b.hp <= 0 || !isClear(this.shapes, s.x, s.y, b.x, b.y)) continue;
      const d = angleDiff(Math.atan2(b.y - s.y, b.x - s.x), s.a);
      if (Math.abs(d) < best) { best = Math.abs(d); turn = d; }
    }
    s.a += turn;
  }

  // Returns true when the hit went through, false when striped armour stopped it.
  hitBot(bot, damage, bounced, angle, x, y) {
    if (bot.armour && bounced === 0) {
      this.emit('clank', { x, y });
      return false;
    }
    const total = damage * this.bankPower(bounced) * (bot.dizzy > 0 ? 1.5 : 1);
    bot.hp -= total;
    bot.flash = 0.12;
    bot.hurt = 1.2;
    if (!bot.boss) {
      bot.x += Math.cos(angle) * 5;
      bot.y += Math.sin(angle) * 5;
      pushOut(this.shapes, bot);
    }
    if (bounced > 0) this.player.charge = Math.min(1, this.player.charge + 0.035 * bounced * Math.min(1, damage / 10));
    this.emit('hit', { x, y, damage: Math.round(total), bounced });
    if (bot.hp <= 0) this.killBot(bot, bounced);
    return true;
  }

  killBot(bot, bounced) {
    bot.hp = 0;
    this.stats.kills++;
    const coins = (bot.boss ? 40 : 4) + (bounced > 0 ? 4 : 0);
    this.stats.coins += coins;
    if (bounced > 0) this.stats.bankKills++;
    this.emit('kill', { x: bot.x, y: bot.y, n: bot.n, armour: bot.armour, bounced, boss: !!bot.boss, r: bot.r, coins });
    if (bot.split) {
      for (const side of [-1, 1]) {
        const child = makeBoss(this, bot.split, bot.x + side * 46, bot.y);
        child.spawn = 0.5;
        this.bots.push(child);
      }
    }
  }

  explode(x, y, radius, damage, bounced) {
    this.emit('boom', { x, y, r: radius });
    for (const b of this.bots) {
      if (b.hp <= 0 || b.spawn > 0) continue;
      if (Math.hypot(b.x - x, b.y - y) < radius + b.r) this.hitBot(b, damage, bounced, Math.atan2(b.y - y, b.x - x), b.x, b.y);
    }
  }

  breakChalk(shape, bounced) {
    this.shapes = this.shapes.filter((s) => s !== shape);
    this.nav = new NavGrid(this.shapes);
    this.explode(shape.x, shape.y, 130, 40, Math.max(1, bounced));
    const p = this.player;
    if (Math.hypot(p.x - shape.x, p.y - shape.y) < 120 && p.safe <= 0) this.hurtPlayer(shape.x, shape.y);
  }

  hurtPlayer(x, y) {
    const p = this.player;
    if (p.safe > 0 || this.status !== 'fight') return;
    p.safe = this.tuning.mercySeconds;
    if (p.guard) {
      p.guard = false;
      this.emit('guard', { x: p.x, y: p.y });
      return;
    }
    p.hp--;
    this.stats.hits++;
    this.emit('hurt', { x: p.x, y: p.y, fromX: x, fromY: y });
    if (p.hp <= 0) {
      this.status = 'lost';
      this.emit('lost', { x: p.x, y: p.y });
    }
  }

  separate() {
    const list = this.bots;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) this.unstick(a, list[j], a.boss ? 0 : list[j].boss ? 1 : 0.5);
      const p = this.player;
      const d = Math.hypot(p.x - a.x, p.y - a.y) || 1;
      if (a.spawn > 0 || d >= p.r + a.r) continue;
      if (a.rams) this.hurtPlayer(a.x, a.y);
      const overlap = p.r + a.r - d;
      p.x += ((p.x - a.x) / d) * overlap;
      p.y += ((p.y - a.y) / d) * overlap;
      pushOut(this.shapes, p);
    }
  }

  unstick(a, b, share) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const overlap = a.r + b.r + 4 - d;
    if (overlap <= 0) return;
    a.x -= (dx / d) * overlap * share;
    a.y -= (dy / d) * overlap * share;
    b.x += (dx / d) * overlap * (1 - share);
    b.y += (dy / d) * overlap * (1 - share);
    pushOut(this.shapes, a);
    pushOut(this.shapes, b);
  }

  // A living captain (7) calls volleys: everyone with a line of fire winds up together.
  stepVolley(dt) {
    this.volley = Math.max(0, this.volley - dt);
    const captain = this.bots.find((b) => b.n === 7 && !b.boss && b.spawn <= 0);
    if (!captain) return;
    this.volleyTimer -= dt;
    if (this.volleyTimer > 0) return;
    this.volleyTimer = 7;
    this.volley = 0.5;
    this.emit('volley', { x: captain.x, y: captain.y });
  }

  get captain() {
    return this.bots.some((b) => b.n === 7 && b.spawn <= 0);
  }

  stepSpawns(dt) {
    const { goal } = this.mission;
    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.startWave(this.wave + 1);
      return;
    }
    if (goal !== 'hold' && goal !== 'survive' && goal !== 'target') return;
    this.spawnTimer -= dt;
    const crowd = this.bots.length;
    if (crowd >= this.mission.crowd || this.spawnTimer > 0) return;
    const pool = this.mission.reserve;
    this.addBot(pool[this.spawnIndex++ % pool.length]);
    this.spawnTimer = this.mission.every;
  }

  startWave(index) {
    this.wave = index;
    this.player.guard = this.perk('guard') > 0;
    const list = this.mission.endless ? endlessWave(index, this.random) : this.mission.waves[index];
    if (this.mission.endless) this.setLevel(0.3 + index * 0.05 + index * index * 0.006);
    for (const code of list) this.addBot(code);
    this.emit('wave', { index, total: this.mission.endless ? 0 : this.mission.waves.length });
  }

  addBot(code) {
    const spot = this.spawnSpot();
    const bot = BOSSES[code] ? makeBoss(this, code, 360, ARENA.t + 150) : makeBot(this, Number(code), spot.x, spot.y);
    if (this.mission.goal === 'target' && bot.n === 7 && !this.bots.some((b) => b.wanted) && !this.targetSeen) {
      bot.wanted = true;
      this.targetSeen = true;
      bot.hp = bot.maxHp = bot.maxHp * 5;
    }
    pushOut(this.shapes, bot);
    this.bots.push(bot);
    this.emit('spawn', { x: bot.x, y: bot.y });
  }

  spawnSpot() {
    const p = this.player;
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 24; i++) {
      const x = ARENA.l + 40 + this.random() * (ARENA.r - ARENA.l - 80);
      const y = ARENA.t + 40 + this.random() * 420;
      if (!this.nav.isOpen(x, y)) continue;
      const near = this.bots.reduce((m, b) => Math.min(m, Math.hypot(b.x - x, b.y - y)), 200);
      const score = Math.min(420, Math.hypot(p.x - x, p.y - y)) + near + this.random() * 60;
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
    return best || { x: 360, y: ARENA.t + 60 };
  }

  stepGoal(dt) {
    const { goal, seconds, zone } = this.mission;
    const p = this.player;
    if (goal === 'hold' || goal === 'survive') {
      this.inZone = goal === 'survive' || Math.hypot(p.x - zone[0], p.y - zone[1]) < zone[2];
      if (this.inZone && this.wave >= 0) this.progress += dt / seconds;
      if (this.progress >= 1) return this.win();
      if (this.progress >= 0.5 && !this.perkGiven && this.mission.perks) {
        this.perkGiven = true;
        this.offerPerks();
      }
      return undefined;
    }
    if (this.wave < 0 || this.waveTimer > 0) return undefined;
    if (goal === 'target') {
      const target = this.bots.find((b) => b.wanted);
      this.progress = target ? 1 - target.hp / target.maxHp : 1;
      return target ? undefined : this.win();
    }
    if (this.bots.length) return undefined;
    if (!this.mission.endless && this.wave >= this.mission.waves.length - 1) return this.win();
    this.waveTimer = 0.7;
    if (this.mission.perks && (!this.mission.endless || this.wave % 2 === 1)) this.offerPerks();
    return undefined;
  }

  offerPerks() {
    const pool = Object.keys(PERKS).filter((id) => this.perk(id) < PERKS[id].max && !(id === 'patch' && this.player.hp >= this.player.maxHp));
    this.offers = [];
    while (this.offers.length < 3 && pool.length) this.offers.push(pool.splice(Math.floor(this.random() * pool.length), 1)[0]);
    if (!this.offers.length) return;
    this.status = 'perk';
    this.emit('perk', {});
  }

  takePerk(id) {
    const p = this.player;
    p.perks[id] = this.perk(id) + 1;
    if (id === 'patch') p.hp = Math.min(p.maxHp, p.hp + 2);
    if (id === 'guard') p.guard = true;
    this.shots = this.shots.filter((s) => s.mine);
    p.safe = Math.max(p.safe, 0.8);
    this.status = 'fight';
  }

  win() {
    this.status = 'won';
    this.shots = [];
    this.emit('won', { x: this.player.x, y: this.player.y });
  }
}
