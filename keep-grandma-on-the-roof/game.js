/*
 * Keep Grandma on the Roof!
 * Grandma sits in her armchair on top of a pile of passengers on a tiny car. Hold to drive, slide to steer, and keep
 * the pile under her. If she falls she skis behind the car on a tea tray, holding the washing line, until she can climb
 * back up. Twelve wishes, from a picnic in the hills to a walk on the Moon.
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
    name: 'Keep Grandma on the Roof!',
    params: {
      'Car speed': { key: 'tuning.speed', type: 'slider', min: 0.6, max: 1.4, step: 0.05 },
      'How much the pile sways': { key: 'tuning.wobble', type: 'slider', min: 0.4, max: 2, step: 0.1 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.grandma = app;
  app.start();
}

window.run = run;
