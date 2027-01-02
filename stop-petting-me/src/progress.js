// The player's save: friends made, places reached, hands, settings and today's challenge.
import { KINDS, PLACES } from './cast.js';
import { HANDS } from './hand.js';
import { MOD_IDS } from './sim.js';

const FRESH = () => ({ v: 1, friends: 0, best: 0, far: 0, start: 0, runs: 0, met: {}, hand: 'glove', seen: [], day: '', days: 0, top: 0, set: { sound: true, music: true, buzz: true } });
export const GOAL = 12;
export const today = (far, d = new Date()) => { const on = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); return { on, mod: MOD_IDS[n % MOD_IDS.length], place: (n * 5) % Math.max(1, Math.min(PLACES.length, far + 1)), seed: 1000 + (n % 5000) }; };
export class Progress {
  constructor() { this.data = FRESH(); }
  get today() { const o = today(this.data.far); return { ...o, done: this.data.day === o.on }; }
  get hands() { return Object.keys(HANDS).filter((h) => HANDS[h].at <= this.data.friends); }
  get nextHand() { return Object.keys(HANDS).find((h) => HANDS[h].at > this.data.friends) || null; }
  fix(old) { const f = FRESH(); const d = { ...f, ...old, set: { ...f.set, ...(old.set || {}) } }; for (const k of ['friends', 'best', 'far', 'start', 'runs', 'days', 'top']) d[k] = Math.max(0, Math.floor(Number(d[k]) || 0)); d.far = Math.min(d.far, 999); d.start = Math.min(d.start, d.far, PLACES.length - 1); const met = {}; for (const k in KINDS) if (d.met && d.met[k] > 0) met[k] = Math.floor(d.met[k]); d.met = met; if (!HANDS[d.hand] || HANDS[d.hand].at > d.friends) d.hand = 'glove'; if (!Array.isArray(d.seen)) d.seen = []; return d; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) { const o = this.fix(old); const d = this.data; d.friends += o.friends; d.runs += o.runs; d.best = Math.max(d.best, o.best); d.top = Math.max(d.top, o.top); d.far = Math.max(d.far, o.far); d.days = Math.max(d.days, o.days); d.seen = [...new Set([...o.seen, ...d.seen])]; for (const k in o.met) d.met[k] = (d.met[k] || 0) + o.met[k]; } } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
}
