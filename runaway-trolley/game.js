/*
 * Runaway Trolley!
 * You are a googly-eyed shopping trolley that has slipped its rail. Hold and drag one thumb to steer; drag up to
 * boost, drag down to slow. The rear-heavy cart drifts on shiny floors. Fill the shopping list scattered around each
 * store, then roll into the checkout. Hard knocks fill the wobble gauge and flip you over. Clear a store, pick one of
 * three upgrades, and roll on to the next of twelve stores, which gets bigger, faster and trickier. Stars unlock
 * eight collectable trolleys with different handling, and the Daily Dash seeds a fresh store every day.
 */
import { App } from './src/app.js';
import { pickLang } from './src/words.js';

let app = null;

function run(mode) {
  pickLang();
  if (app) app.stop();
  const old = document.getElementById('view');
  const view = old.cloneNode(false);
  old.replaceWith(view);
  document.getElementById('ui').innerHTML = '';
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'Runaway Trolley!',
    params: {
      'Top speed': { key: 'tuning.speed', type: 'slider', min: 0.75, max: 1.3, step: 0.02 },
      'Steering': { key: 'tuning.turn', type: 'slider', min: 0.7, max: 1.35, step: 0.02 },
      'Grip': { key: 'tuning.grip', type: 'slider', min: 0.7, max: 1.4, step: 0.02 },
      'Wobble damping': { key: 'tuning.wobble', type: 'slider', min: 0.6, max: 1.6, step: 0.02 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
    },
  });
  app = new App(mode);
  window.trolley = app;
  app.start();
}

window.run = run;
