// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { NOSES, Progress } from './progress.js';
import { COUNT, build, roomId } from './rooms.js';
import { PERFECT, Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage } from './stage.js';
import { infect, levels, offer, sick } from './symptoms.js';
import { UI } from './ui.js';
import { headline, money, page, place, say, symptom } from './words.js';

const NEXT = 6; // seconds the front page waits for a choice before it takes the first one
const HEAR = { china: ['vase', 'plate', 'cups', 'urn', 'glass', 'bust', 'screen', 'tv', 'cooler'], click: ['domino'], card: ['card', 'flat', 'paper', 'books'] };
const NOISE = {}; for (const [noise, types] of Object.entries(HEAR)) for (const t of types) NOISE[t] = noise;

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; this.progress = new Progress(); page(); this.sound = new Sound(this.config.tuning.music); this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.input = new Input(document.getElementById('game'), (s) => this.ui.thumb(this.state === 'play' ? s : null)); this.input.tap = () => { if (this.state === 'home') { this.sound.start(); this.begin(); } }; this.state = 'load'; this.times = []; this.frame = this.frame.bind(this);
  }

  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {}); this.stage = new Stage(document.getElementById('view')); const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q));
    await Promise.all([fonts, this.progress.load()]); if (this.gone) return; this.apply(); this.stage.wear(this.data.nose);
    this.hide = () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.rest(); } else this.sound.apply(); }; document.addEventListener('visibilitychange', this.hide); this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if ((e.key === 'Enter' || e.key === ' ') && this.state === 'paper' && !e.repeat) this.act(this.outcome.won ? 'next' : 'again', this.outcome.offer[0]?.id); }; window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.state = 'edit'; this.editor = new Editor(this); this.editor.open(); } else this.home(); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  room(n) { const r = build(n, this.config.extra, sick(this.data.kit)); r.encore = n > 0 || this.data.far > 0; if (n % COUNT === this.progress.today) r.rate *= 2; return r; }
  fresh(n) { this.n = n; const tuning = { ...this.config.tuning, hearts: this.config.tuning.hearts + Math.min(2, Math.max(0, this.data.fails - 1)) }; this.sim = new Sim(this.room(n), { tuning, seed: (Math.random() * 1e9) | 0, kit: levels(this.data.kit), on: (type, d) => this.happen(type, d) }); this.sim.gentle = !this.data.met.includes('let'); this.stage.enter(this.sim); this.cash = 0; this.photo = null; this.shot = 0; this.photoN = -1; this.watch = null; this.count = 0; this.had = null; this.beat = false; this.was = this.data.best[n] || 0; this.sound.rate = 1; }

  home() { this.state = 'home'; this.input.on = false; this.fresh(this.data.room); this.ui.clear(); this.ui.title(this.data); this.sound.scene(false, true); }
  // The first touch on the title is already the first breath.
  begin() { this.state = 'play'; this.input.clear(); this.input.on = true; this.ui.play(this.sim, roomId(this.n), this.data.kit); this.sound.scene(true); }
  // caught: the symptom picked on the front page
  enter(n, caught) { if (caught && this.outcome?.offer?.some((o) => o.id === caught)) { this.data.kit = infect(this.data.kit, caught); this.progress.save(); } else caught = null; this.data.room = n; this.fresh(n); this.begin(); const h = this.sim.hero; h.y = 13; h.vy = -9; h.air = true; h.safe = 3; this.ui.flash(); const lap = Math.floor(n / COUNT); this.ui.say(place(roomId(n)) + (lap && n % COUNT === 0 ? '<br><small>' + say('lap' + Math.min(3, lap)) + '</small>' : caught ? '<br><small>' + symptom(caught) + '!</small>' : ''), lap && n % COUNT === 0 ? 2600 : 1600, 'name'); }

  at(o, y = 1.5) { return this.stage.spot(o.x, y, o.z); }
  happen(type, d) {
    const { stage, sound, ui, sim } = this; const h = sim.hero;
    if (type === 'breathe') { sound.breathe(); this.rang = false; this.buzz('tick'); }
    if (type === 'sneeze') {
      stage.since = 0; stage.sqv += 7; stage.spray(d.g, d.perfect); stage.shake = Math.max(stage.shake, 0.35 + d.power * 0.5); stage.puff(h.x, h.z, 8); sound.choo(d.power); const strong = d.perfect || d.wild || d.type; if (d.power > 0.5) sound.play(this.flip ? 'sfx_choo2' : 'sfx_choo', strong ? 1 : 0.7, 150); this.flip = !this.flip; this.buzz(strong ? 'thud' : 'tap'); const [x, y] = this.at(h, 3.6);
      ui.pop(d.power < 0.5 ? say('tiny') : say('achoo'), x, y - 90, d.power < 0.5 ? '' : 'big ' + (d.perfect ? 'gold' : '')); if (d.perfect) { ui.pop(say('perfect'), x, y + 15, 'gold'); sound.treat(); } if (d.wild) ui.pop(say('wild'), x, y + 15); if (d.type === 'fire') sound.fire(); if (d.type === 'ice') sound.freeze(); this.watch = { g: d.g, t: 0 }; if (d.perfect || sim.sneezes >= 3) this.learn('let');
    }
    if (type === 'wreck') { this.count++; if (this.count % 2 || d.n < 8) sound.clink(d.n, d.o.k.note || NOISE[d.o.type]); if (d.n % 8 === 0) { ui.thump(); this.buzz('tick'); } if (d.o.v >= 300) { const [x, y] = this.at(d.o, d.o.y + 1); ui.pop(money(d.price), x, y, 'gold'); } }
    if (type === 'smash') { stage.smash(d.o, d.x, d.y, d.z); sound.china(); if (d.o.r > 0.5) sound.play('sfx_china', 0.7, 700); }
    if (type === 'tip' && d.type !== 'domino') sound.wood(); if (type === 'slam') { if (d.big) { stage.puff(d.x, d.z, 14, 0.7); stage.shake = Math.max(stage.shake, 0.6); this.buzz('thud'); sound.slam(true); } else if (d.o.type !== 'domino') sound.slam(false); }
    if (type === 'hit' && d.o.m > 0.8) sound.slam(d.o.m > 4); if (type === 'bump') { stage.sqv += 5; sound.thud(d.v); } if (type === 'wall') { stage.sqv += 9; stage.shake = Math.max(stage.shake, 0.4); sound.boing(); this.buzz('tap'); stage.puff(h.x, h.z, 6); } if (type === 'land') { stage.sqv += 6; stage.puff(h.x, h.z, 7); sound.thud(d + 4); }
    if (type === 'knock') { sound.yelp(0.7 + d.p.seed * 0.9); if (d.p.job === 'chase') this.buzz('tap'); } if (type === 'bonk') { sound.bonk(); const [x, y] = this.at(d, 2); ui.pop(say('bonk'), x, y, 'gold'); stage.burst(d.x, 1.3, d.z, 9, { shape: 4, colors: ['#ffd23a', '#fff'], size: 0.35, speed: 5 }); } if (type === 'splat' || type === 'thud') { sound.thud(d.v); stage.puff(d.p.x, d.p.z, 5, 0.4); }
    if (type === 'echo') { stage.since = 0; stage.sqv += 5; stage.spray(d, d.perfect); stage.shake = Math.max(stage.shake, 0.4); sound.choo(0.7); sound.play(this.flip ? 'sfx_choo2' : 'sfx_choo', 0.6, 150); this.flip = !this.flip; this.buzz('tap'); ui.nudge('double'); }
    if (type === 'toot') { stage.spray(d, false, true); stage.puff(d.x, d.z, 7, 0.7, [0.7, 0.9, 0.4]); sound.toot(); const [x, y] = this.at(d, 0.4); ui.pop(say('toot'), x - Math.cos(h.aim) * 120, y + 70, 'small'); ui.nudge('toot'); }
    if (type === 'hic') { stage.sqv += 6; stage.ring(d.x, d.z, d.reach, [1, 1, 1], 0.35); sound.hic(); const [x, y] = this.at(h, 3.4); ui.pop(say('hic'), x, y, 'small'); ui.nudge('hiccup'); }
    if (type === 'slip') { sound.slip(); const [x, y] = this.at(d, 2); ui.pop(say('slip'), x, y, 'gold'); ui.nudge('slime'); }
    if (type === 'wall' && sim.kit.rubber) ui.nudge('rubber'); if (type === 'sneeze' && d.type) ui.nudge({ fire: 'fever', bubble: 'bubbles', ice: 'shivers' }[d.type]);
    if (type === 'atchoo') { if (sim.kit.germs) ui.nudge('germs'); stage.spray(d.g, false, true); sound.choo(0.5); sound.play('sfx_choo2', 0.6, 120); const [x, y] = this.at(d.p, 2.6); ui.pop(say('achoo'), x, y); }
    if (type === 'pepper') { stage.burst(d.x, 0.8, d.z, 26, { shape: 1, colors: ['#4a4456', '#c8c2ce', '#fff'], size: 0.7, speed: 5, drop: 1, drag: 3 }); sound.pop(); } if (type === 'take') { sound.treat(); this.buzz('success'); const load = h.load; const [x, y] = this.at(h, 3); ui.pop(say(load), x, y, 'gold'); stage.ring(h.x, h.z, 3, [1, 0.85, 0.3]); }
    if (type === 'pop') { sound.pop(); stage.burst(d.x, d.y + 0.6, d.z, 8, { shape: 3, colors: ['#ff9fd6', '#fff'], size: 0.3, life: 0.5 }); } if (type === 'ice') sound.freeze(); if (type === 'thaw') { sound.china(); stage.burst(d.x, 1, d.z, 14, { colors: ['#a8e8ff', '#fff'], size: 0.3 }); } if (type === 'ash') stage.puff(d.x, d.z, 5, 0.4, [0.25, 0.2, 0.25]);
    if (type === 'tough') { if (d.k.note) sound[d.k.note](); else sound.slam(true); stage.shake = Math.max(stage.shake, 0.6); const [x, y] = this.at(d, 3); ui.pop(say('more', { n: d.tough }), x, y, 'gold'); } if (type === 'wreck' && d.o.k.lift) { ui.say(say('launch'), 1800, 'huge'); sound.rumble(); stage.shake = 1.3; this.buzz({ intensity: 1, duration: 900 }); }
    if (type === 'enter') { const [x, y] = this.at(d, 2.4); ui.pop('!', x, y, 'gold'); if (sim.t < 4) sound.play('sfx_crowd', 0.5, 6000); } if (type === 'chain' && d >= 12) { ui.pop(say('chain') + ' ×' + d, 360, 330, 'gold'); }
    if (type === 'caught') { sound.wipe(); sound.hush(); this.buzz('error'); stage.since = 0; stage.shake = 0.9; const [x, y] = this.at(h, 3); ui.pop(say('caught'), x, y); if (sim.gusts.length) stage.spray(sim.gusts[sim.gusts.length - 1], false, true); }
    if (type === 'clear') { this.bank(Math.round(sim.money)); sound.treat(); sound.play('sfx_crowd', 0.6, 3000); this.buzz('success'); stage.ring(h.x, h.z, 6, [1, 0.85, 0.3], 0.6); ui.encore(); }
    if (type === 'round') { sound.whistle(); sound.rate = 1 + Math.min(0.3, d * 0.05); ui.say((d > 1 ? '' : say('encore') + '<br>') + '<b>×' + (d + 1) + '</b>', 1500, 'enc'); }
    if (type === 'drop') { sound.slam(true); stage.puff(d.x, d.z, 12, 0.7); stage.shake = Math.max(stage.shake, 0.55); this.buzz('thud'); }
    if (type === 'won') this.win(); if (type === 'lost') this.lose(); if (type === 'mega') { ui.flash(); stage.ring(h.x, h.z, 8, [1, 0.9, 0.6], 0.5); }
  }
  learn(k) { if (!this.data.met.includes(k)) { this.data.met.push(k); if (k === 'let') this.sim.gentle = false; } }

  win() { this.input.clear(); this.input.on = false; this.state = 'end'; this.wait = 1.35; this.ui.tip(''); this.ui.gone(); this.ui.breath(null); this.sound.win(); this.buzz('success'); this.ui.say(say('bless'), 0, 'huge'); this.done(true); setTimeout(() => {}, 0); }
  lose() { this.input.clear(); this.input.on = false; this.state = 'end'; this.wait = 1.5; this.ui.tip(''); this.ui.gone(); this.ui.breath(null); this.sound.over(); if (this.sim.clear) { this.learn('run'); if (this.sim.dropped) this.ui.pop('−' + money(this.sim.dropped), 360, 420, 'big'); } this.done(this.sim.clear); }
  // A cleared place counts at once, whatever happens in the encore.
  bank(bill) { const p = this.data; const { n } = this; if (this.had === null) this.had = p.far; p.far = Math.max(p.far, n + 1); p.fails = 0; p.room = n + 1; if (bill > (p.best[n] || 0)) p.best[n] = bill; this.progress.save(); }
  done(won) {
    const p = this.data; const { n, sim } = this; const bill = Math.round(sim.money); const best = this.was; if (won) this.bank(bill); else p.fails++; const had = this.had ?? p.far;
    const gift = Object.keys(NOSES).find((k) => NOSES[k] > had && NOSES[k] <= p.far); if (gift) p.nose = gift; this.outcome = { won, bust: won && sim.lost, dropped: Math.round(sim.dropped), rounds: sim.clear ? sim.round : 0, n, id: roomId(n), bill, best, record: won && best > 0 && bill > best, chain: this.sim.best, gift, kit: p.kit, offer: offer(p.kit, p.far, had) }; if (!best) this.outcome.best = won ? bill : 0; this.progress.save();
    if (won) { const total = Math.round(this.progress.total); Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(total)).catch((e) => window.lib.log('score not sent: ' + e.message)); }
  }
  paper() { this.state = 'paper'; if (!this.photo) this.snap(); this.stage.wear(this.data.nose); this.outcome.photo = this.photo; this.ui.paper(this.outcome); this.left = NEXT; this.stay = false; this.sound.hiss(0.4, 400, 1600, 0.2); this.sound.scene(false, true); }
  // Keep the picture of the sneeze that did most, framed on what it hit.
  snap() { this.stage.gl.render(this.stage.scene, this.stage.cam); const g = this.stage.gl.domElement; const k = g.width / 720; const c = document.createElement('canvas'); c.width = 558; c.height = 362; const h = this.sim.hero; const b = this.sim.lost ? null : h.last; const [, y] = this.at(b ? { x: b.x + Math.cos(b.a) * 2.5, z: b.z + Math.sin(b.a) * 2.5 } : h, 1); const top = Math.max(120, Math.min(1280 - 467, y - 250)); c.getContext('2d').drawImage(g, 0, top * k, 720 * k, 467 * k, 0, 0, 558, 362); this.photo = c; }

  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.input.clear(); this.sound.hush(); this.ui.say(''); this.ui.pause(this.data.set, true); this.sound.scene(false, true); }

  act(a, of) {
    this.sound.start(); this.sound.tap(); this.buzz('tick'); if (this.editor) return this.editor.act(a, of); if (this.state === 'paper') this.stay = true;
    if (a === 'pause') this.pause(); if (a === 'run' && this.state === 'play') { this.learn('run'); this.sim.leave(); } if (a === 'resume') { this.ui.play(this.sim, roomId(this.n), this.data.kit); this.state = 'play'; this.input.on = true; this.sound.scene(true); } if (a === 'next') this.enter(this.n + 1, of); if (a === 'again') this.enter(this.n, of); if (a === 'enter') this.enter(Number(of));
    if (a === 'settings') { this.from = this.state; this.state = 'menu'; this.ui.pause(this.data.set, false); } if (a === 'flip') { this.data.set[of] = !this.data.set[of]; this.apply(); this.progress.save(); this.ui.pause(this.data.set, this.state === 'pause'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'places' || a === 'noses' || a === 'board') { if (this.state !== 'menu') this.from = this.state; this.state = 'menu'; if (a === 'places') { this.ui.clear(); this.ui.places(this.data, this.progress.total, this.progress.today); } if (a === 'noses') this.ui.noses(this.data); if (a === 'board') this.board(); } if (a === 'wear') { this.data.nose = of; this.stage.wear(of); this.progress.save(); this.ui.noses(this.data); }
    if (a === 'back') { if (this.from === 'paper') { this.state = 'paper'; this.outcome.gift = null; this.ui.paper(this.outcome); this.ui.auto(0); } else if (this.from === 'pause') { this.state = 'pause'; this.ui.play(this.sim, roomId(this.n), this.data.kit); this.ui.tick(this.sim, this.cash); this.ui.pause(this.data.set, true); } else this.home(); } if (a === 'share') this.share();
  }
  async board() { this.ui.board(null); const open = this.ui.screen.firstChild; let r = null; try { r = await window.lib.getTopNEntriesFromLeaderboard(10); } catch (e) { window.lib.log('board not read: ' + e.message); } if (this.ui.screen.firstChild === open) this.ui.board((r && r.entries) || [], r && r.userRank); }

  // The front page again, as a picture to send. The bottom stays clear for the PLAY button.
  share() {
    const o = this.outcome; const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'); x.fillStyle = '#ef3b4e'; x.fillRect(0, 0, 720, 1080); x.fillStyle = '#ff6a5a'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(360, 520); x.arc(360, 520, 900, (i * Math.PI) / 6, ((i + 0.5) * Math.PI) / 6); x.fill(); }
    x.save(); x.translate(360, 460); x.rotate(-0.035); x.translate(-360, -460); x.fillStyle = '#2a1a30'; x.fillRect(34, 44, 652, 852); x.fillStyle = '#f8f0df'; x.fillRect(42, 52, 636, 836); x.textAlign = 'center'; const line = (s, size, y, color, max = 580) => { x.fillStyle = color; do x.font = size + "px 'Titan One', sans-serif"; while (x.measureText(s).width > max && (size -= 2) > 18); x.fillText(s, 360, y); };
    line(say('paper'), 52, 112, '#2a1a30'); x.fillStyle = '#2a1a30'; x.fillRect(66, 130, 588, 5); const words = (o.won ? headline(o.id) : say('lost')).split(' '); let a = ''; const total = words.join(' ').length; while (words.length && a.length < total / 2) a += (a ? ' ' : '') + words.shift(); line(a, 62, 200, '#2a1a30'); line(words.join(' '), 62, 268, '#2a1a30'); x.fillRect(66, 296, 588, 388); if (o.photo) x.drawImage(o.photo, 72, 302, 576, 376); line(money(o.bill), 130, 806, '#ef3b4e'); line(say('longest') + ' ×' + o.chain, 34, 862, '#2a1a30'); x.restore();
    Promise.resolve(window.lib.share?.({ image: c, title: say('share', { m: money(o.bill) }).slice(0, 48), description: say('shareText') })).catch(() => {});
  }

  frame(now) { if (this.gone) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw))); }
  // Drop the picture size when the phone cannot keep up.
  pace(raw) { if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return; const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.stage.scale; if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100); }

  tick(dt) {
    const { sim, stage, ui, input } = this; this.sound.tick_(dt); if (this.editor) { this.editor.draw(dt); return; } if (this.state === 'pause' || this.state === 'menu') { stage.draw(sim, 0); return; }
    if (this.state === 'play') { const parts = Math.ceil(dt / 0.034); for (let i = 0; i < parts && this.state === 'play'; i++) sim.step(dt / parts, input.hold, input.angle); }
    else if (this.state === 'end' || this.state === 'paper' || this.state === 'home') { const parts = Math.ceil(dt / 0.034); for (let i = 0; i < parts; i++) sim.step(dt / parts, false, null); if (this.state === 'end') { this.cash += (this.outcome.bill - this.cash) * Math.min(1, dt * 9); ui.tick(sim, Math.round(this.cash)); const was = this.wait; this.wait -= dt; if (this.sim.won && was > 0.85 && this.wait <= 0.85) { const g = sim.finish(); stage.spray(g, true); stage.since = 0; stage.shake = 1.1; ui.flash(); this.sound.choo(1.4); this.sound.play('voice_choo', 1); this.buzz('thud'); } if (this.wait <= 0) this.paper(); } }
    if (this.state === 'paper' && this.sim.won && !this.stay) { this.left -= dt; ui.auto(1 - Math.max(0, this.left) / NEXT); if (this.left <= 0) { this.enter(this.n + 1, this.outcome.offer[0]?.id); return; } }
    const h = sim.hero; if (this.state === 'play') {
      this.cash += (sim.money - this.cash) * Math.min(1, dt * 9); if (sim.money - this.cash < 1) this.cash = sim.money; if (this.was && !this.beat && sim.money > this.was) { this.beat = true; ui.pop(say('record'), 360, 420, 'gold'); this.sound.treat(); } ui.tick(sim, this.cash); const good = h.breath >= PERFECT[0] && h.breath <= PERFECT[1];
      if (h.holding) { const [x, y] = this.at(h, 3.5); ui.breath(h.breath, x, y - 10, good ? 'good' : h.breath > PERFECT[1] ? 'over' : ''); if (good && !this.rang) { this.rang = true; this.sound.ready(); this.buzz('tick'); } } else ui.breath(null); this.sound.duck(h.holding ? 0.25 : 1);
      if (sim.gentle) ui.tip(h.holding ? (h.breath >= PERFECT[0] ? say('let') : say('hold')) : sim.sneezes < 3 && h.y === 0 ? say('start') : '', h.holding && h.breath >= PERFECT[0]); else if (sim.clear) ui.tip(this.data.met.includes('run') ? '' : say('greed'), false, 'slim'); else if (!this.data.met.includes('aim') && this.n < 2) { ui.tip(say('aim')); if (h.holding && !h.free) { this.learn('aim'); ui.tip(''); } } else ui.tip('');
    }
    if (this.watch) { this.watch.t += dt; if (this.watch.t > 0.42) this.shot = 1; } stage.draw(sim, dt); if (this.shot) { this.shot = 0; const { g } = this.watch; this.watch = null; if ((g.n || 0) > this.photoN) { this.photoN = g.n || 0; this.snap(); } }
  }

  stop() { this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.ui.stop(); this.sound.stop(); this.editor?.close(); document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc); this.stage?.stop(); window.lib.haptics?.stop?.(); }
}
