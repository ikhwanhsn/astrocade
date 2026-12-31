// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { HATS, SUITS } from './grandpa.js';
import { Input } from './input.js';
import { COUNT, PLACES, PRESENTS } from './places.js';
import { Progress, lapOf } from './progress.js';
import { Scene } from './scene.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { comma, hole, page, place, say } from './words.js';

const PARTY = ['#ffd23a', '#ff8fb8', '#7fd0f5', '#7be05a', '#fff'];

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; this.progress = new Progress(); page(); this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.input = new Input(document.getElementById('game'), { down: (x, y) => this.down(x, y), move: (x, y) => this.move(x, y), up: () => this.up() }); this.state = 'load'; this.times = []; this.frame = this.frame.bind(this);
  }
  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {}); this.scene = new Scene(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.scene.quality(Number(q));
    await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply(); this.dress();
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide); this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if (e.key === 'Enter' && this.state === 'result' && !e.repeat) { if (!this.outcome.won) this.act('again'); else if (!this.outcome.offer.length) this.act('next'); } }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.state = 'edit'; this.editor = new Editor(this); this.editor.open(); } else this.home(); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }
  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  dress() { this.scene.g.hat = this.data.hat; this.scene.g.suit = this.data.suit; }

  // ---- a climb. keep: the points of the run so far go on.
  fresh(n, { daily = false, keep = false } = {}) {
    const p = this.data; const day = this.progress.today; this.daily = daily; if (!keep) this.run = 0; this.n = daily ? COUNT + (day % COUNT) : n; const seed = daily ? day : (Math.random() * 1e9) | 0; const first = n === 0 && p.far === 0 && !daily;
    this.sim = new Sim(this.n, { seed, cards: { ...p.cards }, ease: daily ? 0.75 : Math.max(0.55, 1 - 0.11 * p.fails), first, present: PRESENTS.find((q) => !p.met.includes('p:' + q)), extra: this.config.extra[PLACES[this.n % COUNT].id] || [], tuning: this.config.tuning, on: (type, d) => this.happen(type, d) }); this.scene.enter(this.sim); this.score = this.run; this.slowT = 0; this.stillT = 0; this.photo = null; this.photoN = -1; this.photoOf = null; this.lastPull = 0; this.shown = {}; this.cleanT = -9;
  }
  home() { this.state = 'home'; this.input.clear(); this.fresh(this.data.room); this.ui.title(this.data, this.data.day !== this.progress.today && this.data.far > 1); this.sound.scene(false, true); }
  begin() { this.state = 'play'; this.data.runs++; this.ui.duck = this.data.ducks[this.data.ducks.length - 1]; this.ui.play(this.sim); this.sound.rate = 1; this.sound.scene(true); }
  enter(n, o = {}) { if (!o.daily) this.data.room = n; this.fresh(n, o); this.begin(); this.ui.flash(); this.sound.whoosh(1); const lap = lapOf(this.n); const { twist } = this.sim; const head = o.daily ? say('daily') : (lap && n % COUNT === 0 ? say('lap', { n: lap + 1 }) + '<br>' : '') + place(PLACES[this.n % COUNT].id); this.ui.say(head + (twist ? '<br><span class="got">' + say(twist) + '</span>' : ''), twist ? 2200 : 1300); }

  // ---- the thumb
  down(x, y) { if (this.state === 'home') { this.sound.start(); this.begin(); } if (this.state !== 'play') return; const [wx] = this.scene.toWorld(x, y); this.sim.press(wx, -y); this.fingerX = wx - x; if (this.sim.cram && this.sim.cram.hold) this.sound.creak(0.3); }
  move(x, y) { if (this.state === 'play') this.sim.drag(x + (this.fingerX || 0), -y); }
  up() { if (this.state === 'play') this.sim.release(); }

  at(o, dy = 0) { return this.scene.spot(o.x, o.y + dy); }
  pop(html, o, dy, cls) { const [x, y] = this.at(o, dy); this.ui.pop(html, x, y, cls); }
  happen(type, d) { if (this.sim && this['on_' + type]) this['on_' + type](d, this.sim, this.scene, this.sound, this.ui); }
  met(id) { if (this.data.met.includes(id)) return false; this.data.met.push(id); return true; }

  // ---- what each event of the rules looks, sounds and feels like
  on_pop({ h, s }, sim, scene, sound) { scene.feel('pop', 1.4); sound.cork(s); if (s > 0.55) sound.play(Math.random() < 0.5 ? 'voice_whee' : 'voice_woohoo', 0.8, 5200); this.buzz(s > 0.7 ? 'thud' : 'tap'); scene.burst(h.x, h.y, 6 + s * 10, { speed: 300 + s * 420, colors: ['#fff', '#ffe07a'], size: 8, shape: 'star', life: 0.5 }); scene.ring(h.x, h.y, '#fff', 90 + s * 90); scene.shake = Math.max(scene.shake, s * 0.55); this.met('pull'); }
  on_slack(d, sim, scene, sound) { sound.boing(); }
  sticker(kind, sim, ui, sound) { if (this.data.album.includes(kind)) return false; this.data.album.push(kind); ui.fresh(say('stuck', { x: hole(kind) })); sound.treat(); return true; }
  on_stuck({ h, v, fresh, drop }, sim, scene, sound, ui) { sound.squelch(); sound.play('sfx_squeeze', 0.5, 900); const hard = Math.min(1, Math.abs(v) / 900); scene.shake = Math.max(scene.shake, 0.2 + hard * 0.3); this.stillT = 0.03 + hard * 0.03; this.buzz('tap'); scene.feel(drop ? 'dizzy' : hard > 0.7 ? 'dizzy' : 'ok', 0.8); scene.burst(h.x, h.y, 5, { shape: 'puff', size: 16, speed: 170, g: 0, life: 0.4 }); const isNew = this.sticker(h.kind, sim, ui, sound); if (fresh && !isNew) this.pop('+10', h, 90); if (isNew) sound.play('voice_oof', 0.8, 2500); this.kept(h, isNew ? 3 : 1); }
  on_clean({ h, n, pts }, sim, scene, sound, ui) { sound.clink(n * 2); sound.clink(n * 2 + 2); sound.whoosh(0.7); this.buzz('success'); scene.pass = { id: h.id, x: h.x, y: h.y, t: 0.22 }; scene.feel('joy', 0.9); this.slowT = Math.max(this.slowT, n < 4 ? 0.13 : 0.06); scene.burst(h.x, h.y, 14, { speed: 520, colors: PARTY, shape: 'star', size: 11, life: 0.7 }); scene.ring(h.x, h.y, '#ffd23a', 170); this.pop(sim.t - this.cleanT < 0.45 ? '+' + pts : (n > 3 ? say('super') : say('clean')) + '<br>+' + pts, h, 40, 'gold'); this.cleanT = sim.t; ui.thump(); this.sticker(h.kind, sim, ui, sound); if (n === 5) sound.play('voice_woohoo', 0.9, 3000); }
  on_rim({ h, shut }, sim, scene, sound) { sound.bonk(); this.buzz('tap'); this.stillT = 0.04; scene.feel('dizzy', 0.7); scene.g.spin = Math.sign(sim.body.vx || 1) * 5; scene.shake = Math.max(scene.shake, 0.4); scene.burst(sim.body.x, sim.body.y, 7, { shape: 'star', colors: ['#ffd23a', '#fff'], speed: 360, size: 10 }); if (shut) this.pop(say('shut'), h, 60); }
  on_wall({ side, v }, sim, scene, sound) { sound.boing(); scene.shake = Math.max(scene.shake, 0.18); scene.g.spin = -side * v * 0.005; }
  on_bump(m, sim, scene, sound) { sound.bonk(); sound.boing(); this.buzz('tap'); this.stillT = 0.035; scene.g.spin = 5 * Math.sign(sim.body.vx || 1); scene.shake = Math.max(scene.shake, 0.4); scene.burst(m.x, m.y, 9, { shape: 'star', colors: ['#ffd23a', '#fff'], speed: 420, size: 10 }); }
  on_toot({ x, y }, sim, scene, sound) { sound.poot(); this.buzz('tap'); scene.feel('pop', 0.7); scene.burst(x, y - 60, 12, { shape: 'puff', colors: ['#b7e07a', '#d8f0a0', '#8fc94a'], size: 24, speed: 260, g: -120, life: 0.6 }); this.met('toot'); }
  on_empty(d, sim) { if (sim.t - (this.emptyT || -9) > 1) { this.emptyT = sim.t; this.pop(say('empty'), sim.body, 90); } }
  on_food(f, sim, scene, sound) { sound.gulp(); scene.burst(f.x, f.y, 6, { colors: ['#ffd23a', '#ff8fb8', '#fff'], size: 7, speed: 220, life: 0.45 }); this.pop('+2', f, 20); }
  on_ate(h, sim, scene, sound) { sound.crunch(0.4); scene.burst(h.x, h.y, 16, { colors: ['#e2a457', '#ff8fc0', '#ffe07a'], size: 11, speed: 420, shape: 'paper' }); this.pop(say('gulp'), h, -60); }
  on_wear(h) { this.pop(say('wore'), h, 80); }
  on_gold(g, sim, scene, sound, ui) { sound.win(); this.buzz('success'); scene.burst(g.x, g.y, 24, { shape: 'star', colors: ['#ffd23a', '#fff3b0'], speed: 560, size: 13, life: 0.9 }); this.pop(say('golden') + '<br>+50', g, 30, 'big'); ui.thump(); }
  on_present({ g, what }, sim, scene, sound, ui) { this.met('p:' + what); sound.win(); sound.up(); this.buzz('success'); ui.say(say(what === 'duck' ? 'rubber' : what), 1500, 'gold'); scene.burst(g.x, g.y, 34, { shape: 'paper', colors: PARTY, speed: 700, size: 12, life: 1.2 }); scene.ring(g.x, g.y, '#ffd23a', 230); this.slowT = 0.25; scene.shake = 0.6; }
  on_burp(why, sim, scene, sound, ui) { if (why === 'full') { sound.play('sfx_burp', 1, 300); ui.say(say('burp'), 1300, 'huge'); } else { sound.up(); ui.say(say('hot'), 900, 'gold'); } this.buzz({ intensity: 1, duration: 600 }); scene.shake = 1; this.slowT = 0.2; }
  on_burpEnd(d, sim, scene) { scene.feel('joy', 0.8); }
  on_shot(h, sim, scene, sound) { sound.boom(); this.buzz('thud'); scene.shake = Math.max(scene.shake, 0.7); scene.burst(h.x, h.y + 30, 16, { shape: 'puff', colors: ['#fff', '#ffd9a0'], size: 26, speed: 420, g: 0, life: 0.6 }); }
  on_crumble(h, sim, scene, sound) { sound.poot(); scene.burst(h.x, h.y, 18, { shape: 'puff', size: 30, speed: 300, g: 0, life: 0.7 }); scene.feel('fall', 1); this.pop(say('broke'), h, 60); }
  on_duck(d, sim, scene, sound, ui) { sound.squeak(); sound.splash(); this.buzz('warning'); ui.say(say('duck'), 1300, 'gold'); scene.burst(sim.body.x, sim.body.y, 24, { shape: 'puff', size: 22, speed: 520, g: 500, life: 0.8 }); scene.burst(sim.body.x, sim.body.y, 6, { shape: 'star', colors: ['#ffd23a'], size: 14, speed: 420 }); scene.feel('pop', 1); scene.shake = 0.8; this.slowT = 0.15; }
  on_cram(c, sim, scene, sound, ui) { sound.squelch(); sound.play('sfx_squeeze', 0.8, 300); scene.focus = 1; scene.shake = 0.6; this.buzz('thud'); this.kept({ kind: sim.p.end }, 5, 0.7); if (!this.sticker(sim.p.end, sim, ui, sound)) ui.say(say('squeeze'), 1100, 'gold'); }
  on_heave({ good, c }, sim, scene, sound) { const x = 360; const y = sim.top; scene.endWob = good ? 9 : 5; sound.squelch(); if (good) { sound.clink(6 + c.great * 3); sound.clink(9 + c.great * 3); } sound.beep(150 + c.done * 34, 0.16, { type: 'square', gain: 0.05, to: 240 + c.done * 40 }); this.buzz(good ? 'thud' : 'tap'); this.stillT = good ? 0.05 : 0.02; scene.shake = Math.max(scene.shake, good ? 0.6 : 0.3); scene.burst(x, y, good ? 14 : 5, { shape: 'star', colors: good ? PARTY : ['#fff'], speed: good ? 520 : 300, size: 11, up: 2.6 }); this.pop(say(good ? 'perfect' : 'ok'), { x, y }, 210, good ? 'gold' : ''); }
  on_slip(c, sim, scene, sound) { sound.boing(); this.pop(say('slip'), { x: 360, y: sim.top }, 210, 'blue'); }
  on_won(c, sim, scene, sound) { scene.focus = 0; scene.endWob = 14; sound.cork(1); sound.play('sfx_pop', 1, 100); sound.boom(); this.buzz([{ intensity: 1, sharpness: 0.2, duration: 300 }, { intensity: 1, sharpness: 0.9, delay: 80 }]); this.slowT = 0.55; scene.shake = 1.3; scene.burst(360, sim.top, 60, { shape: 'paper', colors: PARTY, speed: 1050, size: 13, life: 1.8, up: 1.9 }); scene.burst(360, sim.top, 20, { shape: 'star', colors: ['#ffd23a', '#fff'], speed: 800, size: 16, life: 1, up: 2.4 }); scene.ring(360, sim.top, '#fff', 380); sound.play('voice_woohoo', 1, 1200); this.finish(1.35); }
  on_washed(d, sim, scene, sound) { scene.focus = 0; if (!this.photo) this.kept({ kind: sim.last.kind }, 0, 0.25); sound.play('sfx_wash', 1, 300); sound.splash(); sound.over(); this.buzz('error'); scene.burst(sim.body.x, sim.body.y, 26, { shape: 'puff', size: 24, speed: 520, g: 400, life: 0.9 }); this.slowT = 0.25; this.finish(1.15); }

  // Keep a picture of the silliest place he got stuck in.
  kept(h, worth, wait = 0.35) { if (worth < this.photoN) return; this.photoN = worth; this.photoT = wait; this.photoNext = h.kind; }
  snap() { const { scene } = this; const g = scene.view; const k = g.width / 720; const c = document.createElement('canvas'); c.width = 556; c.height = 388; const [, y] = this.at(this.sim.body, -20); const h = (720 * 388) / 556; const top = Math.max(0, Math.min(1280 - h, y - h / 2)); c.getContext('2d').drawImage(g, 0, top * k, 720 * k, h * k, 0, 0, 556, 388); this.photo = c; this.photoOf = this.photoNext; }

  finish(wait) { this.state = 'end'; this.wait = wait; this.ui.tip(''); this.input.clear(); }
  result() {
    const { sim, data, progress } = this; const won = sim.state === 'won'; this.run += sim.points; const points = this.run; const record = points > data.best; data.best = Math.max(data.best, points); const before = progress.nextOutfit(); this.state = 'result'; this.sound.scene(false, true); if (this.photoT > 0) this.photoT = 0;
    if (won) { const par = this.par; const stars = [true, sim.cleans >= par, sim.golden > 0]; const had = data.stars[this.n] || 0; if (!this.daily) { data.stars[this.n] = Math.max(had, stars.filter(Boolean).length); data.far = Math.max(data.far, this.n + 1); data.room = this.n + 1; data.fails = 0; } const prize = !this.daily || data.day !== progress.today; if (this.daily) data.day = progress.today; const offer = prize ? progress.offer() : []; data.owed = offer; const outfit = before && progress.stars >= before.need ? before.id : null; this.outcome = { won, n: this.n, stars, par, offer, outfit, daily: this.daily, end: this.n % COUNT === COUNT - 1 && !this.daily, points, record }; this.ui.through(this.outcome, data.cards); this.sound.win(); } else { if (!this.daily) data.fails++; const duck = progress.duck(); this.outcome = { won, duck, n: this.n, points, best: data.best, record, share: Math.min(99, Math.floor((sim.high / sim.top) * 100)), photo: this.photo, next: progress.nextOutfit(), have: progress.stars, daily: this.daily }; this.ui.washed(this.outcome); this.run = 0; }
    if (record && points > 0 && (!won || points > 300)) window.lib.addPlayerScoreToLeaderboard(points).catch(() => {}); progress.save();
  }
  get par() { return 3 + Math.floor((this.n % COUNT) / 3); }
  on() { this.enter(this.n + 1, { keep: true }); }

  // ---- buttons
  menu(show) { if (this.state !== 'menu') this.from = this.state; this.state = 'menu'; this.input.clear(); show(); }
  pause() { this.sim.release(); this.sim.touch = null; this.input.clear(); this.state = 'pause'; this.sound.scene(false, true); this.ui.pause(this.data.set, true); }
  act(a, of) {
    this.sound.start(); this.sound.tap(); this.buzz('tick'); if (this.editor) return this.editor.act(a, of); const { ui, data } = this;
    if (a === 'pause' && this.state === 'play') this.pause(); if (a === 'resume') { ui.play(this.sim); this.state = 'play'; this.sound.scene(true); }
    if (a === 'next' && this.outcome) { if (this.outcome.daily) this.home(); else this.on(); } if (a === 'again') { if (this.daily) this.enter(0, { daily: true }); else this.enter(this.n); } if (a === 'enter') this.enter(Number(of)); if (a === 'daily') this.enter(0, { daily: true });
    if (a === 'card' && data.owed.includes(of)) { data.cards[of] = (data.cards[of] || 0) + 1; data.owed = []; this.sound.up(); this.progress.save(); if (this.outcome.daily) this.home(); else this.on(); }
    if (a === 'settings') this.menu(() => ui.pause(data.set, false)); if (a === 'flip') { data.set[of] = !data.set[of]; this.apply(); this.progress.save(); ui.pause(data.set, this.state === 'pause'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'places') this.menu(() => ui.places(data, this.progress.stars)); if (a === 'outfit') this.menu(() => ui.outfit(data, this.progress.stars)); if (a === 'album') this.menu(() => ui.album(data)); if (a === 'board') this.menu(() => this.board());
    if (a === 'wear' && this.progress.stars >= HATS[of]) { data.hat = of; this.dress(); this.progress.save(); ui.outfit(data, this.progress.stars); } if (a === 'dress' && this.progress.stars >= SUITS[of]) { data.suit = of; this.dress(); this.progress.save(); ui.outfit(data, this.progress.stars); }
    if (a === 'back') { if (this.from === 'result') { this.state = 'result'; if (this.outcome.won) ui.through({ ...this.outcome, outfit: null, offer: data.owed }, data.cards); else ui.washed(this.outcome); } else if (this.from === 'pause') { this.state = 'pause'; ui.play(this.sim); ui.tick(this.sim, this.score, this.data.best); ui.pause(data.set, true); } else this.home(); } if (a === 'share') this.share();
  }
  async board() { const mine = this.data.best; this.ui.board(null, null, mine); const open = this.ui.screen.firstChild; let r = null; try { r = await window.lib.getTopNEntriesFromLeaderboard(10); } catch (e) { window.lib.log('board not read: ' + e.message); } if (this.ui.screen.firstChild === open) this.ui.board((r && r.entries) || [], r && r.userRank, mine); }

  // The photo as a picture to send. The bottom stays clear for the PLAY button.
  share() {
    const what = this.photoOf || 'toilet'; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'); x.fillStyle = '#ffc93a'; x.fillRect(0, 0, 720, 1080); x.fillStyle = '#ffd968'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(360, 520); x.arc(360, 520, 900, (i * Math.PI) / 6, ((i + 0.5) * Math.PI) / 6); x.fill(); }
    x.textAlign = 'center'; x.lineJoin = 'round'; const line = (s, size, y, color, max = 650) => { do x.font = size + "px 'Titan One', sans-serif"; while (x.measureText(s).width > max && (size -= 2) > 18); x.lineWidth = size * 0.2; x.strokeStyle = '#2a1a30'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y); };
    line(say('stuck', { x: hole(what) }), 74, 116, '#fff'); x.save(); x.translate(360, 410); x.rotate(-0.03); x.fillStyle = '#2a1a30'; x.fillRect(-338, -242, 676, 484); x.fillStyle = '#fff'; x.fillRect(-330, -234, 660, 468); if (this.photo) x.drawImage(this.photo, -314, -219, 628, 438); x.restore(); line(comma(this.outcome.points), 130, 800, '#ffd23a'); line(place(PLACES[this.n % COUNT].id), 56, 885, '#fff');
    Promise.resolve(window.lib.share?.({ image: c, title: say('share', { x: hole(what) }).slice(0, 48), description: say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return; const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.scene.scale; if (mid > 0.0225 && s > 0.55) this.scene.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { sim, scene, ui, input } = this; this.sound.tick_(dt); if (this.editor) { this.editor.draw(dt); return; } if (this.state === 'pause' || this.state === 'menu') return; input.tick(dt);
    let k = 1; if (this.stillT > 0) { this.stillT -= dt; k = 0.05; } else if (this.slowT > 0) { this.slowT -= dt; k = 0.25; } const st = dt * k;
    if (this.state === 'home') { scene.draw(dt, { looky: 0.6 }); return; } const parts = Math.ceil(st / 0.017) || 1; for (let i = 0; i < parts; i++) sim.step(st / parts);
    this.score += (this.run + sim.points - this.score) * Math.min(1, dt * 9); if (this.run + sim.points - this.score < 1) this.score = this.run + sim.points; if (this.state === 'result') this.score = 0;
    let dots = null; if (this.state === 'play') { ui.tick(sim, this.score, this.data.best); this.guide(sim, ui); if (sim.pull) { dots = this.path(sim); const s = Math.round(sim.pull.s * 14); if (s !== this.lastPull) { if (s > this.lastPull) this.sound.creak(sim.pull.s); this.lastPull = s; } } else this.lastPull = 0; if (sim.cram && sim.cram.hold) { const q = Math.floor(sim.cram.hold * 12); if (q !== this.lastHold) { this.sound.creak(sim.cram.hold); this.lastHold = q; } } const danger = sim.body.y - sim.foam.y < 330 && !sim.burp; this.sound.rate = danger ? 1.12 : 1; }
    if (this.state !== 'end' || !scene.focus) scene.draw(st || dt * 0.1, { dots }); if (this.photoT > 0) { this.photoT -= dt; if (this.photoT <= 0) this.snap(); }
    if (this.state === 'end') { ui.tick(sim, this.run + sim.points, this.data.best); this.wait -= dt; if (this.wait <= 0) this.result(); }
  }
  // Where the shot will go, for a little way.
  path(sim) { const v = sim.aim(sim.pull); if (!v) return null; const out = []; const time = (this.n < 2 ? 0.62 : 0.42) + 0.22 * (sim.cards.eyes || 0); const b = sim.body; const w = sim.r * 0.8; const count = 11 + 4 * (sim.cards.eyes || 0); for (let i = 1; i <= count; i++) { const t = (i / count) * time; let x = b.x + v.x * t; if (x < w) x = 2 * w - x; if (x > 720 - w) x = 2 * (720 - w) - x; out.push([x, b.y + v.y * t - 0.5 * sim.g * t * t]); } return out; }
  // The few words a newcomer needs.
  guide(sim, ui) { const { met } = this.data; if (sim.cram) { ui.tip(sim.cram.great > 1 || sim.n > 3 ? '' : sim.cram.hold ? (sim.cram.hold > sim.cram.lo - 0.12 ? say('letgo') : say('hold')) : say(sim.cram.t < 1 ? 'hold' : 'gold')); return; } if (!met.includes('pull')) { ui.tip(sim.pull && sim.pull.s > 0.6 ? say('letgo') : say('pull')); return; } if (!met.includes('toot') && !sim.stuck && sim.pops > 2 && sim.body.vy < 100) { ui.tip(say('toot')); return; } ui.tip(''); }

  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.ui.stop(); this.sound.stop(); this.editor?.close(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); window.lib.haptics?.stop?.(); }
}
