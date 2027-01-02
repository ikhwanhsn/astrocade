// Entry point. Astrocade calls window.run(mode) with 'play' or 'edit'.
import { createApp } from './src/app.js';
import { W, H } from './src/sim.js';

function bindInput(app) {
  const canvas = document.getElementById('game');
  const conv = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (W / r.width),
      y: (e.clientY - r.top) * (H / r.height),
    };
  };
  let activeId = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (activeId !== null) return;
    activeId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    const p = conv(e);
    app.pointerDown(p.x, p.y);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = conv(e);
    app.pointerMove(p.x, p.y);
    e.preventDefault();
  });
  const up = (e) => {
    if (activeId !== null && e.pointerId !== activeId) return;
    activeId = null;
    app.pointerUp();
  };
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
      name: 'Kite Cutter!',
      params: {
        'Home X': {
          key: 'home.x', type: 'slider', min: 54, max: 666, step: 2,
          onChange: (v) => { app.sim.kite.tx = +v || 360; app.sim.kite.x = +v || 360; },
        },
        'Home Y': {
          key: 'home.y', type: 'slider', min: 112, max: 1000, step: 2,
          onChange: (v) => { app.sim.kite.ty = +v || 540; app.sim.kite.y = +v || 540; },
        },
        'Preview place': {
          key: 'home.place', type: 'dropdown',
          options: [
            { label: '1 Kampung', value: 0 }, { label: '2 Sawah', value: 1 }, { label: '3 Pasar', value: 2 },
            { label: '4 Pelabuhan', value: 3 }, { label: '5 Kota', value: 4 }, { label: '6 Puncak', value: 5 },
            { label: '7 Malam', value: 6 },
          ],
          onChange: (v) => {
            if (app.mode === 'edit') { app.sim.setPlace(+v || 0, 0); app.sim.waveGap = 99999; }
          },
        },
      },
    });
  } catch (e) { /* host without a settings panel */ }
}

function run(mode) {
  const m = mode === 'edit' ? 'edit' : 'play';
  const lib = (window.lib && typeof window.lib === 'object') ? window.lib : {};
  let app = window.kite;
  if (!app || app.mode !== m) {
    app = createApp(lib, m);
    window.kite = app;
    if (!window.__kiteBound) {
      window.__kiteBound = true;
      bindInput(app);
    }
    const cfg = window.gameConfig && window.gameConfig.home;
    if (cfg) {
      app.sim.kite.tx = app.sim.kite.x = cfg.x || 360;
      app.sim.kite.ty = app.sim.kite.y = cfg.y || 540;
    }
  }
  app.ctx = null;
  showParams(app);
  app.boot();
  app.raf = true;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let last = performance.now();
  const frame = (now) => {
    if (window.kite !== app) return;
    const dt = Math.min(0.11, Math.max(0, (now - last) / 1000));
    last = now;
    if (!app.manual) {
      app.tick(dt);
      app.render();
    }
    if (app.raf) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

window.run = run;
