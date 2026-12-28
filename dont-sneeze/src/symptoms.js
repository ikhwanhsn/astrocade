// What he comes down with on the way. After every place, won or lost, one of three is caught; he carries three at a time and
// a new one pushes out the oldest. Catching one he already has makes it worse, up to WORST. What each does is in sim.js.
export const ROOM = 3;
export const WORST = 3;
// places cleared before it can turn up
export const SYMPTOMS = { double: 0, toot: 0, rubber: 0, lungs: 0, germs: 0, soup: 2, hiccup: 3, slime: 5, fever: 7, bubbles: 10, shivers: 13 };

export const levels = (kit) => Object.fromEntries(kit.map((s) => [s.id, s.lv]));
export const sick = (kit) => kit.reduce((a, s) => a + s.lv, 0);
export const gone = (kit, id) => (kit.length >= ROOM && !kit.some((s) => s.id === id) ? kit[0].id : null);
export function infect(kit, id) { const old = kit.find((s) => s.id === id); const next = kit.filter((s) => s !== old); next.push({ id, lv: Math.min(WORST, old ? old.lv + 1 : 1) }); return next.slice(-ROOM); }
// Reads a kit from a save, whatever is in it
export const clean = (kit) => (Array.isArray(kit) ? kit.filter((s, i) => s && SYMPTOMS[s.id] !== undefined && kit.findIndex((q) => q && q.id === s.id) === i).map((s) => ({ id: s.id, lv: Math.max(1, Math.min(WORST, s.lv | 0)) })).slice(-ROOM) : []);

// Three to choose from. fresh: one that has just become possible, always shown.
export function offer(kit, far, had = far, rand = Math.random) {
  if (!kit.length && far <= 1) return ['double', 'toot', 'rubber'].map((id) => ({ id, lv: 1 }));
  const held = levels(kit); const left = Object.keys(SYMPTOMS).filter((id) => SYMPTOMS[id] <= far && (held[id] || 0) < WORST); const picked = []; const take = (list) => { if (!list.length) return; const id = list[Math.floor(rand() * list.length)]; left.splice(left.indexOf(id), 1); picked.push(id); };
  const fresh = left.filter((id) => SYMPTOMS[id] > had); take(fresh); if (rand() < 0.65) take(left.filter((id) => held[id])); while (picked.length < 3 && left.length) take(left);
  return picked.map((id) => ({ id, lv: (held[id] || 0) + 1, fresh: fresh.includes(id), out: gone(kit, id) }));
}
