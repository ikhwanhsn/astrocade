// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { KINDS, pickHat } from './hats.js';
import { Input } from './input.js';
import { Progress } from './progress.js';
import { CARS, RIDERS } from './riders.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { CONFETTI, Stage } from './stage.js';
import { UI } from './ui.js';
import { WORLDS, lapOf, worldOf } from './worlds.js';
import { comma, hatName, page, place, say } from './words.js';

const AUTO = 7;
export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; if (!this.config.extra) this.config.extra = {}; this.progress = new Progress(); page(); this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.input = new Input(document.getElementById('game'), (at) => this.ui.thumb(this.state === 'play' ? at : null)); this.input.tap = () => { if (this.state === 'home') { this.sound.start(); this.go(); } else if (this.state === 'fell' && this.since > 0.9) { this.sound.start(); this.act('again'); } };
    this.state = 'load'; this.slow = 1; this.times = []; this.frame = this.frame.bind(this); this.since = 0; this.chain = 0;
  }
  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
    this.stage = new Stage(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q)); await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply();
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide); this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if (e.key === 'Enter' && this.state === 'fell') this.act('again'); if (e.key === 'Enter' && this.state === 'card') this.act('next'); }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.state = 'edit'; this.editor.open(); } else this.home();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }
  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }

  // A new trip. Everyone from the last one stays at the sight; Grandma always finds someone to sit on.
  make(daily = null) {
    const d = this.data; const trip = daily ? daily.trip : this.trip ?? d.trip; this.trip = null; this.daily = daily; const crew = daily ? [daily.only, daily.only, daily.only] : [d.runs ? ['grandpa', 'hen', 'goat', 'strong', 'sumo'][(trip + d.runs) % Math.min(5, 1 + trip)] : 'grandpa']; if (!daily && lapOf(trip)) crew.push('goat');
    this.sim = new Sim({ trip, seed: daily ? daily.seed : 1 + ((trip * 3 + (d.stars[trip] ? d.runs : 0)) % 97), tuning: this.config.tuning, car: d.car, start: crew, extra: this.config.extra[worldOf(trip).id] || [], ride: daily ? 0 : d.ride, only: daily ? daily.only : null, streak: daily ? 1 : d.streak, hats: daily ? [] : d.tower, on: (type, x) => this.happen(type, x) }); this.sim.base = d.wear; this.drops = 0; this.stage.enter(this.sim); this.beat = this.sim.ride >= this.data.best; this.mark_ = this.beat ? 0 : this.data.best;
  }
  home() { this.state = 'home'; this.input.on = false; this.make(); this.ui.home(this.data, this.progress.today); this.sound.scene(false, true); this.sound.rate = 1; this.slow = 1; this.sound.motor(0); }
  // From standing to driving without a cut: the first touch is already the drive.
  go(voice = 'voice_whee') { this.state = 'play'; this.sim.go = true; this.input.clear(); this.input.on = true; this.input.resume(); this.ui.play(this.sim, this.mark_); this.sound.scene(true); this.sound.horn(); this.sound.play(voice, 0.8, 0); this.buzz('success'); this.slow = 1; this.since = 0; const { met } = this.data; this.lesson = !met.includes('under'); }
  pop(text, s, x, y = 2, cls = '') { const p = this.stage.spotOn(s, x, y); if (p[2] < 1) this.ui.pop(text, p[0], p[1], cls); }
  popCar(text, cls = 'gold') { this.pop(text, this.sim.s, this.sim.x, 3 + this.sim.tall * 0.8, cls); }

  happen(type, d) {
    const { stage, sound, ui, sim } = this; if (!sim) return; const { met } = this.data;
    if (type === 'coin') { const now = performance.now(); this.chain = now - (this.chainAt || 0) < 700 ? this.chain + 1 : 0; this.chainAt = now; sound.coin(this.chain); const [x, y, z] = stage.at(d.c.s, d.c.x, 0.9 + d.c.y); stage.burst(x, y, z, 4, { speed: 3, colors: [[1, 0.85, 0.3], [1, 1, 0.8]], size: 0.28, life: 0.35, shape: 4, ...stage.along(sim.v) }); }
    if (type === 'jump') { sound.boing(d.vy > 12 ? 0.8 : 1); stage.jv += 3; this.buzz('tap'); if (d.o.type === 'geyser') ui.say(say('air'), 800); if (d.vy > 10.5) { this.slow = 0.5; sound.play('voice_whee', 0.9, 2500); ui.say(say('air'), 1000, 'huge'); } }
    if (type === 'lift' && sim.pile.length) sound.hop(1);
    if (type === 'land') { sound.land(d.hard); stage.jv -= 1.6 + d.hard * 0.16; stage.shake = Math.max(stage.shake, Math.min(1, d.air * 0.55)); this.buzz('thud'); const [x, y, z] = stage.at(sim.s, sim.x, 0.2); stage.burst(x, y, z, 14, { speed: 4, colors: [stage.look.land[2], [1, 1, 1]], size: 0.6, life: 0.5, shape: 1, up: 0.4, drop: 1, drag: 2, ...stage.along(sim.v * 0.8) }); }
    if (type === 'soft') { sound.crunch(); stage.fling(d.o, 0.7); stage.shake = Math.max(stage.shake, 0.35); stage.boom(d.o, 12, { colors: [[1, 0.88, 0.4], [1, 1, 1], stage.look.land[0]] }); this.buzz('tap'); if (d.eat) { this.pop('+2', d.o.s, d.o.x, 2, 'small'); } }
    if (type === 'smash') { sound.crunch(); sound.coin(this.chain); stage.fling(d.o, 1.4); stage.shake = Math.max(stage.shake, 0.5); stage.boom(d.o, 20, { colors: [[1, 0.85, 0.3], [1, 1, 1], [1, 0.5, 0.3]], shape: 4 }); this.buzz('thud'); this.pop('+2', d.o.s, d.o.x, 2, 'gold'); }
    if (type === 'roar') { sound.roar(); stage.fling(d.o, 1.5); stage.shake = 0.6; this.popCar(say('roar')); }
    if (type === 'hit') { sound.thud(1.2); sound.play('sfx_crash', 0.9, 100); stage.shake = 1; stage.jv -= 4; stage.fling(d.o, 1); stage.boom(d.o, 18, { colors: [[1, 1, 1], [1, 0.8, 0.3]], shape: 4 }); this.slow = 0.25; this.buzz('error'); this.pop(say('bonk'), d.o.s, d.o.x, 2.4, 'gold'); }
    if (type === 'tough') this.popCar(say('tough'), 'small'); if (type === 'armor') this.popCar(say('armor')); if (type === 'toss') { stage.toss(d.id, d.u, d.h, d.dir); sound.whistle(); }
    if (type === 'near') { sound.near(); this.pop(say('near'), d.o.s, d.o.x, 1.8, 'small'); this.buzz('tick'); }
    if (type === 'saved') { sound.saved(); this.popCar(say('saved')); this.buzz('success'); if (!met.includes('under')) met.push('under'); this.lesson = false; }
    if (type === 'slip') { sound.slip(); sound.play('voice_help', 1, 1500); this.slow = 0.22; stage.shake = 0.5; ui.say(say('slip'), 900, 'huge'); this.buzz('warning'); this.ski = 0; }
    if (type === 'grip') { sound.play('voice_whoa', 0.9, 3500); } if (type === 'hop') sound.hop(3);
    if (type === 'climbed') { sound.climb(); sound.play('voice_back', 1, 2500); this.popCar(say('climbed')); ui.hint(''); this.buzz('success'); if (!met.includes('tow')) met.push('tow'); }
    if (type === 'catch') { sound.saved(); ui.say(say('caught'), 1000, 'huge'); this.slow = 0.4; this.buzz('success'); }
    if (type === 'turbo') { sound.turbo(); sound.play('voice_faster', 1, 2000); sound.rate = 1.16; ui.say(say('turbo'), 1300, 'huge'); this.slow = 0.35; stage.shake = 0.7; this.buzz('success'); }
    if (type === 'calm') sound.rate = 1;
    if (type === 'board') { sound.board(); if (d.id === 'cow') sound.moo(); if (d.id === 'hen') sound.cluck(); ui.joined(d.id); this.slow = d.how === 'scoop' ? 0.35 : 0.6; if (d.how === 'scoop') this.popCar(say('cow')); this.buzz('success'); if (!met.includes(d.id)) met.push(d.id); if (!met.includes('gate') && d.how === 'gate') met.push('gate'); }
    if (type === 'streak') { this.popCar(say('neat') + ' ×' + sim.streak); sound.star(Math.min(2, sim.streak - 2)); this.buzz('success'); }
    if (type === 'wish') { ui.wish(d); sound.hop(4); this.buzz('tick'); this.next = pickHat(sim.road.world.id, this.data.hats, sim.hats[sim.hats.length - 1], Math.random); stage.hat(this.next); }
    if (type === 'nearly') ui.left(d.n); if (type === 'sulk') ui.wish(d, 'no');
    if (type === 'granted') this.dress(d);
    if (type === 'egg') { sound.cluck(); this.popCar('+3', 'small'); } if (type === 'toot') { sound.tuba(); this.popCar(say('toot')); } if (type === 'thud') { const far = d.o.s - sim.s; if (far < 60) { sound.thud(Math.max(0.2, 1 - far / 60)); stage.boom(d.o, 8, { colors: [stage.look.land[1], [1, 1, 1]], shape: 1, size: 0.6 }); stage.shake = Math.max(stage.shake, 0.3); } }
    if (type === 'whale') sound.moo(); if (type === 'teeter') { sound.play('voice_whoa', 0.9, 2500); this.buzz('warning'); } if (type === 'back') { sound.saved(); this.popCar(say('saved')); }
    if (type === 'point') { this.progress.save(); } if (type === 'over') this.lost(d.why); if (type === 'arrive') this.arrived();
  }

  // A wish came true: a hat falls out of the sky onto the pile on her head.
  dress({ pay }) {
    const { sim, stage, sound, ui, data } = this; const id = this.next; const fresh = !data.hats.includes(id); sim.hats.push(id); if (fresh) data.hats.push(id); data.most = Math.max(data.most, sim.hats.length); stage.drop = 0; ui.wish(null); sound.wish(sim.hats.length); sound.play('voice_whee', 0.8, 5000); this.buzz('success');
    if (fresh) ui.hatOn(id, data.hats.length); this.popCar((fresh ? '' : hatName(id) + ' ') + '+' + pay); const h = stage.head; stage.burst(h.x, h.y + 1.2, h.z, 22, { speed: 6, colors: CONFETTI, size: 0.32, life: 0.9, shape: 4, ...stage.along(sim.v) });
  }

  lost(why) {
    const { sim, stage, sound } = this; this.hatsLost = sim.hats.length; stage.scatter(sim); this.ui.wish(null); this.state = 'falling'; this.since = 0; this.drops++; this.input.clear(); this.input.on = false; this.ui.hint(''); this.ui.thumb(null); sound.over(); sound.play('voice_help', 1, 900); sound.scene(false, true); sound.rate = 1; this.slow = 0.35; this.shot = null; this.buzz('error');
    const p = sim.road.at(sim.s, sim.x); const f = stage.along(sim.v * 0.55); const out = why === 'edge' ? Math.sign(sim.x) * 3 : 0; const side = [Math.cos(p.a), Math.sin(p.a)]; let y = sim.y + stage.roof;
    if (why !== 'rope') { for (const q of sim.pile) { const w = out + (Math.random() - 0.5) * 7; stage.doll(q.id, p.x + side[0] * q.u, y, p.z + side[1] * q.u, f.vx + side[0] * w, 11 + Math.random() * 5, f.vz + side[1] * w); y += q.h; } }
    const w = sim.tow; const g = sim.mode === 'tow' ? sim.road.at(sim.s - w.back, w.x) : p; const doll = stage.doll('grandma', g.x, sim.mode === 'tow' ? g.y + w.y + 0.3 : y, g.z, f.vx * (sim.mode === 'tow' ? 0.6 : 1) + side[0] * out, 13, f.vz * (sim.mode === 'tow' ? 0.6 : 1) + side[1] * out); if (why === 'rope') doll.floor = g.y + 0.1; stage.over = doll;
  }
  // The end of a ride, whatever stopped it, counts for the longest one.
  record() { const m = Math.floor(this.sim.ride); if (this.daily || m <= this.data.best) return false; this.data.best = m; this.ranked = null; Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(m)).then((r) => { this.ranked = r && r.userRank; }).catch((e) => window.lib.log('score not sent: ' + e.message)); return true; }
  fell() { const { sim, data } = this; const had = data.best; const record = this.record(); if (!this.daily) data.tower = []; data.ride = 0; data.streak = 1; data.runs++; this.state = 'fell'; this.since = 0; this.outcome = { kind: 'fell', ride: Math.floor(sim.ride), best: had, record, hats: this.hatsLost, most: data.most, left: Math.max(1, Math.ceil(sim.road.end - sim.s)) }; this.progress.save(); this.ui.fell(this.outcome); }

  arrived() {
    const { sim, data, stage } = this; this.state = 'arrive'; this.since = 0; this.input.clear(); this.input.on = false; this.sound.win(); this.sound.play('sfx_cheer', 0.9); this.sound.play('voice_made', 1, 0); this.sound.rate = 1; this.ui.hint(''); this.ui.wish(null); this.ui.say(say('arrived'), 1800, 'huge'); this.buzz('success'); if (sim.mode !== 'roof') { sim.mode = 'roof'; sim.top = sim.layer('grandma'); } sim.turbo = 0; stage.party = 1; for (let i = 0; i < 5; i++) { const [x, y, z] = stage.at(sim.s + 6 + i * 4, (i % 2 ? 1 : -1) * 4, 3); stage.burst(x, y, z, 24, { speed: 8, colors: CONFETTI, size: 0.36, life: 2.2, drop: 7, drag: 1.4 }); }
    const trip = sim.trip; const stars = 1 | (sim.pile.length >= 3 ? 2 : 0) | (this.drops || sim.falls ? 0 : 4); const fare = sim.pile.reduce((n, p) => n + (p.id === 'grandpa' ? 25 : 10), 0) * sim.streak; const earned = sim.coins + fare + (this.daily ? this.daily.pay : 0); this.record(); data.coins += earned; data.runs++; if (this.daily) { data.days = this.daily.day; data.day = this.daily.on; } else { data.stars[trip] = (data.stars[trip] || 0) | stars; data.far = Math.max(data.far, trip + 1); if (trip >= data.trip) data.trip = trip + 1; data.ride = Math.floor(sim.ride); data.streak = sim.streak; data.tower = sim.hats.slice(-99); }
    this.outcome = { kind: 'card', trip, stars, earned, coins: data.coins, car: this.progress.nextCar(), riders: sim.pile.length, daily: !!this.daily, ride: Math.floor(sim.ride), days: data.days, nextTrip: data.trip }; this.progress.save();
  }
  // Copies the scene out of the canvas in the same breath as it is drawn
  snap(w, h, cx = 0.5, cy = 0.5, k = 1) { this.stage.draw(this.sim, 0, NOTHING); const g = this.stage.gl.domElement; const c = document.createElement('canvas'); c.width = w; c.height = h; const fit = Math.min(g.width / w, g.height / h) * k; const sw = w * fit; const sh = h * fit; c.getContext('2d').drawImage(g, Math.max(0, Math.min(g.width - sw, g.width * cx - sw / 2)), Math.max(0, Math.min(g.height - sh, g.height * cy - sh / 2)), sw, sh, 0, 0, w, h); return c; }

  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.input.clear(); this.ui.say(''); this.ui.hint(''); this.ui.pause(this.data.set, true); this.sound.scene(false, true); this.sound.motor(0); }
  act(a, of) {
    if (!a) return; this.sound.start(); this.sound.tap(); this.buzz('tick'); if (this.editor) { this.editor.act(a, of); return; } this.still = true;
    if (a === 'pause') this.pause();
    if (a === 'resume') { this.ui.play(this.sim, this.mark_); this.ui.wish(this.sim.whim); this.state = 'play'; this.input.clear(); this.input.on = true; this.input.resume(); this.sound.scene(true); this.hold = 0.5; }
    if (a === 'again') { this.sim.again(); this.beat = !this.data.best; this.mark_ = this.data.best; this.stage.fresh(); this.go('voice_again'); }
    if (a === 'next') { if (this.outcome.daily) this.home(); else this.begin(); } if (a === 'retry') { const { trip } = this.sim; if (this.daily) this.begin(this.daily); else { if (this.state === 'pause') { this.data.ride = 0; this.data.streak = 1; this.data.tower = []; } this.trip = trip; this.begin(); } }
    if (a === 'hats') { this.leave(); this.state = 'menu'; this.sheet = this.stage.sheet(KINDS.filter((id) => this.data.hats.includes(id)), 4, 140); this.ui.hats(this.data, this.sheet); } if (a === 'wear') { this.data.wear = this.data.wear === of ? '' : of; this.sim.base = this.data.wear; this.progress.save(); this.ui.hats(this.data, this.sheet); this.ui.screen.querySelector('.panel').classList.add('still'); this.ui.screen.querySelector('.veil').classList.add('still'); }
    if (a === 'daily') this.begin(this.progress.today); if (a === 'trip') { this.trip = Number(of); this.begin(); }
    if (a === 'home') this.home(); if (a === 'settings') { this.from = 'home'; this.state = 'menu'; this.ui.pause(this.data.set, false); }
    if (a === 'flip') { this.data.set[of] = !this.data.set[of]; this.apply(); this.progress.save(); this.ui.pause(this.data.set, this.state === 'pause', true); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'garage') { this.leave(); this.state = 'garage'; this.show = this.progress.nextCar() && this.data.coins >= CARS[this.progress.nextCar()].price ? this.progress.nextCar() : this.data.car; this.garage(); } if (a === 'look') { this.show = of; this.garage(); } if (a === 'drive') { this.data.car = of; this.progress.save(); this.home(); }
    if (a === 'buy' && !this.data.cars.includes(of) && this.data.coins >= CARS[of].price) { this.data.coins -= CARS[of].price; this.data.cars.push(of); this.data.car = of; this.progress.save(); this.sound.buy(); this.sound.play('sfx_cheer', 0.7); this.buzz('success'); this.garage(); const [x, y, z] = this.stage.at(this.sim.s, 0, 3); this.stage.burst(x, y, z, 40, { speed: 7, colors: CONFETTI, size: 0.3, life: 1.6, drop: 7, drag: 1.2 }); }
    if (a === 'list') { this.leave(); this.state = 'menu'; this.ui.page = undefined; this.ui.list(this.data); } if (a === 'page') { const cur = this.ui.page ?? Math.floor(this.data.trip / 12) * 12; this.ui.page = Math.max(0, Math.min(Math.floor(this.data.far / 12) * 12, cur + Number(of))); this.ui.list(this.data); } if (a === 'board') { this.leave(); this.board(); } if (a === 'back') { if (this.from === 'card') { this.state = 'card'; this.card(); } else if (this.from === 'fell') { this.state = 'fell'; this.ui.fell(this.outcome); } else this.home(); } if (a === 'share') this.share();
  }
  leave() { if (['home', 'card', 'fell'].includes(this.state)) this.from = this.state; }
  begin(daily = null) { this.make(daily); this.go(); }
  garage() { const still = this.state === 'garage' && !!this.ui.screen.querySelector('.shelf'); if (this.from !== 'home' || this.sim.go) { this.from = 'home'; this.make(); } this.sim.carId = this.show; this.stage.snap = true; this.ui.garage(this.data, this.show); if (still) this.ui.screen.querySelector('.panel').classList.add('still'); }
  async board() { this.state = 'menu'; this.ui.board(null); try { const r = await window.lib.getTopNEntriesFromLeaderboard(10); if (this.state === 'menu') this.ui.board((r && r.entries) || [], r && r.userRank); } catch (e) { if (this.state === 'menu') this.ui.board([], null); } }
  card() { this.since = 0; this.ui.card_({ ...this.outcome, photo: this.photo, coins: this.data.coins, car: this.progress.nextCar() }); }

  // A postcard to send: from the place she reached, or of the moment she left
  share() {
    const o = this.outcome; const won = o.kind === 'card'; const src = won ? this.photo : this.shot; const c = document.createElement('canvas'); c.width = 720; c.height = 960; const x = c.getContext('2d'); x.fillStyle = won ? '#ffc92e' : '#ff6a7a'; x.fillRect(0, 0, 720, 960); x.save(); x.translate(360, 500); x.rotate(-0.035); x.fillStyle = '#2a1a30'; x.fillRect(-326, -350, 652, 700); x.fillStyle = '#fffaf0'; x.fillRect(-318, -342, 636, 684); if (src) x.drawImage(src, -296, -320, 592, 640); x.restore();
    const text = (s, size, y, color, max = 660) => { x.textAlign = 'center'; do { x.font = size + "px 'Titan One', sans-serif"; size -= 2; } while (x.measureText(s).width > max && size > 20); x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#2a1a30'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y); };
    if (won) { text(say('greet'), 52, 76, '#fff'); text(place(worldOf(o.trip).id) + '!', 78, 146, '#ffe06a'); } else { text(say('fell'), 64, 84, '#fff'); text(comma(o.ride) + ' m', 84, 160, '#ffe06a'); } text(say('logo') + ' ' + say('logo2'), 50, 922, '#fff');
    this.sent = c; Promise.resolve(window.lib.share?.({ image: c, title: (won ? say('share1', { n: o.riders }) : say('share2', { n: comma(o.ride) })).slice(0, 48), description: say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return; const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.stage.scale; if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { stage, sim, ui } = this; if (this.state === 'edit') { this.editor.draw(dt); return; } this.since += dt; let speed = 1; let idle = false;
    if (this.state === 'play') {
      this.slow += (1 - this.slow) * Math.min(1, dt * (this.slow < 0.5 ? 2.2 : 3.4)); speed = this.slow; if (this.hold > 0) { this.hold -= dt; speed = 0; }
      const want = this.input.want(sim.x, sim.r_ ? sim.r_.w : 4.6, dt * speed); if (this.since < 2.5 && this.input.id === null) want.on = true; if (speed) sim.step(dt * speed, want); if (this.state === 'play') { this.teach(); ui.tick(sim, this.mark_); const { head } = stage; if (sim.whim) { const [hx, hy] = stage.spot(head.x, head.y, head.z); ui.wishAt(hx, hy); } this.sound.motor(sim.v); if (!this.beat && this.mark_ && sim.ride > this.mark_ && !this.daily) { this.beat = true; ui.say(say('record'), 1300, 'huge'); this.sound.win(); } }
    } else if (this.state === 'falling') { speed = this.since < 0.9 ? 0.4 : 0.8; sim.step(dt * speed, null); if (!this.shot && this.since > 1.6) this.shot = this.snap(592, 640, 0.5, 0.42, 0.95); if (this.since > 2) this.fell(); } else if (this.state === 'fell') { speed = 0.7; }
    else if (this.state === 'arrive') { sim.step(dt, null); this.sound.motor(sim.v > 1 ? sim.v : 0); if (this.since > 2.9) { this.photo = this.snap(570, 490, 0.5, 0.47, 1); this.state = 'card'; this.still = false; const d = document.createElement('div'); d.className = 'flash'; ui.pops.append(d); this.card(); ui.pops.append(d); setTimeout(() => d.remove(), 500); [0, 1, 2].forEach((i) => { if (this.outcome.stars & [1, 2, 4][i]) setTimeout(() => this.sound.star(i), 400 + i * 280); }); this.sound.scene(false, true); } }
    else if (this.state === 'card') { sim.step(dt, null); if (!this.still && !this.outcome.daily) { ui.auto(Math.min(1, this.since / AUTO)); if (this.since > AUTO) this.act('next'); } else ui.auto(0); }
    else if (['home', 'menu', 'garage'].includes(this.state)) { idle = !sim.go; if (idle) sim.step(dt, null); }
    stage.draw(sim, this.state === 'pause' ? 0 : dt * speed, { hurry: speed, idle }); this.sound.tick_(dt);
  }
  // Says one thing at a time, and only until it has been done once.
  teach() {
    const { sim, ui } = this; const { met } = this.data; if (sim.mode === 'tow' && !met.includes('tow')) return ui.hint(say('straight'), 0, true); if (sim.teeter > 0) return ui.hint(say('edge'), sim.x > 0 ? -1 : 1); if (!met.includes('under') && sim.lean > 0.5 && sim.mode === 'roof') return ui.hint(say('under'), sim.top.u > 0 ? 1 : -1); const g = sim.road.gates[sim.gn]; if (!met.includes('gate') && g && g.s - sim.s < 45) return ui.hint(say('pick')); if (!this.data.runs && this.since < 3 && sim.ride < 60) return ui.hint(say('hold')); return ui.hint('');
  }
  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.editor?.close(); this.sound.stop(); this.ui.stop(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); this.stage?.gl.dispose(); }
}
const NOTHING = {};
export { RIDERS, WORLDS };
