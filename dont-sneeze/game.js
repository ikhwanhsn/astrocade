/*
 * Don't Sneeze!
 * A man with a monster cold keeps ending up next to exactly the wrong things. Hold to breathe in, let go to sneeze:
 * the blast wrecks what is in front of him and throws him backwards into the rest. Twelve places, from a house of cards
 * to the Moon. Angry people with tissues are after him.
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
    name: 'Don’t Sneeze!',
    params: {
      Hearts: { key: 'tuning.hearts', type: 'slider', min: 1, max: 6, step: 1 },
      'Seconds to breathe in': { key: 'tuning.breath', type: 'slider', min: 0.6, max: 1.8, step: 0.05 },
      'Sneeze reach': { key: 'tuning.reach', type: 'slider', min: 0.6, max: 2, step: 0.05 },
      'Kick back': { key: 'tuning.recoil', type: 'slider', min: 0.3, max: 2, step: 0.05 },
      'Chaser speed': { key: 'tuning.chase', type: 'slider', min: 1, max: 5, step: 0.1 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.sneeze = app;
  app.start();
}

window.run = run;
