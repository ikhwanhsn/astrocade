// The rules, without any drawing. A visitor sits down, the thumb strokes it, and it either melts or bonks the hand.
import { BOSS, KINDS, PLACES } from './cast.js';

export const ZONES = ['head', 'cheek', 'belly', 'feet'];
export const randomizer = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const PERKS = {
  feather: { max: 3 }, calm: { max: 3 }, mitt: { max: 2 }, treat: { max: 2 }, robot: { max: 2 }, plaster: { max: 2 }, glasses: { max: 1 }, bell: { max: 1 }, music: { max: 2 }, gold: { max: 3 },
};
const MODS = { normal: {}, giant: { big: 1.3 }, pairs: { pairs: true }, shades: { shades: true }, gold: { gold: 0.45 }, fakes: { fakes: 0.5 } };
export const MOD_IDS = Object.keys(MODS).slice(1);
// Second time round, every place comes back with one of the daily rules.
const TWISTS = ['pairs', 'giant', 'shades', 'gold', 'fakes'];

export class Sim {
  constructor({ seed = 1, place = 0, perks = {}, mod = 'normal', tuning = {}, first = false, guests = [], bosses = [], on = () => {} } = {}) {
    this.rand = randomizer(seed); this.on = on; this.mod = { id: mod, ...MODS[mod] }; this.first = first; this.start = place; this.plain = mod === 'normal'; this.guests = guests.slice(); this.bosses = bosses;
    this.kind = tuning.patience || 1; this.quick = tuning.warning || 1;
    this.perks = {}; this.max = 3; this.hearts = 3; this.score = 0; this.streak = 0; this.top = 0; this.friends = 0; this.met = []; this.near = 0; this.t = 0; this.stun = 0; this.hurt = 0;
    this.memory = {}; for (const id of Object.keys(KINDS)) this.deal(id);
    this.visitors = []; this.uid = 0; for (const id in perks) for (let i = 0; i < perks[id]; i++) this.learn(id);
    this.goto(place);
  }
  has(id) { return this.perks[id] || 0; }
  learn(id) { this.perks[id] = Math.min(PERKS[id].max, this.has(id) + 1); if (id === 'plaster') { this.max++; this.hearts = Math.min(this.max, this.hearts + 2); } }
  // Every run deals each kind a new favourite spot and a new one it cannot stand.
  deal(id) { const free = ZONES.filter((z) => !(KINDS[id].no || []).includes(z)); const love = free[Math.floor(this.rand() * free.length)]; const rest = free.filter((z) => z !== love); this.memory[id] = { love, hate: KINDS[id].easy ? null : rest[Math.floor(this.rand() * rest.length)] }; }
  get lap() { return Math.floor(this.place / PLACES.length); }
  get spot() { return PLACES[this.place % PLACES.length]; }
  get level() { return this.place; }
  get mult() { return Math.min(5, 1 + Math.floor(this.streak / 3)); }

  goto(place) {
    this.place = place; if (this.plain && this.lap) { const id = TWISTS[(place - PLACES.length) % TWISTS.length]; this.mod = { id, ...MODS[id] }; } this.state = 'play'; this.shield = this.has('mitt'); this.wait = place === this.start ? 0.05 : 1.5; this.script = this.write(); this.beat = -1; this.beats = this.script.length; this.visitors = []; this.on('place', { place });
  }
  any(list) { return list[Math.floor(this.rand() * list.length)]; }
  write() {
    const { spot, lap, place } = this; const [a, b, c] = spot.cast; const seen = PLACES.slice(0, (place % PLACES.length) + 1).flatMap((p) => p.cast); const old = lap ? PLACES.flatMap((p) => p.cast) : seen; const fool = () => ({ fool: this.any(spot.fools) }); const one = (id) => ({ id }); const pair = this.mod.pairs;
    let out;
    if (place === 0) out = [[one(a)], [one(b)], [one(c)], [one(b)], [one(this.any([a, c]))]];
    else if (place === 1) out = [[one(a)], [fool()], [one(b)], [one(c || this.any(old))], [one(a)]];
    else if (place === 2) out = [[one(a)], [one(b)], [one(a), one(c || b)], [fool()], [one(this.any(old)), one(b)]];
    else {
      out = [[one(a)], [one(b)], [one(this.any(old)), one(c || a)], [this.rand() < 0.5 ? fool() : one(b), one(a)], [one(c || b)], [one(this.any(old)), one(this.any(old))]];
      if (place > 4) out[4].push(this.rand() < 0.5 ? fool() : one(this.any(old))); if (place > 6) out[5].push(one(this.any(old))); if (lap) { out[0].push(one(this.any(old))); out[1].push(fool()); }
    }
    // Someone from further on drops by early, so a second try is never quite the first one again.
    if (place < 3 && this.guests.length) out[2][out[2].length - 1] = one(this.guests.shift());
    if (pair) out = out.map((l) => (l.length < 2 ? [...l, one(this.any(old))] : l));
    out.push([{ id: place < 2 && this.bosses.length ? this.any(this.bosses) : spot.boss, boss: true }]); return out;
  }
  // How hard: how long the warning look lasts, and how often it comes.
  warn(k) { const p = this.level; const base = p < 9 ? 1.45 - p * 0.093 : p < 18 ? 0.7 - (p - 9) * 0.034 : 0.394 - (p - 18) * 0.01; return Math.max(0.28, base) * (p < 3 ? 1.3 : 1) * (k.warn || 1) * (1 + 0.16 * this.has('calm')) * this.quick; }
  gap(k) { const p = Math.min(12, this.level); const [a, b] = k.gap || [2.1, 3.9]; return (a + this.rand() * (b - a)) * (1 - p * 0.04); }

  seat(w, i, of) {
    const id = w.fool ? null : w.id; const k = w.fool ? { ...BOSS.fool } : KINDS[id]; const gold = !w.fool && !w.boss && this.friends > 3 && this.rand() < (this.mod.gold || 0.05);
    const v = { uid: ++this.uid, id, fool: w.fool || null, boss: !!w.boss, k, slot: i, of, gold, mood: 'in', t: 0, joy: w.fool ? 0 : 0.18 * this.has('treat') * (w.boss ? 0.5 : 1), g: 0, purr: 0, part: 0, parts: w.boss ? 3 : 1, next: 0, idle: 0, on: 0, out: 0, phew: false, zone: null, liked: 0, seen: 0, shades: !!this.mod.shades };
    if (id) { const m = this.memory[id]; v.love = m.love; v.hate = m.hate; } v.next = this.first && this.place === 0 && this.beat === 1 ? 1.3 : this.gap(k) + (this.place === 0 ? 0.5 : 0);
    v.left = v.all = w.fool ? 3.3 : (w.boss ? 14 : 8.5 + of * 3.5 - Math.min(3, this.level * 0.25)) * (1 + 0.35 * this.has('music')) * this.kind; if (gold) v.left = v.all = v.all * 0.75; return v;
  }
  call() { this.beat++; const list = this.script[this.beat]; if (!list) return; this.visitors = list.map((w, i) => this.seat(w, i, list.length)); this.on('beat', { visitors: this.visitors }); }

  // touch: null or { v: which visitor, zone, speed in screen pixels a second }
  step(dt, touch) {
    this.t += dt; if (this.state !== 'play') return; if (this.stun > 0) { this.stun -= dt; touch = null; }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.call(); return; }
    for (const v of this.visitors) { this.tend(v, dt, touch && touch.v === v.slot ? touch : null); if (this.state !== 'play') return; }
    if (this.visitors.length && this.visitors.every((v) => v.mood === 'gone')) {
      this.visitors = []; if (this.beat >= this.script.length - 1) { this.state = 'pick'; if (this.hearts < this.max && (this.lap < 2 || this.place % 3 === 2)) this.hearts++; this.on('cleared', { place: this.place }); } else this.wait = 0.18;
    }
  }
  tend(v, dt, touch) {
    v.t += dt; const { k } = v; const ready = v.mood === 'calm' || v.mood === 'tell' || v.mood === 'fake' || v.mood === 'up'; const held = !!touch && ready;
    if (held) { v.on += dt; v.idle = 0; v.zone = touch.zone; } else { if (v.on > 0) this.lifted(v); v.on = 0; v.idle += dt; v.zone = null; }
    if (!held) v.purr = Math.max(0, v.purr - dt * 2.5);
    if (v.mood === 'in') { if (v.t > (v.boss ? 0.9 : 0.42)) this.feel(v, 'calm'); return; }
    if (v.mood === 'melt') { if (v.t > (v.boss ? 1.5 : 0.95)) this.feel(v, 'gone'); return; }
    if (v.mood === 'off') { if (v.t > 0.6) this.feel(v, 'gone'); return; }
    if (v.mood === 'gone') return;
    if (v.mood === 'snap') { if (v.t > 0.85) { this.feel(v, 'calm'); v.next = this.gap(k); } return; }
    if (v.fool) { if (v.on > 0.14) { this.bonk(v, 'fool'); if (this.state === 'play') this.feel(v, 'off'); return; } v.left -= dt; if (v.left <= 0) this.spotted(v, false); return; }
    const busy = v.mood === 'tell' || v.mood === 'up';
    if (!held && !busy) { v.left -= dt; if (v.left <= 0) { this.bored(v); return; } } if (v.idle > 1.4) v.joy = Math.max(0, v.joy - dt * 0.03);

    if (v.mood === 'tell') {
      if (v.t < v.warn) return;
      if (v.on > 0.1) { this.bonk(v, 'warn'); return; }
      if (k.up) { this.feel(v, 'up'); v.upFor = 0.9 + this.rand() * 0.7; } else { this.feel(v, 'calm'); v.next = this.gap(k); } return;
    }
    if (v.mood === 'up') { if (v.on > 0.12) { this.bonk(v, 'up'); return; } if (v.t > v.upFor) { this.feel(v, 'calm'); v.next = this.gap(k); } return; }
    if (v.mood === 'fake' && v.t > 0.75) { this.feel(v, 'calm'); v.next = this.gap(k) * 0.7; }
    if (k.gauge) { v.g += held ? (dt / (k.gauge * (1 + 0.2 * this.has('calm')))) * (0.75 + Math.min(0.5, touch.speed / 1600)) * (1 + Math.min(1, this.level / 14)) : -dt / 0.95; v.g = Math.max(0, v.g); if (v.g >= 1) { v.g = 0; this.bonk(v, 'gauge'); return; } }

    let rate = 0; v.liked = 0;
    if (held && v.mood !== 'tell') {
      const s = touch.speed; let pace = Math.min(1, 0.12 + s / 420); if (k.pace === 'slow') { pace = s < 30 ? 0.2 : s < 520 ? 1 : 0; if (s > 640) v.next -= dt * 5; } if (k.pace === 'fast') pace = Math.min(1.5, 0.1 + s / 900);
      const z = touch.zone === v.love ? 2.3 : touch.zone === v.hate ? 0.12 : 1; v.liked = touch.zone === v.love ? 1 : touch.zone === v.hate ? -1 : 0; if (v.liked < 0) v.next -= dt * 1.6;
      v.purr = Math.min(1, v.purr + dt * pace * (v.liked > 0 ? 0.6 : 0.36)); rate = 0.135 * (k.soft || 1) * z * pace * (1 + v.purr) * (1 + 0.22 * this.has('feather')) * (v.boss ? 0.95 : 1) * (this.mod.big ? 0.85 : 1);
      if (v.liked > 0 && !v.found) { v.found = true; this.on('found', { v }); }
    }
    if (this.has('robot') && v.mood === 'calm') rate += 0.022 * this.has('robot');
    if (rate) { v.joy += rate * dt; if (v.joy >= 1) { this.won(v); return; } }
    if (v.mood === 'calm' && !k.gauge && !k.easy) { v.next -= dt * (held ? 1 : v.joy > 0.02 ? 0.3 : 0); if (v.next <= 0) { const fakes = Math.max(this.mod.fakes || 0, this.level > 1 ? 0.12 + Math.min(0.2, this.level * 0.02) : 0, k.fakes || 0); if (this.rand() < fakes) { this.feel(v, 'fake'); this.on('fake', { v }); } else { this.feel(v, 'tell'); v.warn = this.warn(k) * (this.first && this.place === 0 ? 1.15 : 1); this.on('tell', { v }); } } }
  }
  lifted(v) {
    const late = v.mood === 'tell' ? v.t / v.warn : v.k.gauge ? v.g : 0; if (late > (v.mood === 'tell' ? 0.6 : 0.82) && v.on > 0.25) { this.near++; const n = 5 * this.mult; this.earn(n); this.on('phew', { v, n }); }
  }
  feel(v, mood) { v.mood = mood; v.t = 0; this.on('mood', { v, mood }); }
  earn(n) { this.score += Math.round(n * (1 + 0.3 * this.has('gold'))); }
  won(v) {
    v.part++; const boss = v.boss; if (v.part < v.parts) { v.joy = 0; v.g = 0; v.found = false; const free = ZONES.filter((z) => z !== v.love && !(v.k.no || []).includes(z)); v.love = this.any(free); if (v.hate === v.love) v.hate = null; v.left = v.all; this.earn(10 * (this.place + 1)); this.on('layer', { v }); return; }
    this.friends++; this.streak++; this.top = Math.max(this.top, this.streak); if (!this.met.includes(v.id)) this.met.push(v.id); const n = 10 * (this.place + 1) * this.mult * (boss ? 3 : 1) * (v.gold ? 5 : 1) * (this.mod.big ? 2 : 1); this.earn(n); v.joy = 1; this.feel(v, 'melt'); this.on('friend', { v, n });
  }
  hit() { if (!this.has('bell')) this.streak = 0; else this.streak = Math.floor(this.streak / 2); }
  bonk(v, why) {
    this.stun = 0.75; this.hurt++; this.hit(); const saved = this.shield > 0; if (saved) this.shield--; else this.hearts--;
    if (!v.fool) this.feel(v, 'snap'); v.joy *= 0.75; v.g = 0; v.purr = 0; v.on = 0; this.on('bonk', { v, why, saved }); if (this.hearts <= 0) this.end(why, v);
  }
  bored(v) { this.hit(); const kind = this.place === 0; if (!kind) this.hearts--; this.feel(v, 'off'); this.on('bored', { v, kind }); if (this.hearts <= 0) this.end('bored', v); }
  spotted(v, thrown) { this.streak++; this.top = Math.max(this.top, this.streak); const n = 10 * this.mult * (this.place + 1) * (thrown ? 1.5 : 1); this.earn(n); this.feel(v, 'off'); this.on('spotted', { v, n, thrown }); }
  // Send someone away: right for a fake, rude to an animal, and the rude ones are replaced.
  nope() {
    if (this.state !== 'play' || this.place < 1) return null; const here = this.visitors.filter((v) => ['calm', 'fake', 'tell', 'up'].includes(v.mood)); if (!here.length) return null; const fool = here.find((v) => v.fool); if (fool) { this.spotted(fool, true); return fool; }
    const v = here.slice().sort((a, b) => a.left - b.left)[0]; if (v.boss) { this.on('stay', { v }); return null; } this.hit(); this.feel(v, 'off'); this.on('rude', { v }); this.script.splice(this.script.length - 1, 0, [{ id: this.any(PLACES.slice(0, (this.place % PLACES.length) + 1).flatMap((p) => p.cast)) }]); this.beats = this.script.length; return v;
  }
  offer() { const all = Object.keys(PERKS).filter((id) => this.has(id) < PERKS[id].max); const out = []; while (out.length < 3 && all.length) out.push(all.splice(Math.floor(this.rand() * all.length), 1)[0]); return out; }
  pick(id) { if (id) this.learn(id); this.goto(this.place + 1); }
  end(why, v) { this.state = 'over'; this.on('over', { why, v }); }
}
