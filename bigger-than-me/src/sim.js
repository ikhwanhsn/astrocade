// The rules of Bigger Than Me!, with no drawing and no DOM, so simulated players can drive it directly.
import { FISH, buildFish, runParams } from './fish.js';
import { SPOTS } from './scenes.js';
import { ME_KG } from './avatar.js';

export const UPGRADES = {
  rod: { costs: [40, 90, 180, 340, 600], name: 'upRod', desc: 'upRodDesc' },
  line: { costs: [40, 90, 180, 340, 600], name: 'upLine', desc: 'upLineDesc' },
  hook: { costs: [50, 120, 260, 500], name: 'upHook', desc: 'upHookDesc' },
  bait: { costs: [50, 120, 260, 500], name: 'upBait', desc: 'upBaitDesc' },
};
export const DAILY_REWARD = 250;
export const DAILY_NEED = 3;

export function newProgress() {
  return {
    v: 1, spot: 0, maxSpot: 0, coins: 0, album: {}, spotCatches: [], rod: 0, line: 0, hook: 0, bait: 0,
    bestKg: 0, casts: 0, daily: { date: '', n: 0, done: false }, sound: true, music: true, look: null,
  };
}

export function todayStr(d) {
  const t = d || new Date();
  const m = t.getMonth() + 1, day = t.getDate();
  return t.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
}

export function fixProgress(p) {
  const base = newProgress();
  if (!p || typeof p !== 'object') return base;
  const out = Object.assign(base, p);
  out.album = (p.album && typeof p.album === 'object') ? p.album : {};
  out.rod = Math.max(0, Math.min(5, p.rod | 0)); out.line = Math.max(0, Math.min(5, p.line | 0));
  out.hook = Math.max(0, Math.min(4, p.hook | 0)); out.bait = Math.max(0, Math.min(4, p.bait | 0));
  out.maxSpot = Math.max(0, Math.min(SPOTS.length - 1, p.maxSpot | 0));
  out.spot = Math.max(0, Math.min(out.maxSpot, p.spot | 0));
  out.coins = Math.max(0, p.coins | 0);
  out.bestKg = +p.bestKg || 0;
  if (!out.daily || typeof out.daily !== 'object') out.daily = { date: '', n: 0, done: false };
  out.spotCatches = Array.isArray(p.spotCatches) ? p.spotCatches : [];
  return out;
}

export class Game {
  constructor(progress, opts) {
    this.p = fixProgress(progress);
    this.rng = (opts && opts.rng) || Math.random;
    this.spot = this.p.spot;
    this.state = 'ready';
    this.stateT = 0;
    this.ev = [];
    this.power = 0;
    this.chargeT = 0;
    this.land = { x: 420, y: 640 };
    this.bob = this.land;
    this.cur = null;
    this.tension = 0;
    this.progress = 0;
    this.holding = false;
    this.inRun = false;
    this.warnT = 0;
    this.holdT = 0;
    this.lastCatch = null;
    this.rollDaily();
  }

  emit(t, data) { this.ev.push(Object.assign({ t }, data || {})); }
  drain() { const e = this.ev; this.ev = []; return e; }

  rollDaily() {
    const d = todayStr();
    if (this.p.daily.date !== d) { this.p.daily = { date: d, n: 0, done: false }; }
  }

  // ---- upgrades
  reelSpeed() { return (1 + 0.14 * this.p.rod) * (this.reelMul || 1); }
  lineFactor() { return 1 - 0.085 * this.p.line; }
  biteWindow() { return 1.05 * (1 + 0.15 * this.p.hook) * (this.biteMul || 1); }
  baitBoost() { return 1 + 0.06 * this.p.bait; }
  costOf(key) { const u = UPGRADES[key]; return u.costs[this.p[key]]; }
  canBuy(key) { const u = UPGRADES[key]; return this.p[key] < u.costs.length && this.p.coins >= u.costs[this.p[key]]; }
  buy(key) {
    if (!this.canBuy(key)) return false;
    this.p.coins -= this.costOf(key); this.p[key]++; this.emit('buy', { key }); return true;
  }

  // ---- casting
  beginCharge() { if (this.state === 'ready') { this.state = 'charge'; this.stateT = 0; this.power = 0; } }
  setPower(p) { this.power = Math.max(0, Math.min(1, p)); }
  releaseCast(p) {
    if (this.state !== 'charge') return;
    if (typeof p === 'number') this.setPower(p);
    const pw = Math.max(0, Math.min(1, this.power));
    this.castPower = pw;
    this.p.casts++;
    this.state = 'fly'; this.stateT = 0;
    this.flyDur = 0.42 + 0.14 * pw;
    const r = this.rng();
    this.land = { x: 392 + pw * 84 + (r - 0.5) * 36, y: 706 - pw * 176 };
    this.emit('cast', { power: pw });
  }
  cancelCast() { if (this.state === 'charge') { this.state = 'ready'; this.power = 0; } }

  update(dt) {
    const d = Math.min(0.05, dt);
    this.stateT += d;
    switch (this.state) {
      case 'fly': {
        const u = Math.min(1, this.stateT / this.flyDur);
        this.bob = { x: this.land.x, y: this.land.y - Math.sin(u * Math.PI) * 260 };
        if (u >= 1) {
          this.bob = { x: this.land.x, y: this.land.y };
          this.emit('land', { x: this.land.x, y: this.land.y });
          this.enterWait();
        }
        break;
      }
      case 'wait': {
        this.bob.y = this.land.y + Math.sin(this.stateT * 3.1) * 4;
        this.waitT -= d;
        if (this.nib < this.nibs.length && this.waitT <= this.nibs[this.nib]) { this.nib++; this.emit('nibble', { big: this.nib === this.nibs.length }); }
        if (this.waitT <= 0) this.enterBite();
        break;
      }
      case 'bite': {
        this.biteT += d;
        this.bob.y = this.land.y + 16 + Math.sin(this.biteT * 26) * 4;
        if (this.biteT >= this.biteLen) {
          this.emit('escape', { why: 'late' });
          this.cur = null;
          this.state = 'escaped'; this.stateT = 0;
        }
        break;
      }
      case 'fight': {
        this.fightT += d;
        const c = this.cur, rp = this.run;
        if (this.holdT > 0) this.holdT -= d;
        // runs: the fish telegraphs a run for a moment, then pulls hard
        if (this.inRun) {
          this.runLeft -= d;
          if (this.runLeft <= 0) { this.inRun = false; this.calmLeft = rp.calm * (0.8 + 0.4 * this.rng()); this.emit('runEnd'); }
        } else if (this.warnT > 0) {
          this.warnT -= d;
          if (this.warnT <= 0) { this.inRun = true; this.runLeft = rp.dur; this.emit('run'); }
        } else {
          this.calmLeft -= d;
          if (this.calmLeft <= 0 && rp.dur > 0) { this.warnT = 0.38; this.emit('warn'); }
        }
        if (this.holding) {
          this.progress += 0.30 * this.reelSpeed() * (0.35 + 1.35 * Math.min(1, this.tension)) * (this.inRun ? 0.4 : 1) * d;
          const str = c.fish.str * (0.85 + 0.35 * this.progress) + (this.inRun ? rp.str : 0);
          this.tension += str * this.lineFactor() * d;
        } else {
          this.tension -= 0.55 * d;
          this.progress -= 0.04 * d * (this.inRun ? 1.6 : 1);
        }
        if (this.tension > 0.82 && !this.inRun) this.emit('strain');
        if (this.progress < 0) this.progress = 0;
        if (this.tension < 0) this.tension = 0;
        if (this.tension >= 1) { this.emit('snap'); this.cur = null; this.holding = false; this.state = 'escaped'; this.stateT = 0; break; }
        if (this.progress >= 1) this.finishCatch();
        break;
      }
      case 'escaped': {
        if (this.stateT >= 1.0) { this.state = 'ready'; this.stateT = 0; this.holding = false; }
        break;
      }
    }
  }

  enterWait() {
    this.state = 'wait'; this.stateT = 0;
    this.nib = 0;
    const b = this.p.bait;
    const first = (0.35 + this.rng() * 0.65) * (1 - 0.09 * b);
    this.nibs = [first * 0.5, first * 0.82];
    this.waitT = first;
    this.cur = this.pickFish();
  }

  enterBite() {
    this.state = 'bite'; this.stateT = 0; this.biteT = 0;
    this.biteLen = this.biteWindow();
    this.emit('bite', { big: this.cur.fish.rar === 4 });
  }

  bigNeed() { return 2 + Math.min(2, Math.floor(this.spot / 3)); }

  pickFish() {
    const spot = SPOTS[this.spot];
    const cat = this.p.spotCatches[this.spot] || 0;
    const pw = this.castPower || 0;
    const bait = this.p.bait;
    const list = [];
    let total = 0;
    for (const id of spot.fish) {
      const f = FISH[id]; const bigCaught = !!this.p.album[this.spot + ':' + id];
      let w = 0;
      if (f.rar === 0) w = 1.5 * (1.5 - 0.8 * pw);
      else if (f.rar === 1) w = cat === 0 ? 12 : 2.6;
      else if (f.rar === 2) w = cat === 0 ? 0 : (cat === 1 ? 6.0 : 2.1) * (0.55 + 1.1 * pw + 0.3 * bait);
      else if (f.rar === 4) w = bigCaught ? 0.3 : (cat >= this.bigNeed() ? (8.5 - this.spot * 0.6) * (0.55 + 1.0 * pw + 0.35 * bait) : 0);
      if (w > 0) { list.push({ id, w }); total += w; }
    }
    if (!list.length) { const id = spot.fish[1]; return { id, fish: buildFish(id, this.spot) }; }
    let r = this.rng() * total;
    for (const e of list) { r -= e.w; if (r <= 0) return { id: e.id, fish: buildFish(e.id, this.spot) }; }
    const last = list[list.length - 1];
    return { id: last.id, fish: buildFish(last.id, this.spot) };
  }

  // player taps the water
  tap() {
    if (this.state === 'wait') {
      // too early: the fish is spooked and takes a little longer
      this.emit('early');
      this.waitT += 0.75; this.stateT = 0;
      return false;
    }
    if (this.state === 'bite') {
      const perfect = this.biteT > this.biteLen * 0.27 && this.biteT < this.biteLen * 0.73;
      this.perfect = perfect;
      this.cur.power = this.castPower || 0;
      this.state = 'fight'; this.stateT = 0; this.fightT = 0;
      this.tension = 0.22; this.progress = 0; this.holding = false; this.inRun = false; this.warnT = 0;
      this.run = runParams(this.cur.fish.run);
      this.calmLeft = 0.85 + this.rng() * 0.3;
      this.holdT = 0.55;
      this.emit('hook', { perfect });
      return true;
    }
    return false;
  }

  setHolding(on) {
    if (this.state !== 'fight') { this.holding = false; return; }
    if (on && !this.holding) this.holdT = 0.55;
    this.holding = !!on;
  }

  finishCatch() {
    const c = this.cur, f = c.fish;
    const pw = c.power || 0;
    const w = Math.max(0.05, Math.round(f.kg * (0.78 + this.rng() * 0.5) * (1 + 0.25 * pw) * (this.perfect ? 1.18 : 1) * this.baitBoost() * 10) / 10);
    const times = w / ME_KG;
    const bigger = times >= 1;
    let coins = f.coins * (1 + 0.1 * this.p.bait);
    if (bigger) coins *= 2;
    if (this.perfect) coins *= 1.15;
    coins = Math.max(1, Math.round(coins));
    const key = this.spot + ':' + c.id;
    const prev = this.p.album[key];
    const isNew = !prev;
    const record = !prev || w > prev.best;
    this.p.album[key] = { n: (prev ? prev.n : 0) + 1, best: Math.max(w, prev ? prev.best : 0) };
    this.p.spotCatches[this.spot] = (this.p.spotCatches[this.spot] || 0) + 1;
    this.p.coins += coins;
    if (w > this.p.bestKg) this.p.bestKg = w;
    // daily: three fish bigger than you
    let dailyDone = false;
    if (bigger && !this.p.daily.done) {
      this.p.daily.n = Math.min(DAILY_NEED, this.p.daily.n + 1);
      if (this.p.daily.n >= DAILY_NEED) { this.p.daily.done = true; this.p.coins += DAILY_REWARD; dailyDone = true; }
    }
    // unlock next spot by catching its Big One
    let unlocked = -1;
    if (f.rar === 4 && !prev && this.spot + 1 < SPOTS.length && this.p.maxSpot < this.spot + 1) {
      this.p.maxSpot = this.spot + 1; unlocked = this.spot + 1;
    }
    this.lastCatch = { id: c.id, fish: f, w, times, bigger, coins, isNew, record, perfect: this.perfect, key, dailyDone };
    this.emit('catch', this.lastCatch);
    if (unlocked >= 0) this.emit('unlock', { spot: unlocked });
    if (dailyDone) this.emit('daily', { coins: DAILY_REWARD });
    this.state = 'caught'; this.stateT = 0; this.holding = false;
  }

  nextCast() { if (this.state === 'caught') { this.state = 'ready'; this.stateT = 0; this.cur = null; } }

  setSpot(i) {
    this.p.spot = Math.max(0, Math.min(this.p.maxSpot, i));
    this.spot = this.p.spot;
    this.state = 'ready'; this.stateT = 0; this.cur = null; this.bob = { x: 420, y: 640 };
    this.emit('spot', { spot: this.spot });
  }
  albumFor(i) { const s = SPOTS[i]; return s.fish.map((id) => ({ id, fish: FISH[id], got: this.p.album[i + ':' + id] || null })); }
  spotDone(i) { const s = SPOTS[i]; return s.fish.every((id) => !!this.p.album[i + ':' + id]); }
}
