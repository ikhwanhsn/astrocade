// Entry point: Astrocade calls window.run(mode) with mode 'play' or 'edit'.
import { createApp } from './src/app.js';

function bindInput(app) {
  const canvas = document.getElementById('game');
  const conv = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (720 / r.width),
      y: (e.clientY - r.top) * (1280 / r.height),
    };
  };
  let activeId = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (activeId !== null) return;
    activeId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    const p = conv(e);
    const a = window.sambal;
    a.pointerDown(p.x, p.y);
    e.preventDefault();
  });
  const move = (e) => {
    const a = window.sambal;
    const p = conv(e);
    a.pointerMove(p.x, p.y);
    e.preventDefault();
  };
  const up = (e) => {
    if (activeId !== null && e.pointerId !== activeId) return;
    activeId = null;
    window.sambal.pointerUp();
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  window.addEventListener('pointerup', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
}

function showParams(app) {
  try {
    const lib = window.lib;
    if (!lib || !lib.showGameParameters) return;
    lib.showGameParameters({
      name: 'Sambal Smash!',
      params: {
        'Cobek X': { key: 'editor.cobek.x', type: 'number', min: 120, max: 600, step: 10, onChange: (v) => { app.editor.cobek.x = +v || 360; } },
        'Cobek Y': { key: 'editor.cobek.y', type: 'number', min: 600, max: 960, step: 10, onChange: (v) => { app.editor.cobek.y = +v || 790; } },
        'Customer X': { key: 'editor.cust.x', type: 'number', min: 60, max: 360, step: 10, onChange: (v) => { app.editor.cust.x = +v || 152; } },
        'Customer Y': { key: 'editor.cust.y', type: 'number', min: 120, max: 460, step: 10, onChange: (v) => { app.editor.cust.y = +v || 262; } },
      },
    });
  } catch (e) { /* host without settings */ }
}

function run(mode) {
  const m = mode || 'play';
  const lib = (window.lib && typeof window.lib === 'object') ? window.lib : {};
  const app = createApp(lib, m);
  window.sambal = app;
  if (!window.__sambalBound) {
    window.__sambalBound = true;
    bindInput(app);
  }
  showParams(app);
  app.boot();
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.setTransform(Math.min(2, window.devicePixelRatio || 1), 0, 0, Math.min(2, window.devicePixelRatio || 1), 0, 0);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.11, Math.max(0, (now - last) / 1000));
    last = now;
    if (!app.manual) {
      app.tick(dt);
      app.render(app.t);
    }
    app.raf = requestAnimationFrame(frame);
  };
  app.raf = requestAnimationFrame(frame);
}

window.run = run;
