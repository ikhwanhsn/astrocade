/*
 * Checkmare
 * Chess on half a board, 4 files by 8 ranks, against five armies that get worse the further you go.
 * Beat a level and the next army rises at once; the board, the light and the music darken with it.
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
    name: 'Checkmare',
    params: {
      'Moves to take back': { key: 'tuning.undos', type: 'slider', min: 0, max: 10, step: 1 },
      Hints: { key: 'tuning.hints', type: 'slider', min: 0, max: 10, step: 1 },
      'Animation speed': { key: 'tuning.pace', type: 'slider', min: 0.6, max: 2, step: 0.1 },
      Light: { key: 'tuning.light', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Lightest', value: '0' }, { label: 'Light', value: '1' }, { label: 'Full', value: '2' }, { label: 'Sharpest', value: '3' }] },
    },
  });
  app = new App(mode);
  window.checkmare = app;
  app.start();
}

window.run = run;
