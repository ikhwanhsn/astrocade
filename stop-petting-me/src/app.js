// Ties the rules, the scene, the sound and the screens together.
import { Animal } from './animal.js';
import { KINDS, PLACES } from './cast.js';
import { Editor } from './editor.js';
import { HANDS } from './hand.js';
import { Input } from './input.js';
import { GOAL, Progress } from './progress.js';
import { PERKS, Sim } from './sim.js';
import { Sound } from './sound.js';
import { CONFETTI, HEARTS, Stage } from './stage.js';
import { UI } from './ui.js';
import { comma, foolName, foolShort, kindName, modName, nick, page, say } from './words.js';

const GOLD = [[1, 0.85, 0.25], [1, 0.95, 0.6], [1, 0.7, 0.2]];
export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; if (!this.config.looks) this.config.looks = {}; this.progress = new Progress(); page(); this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of)); this.input = new Input(document.getElementById('game')); this.input.tap = () => { this.sound.start(); if (this.state === 'home') this.go(); };
    this.state = 'load'; this.times = []; this.frame = this.frame.bind(this); this.since = 0; this.slow = 1; this.slowFor = 0; this.pics = {}; this.demo = 0; this.lessons = {}; this.ready_ = {};
  }
  get data() { return this.progress.data; }
  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {}); this.stage = new Stage(document.getElementById('view')); this.stage.onLand = (w) => { this.sound.land(w.boss ? 1.5 : 0.4); this.buzz(w.boss ? 'thud' : 'tap'); };
    const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q)); await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply(); this.stage.hand.wear(this.data.hand);
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); this.still(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide); this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if (e.key === 'n' && this.state === 'play') this.act('nope'); if (e.key === 'Enter' && this.state === 'over') this.act('again'); }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.state = 'edit'; this.editor.open(); } else this.home();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit' && window.lib.haptics) window.lib.haptics.play(e); }
  still() { if (this.humming) { this.humming = 0; if (window.lib.haptics) window.lib.haptics.stop(); } this.sound.purr(0); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  slowdown(k, s) { this.slow = k; this.slowFor = s; }

  make(daily = null) {
    const d = this.data; const place = daily ? daily.place : d.start; const perks = {}; const ids = Object.keys(PERKS).filter((id) => id !== 'gold'); for (let i = 0; i < Math.min(7, place); i++) { const id = ids[Math.floor(Math.random() * ids.length)]; if ((perks[id] || 0) < PERKS[id].max) perks[id] = (perks[id] || 0) + 1; }
    this.daily = daily; this.stage.clear(); this.fresh = !daily && !d.runs; this.sim = new Sim({ seed: daily ? daily.seed : 1 + Math.floor(Math.random() * 1e9), place, perks, mod: daily ? daily.mod : 'normal', tuning: this.config.tuning, first: this.fresh, guests: daily || this.fresh ? [] : this.unmet(place), bosses: daily || this.fresh ? [] : PLACES.slice(0, d.far + 1).map((p) => p.boss), on: (type, x) => this.happen(type, x) }); this.shot = null; this.stage.hand.bandage(0); this.best0 = d.best; this.told = 0; this.goal = false;
  }
  unmet(place) { const near = PLACES.slice(0, place + 1).flatMap((p) => p.cast); return [...new Set(PLACES.flatMap((p) => p.cast))].filter((id) => !near.includes(id) && !this.data.seen.includes(id)); }
  home() { this.state = 'home'; this.since = 0; this.still(); this.make(); this.ahead(this.sim.place); for (let i = 0; i < 6; i++) this.sim.step(0.02, null); this.stage.settle(); this.ui.home(this.data, this.progress.today); this.sound.scene(false, true); }
  go() { this.state = 'play'; this.since = 0; this.ui.play(this.sim); this.sound.scene(true); }
  begin(daily = null) { this.make(daily); this.go(); }

  happen(type, d) {
    const { stage, sound, ui, sim } = this; const v = d && d.v; const a = v && stage.of(v); const p = a ? { x: a.pos[0], y: a.pos[1] + a.top * 0.55 * a.size, z: a.pos[2] + 0.8 } : null; const at = a ? stage.at(a.pos[0], a.pos[1] + a.top * a.size + 0.15, a.pos[2]) : [360, 400]; const seen = this.data.seen;
    if (type === 'place') { stage.enter(d.place, Math.floor(d.place / PLACES.length)); this.lessons = {}; if (sim && sim.plain && sim.lap) ui.say(modName(sim.mod.id), 2200, 'gold'); if (d.place > (this.started_ ?? d.place)) sound.win(); this.started_ = d.place; }
    if (type === 'beat') {
      stage.beat(d.visitors, this.config.looks, sim.mod.big); for (const w of d.visitors) if (w.boss) { sound.growl(0.6); sound.play('voice_big', 0.9, 0); this.buzz('warning'); ui.say(say('big'), 1500, 'huge'); }
      const fresh = d.visitors.find((w) => w.id && !w.boss && !seen.includes(w.id)); if (fresh) { seen.push(fresh.id); ui.name(fresh); } else if (d.visitors.some((w) => w.boss)) ui.name(d.visitors[0]); if (d.visitors.length > 1 && !seen.includes('*both')) { seen.push('*both'); ui.say(say('both'), 1600); } if (d.visitors.some((w) => w.gold)) { sound.star(2); ui.say(say('golden'), 1300, 'gold'); }
    }
    if (type === 'found') { sound.love(); stage.burst(this.finger ? this.finger.p : p, 7, { speed: 2, colors: HEARTS, shape: 5, size: 0.3, drop: -1, drag: 2 }); if (this.once('found')) ui.pop(say('spot'), at[0], at[1] - 20, 'small'); a.sqv += 1.4; sound.say(d.v.k.voice, 1.1, 0.5); }
    if (type === 'tell') { const mine = this.finger && this.finger.w === v; sound.growl(v.k.voice ? v.k.voice[1] : 1); if (mine) { this.buzz('warning'); this.still(); } stage.zoom = Math.max(stage.zoom, 0.5); if (sim.place < 1 && this.told < 3 && !this.daily) { this.told++; if (this.fresh) this.slowdown(this.told === 1 ? 0.4 : 0.65, 0.7); ui.hint(say('letgo'), 'loud'); } }
    if (type === 'fake') { sound.yawn(); }
    if (type === 'phew') { sound.phew(); this.buzz('success'); ui.pop(say('phew') + ' +' + d.n, at[0], at[1], 'gold'); ui.hint(''); }
    if (type === 'mood') { if (d.mood === 'tell') ui.hint(''); if (d.mood === 'up') { sound.growl(1.5); if (this.once('up' + v.id)) ui.hint(say('wait')); } if (d.mood === 'calm') ui.hint(''); if (d.mood === 'off' || d.mood === 'gone') ui.ask(false); }
    if (type === 'friend') {
      this.met(v); sound.melt(sim.streak); if (v.k.voice) sound.say(v.k.voice, 1.25, 0.9); this.buzz('success'); stage.burst(p, v.boss ? 60 : 26, { speed: v.boss ? 6 : 4.4, colors: v.gold ? GOLD : HEARTS, shape: 5, size: v.boss ? 0.6 : 0.44, life: 1.1, drop: 1.5, drag: 1.6 }); if (v.boss) { stage.burst(p, 60, { speed: 7, colors: CONFETTI, size: 0.26, life: 1.8, drop: 6, drag: 1.1 }); sound.play('voice_love', 1, 0); this.slowdown(0.45, 0.6); } else if (sim.rand && sim.friends % 7 === 3) sound.play('voice_love', 0.8, 8000); a.sq = -0.25; ui.pop('+' + comma(d.n), at[0], at[1], v.gold ? 'gold' : ''); if (sim.streak > 1 && sim.streak % 3 === 0) ui.say(sim.streak + ' ' + say('streak') + '! ×' + sim.mult, 1000, 'gold'); this.snapFriend = 0.42; this.nice = v;
      if (this.daily && sim.friends >= GOAL && !this.goal) { this.goal = true; this.data.day = this.daily.on; this.data.days++; ui.say(say('done'), 2000, 'huge'); sound.win(); this.progress.save(); }
    }
    if (type === 'layer') { sound.melt(v.part * 4); this.buzz('success'); stage.burst(p, 30, { speed: 5, colors: HEARTS, shape: 5, size: 0.5, drop: 1, drag: 1.6 }); a.sqv += 3; ui.pop(say('again3'), at[0], at[1], 'gold'); stage.shake = 0.5; }
    if (type === 'bonk') {
      const side = this.finger ? this.finger.p.x - (a ? a.pos[0] : 0) : 0.3; this.still(); sound.slap(); if (v.fool) { sound.boing(0.8); ui.say(foolName(v.fool), 1500, 'huge'); if (a) { a.flung = false; } } else { if (v.k.stink) { sound.stink(); ui.stink(); stage.burst(p, 26, { speed: 4, colors: [[0.6, 0.85, 0.3], [0.45, 0.7, 0.25]], shape: 1, size: 0.9, life: 1.4, drop: 0, drag: 1.5 }); } if (v.k.fire) { sound.fire(); stage.burst(p, 40, { speed: 6, colors: [[1, 0.6, 0.1], [1, 0.85, 0.3], [0.9, 0.3, 0.1]], shape: 1, size: 0.6, life: 0.6, drop: -2, drag: 1.5 }); } if (v.k.puffs) { sound.pop(0.5); a.sqv += 9; } if (v.k.curl) stage.burst(p, 24, { speed: 6, colors: [[1, 1, 0.5], [0.6, 0.9, 1]], shape: 4, size: 0.4, life: 0.5 }); sound.say(v.k.voice, 0.72, 1); ui.pop(d.saved ? say('safe') : say('bonk'), at[0] + 60, at[1] + 130, 'gold'); if (sim.hurt % 2 === 1) { sound.play(sim.hurt % 4 === 1 ? 'voice_stop' : 'voice_told', 1, 0); ui.bubble(say('title'), [at[0] - 40, at[1] - 20]); } }
      if (a) { a.aim = this.finger ? this.finger.p.clone() : null; if (a.aim) { a.aim.z += 0.42; a.aim.x += (a.aim.x > a.pos[0] ? 0.16 : -0.16); } } stage.hand.hurt(side); if (!d.saved) stage.hand.bandage(Math.min(5, sim.max - sim.hearts)); stage.shake = 1; stage.zoom = 1; if (a) a.sqv += 2; stage.burst(this.finger ? this.finger.p : p, 14, { speed: 5, colors: GOLD, shape: 4, size: 0.42, life: 0.6 }); this.slowdown(0.22, 0.32); this.buzz('error'); this.snapBonk = 0.13; this.mad = v; this.input.drop(); ui.hint(''); this.data.top = Math.max(this.data.top, sim.top);
    }
    if (type === 'bored') { const dir = Math.random() < 0.5 ? -1 : 1; stage.hopOff(v, dir); sound.say(v.k.voice, 0.7, 0.9); ui.bubble(say('bored'), [at[0], at[1] - 10]); if (!d.kind) { this.buzz('error'); sound.over(); } this.mad = v; }
    if (type === 'rude') { stage.spring(v, Math.random() < 0.5 ? -1 : 1); sound.boing(); sound.play('voice_nope', 0.9, 0); ui.say(say('rude'), 1100); }
    if (type === 'stay') { ui.bubble(say('stay'), at); a.sqv += 2; sound.say(v.k.voice, 0.8); }
    if (type === 'spotted') { if (d.thrown) { stage.spring(v, Math.random() < 0.5 ? -1 : 1); sound.boing(1.2); this.buzz('thud'); } else { stage.hopOff(v, 1); sound.boing(0.8); } ui.pop(say('good') + ' +' + comma(d.n), at[0], at[1], 'gold'); }
    if (type === 'cleared') { this.state = 'pick'; this.since = 0; this.still(); ui.hint(''); this.data.far = Math.max(this.data.far, sim.place + 1); this.ahead(sim.place + 1); if (sim.spot.id === 'moon') ui.say(say('moon'), 2200, 'huge'); this.progress.save(); }
    if (type === 'over') { this.state = 'ending'; this.since = 0; this.why = d.why; this.slowdown(0.25, 0.9); sound.over(); }
  }
  once(k) { if (this.lessons[k]) return false; this.lessons[k] = 1; return true; }
  met(v) { this.data.met[v.id] = (this.data.met[v.id] || 0) + 1; this.data.friends++; }

  // Shapes the next animals ahead of time, one at a time and out of the way, so nobody arrives with a stutter
  ahead(place) { const p = PLACES[place % PLACES.length]; const past = PLACES.slice(0, (place % PLACES.length) + 1).flatMap((q) => q.cast); this.queue = [...new Set([...p.cast, ...this.sim.guests.slice(0, 1), p.boss, ...past.reverse()])].filter((id) => !this.ready_[id]); for (const f of p.fools) if (f !== 'toy' && !this.ready_['!' + f]) this.queue.splice(1, 0, '!' + f); }
  warm(dt) { if (!this.queue || !this.queue.length) return; this.idle = (this.idle || 0) + dt; const want = this.state === 'play' ? (this.finger ? 3 : 0.9) : 0.12; if (this.idle < want) return; this.idle = 0; const id = this.queue.shift(); if (this.ready_[id]) return; this.ready_[id] = 1; if (id[0] === '!') new Animal(null, { fool: id.slice(1) }); else new Animal(id, { over: this.config.looks[id] || null }); }
  // Where the finger is on the fur
  feel(dt) {
    const { input, sim, stage } = this; input.step(dt); this.finger = null; if (!input.on || sim.stun > 0) return null; const live = sim.visitors.filter((v) => ['calm', 'tell', 'fake', 'up'].includes(v.mood)); if (!live.length) return null; const h = stage.pick(input.x, input.y - 24, live); if (!h) return null; const k = stage.high / 1280; const an = stage.of(h.w); const side = h.p.x - an.pos[0] > (this.side || 0) * -0.12 ? 1 : -1; this.side = side; this.finger = { p: h.p, w: h.w, turn: h.zone === 'head' ? side * 2.5 : h.zone === 'cheek' ? side * 1.25 : 0, vx: input.vx * k, vy: -input.vy * k }; return { v: h.w.slot, zone: h.zone, speed: input.speed };
  }
  frame(now) {
    if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const real = Math.min(0.11, Math.max(0.001, (now - this.last) / 1000)); this.last = now; this.pace(real); this.tick(real);
  }
  tick(real) {
    const { sim, stage, ui, sound } = this; this.since += real; sound.tick_(real); if (!this.editor) this.warm(real); if (this.editor) { this.editor.draw(real); return; } if (this.state === 'pause') { stage.draw(0, { visitors: sim.visitors }); return; }
    if (this.slowFor > 0) { this.slowFor -= real; if (this.slowFor <= 0) this.slow = 1; } const dt = real * this.slow; let finger = null;
    if (this.state === 'play') {
      const touch = this.feel(real); let left = dt; while (left > 1e-5) { const s = Math.min(1 / 60, left); if (this.state === 'play') sim.step(s, sim.stun > 0 ? null : touch); left -= s; } finger = sim.stun > 0 ? null : this.finger; this.purr(finger, real); this.teach(finger); ui.tick(sim, { daily: this.daily, best: this.best0 });
    } else if (this.state === 'home') { finger = this.show(real); } else if (this.state === 'pick' || this.state === 'ending') { for (const v of sim.visitors) v.t += dt; }
    for (const v of sim.visitors) if (v.mood === 'melt' && v.t > (v.boss ? 1.4 : 0.85) && stage.of(v)) stage.join(v);
    if (this.state === 'play' || this.state === 'ending') { for (const v of sim.visitors) if (!v.fool && v.mood !== 'gone' && v.mood !== 'off' && v.mood !== 'in' && stage.of(v)) ui.heart(v, stage.topOf(v)); } ui.sweep();
    if (sim.has('glasses') && this.state === 'play' && Math.random() < real * 7) for (const v of sim.visitors) if (v.mood === 'calm' && v.love && !v.fool) stage.burst(stage.of(v).spot(v.love), 1, { speed: 0.5, colors: GOLD, shape: 4, size: 0.34, drop: 0, drag: 2, life: 0.6 });
    stage.help = sim.has('robot') && this.state === 'play' ? sim.visitors.find((v) => v.mood === 'calm') : null; stage.draw(dt, { visitors: sim.visitors, finger: finger && stage.of(finger.w) ? finger : null, hand: true, shades: !!sim.mod.shades }); this.photos(real);
    if (this.state === 'pick' && this.since > 0.75 && !this.offered) { this.offered = sim.offer(); ui.perks(this.offered, sim, PLACES[(sim.place + 1) % PLACES.length]); sound.star(1); } if (this.state === 'ending' && this.since > 1.25) this.over();
  }
  purr(f, dt) {
    const v = f && f.w; const on = v && v.on > 0.05 && (v.mood === 'calm' || v.mood === 'fake') && !v.fool; const sp = f ? Math.min(1, this.input.speed / 900) : 0; if (!on) { if (this.humming) this.still(); this.sound.purr(0, 1, v ? sp : 0); return; }
    const level = v.liked < 0 ? 0 : 0.3 + v.purr * 0.7; const deep = Math.min(1.6, v.k.voice ? v.k.voice[1] : 1); this.sound.purr(level, deep, sp); this.hum = (this.hum || 0) - dt; if (this.data.set.buzz && this.hum <= 0 && window.lib.haptics) { this.hum = 0.3; this.humming = 1; window.lib.haptics.start({ intensity: v.liked < 0 ? 0.1 : 0.2 + v.purr * 0.45, sharpness: 0.1 }); }
    if (v.g > 0.45) { this.creak = (this.creak || 0) - dt; if (this.creak <= 0) { this.creak = 0.22 - v.g * 0.14; this.sound.creak(v.g); this.buzz('tick'); } }
    this.fluff = (this.fluff || 0) - dt * (0.4 + sp); if (this.fluff <= 0) { this.fluff = v.liked > 0 ? 0.13 : 0.3; if (v.liked > 0) this.stage.burst(f.p, 1, { speed: 1.6, colors: HEARTS, shape: 5, size: 0.24, drop: -1.4, drag: 1.4, life: 0.8 }); else if (v.liked === 0 && v.k.fur > 0.05) this.stage.burst(f.p, 1, { speed: 1.3, colors: [[1, 1, 1]], shape: 1, size: 0.09, drop: 0.6, drag: 2, life: 0.8 }); }
  }
  // One word of advice, only where it is needed
  teach(f) {
    const { sim, ui } = this; const v = f && f.w; ui.ask(sim.place > 0 && sim.visitors.some((w) => w.fool && w.mood === 'calm') && (this.data.nopes || 0) < 3); if (sim.place > 0 && !this.askedFool && sim.visitors.some((w) => w.fool && w.mood === 'calm')) { this.askedFool = true; ui.hint(say('real')); }
    if (this.gauge && (!v || !v.k.gauge || v.g < 0.45)) { this.gauge = false; ui.hint(''); } if (!v || v.mood !== 'calm') return; const slowish = v.k.pace === 'slow' && this.input.speed > 520; const fastish = v.k.pace === 'fast' && this.input.speed < 260 && v.on > 0.7; const key = 'l' + v.id; const more = () => { if ((this.lessons[key] || 0) >= 3) return false; this.lessons[key] = (this.lessons[key] || 0) + 0.02; return true; };
    if (slowish && more()) ui.hint(say('slowly')); else if (fastish && more()) ui.hint(say('faster')); else if (v.k.gauge && v.g > 0.6 && (this.data.seen.filter((k) => k === '*full').length < 1 || v.g > 0.88)) { ui.hint(say('letgo'), 'loud'); this.gauge = true; if (v.g > 0.85 && !this.data.seen.includes('*full')) this.data.seen.push('*full'); } else if (v.liked < 0 && v.on > 0.4 && this.once('hate' + sim.place)) ui.hint(say('hate')); else if (v.liked <= 0 && !v.found && v.on > 1.1 && !(v.k.gauge && v.g > 0.5) && (v.nudged || (this.lessons.nudge || 0) < 2)) { if (!v.nudged) { v.nudged = true; this.lessons.nudge = (this.lessons.nudge || 0) + 1; } ui.hint(say('try')); } else if (v.liked >= 0 && ui.hinted) ui.hint('');
  }
  // On the title the hand shows what to do by doing it.
  show(dt) {
    const { sim, stage } = this; const [v] = sim.visitors; if (!v) { for (let i = 0; i < 4; i++) sim.step(0.02, null); return null; } if (v.mood === 'in') { sim.step(dt, null); return null; } v.t += dt; this.demo += dt; const cyc = this.demo % 4.2; if (cyc > 3.1) { v.on = 0; v.liked = 0; return null; } const x = 360 + Math.sin(this.demo * 6.4) * 74; const y = 560 + Math.sin(this.demo * 1.3) * 26; const h = stage.pick(x, y, [v]); if (!h) return null; v.on = 1; v.liked = 1; const k = stage.high / 1280; if (Math.random() < dt * 5) stage.burst(h.p, 1, { speed: 1.6, colors: HEARTS, shape: 5, size: 0.24, drop: -1.4, drag: 1.4, life: 0.8 }); return { p: h.p, w: v, vx: Math.cos(this.demo * 6.4) * 470 * k, vy: 0 };
  }
  // Pictures are taken straight after the frame is drawn, when the canvas still holds it.
  photos(dt) { if (this.snapBonk > 0) { this.snapBonk -= dt; if (this.snapBonk <= 0) this.shot = { c: this.snap(), v: this.mad, bad: true }; } if (this.snapFriend > 0) { this.snapFriend -= dt; if (this.snapFriend <= 0 && !(this.shot && this.shot.bad && !this.nice.boss)) this.shot = { c: this.snap(), v: this.nice }; } }
  snap(w = 560, h = 560) { const g = this.stage.gl.domElement; const c = document.createElement('canvas'); c.width = w; c.height = h; const s = g.width; const cy = Math.max(0, Math.min(g.height - s, g.height * 0.47 - s / 2)); c.getContext('2d').drawImage(g, 0, cy, s, s, 0, 0, w, h); return c; }

  over() {
    const { sim, data, progress } = this; this.state = 'over'; this.since = 0; this.still(); const before = Object.keys(HANDS).filter((h) => HANDS[h].at <= data.friends - sim.friends).length; const now = progress.hands; const record = !this.daily && sim.score > data.best; const { best } = data; if (record) { data.best = sim.score; Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(sim.score)).catch((e) => window.lib.log('score not sent: ' + e.message)); }
    data.runs++; if (now.length > before) data.hand = now[now.length - 1]; progress.save(); const v = this.shot && this.shot.v; const who = v ? (v.fool ? foolShort(v.fool) : nick(v.id)) : ''; const caption = this.shot && this.shot.bad ? say('share1', { n: who }) : who ? who + ' ♥' : say('title');
    this.outcome = { score: sim.score, best: Math.max(best, sim.score), record: record && best > 0, friends: sim.friends, total: data.friends, nextHand: progress.nextHand, lastHand: now[now.length - 1], newHand: now.length > before ? now[now.length - 1] : null, photo: this.shot && this.shot.c, caption }; this.sound.scene(false, true); this.ui.over(this.outcome); if (record && best > 0) { this.sound.win(); this.stage.burst({ x: 0, y: 2.5, z: 1 }, 60, { speed: 7, colors: CONFETTI, size: 0.26, life: 2, drop: 5, drag: 1 }); } this.stage.hand.wear(data.hand);
  }
  share() {
    const o = this.outcome; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const g = c.getContext('2d'); g.fillStyle = '#ff6f91'; g.fillRect(0, 0, 720, 1080); g.fillStyle = '#ff86a3'; for (let i = 0; i < 9; i++) { g.save(); g.translate(360, 480); g.rotate((i / 9) * 6.283); g.beginPath(); g.moveTo(0, 0); g.lineTo(-170, -1200); g.lineTo(170, -1200); g.fill(); g.restore(); }
    const text = (t, x, y, s, fill, w = 660) => { g.font = s + "px 'Titan One', sans-serif"; while (g.measureText(t).width > w && s > 20) { s -= 2; g.font = s + "px 'Titan One', sans-serif"; } g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = s * 0.22; g.strokeStyle = '#2a1a30'; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
    g.save(); g.translate(360, 480); g.rotate(-0.045); g.fillStyle = '#2a1a30'; g.fillRect(-288, -300, 584, 690); g.fillStyle = '#fffaf0'; g.fillRect(-292, -308, 584, 690); if (o.photo) g.drawImage(o.photo, -268, -284, 536, 536); g.restore(); text(say('title'), 360, 118, 84, '#ffd23a'); g.save(); g.translate(360, 480); g.rotate(-0.045); text(o.caption, 0, 332, 58, '#ffffff', 540); g.restore(); return c;
  }
  // Small pictures of the friends for the album, drawn once each
  portrait(id, known) {
    if (!known) return null; if (!this.pics[id]) { const { stage } = this; const a = new Animal(id, { over: this.config.looks[id] || null }); a.detail(8); a.pos = [0, 0, 0]; for (let i = 0; i < 12; i++) a.act(0.05, { mood: 'melt', m: 0.0, love: null }); a.sway.rotation.z = 0; const keep = stage.scene.children.slice(); for (const o of keep) o.visible_ = o.visible; for (const o of keep) if (o !== stage.back) o.visible = false; stage.scene.add(a.root); const { cam } = stage; const p = cam.position.clone(); const m = a.eyes[0].position.y + (a.k.blob ? 0 : 1.42 + (a.k.neck || 0)); cam.position.set(0, m - 0.02, 8.4); cam.lookAt(0, m - 0.06, 0); cam.updateMatrixWorld(); stage.gl.render(stage.scene, cam); const g = stage.gl.domElement; const c = document.createElement('canvas'); c.width = c.height = 128; const s = g.width * 0.8; c.getContext('2d').drawImage(g, (g.width - s) / 2, (g.height - s) / 2, s, s, 0, 0, 128, 128); stage.scene.remove(a.root); for (const o of keep) o.visible = o.visible_; cam.position.copy(p); this.pics[id] = c; } return this.pics[id];
  }

  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.still(); this.input.drop(); this.ui.pause(this.data.set, true); this.sound.scene(false, true); }
  menu() { this.state = 'menu'; this.still(); }
  act(a, of) {
    if (!a) return; this.sound.start(); if (this.editor) { this.sound.tap(); this.editor.act(a, of); return; } if (a !== 'nope') { this.sound.tap(); this.buzz('tick'); } const d = this.data;
    if (a === 'pause') this.pause(); if (a === 'nope' && this.state === 'play') { const v = this.sim.nope(); if (v && v.fool) { d.nopes = Math.min(9, (d.nopes || 0) + 1); this.ui.hint(''); } }
    if (a === 'resume') { this.ui.screen.innerHTML = ''; this.state = 'play'; this.sound.scene(true); } if (a === 'again') { const c = this.daily; this.begin(c && !this.progress.today.done ? c : null); }
    if (a === 'perk' && this.offered) { this.offered = null; this.ui.screen.innerHTML = ''; this.sound.pop(1.3); this.state = 'play'; this.sim.pick(of); }
    if (a === 'home') this.home(); if (a === 'settings') { this.back = 'home'; this.menu(); this.ui.pause(d.set, false); } if (a === 'flip') { d.set[of] = !d.set[of]; this.apply(); if (!d.set.buzz) this.still(); this.progress.save(); this.ui.pause(d.set, this.state === 'pause', true); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'from') { d.start = Math.max(0, Math.min(PLACES.length - 1, d.far, d.start + Number(of))); this.progress.save(); this.home(); } if (a === 'daily') this.begin(this.progress.today);
    if (a === 'album' || a === 'hands' || a === 'board') { this.back = this.state === 'over' ? 'over' : 'home'; this.menu(); if (a === 'album') this.ui.album(d, (id, known) => this.portrait(id, known)); if (a === 'hands') { this.ui.clear(); this.ui.hands(d, d.hand); } if (a === 'board') { this.ui.board(null); Promise.resolve().then(() => window.lib.getTopNEntriesFromLeaderboard(10)).then((r) => { if (this.state === 'menu') this.ui.board((r && r.entries) || [], r && r.userRank); }).catch(() => { if (this.state === 'menu') this.ui.board([], null); }); } }
    if (a === 'hand') { if (d.friends >= HANDS[of].at) { d.hand = of; this.progress.save(); this.stage.hand.wear(of); this.sound.pop(); } this.ui.hands(d, d.hand); } if (a === 'back') { if (this.back === 'over') { this.state = 'over'; this.outcome.photo = this.outcome.photo && this.outcome.photo.isConnected ? this.outcome.photo : this.outcome.photo; this.ui.over(this.outcome); } else this.home(); }
    if (a === 'share') { const o = this.outcome; Promise.resolve().then(() => window.lib.share && window.lib.share({ image: this.share(), title: o.caption.slice(0, 48), description: say('shareText'), text: say('shareText') })).catch(() => {}); }
  }
  // Draws fewer dots and shorter fur when a phone cannot keep up
  pace(dt) { if (!this.auto || document.hidden) return; this.times.push(dt); if (this.times.length < 30) return; const avg = this.times.reduce((x, y) => x + y, 0) / this.times.length; this.times = []; const k = this.stage.k; if (avg > 1 / 42 && k > 0.55) this.stage.quality(Math.max(0.55, k - (avg > 1 / 26 ? 0.3 : 0.15))); }
  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.still(); this.input.stop(); this.ui.stop(); this.sound.stop(); if (this.editor) this.editor.close(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); if (this.stage) this.stage.stop(); }
}
export { KINDS, kindName };
