import { GADGETS, MAX_LEVEL, UPGRADES, WEAPONS, levelPrice } from './arsenal.js';
import { scoreFor, starsFor } from './missions.js';

const fresh = () => ({
  v: 1, coins: 0, stars: [], best: [], weapons: { rifle: 0 }, gadgets: [], weapon: 'rifle', gadget: null, hearts: 0, dash: 0, endless: 0, wave: 0, muted: false, seen: [],
});

// The player's save. It is plain data plus the few rules for earning and spending.
export class Progress {
  constructor(saved) {
    this.data = { ...fresh(), ...(saved && saved.v === 1 ? saved : {}) };
  }

  get cleared() {
    return this.data.stars.filter((s) => s > 0).length;
  }

  isOpen(index) {
    return index === 0 || this.starCount(index - 1) > 0;
  }

  // Stars are stored as bits so a later run can add a star it missed before.
  hasStar(index, star) {
    return ((this.data.stars[index] || 0) >> star) % 2 === 1;
  }

  starCount(index) {
    return [0, 1, 2].filter((star) => this.hasStar(index, star)).length;
  }

  get totalStars() {
    return this.data.stars.reduce((sum, _, i) => sum + this.starCount(i), 0);
  }

  get totalScore() {
    return this.data.best.reduce((sum, score) => sum + (score || 0), 0) + this.data.endless;
  }

  loadout() {
    const { weapon, weapons, gadget, hearts, dash } = this.data;
    return { weapon, level: weapons[weapon], gadget, hearts, dash };
  }

  finish(mission, world) {
    const { data } = this;
    const before = this.totalScore;
    const won = world.status === 'won';
    const result = { won, stars: [false, false, false], fresh: [false, false, false], coins: world.stats.coins, score: 0, record: false };
    if (mission.endless) {
      result.score = scoreFor(mission, world);
      result.record = result.score > data.endless;
      result.coins += Math.max(0, world.wave) * 8;
      data.endless = Math.max(data.endless, result.score);
      data.wave = Math.max(data.wave, world.wave);
    } else if (won) {
      const { index } = mission;
      result.stars = starsFor(mission, world);
      result.fresh = result.stars.map((got, i) => got && !this.hasStar(index, i));
      result.first = this.starCount(index) === 0;
      result.coins += (result.first ? 60 + index * 12 : 0) + result.fresh.slice(1).filter(Boolean).length * 40;
      result.score = scoreFor(mission, world);
      result.record = result.score > (data.best[index] || 0);
      for (let i = data.stars.length; i <= index; i++) data.stars[i] = 0;
      for (let i = data.best.length; i <= index; i++) data.best[i] = 0;
      result.stars.forEach((got, i) => { if (got) data.stars[index] |= 1 << i; });
      data.best[index] = Math.max(data.best[index], result.score);
    }
    data.coins += result.coins;
    result.improved = this.totalScore > before;
    return result;
  }

  // What the gear screen shows for one item: owned, locked until a mission, or for sale.
  offer(kind, id) {
    const { data } = this;
    if (kind === 'weapon') {
      const level = data.weapons[id];
      if (level === undefined) return { owned: false, locked: this.cleared < WEAPONS[id].unlock, need: WEAPONS[id].unlock, price: WEAPONS[id].price };
      return { owned: true, level, max: MAX_LEVEL, price: level < MAX_LEVEL ? levelPrice(level) : null };
    }
    if (kind === 'gadget') {
      const owned = data.gadgets.includes(id);
      return { owned, locked: this.cleared < GADGETS[id].unlock, need: GADGETS[id].unlock, price: owned ? null : GADGETS[id].price };
    }
    const level = data[id];
    return { owned: true, level, max: UPGRADES[id].max, price: level < UPGRADES[id].max ? UPGRADES[id].price(level) : null };
  }

  buy(kind, id) {
    const { data } = this;
    const offer = this.offer(kind, id);
    if (offer.locked || offer.price === null || offer.price > data.coins) return false;
    data.coins -= offer.price;
    if (kind === 'weapon') {
      if (offer.owned) data.weapons[id]++;
      else {
        data.weapons[id] = 0;
        data.weapon = id;
      }
    } else if (kind === 'gadget') {
      data.gadgets.push(id);
      data.gadget = id;
    } else data[id]++;
    return true;
  }

  equip(kind, id) {
    if (!this.offer(kind, id).owned) return false;
    this.data[kind] = id;
    return true;
  }
}
