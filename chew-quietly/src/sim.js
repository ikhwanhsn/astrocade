// Chew Quietly! simulation: the teacher's write / turn / watch cycle, the kid's chewing, hearts and score.
// Pure logic, no drawing: the app feeds it time and pointer state, and it emits events for sound and effects.
import { snackAt, placeAt, UPGRADES } from './data.js';

export const W = 720, H = 1280;

export class Sim {
  constructor(opts) {
    opts = opts || {};
    this.dailyIndex = opts.dailyIndex === undefined ? 2 : opts.dailyIndex;
    this.emit = opts.emit || function () {};
    this.rand = opts.rand || Math.random;
    this.pace = 1; this.chewMul = 1;
    this.reset();
  }

  reset() {
    this.phase = 'play';            // play | caught | over
    this.hearts = 3; this.maxHearts = 3;
    this.score = 0; this.runScore = 0;
    this.snackIndex = 0; this.snacksDone = 0;
    this.upg = { chew: 0, teacher: 0, grace: 0, heart: 0, bonus: 0 };
    this.chewing = false; this.chew = 0; this.chompT = 0; this.chompPitch = 0;
    this.exposure = 0; this.caughtT = 0; this.fatal = false;
    this.phewCd = 0; this.t = 0; this.swallowed = 0; this.bitesDone = 0;
    this.caughtCount = 0; this.closeCalls = 0;
    this.runTime = 0;
    this.beginSnack(0);
  }

  // ---- difficulty -------------------------------------------------------
  teacherName() { return placeAt(this.snackIndex).teacher.who || 'the teacher'; }
  doubleNow() { return (this.snackIndex % 24) === this.dailyIndex; }
  mult() { return (1 + 0.15 * this.upg.bonus) * (this.doubleNow() ? 2 : 1); }
  grace() { return 0.13 + 0.045 * this.upg.grace; }
  cd() {
    const i = this.snackIndex;
    const k = Math.pow(1.08, this.upg.teacher) * Math.max(0.5, this.pace || 1);
    return {
      safe: Math.max(1.6, 4.6 - i * 0.14) * k,
      warn: Math.max(0.26, 1.0 - i * 0.03) * k,
      watch: Math.max(0.9, 1.7 - i * 0.03) * k,
      peekP: Math.min(0.6, Math.max(0, (i - 3) * 0.03)),
    };
  }

  // ---- snack ------------------------------------------------------------
  beginSnack(index) {
    this.snackIndex = index;
    const s = snackAt(index);
    this.snack = s;
    this.bitesLeft = s.bites;
    this.bitesTotal = s.bites;
    this.bitesDone = 0;
    this.chew = 0; this.chewing = false; this.chompT = 0;
    this.exposure = 0; this.snackClean = true;
    this.phase = 'play';
    this.double = this.doubleNow();
    const c = this.cd();
    this.startWrite(c.safe * 1.12, false);
    this.emit('snack', { index, snack: s, double: this.double });
  }

  nextSnack() {
    this.beginSnack(this.snackIndex + 1);
  }

  // ---- teacher cycle ----------------------------------------------------
  _enter(state, dur) { this.ts = state; this.tTime = 1e-6; this.tDur = Math.max(0.25, dur); }
  startWrite(dur, allowPeek) {
    const c = this.cd();
    this._enter('write', dur);
    this.peek = !!allowPeek && this.rand() < c.peekP;
    if (this.peek) {
      const pw = Math.max(0.28, c.warn * 0.75);
      this.peekTurn = pw;
      this.peekAt = 0.4 + this.rand() * Math.max(0.15, this.tDur - pw - 0.9);
    }
  }
  _advance() {
    const c = this.cd();
    if (this.ts === 'write') { this._enter('turn', c.warn); return; }
    if (this.ts === 'turn') { this._enter('watch', c.watch); return; }
    if (this.ts === 'watch') { this.startWrite(c.safe, true); return; }
    if (this.ts === 'peekTurn') { this._enter('peekWatch', 0.5); return; }
    if (this.ts === 'peekWatch') { this.startWrite(c.safe * 0.72, false); return; }
  }
  eyesOn() { return this.ts === 'watch' || this.ts === 'peekWatch'; }
  warnLeft() {
    if (this.ts === 'turn' || this.ts === 'peekTurn') return Math.max(0, this.tDur - this.tTime);
    return 0;
  }
  // 0 = writing (safe), 1 = eyes on the class (danger), between = turning
  danger() {
    if (this.ts === 'watch' || this.ts === 'peekWatch') return 1;
    if (this.ts === 'turn' || this.ts === 'peekTurn') return 0.5 + 0.5 * Math.min(1, this.tTime / Math.max(0.2, this.tDur * 0.6));
    return 0;
  }
  turnKin() { // 0 = back to us, 1 = facing us
    if (this.ts === 'write') return 0;
    if (this.ts === 'turn' || this.ts === 'peekTurn') { const p = Math.min(1, this.tTime / Math.max(0.12, this.tDur)); return p * p * (3 - 2 * p); }
    if (this.ts === 'watch' || this.ts === 'peekWatch') return 1;
    return 0;
  }

  // ---- input ------------------------------------------------------------
  setChewing(v) {
    v = !!v;
    if (this.chewing && !v) {
      if ((this.ts === 'turn' || this.ts === 'peekTurn') && this.warnLeft() < 0.2 && this.phewCd <= 0 && this.phase === 'play') {
        const val = Math.round(15 * this.mult());
        this.score += val; this.phewCd = 1.2; this.closeCalls++;
        this.emit('phew', { value: val });
      } else if (this.phase === 'play') {
        this.emit('stop');
      }
    }
    if (!this.chewing && v && this.phase === 'play') this.emit('chewStart');
    this.chewing = v && this.phase === 'play';
  }

  // ---- update -----------------------------------------------------------
  update(dt) {
    if (dt > 0.1) dt = 0.1;
    this.t += dt;
    if (this.phase === 'over') return;
    this.phewCd = Math.max(0, this.phewCd - dt);

    if (this.phase === 'caught') {
      this.caughtT += dt;
      this.chewing = false;
      if (this.caughtT >= 1.15) {
        if (this.fatal) { this.phase = 'over'; this.emit('over'); }
        else { this.phase = 'play'; this.exposure = 0; this.startWrite(this.cd().safe * 0.8, false); }
      }
      return;
    }
    if (this.phase === 'pick') { this.chewing = false; return; }

    this.runTime += dt;
    // teacher cycle
    this.tTime += dt;
    if (this.ts === 'write' && this.peek && this.tTime >= this.peekAt) { this._enter('peekTurn', this.peekTurn); }
    else if (this.tTime >= this.tDur) this._advance();

    // chewing
    const rate = 0.78 * Math.pow(1.10, this.upg.chew) * (this.chewMul || 1);
    if (this.chewing) {
      this.chew += rate * dt;
      this.chompT += dt * rate;
      if (this.chompT >= 0.24) {
        this.chompT = 0; this.chompPitch = (this.chompPitch + 1) % 4;
        this.emit('chomp', { pitch: this.chompPitch });
      }
      if (this.chew >= 1) { this.chew -= 1; this.bite(); }
    }
    // caught?
    if (this.chewing && this.eyesOn()) this.exposure += dt;
    else this.exposure = Math.max(0, this.exposure - dt * 4);
    if (this.exposure > this.grace()) this.caught();
  }

  bite() {
    if (this.phase !== 'play') return;
    this.bitesLeft--; this.bitesDone++; this.swallowed++;
    const val = Math.max(1, Math.round((8 + 4 * this.snackIndex) * this.mult()));
    this.score += val; this.runScore += val;
    this.emit('gulp', { value: val, bitesLeft: this.bitesLeft });
    if (this.bitesLeft <= 0) this.completeSnack();
  }

  completeSnack() {
    const i = this.snackIndex;
    const base = 100 * (i + 1);
    const bonus = Math.round(base * (this.snackClean ? 2 : 1) * this.mult());
    this.score += bonus; this.runScore += bonus;
    this.snacksDone++;
    if ((i + 1) % 2 === 0 && this.hearts < this.maxHearts) { this.hearts++; this.emit('heart'); }
    this.chewing = false;
    this.phase = 'pick';
    this.lastBonus = bonus;
    this.emit('snackDone', { index: i, bonus, clean: this.snackClean, snack: this.snack });
  }

  caught() {
    this.chewing = false; this.exposure = 0; this.snackClean = false;
    this.hearts = Math.max(0, this.hearts - 1); this.caughtCount++;
    this.phase = 'caught'; this.caughtT = 0; this.fatal = this.hearts <= 0;
    this.emit('caught', { fatal: this.fatal, hearts: this.hearts });
  }

  // ---- upgrades ---------------------------------------------------------
  upgradeChoices(rand) {
    const r = rand || this.rand;
    const pool = UPGRADES.filter((u) => this.upg[u.id] < u.max);
    const out = [];
    while (out.length < 3 && pool.length) {
      const idx = Math.floor(r() * pool.length);
      if (this.upg.heart >= 1 && pool[idx].id === 'heart' && out.some((u) => u.id === 'heart')) { pool.splice(idx, 1); continue; }
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }
  applyUpgrade(id) {
    if (id === 'heart') { this.upg.heart = Math.min(2, this.upg.heart + 1); this.maxHearts = 3 + this.upg.heart; this.hearts = Math.min(this.maxHearts, this.hearts + 1); }
    else if (this.upg[id] !== undefined) this.upg[id]++;
    this.nextSnack();
  }

  snapshot() {
    return {
      phase: this.phase, snackIndex: this.snackIndex, chewing: this.chewing,
      ts: this.ts, tTime: this.tTime, tDur: this.tDur, warnLeft: this.warnLeft(),
      eyesOn: this.eyesOn(), danger: this.danger(), exposure: this.exposure, grace: this.grace(),
      chew: this.chew, bitesLeft: this.bitesLeft, hearts: this.hearts, score: this.score,
      double: this.double, peek: !!this.peek, peekAt: this.peekAt || 0, turnKin: this.turnKin(),
    };
  }
}
