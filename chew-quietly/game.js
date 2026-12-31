/*
 * Chew Quietly!
 * A cheeky one-thumb game in a classroom. Hold the screen to chew your snack; let go the instant the chalk stops
 * and the teacher turns around. Swallow the whole thing and the next snack is bigger and sillier (cookie to
 * watermelon to the whole birthday cake to the vending machine), in a new classroom with a new teacher.
 * Three hearts per run, upgrades after every snack, unlockable looks, a daily double snack and a top score.
 */
import { App } from './src/app.js';

let app = null;

function run(mode) {
  if (app) app.stop();
  const old = document.getElementById('view'); const view = old.cloneNode(true); old.replaceWith(view);
  const w = document.getElementById('wait'); if (w) w.className = 'on';
  window.lib.showGameParameters({
    name: 'Chew Quietly!',
    params: {
      'Chew speed': { key: 'tuning.chew', type: 'slider', min: 0.7, max: 1.4, step: 0.05 },
      'Teacher patience': { key: 'tuning.pace', type: 'slider', min: 0.75, max: 1.3, step: 0.05 },
    },
  });
  app = new App(mode);
  window.chewgame = app;
  app.init();
}

window.run = run;
