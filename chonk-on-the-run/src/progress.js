// The player's save: bites taken over all runs, records, coat, settings and today's order.
import { COATS } from './models.js';
import { PLACES } from './places.js';

const FRESH = () => ({ v: 1, bites: 0, best: 0, far: 0, runs: 0, moons: 0, ease: 0.8, met: [], coat: 'oyen', set: { sound: true, music: true, buzz: true }, day: { on: '', n: 0, done: false } });
const ORDERS = [['hen', 8], ['donut', 15], ['car', 5], ['melon', 8], ['cake', 5], ['satay', 18], ['bus', 6], ['chick', 15], ['cart', 9], ['laundry', 4], ['house', 5], ['pot', 8], ['stall', 5]];
export const PRIZE = 120;
export const today = (d = new Date()) => { const on = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); const [type, need] = ORDERS[(n * 5) % ORDERS.length]; return { on, type, need }; };

export class Progress {
  constructor() { this.data = FRESH(); }
  get order() { const o = today(); const { day } = this.data; if (day.on !== o.on) this.data.day = { on: o.on, n: 0, done: false }; return { ...o, ...this.data.day }; }
  fix(old) { const f = FRESH(); const d = { ...f, ...old, set: { ...f.set, ...old.set }, day: { ...f.day, ...old.day } }; if (!COATS[d.coat] || COATS[d.coat].from > d.bites) d.coat = 'oyen'; d.far = Math.min(PLACES.length - 1, d.far); return d; }
  async load() {
    try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; }
  }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) { const o = this.fix(old); const d = this.data; d.bites += o.bites; d.best = Math.max(d.best, o.best); d.far = Math.max(d.far, o.far); d.runs += o.runs; d.moons += o.moons; d.met = [...new Set([...o.met, ...d.met])]; if (d.coat === 'oyen') d.coat = o.coat; } } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
}
