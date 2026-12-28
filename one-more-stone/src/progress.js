// The save: best height, metres stacked, places, the mineral collection, today's tries and the streak.
import { today } from './deck.js';
import { MINERALS } from './minerals.js';
import { PLACE_IDS } from './places.js';

const lib = () => window.lib;
const fresh = () => ({ v: 1, best: 0, total: 0, runs: 0, stones: {}, things: {}, place: 'dawn', shown: ['dawn'], daily: { day: 0, tries: 0, best: 0, medal: 0 }, streak: { count: 0, last: 0 }, sound: true, lessons: 0 });

export class Progress {
  constructor(config) {
    this.config = config;
    this.data = fresh();
  }

  async load() {
    try {
      const { state } = (await lib().getUserGameState()) || {};
      if (state?.v === 1) this.data = { ...fresh(), ...state };
    } catch (error) {
      lib().log(`Save not loaded: ${error.message}`);
    }
    if (!this.isOpen(this.data.place)) this.data.place = 'dawn';
  }

  save() {
    const state = JSON.parse(JSON.stringify(this.data));
    this.writing = (this.writing || Promise.resolve()).then(() => lib().saveUserGameState(state)).catch((error) => lib().log(`Save failed: ${error.message}`));
  }

  unlockAt(id) {
    return this.config.places?.[id]?.unlock ?? 0;
  }

  isOpen(id) {
    return PLACE_IDS.includes(id) && this.data.total / 100 >= this.unlockAt(id);
  }

  nextPlace() {
    return PLACE_IDS.filter((id) => !this.isOpen(id)).sort((a, b) => this.unlockAt(a) - this.unlockAt(b))[0] || null;
  }

  newPlaces() {
    return PLACE_IDS.filter((id) => this.isOpen(id) && !this.data.shown.includes(id));
  }

  keep(type, shelf = 'stones') {
    const own = this.data[shelf];
    const first = !own[type];
    own[type] = Math.min(999, (own[type] || 0) + 1);
    this.save();
    return first;
  }

  day() {
    const day = today();
    if (this.data.daily.day !== day) this.data.daily = { day, tries: 0, best: 0, medal: 0 };
    return this.data.daily;
  }

  triesLeft() {
    return Math.max(0, (this.config.dailyTries ?? 3) - this.day().tries);
  }

  streak() {
    const { count, last } = this.data.streak;
    return last >= today() - 1 ? count : 0;
  }

  // A daily try is spent when its first stone is let go, so leaving mid-round cannot be used to retry for free.
  startTry() {
    const d = this.day();
    d.tries++;
    const s = this.data.streak;
    let gift = null;
    if (s.last !== d.day) {
      s.count = s.last === d.day - 1 ? s.count + 1 : 1;
      s.last = d.day;
      gift = Object.keys(MINERALS).find((id) => MINERALS[id].days && MINERALS[id].days <= s.count && !this.data.stones[id]) || null;
      if (gift) this.data.stones[gift] = 1;
    }
    this.save();
    return gift;
  }

  finish(mode, cm, goals) {
    const d = this.data;
    const out = { cm, record: cm > d.best && cm > 0, before: d.total, last: d.best };
    d.best = Math.max(d.best, cm);
    d.total += cm;
    d.runs++;
    if (mode === 'daily') {
      const day = this.day();
      day.best = Math.max(day.best, cm);
      day.medal = goals.filter((g) => day.best >= g).length;
    }
    out.opened = this.newPlaces();
    d.shown.push(...out.opened);
    this.save();
    if (out.record) this.publish(cm);
    return out;
  }

  async publish(cm) {
    try {
      await lib().addPlayerScoreToLeaderboard(cm);
    } catch (error) {
      lib().log(`Score not sent: ${error.message}`);
    }
  }
}
