/*
 * Selap Selip
 * Thread a motorbike through jammed Indonesian traffic. The throttle looks after itself: slide to steer,
 * hold the brake, and spend the horn carefully, because the street only has so much patience.
 */
import { App } from './src/app.js';

let app = null;

// True where flex rows ignore gap, as in Chrome 80 to 83.
function gapless() {
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;display:flex;flex-direction:column;row-gap:1px';
  box.append(document.createElement('i'), document.createElement('i'));
  document.body.append(box);
  const missing = box.scrollHeight !== 1;
  box.remove();
  return missing;
}

function run(mode) {
  app?.stop();
  // A stopped renderer keeps its canvas, so every start gets a clean one.
  const old = document.getElementById('view');
  const view = old.cloneNode();
  old.replaceWith(view);
  document.getElementById('ui').innerHTML = '';
  document.body.classList.toggle('nogap', gapless());
  document.getElementById('wait').className = 'on';
  window.lib.showGameParameters({
    name: 'Selap Selip',
    params: {
      Speed: { key: 'tuning.speed', type: 'slider', min: 10, max: 22, step: 0.5 },
      Traffic: { key: 'tuning.density', type: 'slider', min: 0.5, max: 1.5, step: 0.1 },
      Chances: { key: 'tuning.chances', type: 'slider', min: 1, max: 5, step: 1 },
      Music: { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      Graphics: { key: 'tuning.quality', type: 'dropdown', options: [{ label: 'Automatic', value: 'auto' }, { label: 'Lightest', value: '0' }, { label: 'Light', value: '1' }, { label: 'Full', value: '2' }, { label: 'Sharpest', value: '3' }] },
    },
  });
  app = new App(mode);
  window.selapSelip = app;
  app.start();
}

window.run = run;
