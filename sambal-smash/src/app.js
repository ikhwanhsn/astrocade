// Sambal Smash! — main app: game loop, drawing, input, saves, share picture and edit mode.
import { COBEK_R, SambalSim } from './sim.js';
import { PLACES, RECIPES, ING, DAILY_TARGET } from './data.js';
import * as A from './art.js';
import { Sfx } from './sound.js';
import { W, initialLang } from './words.js';
import { Progress, jakartaDate } from './progress.js';

const WIDTH = 720, HEIGHT = 1280;
const CX = 360, CY = 790;

const L = {
  score: { x: 24, y: 40 },
  hearts: [612, 558, 504],
  sound: { x: 672, y: 38, r: 27 },
  lang: { x: 672, y: 100, r: 27 },
  chip: { x: 360, y: 98, w: 300, h: 40 },
  cust: { x: 146, y: 286, s: 0.7 },
  bubble: { x: 286, y: 132, w: 406, h: 182 },
  patience: { x: 48, y: 344, w: 624, h: 28 },
  meter: { x: 48, y: 394, w: 624, h: 54 },
  serve: { x: 170, y: 1112, w: 380, h: 116 },
  share: { x: 160, y: 852, w: 400, h: 88 },
};

export function createApp(lib, mode) {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(WIDTH * DPR);
  canvas.height = Math.round(HEIGHT * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  const app = {
    lib, mode: mode || 'play', isEdit: mode === 'edit',
    t: 0, manual: false, state: 'play', drag: false,
    pestle: { x: CX, y: CY, tx: CX, ty: CY, speed: 0, ang: -0.45 },
    sfx: new Sfx(),
    progress: new Progress(lib),
    save: null, lang: 'en',
    sim: new SambalSim({ hearts: 3 }),
    particles: [], floats: [], toast: null, feedback: null, mood: 'idle', moodT: 0, fly: null,
    hintT: 0, flash: 0, shake: 0, heartPulse: 0,
    scoreShown: 0, serveDown: false, shareDown: false, autoStart: 0,
    editor: { cobek: { x: CX, y: CY }, cust: { x: 152, y: 262 } },
    editDrag: null,
    booted: false,
  };

  // ------------------------------------------------------------ paste layer
  const paste = document.createElement('canvas');
  paste.width = COBEK_R * 2; paste.height = COBEK_R * 2;
  app.pasteCanvas = paste;
  app.pasteCtx = paste.getContext('2d');

  // ------------------------------------------------------------ helpers
  const lang = () => app.lang;
  const w = (k) => W(lang(), k);
  const recipeOf = (id) => RECIPES[id];
  const place = () => PLACES[app.sim.placeIdx % PLACES.length];
  const placeName = () => { const p = place(); return lang() === 'id' ? p.id : p.en; };
  const recipeName = (id) => { const r = RECIPES[id]; return lang() === 'id' ? r.id : r.en; };

  function inRect(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function inCircle(c, x, y, pad) { return Math.hypot(x - c.x, y - c.y) <= c.r + (pad || 0); }

  app.say = function (text, color, sub) {
    app.toast = { text, color: color || '#ffe14d', sub: sub || '', t: 1.7 };
  };

  // ------------------------------------------------------------ boot
  app.boot = async function () {
    if (app.booted) return;
    app.booted = true;
    await app.progress.load();
    app.save = app.progress.data;
    app.lang = app.save.lang || initialLang();
    app.sfx.setOn(!!app.save.sound);
    if (window.gameConfig && window.gameConfig.editor) {
      const e = window.gameConfig.editor;
      if (e.cobek) app.editor.cobek = { x: +e.cobek.x || CX, y: +e.cobek.y || CY };
      if (e.cust) app.editor.cust = { x: +e.cust.x || 152, y: +e.cust.y || 262 };
    }
    if (app.isEdit) {
      app.sim.startPlace(0, 0);
      app.syncOrderView();
      return;
    }
    app.save.plays = (app.save.plays || 0) + 1;
    app.startRun(app.save.bestPlace || 0, 0);
    app.progress.save();
  };

  app.startRun = function (placeIdx, lap) {
    app.sim.newRun(placeIdx, lap, undefined);
    app.scoreShown = app.sim.score;
    app.state = 'play';
    app.feedback = null; app.fly = null; app.mood = 'idle';
    app.startNext = null;
    app.syncOrderView();
  };

  function clearPaste() { app.pasteCtx.clearRect(0, 0, COBEK_R * 2, COBEK_R * 2); }

  app.syncOrderView = function () {
    clearPaste();
    app.particles.length = 0;
    app.floats.length = 0;
    app.feedback = null; app.fly = null; app.mood = 'idle'; app.moodT = 0;
    const o = app.sim.order;
    if (!o) return;
    if (!app.isEdit && app.save) {
      if (app.save.recipes.indexOf(o.recipeId) < 0) {
        app.save.recipes.push(o.recipeId);
        if (app.save.recipes.length > 1) app.say(w('newRecipe') + '! ' + recipeName(o.recipeId), '#7dfcff', recipeName(o.recipeId));
        app.progress.save();
      }
    }
  };

  // ------------------------------------------------------------ input
  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    const cx = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0].clientX)) || 0;
    const cy = (e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0].clientY)) || 0;
    return { x: (cx - r.left) * (WIDTH / r.width), y: (cy - r.top) * (HEIGHT / r.height) };
  }

  app.pointerDown = function (x, y) {
    app.sfx.resume();
    if (app.isEdit) { app.editDown(x, y); return; }
    if (app.state === 'over') {
      if (inRect(L.share, x, y)) { app.shareDown = true; app.share(); return; }
      app.restart(); return;
    }
    if (inCircle(L.sound, x, y)) { app.toggleSound(); return; }
    if (inCircle(L.lang, x, y)) { app.toggleLang(); return; }
    if (inRect(L.serve, x, y)) { app.serveDown = true; app.doServe(); return; }
    const c = app.editor.cobek;
    if (Math.hypot(x - c.x, y - c.y) < COBEK_R + 30) {
      app.drag = true;
      app.setTarget(x, y);
      app.pressPestle = true;
    }
  };
  app.pointerMove = function (x, y) {
    if (app.isEdit) { app.editMove(x, y); return; }
    if (app.drag) app.setTarget(x, y);
  };
  app.pointerUp = function () { app.drag = false; app.serveDown = false; app.shareDown = false; app.editDrag = null; };
  app.setTarget = function (x, y) {
    const c = app.editor.cobek;
    let dx = x - c.x, dy = y - c.y;
    const d = Math.hypot(dx, dy);
    const lim = COBEK_R - 14;
    if (d > lim) { dx = dx / d * lim; dy = dy / d * lim; }
    app.pestle.tx = c.x + dx; app.pestle.ty = c.y + dy;
  };

  app.toggleSound = function () {
    app.save.sound = !app.save.sound;
    app.sfx.setOn(!!app.save.sound);
    app.progress.save();
    if (app.save.sound) app.sfx.tick();
  };
  app.toggleLang = function () {
    app.lang = app.lang === 'id' ? 'en' : 'id';
    app.save.lang = app.lang;
    app.progress.save();
    app.sfx.tick();
  };

  // ------------------------------------------------------------ edit mode
  app.editDown = function (x, y) {
    const c = app.editor.cobek, cu = app.editor.cust;
    if (Math.hypot(x - c.x, y - c.y) < COBEK_R + 40) app.editDrag = 'cobek';
    else if (Math.hypot(x - cu.x, y - cu.y) < 150) app.editDrag = 'cust';
  };
  app.editMove = function (x, y) {
    if (!app.editDrag) return;
    const k = app.editDrag;
    app.editor[k] = { x: Math.round(x), y: Math.round(y) };
    if (app.editor.cust) app.editor.cust = { x: Math.min(320, app.editor.cust.x), y: Math.min(420, Math.max(140, app.editor.cust.y)) };
    const c = app.editor.cobek;
    if (c) { c.x = Math.min(520, Math.max(200, c.x)); c.y = Math.min(900, Math.max(650, c.y)); }
    if (window.gameConfig) window.gameConfig.editor = { cobek: app.editor.cobek, cust: app.editor.cust };
  };

  // ------------------------------------------------------------ serving
  app.doServe = function () {
    if (app.state !== 'play' || app.sim.phase !== 'order') return;
    const res = app.sim.serve();
    if (res) app.onServed(res);
  };

  app.onServed = function (res) {
    const c = app.editor.cobek;
    app.drag = false; app.pressPestle = false;
    app.feedback = { text: w(res.quality), color: res.quality === 'mantap' ? '#ffe14d' : res.quality === 'enak' ? '#8ef56b' : '#ff6a4a', t: 0.95, max: 0.95, points: res.points };
    app.mood = res.quality === 'mantap' ? 'fire' : res.quality === 'enak' ? 'happy' : 'sad';
    app.moodT = 0.95;
    // flying dollop from cobek to the customer
    app.fly = { x: c.x, y: c.y - 40, tx: app.editor.cust.x, ty: app.editor.cust.y + 20, t: 0, dur: 0.42, color: RECIPES[res.recipeId].paste };
    if (res.good) {
      app.sfx.serveOk(res.quality === 'mantap' ? 0.6 : 0.1);
      if (lib.haptics) lib.haptics.play(res.quality === 'mantap' ? 'success' : 'tap');
      app.floats.push({ text: '+' + res.points, x: 70, y: 90, t: 1.1, color: '#ffe14d' });
      if (res.quality === 'mantap') { app.flash = 0.3; app.burstSparks(c.x, c.y - 60, 14); }
      if (res.quality === 'mantap' && app.save) app.bumpDaily();
    } else {
      app.sfx.serveBad();
      app.sfx.heartLost();
      if (lib.haptics) lib.haptics.play('error');
      app.shake = 0.35; app.heartPulse = 0.6;
    }
  };

  app.bumpDaily = function () {
    const today = jakartaDate();
    const d = app.save.daily;
    if (d.date !== today) { d.date = today; d.count = 0; d.done = false; }
    if (!d.done) {
      d.count++;
      if (d.count >= DAILY_TARGET) {
        d.done = true;
        app.sim.score += 150;
        app.say(w('dailyDone'), '#8ef56b');
        app.sfx.placeClear();
      }
      app.progress.save();
    }
  };

  app.restart = function () {
    const n = app.startNext || { place: app.sim.placeIdx, lap: app.sim.lap };
    app.startRun(n.place, n.lap);
    app.sfx.tick();
  };

  // ------------------------------------------------------------ frame update
  app.tick = function (dt) {
    app.t += dt;
    app.sfx.update(dt, app.state === 'play');
    if (app.isEdit) { app.updateParticles(dt); return; }

    // pestle motion
    const p = app.pestle;
    if (app.drag) {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const k = Math.min(1, dt * 24);
      const nx = p.x + dx * k, ny = p.y + dy * k;
      const moved = Math.hypot(nx - p.x, ny - p.y);
      p.speed = p.speed * 0.4 + (moved / Math.max(dt, 0.001)) * 0.6;
      if (moved > 0.01) p.ang = -0.45 + Math.max(-0.4, Math.min(0.4, -dx * 0.004));
      p.x = nx; p.y = ny;
    } else {
      p.speed = 0;
    }

    if (app.state === 'play') {
      const c = app.editor.cobek;
      const evs = app.sim.update(dt, { x: p.x - c.x, y: p.y - c.y, r: 58, speed: p.speed, active: app.drag });
      for (let i = 0; i < evs.length; i++) app.onSimEvent(evs[i]);
    }

    app.updateParticles(dt);
    app.scoreShown += (app.sim.score - app.scoreShown) * Math.min(1, dt * 8);
    if (Math.abs(app.sim.score - app.scoreShown) < 0.6) app.scoreShown = app.sim.score;

    if (app.toast) { app.toast.t -= dt; if (app.toast.t <= 0) app.toast = null; }
    if (app.feedback) { app.feedback.t -= dt; if (app.feedback.t <= 0) app.feedback = null; }
    if (app.moodT > 0) app.moodT -= dt;
    if (app.flash > 0) app.flash -= dt;
    if (app.shake > 0) app.shake -= dt;
    if (app.heartPulse > 0) app.heartPulse -= dt;
    if (app.fly) { app.fly.t += dt; if (app.fly.t >= app.fly.dur) app.fly = null; }
    app.hintT += dt;
    for (let i = app.floats.length - 1; i >= 0; i--) {
      const f = app.floats[i]; f.t -= dt; f.y -= dt * 46; if (f.t <= 0) app.floats.splice(i, 1);
    }
    if (app.moodT <= 0 && (app.sim.phase === 'order') && app.mood !== 'idle') app.mood = 'idle';
  };

  app.onSimEvent = function (e) {
    const o = app.sim.order;
    if (e.type === 'grind') {
      const pasteCol = RECIPES[o.recipeId].paste;
      const info = ING[e.kind];
      app.stampPaste(e.x, e.y, 11 + Math.min(14, e.power * 90), pasteCol, 0.28);
      if (Math.random() < 0.35) {
        app.particles.push({ x: CX + e.x + (Math.random() - 0.5) * 20, y: CY + e.y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 180, g: 620, r: 3 + Math.random() * 5, col: info.juice, life: 0.5, max: 0.5, kind: Math.random() < 0.3 ? 'seed' : 'juice' });
      }
      app.sfx.chop(e.power * 2.2);
    } else if (e.type === 'mash') {
      const pasteCol = RECIPES[o.recipeId].paste;
      app.stampPaste(e.x, e.y, 34, pasteCol, 0.5);
      for (let i = 0; i < 5; i++) {
        app.particles.push({ x: CX + e.x, y: CY + e.y, vx: (Math.random() - 0.5) * 300, vy: -60 - Math.random() * 220, g: 620, r: 3 + Math.random() * 5, col: ING[e.kind].juice, life: 0.55, max: 0.55, kind: 'juice' });
      }
      app.sfx.mash();
      if (lib.haptics) lib.haptics.play('tick');
    } else if (e.type === 'drop') {
      app.say(w('drop'), '#ffb347', recipeName(o.recipeId));
      app.sfx.drop();
      if (lib.haptics) lib.haptics.play('tap');
    } else if (e.type === 'served') {
      app.onServed(e.result);
    } else if (e.type === 'order') {
      app.syncOrderView();
    } else if (e.type === 'placeclear') {
      app.sfx.placeClear();
      app.updateBestPlace();
    } else if (e.type === 'nextplace') {
      app.sim.nextPlace();
      app.scoreShown = app.sim.score;
      app.syncOrderView();
      app.progress.save();
    } else if (e.type === 'over') {
      app.onGameOver();
    }
  };

  app.updateBestPlace = function () {
    if (!app.save) return;
    const s = app.sim;
    if (s.placeIdx + 1 > (app.save.bestPlace || 0)) app.save.bestPlace = s.placeIdx + 1;
    if (s.score > (app.save.best || 0)) app.save.best = s.score;
    app.save.served = (app.save.served || 0) + 0;
    app.progress.save();
  };

  app.onGameOver = function () {
    app.state = 'over';
    const s = app.sim;
    app.startNext = { place: s.placeIdx, lap: s.lap };
    if (app.save) {
      if (s.score > (app.save.best || 0)) app.save.best = s.score;
      app.save.served = (app.save.served || 0) + s.served;
      app.save.bestPlace = Math.max(app.save.bestPlace || 0, s.placeIdx);
      app.progress.save();
    }
    try {
      if (lib.addPlayerScoreToLeaderboard) Promise.resolve(lib.addPlayerScoreToLeaderboard(s.score)).catch(() => {});
    } catch (e) {}
  };

  function clampPestleToCobek() {
    const c = app.editor.cobek;
    app.pestle.x = c.x; app.pestle.y = c.y; app.pestle.tx = c.x; app.pestle.ty = c.y;
    if (!app.drag) { app.pestle.x = c.x; app.pestle.y = c.y; }
  }

  app.stampPaste = function (x, y, r, color, alpha) {
    const g = app.pasteCtx;
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath(); g.arc(x + COBEK_R, y + COBEK_R, r, 0, 6.3); g.fill();
    g.globalAlpha = 1;
  };

  app.burstSparks = function (x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = 120 + Math.random() * 280;
      app.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, g: 320, r: 4 + Math.random() * 5, col: ['#ffe14d', '#ff9a3d', '#fff'][i % 3], life: 0.7, max: 0.7, kind: 'spark' });
    }
  };

  app.updateParticles = function (dt) {
    for (let i = app.particles.length - 1; i >= 0; i--) {
      const p = app.particles[i];
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.exp(-1.6 * dt);
      p.life -= dt;
      if (p.life <= 0) app.particles.splice(i, 1);
    }
  };

  // ------------------------------------------------------------ sharing
  app.makeSharePicture = function () {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 1080;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 1080);
    grd.addColorStop(0, '#ff9a3d'); grd.addColorStop(0.55, '#d8391f'); grd.addColorStop(1, '#3a120c');
    g.fillStyle = grd; g.fillRect(0, 0, 720, 1080);
    // steam / sparks
    g.fillStyle = 'rgba(255,220,90,0.25)';
    for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 137) % 720, (i * 89) % 900, 8 + (i % 4) * 5, 0, 6.3); g.fill(); }
    A.txt(g, 'SAMBAL SMASH!', 360, 86, 72, '#ffe14d', { lw: 18 });
    const s = app.sim;
    A.drawCobek(g, 360, 560, 168);
    g.save();
    g.beginPath(); g.arc(360, 560, 166, 0, 6.3); g.clip();
    g.fillStyle = RECIPES[s.order ? s.order.recipeId : 'bawang'].paste;
    g.globalAlpha = 0.6;
    g.beginPath(); g.arc(360, 570, 120, 0, 6.3); g.fill();
    g.beginPath(); g.arc(300, 500, 70, 0, 6.3); g.fill();
    g.globalAlpha = 1;
    g.restore();
    A.drawChunk(g, 'cabai', 560, 420, 34, 1, 0.4, { x: 0, y: 1 }, app.t);
    A.drawChunk(g, 'cabai', 176, 760, 30, 1, -0.5, { x: 0, y: 1 }, app.t);
    A.drawChunk(g, 'bawangPutih', 600, 760, 26, 1, 0.2, { x: 0, y: 1 }, app.t);
    A.drawPestle(g, 360, 560, -0.45, false);
    A.txt(g, s.score.toLocaleString('en-US') + ' ' + w('pedas'), 360, 828, 60, '#ffffff', { lw: 14 });
    const p = place();
    A.txt(g, (lang() === 'id' ? p.id : p.en).toUpperCase() + (s.lap ? ' ' + w('lap') + ' ' + (s.lap + 1) : ''), 360, 900, 34, '#ffe14d', { lw: 9 });
    A.txt(g, recipeName(s.order ? s.order.recipeId : 'bawang'), 360, 952, 28, '#ffffff', { lw: 8 });
    return c;
  };

  app.share = function () {
    const c = app.makeSharePicture();
    try {
      if (lib.share) {
        Promise.resolve(lib.share({
          image: c,
          title: 'Sambal Smash! — ' + app.sim.score.toLocaleString('en-US') + ' ' + w('pedas'),
          description: w('shareSub') + ' ' + app.sim.score + ' ' + w('pedas') + '!',
          text: 'Sambal Smash!',
        })).catch(() => {});
      }
    } catch (e) {}
  };

  // ============================================================ RENDER
  app.render = function (t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    if (app.shake > 0) {
      const k = app.shake * 18;
      ctx.translate(Math.sin(t * 90) * k, Math.cos(t * 77) * k * 0.6);
    }
    if (app.isEdit) app.renderEdit(t);
    else if (app.state === 'over') app.renderOver(t);
    else app.renderPlay(t);
    ctx.restore();
  };

  app.renderPlay = function (t) {
    const sim = app.sim, o = sim.order;
    const c = app.editor.cobek;
    A.drawBackground(ctx, place().bg, t);

    if (o) {
      // cobek and its contents
      A.drawCobek(ctx, c.x, c.y, COBEK_R);
      ctx.save();
      ctx.beginPath(); ctx.arc(c.x, c.y, COBEK_R - 3, 0, 6.3); ctx.clip();
      ctx.drawImage(app.pasteCanvas, c.x - COBEK_R, c.y - COBEK_R);
      ctx.restore();
      const p = app.pestle;
      for (let i = 0; i < sim.chunks.length; i++) {
        const ch = sim.chunks[i];
        const dx = (p.x - c.x) - ch.x, dy = (p.y - c.y) - ch.y;
        const d = Math.hypot(dx, dy) || 1;
        A.drawChunk(ctx, ch.kind, c.x + ch.x, c.y + ch.y, sim.chunkR(ch), ch.m, ch.wob + (ch.x + ch.y) * 0.004, { x: dx / d, y: dy / d }, t);
      }
      if (app.drag) {
        ctx.strokeStyle = 'rgba(255,240,180,0.22)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(c.x, c.y, 60 + Math.sin(t * 12) * 6, 0, 6.3); ctx.stroke();
      }
    }
    // particles
    for (let i = 0; i < app.particles.length; i++) {
      const pt = app.particles[i];
      const a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      if (pt.kind === 'spark') { ctx.fillStyle = pt.col; A.roundRect(ctx, pt.x - pt.r / 2, pt.y - pt.r / 2, pt.r, pt.r, pt.r / 3); ctx.fill(); }
      else if (pt.kind === 'seed') A.drawSeed(ctx, pt.x, pt.y, pt.r * 0.8, pt.col);
      else { ctx.fillStyle = pt.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // pestle
    if (app.state === 'play' && sim.phase === 'order') {
      const p = app.pestle;
      A.drawPestle(ctx, p.x, p.y, p.ang, app.drag);
    } else if (app.state === 'play') {
      A.drawPestle(ctx, c.x + 60, c.y + 120, -0.5, false);
    }
    // flying dollop
    if (app.fly) {
      const f = app.fly, k = Math.min(1, f.t / f.dur);
      const fx = f.x + (f.tx - f.x) * k, fy = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 150;
      ctx.fillStyle = f.color; ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(fx, fy, 22 - k * 8, 0, 6.3); ctx.fill(); ctx.stroke();
    }

    app.drawHud(t);
    app.drawCustomerPanel(t);
    if (o) { app.drawPatience(t); app.drawMeter(t); }
    if (app.state === 'play') app.drawServeButton(t);
    app.drawHints(t);
    app.drawFloats();

    if (sim.phase === 'placeclear') app.drawPlaceClear(t);
    if (app.feedback) app.drawFeedback(t);
    if (app.toast) app.drawToast(t);
  };

  // ------------------------------------------------------------ HUD
  app.drawHud = function (t) {
    const sim = app.sim;
    // score
    A.txt(ctx, Math.round(app.scoreShown).toLocaleString('en-US'), L.score.x, L.score.y + 24, 56, '#ffe14d', { align: 'left', lw: 12 });
    A.txt(ctx, w('pedas'), L.score.x + 4, L.score.y + 70, 24, '#ffffff', { align: 'left', lw: 8 });
    // combo
    if (sim.combo >= 2) {
      const beat = 1 + Math.sin(t * 10) * 0.05;
      ctx.save(); ctx.translate(24, 138); ctx.scale(beat, beat);
      A.roundRect(ctx, 0, -20, 124, 40, 20); ctx.fillStyle = '#ff7a1f'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5; ctx.stroke();
      A.txt(ctx, w('combo') + ' x' + sim.combo, 62, 1, 22, '#fff', { lw: 6 });
      ctx.restore();
    }
    // hearts
    for (let i = 0; i < sim.heartsMax; i++) {
      const full = i < sim.hearts;
      const rr = 21 + (app.heartPulse > 0 && i === sim.hearts ? Math.sin(t * 30) * 4 * app.heartPulse : 0);
      A.drawChiliHeart(ctx, L.hearts[i] || (504 - i * 54), 40, rr, full);
    }
    // place chip
    const chip = L.chip;
    A.roundRect(ctx, chip.x - chip.w / 2, chip.y - chip.h / 2, chip.w, chip.h, 20);
    ctx.fillStyle = 'rgba(35,16,10,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,220,120,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    const p = place();
    const label = (lang() === 'id' ? p.id : p.en).toUpperCase() + '  ' + (sim.orderIdx + 1) + '/5' + (sim.lap ? '  ' + w('lap') + (sim.lap + 1) : '');
    A.txt(ctx, label, chip.x, chip.y + 1, 22, '#ffe9a8', { lw: 6, stroke: false });
    // sound + language toggles
    for (const [key, cc] of [['sound', L.sound], ['lang', L.lang]]) {
      ctx.beginPath(); ctx.arc(cc.x, cc.y, cc.r, 0, 6.3);
      ctx.fillStyle = 'rgba(35,16,10,0.62)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,120,0.5)'; ctx.lineWidth = 3; ctx.stroke();
      if (key === 'sound') {
        ctx.fillStyle = app.save && app.save.sound ? '#ffe14d' : '#8a7a6a';
        ctx.beginPath(); ctx.moveTo(cc.x - 13, cc.y - 5); ctx.lineTo(cc.x - 5, cc.y - 5); ctx.lineTo(cc.x + 5, cc.y - 14); ctx.lineTo(cc.x + 5, cc.y + 14); ctx.lineTo(cc.x - 5, cc.y + 5); ctx.lineTo(cc.x - 13, cc.y + 5); ctx.closePath(); ctx.fill();
        if (app.save && app.save.sound) {
          ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(cc.x + 6, cc.y, 10, -0.8, 0.8); ctx.stroke();
        } else {
          ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cc.x + 8, cc.y - 8); ctx.lineTo(cc.x + 20, cc.y + 8); ctx.stroke();
        }
      } else {
        A.txt(ctx, app.lang === 'id' ? 'ID' : 'EN', cc.x, cc.y + 1, 22, '#ffffff', { lw: 5, stroke: false });
      }
    }
  };

  app.drawCustomerPanel = function (t) {
    const o = app.sim.order;
    if (!o) return;
    const cu = app.editor.cust;
    A.drawCustomer(ctx, o.cust, cu.x, cu.y, L.cust.s, app.mood, t);
    // order bubble
    const b = L.bubble;
    A.roundRect(ctx, b.x, b.y, b.w, b.h, 26);
    ctx.fillStyle = 'rgba(255,250,235,0.94)'; ctx.fill();
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 4, b.y + 92); ctx.lineTo(b.x - 20, b.y + 112); ctx.lineTo(b.x + 4, b.y + 122); ctx.closePath();
    ctx.fillStyle = 'rgba(255,250,235,0.94)'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6; ctx.stroke();
    // boss ribbon or recipe name
    if (o.boss) {
      A.roundRect(ctx, b.x + 14, b.y + b.h - 52, 182, 38, 16); ctx.fillStyle = '#ffb41f'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5; ctx.stroke();
      A.txt(ctx, w('boss'), b.x + 105, b.y + b.h - 32, 19, '#3a1a08', { stroke: false });
    }
    A.txt(ctx, recipeName(o.recipeId), b.x + b.w - 20, b.y + 28, 26, '#3a1a08', { align: 'right', stroke: false });
    // ingredient icons
    const parts = o.recipe.parts;
    const compact = [];
    for (let i = 0; i < parts.length; i++) {
      const n = o.boss ? Math.max(1, Math.round(parts[i][1] * 1.7)) : parts[i][1];
      compact.push({ kind: parts[i][0], n });
    }
    const total = compact.reduce((s, x) => s + x.n, 0);
    let shown = 0;
    const ix0 = b.x + 34, iy = b.y + 86;
    for (let i = 0; i < compact.length && shown < 8; i++) {
      const cnt = Math.min(compact[i].n, 8 - shown);
      for (let k = 0; k < cnt; k++) {
        const x = ix0 + (shown % 4) * 54 + Math.floor(shown / 4) * 22, y = iy + Math.floor(shown / 4) * 46;
        A.drawIngIcon(ctx, compact[i].kind, x, y, 20);
        shown++;
      }
    }
    // texture target tag
    const tagW = 150, tx = b.x + b.w - tagW - 14, ty = b.y + b.h - 52;
    A.roundRect(ctx, tx, ty, tagW, 38, 14);
    ctx.fillStyle = o.tex === 'kasar' ? '#e8a23a' : o.tex === 'sedang' ? '#4fc15a' : '#3fa7e0'; ctx.fill();
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5; ctx.stroke();
    A.txt(ctx, w(o.tex), tx + tagW / 2, ty + 20, 22, '#fff', { lw: 6 });
    A.txt(ctx, '?', tx - 22, ty + 19, 30, '#b9421f', { lw: 6 });
  };

  app.drawPatience = function (t) {
    const o = app.sim.order, r = L.patience;
    const k = Math.max(0, Math.min(1, app.sim.patience / app.sim.patienceMax));
    A.roundRect(ctx, r.x, r.y, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(30,14,8,0.75)'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 4; ctx.stroke();
    const col = k > 0.5 ? '#5fd35a' : k > 0.25 ? '#f2b134' : '#e8482f';
    if (k > 0.02) {
      A.roundRect(ctx, r.x + 4, r.y + 4, Math.max(r.h - 8, (r.w - 8) * k), r.h - 8, (r.h - 8) / 2);
      ctx.fillStyle = col; ctx.fill();
    }
    if (k < 0.25) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 16);
      A.roundRect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 5; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // little clock
    ctx.beginPath(); ctx.arc(r.x + 4, r.y + r.h / 2, 19, 0, 6.3); ctx.fillStyle = '#fdf6e6'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r.x + 4, r.y + r.h / 2 - 10); ctx.lineTo(r.x + 4, r.y + r.h / 2); ctx.lineTo(r.x + 13, r.y + r.h / 2 + 4); ctx.stroke();
  };

  app.drawMeter = function (t) {
    const m = L.meter, o = app.sim.order;
    const g = app.sim.meter();
    A.roundRect(ctx, m.x, m.y, m.w, m.h, 16);
    ctx.fillStyle = 'rgba(24,12,8,0.82)'; ctx.fill();
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 5; ctx.stroke();
    // target band
    const bx0 = m.x + 4 + (m.w - 8) * o.band[0], bx1 = m.x + 4 + (m.w - 8) * o.band[1];
    const inBand = g >= o.band[0] && g <= o.band[1];
    A.roundRect(ctx, bx0, m.y + 4, Math.max(10, bx1 - bx0), m.h - 8, 12);
    ctx.fillStyle = inBand ? '#7dfc5a' : 'rgba(90,215,90,0.55)'; ctx.fill();
    ctx.strokeStyle = inBand ? '#ffffff' : 'rgba(255,255,255,0.45)'; ctx.lineWidth = inBand ? 4 : 2; ctx.stroke();
    // fill up to needle
    const nx = m.x + 4 + (m.w - 8) * g;
    ctx.save();
    A.roundRect(ctx, m.x + 4, m.y + 4, m.w - 8, m.h - 8, 12); ctx.clip();
    ctx.fillStyle = 'rgba(255,120,60,0.55)';
    ctx.fillRect(m.x + 4, m.y + 4, Math.max(0, nx - m.x - 4), m.h - 8);
    ctx.restore();
    // needle
    const over = g > o.band[1];
    ctx.fillStyle = over ? '#ff4a2a' : '#ffffff';
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(nx, m.y - 10); ctx.lineTo(nx + 12, m.y + 4); ctx.lineTo(nx - 12, m.y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(nx - 3, m.y, 6, m.h);
    // text
    A.txt(ctx, w('texture') + ': ' + w(o.tex), m.x + 14, m.y + m.h / 2 + 1, 21, '#fff', { align: 'left', lw: 6 });
    if (over) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 18);
      A.txt(ctx, w('over'), m.x + m.w - 14, m.y + m.h / 2 + 1, 22, '#ff6a4a', { align: 'right', lw: 6 });
      ctx.globalAlpha = 1;
    }
  };

  app.drawServeButton = function (t) {
    const b = L.serve, o = app.sim.order;
    const canServe = app.sim.phase === 'order';
    const inBand = o && app.sim.inBand();
    const press = app.serveDown ? 0.96 : 1;
    const pulse = inBand && canServe ? 1 + Math.sin(t * 12) * 0.035 : 1;
    const scale = press * pulse;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
    A.roundRect(ctx, b.x, b.y, b.w, b.h, b.h / 2);
    const grd = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (inBand) { grd.addColorStop(0, '#ffe45c'); grd.addColorStop(1, '#f2a01e'); }
    else { grd.addColorStop(0, '#ff6a3a'); grd.addColorStop(1, '#c9221c'); }
    ctx.fillStyle = grd; ctx.fill();
    ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    A.roundRect(ctx, b.x + 26, b.y + 12, b.w - 52, 24, 12); ctx.fill();
    A.txt(ctx, w('serve'), cx + 16, cy + 3, 56, inBand ? '#3a1a08' : '#ffffff', { lw: 12, stroke: inBand ? '#fff6c8' : '#2a140d' });
    // little bowl icon
    ctx.fillStyle = inBand ? '#3a1a08' : '#ffe14d';
    ctx.beginPath(); ctx.arc(b.x + 62, cy + 4, 22, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  app.drawFeedback = function (t) {
    const f = app.feedback;
    const k = 1 - f.t / f.max;
    const sc = k < 0.18 ? 0.6 + (k / 0.18) * 0.5 : 1.1 - Math.min(0.12, (k - 0.18) * 0.5);
    ctx.save();
    ctx.translate(360, 556); ctx.scale(sc, sc);
    A.txt(ctx, f.text, 0, 0, 74, f.color, { lw: 18 });
    ctx.restore();
  };

  app.drawFloats = function () {
    for (let i = 0; i < app.floats.length; i++) {
      const f = app.floats[i];
      ctx.globalAlpha = Math.min(1, f.t * 2);
      A.txt(ctx, f.text, f.x, f.y, 40, f.color, { align: 'left', lw: 10 });
      ctx.globalAlpha = 1;
    }
  };

  app.drawHints = function (t) {
    if (!app.save || app.save.served > 0 || app.isEdit) return;
    if (app.sim.phase !== 'order' || app.state !== 'play') return;
    if (app.sim.time > 14) return;
    const c = app.editor.cobek;
    const a = 0.55 + 0.35 * Math.sin(t * 5);
    ctx.globalAlpha = a;
    // circular swipe cue on the cobek
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x, c.y, 90, -0.4 + Math.sin(t * 2) * 0.5, 1.5 + Math.sin(t * 2) * 0.5); ctx.stroke();
    A.txt(ctx, w('drag'), c.x, c.y - 278, 36, '#fff3c4', { lw: 10 });
    ctx.globalAlpha = 1;
  };

  app.drawToast = function (t) {
    const k = app.toast;
    const a = Math.min(1, k.t / 0.3);
    ctx.globalAlpha = a;
    const y = 500;
    ctx.font = '900 36px ' + A.FONT;
    const wtxt = ctx.measureText(k.text).width + 60;
    A.roundRect(ctx, 360 - wtxt / 2, y - 34, wtxt, 68, 34);
    ctx.fillStyle = 'rgba(30,14,8,0.86)'; ctx.fill();
    ctx.strokeStyle = k.color; ctx.lineWidth = 4; ctx.stroke();
    A.txt(ctx, k.text, 360, y + 2, 32, k.color, { lw: 2, stroke: false });
    ctx.globalAlpha = 1;
  };

  app.drawPlaceClear = function (t) {
    const a = Math.min(1, app.sim.timer / 0.4);
    ctx.globalAlpha = 0.55 * a;
    ctx.fillStyle = '#1a0a06'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = a;
    const nextP = PLACES[(app.sim.placeIdx + 1) % PLACES.length];
    const nextLap = app.sim.placeIdx + 1 >= PLACES.length ? app.sim.lap + 1 : app.sim.lap;
    A.txt(ctx, placeName().toUpperCase(), 360, 520, 46, '#ffe14d', { lw: 12 });
    A.txt(ctx, w('opened'), 360, 600, 70, '#ffffff', { lw: 16 });
    const nn = (lang() === 'id' ? nextP.id : nextP.en).toUpperCase();
    A.txt(ctx, '→ ' + nn + (nextLap ? ' ' + w('lap') + ' ' + (nextLap + 1) : ''), 360, 690, 32, '#9ff2ff', { lw: 9 });
    ctx.globalAlpha = 1;
  };

  // ------------------------------------------------------------ game over
  app.renderOver = function (t) {
    const sim = app.sim;
    A.drawBackground(ctx, 'tenda', t);
    ctx.fillStyle = 'rgba(20,8,5,0.72)'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    A.txt(ctx, w('warungClosed'), 360, 160, 62, '#ff6a4a', { lw: 16 });
    // score card
    A.roundRect(ctx, 70, 232, 580, 330, 36);
    ctx.fillStyle = 'rgba(255,250,235,0.96)'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 8; ctx.stroke();
    A.txt(ctx, w('score'), 360, 284, 28, '#8a5a3a', { stroke: false });
    A.txt(ctx, sim.score.toLocaleString('en-US'), 360, 360, 88, '#c9221c', { lw: 16, stroke: '#2a140d' });
    A.txt(ctx, w('best') + ': ' + Math.max(sim.score, (app.save && app.save.best) || 0).toLocaleString('en-US'), 360, 440, 32, '#3a1a08', { stroke: false });
    A.txt(ctx, w('served') + ': ' + sim.served + '   ' + w('place') + ': ' + (lang() === 'id' ? place().id : place().en), 360, 496, 24, '#6a4a2a', { stroke: false });
    // daily order row
    const d = app.save ? app.save.daily : { count: 0, done: false };
    const today = jakartaDate();
    const cnt = d.date === today ? d.count : 0;
    const done = d.date === today && d.done;
    A.txt(ctx, w('daily') + ': ' + (done ? w('dailyDone') : Math.min(DAILY_TARGET, cnt) + '/' + DAILY_TARGET + ' ' + w('dailyAsk')), 360, 542, 22, done ? '#2f9a3a' : '#8a5a3a', { stroke: false });
    // the sambal customer reaction
    const o = sim.order;
    if (o) A.drawCustomer(ctx, o.cust, 180, 720, 0.62, 'sad', t);
    A.drawCobek(ctx, 470, 700, 96);
    ctx.save(); ctx.beginPath(); ctx.arc(470, 700, 94, 0, 6.3); ctx.clip();
    ctx.fillStyle = RECIPES[o ? o.recipeId : 'bawang'].paste; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(470, 706, 70, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
    // share button
    const s = L.share;
    A.roundRect(ctx, s.x, s.y, s.w, s.h, s.h / 2);
    ctx.fillStyle = app.shareDown ? '#2f9a3a' : '#3fb54f'; ctx.fill(); ctx.strokeStyle = '#2a140d'; ctx.lineWidth = 6; ctx.stroke();
    A.txt(ctx, w('share'), s.x + s.w / 2, s.y + s.h / 2 + 2, 38, '#fff', { lw: 9 });
    // tap to restart
    const a = 0.6 + 0.4 * Math.sin(t * 5);
    ctx.globalAlpha = a;
    A.txt(ctx, w('again'), 360, 1040, 40, '#ffe14d', { lw: 10 });
    ctx.globalAlpha = 1;
    A.txt(ctx, w('startAt') + ': ' + (lang() === 'id' ? place().id : place().en), 360, 1100, 26, '#ffffff', { lw: 7 });
  };

  // ------------------------------------------------------------ edit mode
  app.renderEdit = function (t) {
    A.drawBackground(ctx, 'tenda', t);
    const c = app.editor.cobek, cu = app.editor.cust;
    A.drawCobek(ctx, c.x, c.y, COBEK_R);
    const o = app.sim.order;
    if (o) {
      ctx.save(); ctx.beginPath(); ctx.arc(c.x, c.y, COBEK_R - 3, 0, 6.3); ctx.clip();
      ctx.fillStyle = RECIPES[o.recipeId].paste; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.arc(c.x - 30, c.y - 20, 120, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
      ctx.restore();
      for (let i = 0; i < app.sim.chunks.length; i++) {
        const ch = app.sim.chunks[i];
        A.drawChunk(ctx, ch.kind, c.x + ch.x, c.y + ch.y, app.sim.chunkR(ch), 1, ch.wob, { x: 0, y: 1 }, t);
      }
    }
    A.drawPestle(ctx, c.x + 40, c.y + 90, -0.5, false);
    if (o) A.drawCustomer(ctx, o.cust, cu.x, cu.y, L.cust.s, 'idle', t);
    // dashed handles
    ctx.setLineDash([12, 10]); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, COBEK_R + 30, 0, 6.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(cu.x, cu.y, 130, 0, 6.3); ctx.stroke();
    ctx.setLineDash([]);
    A.roundRect(ctx, 40, 1120, 640, 120, 24);
    ctx.fillStyle = 'rgba(20,10,6,0.82)'; ctx.fill(); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3; ctx.stroke();
    A.txt(ctx, w('edit'), 360, 1180, 22, '#ffe14d', { lw: 3, stroke: false });
  };

  return app;
}
