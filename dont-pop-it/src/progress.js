// The save: best bubble and score, places cleared, the gum flavours you have unlocked, and the settings.
import { GUMS } from './places.js';

const FRESH = () => ({
  v: 1, seen: false, best: 0, bestD: 0, cleared: 0, swallowed: 0,
  gums: ['pink'], pick: 'pink', runs: 0,
  set: { sound: true, music: true, buzz: true },
  day: 0, dailyBest: 0,
});

export class Progress {
  constructor() { this.data = FRESH(); this.timer = 0; this.dirty = false; }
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
    d.best = Math.max(0, Math.min(1e12, Number(s.best) || 0));
    d.bestD = Math.max(0, Math.min(1e12, Number(s.bestD) || 0));
    d.cleared = Math.max(0, Math.min(100000, s.cleared | 0));
    d.swallowed = Math.max(0, Math.min(1000000, s.swallowed | 0));
    d.runs = Math.max(0, Math.min(1000000, s.runs | 0));
    d.gums = GUMS.filter((g) => g.id === 'pink' || (g.need <= d.cleared && Array.isArray(s.gums) && s.gums.indexOf(g.id) >= 0)).map((g) => g.id);
    d.pick = GUMS.some((g) => g.id === s.pick) && d.gums.indexOf(s.pick) >= 0 ? s.pick : 'pink';
    if (s.set && typeof s.set === 'object') for (const k in d.set) d.set[k] = s.set[k] !== false;
    d.day = s.day | 0;
    d.dailyBest = Math.max(0, Number(s.dailyBest) || 0);
    return d;
  }
  // unlocks any gum whose need is now met; returns the newest one (or null)
  checkUnlocks() {
    let fresh = null;
    for (const g of GUMS) if (g.need <= this.data.cleared && this.data.gums.indexOf(g.id) < 0) { this.data.gums.push(g.id); fresh = g; }
    return fresh;
  }
  nextGum() {
    let best = null;
    for (const g of GUMS) if (this.data.gums.indexOf(g.id) < 0 && (!best || g.need < best.need)) best = g;
    return best;
  }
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
