// The rules. Draws nothing: a car on a ribbon, a swaying pile of riders with Grandma on top, and what she does when she falls off.
import { DS, Road, randomizer } from './road.js';
import { CARS, GRANDMA, RIDERS } from './riders.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STEP = 1 / 120; const WILD = 0.75; export const STREAK = 5;
const EARLY = [0, 0.75, 0.6, 0.4, 0.2]; const LIKES = { coins: 0.4, edge: 0.3 };
export const ROOF = 1.55; export const ROPE = 7;

// hw half width, hl half length, tall how high you must jump to clear it. soft slows, hard costs a rider.
export const THINGS = {
  hay: { hw: 0.75, hl: 0.7, tall: 1.1, soft: 1 }, cone: { hw: 0.5, hl: 0.5, tall: 0.9, soft: 0.6 }, crate: { hw: 0.75, hl: 0.7, tall: 1.2, soft: 1 }, skull: { hw: 0.75, hl: 0.6, tall: 1, soft: 1 }, snowman: { hw: 0.8, hl: 0.7, tall: 1.6, soft: 1 }, balloons: { hw: 0.7, hl: 0.7, tall: 2, soft: 0.2 }, fern: { hw: 0.8, hl: 0.7, tall: 1.2, soft: 0.6 }, puff: { hw: 1, hl: 0.8, tall: 1.2, soft: 0.3 }, coconut: { hw: 0.7, hl: 0.6, tall: 1, hard: 1 },
  rock: { hw: 1.05, hl: 0.9, tall: 1.5, hard: 1 }, log: { hw: 1.4, hl: 0.5, tall: 1, hard: 1 }, cactus: { hw: 0.7, hl: 0.5, tall: 2.6, hard: 1 }, pine: { hw: 0.9, hl: 0.8, tall: 2.6, hard: 1 }, lava: { hw: 1.1, hl: 1, tall: 1, hard: 1 }, barrier: { hw: 1.3, hl: 0.4, tall: 1.2, hard: 1 }, gate: { hw: 1.3, hl: 0.4, tall: 1.2, hard: 1 }, bone: { hw: 1.3, hl: 0.5, tall: 1.2, hard: 1 }, anchor: { hw: 1, hl: 0.6, tall: 1.6, hard: 1 }, thunder: { hw: 1.15, hl: 0.9, tall: 1.8, hard: 1 }, crater: { hw: 1.2, hl: 1.1, tall: 0.6, hard: 1 },
  boulder: { hw: 0.95, hl: 0.9, tall: 1.8, hard: 1 }, snowball: { hw: 0.95, hl: 0.9, tall: 1.8, hard: 1 }, ember: { hw: 0.8, hl: 0.8, tall: 1.4, hard: 1 }, donut: { hw: 1, hl: 0.9, tall: 1.4, hard: 1 }, fish: { hw: 0.9, hl: 0.8, tall: 1, soft: 1 }, star: { hw: 0.8, hl: 0.8, tall: 1.4, hard: 1 }, meteor: { hw: 0.9, hl: 0.9, tall: 1.5, hard: 1 },
  tumble: { hw: 0.8, hl: 0.8, tall: 1.5, soft: 0.8 }, croc: { hw: 1.2, hl: 0.6, tall: 1, hard: 1 }, taxi: { hw: 1.1, hl: 1.9, tall: 1.7, hard: 1 }, horse: { hw: 0.9, hl: 0.8, tall: 1.8, hard: 1 }, raptor: { hw: 0.8, hl: 0.8, tall: 1.8, hard: 1 }, wave: { hw: 1.5, hl: 0.7, tall: 1.5, hard: 1 }, balloonist: { hw: 1, hl: 1, tall: 2.4, hard: 1 }, ufo: { hw: 1.2, hl: 1.1, tall: 1.6, hard: 1 },
  truck: { hw: 1.25, hl: 2.4, tall: 3, hard: 1 }, plow: { hw: 1.35, hl: 2.4, tall: 2.6, hard: 1 }, trike: { hw: 1.3, hl: 2, tall: 2.4, hard: 1 }, crab: { hw: 1.3, hl: 1, tall: 1.6, hard: 1 }, plane: { hw: 1.3, hl: 1.6, tall: 1.8, hard: 1 }, rover: { hw: 1.2, hl: 1.6, tall: 1.8, hard: 1 }, slow: { hw: 1.25, hl: 1.8, tall: 2.4, hard: 1 },
  cow: { hw: 0.7, hl: 1, tall: 1.7 }, ramp: { hw: 1.5, hl: 2.2 }, bouncer: { hw: 1.5, hl: 1.2 }, geyser: { hw: 0.9, hl: 0.8 }, hoop: {}, whale: {}, rexleg: { hw: 0.85, hl: 0.9, tall: 9, hard: 1 },
};

export class Sim {
  constructor({ trip = 0, seed = 1, tuning = {}, car = 'car', on = () => {}, start = ['grandpa'], ease = 0, extra = [], ride = 0, only = null, streak = 1, hats = [] } = {}) {
    this.t = 0; this.on = on; this.tune = { speed: 1, wobble: 1, ...tuning }; this.road = new Road(trip, { seed, extra }); this.trip = trip; this.carId = car; this.car = CARS[car] || CARS.car; this.rand = randomizer(seed + trip * 31 + 5); this.ease = Math.max(ease, EARLY[trip] || 0); this.only = only;
    this.g = 21 * (this.road.world.gravity || 1); this.s = 0; this.x = 0; this.v = 0; this.vx = 0; this.y = this.road.at(0).y; this.vy = 0; this.air = 0; this.ax = 0; this.over = 0; this.teeter = 0; this.spin = 0;
    this.pile = []; for (const id of start) this.pile.push(this.layer(id)); this.top = this.layer('grandma'); this.mode = 'roof'; // roof, tow, fly (to the rope or back), gone
    this.tow = { x: 0, vx: 0, y: 0, vy: 0, hold: 1, climb: 0 }; this.lean = 0; this.bad = 0; this.scare = 0; this.safe = 0; this.joy = 0; this.turbo = 0; this.coins = 0; this.fares = 0; this.ride = ride; this.falls = 0; this.lost = 0; this.saved = 0; this.over_ = false; this.done = false; this.go = false;
    this.point = null; this.next = 0; this.cn = 0; this.gn = 0; this.flying = []; this.grip = 1; this.wind = 0; this.peak = this.pile.length; this.hits = 0; this.time = 0; this.hoot = 0; this.eggs = 0; this.roar = 0; this.caught = false; this.tired = 0; this.streak = streak; this.neat = true; this.tough = clamp((trip - 1) / 10, 0, 1) + clamp((trip - 11) / 40, 0, 1.2); this.hats = [...hats]; this.whim = null; this.asked = ''; this.peeks = 0; this.rest_ = 1.2; this.granted = 0; this.mark();
  }
  layer(id) { return { id, u: 0, uv: 0, w: 0, wv: 0, g: 0, gv: 0, h: id === 'grandma' ? GRANDMA.h : RIDERS[id].h, m: id === 'grandma' ? GRANDMA.m : RIDERS[id].m, tough: id === 'sumo' || id === 'cow' ? 1 : 0, sit: 1 }; }
  has(id) { return this.pile.some((p) => p.id === id); }
  get stack() { return this.mode === 'roof' ? [...this.pile, this.top] : this.pile; }
  get tall() { let h = 0; for (const p of this.pile) h += p.h; return h; }
  mark() { this.point = { s: Math.max(0, this.s), pile: this.pile.map((p) => p.id), coins: this.coins }; }
  get max() { return (13.4 + Math.min(6.2, this.trip * 0.5)) * this.tune.speed * (this.car.speed || 1); }

  // Back to the last stop after a fall, with the same company. The road is the same, so it can be learned.
  again() {
    const p = this.point; this.s = p.s; this.x = 0; this.v = this.max * 0.6; this.vx = 0; this.vy = 0; const r = this.road.at(this.s); this.y = r.y; this.pile = p.pile.map((id) => this.layer(id)); this.top = this.layer('grandma'); this.mode = 'roof'; Object.assign(this.tow, { x: 0, vx: 0, hold: 1, climb: 0 }); this.over_ = false; this.over = 0; this.teeter = 0; this.bad = 0; this.lean = 0; this.scare = 0; this.safe = 1.6; this.turbo = 0; this.ride = 0; this.flying = []; this.air = 0; this.tired = 0; this.streak = 1; this.neat = true; this.joy = 0; this.hats = []; this.whim = null; this.rest_ = this.time + 1.5;
    for (const o of this.road.items) if (o.s0 !== undefined) { o.s = o.s0; o.x = o.at0; o.hit = false; o.y = 0; o.fell = undefined; o.down = o.near = o.used = o.off = o.toot = o.hop = false; } this.next = 0; this.gn = this.road.gates.findIndex((g) => g.s > this.s + 2); if (this.gn < 0) this.gn = this.road.gates.length; this.cn = this.road.coins.findIndex((c) => c.s > this.s); if (this.cn < 0) this.cn = this.road.coins.length; if (this.ease < 1) this.ease = Math.min(1, this.ease + 0.25);
  }

  // want: { on, x } where x is the lateral place the thumb asks for, on = thumb down
  step(dt, want) { let left = Math.min(dt, 0.11); while (left > 1e-6) { const d = Math.min(STEP, left); this.tick(d, want); left -= d; } }

  tick(dt, want) {
    this.t += dt; if (this.over_) { this.fall(dt); return; } if (this.done) { this.arrive(dt); return; } if (!this.go) { this.sway(dt, 0, 0); return; }
    this.time += dt; const { road } = this; const r = road.at(this.s, 0, (this.r_ ||= {})); const half = r.w; const turbo = this.turbo > 0; const world = road.world;
    // speed
    const top = this.max * (turbo ? 1.45 : 1) * (this.mode === 'tow' ? 0.9 : 1); const flying = this.y > r.y + 0.12 || road.inGap(this.s) !== null; const goal = (want && want.on) || flying ? top : top * 0.55; const was = this.v; const rate = goal > this.v ? (turbo ? 14 : 7) : 9; this.v += clamp(goal - this.v, -rate * dt, rate * dt); const along = (this.v - was) / dt;
    // side to side
    let grip = 1; let wind = 0; for (const z of road.zones) if (this.s > z.s0 && this.s < z.s1) { if (z.type === 'ice' && !this.has('penguin')) grip = 0.22; if (z.type === 'wind') wind = z.dir * 3.2 * (0.7 + 0.5 * Math.sin(this.t * 2.6)); } this.grip = grip * (this.car.slide || 1); this.wind = wind;
    const bend = this.v * this.v * r.k; const cap = (flying ? 9 : 22) * this.grip; const lim = half + 0.95; const x = want && want.x !== undefined ? clamp(want.x, -lim, lim) : this.x;
    let ax = clamp(34 * (x - this.x) - 10.5 * this.vx, -cap, cap); if (!flying) ax += -bend * 0.1 * (2 - this.grip) + wind * 0.5; this.vx += ax * dt; this.vx = clamp(this.vx, -11, 11); this.x += this.vx * dt; this.ax += (ax - this.ax) * Math.min(1, dt * 30);
    this.edges(dt, r, flying);
    this.s += this.v * dt; if (this.mode !== 'gone') this.ride += this.v * dt;
    this.height(dt, flying);
    this.sway(dt, this.ax + (flying ? 0 : bend), along, wind);
    this.pull(dt, bend); this.meet(dt); this.stops(dt); this.wishes();
    this.safe = Math.max(0, this.safe - dt); if (this.turbo > 0) { this.turbo -= dt; if (this.turbo <= 0) { this.joy = 0; this.on('calm'); } }
    this.perks(dt); if (this.mode === 'roof' && this.lean < 0.5) this.thrill(dt * 0.012); if (this.s >= road.end) { this.done = true; this.fares = this.pile.length; this.on('arrive'); }
  }

  thrill(k) { if (this.turbo > 0 || this.over_) return; this.joy = Math.min(1, this.joy + k * (this.trip ? 1 : 2.4) * (this.car.joy || 1) * (this.has('alien') ? 1.4 : 1)); if (this.joy >= 1) { this.turbo = 4.5 + (this.car.turbo || 0) + (this.has('astro') ? 2.5 : 0); this.safe = Math.max(this.safe, 0.3); this.on('turbo'); } }

  // Grandma shouts for something on the road ahead: { kind, n still to do, until where it is over, at the things she means }.
  // She only asks for what can really be reached, never the same twice running if there is another choice.
  wishes() {
    const w = this.whim; if (w) { if (this.s > w.until) { this.whim = null; this.rest_ = this.time + 3; this.on('sulk', w); } return; }
    if (this.mode !== 'roof' || this.turbo > 0 || this.time < this.rest_) return; this.rest_ = this.time + 0.3; const { road, trip } = this; const a = this.s + this.v * 1.5; const z = this.s + this.v * 4.5; if (z > road.end) return; const list = [];
    const g = road.gates[this.gn]; if (g && !this.only && g.s > a && g.s < z) { const left = this.rand() < 0.5; list.push({ kind: 'rider', id: left ? g.left : g.right, n: 1, until: g.s + 1, at: [{ s: g.s, x: left ? -g.x : g.x, up: 2.6 }] }); }
    for (const o of road.items) {
      if (o.s < a || o.hit || o.go || o.drop || o.sweep || o.arc) continue; if (o.s > z) break; const k = THINGS[o.type]; const one = (kind) => { if (!list.some((q) => q.kind === kind)) list.push({ kind, n: 1, until: o.s + 5, at: [o] }); };
      if (o.type === 'cow') { if (this.pile.length < 9) one('cow'); } else if (o.type === 'ramp' || o.type === 'bouncer') { if (!o.wide || trip < 2) one('jump'); }
      else if (k.soft !== undefined) { const q = list.find((e) => e.kind === 'crash'); if (!q) one('crash'); else if (o.s < q.at[0].s + 9) { q.at.push(o); q.until = o.s + 3; if (trip > 1) q.n = 2; } } else if (k.hard && k.hw && trip > 1 && o.type !== 'rexleg') one('near');
    }
    const cs = road.coins.filter((c) => !c.got && c.s > a && c.s < a + 34); if (cs.length > 6) list.push({ kind: 'coins', n: 5, until: cs[cs.length - 1].s + 1.5, at: cs });
    if (trip > 2 && this.peeks < 2) { const x = road.world.sides[1] === 'drop' ? 1 : road.world.sides[0] === 'drop' ? -1 : 0; const p = road.at(a + 20); if (x && p.w > 4 && Math.abs(p.k) < 0.012) list.push({ kind: 'edge', n: 1, until: a + 55, at: [{ s: a + 24, x: x * (p.w - 0.2) }] }); }
    const fresh = list.filter((e) => e.kind !== this.asked); const pool = fresh.length ? fresh : list; if (!pool.length) return; let n = this.rand() * pool.reduce((t, e) => t + (LIKES[e.kind] || 1), 0); this.whim = pool.find((e) => (n -= LIKES[e.kind] || 1) <= 0) || pool[0]; this.asked = this.whim.kind; if (this.asked === 'edge') this.peeks++; this.on('wish', this.whim);
  }
  did(kind, o) {
    const w = this.whim; if (!w || w.kind !== kind || (o && !w.at.includes(o))) return; if (--w.n > 0) { this.on('nearly', w); return; }
    this.whim = null; this.rest_ = this.time + 5; this.granted++; const pay = 3 * this.streak; this.coins += pay; this.on('granted', { w, pay }); this.thrill(0.3);
  }

  edges(dt, r, flying) {
    const half = r.w; const over = Math.abs(this.x) - half; const side = this.x < 0 ? 0 : 1; const kind = this.road.world.sides[side]; const lim = half + 0.95; if (Math.abs(this.x) > lim) { this.x = Math.sign(this.x) * lim; if (this.vx * this.x > 0) this.vx = 0; }
    this.over = Math.max(0, over); if (over > 0.05 && !flying) { if (!this.rub) this.on('rub', { side: side ? 1 : -1, kind }); this.rub = true; if (kind === 'wall' || kind === 'rail') { this.x = Math.sign(this.x) * (half + 0.05); if (this.vx * this.x > 0) this.vx *= 0.4; this.v = Math.max(this.max * 0.5, this.v - 9 * dt); for (const p of this.stack) p.uv += (this.rand() - 0.5) * 0.35; } else if (kind === 'flat') { this.v = Math.max(this.max * 0.5, this.v - 7 * dt); for (const p of this.stack) p.uv += (this.rand() - 0.5) * 0.3; } } else this.rub = false;
    // Two wheels over nothing: a moment to steer back
    if (kind === 'drop' && over > 0.3 && !flying && this.turbo <= 0) { if (this.teeter === 0) { this.on('teeter'); this.did('edge'); } this.teeter += dt / 0.95; this.thrill(dt * 0.25); if (this.teeter >= 1) this.crash('edge'); } else { if (this.teeter > 0.3 && this.teeter < 1 && over <= 0) { this.on('back'); this.thrill(0.12); } this.teeter = over <= 0 ? 0 : Math.max(0, this.teeter - dt); }
  }

  height(dt, flying) {
    const r = this.road.at(this.s, 0, (this.r2_ ||= {})); const gap = this.road.inGap(this.s); const ground = gap ? -1e9 : r.y; const slope = r.slope * this.v; const float = (this.has('balloon') ? 0.72 : 1) * (this.car.float ? 0.85 : 1);
    if (this.y <= ground + 0.12 && this.vy <= slope + 2.2) { const hard = slope - this.vy; if (this.air > 0.28) this.land(hard); this.air = 0; this.y = ground; this.vy = slope; }
    else {
      if (this.air === 0 && this.vy > slope + 2) this.on('lift'); this.air += dt; this.vy -= this.g * float * dt; this.y += this.vy * dt; if (this.air > 0.25) this.thrill(dt * 0.13);
      if (this.y < ground) { this.y = ground; } if (gap && this.y < r.y - 1.4) { if (this.car.float || this.turbo > 0) { this.vy = 9; this.y = r.y; this.on('bounce', {}); } else this.crash('gap'); }
    }
  }
  land(hard) { const far = this.air; this.on('land', { air: far, hard }); const st = this.stack; st.forEach((p, i) => { p.gv = Math.min(p.gv, 0) - 1.2 - 0.12 * hard; p.uv += (this.rand() - 0.5) * 0.12 * hard; }); }
  jump(vy, o, far = false) { this.vy = vy * (far ? 1 : this.car.jump || 1); this.y += 0.15; this.air = 0.01; this.stack.forEach((p, i) => { p.gv += 0.7 + i * 0.35; }); this.on('jump', { o, vy }); }

  // The pile: every rider sits on the one below, held by a spring that softens as the pile leans.
  sway(dt, push, along, wind = 0) {
    const st = this.stack; const n = st.length; if (!n) { this.lean = 0; return; } const stiff = (49 + 35 * (n - 1)) * (this.has('strong') ? 1.35 : 1) * (this.car.stiff || 1) * (this.turbo > 0 ? 2.6 : 1) * (1 + this.ease * 0.25) * 1.1 / this.tune.wobble / (1 + this.tough * WILD); const lim = (0.66 + 0.19 * n) * (1 + this.ease * 0.15); const soft = 1 - 0.42 * Math.min(1, this.lean * this.lean); const K = stiff * soft; const C = 1.7 + n * 0.42;
    const a = push - wind * 1.3; for (let i = 0; i < n; i++) { const p = st[i]; const b = i ? st[i - 1] : null; const up = i < n - 1 ? st[i + 1] : null; const light = 1 / Math.sqrt(p.m); let f = -K * (p.u - (b ? b.u : 0)); let fw = -K * (p.w - (b ? b.w : 0)); if (up) { f += K * (up.u - p.u); fw += K * (up.w - p.w); } f -= C * (p.uv - (b ? b.uv * 0.75 : 0)); fw -= C * 1.4 * (p.wv - (b ? b.wv * 0.75 : 0)); p.uv += (f - a * (0.75 + 0.25 * light)) * dt; p.wv += (fw - along * 0.7) * dt; }
    for (let i = 0; i < n; i++) { const p = st[i]; p.u += p.uv * dt; p.w += p.wv * dt; const b = i ? st[i - 1] : null; const step = p.u - (b ? b.u : 0); const cap = 0.75; if (Math.abs(step) > cap) { p.u -= (step - Math.sign(step) * cap) * 0.5; } p.gv += (-150 * p.g - 13 * p.gv) * dt; if (this.air > 0.05 && this.vy < 6) p.gv += 9 * dt * (1 + i * 0.25); p.g = clamp(p.g + p.gv * dt, -0.32, 0.55); if (p.sit < 1) p.sit = Math.min(1, p.sit + dt / 0.55); }
    if (this.mode !== 'roof') { this.lean = Math.abs(st[n - 1].u) / lim; return; }
    const t = this.top; const lean = Math.hypot(t.u, t.w * 0.5) / lim; this.lean = lean; this.dir = Math.sign(t.u) || 1;
    if (lean > 0.62) this.scare = Math.max(this.scare, lean); else if (this.scare > 0 && lean < 0.3) { if (this.scare > 0.8 && this.time > (this.rest || 0)) { this.rest = this.time + 2.5; this.saved++; this.thrill(0.08); this.on('saved'); } this.scare = 0; }
    this.bad = lean > 1 ? this.bad + dt : Math.max(0, this.bad - dt); if (this.bad > 0.2 && !this.over_ && this.go && !this.done) this.slip('lean');
  }

  // Grandma leaves the roof and keeps hold of the washing line.
  slip(why) {
    if (this.safe > 0 && why === 'lean' && this.safe < 5) { this.top.uv -= this.top.u * 6; this.bad = 0; return; } const i = this.pile.findIndex((p) => p.id === 'acrobat'); if (i >= 0) { const [a] = this.pile.splice(i, 1); this.toss(a); this.top.u *= 0.2; this.top.uv = 0; this.top.gv = 5; this.settle(); this.bad = 0; this.safe = 1.2; this.on('catch'); return; }
    this.mode = 'tow'; this.falls++; this.neat = false; if (this.streak > 1) this.on('broke'); this.streak = 1; if (!this.turbo) this.joy *= 0.7; this.scare = 0; this.bad = 0; Object.assign(this.tow, { x: this.x + this.top.u, vx: this.vx + this.top.uv * 0.6, y: this.tall + ROOF, vy: 3, hold: Math.max(this.trip < 2 ? 0.7 : 0.38 - this.tough * 0.2, 1 - this.tired), climb: 0, back: 1.2 }); this.tired = Math.min(0.62 + this.tough * 0.2, this.tired + 0.32 + this.tough * 0.2); this.safe = Math.max(this.safe, 0.9); this.on('slip', { why });
  }
  settle() { for (const p of this.stack) { p.u *= 0.5; p.uv *= 0.3; } }
  pull(dt, bend) {
    if (this.mode !== 'tow') { this.tired = Math.max(0, this.tired - dt * 0.02); return; } const w = this.tow; w.back += (ROPE - w.back) * Math.min(1, dt * 3.4); w.vy -= 20 * dt; w.y += w.vy * dt; if (w.y < 0) { w.y = 0; w.vy = w.vy < -4 ? -w.vy * 0.35 : 0; } const a = 17 * (this.x - w.x) - 1.7 * w.vx - bend * 0.55; w.vx += a * dt; w.x += w.vx * dt; const half = this.r_.w; if (Math.abs(w.x) > half + 1.4) { w.x = Math.sign(w.x) * (half + 1.4); w.vx *= -0.4; }
    const out = Math.abs(w.x - this.x); const ok = w.back > 5.5; if (!ok) return; const quick = this.has('octopus') ? 2 : 1; if (out < 1.7) w.climb += (dt / (3 + this.tough * 0.6)) * quick; else w.climb = Math.max(0, w.climb - dt * 0.12); if (out > 2.3 && !this.has('octopus')) { w.hold -= dt * (0.35 + (out - 2.3) * 0.5) * (1 - this.ease * 0.4); if (!w.cry) this.on('grip'); w.cry = true; } else { w.cry = false; w.hold = Math.min(1, w.hold + dt * 0.05); } w.hold -= dt * 0.13 * this.tough;
    if (w.hold <= 0) this.crash('rope'); else if (w.climb >= 1) { this.mode = 'roof'; this.tired *= 0.5; this.top = this.layer('grandma'); this.top.sit = 0; this.top.from = { x: w.x, back: w.back, y: w.y }; this.safe = 1.3; this.on('climbed'); }
  }

  toss(p, dir = 0) { this.flying.push(p); this.on('toss', { id: p.id, u: p.u, h: this.tall, dir }); this.lost++; }
  crash(why) { if (this.over_) return; this.over_ = true; this.why = why; this.since = 0; this.turbo = 0; this.wreck = { vx: this.vx, spin: 0 }; if (this.mode === 'roof') this.tow.y = 0; this.last = Math.floor(this.ride); this.on('over', { why }); }
  fall(dt) { this.since += dt; if (this.why === 'edge') { this.x += Math.sign(this.x) * 3.2 * dt; this.vy -= 17 * dt; this.y += this.vy * dt; this.v *= 1 - dt * 0.9; this.s += this.v * dt; this.spin += dt * 2.4 * Math.sign(this.x); } else if (this.why === 'gap') { this.vy -= 17 * dt; this.y += this.vy * dt; this.s += this.v * dt * 0.5; } else { this.v = Math.max(0, this.v - 8 * dt); this.s += this.v * dt; this.y = this.road.at(this.s).y; } }
  arrive(dt) { this.v = Math.max(0, this.v - 8.5 * dt); this.s += this.v * dt; this.x += (0 - this.x) * Math.min(1, dt * 2); this.y = this.road.at(this.s).y; this.vx *= 1 - dt * 4; this.ax = 0; this.sway(dt, 0, 0); }

  hit(o, k) {
    if (k.soft !== undefined) this.did('crash', o);
    const fast = this.turbo > 0; if (fast || (k.hard && this.roar >= 6 && this.has('dino'))) { o.hit = true; if (!fast) { this.roar = 0; this.on('roar', { o }); } else this.on('smash', { o }); this.coins += 2; return; }
    if (k.soft !== undefined) { o.hit = true; const eat = this.has('goat') || this.car.soft; if (!eat) { this.v *= 1 - 0.14 * k.soft; this.stack.forEach((p, i) => { p.wv += 0.9 * k.soft * (0.3 + i * 0.1); p.uv += (this.rand() - 0.5) * 1.1 * k.soft; p.gv += 1.2; }); } else this.coins += 2; this.on('soft', { o, eat }); return; }
    if (this.safe > 0) return; o.hit = true; this.hits++; this.neat = false; if (this.streak > 1) this.streak--; this.v *= 0.55; this.safe = 1.5; const side = Math.sign(this.x - o.x) || 1; this.stack.forEach((p, i) => { p.wv += 1.6; p.uv += side * (0.8 + i * 0.1); }); this.on('hit', { o });
    if (this.car.armor && !this.dent) { this.dent = true; this.on('armor'); return; }
    if (this.mode === 'tow') { this.tow.hold -= this.trip < 2 ? 0.25 : 0.62; if (this.tow.hold <= 0) this.crash('rope'); return; }
    // The rider under Grandma flies off and she drops down a place
    if (this.pile.length) { const p = this.pile[this.pile.length - 1]; if (p.tough > 0) { p.tough--; this.on('tough', { id: p.id }); return; } this.pile.pop(); this.toss(p, side); this.top.g = 0.5; this.top.u *= 0.6; this.top.uv *= 0.5; } else this.slip('hit');
  }

  meet(dt) {
    const { road, s, r_: r } = this; const items = road.items; while (this.next < items.length && (items[this.next].s0 ?? items[this.next].s) < s + 130) { const o = items[this.next++]; if (o.s0 === undefined) o.s0 = o.s; }
    for (let i = 0; i < this.next; i++) {
      const o = items[i]; if (o.s < s - 14 || o.hit === 'gone') continue; const k = THINGS[o.type]; const ds = o.s - s; o.lx = o.x; if (o.go && !o.hit && ds < (o.late ? 95 : 120)) { o.s += o.go * dt; if (this.has('tuba') && ds < 26 && ds > 0) { const away = Math.sign(o.x) * 3.9; if (!o.toot) { o.toot = true; this.on('toot'); } o.x += clamp(away - o.x, -4 * dt, 4 * dt); } }
      if (o.walk && ds < 50 && !o.hit) { o.x += o.walk * dt; if (Math.abs(o.x) > 3.6) o.walk *= -1; }
      if (o.drop) { const lead = this.v * 1.55 + 3; if (o.fell === undefined && ds < lead + 16) { o.fell = 0; o.y = 14; this.on('drop', { o }); } if (o.fell !== undefined) { o.fell += dt; const land = 0.95; o.y = o.fell < land ? 14 * (1 - (o.fell / land) ** 2) : 0; if (o.fell >= land && !o.down) { o.down = true; this.on('thud', { o }); } } else continue; }
      if (o.sweep && ds < this.v * 2.9 + 4 && !o.hit) { if (!o.off) { o.off = true; this.on('sweep', { o }); } o.x += o.dir * 4.6 * dt; o.roll = (o.roll || 0) + dt * 4; if (o.x * o.dir > 10) o.hit = 'gone'; }
      if (o.arc && ds < 34) { o.x += o.dir * 11 * dt; const t = clamp((o.x * o.dir + 16) / 32, 0, 1); o.y = Math.sin(t * Math.PI) * 11 - 3; if (!o.off) { o.off = true; this.on('whale', { o }); } if (t >= 1) o.hit = 'gone'; }
      if (o.beat !== undefined) { const ph = (this.t * 0.62 + o.beat) % 2; o.blow = ph > 1.25 ? Math.sin(((ph - 1.25) / 0.75) * Math.PI) : 0; o.warn = ph > 0.75 && ph <= 1.25; }
      if (o.hit || Math.abs(ds) > 5) { if (this.mode === 'tow' && ds < -4 && ds > -10 && !o.hop && k.hw && !k.soft && Math.abs(o.x - this.tow.x) < k.hw + 0.7) { o.hop = true; this.tow.vy = 8.5; this.tow.hold -= 0.22; this.on('hop'); } continue; }
      const dx = Math.abs(o.x - this.x); const over = this.y - this.r_.y; const ramp = o.type === 'ramp' || o.type === 'bouncer';
      if (ramp) { if (Math.abs(ds) < k.hl && over < (o.wide ? 9 : 0.6) && (o.wide || dx < k.hw + 0.7) && !o.used) { o.used = true; o.usedAt = this.t; this.v = Math.max(this.v, this.max * 0.95); const gap = road.gaps.find((q) => q[0] > o.s && q[0] < o.s + 9); const lift = this.has('balloon') ? 0.72 : 1; const fly = gap ? (gap[1] + 5 - s) / this.v : o.type === 'bouncer' ? 0.95 : 0.8 * Math.sqrt(21 / this.g); this.did('jump', o); this.jump(fly * this.g * lift * (this.car.float ? 0.85 : 1) * 0.5 + r.slope * this.v * (gap ? 1 : 0.6), o, !!gap); } else if (Math.abs(ds) > 4) o.used = false; continue; }
      if (o.type === 'geyser') { if (o.blow > 0.35 && Math.abs(ds) < 1.6 && dx < k.hw + 0.8 && over < 1 && !o.used) { o.used = true; this.jump(10.5, o); this.stack.forEach((p) => { p.uv += (this.rand() - 0.5) * 2; }); } else if (o.used && ds < -3) o.used = false; continue; }
      if (!k.hw || o.y > k.tall + 1) continue; const ow = k.hw + 0.92; const close = dx - ow; if (Math.abs(ds) < k.hl + 1.45 && over < k.tall) { if (close < 0) { if (o.type === 'cow') this.scoop(o); else this.hit(o, k); } else if (close < 0.75 && !o.near && k.hard && ds < 0) { o.near = true; this.thrill(0.1); this.on('near', { o }); this.did('near'); } }
    }
    const reach = this.has('robot') || this.car.magnet ? 3.4 : this.turbo > 0 ? 2.6 : 1.45; const cs = road.coins; while (this.cn < cs.length && cs[this.cn].s < s - 1.5) this.cn++; for (let i = this.cn; i < cs.length && cs[i].s < s + 2.5; i++) { const c = cs[i]; if (c.got || c.s > s + 1.4) continue; if (Math.abs(c.x - this.x) < reach && Math.abs(c.y + this.r_.y - this.y) < 2.4) this.coin(c); }
    if (this.mode === 'tow') for (let i = Math.max(0, this.cn - 14); i < cs.length && cs[i].s < s; i++) { const c = cs[i]; if (!c.got && Math.abs(c.s - (s - this.tow.back)) < 1 && Math.abs(c.x - this.tow.x) < 1.3) this.coin(c); }
  }
  coin(c) { c.got = true; this.did('coins', c); this.coins += (this.has('giraffe') ? 2 : 1) * (this.turbo > 0 ? 2 : 1) * this.streak; this.thrill(0.006); this.on('coin', { c }); }
  // Nobody hurts a cow. A cow that gets in the way simply gets a ride.
  scoop(o) { if (o.hit) return; if (this.pile.length >= 9) return; o.hit = true; this.board('cow', o.x, 'scoop'); this.did('cow'); }
  board(id, x, how) { const p = this.layer(id); p.sit = 0; p.from = { x, back: 0, y: 0 }; const last = this.pile[this.pile.length - 1]; if (last) { p.u = last.u; p.w = last.w; } this.pile.push(p); this.top.g = -0.25; this.top.gv = 4; this.peak = Math.max(this.peak, this.pile.length); this.on('board', { id, how, x }); }

  stops(dt) {
    const g = this.road.gates[this.gn]; if (!g || this.s < g.s) return; const id = this.only || (this.x < 0 ? g.left : g.right); g.took = this.x < 0 ? 'left' : 'right'; this.gn++; if (this.pile.length < 9) this.board(id, g.took === 'left' ? -g.x : g.x, 'gate'); if (this.whim && this.whim.id === id) this.did('rider'); if (this.neat && this.streak < STREAK) { this.streak++; this.on('streak'); } if (this.neat) this.thrill(0.08); this.neat = true; this.mark(); this.on('point');
  }
  perks(dt) { if (this.has('hen')) { this.eggs += dt; if (this.eggs > 4) { this.eggs = 0; this.coins += 3; this.on('egg'); } } if (this.has('dino')) { this.roar += dt; } }
}
export { DS };
