// What is kept between visits: how far he got, stars, upgrades, toys, hats, the day's mess and settings.
import { TOYS } from './kinds.js';
import { HATS } from './models.js';
import { COUNT } from './places.js';
import { CARDS } from './sim.js';

const FRESH = () => ({ v: 1, room: 0, far: 0, best: {}, stars: {}, toy: 'duck', toys: ['duck'], cards: {}, hat: 'none', total: 0, fails: 0, met: [], owed: [], day: { id: 0, best: 0 }, set: { sound: true, music: true, buzz: true } });
export class Progress {
  constructor() { this.data = FRESH(); }
  get stars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0); }
  get today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  fix(old) {
    const f = FRESH(); const d = { ...f, ...old, best: { ...old.best }, stars: { ...old.stars }, cards: { ...old.cards }, set: { ...f.set, ...old.set }, day: { ...f.day, ...old.day } }; d.far = Math.max(0, d.far | 0); d.room = Math.min(d.far, Math.max(0, d.room | 0)); d.toys = [...new Set(['duck', ...(old.toys || [])])].filter((t) => TOYS[t]); if (!d.toys.includes(d.toy)) d.toy = 'duck'; if (HATS[d.hat] === undefined) d.hat = 'none'; d.met = d.met || []; d.owed = Array.isArray(d.owed) ? d.owed.filter((c) => CARDS[c]) : []; for (const c in d.cards) if (!CARDS[c]) delete d.cards[c]; else d.cards[c] = Math.min(CARDS[c], d.cards[c] | 0); return d;
  }
  merge(o) { const d = this.data; d.far = Math.max(d.far, o.far); d.room = Math.max(d.room, o.room); d.total += o.total; for (const [k, a] of [['best', o.best], ['stars', o.stars], ['cards', o.cards]]) for (const i in a) d[k][i] = Math.max(d[k][i] || 0, a[i]); d.toys = [...new Set([...o.toys, ...d.toys])]; d.met = [...new Set([...o.met, ...d.met])]; if (d.hat === 'none') d.hat = o.hat; if (o.day.id > d.day.id) d.day = o.day; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) this.merge(this.fix(old)); } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
  // Three upgrades to choose from, never one that is full.
  offer(rand = Math.random) { const { cards, far } = this.data; let open = Object.keys(CARDS).filter((c) => (cards[c] || 0) < CARDS[c]); if (far < 2) open = open.filter((c) => c !== 'twins' && c !== 'nappy'); const out = []; if (far === 2 && !cards.twins) out.push('twins'); while (out.length < 3 && open.length > out.length) { const c = open[Math.floor(rand() * open.length)]; if (!out.includes(c)) out.push(c); } return out; }
}
export const lapOf = (n) => Math.floor(n / COUNT);
