// Simulated matches. Usage:
//   node test/matches.mjs balance [games]   equal, strong players from varied openings: is the setup fair, how many draws
//   node test/matches.mjs levels [games]    four kinds of player against every level of game_config.json
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createEngine } from '../src/engine.js';

const PLAYERS = {
  novice: { depth: 1, noise: 90, slip: 0.35 },
  casual: { depth: 2, noise: 60, slip: 0.12 },
  club: { depth: 4, noise: 30, slip: 0.03 },
  strong: { depth: 7, noise: 8, slip: 0 },
};

if (!isMainThread) {
  const e = createEngine();
  parentPort.on('message', ({ id, white, black, opening, start }) => {
    e.load(start && { board: start, turn: 1, rights: 0, passing: -1, quiet: 0, seen: [] });
    e.forget();
    let slowest = 0;
    let plies = 0;
    let over;
    while (!(over = e.result()) && plies < 300) {
      const list = e.legal();
      const brain = e.turn > 0 ? white : black;
      let move;
      if (plies < opening) move = list[(Math.random() * list.length) | 0];
      else {
        const t = e.think({ ms: 4000, ...brain });
        move = t.move;
        if (e.turn < 0) slowest = Math.max(slowest, t.ms || 0);
      }
      e.play(move);
      plies++;
    }
    parentPort.postMessage({ id, over: over || 'long', winner: over ? e.winner(over) : 0, plies, slowest });
  });
} else {
  const crew = Array.from({ length: cpus().length }, () => new Worker(fileURLToPath(import.meta.url)));
  const run = (jobs) => new Promise((done) => {
    const results = [];
    let next = 0;
    for (const w of crew) {
      w.removeAllListeners('message');
      const feed = () => { if (next < jobs.length) w.postMessage({ id: next, ...jobs[next++] }); };
      w.on('message', (r) => { results.push(r); if (results.length === jobs.length) done(results); else feed(); });
      feed();
    }
  });
  const share = (list, f) => `${Math.round((100 * list.filter(f).length) / list.length)}%`.padStart(4);
  const middle = (list) => list.map((r) => r.plies).sort((x, y) => x - y)[list.length >> 1];
  const [kind, count] = [process.argv[2] || 'levels', Number(process.argv[3]) || 60];
  if (kind === 'balance') {
    for (const depth of [3, 5, 7]) {
      const p = { depth, noise: 12 };
      const r = await run(Array.from({ length: count }, () => ({ white: p, black: p, opening: 0 })));
      const why = {};
      for (const x of r) why[x.over] = (why[x.over] || 0) + 1;
      console.log(`depth ${depth}: first ${share(r, (x) => x.winner > 0)}  second ${share(r, (x) => x.winner < 0)}  draw ${share(r, (x) => !x.winner)}  median ${middle(r)} plies`, JSON.stringify(why));
    }
  } else {
    const { levels } = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url)));
    console.log(`win/draw/loss of the player, ${count} matches each; plies is the median length for casual`);
    for (const [i, level] of levels.entries()) {
      let line = `level ${String(i + 1).padStart(2)}`;
      let slow = 0;
      let plies = 0;
      for (const [name, white] of Object.entries(PLAYERS)) {
        const r = await run(Array.from({ length: count }, () => ({ white, black: level.brain, opening: 0 })));
        line += `  ${name} ${share(r, (x) => x.winner > 0)}/${share(r, (x) => !x.winner).trim()}/${share(r, (x) => x.winner < 0).trim()}`;
        slow = Math.max(slow, ...r.map((x) => x.slowest));
        if (name === 'casual') plies = middle(r);
      }
      console.log(`${line}  slowest ${slow} ms  plies ${plies}`);
    }
  }
  for (const w of crew) w.terminate();
}
