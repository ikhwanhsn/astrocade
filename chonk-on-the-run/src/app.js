// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { COATS } from './models.js';
import { PRIZE, Progress } from './progress.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage } from './stage.js';
import { UI, brag, list } from './ui.js';
import { count, document_, power, say, weight } from './words.js';

const STRIP = 1.45;

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; this.progress = new Progress(); document_();
    this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.input = new Input(document.getElementById('game'), (s) => this.ui.thumb(this.state === 'play' ? s : null)); this.input.tap = () => { if (this.state === 'home') { this.sound.start(); this.begin(); } };
    this.state = 'load'; this.slow = 1; this.shown = 0; this.times = []; this.frame = this.frame.bind(this); this.strips = []; this.record = 0; this.beat = false;
  }

  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
    this.stage = new Stage(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q));
    await Promise.all([fonts, this.progress.load()]); if (this.gone) return;
    this.apply(); this.dress();
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide);
    this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if ((e.key === 'r' || e.key === 'Enter' || e.key === ' ') && this.state === 'result') this.act('again'); }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.state = 'edit'; this.editor.open(); } else this.home();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  dress() { this.stage.wear(this.data.coat); this.ui.coat = this.data.coat; }
  sim_(more) { return new Sim({ tuning: this.config.tuning, firstRoom: this.config.firstRoom.length ? this.config.firstRoom : null, seed: (Math.random() * 1e9) | 0, ...more }); }

  // Behind the title the chase is already on.
  home() {
    this.state = 'home'; this.input.on = false; this.sim = this.sim_({ seed: 7, powers: false, on: (type, d) => { if (type === 'eat') this.stage.gulp(d.o, d.crumb); if (type === 'land') this.stage.puff(this.sim.x, this.sim.z, 8); } }); this.sim.h = Math.PI / 2; Object.assign(this.sim.gran, { x: 0.5, z: -4.6, h: Math.PI / 2 }); this.stage.enter(this.sim); this.stage.zoom = 0.62;
    this.ui.title(this.data, this.progress.order, this.progress.fire); this.sound.scene(false, true); this.sound.rate = 1; this.slow = 1;
  }
  demo(dt) {
    const s = this.sim; s.things = s.things.filter((o) => o.big < 3); s.hearts = 3; s.safe = 1; s.by = null; if (s.p > 0.75) s.p = 0.75; const g = s.gran; let best = 0; let dir = null;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const c = Math.cos(a); const n = Math.sin(a); let v = Math.cos(a - s.h) * 0.4 + 0.9 * n - ((g.x - s.x) * c + (g.z - s.z) * n) / (Math.hypot(g.x - s.x, g.z - s.z) + 1); for (const o of s.things) { const dx = o.x - s.x; const dz = o.z - s.z; const d = Math.hypot(dx, dz); if (d < 9 && (dx * c + dz * n) / d > 0.85) v += s.fits(o.r) ? 1 / (1 + d) : d < o.r + 2 ? -1 : 0; } if (!dir || v > best) { best = v; dir = { x: c, z: n }; } }
    this.think = (this.think || 0) - dt; if (this.think <= 0 || !this.way) { this.think = 0.22; this.way = dir; } s.step(dt, this.way, s.shots.some((q) => q.wait - q.t < 0.3 && !q.done && Math.hypot(q.x - s.x, q.z - s.z) < 2.6));
  }

  begin(start = 0) {
    this.quiet = 0;
    const p = this.data; this.first = !p.runs && !p.bites; this.sim = this.sim_({ start, taught: p.runs > 1, gift: !this.first, ease: p.ease, on: (type, d) => this.happen(type, d) }); this.lesson = this.first ? 1 : 0; this.strips = []; this.now = null; this.ending = false; this.calls = 0; this.eye = 0; this.orderDone = false;
    this.state = 'play'; this.hold = 0; this.shown = this.sim.kg; this.slow = 1; this.record = p.best || 0; this.beat = false; this.stage.enter(this.sim); this.stage.zoom = 0.62; this.input.clear(); this.input.on = true; this.ui.play(this.sim); this.sound.scene(true); this.sound.rate = 1;
    if (start === 0) { this.sound.play('voice_oyen', 0.95); if (this.first) this.ui.say(say('eat'), 2600); }
  }

  meet(key, words, ms = 2200) { const { met } = this.data; if (met.includes(key)) return false; met.push(key); this.ui.say(words, ms); return true; }
  at(o, y = 1.5) { return this.stage.spot(o.x, y, o.z); }

  happen(type, d) {
    const { stage, sound, ui, sim } = this;
    if (type === 'eat') { stage.gulp(d.o, d.crumb, d.kit); if (!d.crumb && d.kit) sound.bite(0, 0); else if (!d.crumb) { sound.bite(d.combo, d.o.big); if (d.o.big) { this.buzz(d.o.big > 1 ? 'thud' : 'tap'); ui.thump(); } if (d.combo % 10 === 0) { const [x, y] = this.at(sim, 3); ui.pop('×' + d.combo, x, y, 'gold'); } } }
    if (type === 'leap') { sound.leap(d); stage.sqv -= 6; stage.puff(sim.x, sim.z, 6); if (this.lesson === 2) { this.lesson = 0; ui.say(''); this.slow = 0.6; this.data.met.push('leap'); } if (d && !(sim.wet > 0)) { this.sound.play('sfx_yowl', 0.9); ui.say(say('cuke'), 1100, 'huge'); this.buzz('success'); } }
    if (type === 'land') { sound.land(d.far); stage.sqv += d.far ? 12 : 7; stage.puff(sim.x, sim.z, d.far ? 22 : 8, d.far ? 0.8 : 0.4); stage.ring(sim.x, sim.z, d.reach * 1.2, [1, 1, 1], 0.35); if (d.far) { stage.shake = 1; this.buzz('thud'); } }
    if (type === 'bump') { sound.bump(); stage.sqv += 4; }
    if (type === 'throw') { sound.toss(); if (this.lesson === 1 && d.type === 'sandal') { this.lesson = 2; ui.say(say('leap'), 0); } }
    if (type === 'smack') { const far = Math.hypot(d.x - sim.x, d.z - sim.z); sound.smack(far); if (far < 12) { stage.puff(d.x, d.z, d.type === 'water' ? 3 : 7, 0.5, d.type === 'water' ? [0.5, 0.85, 1] : [1, 1, 1]); if (d.type === 'water') stage.burst(d.x, 0.3, d.z, 16, { colors: [[0.5, 0.85, 1], [0.9, 1, 1]], spin: false, size: 0.3 }); if (d.type === 'stomp') { stage.shake = Math.max(stage.shake, 0.6); stage.puff(d.x, d.z, 14, 0.8); } } }
    if (type === 'dodge') { sound.dodge(); const [x, y] = this.at(d); ui.pop(say('close'), x, y); this.buzz('tick'); }
    if (type === 'aim') sound.aim(); if (type === 'dash') sound.toss(); if (type === 'jet') sound.jet();
    if (type === 'picks') { sound.treat(); ui.say(say('pick'), 2200, d[0].z < sim.z ? 'low' : ''); this.eye = 1.8; }
    if (type === 'power') { sound.power(); this.buzz('success'); stage.ring(d.x, d.z, 6, [0.4, 1, 0.75], 0.6); stage.burst(d.x, 1, d.z, 24, { speed: 7 }); if (d.type === 'kitten') sound.play('sfx_meow', 0.8, 200); this.eye = 0; ui.say(''); const { met } = this.data; const key = 'pw:' + d.type; if (met.includes(key)) { const [x, y] = this.at(d, 2.5); ui.pop(power(d.type)[0] + (sim.has(d.type) > 1 ? ' ×' + sim.has(d.type) : '!'), x, y, 'gold'); } else { met.push(key); this.strips.push({ type: d.type, power: { ...sim.power } }); } }
    if (type === 'poof') stage.puff(d.x, d.z, 16, 1.1);
    if (type === 'zap') { sound.zap(); stage.zap(d); }
    if (type === 'toot') { sound.toot(); stage.puff(d.x, d.z, 10, 0.7, [0.7, 0.9, 0.35]); }
    if (type === 'stink') { const [x, y] = this.at(d, 3); ui.pop(say('stink'), x, y, 'gold'); sound.play('voice_ouch', 0.8, 2500); }
    if (type === 'clang') { sound.clang(); this.buzz('thud'); stage.clang = 0.35; stage.shake = 0.6; stage.burst(sim.x, 2, sim.z, 16); const [x, y] = this.at(sim, 3); ui.pop(say('clang'), x, y, 'gold'); }
    if (type === 'crash') { sound.bonk(); stage.shake = 0.5; const [x, y] = this.at(d, 2); ui.pop(say('crash'), x, y, 'gold'); sound.play('voice_ouch', 0.8, 2500); stage.burst(d.x, 1.2, d.z, 16); }
    if (type === 'bonk') { sound.bonk(); this.buzz('thud'); stage.shake = 0.8; const [x, y] = this.at(d, 2); ui.pop(say('bonk'), x, y, 'gold'); stage.burst(d.x, 1.2, d.z, 22, { speed: 8 }); if (d === sim.gran) sound.play('voice_ouch', 0.9, 2000); }
    if (type === 'zoomies') { sound.zoomies(); sound.rate = 1.18; this.buzz('success'); ui.say(say('zoom'), 1300, 'huge'); stage.ring(sim.x, sim.z, 9, [1, 0.4, 0.9], 0.6); }
    if (type === 'calm') sound.rate = 1;
    if (type === 'got') { sound.treat(); stage.ring(d.x, d.z, 4, [1, 0.9, 0.4]); stage.burst(d.x, 1, d.z, 12); if (d.type !== 'nip' && d.type !== 'cuke') { const [x, y] = this.at(d, 2.5); ui.pop(say(d.type), x, y, 'gold'); } }
    if (type === 'pal' && !this.now && !this.seen?.includes(d)) { (this.seen ||= []).push(d); this.strips.push({ type: d, pal: true }); }
    if (type === 'gran') { if (d.type === 'foot') { this.sound.play('voice_fish', 0.9, 4000); return; } this.strips.push({ type: d.type }); }
    if (type === 'hurt') { sound.hurt(); sound.play('sfx_yowl', 0.8, 500); this.buzz('error'); stage.shake = 1; stage.sqv += 9; stage.burst(sim.x, 1.4, sim.z, 22, { speed: 6 }); this.slow = 0.3; if (sim.hearts === 0 && !sim.grab) sound.play('voice_got', 1); }
    if (type === 'grab') { this.lesson = 0; this.strips = []; this.now = null; this.bath = 0; this.eye = 0; ui.strip(null); ui.point([]); ui.label([]); this.input.kicks = 0; ui.say(say('wriggle'), 0, 'wriggle'); sound.play('voice_bath', 1); sound.rate = 1.12; stage.catch_(sim); }
    if (type === 'kick') { sound.kick(d.lift); this.buzz('tick'); stage.drip(sim, 5); if (d.lift > 0.8) sound.play('sfx_yowl', 0.6, 1500); }
    if (type === 'free') { this.input.let = false; ui.say(say('free'), 1500, 'huge'); sound.splash(); sound.play('voice_ouch', 1, 0); this.buzz('success'); stage.escape(sim); }
    if (type === 'up') { this.rise(d); }
    if (type === 'moonfall') { ui.say(say('moon'), 3000, 'huge'); sound.win(); }
    if (type === 'moon') { this.data.moons++; this.ending = true; }
    if (type === 'over') { if (sim.grab) { sound.splash(); sound.play('voice_got', 1); stage.drip(sim, 40); this.quiet = 0.5; } this.done(); }
  }

  rise({ place }) {
    const { stage, sound, ui, sim } = this; stage.up(sim); stage.shake = 1; sound.play('sfx_burp', 1); sound.up(); sound.rate = 1; this.buzz('success'); this.slow = 0.55; this.shown = sim.kg; this.data.far = Math.max(this.data.far, place);
    if (this.ending) { ui.say(say('ate') + '<small>' + say('goesOn') + '</small>', 2600, 'huge'); sound.win(); sim.gran.wait = 7; this.ending = false; } else if (sim.loop) { ui.say(say('round').replace('{n}', sim.loop + 1) + '<small>' + say('faster') + '</small>', 1800, 'huge'); } else { ui.say(say('burp'), 1300, 'huge'); if (place === 2) sound.play('voice_big', 0.9); }
    if (place >= 4 || sim.loop) this.progress.save();
  }

  // The day's order counts everything eaten today, over any number of runs.
  tally(eaten) { const o = this.progress.order; const d = this.data.day; if (d.done) return 0; d.n += eaten[o.type] || 0; if (d.n < o.need) return 0; d.done = true; return PRIZE; }

  done() {
    const p = this.data; const { sim } = this; const before = p.bites; const best = p.best; const kg = sim.peak; const bonus = this.progress.markDay(); p.bites += sim.total + this.tally(sim.eaten) + bonus; p.runs++; p.ease = Math.max(0.72, Math.min(1, p.ease + (sim.place >= 4 && !sim.start ? 0.06 : sim.place < 2 ? -0.03 : 0))); p.best = Math.max(best, kg); p.far = Math.max(p.far, sim.place);
    const news = Object.keys(COATS).filter((k) => COATS[k].from > before && COATS[k].from <= p.bites); if (news.length) p.coat = news[news.length - 1];
    this.outcome = { kg, best, eaten: sim.eaten, bites: p.bites, before, news, from: Math.min(4, p.far - 1), order: this.ui.order(this.progress.order), wins: sim.won, power: { ...sim.power }, fat: Math.min(1, 0.15 + sim.place * 0.16), bonus, fire: p.streak.n };
    this.state = 'fade'; this.wait = 0.85; this.input.clear(); this.input.on = false; this.strips = []; this.now = null; this.ui.strip(null); this.sound.over(); this.sound.scene(false, true); this.sound.rate = 1; this.ui.say(say('got'), 0, 'huge'); this.progress.save();
    this.ranked = null; Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(Math.round(kg))).then((r) => { this.ranked = r && r.userRank; if (this.state === 'result') this.ui.rank(this.ranked); }).catch((e) => window.lib.log('score not sent: ' + e.message));
  }
  show() { this.state = 'result'; this.dress(); this.ui.result(this.outcome); this.ui.rank(this.ranked); }

  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.input.clear(); this.ui.say(''); this.ui.strip(null); this.now = null; this.ui.pause(this.data.set, true); this.sound.scene(false, true); }

  act(a, of) {
    if (this.quiet > 0 && this.state === 'result') return; this.sound.start(); this.sound.tap(); this.buzz('tick'); if (this.editor) return this.editor.act(a, of);
    if (a === 'pause') this.pause();
    if (a === 'resume') { this.ui.play(this.sim); if (this.sim.grab) this.ui.say(say('wriggle'), 0, 'wriggle'); this.state = 'play'; this.hold = 0.6; this.input.on = true; this.sound.scene(true, false, this.sim.gran.type === 'heli'); }
    if (a === 'again') this.begin(); if (a === 'from') this.begin(Number(of));
    if (a === 'settings') { this.state = 'menu'; this.ui.pause(this.data.set, false); }
    if (a === 'flip') { this.data.set[of] = !this.data.set[of]; this.apply(); this.progress.save(); this.ui.pause(this.data.set, this.state === 'pause'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'cats') { this.back = this.state === 'result'; this.state = 'cats'; this.ui.cats(this.data); }
    if (a === 'wear') { this.data.coat = of; this.dress(); this.progress.save(); this.ui.cats(this.data); this.sound.play('sfx_meow', 0.8, 200); }
    if (a === 'board') this.board();
    if (a === 'home') { if (this.back) { this.back = false; if (this.outcome.news.length) this.outcome.news = []; this.show(); } else this.home(); }
    if (a === 'share') this.share();
  }

  async board() { this.back = this.state === 'result'; this.state = this.back ? 'board' : 'menu'; const from = this.state; this.ui.board(null); try { const r = await window.lib.getTopNEntriesFromLeaderboard(10); if (this.state === from) this.ui.board((r && r.entries) || [], r && r.userRank); } catch (e) { if (this.state === from) this.ui.board([], null); } }

  // The poster again, as a picture to send.
  share() {
    const o = this.outcome; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'); const g = this.stage.gl.domElement; const k = g.width / 720;
    x.fillStyle = '#f7e6c0'; x.fillRect(0, 0, 720, 1080); this.stage.draw(this.sim, 0, { mug: { fat: o.fat, power: o.power } }); x.drawImage(g, 90 * k, 176 * k, 540 * k, 410 * k, 60, 190, 600, 456); x.strokeStyle = '#3a1d4a'; x.lineWidth = 12; x.strokeRect(60, 190, 600, 456);
    x.textAlign = 'center'; const text = (s, size, y, color, max = 640) => { x.fillStyle = color; x.font = size + "px 'Titan One', sans-serif"; while (x.measureText(s).width > max && size > 20) { size -= 2; x.font = size + "px 'Titan One', sans-serif"; } x.fillText(s, 360, y); };
    text(say('wanted'), 140, 156, '#3a1d4a'); text(weight(o.kg), 116, 762, '#ef2f45'); text(say('for'), 38, 822, '#3a1d4a'); text(list(brag(o.eaten)), 38, 872, '#3a1d4a'); if (o.wins) { x.save(); x.translate(560, 250); x.rotate(0.2); text('🌙', 90, 20, '#000'); x.restore(); }
    Promise.resolve(window.lib.share?.({ image: c, title: say('share').replace('{w}', weight(o.kg)).slice(0, 48), description: say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return; const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.stage.scale; if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { stage, ui } = this; if (this.state === 'edit') { this.editor.draw(dt); return; } let strip = null; let mug = null; let speed = 1; let near = null; const sim = this.sim;
    if (this.state === 'home' || this.state === 'menu') { this.demo(dt); near = 0.56; stage.shift = -1.6; } else stage.shift = 0;
    if (this.state === 'play') {
      if (this.bath > 0) { this.bath -= dt; if (this.bath <= 0) this.strips.push({ type: 'bath' }); }
      if (!this.now && this.strips.length) { this.now = { ...this.strips.shift(), t: 0 }; if (this.now.power) { const [name, does] = power(this.now.type); ui.strip(this.now.type, name.toUpperCase() + '!<small>' + does + '</small>'); this.sound.horn(); } else if (this.now.pal) this.sound.horn(); else { ui.strip(this.now.type); if (this.now.type === 'bath') this.sound.play('voice_bath', 1); else { this.sound.horn(); this.sound.play(this.calls++ % 2 ? 'voice_oyen' : 'voice_back', 1); } } this.sound.scene(true, false, sim.gran.type === 'heli'); }
      if (this.now) { const n = this.now; n.t += dt; const len = n.power ? 1.7 : n.pal ? 0.9 : n.type === 'bath' ? 2.6 : sim.taught ? 1.1 : STRIP; strip = { type: n.type, pal: n.pal, power: n.power, k: Math.min(1, n.t / len) }; if (n.t >= len) { this.now = null; ui.strip(null); this.slow = 0.4; } }
      this.slow += (1 - this.slow) * Math.min(1, dt * 2.6); this.eye = Math.max(0, (this.eye || 0) - dt); speed = sim.grab ? 1 : this.now ? 0.06 : this.lesson === 2 ? (sim.shots.some((s) => !s.done && s.wait - s.t < 0.45) ? 0.22 : 0.7) : this.eye > 0 ? Math.min(0.3, this.slow) : this.slow;
      if (this.lesson === 2 && !sim.shots.some((s) => !s.done)) { this.lesson = this.taught2 ? 0 : 1; this.taught2 = true; ui.say(''); }
      if (this.hold > 0) { this.hold -= dt; speed = 0; } else { const dir = this.input.heading; const leap = this.input.leap; const kicks = this.input.kick; const n = Math.max(1, Math.ceil((dt * speed) / 0.017)); for (let i = 0; i < n && this.state === 'play'; i++) sim.step((dt * speed) / n, dir, leap && i === 0, i ? 0 : kicks); }
      if (this.first && sim.p > 0.42 && sim.place === 0 && !sim.grab) this.meet('grow', say('edible'));
      const o = this.progress.order; const n = Math.min(o.need, o.n + (sim.eaten[o.type] || 0)); const done = o.done || n >= o.need;
      ui.today(say('today') + ': ' + (done ? say('done') : n + '/' + count(o.type, o.need)), done);
      if (done && !o.done && !this.orderDone) { this.orderDone = true; ui.say(say('orderdone') + '<br>+' + PRIZE + ' ' + say('bites'), 2200, 'huge'); this.sound.power(); this.buzz('success'); }
      if (this.record > 0 && !this.beat && sim.kg > this.record) { this.beat = true; const [x, y] = this.at(sim, 3); ui.pop(say('best'), x, y, 'gold'); this.sound.power(); this.buzz('success'); }
      ui.rec(this.record, this.beat);
    }
    if (this.state === 'result' && this.quiet > 0) this.quiet -= dt;
    if (this.state === 'fade') { speed = 0.25; this.wait -= dt; if (this.wait <= 0) this.show(); }
    if (this.state === 'result' || this.state === 'cats' || this.state === 'board') mug = { fat: this.state === 'cats' ? 0.5 : this.outcome.fat, power: this.state === 'cats' ? undefined : this.outcome.power };
    if (['play', 'fade'].includes(this.state)) { this.shown += (sim.kg - this.shown) * Math.min(1, dt * 9); ui.tick(sim, this.shown); }
    ui.struggle(this.state === 'play' && sim.grab);
    stage.draw(sim, this.state === 'pause' ? 0 : mug ? dt : dt * speed, { strip, mug, near }); if (this.state === 'play') this.compass(); this.sound.tick_(dt);
  }

  // Arrows to Grandma and the moon when they are out of the picture.
  compass() {
    const { sim, stage } = this; const out = []; if (this.now || sim.grab || sim.wet > 0) { this.ui.label([]); return this.ui.point([]); }
    this.ui.label(sim.picks.map((o) => { const [x, y] = stage.spot(o.x, 3.4, o.z); return { type: o.type, x: Math.max(110, Math.min(610, x)), y: Math.max(250, Math.min(1180, y)) }; }));
    for (const q of [sim.moon && { ...{ x: sim.moon.x, z: sim.moon.z }, icon: 'moon' }, !(sim.gran.wait > 0) && { x: sim.gran.x, z: sim.gran.z, icon: 'gran' }]) {
      if (!q) continue; const [x, y] = stage.spot(q.x, 1, q.z); if (x > -10 && x < 730 && y > 190 && y < 1290) continue; const [cx, cy] = stage.spot(sim.x, 0.5, sim.z); const a = Math.atan2(y - cy, x - cx); const c = Math.cos(a); const s = Math.sin(a);
      const k = Math.min(c > 0 ? (650 - cx) / c : c < 0 ? (70 - cx) / c : 1e9, s > 0 ? (1200 - cy) / s : s < 0 ? (290 - cy) / s : 1e9); out.push({ x: cx + c * k, y: cy + s * k, a, icon: q.icon });
    }
    this.ui.point(out);
  }

  stop() {
    this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.editor?.close(); this.sound.stop(); this.ui.stop();
    document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); this.stage?.gl.dispose();
  }
}
