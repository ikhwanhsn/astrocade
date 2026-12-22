/*
 * Plays every mission many times with the simulated players and prints win rates.
 * Each player carries its own coins and buys gear on the way, as a person would.
 * Usage: node test/campaign.mjs [games per mission] [styles] [bare]
 * "bare" plays the whole campaign with starting gear, to show how much is skill.
 */
import fs from 'node:fs';
import { World } from '../src/world.js';
import { Progress } from '../src/progress.js';
import { endlessMission, readMission } from '../src/missions.js';
import { Player } from './players.mjs';

const config = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
const games = Number(process.argv[2] || 20);
const styles = (process.argv[3] || 'careless,newcomer,regular,strong').split(',');
const bare = process.argv[4] === 'bare';
const DT = 1 / 60;

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function play(mission, loadout, style, seed) {
  const random = seeded(seed);
  const world = new World({ config, mission, loadout, random });
  const player = new Player(style, random);
  for (let i = 0; i < 60 * 300 && (world.status === 'fight' || world.status === 'perk'); i++) {
    if (world.status === 'perk') world.takePerk(player.pickPerk(world.offers));
    world.step(DT, player.input(world, DT));
    world.events.length = 0;
  }
  return world;
}

const WISH = [['weapon', 'rifle'], ['gadget', 'decoy'], ['hearts', 'hearts'], ['weapon', 'rifle'], ['dash', 'dash'], ['weapon', 'rifle'], ['hearts', 'hearts'], ['gadget', 'rack'], ['weapon', 'rifle'], ['weapon', 'rifle'], ['dash', 'dash'], ['hearts', 'hearts'], ['dash', 'dash']];

const report = {};
for (const style of styles) {
  const progress = new Progress();
  let wish = 0;
  report[style] = config.missions.map((_, index) => {
    const mission = readMission(config, index);
    const gear = progress.loadout();
    let wins = 0;
    let time = 0;
    let hits = 0;
    let coins = 0;
    let stars = 0;
    let stuck = 0;
    let winner = null;
    for (let g = 0; g < games; g++) {
      const world = play(mission, gear, style, index * 1000 + g + 1);
      coins += world.stats.coins;
      if (world.status === 'fight') stuck++;
      if (world.status !== 'won') continue;
      wins++;
      winner = world;
      time += world.time;
      hits += world.stats.hits;
      stars += world.stats.hits <= 2 ? 1 : 0;
    }
    const retries = Math.min(12, games / Math.max(wins, 0.5)) - 1;
    progress.data.coins += Math.round((coins / games) * retries);
    if (winner) progress.finish(mission, winner);
    else progress.data.stars[index] = 1;
    while (!bare && wish < WISH.length && progress.buy(...WISH[wish])) wish++;
    return { win: wins / games, time: time / (wins || 1), hits: hits / (wins || 1), clean: stars / games, stuck, bought: wish };
  });
}

console.log(`${games} games per mission and player. win% | seconds and hits taken in wins | gear bought`);
config.missions.forEach((raw, i) => {
  const cells = styles.map((style) => {
    const r = report[style][i];
    return `${style} ${String(Math.round(r.win * 100)).padStart(3)}% ${r.time.toFixed(0).padStart(3)}s ${r.hits.toFixed(1)}h g${String(r.bought).padStart(2)}${r.stuck ? ` stuck${r.stuck}` : ''}`;
  });
  console.log(`${String(i + 1).padStart(2)} ${(raw.goal || 'clear').padEnd(8)} ${cells.join('  |  ')}`);
});
for (const style of styles) {
  const waves = [];
  for (let g = 0; g < games; g++) {
    const random = seeded(9000 + g);
    waves.push(play(endlessMission(config, random), { weapon: 'rifle', level: 5, gadget: 'rack', hearts: 3, dash: 3 }, style, 9000 + g).wave + 1);
  }
  waves.sort((a, b) => a - b);
  console.log(`endless ${style}: median wave ${waves[Math.floor(games / 2)]}, best ${waves[games - 1]}`);
}
