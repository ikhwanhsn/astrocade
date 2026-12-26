/*
 * Wrap It Up, Santa!
 * Drive the sleigh with one thumb. A ribbon streams out behind it: close a loop and everything inside is
 * wrapped and lit. Light every house and free the reindeer in each town before the sun comes up.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  // A stopped renderer keeps its canvas, so every start gets a clean one.
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'Wrap It Up, Santa!',
    params: {
      'Sleigh speed': { key: 'tuning.speed', type: 'slider', min: 6, max: 12, step: 0.2 },
      'Ribbon length': { key: 'tuning.ribbon', type: 'slider', min: 30, max: 80, step: 2 },
      'Night length': { key: 'tuning.night', type: 'slider', min: 20, max: 60, step: 5 },
      'Dawn speed': { key: 'tuning.drain', type: 'slider', min: 0.5, max: 2, step: 0.05 },
      Grumps: { key: 'tuning.grumps', type: 'slider', min: 0, max: 2, step: 0.25 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.6' }, { label: 'Medium', value: '0.8' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.wrapItUp = app;
  app.start();
}

window.run = run;
