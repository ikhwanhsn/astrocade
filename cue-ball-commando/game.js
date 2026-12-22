/*
 * Cue Ball Commando
 *
 * A top-down shooter on a pool table. You are the cue ball; the bots are the
 * numbered balls. Shots bounce off the cushions and hit harder after every
 * bounce, bots can sidestep straight shots but never bounced ones, and striped
 * bots are immune to anything that has not bounced. Thirty missions raise the
 * bots' IQ from slow lone rookies to squads that lead, flank, hide and bank.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  app?.destroy();
  app = new App(window.lib, mode ?? window.mode);
}

window.run = run;
