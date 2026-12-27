// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { STAGES, height, setMenu, stageOf } from './menu.js';
import { Progress } from './progress.js';
import { Sim, price } from './sim.js';
import { Sound } from './sound.js';
import { Stage } from './stage.js';
import { UI } from './ui.js';
import { comma, lang, metres, say } from './words.js';

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; setMenu(this.config.menu); this.progress = new Progress(); document.documentElement.lang = lang; this.sound = new Sound(this.config.tuning.music);
    this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of)); this.input = new Input(document.getElementById('game')); this.input.first = () => { this.sound.start(); if (this.state === 'title') this.begin(); };
    this.state = 'load'; this.slow = 1; this.shown = 0; this.times = []; this.frame = this.frame.bind(this);
  }

  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
    this.stage = new Stage(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q)); await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply();
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide);
    this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if ((e.key === 'Enter' || e.key === ' ') && this.state === 'shop' && !(e.target.closest && e.target.closest('button'))) this.act('next'); }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.state = 'edit'; this.editor.open(); } else { this.progress.changed = () => { if (this.state === 'shop') this.shop(); }; this.title(); }
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics.play(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  sim_(stage) { const { tuning } = this.config; return new Sim({ stage, ups: this.data.ups, coins: this.data.coins, tuning, seed: (Math.random() * 1e9) | 0, on: (type, d) => this.happen(type, d) }); }
  has(k) { return this.data.met.includes(k); }
  meet(k) { if (this.has(k)) return false; this.data.met.push(k); return true; }

  // The wok is already waiting behind the title; the first touch is the first stir.
  title() { const p = this.data; const tips = this.progress.tips(Math.round(price('spice', Math.min(12, p.stage)) * 1.5)); if (tips) this.progress.save(); this.open(); this.state = 'title'; this.input.on = false; this.ui.title(tips); }
  open() { this.sim = this.sim_(this.data.stage); this.shown = this.sim.coins; this.stage.enter(this.sim, this.data.stage); this.quiet = 0; this.golds = 0; }
  begin() { this.state = 'play'; this.input.on = true; this.ui.play(this.sim); this.sound.scene(0.4); if (!this.data.stage) { this.sound.play('voice_title', 1); this.lesson = 'stir'; this.ui.say(say('stir'), 2200, 'huge'); this.ui.hint('stir'); } }

  at(o, y = 0.5) { return this.stage.spot(o.x, y, o.z); }
  happen(type, d) {
    const { stage, sound, ui } = this; const sim = this.sim; if (!sim || this.mode === 'edit') return;
    if (type === 'plop') { sound.plop(); if (this.state !== 'title') stage.burst(d.x, 0.1, d.z, 3, { colors: [[1, 0.88, 0.45]], size: 0.13, up: 4, speed: 1.6, life: 0.4, spin: false }); }
    if (type === 'pop') { const { o } = d; if (!d.quiet) { sound.pop(); this.buzz('tick'); } stage.burst(o.x, 0.4, o.z, o.kind === 'dough' ? 26 : 6, { size: 0.17, up: 6, speed: 3.4 }); stage.ring(o.x, o.z, o.r * 3.2, [1, 1, 0.85], 0.24); if (o.kind === 'dough') { sound.boom(); this.buzz('thud'); stage.shake = 0.5; } if (this.lesson === 'stir' && ++this.golds > 5) { this.lesson = 'out'; ui.hint(''); ui.say(''); } }
    if (type === 'gold') { sound.gold(d.id); if (this.lesson === 'out' && sim.things.filter((o) => o.puff && o.cook > 0.9).length > 3) { this.lesson = 'sling'; ui.say(say('out'), 3600); ui.hint('out'); } }
    if (type === 'brown' && this.meet('brown')) ui.say(say('brown'), 1500); if (type === 'brown') sound.warn();
    if (type === 'burn') { sound.burn(); stage.smoke(d.x, 0.6, d.z, 5, [0.2, 0.18, 0.22]); const now = performance.now(); if (now - (this.cried || 0) > 500) { this.cried = now; const [x, y] = this.at(d); ui.pop(say('burnt'), x, y, 'bad'); } }
    if (type === 'serve') this.serve(d); if (type === 'yuck') { stage.fly(d, (g) => { g.yuck = 1.2; g.open = 0; stage.smoke(g.x, 2, g.z + 1, 4, [0.3, 0.3, 0.3], 0.7); sound.yuck(); }); }
    if (type === 'streak' && d >= 12) { this.data.streak = Math.max(this.data.streak, d); stage.look.joy = 1; if (d >= 20) sound.play('voice_crispy', 0.9, 9000); }
    if (type === 'special') { sound.gold(2); sound.plop(); if (this.meet('see_' + d.kind)) { this.slow = 0.45; ui.say(say(d.kind), 2000); } }
    if (type === 'chilli') { sound.whoosh(); this.buzz('success'); stage.shake = 0.7; ui.say(say('chilli'), 900, 'huge'); for (let i = 0; i < 26; i++) { const a = i * 0.24; stage.burst(Math.cos(a) * 4, 0.2, Math.sin(a) * 4, 2, { colors: [[1, 0.4, 0.1], [1, 0.75, 0.2]], up: 9, speed: 1.5, size: 0.45, g: 6, spin: false }); } stage.look.shock = 1; sound.play('voice_more', 0.9, 12000); }
    if (type === 'cob') { sound.pops(); this.buzz('success'); stage.shake = 0.4; } if (type === 'whirl') { sound.spin(); ui.say(say('whisk'), 900, 'huge'); }
    if (type === 'splash') { sound.splash(); this.buzz('error'); stage.shake = 1.1; stage.look.shock = 1.1; stage.burst(d.x, 0.3, d.z, 46, { colors: [[1, 0.85, 0.35], [0.75, 0.93, 1]], up: 10, speed: 7, size: 0.32, spin: false }); stage.smoke(d.x, 0.6, d.z, 14, [1, 1, 1], 1.8); ui.say(say('splash'), 900, 'huge'); }
    if (type === 'rich') { sound.lucky(); this.buzz('success'); ui.say(say('cheese'), 1400); stage.look.joy = 1.2; stage.burst(d.x, 0.4, d.z, 30, { colors: [[1, 0.85, 0.25], [1, 0.95, 0.6]], speed: 7, up: 8, size: 0.35, spin: false }); }
    if (type === 'hatch') { sound.pops(); sound.lucky(); this.buzz('success'); ui.say(say('hatch'), 1100, 'huge'); stage.look.shock = 1; stage.burst(d.x, 0.6, d.z, 24, { colors: [[1, 0.96, 0.86], [0.48, 0.82, 0.42]], speed: 6, up: 8, size: 0.32 }); }
    if (type === 'double') { sound.pops(); sound.spin(); this.buzz('success'); ui.say(say('mirror'), 1100, 'huge'); stage.shake = 0.5; }
    if (type === 'hole') { sound.spin(); sound.fall(); this.buzz('warning'); ui.say(say('hole'), 1300, 'huge'); stage.look.shock = 1.4; } if (type === 'blast') { sound.boom(); sound.pops(); this.buzz('thud'); stage.shake = 1.2; stage.ring(0, 0, 9, [1, 0.8, 1], 0.5); stage.burst(0, 0.5, 0, 44, { speed: 11, up: 9, size: 0.34 }); }
    if (type === 'lit') sound.fizz(); if (type === 'bang') { sound.boom(); this.buzz('error'); stage.shake = 1.2; stage.look.shock = 1.2; stage.look.soot = 0.8; stage.smoke(d.x, 0.6, d.z, 16, [0.3, 0.26, 0.3], 2); stage.burst(d.x, 0.5, d.z, 40, { up: 10, speed: 8, size: 0.35 }); ui.say(say('boom'), 900, 'huge'); }
    if (type === 'firework') { stage.fly(d, () => {}); stage.flights[stage.flights.length - 1].hit = (g) => { sound.boom(); sound.lucky(); for (let i = 0; i < 4; i++) stage.burst(g.x + (i - 1.5) * 1.6, 5 + (i % 2), g.z, 16, { colors: [[1, 0.35, 0.5], [0.4, 0.9, 1], [1, 0.9, 0.3], [0.6, 1, 0.5]], up: 5, speed: 6, size: 0.36, life: 1, g: 7 }); for (const q of stage.guests) q.joy = 1.4; }; }
    if (type === 'knead') { sound.knead(d.n); this.buzz('tap'); }
    if (type === 'alarm') { sound.siren(); this.buzz('warning'); ui.say(say('alarm'), 1900); stage.look.soot = 1; stage.look.shock = 1; sound.play('voice_smoke', 1); for (const o of d) { stage.smoke(o.x, 0.5, o.z, 2, [0.35, 0.32, 0.36], 1.6); } for (let i = 0; i < 40; i++) stage.bits.push({ x: (Math.random() - 0.5) * 11, y: 9 + Math.random() * 6, z: (Math.random() - 0.5) * 9, vx: 0, vy: -9, vz: 0, c: [0.55, 0.85, 1], size: 0.3, life: 1.6, t: -Math.random(), g: 8, spin: 0 }); }
    if (type === 'giant') { this.slow = 0.7; ui.thump('b'); sound.fall(); ui.say(say(d.type).toUpperCase() + '!', 1500, 'huge'); ui.hint(''); this.lesson = null; for (const g of stage.guests) g.joy = 1.3; if (d.type === 'toilet') sound.play('voice_toilet', 1); else if (this.data.stage % 3 === 0) sound.play('voice_big', 1); }
    if (type === 'dunk') { sound.splash(); this.buzz('thud'); stage.shake = 0.9; stage.gs = 0.7; stage.gv = 0; stage.burst(0, 0.2, 0.5, 40, { colors: [[1, 0.85, 0.35], [1, 0.95, 0.7]], up: 10, speed: 6, size: 0.3, spin: false }); if (this.data.stage < 3) { ui.say(say('rub'), 0, 'huge'); ui.hint('stir'); } }
    if (type === 'swell') { sound.swell(d.step); this.buzz('tap'); stage.gv += 5; stage.shake = 0.25; stage.burst(0, 1.5, 0.8, 16, { speed: 6, up: 8, size: 0.26 }); }
    if (type === 'ready') { ui.say(''); ui.hint(''); sound.play('sfx_puff', 0.8); this.slow = 0.55; }
    if (type === 'launch') this.launch(d);
  }

  serve({ o, coins, combo }) {
    const { stage, sound, ui } = this; this.data.eaten++; if (this.lesson === 'sling' && combo > 1) { this.lesson = null; ui.hint(''); ui.say(''); }
    stage.fly(o, (g) => { sound.crunch(combo); g.hop = 1; g.chew = 0.35; g.fat += o.kind === 'dough' ? 0.12 : 0.018; const [x, y] = stage.spot(g.x, 1.4, g.z + 1); if (coins > 3 || combo % 2 === 0) ui.pop('+' + comma(coins), x, y - 20, o.kind === 'gold' ? 'gold' : 'small'); stage.burst(g.x, 0.9, g.z + 1.2, 4, { size: 0.15, speed: 2, up: 4 }); ui.thump('a'); if (o.kind === 'gold') { sound.lucky(); stage.look.joy = 1.2; this.buzz('success'); } });
    if (combo === 5 || combo === 10 || (combo > 0 && combo % 10 === 0)) { const [x, y] = this.at({ x: this.sim.lx, z: this.sim.lz }, 1.4); ui.pop('×' + combo, x, y, 'gold'); this.buzz('tap'); if (combo >= 20) for (const g of stage.guests) g.joy = 0.8; }
  }

  // Off the wok, onto the tower; the shop opens as it lands.
  launch({ g }) {
    const { stage, sound } = this; const p = this.data; const was = p.stage; p.stage++; p.coins = this.sim.coins; this.win = p.stage % STAGES.length === 0; this.state = 'fly'; this.input.on = false; this.input.clear(); this.ui.hud.innerHTML = ''; this.ui.e = null; sound.play('sfx_crunch', 0.9); sound.boom(); this.buzz('success'); stage.shake = 1; stage.burst(0, 1, 0.5, 50, { speed: 9, up: 11, size: 0.34 }); sound.scene(0.1); for (const q of stage.guests) q.joy = 2;
    this.fresh = true; stage.launch(g.type, () => { sound.thud(); this.buzz('thud'); sound.play('sfx_cheer', 0.7); if (this.win) { sound.win(); sound.play('voice_moon', 1); } this.shop(); void was; }); this.progress.save(); const h = height(p.stage); Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(h)).catch((e) => window.lib.log('score not sent: ' + e.message));
  }
  shop() { this.state = 'shop'; const p = this.data; this.ui.shop({ ups: p.ups, coins: p.coins, height: height(p.stage), next: stageOf(p.stage).giant, win: this.win, fresh: this.fresh }); this.fresh = false; this.sound.scene(0, true); }

  pause() { if (this.state !== 'play' && this.state !== 'title') return; this.back = this.state; this.state = 'pause'; this.input.clear(); this.input.on = false; this.ui.say(''); this.ui.pause(this.data.set, this.back === 'play'); this.sound.scene(0, true); }
  act(a, of) {
    this.sound.start(); if (a !== 'buy') { this.sound.tap(); this.buzz('tick'); } if (this.editor) return this.editor.act(a, of);
    if (a === 'pause') this.pause(); if (a === 'resume') { if (this.back === 'title') { this.state = 'title'; this.ui.title(0); } else { this.ui.clear(); this.state = 'play'; this.input.on = true; this.hold = 0.35; this.sound.scene(0.4); } }
    if (a === 'flip') { this.data.set[of] = !this.data.set[of]; this.apply(); this.progress.save(); this.ui.pause(this.data.set, this.back === 'play'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'board') this.board(); if (a === 'back') this.ui.pause(this.data.set, this.back === 'play');
    if (a === 'buy') { const s = this.sim; s.coins = this.data.coins; s.ups = this.data.ups; if (s.buy(of)) { this.data.coins = s.coins; this.sound.buy(); this.buzz('success'); this.shop(); this.progress.save(); this.stage.look.joy = 0.8; } else { this.sound.no(); this.buzz('tick'); } }
    if (a === 'next' && this.state === 'shop') { this.open(); this.ui.play(this.sim); this.state = 'play'; this.input.clear(); this.input.on = true; this.sound.scene(0.4); }
    if (a === 'share') this.share();
  }
  async board() { this.ui.board(null); try { const r = await window.lib.getTopNEntriesFromLeaderboard(10); if (this.state === 'pause') this.ui.board((r && r.entries) || [], r && r.userRank); } catch (e) { if (this.state === 'pause') this.ui.board([], null); } }

  // The tower as a picture to send.
  share() {
    const p = this.data; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'); const g = this.stage.gl.domElement; const k = g.width / 720; this.stage.draw(this.sim, 0, { view: 'tower' }); x.drawImage(g, 0, 70 * k, 720 * k, 1080 * k, 0, 0, 720, 1080); x.textAlign = 'center'; x.lineJoin = 'round';
    const text = (s, size, y, color) => { x.font = size + "px 'Titan One', sans-serif"; while (x.measureText(s).width > 660 && size > 20) { size -= 2; x.font = size + "px 'Titan One', sans-serif"; } x.lineWidth = size * 0.24; x.strokeStyle = '#3a1d2a'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y); };
    const what = say(stageOf(Math.max(0, p.stage - 1)).giant); text(say('brag', { g: what }), 62, 84, '#fff'); text(metres(height(p.stage)), 118, 196, '#ffd034'); Promise.resolve(window.lib.share && window.lib.share({ image: c, title: say('brag', { g: what }).slice(0, 48), description: say('bragTower', { h: metres(height(p.stage)) }) + '. ' + say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 24) return; const mid = this.times.sort((a, b) => a - b)[12]; this.times = []; const s = this.stage.scale; if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { stage, ui, sim } = this; if (this.state === 'edit') { this.editor.draw(dt); return; } let view = 'play'; let speed = 0;
    if (this.state === 'play') {
      this.slow += (1 - this.slow) * Math.min(1, dt * 2); speed = this.slow; if (this.hold > 0) { this.hold -= dt; speed = 0; } const at = this.input.tick(dt); if (at) sim.steer(...stage.ground(at[0], at[1])); const n = Math.max(1, Math.ceil((dt * speed) / 0.017)); if (speed) for (let i = 0; i < n && this.state === 'play'; i++) sim.step((dt * speed) / n);
      if (this.state === 'play') { this.shown += (sim.coins - this.shown) * Math.min(1, dt * 10); if (Math.abs(sim.coins - this.shown) < 0.6) this.shown = sim.coins; ui.tick(sim, this.shown); this.data.coins = sim.coins; this.sound.scene(0.35 + Math.min(0.65, sim.things.length / 60)); if (sim.idle > 5 && !this.lesson) ui.hint('stir'); else if (sim.idle < 1 && !this.lesson && !(sim.phase === 'giant' && this.data.stage < 3)) ui.hint(''); }
    } else speed = 1;
    if (this.state === 'title') { this.quiet += dt; for (const o of sim.things) if (o.drop > 0) o.drop = Math.max(0, o.drop - dt); sim.lx = Math.sin(this.quiet * 1.4) * 1.6; sim.lz = 2.4 + Math.cos(this.quiet * 1.4) * 0.8; }
    if (this.state === 'shop' || (this.state === 'fly' && stage.landing && stage.landing.t > 0.42)) view = 'tower';
    stage.draw(sim, this.state === 'pause' ? 0 : dt * (this.state === 'play' ? Math.max(0.3, speed) : 1), { view, mood: this.state === 'play' && sim.idle > 6 ? 'sleepy' : '', quiet: this.state === 'shop' }); this.sound.tick_(dt);
  }

  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); if (this.editor) this.editor.close(); this.sound.stop(); this.ui.stop(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); if (this.stage) this.stage.gl.dispose(); }
}
