// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { TOYS, TOY_IDS } from './kinds.js';
import { HATS } from './models.js';
import { COUNT, PLACES, build, randomizer } from './places.js';
import { Progress, lapOf } from './progress.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage } from './stage.js';
import { UI } from './ui.js';
import { big, comma, money, page, place, say, toy } from './words.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const MUG = { x: 0.35, z: 0.3, w: 5.4, y: 1.0, pitch: 0.5 };

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; this.progress = new Progress(); page(); this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of), (id) => this.stage.icon(id));
    this.input = new Input(document.getElementById('game'), (s) => this.ui.thumb(this.state === 'play' ? s : null)); this.input.tap = () => { if (this.state === 'home') { this.sound.start(); this.begin(); } }; this.state = 'load'; this.times = []; this.frame = this.frame.bind(this);
  }

  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {}); this.stage = new Stage(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q));
    await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply(); this.stage.hat = this.data.hat;
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide); this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if ((e.key === 'Enter' || e.key === ' ') && this.state === 'result' && !e.repeat) { if (!this.outcome.won) this.act('again'); else if (!this.outcome.offer.length) this.act('next'); } }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.state = 'edit'; this.editor = new Editor(this); this.editor.open(); } else this.home(); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }

  // daily: a minute in the place of the day, with the toy of the day.
  fresh(n, daily = false) {
    const p = this.data; const day = this.progress.today; this.daily = daily; this.n = daily ? day % COUNT : n; const room = build(this.n, 0, this.config.extra); const o = { toy: p.toy, cards: { ...p.cards }, tuning: this.config.tuning, seed: (Math.random() * 1e9) | 0, first: n === 0 && p.far === 0 && !daily, ease: daily ? 1 : Math.max(0.7, 1 - 0.1 * p.fails), on: (type, d) => this.happen(type, d) };
    if (daily) { const rand = randomizer(day); o.daily = true; o.toy = TOY_IDS[1 + Math.floor(rand() * (TOY_IDS.length - 1))]; o.seed = day; room.hp = 1.6; } else if (n >= COUNT) o.gifts = [0, 1].map(() => TOY_IDS[1 + Math.floor(Math.random() * (TOY_IDS.length - 1))]);
    this.sim = null; this.sim = new Sim(room, o); this.stage.enter(this.sim); this.cash = 0; this.photo = null; this.photoN = -1; this.photoT = 0; this.stillT = 0; this.slowT = 0; this.sounds = 0; this.shown = 0; this.moved = 0; this.priceT = -9; this.toyT = -9; this.tokT = -9; this.adultT = -99;
  }

  home() { this.state = 'home'; this.input.clear(); this.input.on = false; this.fresh(this.data.room); this.sim.baby.idle = 9; this.stage.face = undefined; this.ui.clear(); this.ui.title(this.data, this.daily_(), this.data.owed.length ? this.ui.offer(say('choose'), this.data.owed, this.data.cards) : ''); this.sound.scene(false, true); }
  daily_() { return this.data.far >= 2 && this.data.day.id !== this.progress.today; }
  // The first touch on the title is already the first steps.
  begin() { this.state = 'play'; this.input.clear(); this.input.on = true; this.ui.play(this.sim); this.sound.rate = 1; this.sound.scene(true); }
  enter(n, daily) { if (!daily) this.data.room = n; this.fresh(n, daily); this.begin(); this.ui.flash(); this.sound.whoosh(1); const lap = lapOf(this.n); this.ui.say(daily ? say('dailyGo') : (lap && n % COUNT === 0 ? say('lap', { n: lap + 1 }) + '<br>' : '') + place(PLACES[this.n % COUNT].id) + (this.sim.twist ? '<br><span class="got">' + say(this.sim.twist) + '!</span>' : ''), this.sim.twist ? 2200 : 1500); }

  at(o, y = 1.5) { return this.stage.spot(o.x, y, o.z); }
  pop(html, o, y, cls) { const [x, py] = this.at(o, y); this.ui.pop(html, x, py, cls); }
  still(s) { this.stillT = Math.max(this.stillT, s); }
  happen(type, d) { if (this.sim && this['on_' + type]) this['on_' + type](d, this.sim, this.stage, this.sound, this.ui); }

  // ---- what each event of the rules looks, sounds and feels like
  on_spin(d, sim, stage, sound) { sound.whoosh(d.c); stage.sqv += 5 + d.c * 4; this.buzz(d.c > 0.9 ? 'tap' : 'tick'); if (d.c > 0.95) { stage.ring(sim.baby.x, sim.baby.z, sim.reach * 1.4, [1, 0.88, 0.35], 0.35); if (!this.data.met.includes('full')) this.data.met.push('full'); } if (sim.spins >= 2 && !this.data.met.includes('swing')) this.data.met.push('swing'); }
  on_crack({ o, by }, sim, stage, sound, ui) { if (by === 'chain') return; stage.burst(o.x, o.y + o.k.h * 0.5, o.z, 4, { speed: 4, colors: o.k.smash || ['#fff'], size: 0.14 }); if (this.sounds++ < 3) sound.slam(false); if (o.big) { stage.shake = Math.max(stage.shake, 0.6); this.still(0.05); this.buzz('thud'); sound.slam(true); sound.play('sfx_smash', 0.6, 300); stage.crumble(o, 9, [0, 0.5], 7); ui.thump(); stage.burst(o.x, o.k.h * 0.4, o.z, 14, { speed: 7, colors: o.k.smash || ['#fff'], size: 0.3 }); } }
  price(t) { this.priceT = t; }
  noise(o) { const { sound, sim } = this; const n = sim.chain; if (this.sounds++ > 3) return; if (n > 1) sound.clink(Math.min(29, n % 30)); if (o.k.glass) sound.china(); else if (o.k.metal) sound.metal(clamp(o.k.half / 1.5)); else if (o.k.pop) sound.pop(); else sound.crunch(clamp(o.k.half / 1.6)); const kind = TOYS[sim.toy]; const now = sim.t; if (kind.noise && now - (this.toyT || -9) > 0.35) { this.toyT = now; sound[kind.noise](); } }
  on_broke({ o, nx, nz, fly }, sim, stage, sound, ui) {
    const heavy = o.k.half >= 1 || o.k.h > 2.4; stage.smash(o, [nx, nz], 4 + sim.S * 2.5); this.noise(o); if (heavy) { stage.shake = Math.max(stage.shake, 0.42 + 0.12 * o.k.half); this.still(0.045); this.buzz('thud'); sound.play('sfx_smash', 0.55, 450); } else { stage.shake = Math.max(stage.shake, 0.2); if (this.sounds < 3) this.buzz('tick'); }
    if (o.k.alarm && this.sounds < 3) sound.alarm(); if (o.k.jingle) sound.jingle(); if (o.k.v >= sim.bill * 0.012 && sim.t - (this.priceT || -9) > 0.22) this.price(sim.t), this.pop(money(o.k.v * (1 + 0.5 * sim.lap)), o, o.y + o.k.h, 'gold'); ui.thump(); this.flying(fly ? 0.25 : 0.12);
  }
  on_floor({ o, nx, nz }, sim, stage) { stage.smash(o, [nx, nz], 5); this.noise(o); if (o.big) { stage.shake = 0.7; this.still(0.05); this.buzz('thud'); } this.flying(0.2); }
  on_shatter(o, sim, stage, sound) { stage.crumble(o, 4, [0, 0], 3); stage.puff(o.x, o.z, 3, 0.4); if (this.sounds++ < 3) { if (o.k.glass) sound.china(); else sound.slam(false); } }
  on_land({ o, v }, sim, stage, sound) { if (o.k.half > 0.8) { stage.puff(o.x, o.z, 5, 0.6); stage.shake = Math.max(stage.shake, 0.3); } if (this.sounds++ < 3) sound.thud(v * o.k.half); }
  on_thump(o, sim, stage, sound) { if (this.sounds++ < 3) sound.slam(o.big); if (o.big) stage.shake = Math.max(stage.shake, 0.6); }
  on_bump(o, sim, stage, sound) { sound.boing(); stage.sqv += 6; }
  on_tok(o, sim, stage, sound) { sound.tok(); if (sim.t - (this.tokT || -9) > 1.5) { this.tokT = sim.t; this.pop(say('tok'), o, 2.5); } }
  on_chain({ n }, sim, stage, sound, ui) { if (n >= 10 && n % 10 === 0) { ui.pop(say('chain') + ' ×' + n, 360, 1090, n % 50 === 0 ? 'big' : 'gold'); if (n % 20 === 0) { sound.play(n % 40 ? 'sfx_giggle' : 'sfx_giggle2', 0.75, 3500); stage.glee = 1; } } }
  on_boom({ x, z, r }, sim, stage, sound) { sound.boom(); stage.shake = Math.max(stage.shake, 0.8); this.buzz('thud'); this.still(0.05); stage.burst(x, 0.8, z, 24, { speed: 8, colors: ['#ffd23a', '#ff8a2e', '#fff', '#ef4b4b'], size: 0.6 * r ** 0.4, shape: 1, life: 0.55, drop: 2, drag: 3 }); stage.burst(x, 0.8, z, 14, { speed: 9, colors: ['#ffd23a', '#fff'], size: 0.25 }); this.flying(0.15); }
  on_note(o, sim, stage, sound) { sound.chord(); }
  on_gift(g, sim, stage, sound) { sound.whistle(); }
  on_giftLand(g, sim, stage, sound) { sound.slam(true); stage.puff(g.x, g.z, 14, 0.7); stage.shake = Math.max(stage.shake, 0.6); this.buzz('tap'); }
  on_toy({ type }, sim, stage, sound, ui) { const b = sim.baby; stage.icon('toy:' + type); ui.say('<span class="got">' + toy(type) + '!</span>', 1500, 'huge'); ui.gift('toy:' + type); sound.treat(); sound.play('sfx_giggle2', 0.9, 600); this.buzz('success'); this.slowT = 0.35; stage.burst(b.x, 1.4, b.z, 34, { speed: 8, colors: ['#ffd23a', '#ff8fb8', '#7fd0f5', '#fff'], size: 0.3, life: 1.1 }); stage.ring(b.x, b.z, 4 * sim.S, [1, 0.9, 0.4]); stage.glee = 1.4; stage.sqv += 9; if (!this.daily) { if (!this.data.toys.includes(type)) this.data.toys.push(type); this.data.toy = type; } }
  on_grow(d, sim, stage, sound, ui) { const b = sim.baby; ui.say(say('grow'), 1300, 'huge'); sound.up(); sound.play('sfx_giggle', 1, 300); this.buzz('success'); this.slowT = 0.4; stage.ring(b.x, b.z, 5 * sim.S, [1, 0.9, 0.4], 0.5); stage.puff(b.x, b.z, 18, 0.9); stage.shake = Math.max(stage.shake, 0.7); stage.sqv -= 12; stage.glee = 1.6; }
  on_snack(s, sim, stage, sound) { sound.gulp(); stage.sqv += 4; stage.burst(sim.baby.x, sim.S, sim.baby.z, 6, { shape: 4, colors: ['#ffd23a'], size: 0.3, speed: 4 }); }
  on_confetti(o, sim, stage, sound) { sound.pop(); stage.burst(o.x, 1, o.z, 18, { speed: 6, colors: ['#ffd23a', '#ff8fb8', '#7fd0f5', '#7be05a'], size: 0.22, life: 1.1 }); }
  on_stick({ t, o }, sim, stage) { t.stuck = t.stuck || []; if (t.stuck.length > 22) t.stuck.shift(); const a = Math.random() * 6.28; const y = Math.random() * 1.6 - 0.6; const w = Math.sqrt(Math.max(0, 1 - y * y)); t.stuck.push({ x: Math.cos(a) * w, y, z: Math.sin(a) * w, a, b: a * 2, s: 0.3 + Math.random() * 0.25, c: o.k ? stage.tintOf(o, (o.k.smash && o.k.smash[0]) || '#fff') : [0.3, 0.5, 0.82] }); }
  on_potty(o, sim, stage, sound, ui) { ui.say(say('potty'), 1500, 'gold'); sound.treat(); }
  on_jackpot(p, sim, stage, sound, ui) { ui.say(say('jackpot'), 1400, 'huge'); sound.win(); this.buzz('success'); this.slowT = 0.35; stage.burst(p.x, 1, p.z, 50, { speed: 9, colors: ['#ffd23a', '#fff3b0', '#ffb01f'], size: 0.35, life: 1.2 }); stage.shake = 0.8; }
  on_tantrum(d, sim, stage, sound, ui) { ui.say(say('tantrum'), 1500, 'huge blue'); sound.play('sfx_wail', 1, 300); this.buzz({ intensity: 1, duration: 700 }); stage.shake = 1; this.slowT = 0.3; sound.rate = 1.12; }
  on_cry(b, sim, stage, sound) { sound.boomy(); stage.shake = Math.max(stage.shake, 0.4); }
  on_calm(d, sim, stage, sound) { sound.rate = 1; }
  on_yawn(d, sim, stage, sound, ui) { sound.play('sfx_yawn', 1, 2500); ui.say(say('sleepy'), 1700, 'blue'); this.buzz('warning'); }
  on_adult(f, sim, stage, sound) { if (sim.t - (this.adultT || -99) > 14 || this.adultN !== this.n) { this.adultT = sim.t; this.adultN = this.n; if (f.way === 'hug') sound.play('voice_nap', 0.9, 8000); } }
  on_lunge(f, sim, stage, sound) { sound.tok(); }
  on_hug(f, sim, stage, sound, ui) { this.pop(say('hug'), f, 3, 'blue'); sound.lull(); this.buzz('warning'); stage.sqv += 6; }
  on_free(f, sim, stage, sound) { sound.bonk(); stage.burst(f.x, 1, f.z, 8, { shape: 4, colors: ['#ffd23a', '#fff'], size: 0.35, speed: 5 }); }
  on_throw(f, sim, stage, sound) { sound.whoosh(0); }
  on_splat({ s, hit }, sim, stage, sound) { sound.squelch(); stage.burst(s.x, 0.4, s.z, 12, { speed: 4, colors: ['#fff', '#fff3d0'], size: 0.35, shape: 2 }); if (hit) { this.pop(say('milk'), sim.baby, 2.6, 'blue'); this.buzz('tap'); } }
  on_bonk({ f, v }, sim, stage, sound) { sound.bonk(); if (v > 7 && f.way !== 'song') sound.play('sfx_yelp', 0.6, 1400); this.buzz('tap'); this.still(0.04); stage.burst(f.x, f.y + f.tall, f.z, 9, { shape: 4, colors: ['#ffd23a', '#fff'], size: 0.38, speed: 6 }); this.flying(0.3); }
  on_flop(f, sim, stage) { stage.puff(f.x, f.z, 4, 0.4); }
  on_clang(f, sim, stage, sound) { sound.clang(); stage.shake = Math.max(stage.shake, 0.4); stage.burst(f.x, 1.4, f.z, 8, { colors: ['#ffd23a', '#fff'], size: 0.2, speed: 6 }); }
  on_stink(f) { this.pop(say('stink'), f, 2.4); }
  on_poot(b, sim, stage, sound) { sound.poot(); }
  on_loose(o, sim, stage, sound, ui) { ui.say(say('loose', { x: big(o.type) }), 2200, big(o.type).length > 9 ? 'gold' : 'huge'); sound.alarm(); this.buzz('success'); stage.shake = 0.9; stage.ring(o.x, o.z, o.k.half * 2, [1, 0.85, 0.3], 0.7); }
  on_won(o, sim, stage, sound, ui) { ui.flash(); this.slowT = 0.9; stage.shake = 1.4; sound.boom(); sound.play('sfx_crash', 1, 100); this.buzz([{ intensity: 1, sharpness: 0.2, duration: 400 }, { intensity: 1, sharpness: 0.8, delay: 90 }]); stage.crumble(o, 40, [0, 0.4], 9); stage.burst(o.x, o.k.h * 0.5, o.z, 60, { speed: 11, colors: [...(o.k.smash || []), '#ffd23a'], size: 0.4, life: 1.4 }); stage.puff(o.x, o.z, 26, 1.6, [1, 0.97, 0.94], 7); this.pop(money(o.k.v * (1 + 0.5 * sim.lap)), o, 2, 'big'); this.photoT = 0.28; this.photoBig = true; this.finish(true, 2.7); }
  on_time(d, sim, stage, sound, ui) { ui.say(say('time'), 1500, 'huge'); sound.win(); this.finish(true, 1.6); }
  on_nap(d, sim, stage, sound, ui) { sound.over(); sound.rate = 1; setTimeout(() => sound.play('sfx_snore', 1, 100), 700); this.buzz('error'); this.photoT = 1.4; this.photoBig = true; ui.say(''); this.finish(false, 2.1); }

  // Keep the picture of the wildest moment.
  flying(wait) { if (this.photoT > 0) return; const { sim, stage } = this; const n = sim.flying.length + stage.chunks.length * 0.1 + sim.folk.filter((f) => f.state === 'fly').length * 4 + (sim.rage > 0 ? 5 : 0); if (n > this.photoN + 3) { this.photoN = n; this.photoT = wait; } }
  snap() { const { stage, sim } = this; stage.gl.render(stage.scene, stage.cam); const g = stage.gl.domElement; const k = g.width / 720; const c = document.createElement('canvas'); c.width = 556; c.height = 388; const o = sim.stage === 'won' && !this.daily ? { x: (sim.baby.x + sim.big.x) / 2, z: (sim.baby.z + sim.big.z) / 2 } : sim.baby; const [, y] = this.at(o, 1); const h = (720 * 388) / 556; const top = clamp(y - h * 0.55, 150, 1280 - h); c.getContext('2d').drawImage(g, 0, top * k, 720 * k, h * k, 0, 0, 556, 388); this.photo = c; }

  finish(won, wait) {
    this.input.clear(); this.input.on = false; this.state = 'end'; this.wait = wait; this.ui.tip(''); this.ui.point(null); const p = this.data; const { sim, n, daily } = this; const cash = Math.round(sim.money); const P = sim.place; p.total += sim.smashed; const o = (this.outcome = { won, n, daily, par: P.par, goal: P.chain, money: cash, chain: sim.best, count: sim.smashed, time: sim.t, share: 0, stars: [], offer: [], end: won && !daily && n % COUNT === COUNT - 1 });
    if (daily) { const today = this.progress.today; const first = p.day.id !== today; o.best = first ? 0 : p.day.best; o.record = cash > o.best && !first; if (first) { p.owed = this.progress.offer(); o.offer = p.owed; } p.day = { id: today, best: Math.max(cash, o.best) }; o.best = p.day.best; if (!p.toys.includes(p.toy)) p.toy = 'duck'; }
    else if (won) {
      const had = this.progress.stars; const best = p.best[n] || 0; o.record = best > 0 && cash > best; if (cash > best) p.best[n] = cash; o.stars = [true, sim.t <= P.par, sim.best >= P.chain]; const s = o.stars.filter(Boolean).length; const old = p.stars[n] || 0; p.stars[n] = Math.max(old, s); if (n >= p.far || s > old) { p.owed = this.progress.offer(); o.offer = p.owed; } p.far = Math.max(p.far, n + 1); p.room = n + 1; p.fails = 0; const now = this.progress.stars; const hat = Object.keys(HATS).find((h) => HATS[h] > had && HATS[h] <= now); if (hat) { p.hat = hat; o.hat = hat; }
    } else { p.fails++; o.share = Math.min(99, Math.round((sim.stage === 'nap' && sim.got >= sim.need ? 0.9 : (sim.got / sim.need) * 0.9) * 100)); }
    this.progress.save(); const total = Math.round(p.total); Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(total)).catch((e) => window.lib.log('score not sent: ' + e.message));
  }
  result() { this.state = 'result'; if (!this.photo) this.snap(); this.outcome.photo = this.photo; this.ui.result(this.outcome, this.data.cards); this.stage.hat = this.data.hat; if (this.outcome.won) this.sound.win(); this.sound.rate = 1; this.sound.scene(false, true); }

  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.input.clear(); this.ui.say(''); this.ui.pause(this.data.set, true); this.sound.scene(false, true); }
  menu(show) { if (this.state !== 'menu') this.from = this.state; this.state = 'menu'; if (this.from !== 'pause') this.ui.clear(); show(); }

  act(a, of) {
    this.sound.start(); this.sound.tap(); this.buzz('tick'); if (this.editor) return this.editor.act(a, of); const { ui, data } = this;
    if (a === 'pause') this.pause(); if (a === 'resume') { ui.play(this.sim); this.state = 'play'; this.input.on = true; this.sound.scene(true); }
    if (a === 'next') { if (this.outcome.daily) this.home(); else this.enter(this.n + 1); } if (a === 'again') { if (this.daily) this.enter(0, true); else this.enter(this.n); } if (a === 'enter') this.enter(Number(of)); if (a === 'daily') this.enter(0, true);
    if (a === 'card' && data.owed.includes(of)) { data.cards[of] = (data.cards[of] || 0) + 1; data.owed = []; this.sound.up(); this.progress.save(); if (this.state === 'result' && !this.outcome.daily) this.enter(this.n + 1); else this.home(); }
    if (a === 'settings') this.menu(() => ui.pause(data.set, false)); if (a === 'flip') { data.set[of] = !data.set[of]; this.apply(); this.progress.save(); ui.pause(data.set, this.state === 'pause'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'places') this.menu(() => ui.places(data, this.progress.stars)); if (a === 'toys') this.menu(() => ui.toys(data, this.progress.stars)); if (a === 'board') this.menu(() => this.board());
    if (a === 'tie') { data.toy = of; if (this.from === 'pause' && !this.daily) this.sim.give(of, true); this.progress.save(); ui.toys(data, this.progress.stars); } if (a === 'wear') { data.hat = of; this.stage.hat = of; this.progress.save(); ui.toys(data, this.progress.stars); }
    if (a === 'back') { if (this.from === 'result') { this.state = 'result'; this.outcome.hat = null; this.outcome.offer = data.owed; ui.result(this.outcome, data.cards); } else if (this.from === 'pause') { this.state = 'pause'; ui.play(this.sim); ui.tick(this.sim, this.cash); ui.pause(data.set, true); } else this.home(); } if (a === 'share') this.share();
  }
  async board() { this.ui.board(null, null, this.data.total); const open = this.ui.screen.firstChild; let r = null; try { r = await window.lib.getTopNEntriesFromLeaderboard(10); } catch (e) { window.lib.log('board not read: ' + e.message); } if (this.ui.screen.firstChild === open) this.ui.board((r && r.entries) || [], r && r.userRank, this.data.total); }

  // The photo as a picture to send. The bottom stays clear for the PLAY button.
  share() {
    const o = this.outcome; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'); x.fillStyle = '#3b7fd8'; x.fillRect(0, 0, 720, 1080); x.fillStyle = '#5a9bee'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(360, 480); x.arc(360, 480, 900, (i * Math.PI) / 6, ((i + 0.5) * Math.PI) / 6); x.fill(); }
    x.textAlign = 'center'; x.lineJoin = 'round'; const line = (s, size, y, color, max = 640) => { do x.font = size + "px 'Titan One', sans-serif"; while (x.measureText(s).width > max && (size -= 2) > 18); x.lineWidth = size * 0.2; x.strokeStyle = '#2a1a30'; x.strokeText(s, 360, y); x.fillStyle = color; x.fillText(s, 360, y); };
    line(o.won ? (o.daily ? say('daily') : say('gone', { x: place(PLACES[o.n % COUNT].id) })) : say('nap'), 76, 116, '#ffd23a'); x.save(); x.translate(360, 410); x.rotate(-0.03); x.fillStyle = '#2a1a30'; x.fillRect(-338, -242, 676, 484); x.fillStyle = '#fff'; x.fillRect(-330, -234, 660, 468); if (o.photo) x.drawImage(o.photo, -314, -219, 628, 438); x.restore(); line(money(o.money), 150, 800, '#fff'); line(say('chain') + ' ×' + o.chain, 54, 890, '#ffd23a');
    Promise.resolve(window.lib.share?.({ image: c, title: say('share', { n: comma(o.count) }).slice(0, 48), description: say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return; const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.stage.scale; if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { sim, stage, ui, input } = this; this.sound.tick_(dt); this.sounds = 0; if (this.editor) { this.editor.draw(dt); return; } if (this.state === 'pause' || this.state === 'menu') { stage.draw(this.sim, 0); return; }
    let k = 1; if (this.stillT > 0) { this.stillT -= dt; k = 0.08; } else if (this.slowT > 0) { this.slowT -= dt; k = 0.3; } const st = dt * k;
    if (this.state === 'home') { stage.draw(sim, dt, { mug: MUG }); return; }
    if (this.state === 'play') { const dir = input.heading; if (dir) this.moved += dt; if (input.tapped && !dir && !sim.baby.spin && sim.t > 0.3) sim.whirl(); const parts = Math.ceil(st / 0.034) || 1; for (let i = 0; i < parts && this.state === 'play'; i++) sim.step(st / parts, dir); }
    else if (this.state === 'end' || this.state === 'result') { const parts = Math.ceil(st / 0.034) || 1; for (let i = 0; i < parts; i++) sim.step(st / parts, null); if (this.state === 'end') { this.cash = sim.money; ui.tick(sim, this.cash); this.wait -= dt; if (this.wait <= 0) { stage.draw(sim, st); this.result(); return; } } }
    if (this.state === 'play') { this.cash += (sim.money - this.cash) * Math.min(1, dt * 9); if (sim.money - this.cash < 1) this.cash = sim.money; ui.tick(sim, this.cash); this.guide(sim, stage, ui); this.sound.duck(clamp(sim.wake * 2.2, 0.35, 1)); }
    stage.draw(sim, st || dt * 0.1); if (this.photoT > 0) { this.photoT -= dt; if (this.photoT <= 0) { this.snap(); if (this.photoBig) this.photoT = 0; this.photoBig = false; } }
  }

  // The few words a newcomer needs, and the arrow to what matters now.
  guide(sim, stage, ui) {
    const { met } = this.data; const b = sim.baby; if (!met.includes('swing')) ui.tip(this.moved < 0.7 ? say('drag') : sim.charge > 0.7 || (!b.spin && sim.spins > 0 && !sim.held) ? (sim.held ? say('swing') : say('again2')) : ''); else if (!met.includes('full') && sim.spins >= 2 && sim.t < 40) ui.tip(sim.held ? say('full') : ''); else ui.tip('');
    const near = sim.target(); stage.hint = b.idle > 2.2 ? near : null; let t = sim.gifts.find((g) => g.y === 0) || sim.potty || (sim.stage === 'big' ? sim.big : null); if (!t && b.idle > 2.2) t = near; if (!t) { ui.point(null); return; }
    const [x, y] = stage.spot(t.x, 1, t.z); if (x > 40 && x < 680 && y > 190 && y < 1230) { ui.point(null); return; } const [bx, by] = this.at(b, 0.8); const a = Math.atan2(y - by, x - bx); const c = Math.cos(a); const s = Math.sin(a); const far = Math.min(c > 0 ? (650 - bx) / c : c < 0 ? (70 - bx) / c : 1e9, s > 0 ? (1190 - by) / s : s < 0 ? (240 - by) / s : 1e9); ui.point({ x: bx + c * far, y: by + s * far, a });
  }

  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.ui.stop(); this.sound.stop(); this.editor?.close(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); this.stage?.stop(); window.lib.haptics?.stop?.(); }
}
