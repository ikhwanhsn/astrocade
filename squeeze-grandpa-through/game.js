/*
 * Squeeze Grandpa Through!
 * Round Grandpa is wedged in the toilet. Pull him down like elastic and let go: POP, he flies up and gets stuck in the
 * next far too small hole. A hole hit dead in the middle lets him slip straight through. At the top of each of the
 * twelve places waits one last, tiny hole that takes a proper squeeze, while the bath foam rises from below.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'Squeeze Grandpa Through!',
    params: {
      'Pop power': { key: 'tuning.power', type: 'slider', min: 0.8, max: 1.4, step: 0.02 },
      'Foam speed': { key: 'tuning.foam', type: 'slider', min: 0, max: 2, step: 0.05 },
      'Hole size': { key: 'tuning.hole', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.grandpa = app;
  app.start();
}

window.run = run;
