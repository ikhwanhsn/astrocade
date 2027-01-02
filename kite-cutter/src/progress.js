// Save data through the Astrocade lib. Everything is optional: the game works without a host.
const KEY_DEFAULT = {
  v: 1,
  best: 0,
  bestCuts: 0,
  bestPlace: 0,
  bestLap: 0,
  cuts: 0,
  coins: 0,
  owned: ['jangkrik'],
  equipped: 'jangkrik',
  sound: true,
  lang: null,
  plays: 0,
  tut: 0,
  daily: { date: '', count: 0, done: false },
};

export class Progress {
  constructor(lib) {
    this.lib = lib;
    this.data = JSON.parse(JSON.stringify(KEY_DEFAULT));
  }

  async load() {
    try {
      if (!this.lib || !this.lib.getUserGameState) return;
      const r = await this.lib.getUserGameState();
      const st = r && r.state;
      if (st && st.v) {
        for (const k of Object.keys(KEY_DEFAULT)) if (st[k] !== undefined) this.data[k] = st[k];
        if (!Array.isArray(this.data.owned) || !this.data.owned.length) this.data.owned = ['jangkrik'];
        if (this.data.owned.indexOf(this.data.equipped) < 0) this.data.equipped = 'jangkrik';
        if (!this.data.daily) this.data.daily = { date: '', count: 0, done: false };
      }
    } catch (e) {
      /* fresh save */
    }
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
