// The save: progress, stars, trolleys, the current streak and the settings.
import { TROLLEYS } from './trolleys.js';

const FRESH = () => ({
  v: 1, seen: false, store: 0, best: 0, streak: 0, stars: {},
  trolleys: ['classic'], pick: 'classic',
  up: { turn: 0, grip: 0, speed: 0, wobble: 0, magnet: 0, combo: 0, turbo: 0 },
  set: { sound: true, music: true, buzz: true },
  day: 0, dailyBest: 0, fails: 0,
});

export class Progress {
  constructor() { this.data = FRESH(); this.timer = 0; this.dirty = false; this.day = dayNumber(); }
  async load() {
    try {
      const r = await window.lib.getUserGameState();
      const s = r && r.state;
      if (s && typeof s === 'object') this.data = this.mend(s);
    } catch (e) { window.lib.log('save not read: ' + (e && e.message)); }
  }
  mend(s) {
    const d = FRESH();
    if (typeof s !== 'object' || !s) return d;
    d.seen = !!s.seen;
    d.store = Math.max(0, Math.min(200, s.store | 0));
    d.best = Math.max(0, Number(s.best) || 0);
    d.streak = Math.max(0, Number(s.streak) || 0);
    d.trolleys = TROLLEYS.map((t) => t.id).filter((id) => id === 'classic' || (Array.isArray(s.trolleys) && s.trolleys.indexOf(id) >= 0));
    d.pick = TROLLEYS.some((t) => t.id === s.pick) && d.trolleys.indexOf(s.pick) >= 0 ? s.pick : 'classic';
    d.up = { turn: 0, grip: 0, speed: 0, wobble: 0, magnet: 0, combo: 0, turbo: 0 };
    if (s.up && typeof s.up === 'object') for (const k in d.up) d.up[k] = Math.max(0, Math.min(3, s.up[k] | 0));
    if (s.set && typeof s.set === 'object') for (const k in d.set) d.set[k] = s.set[k] !== false;
    if (s.stars && typeof s.stars === 'object') {
      let n = 0;
      for (const k in s.stars) { if (n > 60) break; const v = Math.max(0, Math.min(3, s.stars[k] | 0)); if (v) { d.stars[k] = v; n++; } }
    }
    d.day = s.day | 0;
    d.dailyBest = Math.max(0, Number(s.dailyBest) || 0);
    d.fails = Math.max(0, Math.min(999, s.fails | 0));
    return d;
  }
  get starsTotal() { let n = 0; for (const k in this.data.stars) n += this.data.stars[k]; return n; }
  save() {
    this.dirty = true;
    if (this.timer) return;
    this.timer = setTimeout(() => { this.flush(); }, 250);
  }
  flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = 0; }
    if (!this.dirty) return;
    this.dirty = false;
    try { Promise.resolve(window.lib.saveUserGameState(this.data)).catch(() => {}); } catch (e) { /* ignore */ }
  }
}

export function dayNumber() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
