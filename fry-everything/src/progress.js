// The player's save: how far the menu has been fried, coins, upgrades, settings and what has been explained.
import { LEVELS } from './sim.js';
import { height } from './menu.js';

const FRESH = () => ({ v: 1, stage: 0, coins: 0, ups: { ladle: 0, pour: 0, spice: 0 }, eaten: 0, streak: 0, met: [], day: '', set: { sound: true, music: true, buzz: true } });
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const whole = (x, top = 1e15) => Math.max(0, Math.min(top, Math.floor(Number(x)) || 0));

export class Progress {
  constructor() { this.data = FRESH(); }
  get height() { return height(this.data.stage); }
  fix(old) { const f = FRESH(); const d = { ...f, ...old, set: { ...f.set, ...old.set } }; d.stage = whole(d.stage, 9999); d.coins = whole(d.coins); d.eaten = whole(d.eaten); d.streak = whole(d.streak); d.ups = {}; for (const k in f.ups) d.ups[k] = whole(old.ups && old.ups[k], LEVELS[k]); d.met = Array.isArray(old.met) ? old.met.slice(0, 60) : []; return d; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  // Coming back on another day finds the tips the crowd left.
  tips(coins) { const d = today(); const had = this.data.day; this.data.day = d; if (!had || had === d || !this.data.stage) return 0; this.data.coins += coins; return coins; }
  async save() {
    // If the save never arrived, read it again first so a better one is not wiped.
    if (this.late) { try { const r = await window.lib.getUserGameState(); this.late = false; if (r && r.state && r.state.v === 1) { const o = this.fix(r.state); if (o.stage > this.data.stage) { this.data = { ...o, coins: o.coins + this.data.coins }; if (this.changed) this.changed(); } } } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
}
