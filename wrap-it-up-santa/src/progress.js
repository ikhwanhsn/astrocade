// The player's save: lifetime wraps, best score, looks and settings.
import { RIBBONS, SLEIGHS } from './perks.js';

const FRESH = () => ({ v: 1, wraps: 0, best: 0, runs: 0, wins: 0, met: [], wear: { ribbon: 'red', sleigh: 'classic' }, set: { sound: true, music: true, buzz: true } });

export class Progress {
  constructor() { this.data = FRESH(); }
  async load() {
    try {
      const answer = await Promise.race([window.lib.getUserGameState(), new Promise((done) => setTimeout(done, 2500))]);
      const old = answer && answer.state;
      if (old && old.v === 1) {
        const f = FRESH(); this.data = { ...f, ...old, wear: { ...f.wear, ...old.wear }, set: { ...f.set, ...old.set } };
        if (!RIBBONS[this.data.wear.ribbon]) this.data.wear.ribbon = 'red'; if (!SLEIGHS[this.data.wear.sleigh]) this.data.wear.sleigh = 'classic';
      } else if (!answer) this.late = true;
    } catch (e) { window.lib.log('save not read: ' + e.message); this.late = true; }
  }
  async save() {
    // If the save never arrived, read it again first so an old one is not wiped.
    if (this.late) {
      try { const old = (await window.lib.getUserGameState())?.state; this.late = false; if (old && old.v === 1) { const d = this.data; d.wraps += old.wraps; d.best = Math.max(d.best, old.best); d.runs += old.runs; d.wins += old.wins; d.met = [...new Set([...old.met, ...d.met])]; } } catch (e) { return; }
    }
    try { await window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data))); } catch (e) { window.lib.log('save failed: ' + e.message); }
  }
}
