// Simulated players stack thousands of towers without drawing, to measure how high different skill levels get.
// Usage: node test/bots.mjs [towers per skill] [grip]
import { DailyDeck, FreeDeck } from '../src/deck.js';
import { bounds, seeded } from '../src/shapes.js';
import { STEP, Tower } from '../src/tower.js';

// slip: how far a thumb lands from where it aimed (10 cm units). read: how well the balance point is judged. bold: taste for upright stones.
export const SKILLS = {
  first: { slip: 0.17, turn: 0.14, read: 0.35, bold: 0, looks: 2 },
  casual: { slip: 0.09, turn: 0.07, read: 0.15, bold: 0.25, looks: 6 },
  regular: { slip: 0.05, turn: 0.04, read: 0.07, bold: 0.5, looks: 12 },
  expert: { slip: 0.025, turn: 0.02, read: 0.03, bold: 0.8, looks: 24 },
};

const normal = (random) => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.283 * random());

// Orientations that rest on a flat side: the outline edges the centre of mass sits over.
function rests({ outline }) {
  const out = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len;
    const uy = (b[1] - a[1]) / len;
    const foot = -(a[0] * ux + a[1] * uy);
    const angle = -Math.atan2(uy, ux);
    if (foot > 0 && foot < len) out.push({ angle, margin: Math.min(foot, len - foot), height: bounds(outline, angle).top - bounds(outline, angle).bottom });
  });
  return out;
}

export function play(deck, skill, random, slips = 2) {
  const s = SKILLS[skill];
  const tower = new Tower({ grip: Number(process.argv[3]) || 0.85, slips });
  const tray = [deck.next(), deck.next(), deck.next()];
  let placed = 0;
  let centred = 0;
  let things = 0;
  let saves = 0;
  while (placed < 200 && tray.some(Boolean) && !tower.fallen) {
    const last = tower.stones.filter((t) => !t.lost).sort((a, b) => b.body.getPosition().y - a.body.getPosition().y)[0];
    const base = last ? last.body.getPosition().x : 0;
    let best = null;
    tray.forEach((stone, slot) => {
      if (!stone) return;
      const options = rests(stone.shape).sort(() => random() - 0.5).slice(0, Math.max(1, Math.round(s.looks / 3)));
      for (const o of options) {
        const score = Math.sqrt(Math.min(o.margin, 0.5)) * 2.4 + o.height * s.bold * 0.5 + normal(random) * s.read;
        if (!best || score > best.score) best = { ...o, score, slot, stone };
      }
    });
    if (!best) break;
    const { stone, slot } = best;
    const angle = best.angle + normal(random) * s.turn;
    const x = base * 0.85 + normal(random) * s.slip + normal(random) * s.read * 0.3;
    const box = bounds(stone.shape.outline, angle);
    let y = tower.measure() - box.bottom + 0.05;
    tower.hold(stone, x, y + 0.2, angle);
    for (let i = 0; i < 30; i++) tower.tick();
    for (let i = 0; i < 200 && !tower.touching(stone).length; i++) {
      y -= 0.01;
      tower.aim(x, y, angle);
      tower.tick();
    }
    tower.drop();
    while (tower.waiting && !tower.fallen) tower.tick();
    if (tower.fallen) break;
    if (!stone.lost) placed++;
    if (!stone.lost && stone.thing) things++;
    if (tower.events.some((e) => e.type === 'settled' && e.centred)) centred++;
    if (tower.events.some((e) => e.type === 'held')) saves++;
    tower.events.length = 0;
    tray[slot] = null;
    tray[slot] = deck.next({}, tray.some((t) => t?.thing));
  }
  return { height: tower.best * 10, placed, things, saves, centred, time: tower.time, fell: tower.fallen };
}

if (process.argv[1]?.endsWith('bots.mjs')) {
  const count = Number(process.argv[2]) || 100;
  const line = (name, runs) => {
    const h = runs.map((r) => r.height).sort((a, b) => a - b);
    const at = (q) => h[Math.floor(q * (h.length - 1))].toFixed(0).padStart(4);
    const mean = (k) => (runs.reduce((sum, r) => sum + r[k], 0) / runs.length).toFixed(1);
    console.log(`${name.padEnd(9)} cm: p10${at(0.1)} median${at(0.5)} p90${at(0.9)} max${at(1)}  stones ${mean('placed')}  things ${mean('things')}  saved falls ${mean('saves')}  centred ${mean('centred')}  first-stone falls ${runs.filter((r) => !r.placed).length}`);
  };
  for (const skill of Object.keys(SKILLS)) {
    line(skill, Array.from({ length: count }, (_, i) => play(new FreeDeck({ place: 'dawn', seed: i + 1 }), skill, seeded(i * 31 + 7))));
  }
  for (const skill of Object.keys(SKILLS)) {
    const won = [0, 0, 0];
    for (let d = 0; d < count; d++) {
      const deck = new DailyDeck({ day: 20800 + d, place: 'dawn' });
      const { goals } = deck;
      const best = Math.max(...[0, 1, 2].map((t) => play(t ? new DailyDeck({ day: 20800 + d, place: 'dawn' }) : deck, skill, seeded(d * 97 + t), Infinity).height));
      goals.forEach((g, i) => (won[i] += best >= g ? 1 : 0));
    }
    console.log(`daily ${skill.padEnd(9)} medals within three tries: ${won.map((w) => `${Math.round((w / count) * 100)}%`).join(' / ')}`);
  }
}
