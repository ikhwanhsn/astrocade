// Ties the ride, the scene, the sound and the screens together.
import { AREAS, endlessRide, missionRide } from './areas.js';
import { Editor } from './editor.js';
import { Input } from './input.js';
import { Progress, SHOP, number } from './progress.js';
import { KINDS, Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage, VIEWS } from './stage.js';
import { UI } from './ui.js';

const NAMES = { selip: 'Selip', tipis: 'Tipis!', jepit: 'Jepit!', lawan: 'Nekat!' };
const SIGNS = { polisi: 'bump', zebra: 'people', nyebrang: 'people', sekolah: 'school', palang: 'train', galian: 'dig', banjir: 'flood' };
const FEEL = [0.6, 0.8, 1, 1.25, 1.55];
const VIEW_NAMES = { belakang: 'Belakang', setang: 'Setang', atas: 'Atas', sinema: 'Sinema' };
const haptic = (on, e) => { if (on) window.lib.haptics?.play?.(e); };

export class App {
  constructor(mode) {
    this.mode = mode;
    this.config = window.gameConfig;
    this.view = document.getElementById('view');
    this.progress = new Progress();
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
    const art = window.lib.getAsset('truk')?.url;
    if (art) { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { if (!this.gone) this.stage.repaint(img); }; img.src = art; }
    this.apply();
    this.hide = () => { if (document.hidden) { if (this.state === 'ride' && this.sim.state !== 'habis') this.pause(); this.sound.rest(); } else this.sound.apply(); };
    document.addEventListener('visibilitychange', this.hide);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'c' || e.key === 'C') { if (this.state === 'ride') this.act('view'); } if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'ride') this.pause(); else if (this.state === 'pause') this.act('resume'); } if (e.key === 'r' && this.state === 'result') this.act('again'); };
    window.addEventListener('keydown', this.esc);
    const wake = () => { this.sound.start(); this.sound.c?.resume?.(); };
    this.wake = wake;
    window.addEventListener('pointerup', wake); window.addEventListener('keydown', wake);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.editor.open(); } else this.home();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get set() { return this.progress.data.set; }

  apply() {
    const s = this.set;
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
    const i = Math.min(this.progress.next, this.config.missions.length - 1);
    const { area } = this.config.missions[i];
    this.sim = new Sim(missionRide({ area, len: 1e9, heat: 0.15, events: [] }), { tuning: this.config.tuning, seed: Date.now() % 9999, on: () => {} });
    this.ui.home(this.progress, this.config.missions);
    this.sound.scene({ song: 'music_menu', crowd: 0.3 });
  }

  begin(i) {
    this.index = i;
    this.m = i === null ? null : this.config.missions[i];
    const route = this.m ? missionRide(this.m) : endlessRide();
    this.tally = {};
    this.sim = new Sim(route, { bike: this.progress.data.wear.bike, tuning: this.config.tuning, easy: this.set.easy, seed: (Math.random() * 1e9) | 0, on: (n, d) => this.happen(n, d) });
    this.sim.v = 5;
    this.seen = new Set();
    this.teach = this.m && i === 0 && !this.progress.data.taught ? { step: 0, t: 0 } : null;
    this.slow = 1; this.dead = 0; this.hold = 0;
    this.input.clear();
    this.input.on = true; this.input.moved = 0;
    this.stage.puffs = []; this.stage.path = []; this.stage.shown = '';
    this.state = 'ride';
    this.ui.ride(this.sim, this.set, this.m);
    this.ui.coaching = null;
    this.air();
  }

  air() {
    const a = this.sim.look();
    this.song = a.music;
    this.sound.scene({ song: a.music, crowd: 0.6, rain: a.wet ? 0.45 : 0 });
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
    if (a === 'next') this.begin(this.index + 1);
    if (a === 'again') this.begin(this.index);
    if (a === 'map') { if (this.state === 'result') this.home(); this.state = 'home'; this.ui.map(p, this.config.missions); }
    if (a === 'brief') this.ui.brief(p, this.config.missions[of], Number(of));
    if (a === 'pause') this.pause();
    if (a === 'resume') this.resume();
    if (a === 'view') { const v = VIEWS[(VIEWS.indexOf(d.set.view) + 1) % VIEWS.length]; d.set.view = v; this.stage.view3 = v; this.ui.pop(VIEW_NAMES[v], 0, 360, 460, 'plain'); p.save(); }
    if (a === 'settings') { this.from = this.state; this.ui.settings(d.set, this.state); }
    if (a === 'flip') { d.set[of] = !d.set[of]; this.apply(); p.save(); this.ui.settings(d.set, this.from); if (of === 'buzz') haptic(d.set.buzz, 'thud'); }
    if (a === 'set') { const [k, v] = of.split(':'); d.set[k] = v === 'true' ? true : v === 'false' ? false : v; this.apply(); p.save(); this.ui.settings(d.set, this.from); }
    if (a === 'slide') { d.set.feel = Number(of); this.apply(); p.save(); }
    if (a === 'close') { if (this.from === 'pause') { this.ui.ride(this.sim, this.set, this.m); this.ui.tick(this.sim, this.m); this.ui.pause(this.m); } else if (this.from === 'result') this.ui.result(this.last_); else this.ui.home(p, this.config.missions); }
    if (a === 'garage') { this.garage(); }
    if (a === 'tab') { this.tab = of; this.pick = d.wear[of]; this.shelf(); }
    if (a === 'pick') { this.pick = of; if (d.own[this.tab].includes(of)) { d.wear[this.tab] = of; p.save(); } this.shelf(); }
    if (a === 'wear') { d.wear[this.tab] = of; p.save(); this.shelf(); }
    if (a === 'buy') { const cost = SHOP[this.tab][of][1]; if (d.cash >= cost) { d.cash -= cost; d.own[this.tab].push(of); d.wear[this.tab] = of; p.save(true); this.sound.win(); haptic(d.set.buzz, 'success'); this.shelf(); } }
    if (a === 'board') this.board();
    if (a === 'share') this.share();
  }

  garage() {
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
      if (d.name === 'jepit') { count('jepit'); this.slow = 0.45; haptic(set.buzz, 'tap'); } else haptic(set.buzz, { intensity: d.name === 'selip' ? 0.35 : 0.6, sharpness: 0.9 });
    }
    if (n === 'jatuh') {
      stage.jolt = 1; this.slow = d.last ? 0.3 : 0.5;
      stage.puff(sim.x, 0.5, -0.8, 10, [0.42, 0.34, 0.27], { size: 0.24, rise: 1.2, spread: 2.6, alpha: 0.3 }); stage.puff(sim.x, 0.4, -0.8, 12, [1, 0.72, 0.25], { size: 0.05, rise: 3, spread: 2.4, life: 0.5, alpha: 1 });
      au.thud(); au.play('sfx_jatuh', 0.9); haptic(set.buzz, 'thud');
      ui.refs?.edge.classList.remove('go'); void ui.refs?.edge.offsetWidth; ui.refs?.edge.classList.add('go');
      if (d.why === 'mobil' && au.play('v_spion', 0.9, 9000)) this.talk('Aduh, spion gue!', d.c); else if (d.why === 'pintu') this.talk('Eh, maaf!', null);
    }
    if (n === 'senggol') { stage.jolt = Math.max(stage.jolt, 0.55); stage.puff(sim.x + d.side * 0.35, 0.7, 0, 9, [1, 0.75, 0.3], { size: 0.045, rise: 2.4, spread: 1.8, life: 0.4, alpha: 1 }); au.scrape(); haptic(set.buzz, { intensity: 0.8, sharpness: 0.3, duration: 90 }); if (au.play('v_bapak', 0.9, 11000)) this.talk('Woi! Sabar dong, Bang!', d.c); }
    if (n === 'orang') { this.slow = 0.25; stage.jolt = 0.8; au.thud(); au.play('sfx_jatuh', 0.7); haptic(set.buzz, 'error'); }
    if (n === 'habis') { this.dead = 1.7; this.input.on = false; }
    if (n === 'sampai') { this.dead = 1.5; this.input.on = false; au.win(); haptic(set.buzz, 'success'); for (let i = 0; i < 6; i++) stage.puff(sim.x + (i - 2.5) * 0.9, 2.5, -4, 9, [[1, 0.2, 0.15], [1, 0.8, 0.2], [0.2, 0.7, 0.5]][i % 3], { size: 0.08, rise: 3.4, spread: 1.6, life: 1.4, alpha: 1 }); }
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

  nearest() { const { sim } = this; return sim.cars.filter((c) => c.s > sim.s && c.dir > 0).sort((a, b) => a.s - b.s)[0]; }

  talk(text, c) { const at = c ? this.stage.spot(c.x, 2.3, Math.min(-3, this.sim.s - c.s)) : [360, 560]; this.ui.say(text, at[0], at[1]); }

  coach(dt) {
    const c = this.teach;
    const { sim, ui, input } = this;
    if (!c) return 1;
    c.t += dt;
    if (c.step === 0) { ui.coach('geser'); if (input.moved > 1.6 && c.t > 0.8) { c.step = 1; c.t = 0; ui.coach(null); } return sim.s > 14 ? 0.45 : 1; }
    if (c.step === 1) { const b = sim.fixed.find((f) => f.type === 'polisi' && !f.done); if (b && b.s - sim.s < 24) { ui.coach('rem'); if (sim.braking) c.t2 = (c.t2 || 0) + dt; if (c.t2 > 0.35 || b.s - sim.s < 1) { ui.coach(null); c.step = 2; c.t = 0; } return 0.6; } if (sim.s > 200) c.step = 2; return 1; }
    if (c.step === 2) { const car = sim.cars.find((q) => q.dir > 0 && Math.abs(q.x - sim.x) < 1.6 && q.s - sim.s > 5 && q.s - sim.s < 20) || sim.people.find((q) => q.s - sim.s > 6 && q.s - sim.s < 30); if (car && c.t > 1.2) { ui.coach('klakson'); c.seen = true; } if (sim.honks > 0) { ui.coach(null); this.teach = null; this.progress.data.taught = true; this.progress.save(); } return c.seen ? 0.6 : 1; }
    return 1;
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
    const gate = sim.fixed.find((f) => f.type === 'palang' && f.warn && f.t < 7.6);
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
    const g = m?.goal;
    const got = m && { selip: sim.selips >= g.n, kombo: sim.best >= g.n, klakson: sim.honks <= g.n, mulus: sim.crashes === 0, bersih: sim.scrapes + sim.crashes === 0, jepit: (this.tally.jepit || 0) >= g.n }[g.type];
    const mask = won ? 1 | (sim.t <= m.par ? 2 : 0) | (got ? 4 : 0) : 0;
    let cash = Math.round(sim.points / 100) * 100;
    if (m && won) { d.taught = true; const fresh = mask & ~p.starsOf(this.index); cash += [1, 2, 4].filter((b) => fresh & b).length * 3000; d.stars[this.index] = p.starsOf(this.index) | mask; for (let i = 0; i < this.index; i++) d.stars[i] = d.stars[i] || 0; }
    const points = Math.round(sim.points);
    const record = !m && points > d.best;
    if (!m) { if (record) { d.best = points; Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(points)).catch(() => {}); } d.far = Math.max(d.far, Math.round(sim.s)); }
    d.cash += cash; d.rides++;
    const errand = this.close();
    p.save(true);
    this.state = 'result';
    this.last_ = { m, won, mask, points, best: d.best, record, why: sim.why, part: m ? sim.s / m.len : 0, selips: sim.selips, combo: sim.best, t: sim.t, far: sim.s, cash, errand, nextOpen: m && this.index + 1 < this.config.missions.length };
    this.shot = null;
    this.ui.result(this.last_);
    if (won) [1, 2, 4].forEach((b, i) => { if (mask & b) this.sound.coin(0.3 + i * 0.22); });
    this.sound.scene({ song: this.song, crowd: 0.05 });
    this.sound.rev(0, false, true);
  }

  share() {
    if (!window.lib.share) return;
    const c = document.createElement('canvas');
    c.width = 720; c.height = 1080;
    const g = c.getContext('2d');
    this.stage.draw(this.sim, 0, { wear: this.outfit() });
    g.drawImage(this.view, 0, 0, this.view.width, this.view.height * (1080 / 1280), 0, 0, 720, 1080);
    const r = this.last_;
    g.textAlign = 'center'; g.lineJoin = 'round';
    g.font = "150px Shrikhand, serif"; g.lineWidth = 22; g.strokeStyle = '#2a1410'; g.fillStyle = '#ffc928';
    g.save(); g.translate(360, 210); g.rotate(-0.07); g.strokeText('Selap Selip', 0, 0, 660); g.fillText('Selap Selip', 0, 0, 660); g.restore();
    const line = r.m ? r.m.name + ' · ' + r.selips + ' selip' : number(r.points);
    g.font = "76px 'Titan One', sans-serif"; g.lineWidth = 16; g.fillStyle = '#fff'; g.strokeText(line, 360, 330, 660); g.fillText(line, 360, 330, 660);
    Promise.resolve(window.lib.share({ image: c, title: 'Selap Selip', description: r.m ? 'Antaran sampai, macet lewat!' : 'Skorku ' + number(r.points) + '. Berani selip?' })).catch(() => {});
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
        this.signs();
        if (sim.look().music !== this.song) this.air();
        if (this.dead) { this.dead -= real; if (this.dead <= 0) { this.finish(); } }
      }
      if (this.state === 'ride') { ui.tick(sim, this.m); this.sound.rev(sim.v, !sim.braking, !!this.dead && sim.state === 'habis'); }
    } else if (this.state === 'home') { this.menuRide(real); dt = real; view = 'rumah'; } else if (this.state === 'garage') { dt = real; sim.t += real; view = 'garasi'; }
    this.sound.tick(real);
    this.stage.draw(sim, dt || (this.state === 'pause' ? 0 : real * 0.3), { view, hide, wear: this.outfit() });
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
    this.input.off();
    document.removeEventListener('visibilitychange', this.hide);
    window.removeEventListener('keydown', this.esc); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake);
    this.editor?.close();
    this.sound.stop();
    window.lib.haptics?.stop?.();
    this.stage?.stop();
  }
}
void AREAS;
