/*
 * Don't Pop It!
 * Hold one thumb to blow a single cheeky bubble-gum bubble; it follows your thumb and swells. It swallows whatever
 * it touches and grows from a pea to a planet-sized ball. Let go and it shrinks so spikes cannot pop it. Swallow
 * the place's quota and the whole place gets gulped: the camera pulls back and the next place starts, one scale
 * bigger. Blow it past full and it bursts. Three hearts, then one tap to go again.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  // A stopped renderer keeps its canvas, so every start gets a clean one.
  const old = document.getElementById('view'); const view = old.cloneNode(); old.replaceWith(view);
  const w = document.getElementById('wait'); if (w) w.className = 'on';
  window.lib.showGameParameters({
    name: "Don't Pop It!",
    params: {
      'Blow speed': { key: 'tuning.grow', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      'Spike speed': { key: 'tuning.hazards', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
    },
  });
  app = new App(mode); window.popgame = app; app.start();
}

window.run = run;
