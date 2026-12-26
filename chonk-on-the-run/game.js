/*
 * Chonk on the Run
 * You are Oyen, the fat orange cat who stole dinner. Hold to run, let go to leap, eat to grow: kitchen, garden,
 * market, town, city, islands, moon. Each time you outgrow a place, Grandma comes back with something bigger.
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
    name: 'Chonk on the Run',
    params: {
      'Cat speed': { key: 'tuning.speed', type: 'slider', min: 5, max: 11, step: 0.2 },
      'Food needed to grow': { key: 'tuning.appetite', type: 'slider', min: 0.4, max: 2, step: 0.05 },
      'Grandma speed': { key: 'tuning.grandma', type: 'slider', min: 0.5, max: 1.4, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.chonk = app;
  app.start();
}

window.run = run;
