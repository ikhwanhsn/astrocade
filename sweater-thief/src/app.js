import { W, H, ensureConfig, registerParameters } from './config.js';
import { SWEATERS } from './sweaters.js';
import { Sound } from './audio.js';
import { Play } from './play.js';
import { Editor } from './editor.js';
import * as screens from './screens.js';
import { button } from './draw.js';
import { TRICKS, FIRST_TRICKS, lineup } from './tricks.js';

const SPRITES = { bg: 720, giant: 1120, sheep: 256, goldsheep: 256, moth: 220, hedgehog: 220, mouse: 300 };
const TRICK_WIDTH = { giant_sheep: 480 };

// Sprites are shrunk once at load so the game loop never resamples big files.
function loadImage(lib, id, width) {
  return new Promise((resolve) => {
    const asset = lib.getAsset(id);
    if (!asset) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = Math.round((width * img.naturalHeight) / img.naturalWidth);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    img.onerror = () => resolve(null);
    img.src = asset.url;
  });
}

export class App {
  constructor(lib, mode) {
    this.lib = lib;
    this.config = ensureConfig(window.gameConfig ?? (window.gameConfig = {}));
    registerParameters(lib);
    this.images = {};
    this.time = 0;
    this.screen = 'loading';
    this.save = { best: 0, unlocked: [0], wear: 0, muted: false, taught: false, flock: {}, tricks: FIRST_TRICKS };
    this.restored = false;
    this.unsaved = false;
    this.board = null;
    this.leaderboardFrom = 'title';
    this.flockFrom = 'title';
    this.presses = new Map();
    this.pointer = null;
    this.events = new AbortController();

    this.canvas = document.createElement('canvas');
    const scale = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = W * scale;
    this.canvas.height = H * scale;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(scale, scale);
    document.body.appendChild(this.canvas);

    if (mode === 'edit') this.editor = new Editor(this);
    else this.sound = new Sound(lib);
    this.listen();
    this.last = performance.now();
    this.frame = requestAnimationFrame((t) => this.loop(t));
    this.start();
  }

  async start() {
    for (const { kind } of TRICKS) loadImage(this.lib, kind, TRICK_WIDTH[kind] ?? 300).then((img) => { this.images[kind] = img; });
    const load = Object.entries(SPRITES).map(async ([id, width]) => { this.images[id] = await loadImage(this.lib, id, width); });
    if (!this.editor) load.push(Promise.race([this.restore(), new Promise((done) => setTimeout(done, 2500))]));
    await Promise.all(load);
    if (this.screen === 'loading') this.screen = this.editor ? 'edit' : 'title';
  }

  // Nothing is saved until the old progress has been read, so a slow or failed
  // load can never overwrite it.
  async restore(tries = 1) {
    try {
      const reply = await this.lib.getUserGameState();
      if (reply?.success === false) throw new Error('no answer');
      this.merge(reply?.state);
      this.restored = true;
      if (this.unsaved) this.persist();
    } catch (error) {
      this.lib.log(`Could not load progress: ${error.message}`);
      if (tries < 5) setTimeout(() => this.restore(tries + 1), 3000);
    }
  }

  merge(state) {
    if (state) {
      const unlocked = (state.unlocked ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < SWEATERS.length);
      this.save = {
        best: Math.max(this.save.best, Number(state.best) || 0),
        unlocked: [...new Set([...this.save.unlocked, ...unlocked])],
        wear: unlocked.includes(state.wear) ? state.wear : 0,
        muted: this.unsaved ? this.save.muted : !!state.muted,
        taught: this.save.taught || !!state.taught,
        flock: Object.fromEntries(TRICKS.map(({ kind }) => [kind, (Number(state.flock?.[kind]) || 0) + (this.save.flock[kind] ?? 0)]).filter(([, n]) => n > 0)),
        tricks: Math.min(TRICKS.length, Math.max(this.save.tricks, Number(state.tricks) || 0)),
      };
      this.sound.muted = this.save.muted;
    }
  }

  persist() {
    if (!this.restored) {
      this.unsaved = true;
      return;
    }
    this.lib.saveUserGameState({ ...this.save }).catch((error) => this.lib.log(`Could not save progress: ${error.message}`));
  }

  show(screen) {
    this.screen = screen;
  }

  tonight() {
    return lineup(this.save.tricks, this.save.flock);
  }

  // Counts a caught trick sheep. True the first time a kind is ever caught.
  meet(kind) {
    const fresh = !this.save.flock[kind];
    this.save.flock[kind] = (this.save.flock[kind] ?? 0) + 1;
    if (fresh) this.persist();
    return fresh;
  }

  play() {
    this.run = new Play(this);
    this.screen = 'play';
  }

  toggleSound() {
    this.save.muted = !this.save.muted;
    this.sound.setMuted(this.save.muted);
    this.persist();
  }

  wear(index) {
    this.save.wear = index;
    this.persist();
  }

  unlock(index) {
    if (this.save.unlocked.includes(index)) return;
    this.save.unlocked.push(index);
    this.persist();
  }

  markTaught() {
    if (this.save.taught) return;
    this.save.taught = true;
    this.persist();
  }

  finish(score) {
    const best = score > this.save.best;
    if (best) this.save.best = score;
    if (score > 0 && this.save.tricks < TRICKS.length) this.save.tricks++;
    this.persist();
    if (score > 0) {
      this.submitted = this.lib.addPlayerScoreToLeaderboard(score, 10).catch((error) => this.lib.log(`Score not submitted: ${error.message}`));
    }
    return best;
  }

  showFlock(from) {
    this.flockFrom = from;
    this.screen = 'flock';
  }

  async showLeaderboard(from) {
    this.leaderboardFrom = from;
    this.board = 'loading';
    this.screen = 'leaderboard';
    try {
      await this.submitted;
      this.board = (await this.lib.getTopNEntriesFromLeaderboard(10)).entries ?? [];
    } catch (error) {
      this.board = null;
      this.lib.log(`Leaderboard unavailable: ${error.message}`);
    }
  }

  buttons() {
    if (this.screen === 'edit') return this.editor.buttons();
    if (this.screen === 'play') return [screens.soundButton(this)];
    return screens[this.screen]?.buttons(this) ?? [];
  }

  scene() {
    if (this.screen === 'edit') return this.editor;
    return this.screen === 'play' ? this.run : null;
  }

  listen() {
    const at = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };
    const hit = (p) => this.buttons().findIndex((b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);
    const on = (target, type, handler) => target.addEventListener(type, handler, { signal: this.events.signal });

    // Buttons track their own finger, so a tap counts even while another finger
    // is still down from drawing.
    on(this.canvas, 'pointerdown', (e) => {
      e.preventDefault();
      const p = at(e);
      const index = hit(p);
      const drawing = this.screen === 'play' && this.run.finger;
      if (index >= 0) this.presses.set(e.pointerId, { index, screen: this.screen });
      else if (this.pointer === null || !drawing) {
        this.pointer = e.pointerId;
        this.scene()?.down(p);
      } else return;
      this.canvas.setPointerCapture(e.pointerId);
    });
    on(this.canvas, 'pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      const trail = e.getCoalescedEvents?.() ?? [];
      for (const step of trail.length ? trail : [e]) this.scene()?.move(at(step));
    });
    const release = (e, tapped) => {
      this.sound?.unlock();
      if (e.pointerId === this.pointer) {
        this.pointer = null;
        this.scene()?.up();
        return;
      }
      const pressed = this.presses.get(e.pointerId);
      this.presses.delete(e.pointerId);
      if (!pressed || !tapped || pressed.screen !== this.screen || hit(at(e)) !== pressed.index) return;
      this.lib.haptics.play('tap');
      this.sound?.note(4, 0.1);
      this.buttons()[pressed.index].tap();
    };
    on(this.canvas, 'pointerup', (e) => release(e, true));
    on(this.canvas, 'pointercancel', (e) => release(e, false));
    on(window, 'keydown', (e) => {
      if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
      if (this.screen === 'title' || this.screen === 'over') this.play();
    });
    on(document, 'visibilitychange', () => {
      if (document.hidden) this.sound?.music?.pause();
      else if (this.screen !== 'loading') this.sound?.unlock();
    });
  }

  loop(now) {
    const dt = Math.min(0.11, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    if (this.screen === 'play' || this.screen === 'over') this.run.update(dt);
    this.draw();
    this.frame = requestAnimationFrame((t) => this.loop(t));
  }

  draw() {
    const { ctx } = this;
    if (this.screen === 'loading') {
      ctx.fillStyle = '#141a4a';
      ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 44, this.time * 5, this.time * 5 + 4.4);
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ff6b57';
      ctx.stroke();
      return;
    }
    if (this.screen === 'edit') this.editor.draw(ctx);
    else if (this.screen === 'play') this.run.draw(ctx);
    else screens[this.screen].draw(ctx, this);
    const pressed = [...this.presses.values()].map((p) => p.index);
    this.buttons().forEach((b, i) => { if (!b.bare) button(ctx, b, pressed.includes(i)); });
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.sound?.stop();
    this.canvas.remove();
  }
}
