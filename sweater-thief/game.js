/*
 * Sweater Thief
 *
 * A mouse pulls thread off a sleeping giant's sweater and lassos cloud sheep
 * with it. The sweater is the health bar and the ammunition: thread in the air
 * is sweater the giant is not wearing. Closed loops bring the thread back plus
 * new wool, a full sweater starts the next design, and a bare giant wakes up.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  app?.destroy();
  app = new App(window.lib, mode ?? window.mode);
}

window.run = run;
