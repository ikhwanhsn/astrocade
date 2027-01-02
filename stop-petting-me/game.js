/*
 * Stop Petting Me!
 * Funny, fluffy, short-tempered animals sit down to be petted. Rub them with a thumb, find the spot they love, and let go when
 * they give you The Look, or they bonk your hand. Everyone who melts becomes a friend; not everyone who sits down is an animal.
 * Nine places, from the garden to the Moon, which is also fluffy.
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
    name: 'Stop Petting Me!',
    params: {
      'How long they warn you': { key: 'tuning.warning', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      'How long they wait': { key: 'tuning.patience', type: 'slider', min: 0.6, max: 2, step: 0.1 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Light', value: '0.55' }, { label: 'Medium', value: '0.75' }, { label: 'Full', value: '1' }] },
    },
  });
  app = new App(mode);
  window.petting = app;
  app.start();
}

window.run = run;
