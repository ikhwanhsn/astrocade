/*
 * One More Stone
 * Balance real-looking river stones into the tallest tower you can. Lift a stone from the plank, let go, breathe.
 * Endless towers, one shared daily set, five places and 24 minerals to find.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  app?.stop();
  // A stopped renderer keeps its canvas, so every start gets a clean one.
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  document.getElementById('ui').replaceChildren();
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'One More Stone',
    params: {
      Gravity: { key: 'tuning.gravity', type: 'slider', min: 8, max: 26, step: 1 },
      Grip: { key: 'tuning.grip', type: 'slider', min: 0.4, max: 1.3, step: 0.05 },
      'Slips allowed': { key: 'tuning.slips', type: 'slider', min: 0, max: 5, step: 1 },
      'Stone size': { key: 'tuning.stoneSize', type: 'slider', min: 0.8, max: 1.2, step: 0.05 },
      'Mineral chance': { key: 'tuning.rareChance', type: 'slider', min: 0, max: 0.5, step: 0.02 },
      'Odd things (every how many stones, 0 for none)': { key: 'tuning.thingGap', type: 'slider', min: 0, max: 8, step: 1 },
      'Daily tries': { key: 'dailyTries', type: 'slider', min: 1, max: 9, step: 1 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Lightest', value: '0' }, { label: 'Light', value: '1' }, { label: 'Full', value: '2' }, { label: 'Sharpest', value: '3' }] },
    },
  });
  app = new App(mode);
  window.oneMoreStone = app;
  app.start();
}

window.run = run;
