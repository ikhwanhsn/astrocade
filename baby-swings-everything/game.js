/*
 * Baby Swings Everything!
 * A toddler who will not nap runs about with a toy on a rope. Drag to run, let go to swing: whatever hangs on the rope
 * wrecks the place, he grows, and when enough is gone the biggest thing there can be brought down. The duck becomes a
 * toilet, a fridge, a car, a bus and in the end the Moon, through ten places, while the grown-ups try to put him to bed.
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
    name: 'Baby Swings Everything!',
    params: {
      'Running speed': { key: 'tuning.speed', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      'Swing power': { key: 'tuning.power', type: 'slider', min: 0.4, max: 3, step: 0.05 },
      'How fast he gets sleepy': { key: 'tuning.sleep', type: 'slider', min: 0.2, max: 2, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.baby = app;
  app.start();
}

window.run = run;
