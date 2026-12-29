// The player's save: how far Grandma has got, stars, coins, cars, the running ride, settings and today's trip.
import { HATS } from './hats.js';
import { CARS, RIDERS } from './riders.js';
import { WORLDS } from './worlds.js';

const FRESH = () => ({ v: 1, trip: 0, far: 0, stars: {}, coins: 0, cars: ['car'], car: 'car', best: 0, ride: 0, streak: 1, runs: 0, met: [], hats: [], tower: [], most: 0, wear: '', day: '', set: { sound: true, music: true, buzz: true } });
export const DAILY = 150;
export const today = (far, d = new Date()) => { const on = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); const all = Object.keys(RIDERS); return { on, only: all[(n * 7) % all.length], trip: (n * 5) % Math.max(1, Math.min(WORLDS.length, far + 1)), seed: 100 + (n % 1000) }; };

export class Progress {
  constructor() { this.data = FRESH(); }
  get today() { const o = today(this.data.far); return { ...o, done: this.data.day === o.on }; }
  fix(old) { const f = FRESH(); const d = { ...f, ...old, set: { ...f.set, ...old.set } }; d.cars = [...new Set(['car', ...(Array.isArray(d.cars) ? d.cars : [])])].filter((c) => CARS[c]); if (!d.cars.includes(d.car)) d.car = 'car'; for (const k of ['trip', 'far', 'coins', 'best', 'ride', 'runs']) d[k] = Math.max(0, Math.floor(Number(d[k]) || 0)); d.trip = Math.min(d.trip, d.far); d.streak = Math.max(1, Math.min(5, Math.floor(Number(d.streak) || 1))); if (!Array.isArray(d.met)) d.met = []; for (const k of ['hats', 'tower']) d[k] = (Array.isArray(d[k]) ? d[k] : []).filter((id) => HATS[id]); d.hats = [...new Set(d.hats)]; d.most = Math.max(0, Math.floor(Number(d.most) || 0)); if (!d.hats.includes(d.wear)) d.wear = ''; if (!d.stars || typeof d.stars !== 'object') d.stars = {}; return d; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) { const o = this.fix(old); const d = this.data; d.coins += o.coins; d.best = Math.max(d.best, o.best); d.far = Math.max(d.far, o.far); d.trip = Math.max(d.trip, o.trip); d.runs += o.runs; d.cars = [...new Set([...o.cars, ...d.cars])]; d.met = [...new Set([...o.met, ...d.met])]; d.hats = [...new Set([...o.hats, ...d.hats])]; d.most = Math.max(d.most, o.most); d.wear = d.wear || o.wear; for (const k in o.stars) d.stars[k] = (d.stars[k] || 0) | o.stars[k]; } } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
  nextCar() { return Object.keys(CARS).find((c) => !this.data.cars.includes(c)); }
}
