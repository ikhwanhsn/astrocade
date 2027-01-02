// Runs the loop and connects the parts: stage, round, screens, sound and save.
import { Sound } from './audio.js';
import { picture } from './assets.js';
import { DailyDeck, FreeDeck, dailyFind, today } from './deck.js';
import { Editor } from './editor.js';
import { MINERALS } from './minerals.js';
import { PLACES, PLACE_IDS } from './places.js';
import { Progress } from './progress.js';
import { Round } from './round.js';
import { Screens } from './screens.js';
import { bounds, makeShape } from './shapes.js';
import { Stage } from './stage.js';
import { THINGS, THING_IDS, nextThing, thingShape } from './things.js';
import { Tower } from './tower.js';

const lib = () => window.lib;
const TITLE_TOWER = [['slab', 'granite', 11], ['loaf', 'greywacke', 21], ['egg', 'jade', 14]];
const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig || {};
    this.progress = new Progress(this.config);
    this.sound = new Sound(this.config.tuning?.music ?? 0.4);
    this.portraits = new Map();
    this.wanted = [];
    this.photo = newCanvas(480, 720);
    this.dead = false;
  }

  async start() {
    const wait = document.getElementById('wait');
    this.stage = new Stage(document.getElementById('view'));
    // Phones can take the graphics chip away while the app is in the background; start again when it is back.
    document.getElementById('view').addEventListener('webglcontextrestored', () => !this.dead && window.run(this.mode));
    const { quality = 'auto' } = this.config.tuning || {};
    if (quality !== 'auto') {
      this.stage.fixedLevel = Number(quality);
      this.stage.setLevel(this.stage.fixedLevel);
    }
    this.screens = new Screens(document.getElementById('ui'), (what, arg) => this.act(what, arg));
    try {
      await Promise.all([this.stage.load(), this.progress.load()]);
      this.sound.on = this.progress.data.sound;
      if (this.mode === 'edit') {
        this.editor = new Editor(this);
        await this.editor.open();
      } else {
        await this.goTo(this.progress.data.place);
        this.listen();
        this.home();
        this.fetchThings(2);
      }
    } catch (error) {
      lib().log(`Could not start: ${error.message}`);
      wait.classList.add('failed', 'on');
      const b = document.getElementById('reload');
      b.textContent = '↻';
      b.onclick = () => {
        wait.classList.remove('failed');
        this.stop();
        window.run(this.mode);
      };
      return;
    }
    this.last = performance.now();
    this.loop = (now) => {
      if (this.dead) return;
      const real = (now - this.last) / 1000;
      this.last = now;
      this.frame(Math.min(0.11, Math.max(0, real)), real);
      requestAnimationFrame(this.loop);
    };
    requestAnimationFrame(this.loop);
    requestAnimationFrame(() => this.screens.wait(false));
  }

  stop() {
    this.dead = true;
    clearInterval(this.screens?.clock);
    this.sound.toggle(false);
    this.unlisten?.();
    this.stage?.renderer.dispose();
    this.stage?.renderer.forceContextLoss();
  }

  async goTo(id) {
    const own = this.config.places?.[id];
    await this.stage.setPlace(id, own ? { sun: own.sun, light: own.light } : {});
    this.place = id;
  }

  frame(dt, real) {
    const { stage } = this;
    if (this.round) this.round.update(dt);
    else if (this.standing) stage.follow(this.standing, dt);
    stage.update(dt);
    if (!document.hidden) stage.draw();
    stage.adapt(real);
    if (this.wanted.length && !stage.painter.jobs.length) this.paintPortrait();
    if (this.round) this.teach();
  }

  // ---------- screens ----------

  home() {
    const { stage, progress } = this;
    this.round = null;
    this.standTower();
    stage.plank.visible = false;
    stage.pole.visible = false;
    stage.zoom = 1.12;
    stage.sway = 0.09;
    stage.focus = 1.75;
    const d = progress.data;
    this.screens.home({ sound: this.sound.on, best: d.best, streak: progress.streak(), dailyOpen: progress.triesLeft() > 0, found: Object.keys(d.stones).length + Object.keys(d.things).length, total: Object.keys(MINERALS).length + THING_IDS.length, news: false });
  }

  standTower() {
    const { stage } = this;
    stage.clear();
    const tower = new Tower(this.config.tuning);
    TITLE_TOWER.forEach(([form, type, seed], i) => {
      const shape = makeShape(form, seed);
      const stone = { id: `title-${i}`, type, shape };
      const box = bounds(shape.outline, 0);
      tower.hold(stone, -box.left / 2 - box.right / 2, tower.measure() - box.bottom + 0.06, 0);
      tower.drop();
      for (let k = 0; k < 900 && tower.waiting; k++) tower.tick();
      stage.piece(stone);
    });
    this.standing = tower;
  }

  play() {
    const { config, progress } = this;
    const { tuning = {} } = config;
    const deck = new FreeDeck({ place: this.place, rareChance: tuning.rareChance, stoneSize: tuning.stoneSize, opening: config.opening, thingGap: tuning.thingGap, ready: (id) => this.stage.loadThing(id).state === 'ready' });
    this.fetchThings(3);
    this.begin('free', deck, null, progress.data.best);
  }

  // Pictures of the things that come next, one after another: first the ones not collected yet, then any.
  async fetchThings(count) {
    const { things } = this.progress.data;
    const left = THING_IDS.filter((id) => !this.stage.things.has(id));
    const next = [...left.filter((id) => !things[id]), ...left.filter((id) => things[id]).sort(() => Math.random() - 0.5)].slice(0, count);
    for (const id of next) await this.stage.loadThing(id).wait;
  }

  dailyDeck() {
    const day = today();
    return new DailyDeck({ day, place: PLACE_IDS[day % PLACE_IDS.length], stoneSize: this.config.tuning?.stoneSize });
  }

  async playDaily() {
    if (!this.progress.triesLeft()) {
      this.openDaily();
      return;
    }
    const day = today();
    const place = PLACE_IDS[day % PLACE_IDS.length];
    if (this.place !== place) {
      this.screens.wait(true);
      try {
        await this.goTo(place);
      } catch (error) {
        lib().log(error.message);
      }
      this.screens.wait(false);
    }
    const deck = this.dailyDeck();
    this.goals = deck.goals;
    const { medal, best } = this.progress.day();
    this.begin('daily', deck, deck.goals[Math.min(2, medal)], best);
  }

  begin(mode, deck, goal, best) {
    this.finds = [];
    this.star = null;
    this.gift = null;
    this.standing = null;
    this.photo.getContext('2d').clearRect(0, 0, 480, 720);
    this.photoBest = -1;
    this.screens.hud({ mode, goals: mode === 'daily' ? this.goals : null, slips: this.config.tuning?.slips ?? 2 });
    this.round = new Round({ stage: this.stage, sound: this.sound, deck, mode, tuning: this.config.tuning, best, goal, found: () => ({ ...this.progress.data.stones, ...this.progress.data.things }), notify: (what, data) => this.heard(what, data) });
  }

  async openDaily() {
    const { progress } = this;
    const deck = this.dailyDeck();
    this.goals = deck.goals;
    const find = dailyFind(today());
    this.screens.daily({ goals: deck.goals, day: progress.day(), left: progress.triesLeft(), all: this.config.dailyTries ?? 3, streak: progress.streak(), find, tomorrow: dailyFind(today() + 1), name: MINERALS[find].name });
    this.fillGems();
  }

  teach() {
    const { lessons } = this.progress.data;
    const r = this.round;
    if (this.mode !== 'play' || r.over) return;
    const kind = r.finger || r.busy ? '' : lessons === 0 ? 'lift' : lessons === 1 && r.placed > 0 ? 'turn' : r.idle > 9 ? 'lift' : '';
    if (kind !== this.hint) {
      this.hint = kind;
      this.screens.hand(kind);
    }
  }

  learned(n) {
    if (this.progress.data.lessons >= n) return;
    this.progress.data.lessons = n;
    this.progress.save();
  }

  // ---------- what the round tells us ----------

  heard(what, data) {
    const { progress, screens, stage, round } = this;
    if (what === 'first') {
      this.learned(1);
      if (round.mode === 'daily') this.gift = progress.startTry();
    } else if (what === 'turned') {
      if (progress.data.lessons >= 1) this.learned(2);
    } else if (what === 'height') {
      // The day's medals count the best height reached, a free run shows the tower as it stands.
      if (round.mode === 'daily') screens.height(data.cm, this.goals);
      else screens.height(Math.round(data.now));
      if (data.centred && data.streak > 1) screens.float(`×${data.streak}`, stage.screen(data.at.x + 1, data.at.y));
    } else if (what === 'slip') {
      screens.slip(data.left);
    } else if (what === 'held') {
      screens.note(`${THINGS[data.stone.thing].name} held!`, false, true);
    } else if (what === 'kept') {
      const { type, thing } = data.stone;
      const first = progress.keep(type, thing ? 'things' : 'stones');
      if (first && !this.finds.includes(type)) this.finds.push(type);
      if (thing) {
        this.star = THINGS[thing].name;
        this.fetchThings(1);
      }
      screens.note((MINERALS[type] || THINGS[type]).name, first, !!thing);
      if (thing) screens.slip(round.tower.slips);
    } else if (what === 'photo') {
      if (round.cm > this.photoBest) {
        this.photoBest = round.cm;
        this.photoDue = true;
        stage.photo(this.photo);
      }
    } else if (what === 'fell') {
      screens.hand('');
      screens.slip(-1);
      if (round.mode === 'daily' && !round.started) this.gift = progress.startTry();
    } else if (what === 'over') this.finish(data.cm);
  }

  finish(cm) {
    const { progress, round } = this;
    const { mode } = round;
    const r = progress.finish(mode, cm, this.goals || []);
    if (this.gift) this.finds.push(this.gift);
    const { things } = progress.data;
    if (this.photoBest < 0) this.stage.photo(this.photo);
    const total = progress.data.total / 100;
    let bar = null;
    const target = r.opened[0] || progress.nextPlace();
    if (target) {
      const goal = progress.unlockAt(target);
      const open = PLACE_IDS.filter((id) => progress.isOpen(id) && id !== target).map((id) => progress.unlockAt(id));
      const from = Math.max(0, ...open.filter((v) => v < goal));
      const share = (v) => Math.max(0, Math.min(100, ((v - from) / (goal - from)) * 100));
      bar = { name: PLACES[target].name, from: share(r.before / 100), to: share(total), text: r.opened.length ? '' : `${total.toFixed(1)} / ${goal} m` };
    }
    if (r.opened.length || r.record) this.sound.play('sfx_chime', 0.7, 1.2, 0);
    if (r.record) lib().haptics?.play('success');
    this.result = r;
    this.screens.result({ ...r, mode, photo: this.photo, finds: this.finds.slice(-3), next: this.config.tuning?.thingGap === 0 ? null : nextThing(things), shelf: `${Object.keys(things).length} / ${THING_IDS.length}`, bar, opened: r.opened.length > 0, goals: this.goals, medal: progress.day().medal, left: progress.triesLeft(), all: this.config.dailyTries ?? 3, streak: progress.streak(), tomorrow: dailyFind(today() + 1), canShare: !!lib().share && cm > 0 });
    this.fillGems();
  }

  async act(what, arg) {
    this.sound.start();
    if (this.moving) return;
    lib().haptics?.play('tick');
    const { progress, screens } = this;
    if (what === 'sound') {
      progress.data.sound = !progress.data.sound;
      this.sound.toggle(progress.data.sound);
      progress.save();
      this.home();
    } else if (what === 'play' || (what === 'again' && this.round?.mode !== 'daily')) {
      if (this.place !== progress.data.place) await this.travel(progress.data.place);
      this.play();
    } else if (what === 'again' || what === 'start-daily') this.playDaily();
    else if (what === 'daily') this.openDaily();
    else if (what === 'stones') {
      screens.stones(progress.data.stones, progress.data.things);
      this.fillGems();
    } else if (what === 'places') this.openPlaces();
    else if (what === 'go') {
      if (!progress.isOpen(arg)) return;
      progress.data.place = arg;
      progress.save();
      await this.travel(arg);
      this.home();
    } else if (what === 'leave') this.leave();
    else if (what === 'home') {
      if (this.place !== progress.data.place) await this.travel(progress.data.place);
      if (this.round) this.home();
      else this.home();
    } else if (what === 'share') this.share();
  }

  async travel(id) {
    this.moving = true;
    this.screens.wait(true);
    try {
      await this.goTo(id);
    } catch (error) {
      lib().log(error.message);
    }
    this.screens.wait(false);
    this.moving = false;
  }

  // Leaving keeps what was built.
  async leave() {
    const r = this.round;
    if (r && r.cm > 0 && !r.told) {
      r.told = true;
      r.over = true;
      this.finish(r.cm);
      return;
    }
    if (this.place !== this.progress.data.place) await this.travel(this.progress.data.place);
    this.home();
  }

  openPlaces() {
    const { progress } = this;
    const d = progress.data;
    const node = this.screens.places({ current: d.place, isOpen: (id) => progress.isOpen(id), unlockAt: (id) => progress.unlockAt(id), total: d.total, found: d.stones });
    for (const view of node.querySelectorAll('[data-view]')) {
      picture(`plate_${view.dataset.view}`).then((image) => {
        const c = newCanvas(640, 250);
        const ctx = c.getContext('2d');
        ctx.drawImage(image, 260, 330, 920, 360, 0, 0, 640, 250);
        this.stage.develop(ctx, view.dataset.view);
        view.append(c);
      }).catch((error) => lib().log(error.message));
    }
  }

  share() {
    const cm = this.result?.cm || 0;
    const c = newCanvas(720, 1080);
    c.getContext('2d').drawImage(this.photo, 0, 0, 720, 1080);
    lib().share({ image: c, title: `${cm} cm`, description: `I stacked ${cm} cm${this.star ? ` with a ${this.star} in it` : ''}. Can you go higher?` })?.catch?.((error) => lib().log(error.message));
  }

  // ---------- mineral pictures, painted one at a time ----------

  fillGems() {
    this.wanted = [...document.querySelectorAll('#ui [data-gem]')];
    if (!this.wanted.length) return;
    this.wanted = this.wanted.filter((node) => {
      const c = this.portraits.get(this.gemKey(node));
      if (c) this.placePortrait(node, c);
      return !c;
    });
  }

  // A thing not found yet is drawn plain, so its pictures are not downloaded just for a shadow.
  gemKey({ dataset, classList }) {
    return THINGS[dataset.gem] && classList.contains('dark') ? `${dataset.gem}-dark` : dataset.gem;
  }

  placePortrait(node, source) {
    const c = newCanvas(source.width, source.height);
    c.getContext('2d').drawImage(source, 0, 0);
    node.prepend(c);
  }

  paintPortrait() {
    const node = this.wanted.shift();
    if (!node.isConnected) return;
    const type = node.dataset.gem;
    const key = this.gemKey(node);
    if (THINGS[type] && !this.portraits.has(key)) {
      if (key === type && this.stage.loadThing(type).state === 'loading') {
        this.wanted.push(node);
        return;
      }
      const c = newCanvas(300, 300);
      this.stage.portrait(type, thingShape(type), c);
      this.portraits.set(key, c);
    }
    if (!this.portraits.has(key)) {
      const c = newCanvas(300, 300);
      const n = Object.keys(MINERALS).indexOf(type);
      this.stage.portrait(type, makeShape(['egg', 'loaf', 'wedge'][n % 3], 400 + n * 17, 0.95), c);
      this.portraits.set(type, c);
    }
    this.placePortrait(node, this.portraits.get(key));
  }

  // ---------- input ----------

  listen() {
    const view = document.getElementById('view');
    const at = (e) => {
      const r = view.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280];
    };
    const down = (e) => {
      if (!this.round) return;
      this.sound.start();
      if (this.round.over && this.round.after > 0.7) this.round.end();
      view.setPointerCapture?.(e.pointerId);
      this.round.down(e.pointerId, ...at(e));
    };
    const move = (e) => this.round?.move(e.pointerId, ...at(e));
    const up = (e) => this.round?.up(e.pointerId);
    const wheel = (e) => this.round?.turn(Math.sign(e.deltaY) * 0.09);
    const key = (e) => {
      if (e.code === 'KeyQ' || e.code === 'ArrowLeft') this.round?.turn(0.09);
      if (e.code === 'KeyE' || e.code === 'ArrowRight') this.round?.turn(-0.09);
      if (e.code === 'Escape' && this.round && !this.round.told) this.leave();
    };
    const hide = () => {
      this.sound.apply();
      this.last = performance.now();
    };
    view.addEventListener('pointerdown', down);
    view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', hide);
    this.unlisten = () => {
      view.removeEventListener('pointerdown', down);
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', up);
      view.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', hide);
    };
  }
}
