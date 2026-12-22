// Win rate of each weapon and gadget on a few missions, so no single choice is the only answer.
import fs from 'node:fs';
import { WEAPONS } from '../src/arsenal.js';
import { readMission } from '../src/missions.js';
import { World } from '../src/world.js';
import { Player } from './players.mjs';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
const run = (index, loadout, style) => {
  const world = new World({ config, mission: readMission(config, index), loadout });
  const player = new Player(style, Math.random);
  while (world.time < 300 && (world.status === 'fight' || world.status === 'perk')) {
    if (world.status === 'perk') world.takePerk(player.pickPerk(world.offers));
    world.step(1 / 60, player.input(world, 1 / 60));
    world.events.length = 0;
  }
  return world.status === 'won';
};
const rate = (index, loadout, style) => Array.from({ length: 14 }, () => run(index, loadout, style)).filter(Boolean).length / 14;
for (const [weapon, gadget] of [...Object.keys(WEAPONS).map((w) => [w, 'rack']), ['rifle', 'decoy'], ['rifle', 'focus'], ['rifle', null]]) {
  const cells = [9, 16, 21, 25, 28, 29].map((i) => `${i + 1}: ${Math.round(rate(i, { weapon, level: 4, gadget, hearts: 2, dash: 2 }, 'regular') * 100)}%`);
  console.log(`${weapon.padEnd(8)} ${String(gadget).padEnd(6)} ${cells.join('  ')}`);
}
