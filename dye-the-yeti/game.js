/*
 * Dye the Yeti!
 * A fluffy yeti wants to be a different colour for every occasion. Squeeze paint tubes into the vat, stir
 * with one thumb until the paint is smooth and close to the wish, then press SPLASH!: the yeti cannonballs
 * into the vat, pops out dyed the colour you mixed and strikes a pose. Ten stages, endless laps after them.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) {
    try { cancelAnimationFrame(app.raf); app.sound.stop(); } catch (e) {}
  }
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  const ui = document.getElementById('ui');
  ui.innerHTML = '';
  ui.appendChild(document.getElementById('uiTpl').content.cloneNode(true));
  document.getElementById('wait').className = 'on';
  try {
    window.lib.showGameParameters({
      name: 'Dye the Yeti!',
      params: {
        'Stir strength': { key: 'tuning.stirPower', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
        'Time limit multiplier': { key: 'tuning.timerScale', type: 'slider', min: 0.7, max: 1.6, step: 0.05 },
        Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      },
    });
  } catch (e) {}
  app = new App(mode);
  window.yeti = app;
  app.boot().catch((e) => { try { window.lib.log('boot error ' + (e && e.stack || e)); } catch (x) {} window.__yetiError = String(e && e.stack || e); });
}

window.run = run;
