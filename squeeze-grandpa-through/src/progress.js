// What is kept between visits: how far he got, stars, upgrades, outfits, the album and settings.
import { HATS, SUITS } from './grandpa.js';
import { COUNT, HOLES } from './places.js';
import { DUCKS } from './pics.js';
import { CARDS } from './sim.js';

const FRESH = () => ({ v: 1, room: 0, far: 0, best: 0, stars: {}, cards: {}, hat: 'none', suit: 'stripes', album: [], ducks: [], fails: 0, runs: 0, met: [], owed: [], day: 0, set: { sound: true, music: true, buzz: true } });
const whole = (x) => Math.max(0, Math.floor(Number(x)) || 0);
export class Progress {
  constructor() { this.data = FRESH(); }
  get stars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0); }
  get today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  fix(old) {
    const f = FRESH(); const list = (x) => (Array.isArray(x) ? x : []); const d = { ...f, ...old, stars: {}, cards: {}, set: { ...f.set, ...old.set }, met: list(old.met), album: list(old.album).filter((h) => HOLES.includes(h)), ducks: list(old.ducks).filter((k) => DUCKS[k]), owed: list(old.owed).filter((c) => CARDS[c]) }; for (const k of ['far', 'best', 'fails', 'runs', 'day']) d[k] = whole(old[k]); d.room = Math.min(d.far, whole(old.room));
    for (const n in old.stars || {}) if (whole(n) <= d.far) d.stars[n] = Math.min(3, whole(old.stars[n])); for (const c in old.cards || {}) if (CARDS[c]) d.cards[c] = Math.min(CARDS[c], whole(old.cards[c])); if (HATS[d.hat] === undefined) d.hat = 'none'; if (SUITS[d.suit] === undefined) d.suit = 'stripes'; return d;
  }
  merge(o) { const d = this.data; for (const k of ['far', 'room', 'best', 'runs', 'day']) d[k] = Math.max(d[k], o[k]); for (const k of ['stars', 'cards']) for (const i in o[k]) d[k][i] = Math.max(d[k][i] || 0, o[k][i]); for (const k of ['met', 'album', 'ducks']) d[k] = [...new Set([...o[k], ...d[k]])]; if (d.hat === 'none') d.hat = o.hat; if (d.suit === 'stripes') d.suit = o.suit; }
  async load() { try { const a = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]); if (a && a.state && a.state.v === 1) this.data = this.fix(a.state); else if (!a) this.late = true; } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; } }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) { try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) this.merge(this.fix(old)); } catch (e) { return; } }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
  // Three upgrades to choose from, never one that is full.
  offer(rand = Math.random) { const { cards } = this.data; const open = Object.keys(CARDS).filter((c) => (cards[c] || 0) < CARDS[c]); const out = []; while (out.length < 3 && open.length) out.push(open.splice(Math.floor(rand() * open.length), 1)[0]); return out; }
  // Every bath brings a new rubber duck, until he has them all.
  duck() { const { ducks } = this.data; const id = Object.keys(DUCKS).find((k) => !ducks.includes(k)); if (id) ducks.push(id); return id || null; }
  // The next outfit he has not earned yet: { id, need }.
  nextOutfit() { const s = this.stars; return [...Object.entries(HATS).map(([k, v]) => ({ id: 'hat:' + k, need: v })), ...Object.entries(SUITS).map(([k, v]) => ({ id: 'suit:' + k, need: v }))].filter((o) => o.need > s).sort((a, b) => a.need - b.need)[0] || null; }
}
export const lapOf = (n) => Math.floor(n / COUNT);
