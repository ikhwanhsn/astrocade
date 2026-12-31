/*
 * Bigger Than Me!
 * The camera reads the player's colours and builds a cheeky cartoon angler who stars in the game.
 * Cast, set the hook, fight the fish, and fill the trophy album across nine silly fishing spots.
 * Everything on camera stays on the device; the game plays the same by touch when there is no camera.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) {
    try { cancelAnimationFrame(app.raf); app.sound.stop(); app.hapticStop && app.hapticStop(); } catch (e) {}
  }
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  document.getElementById('ui').innerHTML = '';
  document.getElementById('wait').className = 'on';
  try {
    window.lib.showGameParameters({
      name: 'Bigger Than Me!',
      params: {
        'Bite window': { key: 'tuning.biteWindow', type: 'slider', min: 0.7, max: 1.5, step: 0.05 },
        'Reel strength': { key: 'tuning.reelPower', type: 'slider', min: 0.7, max: 1.4, step: 0.05 },
        Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      },
    });
  } catch (e) {}
  app = new App(mode);
  window.bigm = app;
  app.boot().catch((e) => {
    try { window.lib.log('boot error ' + (e && e.stack || e)); } catch (x) {}
    window.__bigmError = String(e && e.stack || e);
  });
}

window.run = run;
