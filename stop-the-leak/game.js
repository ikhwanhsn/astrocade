/*
 * Stop the Leak!
 * A one-thumb hold-on game. Water is bursting out of a watering can, a bathtub, a fish tank, a whale and a dam.
 * Press and HOLD your thumb on a leak to plug it. Every spraying leak makes the pressure pipe climb; when it
 * fills, the vessel bursts and a heart pops. Seal every leak and the next, sillier vessel rolls in.
 * Eleven vessels, seven leak kinds, five tools, a leak of the day that pays double, a leaderboard and a share card.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  const old = document.getElementById('view');
  const view = old.cloneNode(true);
  old.replaceWith(view);
  const ui = document.getElementById('ui');
  if (ui) ui.innerHTML = '';
  if (window.lib && window.lib.showGameParameters) {
    window.lib.showGameParameters({
      name: 'Stop the Leak!',
      params: {
        'Water pressure': { key: 'tuning.pressure', type: 'slider', min: 0.6, max: 1.5, step: 0.05 },
      },
    });
  }
  app = new App(mode);
  window.leakgame = app;
  app.init();
}

window.run = run;
