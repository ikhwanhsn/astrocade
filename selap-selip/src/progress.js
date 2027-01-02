// The player's save: stars, money, garage, settings, and today's errand.
export const SHOP = {
  bike: { bebek: ['Bebek', 0], matik: ['Matik', 25000], klasik: ['Skuter Klasik', 60000], trail: ['Trail', 120000] },
  paint: { merah: ['Merah', 0, '#e0322a'], kuning: ['Kuning', 4000, '#f7b91c'], biru: ['Biru', 4000, '#1f6fc4'], hijau: ['Hijau', 6000, '#1f9e6a'], putih: ['Putih', 6000, '#f1ede2'], ungu: ['Ungu', 9000, '#7a3fa8'], hitam: ['Hitam', 12000, '#25272d'] },
  helmet: { polos: ['Polos', 0, '#ffcf2e'], retro: ['Retro', 8000, '#f1ede2'], penuh: ['Penuh', 15000, '#e4322b'], semangka: ['Semangka', 22000, '#2f8f3a'], jago: ['Jago', 35000, '#f4efe4'], caping: ['Caping', 45000, '#d8453a'] },
  shirt: { sogan: ['Sogan', 0, '#ffffff'], biru: ['Biru', 5000, '#4f9fd8'], hijau: ['Hijau', 5000, '#7fd08a'], ungu: ['Ungu', 7000, '#b08af0'], emas: ['Emas', 10000, '#ffd76a'] },
};
export const ERRANDS = [['selip', 60, 'selip'], ['jarak', 2500, 'endless'], ['mulus', 8, 'bump'], ['jepit', 6, 'jepit'], ['sampai', 3, 'finish'], ['telolet', 3, 'horn'], ['kombo', 20, 'combo']];

const FRESH = () => ({
  v: 1, stars: [], best: 0, far: 0, cash: 0, taught: false, rides: 0,
  own: { bike: ['bebek'], paint: ['merah'], helmet: ['polos'], shirt: ['sogan'] },
  wear: { bike: 'bebek', paint: 'merah', helmet: 'polos', shirt: 'sogan' },
  set: { lang: 'auto', view: 'belakang', feel: 2, left: false, sound: true, music: true, buzz: true, calm: false, easy: false, gfx: 'auto' },
  day: { id: 0, n: 0, done: false, streak: 0 },
});

const today = () => Math.floor((Date.now() + 7 * 3600e3) / 864e5);

export class Progress {
  constructor(order) { this.data = FRESH(); this.order = order; }

  async load() {
    try {
      const wait = new Promise((done) => setTimeout(done, 2500));
      const answer = await Promise.race([window.lib.getUserGameState(), wait]);
      const old = answer?.state;
      if (old?.v === 1) { const f = FRESH(); this.data = { ...f, ...old, own: { ...f.own, ...old.own }, wear: { ...f.wear, ...old.wear }, set: { ...f.set, ...old.set }, day: { ...f.day, ...old.day } }; }
    } catch (e) { window.lib.log('save not read: ' + e.message); }
    this.roll();
  }

  // A new day brings a new errand; doing yesterday's keeps the streak.
  roll() {
    const { day } = this.data;
    const id = today();
    if (day.id === id) return;
    this.data.day = { id, n: 0, done: false, streak: day.done && day.id === id - 1 ? day.streak : 0 };
  }

  get errand() { const [type, n, icon] = ERRANDS[this.data.day.id % ERRANDS.length]; return { type, n, icon, pay: this.pay(this.data.day.streak) }; }
  // What the daily errand pays on a given streak.
  pay(streak) { return 5000 + Math.min(6, streak) * 1500; }

  errandAdd(tally) {
    const { day } = this.data;
    const { type, n, pay } = this.errand;
    if (day.done || !tally[type]) return 0;
    day.n = type === 'kombo' ? Math.max(day.n, tally[type]) : day.n + tally[type];
    if (day.n < n) return 0;
    day.n = n; day.done = true; day.streak++;
    this.data.cash += pay;
    return pay;
  }

  save(now = false) {
    clearTimeout(this.timer);
    const go = () => { Promise.resolve(window.lib.saveUserGameState(JSON.parse(JSON.stringify(this.data)))).catch(() => {}); };
    if (now) go(); else this.timer = setTimeout(go, 600);
  }

  starsOf(i) { return this.data.stars[i] || 0; }
  count(i) { const s = this.starsOf(i); return (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1); }
  // The errand to ride now: the first unfinished one in riding order, or undefined when all are done.
  get next() { return this.order.find((i) => !(this.starsOf(i) & 1)); }
  place(i) { return this.order.indexOf(i); }
  open(i) { return !!(this.starsOf(i) & 1) || this.next === undefined || this.place(i) <= this.place(this.next); }
  // The cheapest thing in the garage not owned yet.
  get wish() {
    let best = null;
    for (const [tab, items] of Object.entries(SHOP)) for (const [id, [name, cost, ink]] of Object.entries(items)) if (!this.data.own[tab].includes(id) && (!best || cost < best.cost)) best = { tab, id, name, cost, ink };
    return best;
  }
  outfit() { const { bike, paint, helmet, shirt } = this.data.wear; return { bike, paint: SHOP.paint[paint][2], helmet, helmetInk: SHOP.helmet[helmet][2], shirt: SHOP.shirt[shirt][2] }; }
}
