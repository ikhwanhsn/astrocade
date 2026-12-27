/*
 * Fry Everything!
 * Stir raw things in hot oil with one thumb. They puff up, turn golden and fly to a hungry crowd; push them out before they burn.
 * When the crowd is fed something absurd drops in: rub it until it swells, and it lands on the tower on your stall. Duck, sofa, house, planet.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  // A stopped renderer keeps its canvas, so every start gets a clean one.
  const old = document.getElementById('view'); const view = old.cloneNode(); old.replaceWith(view);
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'Fry Everything!',
    params: {
      'Cooking speed': { key: 'tuning.heat', type: 'slider', min: 0.5, max: 2, step: 0.05 },
      'Pieces to serve': { key: 'tuning.goal', type: 'slider', min: 0.4, max: 2, step: 0.05 },
      'Puff size': { key: 'tuning.puff', type: 'slider', min: 0.7, max: 1.5, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode); window.fry = app; app.start();
}

window.run = run;
