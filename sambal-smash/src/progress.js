// Save data through the Astrocade lib. Everything is optional: the game works without a host.
const KEY_DEFAULT = { v: 1, best: 0, bestPlace: 0, served: 0, recipes: [], sound: true, lang: null, daily: { date: '', count: 0, done: false }, plays: 0 };

export class Progress {
  constructor(lib) { this.lib = lib; this.data = JSON.parse(JSON.stringify(KEY_DEFAULT)); this.pending = false; }

  async load() {
    try {
      if (!this.lib || !this.lib.getUserGameState) return;
      const r = await this.lib.getUserGameState();
      const st = r && r.state;
      if (st && st.v) {
        for (const k of Object.keys(KEY_DEFAULT)) if (st[k] !== undefined) this.data[k] = st[k];
        if (!this.data.daily) this.data.daily = { date: '', count: 0, done: false };
        if (!Array.isArray(this.data.recipes)) this.data.recipes = [];
      }
    } catch (e) { /* no save yet */ }
  }

  save() {
    try {
      if (this.lib && this.lib.saveUserGameState) {
        const copy = JSON.parse(JSON.stringify(this.data));
        return Promise.resolve(this.lib.saveUserGameState(copy)).catch(() => {});
      }
    } catch (e) {}
    return Promise.resolve();
  }
}

export function jakartaDate(now) {
  const d = now ? new Date(now) : new Date();
  const t = new Date(d.getTime() + (d.getTimezoneOffset() + 420) * 60000);
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}
