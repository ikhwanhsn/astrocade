// Which stones are offered: free runs get harder as the tower grows, the daily set is the same for everyone.
import { COMMON, MINERALS, ROCKTYPES } from './minerals.js';
import { makeShape, seeded } from './shapes.js';
import { STURDY, THINGS, THING_IDS, thingShape } from './things.js';

export const DAY = 86400000;
export const today = () => Math.floor(Date.now() / DAY);

const pick = (random, table) => {
  const total = table.reduce((sum, [, w]) => sum + w, 0);
  let r = random() * total;
  for (const [value, w] of table) if ((r -= w) < 0) return value;
  return table[0][0];
};

let serial = 0;
const build = (form, type, seed, scale) => ({ id: ++serial, type, shape: makeShape(form, seed, scale), grip: MINERALS[type] ? 0.62 : 1, rare: !!MINERALS[type] });

const wash = (id, scale) => ({ id: ++serial, type: id, thing: id, shape: thingShape(id, scale), grip: 1, weight: THINGS[id].weight });

export class FreeDeck {
  // ready says whether a thing's pictures have loaded. thingGap: one deal in this many is a thing, 0 for never.
  constructor({ place, rareChance = 0.12, stoneSize = 1, opening = [], thingGap = 3, ready = () => true, seed = (Math.random() * 2 ** 32) >>> 0 }) {
    this.random = seeded(seed);
    this.place = place;
    this.rareChance = rareChance;
    this.stoneSize = stoneSize;
    this.opening = opening;
    this.dealt = 0;
    this.dry = 0;
    this.thingGap = thingGap;
    this.ready = ready;
    this.used = new Set();
    this.thingAt = -Infinity;
  }

  // Things not yet collected come first and in order, so what the last result promised is what washes up.
  thing(found) {
    const left = THING_IDS.filter((id) => !this.used.has(id) && this.ready(id));
    const easy = this.used.size ? [] : left.filter((t) => STURDY.includes(t));
    const pool = easy.length ? easy : left;
    const id = left.find((t) => !found[t]) || pool[Math.floor(this.random() * pool.length)];
    if (id) this.used.add(id);
    return id;
  }

  // odd: a thing is still waiting on the plank, so no second one comes.
  next(found = {}, odd = false) {
    const { random } = this;
    const n = this.dealt++;
    const set = this.opening[n];
    if (set) return build(set.form, ROCKTYPES[set.type] ? set.type : 'granite', (random() * 2 ** 32) >>> 0, this.stoneSize);
    if (this.thingGap && !odd && n - this.thingAt >= this.thingGap) {
      const id = this.thing(found);
      if (id) {
        this.thingAt = n;
        return wash(id, this.stoneSize);
      }
    }
    const late = Math.min(1, Math.max(0, (n - 4) / 16));
    const form = pick(random, [
      ['slab', 3 * (1 - late * 0.75)],
      ['loaf', 2.6],
      ['block', 1.2 + late],
      ['wedge', n < 3 ? 0 : 0.8 + late * 1.4],
      ['egg', n < 3 ? 0 : 0.6 + late * 1.4],
      ['shard', n < 5 ? 0 : 0.5 + late],
    ]);
    const local = Object.keys(MINERALS).filter((id) => MINERALS[id].place === this.place);
    const rare = n >= 3 && local.length && random() < this.rareChance * (1 + this.dry * 0.12);
    this.dry = rare ? 0 : this.dry + 1;
    const fresh = local.filter((id) => !found[id]);
    const type = rare ? pick(random, (fresh.length && random() < 0.7 ? fresh : local).map((id) => [id, MINERALS[id].odds || 1])) : pick(random, COMMON[this.place] || COMMON.dawn);
    const size = this.stoneSize * (1 - late * 0.14) * (rare ? 0.86 : 1);
    return build(form, type, (random() * 2 ** 32) >>> 0, size);
  }
}

const FINDS = Object.keys(MINERALS).filter((id) => MINERALS[id].place !== 'streak');
export const dailyFind = (day) => FINDS[(day * 7) % FINDS.length];

export class DailyDeck {
  constructor({ day, place, stoneSize = 1 }) {
    const random = seeded(day * 7919 + 13);
    const forms = ['slab', 'loaf', 'slab', 'block', 'loaf', 'wedge', 'egg', 'shard'];
    const table = COMMON[place] || COMMON.dawn;
    // The first three stay easy, the rest are shuffled, and the find sits near the end.
    const rest = forms.splice(3).sort(() => random() - 0.5);
    this.queue = [...forms, ...rest].map((form) => build(form, pick(random, table), (random() * 2 ** 32) >>> 0, stoneSize));
    this.queue.splice(6, 0, build(random() < 0.5 ? 'egg' : 'loaf', dailyFind(day), (random() * 2 ** 32) >>> 0, stoneSize * 0.86));
    this.size = this.queue.length;
    // Medals come from how tall the set is lying flat, so every day is equally fair.
    const flat = this.queue.reduce((sum, s) => sum + Math.max(...s.shape.outline.map((p) => p[1])) - Math.min(...s.shape.outline.map((p) => p[1])), 0);
    this.goals = [0.42, 0.72, 0.94].map((k) => Math.round(flat * k * 10));
  }

  next() {
    return this.queue.shift() || null;
  }
}
