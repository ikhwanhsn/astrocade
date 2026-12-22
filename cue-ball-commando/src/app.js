import { Editor } from './editor.js';
import { Effects } from './effects.js';
import { TABLES, PER_TABLE, endlessMission, readMission } from './missions.js';
import { Pad } from './pad.js';
import { Painter } from './painter.js';
import { Progress } from './progress.js';
import { Screens } from './screens.js';
import { Sound } from './audio.js';
import { World } from './world.js';

const STEP = 1 / 60;
const HAPTICS = { hurt: 'error', kill: 'thud', boom: 'thud', slam: 'thud', dash: 'tap', clank: 'tick', guard: 'warning', gadget: 'tap', won: 'success' };

export class App {
  constructor(lib, mode) {
    this.lib = lib;
    this.config = window.gameConfig;
    this.canvas = document.getElementById('table');
    this.sound = new Sound(lib, this.config.tuning.music);
    this.progress = new Progress();
    this.icons = {};
    this.world = null;
    this.running = false;
    this.alive = true;
    this.showSettings();
    if (mode === 'edit') {
      this.editor = new Editor(this);
      return;
    }
    this.loadIcons();
    this.painter = new Painter(this.canvas, this.icons);
    this.pad = new Pad(this.canvas);
    this.screens = new Screens(document.getElementById('ui'), this);
    this.onHide = () => { if (document.hidden) this.pause(); };
    document.addEventListener('visibilitychange', this.onHide);
    this.onKey = (e) => { if (e.key === 'Escape') this.pause(); };
    window.addEventListener('keydown', this.onKey);
    this.screens.title();
    this.ready = this.load();
    this.last = performance.now();
    const frame = (now) => {
      if (!this.alive) return;
      const dt = Math.min(0.11, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  showSettings() {
    this.lib.showGameParameters({
      name: 'Cue Ball Commando',
      params: {
        'Bot skill': { key: 'tuning.botSkill', type: 'slider', min: 0.4, max: 1.6, step: 0.05 },
        'Boss health': { key: 'tuning.bossHealth', type: 'slider', min: 0.4, max: 2, step: 0.1 },
        'Starting hearts': { key: 'tuning.hearts', type: 'slider', min: 1, max: 8, step: 1 },
        'Player speed': { key: 'tuning.playerSpeed', type: 'slider', min: 160, max: 380, step: 5 },
        'Dash cooldown': { key: 'tuning.dashCooldown', type: 'slider', min: 0.5, max: 4, step: 0.1 },
        'Aim assist': { key: 'tuning.aimAssist', type: 'slider', min: 0, max: 0.15, step: 0.01 },
        'Music volume': { key: 'tuning.music', type: 'slider', min: 0, max: 1, step: 0.05 },
      },
    });
  }

  loadIcons() {
    for (const id of ['gad_decoy', 'gad_rack', 'gad_focus']) {
      const asset = this.lib.getAsset(id);
      if (!asset) continue;
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => { this.icons[id] = image; };
      image.src = asset.url;
    }
  }

  async load() {
    try {
      const reply = await this.lib.getUserGameState();
      if (reply?.state) this.progress = new Progress(reply.state);
    } catch (error) {
      this.lib.log(`Could not load progress: ${error.message}`);
    }
    if (this.alive) {
      this.sound.setMuted(this.progress.data.muted);
      if (!this.world && document.querySelector('.title')) this.screens.title();
    }
  }

  async save() {
    try {
      await this.lib.saveUserGameState(this.progress.data);
    } catch (error) {
      this.lib.log(`Could not save progress: ${error.message}`);
    }
  }

  toggleMute() {
    this.progress.data.muted = !this.progress.data.muted;
    this.sound.setMuted(this.progress.data.muted);
    this.save();
  }

  openTitle() {
    this.sound.music('music_menu');
    this.screens.title();
  }

  async openMap() {
    this.world = null;
    this.running = false;
    this.sound.music('music_menu');
    this.sound.unlock();
    await this.ready;
    this.screens.map();
  }

  startMission(index) {
    this.start(readMission(this.config, index), TABLES[Math.floor(index / PER_TABLE) % TABLES.length]);
  }

  startEndless() {
    this.start(endlessMission(this.config), TABLES[Math.floor(Math.random() * TABLES.length)]);
  }

  start(mission, table) {
    this.mission = mission;
    this.table = table;
    this.world = new World({ config: this.config, mission, loadout: this.progress.loadout() });
    this.effects = new Effects();
    this.painter.setTable(this.world.shapes, table);
    this.pad.reset();
    this.pad.enabled = true;
    this.running = true;
    this.owed = 0;
    this.freeze = 0;
    this.endTimer = 0;
    this.screens.hud();
    this.sound.music(mission.goal === 'boss' ? 'music_boss' : 'music_fight');
    this.sound.unlock();
  }

  retry() {
    this.start(this.mission.endless ? endlessMission(this.config) : this.mission, this.table);
  }

  pause() {
    if (!this.running || this.world?.status !== 'fight') return;
    this.running = false;
    this.pad.reset();
    this.pad.enabled = false;
    this.lib.haptics?.stop();
    this.screens.paused();
  }

  resume() {
    this.running = true;
    this.pad.enabled = true;
    this.screens.hud();
  }

  leaveFight() {
    if (this.mission.endless) {
      this.finish();
      return;
    }
    this.progress.data.coins += this.world.stats.coins;
    this.save();
    this.openMap();
  }

  frame(dt) {
    const { world } = this;
    if (!world) return;
    if (this.running) {
      if (this.freeze > 0) this.freeze -= dt;
      else {
        this.owed += dt;
        while (this.owed >= STEP) {
          this.owed -= STEP;
          world.step(STEP, this.pad.read(world.player));
          this.drain(world);
        }
      }
      this.effects.step(dt);
      if (this.mission.index === 0) this.screens.coach(!this.pad.moved ? 'left' : !this.pad.fired ? 'right' : '');
      if (world.status === 'won' || world.status === 'lost') {
        this.endTimer += dt;
        if (this.endTimer > 1) this.finish();
      }
    }
    if (this.world) this.painter.draw(world, this.effects, this.pad, dt);
  }

  drain(world) {
    for (const event of world.events) {
      this.effects.take(event);
      this.sound.take(event);
      if (HAPTICS[event.type]) this.lib.haptics?.play(HAPTICS[event.type]);
      if (event.type === 'kill') this.freeze = event.boss ? 0.16 : 0.035;
      if (event.type === 'hurt') this.freeze = 0.07;
      if (event.type === 'wave' && event.total > 1 && event.index === event.total - 1 && this.mission.goal === 'clear') this.screens.banner('Last wave');
      if (event.type === 'wave' && this.mission.goal === 'boss' && event.index === event.total - 1) {
        const boss = world.bots.find((b) => b.boss);
        if (boss) this.screens.banner(boss.boss.name);
      }
      if (event.type === 'perk') this.askPerk(world);
    }
    world.events.length = 0;
  }

  askPerk(world) {
    this.running = false;
    this.pad.reset();
    this.pad.enabled = false;
    this.screens.perks(world.offers, (id) => {
      world.takePerk(id);
      this.resume();
    });
  }

  finish() {
    this.running = false;
    this.pad.enabled = false;
    this.pad.reset();
    const result = this.progress.finish(this.mission, this.world);
    this.save();
    if (result.improved) this.lib.addPlayerScoreToLeaderboard(this.progress.totalScore).catch((error) => this.lib.log(`Score not sent: ${error.message}`));
    this.sound.music('music_menu');
    this.screens.result(this.mission, this.world, result);
  }

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('keydown', this.onKey);
    this.pad?.destroy();
    this.editor?.destroy();
    this.sound.stop();
    document.getElementById('ui').replaceChildren();
  }
}
