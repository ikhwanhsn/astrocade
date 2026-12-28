// What is kept between visits: how far he got, the best bill in each place, noses and settings.
import { COUNT } from './rooms.js';
import { clean } from './symptoms.js';

// from: places cleared before this nose turns up
export const NOSES = { red: 0, berry: 1, carrot: 3, clown: 5, long: 7, bulb: 9, horn: 11, gold: 14 };
const FRESH = () => ({ v: 1, room: 0, far: 0, best: {}, nose: 'red', met: [], kit: [], fails: 0, set: { sound: true, music: true, buzz: true } });

export class Progress {
  constructor() { this.data = FRESH(); }
  get total() { return Object.values(this.data.best).reduce((a, b) => a + b, 0); }
  // One place a day pays double.
  get today() { const d = new Date(); const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); return (n * 7) % COUNT; }
  fix(old) { const f = FRESH(); const d = { ...f, ...old, best: { ...old.best }, set: { ...f.set, ...old.set }, kit: clean(old.kit) }; d.far = Math.max(0, d.far | 0); d.room = Math.min(d.far, Math.max(0, d.room | 0)); if (NOSES[d.nose] === undefined || NOSES[d.nose] > d.far) d.nose = 'red'; return d; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) { const o = this.fix(old); const d = this.data; d.far = Math.max(d.far, o.far); d.room = Math.max(d.room, o.room); for (const k in o.best) d.best[k] = Math.max(d.best[k] || 0, o.best[k]); d.met = [...new Set([...o.met, ...d.met])]; if (d.nose === 'red') d.nose = o.nose; if (!d.kit.length) d.kit = o.kit; } } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
}
