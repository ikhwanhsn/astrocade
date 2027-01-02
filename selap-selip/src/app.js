// Ties the ride, the scene, the sound and the screens together.
import { AREAS, endlessRide, missionRide } from './areas.js';
import { Editor } from './editor.js';
import { Input } from './input.js';
import { Progress, SHOP } from './progress.js';
import { KINDS, ROW, Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage, VIEWS } from './stage.js';
import { UI } from './ui.js';
import { choose, number, t } from './words.js';

const NAMES = { selip: 'Selip', tipis: 'Tipis!', jepit: 'Jepit!', lawan: 'Nekat!' };
const SIGNS = { polisi: 'bump', zebra: 'people', nyebrang: 'people', sekolah: 'school', palang: 'train', galian: 'dig', banjir: 'flood', gerimis: 'rain', konvoi: 'horn' };
// Seconds before the next ride starts by itself.
const FLOW = { won: 4.2, lost: 2.4 };
const FEEL = [0.6, 0.8, 1, 1.25, 1.55];
const VIEW_NAMES = { belakang: 'Belakang', setang: 'Setang', atas: 'Atas', sinema: 'Sinema' };
const haptic = (on, e) => { if (on) window.lib.haptics?.play?.(e); };

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig;
    this.view = document.getElementById('view');
    this.progress = new Progress(this.config.order || this.config.missions.map((_, i) => i));
    this.sound = new Sound(this.config.tuning.music ?? 0.4);
    this.ui = new UI(document.getElementById('ui'), (a, of, b) => this.act(a, of, b));
    this.input = new Input(document.getElementById('game'));
    this.state = 'load';
    this.slow = 1; this.dead = 0;
    this.frame = this.frame.bind(this);
  }

  async start() {
    const fonts = Promise.race([Promise.all(['Titan One', 'Baloo 2', 'Shrikhand'].map((f) => document.fonts.load("20px '" + f + "'"))), new Promise((d) => setTimeout(d, 1500))]).catch(() => {});
    const q = this.config.tuning.quality;
    this.stage = new Stage(this.view, q === 'auto' || q === undefined ? 1 : Number(q));
    this.auto = q === 'auto' || q === undefined;
    await Promise.all([fonts, this.progress.load()]);
    if (this.gone) return;
    this.stage.build(null);
    this.apply();
    this.hide = () => { if (document.hidden) { if (this.state === 'ride' && this.sim.state !== 'habis') this.pause(); this.sound.rest(); } else this.sound.apply(); };
    document.addEventListener('visibilitychange', this.hide);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'c' || e.key === 'C') { if (this.state === 'ride') this.act('view'); } if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'ride') this.pause(); else if (this.state === 'pause') this.act('resume'); } if (e.key === 'r' && (this.state === 'result' || this.state === 'flow')) this.act('again'); };
    window.addEventListener('keydown', this.esc);
    const wake = () => { this.sound.start(); this.sound.c?.resume?.(); };
    this.wake = wake;
    window.addEventListener('pointerup', wake); window.addEventListener('keydown', wake);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.editor.open(); } else this.home();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  // The truck paintings can wait: they load behind the first ride and go on between rides, never during one.
  paintTrucks() {
    if (this.art !== undefined) return;
    this.art = null;
    const url = window.lib.getAsset('truk')?.url;
    if (!url) return;
    const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { this.art = img; }; img.src = url;
  }

  get set() { return this.progress.data.set; }

  apply() {
    const s = this.set;
    choose(s.lang);
    this.sound.on = s.sound; this.sound.musicOn = s.music;
    this.sound.apply();
    this.input.gain = FEEL[s.feel];
    this.stage.calm = s.calm;
    this.stage.view3 = s.view;
    if (this.config.tuning.quality === 'auto' || this.config.tuning.quality === undefined) { this.auto = s.gfx === 'auto'; if (!this.auto && this.stage.level !== Number(s.gfx)) this.stage.setLevel(Number(s.gfx)); }
  }

  // A ride that steers itself, behind the menus.
  home() {
    this.state = 'home';
    this.m = null;
    this.input.on = false;
    const i = this.progress.next ?? 0;
    this.input.between = false;
    const { area } = this.config.missions[i];
    this.sim = new Sim(missionRide({ area, len: 1e9, heat: 0.15, events: [] }), { tuning: this.config.tuning, seed: Date.now() % 9999, on: () => {} });
    this.ui.home(this.progress, this.config.missions);
    this.sound.scene({ song: 'music_menu', crowd: 0.3 });
  }

  begin(i, alone = false) {
    if (this.art && !this.painted) { this.painted = true; this.stage.repaint(this.art); }
    if (i !== this.index) this.fails = 0;
    this.index = i;
    this.m = i === null ? null : this.config.missions[i];
    const route = this.m ? missionRide(this.m) : endlessRide();
    this.tally = {}; this.found = 0;
    this.oldBest = this.progress.data.best; this.crossed = false;
    this.sim = new Sim(route, { bike: this.progress.data.wear.bike, tuning: this.config.tuning, easy: this.set.easy, coins: true, first: i === 0 && !this.progress.data.taught, seed: (Math.random() * 1e9) | 0, on: (n, d) => this.happen(n, d) });
    this.sim.v = 9;
    // After two falls on the same errand, a spare helmet or two.
    const spare = this.m ? Math.max(0, Math.min(2, (this.fails || 0) - 1)) : 0;
    this.sim.chances += spare;
    this.seen = new Set();
    this.teach = this.m && i === 0 && !this.progress.data.taught ? { step: this.learnt || 0, t: 0, slow: 0 } : null;
    this.slow = 1; this.dead = 0; this.hold = 0;
    this.input.settle();
    this.input.on = true; this.input.between = false;
    // Nobody at the phone after an automatic start: wait for them.
    this.alone = alone ? 4 : 0;
    this.film = null; this.pose = 0;
    this.stage.puffs = []; this.stage.path = []; this.stage.shown = '';
    this.state = 'ride';
    this.ui.ride(this.sim, this.set, this.m);
    this.ui.coaching = null;
    if (spare) this.ui.pop('Helm cadangan', 0, 360, 520, 'jepit');
    this.air();
  }

  air() {
    this.pouring = this.sim.rain > 0.3;
    const a = this.sim.look();
    this.song = a.music;
    this.sound.scene({ song: a.music, crowd: 0.6, rain: a.wet || this.pouring ? 0.45 : 0 });
  }

  pause() {
    if (this.state !== 'ride' || this.dead) return;
    this.state = 'pause';
    this.input.clear(); this.input.on = false;
    this.sound.rev(0, false, true);
    this.sound.scene({ song: this.song, crowd: 0 });
    this.ui.coach(null);
    this.ui.pause(this.m);
  }

  resume() {
    this.ui.ride(this.sim, this.set, this.m);
    this.state = 'ride';
    this.input.on = true;
    this.air();
    // Three beats to find the thumbs again.
    this.hold = 1.8;
  }

  act(a, of, el) {
    if (a === 'none') return;
    this.sound.tap(); haptic(this.set.buzz, 'tick');
    const { progress: p } = this;
    const { data: d } = p;
    if (this.editor) return this.editor.act(a, of, el);
    if (a === 'home') { if (this.state === 'ride' || this.state === 'pause') this.close(); this.home(); }
    if (a === 'mission') this.begin(Number(of));
    if (a === 'endless') this.begin(null);
    if (a === 'next') this.begin(this.after(this.index));
    if (a === 'again') this.begin(this.index);
    if (a === 'map') { if (this.state === 'result' || this.state === 'flow') this.home(); this.state = 'home'; this.ui.map(p, this.config.missions); }
    if (a === 'brief') this.ui.brief(p, this.config.missions[of], Number(of));
    if (a === 'pause') this.pause();
    if (a === 'resume') this.resume();
    if (a === 'view') { const v = VIEWS[(VIEWS.indexOf(d.set.view) + 1) % VIEWS.length]; d.set.view = v; this.stage.view3 = v; this.ui.pop(VIEW_NAMES[v], 0, 360, 460, 'plain'); p.save(); }
    if (a === 'settings') { this.from = this.state; this.ui.settings(d.set, this.state); }
    if (a === 'flip') { d.set[of] = !d.set[of]; this.apply(); p.save(); this.ui.settings(d.set, this.from); if (of === 'buzz') haptic(d.set.buzz, 'thud'); }
    if (a === 'set') { const [k, v] = of.split(':'); d.set[k] = v === 'true' ? true : v === 'false' ? false : v; this.apply(); p.save(); this.ui.settings(d.set, this.from); }
    if (a === 'slide') { d.set.feel = Number(of); this.apply(); p.save(); }
    if (a === 'close') { if (this.from === 'pause') { this.ui.ride(this.sim, this.set, this.m); this.ui.tick(this.sim, this.m, p); this.ui.pause(this.m); } else if (this.from === 'result') this.ui.result(this.last_); else this.ui.home(p, this.config.missions); }
    if (a === 'garage') { this.garage(); }
    if (a === 'tab') { this.tab = of; this.pick = d.wear[of]; this.shelf(); }
    if (a === 'pick') { this.pick = of; if (d.own[this.tab].includes(of)) { d.wear[this.tab] = of; p.save(); } this.shelf(); }
    if (a === 'wear') { d.wear[this.tab] = of; p.save(); this.shelf(); }
    if (a === 'buy') { const cost = SHOP[this.tab][of][1]; if (d.cash >= cost) { d.cash -= cost; d.own[this.tab].push(of); d.wear[this.tab] = of; p.save(true); this.sound.win(); haptic(d.set.buzz, 'success'); this.shelf(); } }
    if (a === 'board') this.board();
    if (a === 'share') { this.auto_ = Infinity; this.ui.flowing(0); this.share(); }
    if (a === 'grab') this.grab();
  }

  // Buys the thing on the ride's own card and puts it on.
  grab() {
    const { progress: p } = this;
    const { data: d } = p;
    const w = p.wish;
    if (!w || d.cash < w.cost) return;
    d.cash -= w.cost; d.own[w.tab].push(w.id); d.wear[w.tab] = w.id; p.save(true);
    this.sound.win(); haptic(this.set.buzz, 'success');
    this.last_.wish = p.wish; this.last_.purse = d.cash;
    this.ui.flow(this.last_);
    this.auto_ = Math.max(this.auto_, 2.6);
  }

  // The errand that follows: the first unfinished one further on, or simply the next.
  after(i) {
    const { progress: p } = this;
    if (p.next !== undefined && p.place(p.next) > p.place(i)) return p.next;
    return p.order[p.place(i) + 1];
  }

  garage() {
    this.input.between = false;
    this.state = 'garage';
    this.tab = 'bike'; this.pick = this.progress.data.wear.bike;
    this.sim = new Sim(missionRide({ area: 'kampung', len: 1e9, heat: 0, events: [] }), { tuning: this.config.tuning, seed: 3, on: () => {} });
    this.sim.cars = []; this.sim.x = this.sim.aim = -2.2; this.sim.s = 40;
    this.stage.orbit = 0.75; this.stage.shown = '';
    this.sound.scene({ song: 'music_menu', crowd: 0.06 });
    this.shelf();
    const pad = this.ui.q('[data-spin]');
    void pad;
  }

  shelf() {
    this.ui.garage(this.progress, this.tab, this.pick);
    const pad = this.ui.q('[data-spin]');
    let x = null;
    pad.onpointerdown = (e) => { x = e.clientX; pad.setPointerCapture?.(e.pointerId); };
    pad.onpointermove = (e) => { if (x === null) return; this.stage.orbit = Math.max(-1.75, Math.min(1.75, this.stage.orbit - (e.clientX - x) * 0.008)); this.touched = 1; x = e.clientX; };
    pad.onpointerup = () => { x = null; };
  }

  outfit() {
    const o = this.progress.outfit();
    if (this.state !== 'garage') return o;
    const v = SHOP[this.tab][this.pick];
    if (this.tab === 'bike') o.bike = this.pick;
    if (this.tab === 'paint') o.paint = v[2];
    if (this.tab === 'helmet') { o.helmet = this.pick; o.helmetInk = v[2]; }
    if (this.tab === 'shirt') o.shirt = v[2];
    return o;
  }

  async board() {
    this.ui.board(null);
    let r = null;
    try { r = await window.lib.getTopNEntriesFromLeaderboard(20); } catch (e) { r = { entries: [] }; }
    if (this.ui.name === 'board') this.ui.board(r?.entries || [], r?.userRank);
  }

  // Something happened on the road.
  happen(n, d) {
    const { sound: au, ui, stage, sim, set } = this;
    const by = (c) => stage.spot(c.x, 2.0, sim.s - c.s);
    const count = (k) => { this.tally[k] = (this.tally[k] || 0) + 1; };
    if (n === 'nilai') {
      const [x, y] = stage.spot(d.c.x, 1.5, -0.5);
      ui.pop(NAMES[d.name], d.gain, x, y, d.name);
      au.whoosh(); au.chime(d.combo - 1, d.name !== 'selip');
      const worth = { selip: 0, tipis: 1, lawan: 2, jepit: 3 }[d.name] + d.combo / 60;
      if (d.name !== 'selip' && worth > this.pose) { this.pose = worth; this.click = true; }
      if (d.name === 'jepit') { count('jepit'); this.slow = 0.45; haptic(set.buzz, 'tap'); } else haptic(set.buzz, { intensity: d.name === 'selip' ? 0.35 : 0.6, sharpness: 0.9 });
    }
    if (n === 'koin') {
      const { data } = this.progress;
      const { wish } = this.progress;
      const short = wish && data.cash < wish.cost;
      data.cash += d.pay; this.found += d.pay;
      au.clink(d.step); haptic(set.buzz, { intensity: 0.3, sharpness: 1 });
      stage.puff(d.c.x, 0.75, -0.6, 4, [1, 0.8, 0.25], { size: 0.05, rise: 2.6, spread: 1.2, life: 0.4, alpha: 1 });
      if (d.full) { ui.pop('Borong!', d.pay * ROW, 360, 700, 'coins'); au.coin(0.08); this.progress.save(); }
      if (short && data.cash >= wish.cost) { ui.pop('Bisa dibeli!', 0, 360, 420, 'jepit'); au.win(); }
    }
    if (n === 'puncak') { this.slow = Math.min(this.slow, 0.55); ui.pop('Mantap!', d.bonus, 360, 440, 'jepit'); au.win(); haptic(set.buzz, 'success'); this.confetti(3); }
    if (n === 'jatuh') {
      stage.jolt = 1; this.slow = d.last ? 0.3 : 0.5;
      stage.puff(sim.x, 0.5, -0.8, 10, [0.42, 0.34, 0.27], { size: 0.24, rise: 1.2, spread: 2.6, alpha: 0.3 }); stage.puff(sim.x, 0.4, -0.8, 12, [1, 0.72, 0.25], { size: 0.05, rise: 3, spread: 2.4, life: 0.5, alpha: 1 });
      au.thud(); au.play('sfx_jatuh', 0.9); haptic(set.buzz, 'thud');
      ui.refs?.edge.classList.remove('go'); void ui.refs?.edge.offsetWidth; ui.refs?.edge.classList.add('go');
      if (d.why === 'mobil' && au.play('v_spion', 0.9, 9000)) this.talk('Aduh, spion gue!', d.c); else if (d.why === 'pintu') this.talk('Eh, maaf!', null);
    }
    if (n === 'senggol') { stage.jolt = Math.max(stage.jolt, 0.55); stage.puff(sim.x + d.side * 0.35, 0.7, 0, 9, [1, 0.75, 0.3], { size: 0.045, rise: 2.4, spread: 1.8, life: 0.4, alpha: 1 }); au.scrape(); haptic(set.buzz, { intensity: 0.8, sharpness: 0.3, duration: 90 }); if (au.play('v_bapak', 0.9, 11000)) this.talk('Woi! Sabar dong, Bang!', d.c); }
    if (n === 'awas') { stage.jolt = Math.max(stage.jolt, 0.7); stage.puff(sim.x, 0.6, -0.9, 8, [1, 0.75, 0.3], { size: 0.05, rise: 2.4, spread: 1.8, life: 0.4, alpha: 1 }); au.thud(); haptic(set.buzz, 'thud'); ui.pop('Awas!', 0, 360, 560, 'bad'); }
    if (n === 'orang') { this.slow = 0.25; stage.jolt = 0.8; au.thud(); au.play('sfx_jatuh', 0.7); haptic(set.buzz, 'error'); }
    if (n === 'habis') { this.dead = 1; this.input.on = false; }
    if (n === 'sampai') { this.dead = 0.7; this.input.on = false; au.win(); haptic(set.buzz, 'success'); this.confetti(6); }
    if (n === 'klakson') { au.horn(); haptic(set.buzz, 'tick'); if (d.hush) ui.pop('Sekolah, ssst!', 0, 360, 520, 'bad'); }
    if (n === 'bisu') ui.pop('Emosi!', 0, 360, 560, 'bad');
    if (n === 'emosi') { ui.pop('Warga emosi!', 0, 360, 480, 'bad'); au.reply(true); if (au.play('v_berisik', 0.95, 6000)) this.talk('Berisik amat, sih!', this.nearest()); else au.reply(false); haptic(set.buzz, 'warning'); }
    if (n === 'minggir' && Math.random() < 0.3 && !d.c.k.bike && au.play('v_minggir', 0.8, 14000)) this.talk('Iya, iya, minggir nih!', d.c);
    if (n === 'telolet') { count('telolet'); au.telolet(); const [x, y] = by(d.c); ui.pop('Telolet!', 100, x, y, 'jepit'); }
    if (n === 'lompat') { au.thud(); stage.jolt = Math.max(stage.jolt, 0.4); haptic(set.buzz, 'thud'); }
    if (n === 'mulus') { count('mulus'); ui.pop('Mulus', 60, 360, 760, ''); au.coin(); }
    if (n === 'sabar') { ui.pop('Sabar', 100, 360, 700, ''); au.coin(); }
    if (n === 'lubang') { au.thud(); stage.jolt = Math.max(stage.jolt, 0.6); haptic(set.buzz, 'thud'); }
    if (n === 'kerucut') { au.scrape(); }
    if (n === 'ayam') { if (!d.told) { d.told = true; au.play('sfx_ayam', 0.7, 900); stage.puff(d.x, 0.5, sim.s - d.s, 6, [1, 0.96, 0.88], { size: 0.07, rise: 1.4, spread: 1.4, life: 0.9, alpha: 0.9 }); } }
    if (n === 'air' && d.in) { au.splash(); stage.puff(sim.x, 0.2, -0.5, 14, [0.62, 0.55, 0.42], { size: 0.13, rise: 3.2, spread: 2.4, life: 0.6, alpha: 0.8 }); }
    if (n === 'kereta') au.play('sfx_kereta', 0.8);
    if (n === 'nyebrang' && d.f.type !== 'nyebrang' && Math.random() < 0.5) au.play('v_ibu', 0.8, 15000) && this.talk('Hati-hati, Mas!', { x: -5, s: d.f.s });
    if (n === 'nyebrang' && d.f.type === 'sekolah' && au.play('v_pelan', 0.9, 15000)) this.talk('Pelan-pelan, Mas!', { x: 5, s: d.f.s });
    if (n === 'ulah' && d.act === 'ngetem' && Math.random() < 0.3) au.reply(false);
  }

  confetti(n) { for (let i = 0; i < n; i++) this.stage.puff(this.sim.x + (i - (n - 1) / 2) * 0.9, 2.5, -4, 9, [[1, 0.2, 0.15], [1, 0.8, 0.2], [0.2, 0.7, 0.5]][i % 3], { size: 0.08, rise: 3.4, spread: 1.6, life: 1.4, alpha: 1 }); }

  nearest() { const { sim } = this; return sim.cars.filter((c) => c.s > sim.s && c.dir > 0).sort((a, b) => a.s - b.s)[0]; }

  talk(text, c) { const at = c ? this.stage.spot(c.x, 2.3, Math.min(-3, this.sim.s - c.s)) : [360, 560]; this.ui.say(text, at[0], at[1]); }

  // Teaches on the move: the hint shows at full speed, and the road only slows when the player is about to need it.
  coach(dt) {
    const c = this.teach;
    const { sim, ui, input } = this;
    if (!c || sim.state !== 'jalan') return 1;
    const learnt = () => { ui.coach(null); c.step++; this.learnt = c.step; c.slow = 0; };
    // Never holds the ride back for more than three seconds a lesson.
    const ease = (k) => { c.slow += dt; return c.slow < 3 ? k : 1; };
    if (c.step === 0) {
      ui.coach('geser');
      if (input.moved > 1) { learnt(); return 1; }
      return sim.cars.some((q) => q.dir > 0 && Math.abs(q.x - sim.x) < q.k.w / 2 + 0.3 && q.s - sim.s > 0 && q.s - sim.s < 24) ? ease(0.4) : 1;
    }
    if (c.step === 1) {
      const b = sim.fixed.find((f) => f.type === 'polisi' && !f.done);
      if (b && b.s - sim.s < 24) { ui.coach('rem'); if (sim.braking) c.t += dt; if (c.t > 0.3) learnt(); return ease(0.6); }
      if (sim.s > 145) learnt();
      return 1;
    }
    const bus = sim.cars.find((q) => q.kind === 'bus' && !q.sang && q.s - sim.s > 3 && q.s - sim.s < 19);
    if (bus) c.seen = true;
    const near = bus || (c.seen && sim.cars.some((q) => q.dir > 0 && Math.abs(q.x - sim.x) < 1.6 && q.s - sim.s > 4 && q.s - sim.s < 20));
    ui.coach(near ? 'klakson' : null);
    if (sim.honks > 0) { ui.coach(null); this.teach = null; this.progress.data.taught = true; this.progress.save(); return 1; }
    return bus ? ease(0.5) : 1;
  }

  signs() {
    const { sim } = this;
    for (const f of sim.fixed) {
      const d = f.s - sim.s;
      const icon = SIGNS[f.type];
      if (!icon || this.seen.has(f) || d < 12 || d > (f.type === 'palang' ? 80 : 58)) continue;
      this.seen.add(f);
      this.ui.sign(icon);
      if (f.type === 'palang') this.bells = 0;
    }
    const gate = sim.fixed.find((f) => f.type === 'palang' && f.warn && f.t < 5.6);
    if (gate) { this.bells = (this.bells || 0) - this.dt; if (this.bells <= 0) { this.bells = 0.62; this.sound.bell(); } }
  }

  close() {
    const { sim, progress: p } = this;
    if (!sim || !this.m && !sim.ride.endless) return null;
    const add = { ...this.tally, selip: sim.selips, jarak: Math.round(sim.s), kombo: sim.best, sampai: sim.state === 'sampai' && this.m ? 1 : 0 };
    return p.errandAdd(add);
  }

  finish() {
    const { sim, m, progress: p } = this;
    const { data: d } = p;
    const won = sim.state === 'sampai';
    const first = m && won && !p.starsOf(this.index);
    const g = m?.goal;
    const got = m && { selip: sim.selips >= g.n, kombo: sim.best >= g.n, klakson: sim.honks <= g.n, mulus: sim.crashes === 0, bersih: sim.scrapes + sim.crashes === 0, jepit: (this.tally.jepit || 0) >= g.n }[g.type];
    const mask = won ? 1 | (sim.t <= m.par ? 2 : 0) | (got ? 4 : 0) : 0;
    let cash = Math.round(sim.points / 100) * 100;
    if (m && won) { d.taught = true; const fresh = mask & ~p.starsOf(this.index); cash += [1, 2, 4].filter((b) => fresh & b).length * 3000; d.stars[this.index] = p.starsOf(this.index) | mask; for (let i = 0; i < this.index; i++) d.stars[i] = d.stars[i] || 0; }
    const points = Math.round(sim.points);
    const record = !m && points > d.best;
    const gap = !m ? Math.max(0, d.best - points) : 0;
    if (!m) { if (record) { d.best = points; Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(points)).catch(() => {}); } d.far = Math.max(d.far, Math.round(sim.s)); }
    // Coins were banked as they were picked up.
    d.cash += cash; cash += this.found; d.rides++;
    const errand = this.close();
    p.save(true);
    const place = m ? p.place(this.index) : 0;
    const next = m ? this.after(this.index) : undefined;
    if (m) this.fails = won ? 0 : (this.fails || 0) + 1;
    const day = first && place % 6 === 5 ? (place + 1) / 6 : 0;
    // The day just finished: its six errands with the stars each one now holds.
    const strip = day ? Array.from({ length: 6 }, (_, k) => { const i = p.order[(day - 1) * 6 + k]; const { top, fog } = AREAS[this.config.missions[i].area]; return { a: top, b: fog, n: (day - 1) * 6 + k + 1, s: p.starsOf(i), c: p.count(i) }; }) : null;
    this.last_ = { m, won, mask, points, best: d.best, record, gap, why: sim.why, part: m ? sim.s / m.len : 0, selips: sim.selips, combo: sim.best, t: sim.t, far: sim.s, cash, errand, nextOpen: next !== undefined, shot: this.print(), wish: p.wish, purse: d.cash, day, days: strip, dayStars: strip ? strip.reduce((n, e) => n + e.c, 0) : 0, up: next === undefined ? '' : p.place(next) + 1 + ' · ' + t(this.config.missions[next].name) };
    // Errands roll on by themselves; the end of a day, the last errand and an endless ride stop to look back.
    if (m && (!won || (next !== undefined && !this.last_.day))) { this.state = 'flow'; this.input.between = true; this.span = this.auto_ = won ? FLOW.won : FLOW.lost; this.ui.flow(this.last_); } else { this.state = 'result'; this.ui.result(this.last_); }
    if (won) [1, 2, 4].forEach((b, i) => { if (mask & b) this.sound.coin(0.3 + i * 0.22); });
    this.sound.scene({ song: this.song, crowd: this.state === 'flow' ? 0.4 : 0.05 });
    this.sound.rev(0, false, true);
  }

  // Things for later, while the ride is under way.
  fetch() {
    this.paintTrucks();
    const next = this.m && this.after(this.index);
    if (next !== undefined && next !== null) this.stage.sky(this.config.missions[next].area);
  }

  // Keeps the picture just drawn. Only valid in the same task as the drawing.
  expose() {
    if (!this.film) { this.film = document.createElement('canvas'); this.film.width = 720; this.film.height = 1080; }
    this.film.getContext('2d').drawImage(this.view, 0, this.view.height * 0.1, this.view.width, this.view.height * (1080 / 1280), 0, 0, 720, 1080);
  }

  // A small print of the kept picture, or nothing when the capture failed: an empty frame must never be shown or sent.
  print() {
    if (!this.film) return null;
    const c = document.createElement('canvas');
    c.width = 200; c.height = 250;
    const g = c.getContext('2d');
    g.drawImage(this.film, 0, 90, 720, 900, 0, 0, 200, 250);
    const d = g.getImageData(0, 0, 200, 250).data;
    let [low, high] = [255, 0];
    for (let i = 0; i < d.length; i += 404) { const ink = d[i + 3] < 255 ? 0 : d[i + 1]; low = Math.min(low, ink); high = Math.max(high, ink); }
    if (high - low < 24) { this.film = null; return null; }
    return c;
  }

  share() {
    if (!window.lib.share) return;
    if (!this.film) { this.stage.draw(this.sim, 0, { wear: this.outfit() }); this.expose(); this.print(); }
    const words = { title: 'Selap Selip', description: this.last_.m ? t('Aku lolos dari kemacetan ini!') : t('Skorku') + ' ' + number(this.last_.points) + '. ' + t('Berani selip?') };
    if (!this.film) { Promise.resolve(window.lib.share(words)).catch(() => {}); return; }
    const c = document.createElement('canvas');
    c.width = 720; c.height = 1080;
    const g = c.getContext('2d');
    g.drawImage(this.film, 0, 0);
    const r = this.last_;
    g.textAlign = 'center'; g.lineJoin = 'round';
    g.font = "130px Shrikhand, serif"; g.lineWidth = 22; g.strokeStyle = '#2a1410'; g.fillStyle = '#ffc928';
    g.save(); g.translate(360, 170); g.rotate(-0.07); g.strokeText('Selap Selip', 0, 0, 640); g.fillText('Selap Selip', 0, 0, 640); g.restore();
    const line = r.m ? r.selips + ' ' + t('selip') : number(r.points);
    g.font = "68px 'Titan One', sans-serif"; g.lineWidth = 16; g.fillStyle = '#fff'; g.strokeText(line, 360, 280, 640); g.fillText(line, 360, 280, 640);
    Promise.resolve(window.lib.share({ image: c, ...words })).catch(() => {});
  }

  menuRide(dt) {
    // Menus: glide through the widest gap ahead.
    const { sim } = this;
    this.think = (this.think || 0) - dt;
    if (this.think <= 0) {
      this.think = 0.35;
      const lanes = sim.oncoming ? [-4.6, -1.65, 1.2] : [-4.6, -1.65, 1.65, 4.6];
      const clear = (x) => { let d = 40; for (const c of sim.cars) { const ds = c.s - sim.s; if (ds > -4 && ds < d && Math.abs(c.x - x) < KINDS[c.kind].w / 2 + 0.42) d = ds; } return d - Math.abs(x - sim.x) * 5; };
      this.lane = lanes.reduce((a, b) => (clear(b) > clear(a) ? b : a));
      this.block = clear(this.lane) + Math.abs(this.lane - sim.x) * 5 < 9;
    }
    sim.ghost = 0; sim.angry = 0;
    const keep = [sim.chances, sim.state];
    sim.step(dt, { dx: Math.max(-dt * 3, Math.min(dt * 3, this.lane - sim.aim)), brake: this.block || sim.v > 9.5 });
    if (sim.state !== 'jalan') { sim.state = 'jalan'; sim.ghost = 1; sim.chances = keep[0]; }
    sim.wobble = 0;
  }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const real = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (real <= 0) return;
    this.dt = real;
    this.measure(real);
    const { sim, ui } = this;
    let view = this.stage.view3;
    let hide = false;
    if (this.editor) { this.editor.draw(real); return; }
    let dt = 0;
    if (this.state === 'ride') {
      if (this.hold > 0) { const b = Math.ceil(this.hold / 0.6); this.hold -= real; const a = Math.ceil(this.hold / 0.6); if (a !== b || !ui.q('.count')) ui.count(a > 0 ? Math.max(1, Math.min(3, b)) : ''); if (this.hold <= 0) ui.q('.count')?.remove(); if (this.hold > 0) this.input.take(0); } else {
        this.slow += (1 - this.slow) * Math.min(1, real * (this.dead ? 0.8 : 3.2));
        dt = real * (this.dead && sim.state === 'habis' ? Math.max(0.35, this.slow) : this.slow) * this.coach(real);
        const n = Math.max(1, Math.ceil(dt / 0.0167));
        const got = this.input.take(real);
        for (let i = 0; i < n; i++) sim.step(dt / n, { dx: got.dx / n, brake: got.brake, horn: got.horn && i === 0 });
        if (!this.m && !this.crossed && this.oldBest > 0 && sim.points > this.oldBest) {
          this.crossed = true; this.slow = Math.min(this.slow, 0.55);
          ui.pop('Rekor baru!', 0, 360, 440, 'jepit'); this.sound.win(); haptic(this.set.buzz, 'success'); this.confetti(3);
        }
        this.signs();
        if (sim.look().music !== this.song || sim.rain > 0.3 !== this.pouring) this.air();
        if (sim.t > 3) this.fetch();
        if (this.dead) { this.dead -= real; if (this.dead <= 0) { this.finish(); } }
      }
      if (this.alone > 0 && !this.dead) { if (this.input.touched) this.alone = 0; else { this.alone -= real; if (this.alone <= 0) this.pause(); } }
      if (this.state === 'ride') { ui.tick(sim, this.m, this.progress); this.sound.rev(sim.v, !sim.braking, !!this.dead && sim.state === 'habis'); }
    } else if (this.state === 'flow') {
      dt = real; sim.step(real, { dx: 0 }); this.input.take(0);
      this.auto_ -= real;
      if (Number.isFinite(this.auto_)) ui.flowing(1 - this.auto_ / this.span);
      if (this.auto_ <= 0) this.begin(this.last_.won ? this.after(this.index) : this.index, true);
    } else if (this.state === 'home') { this.menuRide(real); dt = real; view = 'rumah'; } else if (this.state === 'garage') { dt = real; sim.t += real; view = 'garasi'; }
    this.sound.tick(real);
    this.stage.draw(sim, dt || (this.state === 'pause' ? 0 : real * 0.3), { view, hide, wear: this.outfit() });
    if (this.click) { this.click = false; this.expose(); }
  }

  // Steps the picture down when frames run long, and up again only when there is plenty of room.
  measure(dt) {
    if (!this.auto || document.hidden) return;
    this.times = (this.times || 0) + dt; this.frames = (this.frames || 0) + 1;
    if (this.frames < 45) return;
    const mean = this.times / this.frames;
    this.times = this.frames = 0;
    if (mean > 0.0225 && this.stage.level > 0) { this.stage.setLevel(this.stage.level - 1); this.capped = true; } else if (mean < 0.0172 && this.stage.level < 2 && !this.capped) this.stage.setLevel(this.stage.level + 1);
  }

  stop() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.input.off(); this.ui.stop();
    document.removeEventListener('visibilitychange', this.hide);
    window.removeEventListener('keydown', this.esc); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake);
    this.editor?.close();
    this.sound.stop();
    window.lib.haptics?.stop?.();
    this.stage?.stop();
  }
}
void AREAS;
