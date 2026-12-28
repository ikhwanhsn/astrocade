// Odd things that wash up among the stones. The order is the order a new player meets them in.
// weight is against stone at 1. rough and metal are the surface, one number each.
import { MODELS } from './things-data.js';
import { hull } from './shapes.js';

export const THINGS = {
  tv: { name: 'Old TV', weight: 0.9, rough: 0.45, metal: 0.05 },
  duck: { name: 'Rubber Duck', weight: 0.4, rough: 0.35, metal: 0 },
  chest: { name: 'Treasure Chest', weight: 1, rough: 0.6, metal: 0.25 },
  cat: { name: 'Stone Cat', weight: 1.1, rough: 0.95, metal: 0 },
  suitcase: { name: 'Suitcase', weight: 0.7, rough: 0.5, metal: 0 },
  gnome: { name: 'Garden Gnome', weight: 0.8, rough: 0.35, metal: 0 },
  croissant: { name: 'Croissant', weight: 0.4, rough: 0.7, metal: 0 },
  barrel: { name: 'Wine Barrel', weight: 0.9, rough: 0.8, metal: 0.05 },
  elephant: { name: 'Wooden Elephant', weight: 0.8, rough: 0.7, metal: 0 },
  cake: { name: 'Strawberry Cake', weight: 0.5, rough: 0.4, metal: 0 },
  bust: { name: 'Emperor', weight: 1.2, rough: 0.45, metal: 0 },
  tyre: { name: 'Lost Tyre', weight: 0.8, rough: 0.85, metal: 0 },
  bull: { name: 'Bull', weight: 1.2, rough: 0.45, metal: 0.6 },
  horse: { name: 'Marble Horse', weight: 1.1, rough: 0.35, metal: 0 },
};
// Easy to build on: what a run starts with once everything is collected.
export const STURDY = ['tv', 'chest', 'suitcase', 'barrel', 'cake', 'tyre'];
export const THING_IDS = Object.keys(THINGS);
export const nextThing = (found) => THING_IDS.find((id) => !found[id]) || null;

// parts are what the physics touches; outline is the shape around all of them, for measuring and aiming.
export function thingShape(id, scale = 1) {
  const { parts, depth } = MODELS[id];
  const sized = parts.map((part) => part.map(([x, y]) => [x * scale, y * scale]));
  return { form: id, seed: 1, scale, parts: sized, outline: hull(sized.flat()), depth: depth * scale };
}
