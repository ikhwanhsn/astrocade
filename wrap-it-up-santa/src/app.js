// Ties the rules, the scene, the sound and the screens together.
import { Editor } from './editor.js';
import { Input } from './input.js';
import { PERKS, RIBBONS, SLEIGHS, TRACK } from './perks.js';
import { Progress } from './progress.js';
import { Sim } from './sim.js';
import { Sound } from './sound.js';
import { Stage } from './stage.js';
import { UI, number } from './ui.js';

const GOLD = [[1, 0.82, 0.3], [1, 0.95, 0.7], [1, 0.4, 0.35]];
const festive = () => { const d = new Date(); return (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() < 7); };

export class App {
  constructor(mode) {
    this.mode = mode; this.config = window.gameConfig; this.progress = new Progress();
    this.sound = new Sound(this.config.tuning.music);
    this.ui = new UI(document.getElementById('ui'), (a, of) => this.act(a, of));
    this.input = new Input(document.getElementById('game'), (s) => this.ui.thumb(this.state === 'play' ? s : null));
    this.input.tap = () => this.tap();
    this.state = 'load'; this.slow = 1; this.shown = 0; this.times = []; this.frame = this.frame.bind(this);
  }

  async start() {
    const fonts = Promise.race([document.fonts.load("20px 'Titan One'"), new Promise((d) => setTimeout(d, 1200))]).catch(() => {});
    this.stage = new Stage(document.getElementById('view'));
    const q = this.config.tuning.quality; this.auto = q === 'auto' || q === undefined; if (!this.auto) this.stage.quality(Number(q));
    await Promise.all([fonts, this.progress.load()]);
    if (this.gone) return;
    this.stage.onpop = (o) => this.popped(o);
    this.apply(); this.dress();
    this.hide = () => { if (document.hidden) { if (this.state === 'play' || this.state === 'land') this.pause(); this.sound.rest(); } else this.sound.apply(); };
    document.addEventListener('visibilitychange', this.hide);
    this.wake = () => this.sound.start(); window.addEventListener('pointerup', this.wake); window.addEventListener('keydown', this.wake);
    this.esc = (e) => { if (this.mode === 'edit') return; if (e.key === 'Escape' || e.key === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.act('resume'); } if ((e.key === 'r' || e.key === 'Enter' || e.key === ' ') && this.state === 'result') this.act('again'); if (this.state === 'cards' && '123'.includes(e.key) && this.deal[e.key - 1]) this.act('take', this.deal[e.key - 1]); };
    window.addEventListener('keydown', this.esc);
    if (this.mode === 'edit') { this.editor = new Editor(this); this.state = 'edit'; this.editor.open(); } else this.home();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
    requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('wait').className = ''; }));
  }

  get data() { return this.progress.data; }
  buzz(e) { if (this.data.set.buzz && this.mode !== 'edit') window.lib.haptics?.play?.(e); }
  apply() { const s = this.data.set; this.sound.on = s.sound; this.sound.musicOn = s.music; this.sound.apply(); }
  dress() { this.stage.wear(RIBBONS[this.data.wear.ribbon], SLEIGHS[this.data.wear.sleigh]); }

  // Behind the title the sleigh shows the trick by itself: round a house, light it, on to the next.
  home() {
    this.state = 'home'; this.input.on = false; this.show = true;
    this.sim = new Sim({ tuning: this.config.tuning, firstTown: this.config.firstTown, seed: 1, taught: false, on: (type, d) => { if (type === 'wrap') this.stage.wrap(d); } });
    this.stage.shift = 0; this.sim.z = this.sim.R - 6; for (const o of this.sim.things) if (o.z < 0 && o.type !== 'deer') { o.lit = true; o.show = -9; } this.stage.enter(this.sim); this.stage.up = 0; this.stage.zoom = 1;
    this.ui.title(this.data, this.fresh); this.sound.scene(false, true); this.sound.rate = 1;
  }

  demo(dt) {
    const { sim } = this; const o = sim.left.sort((a, b) => Math.hypot(a.x - sim.x, a.z - sim.z) - Math.hypot(b.x - sim.x, b.z - sim.z))[0];
    if (!o || sim.state !== 'play') { if (this.state === 'home') this.home(); return; }
    if (!this.aim || this.aim.lit || !sim.things.includes(this.aim)) this.aim = o;
    const dx = sim.x - this.aim.x; const dz = sim.z - this.aim.z; const d = Math.hypot(dx, dz) || 1; const pull = Math.max(-1.5, Math.min(1.5, (d - 3.3) * 0.7));
    sim.step(dt, { x: dz / d - (dx / d) * pull, z: -dx / d - (dz / d) * pull });
  }

  tap() {
    if (this.state !== 'home') return;
    this.sound.start(); this.begin(); return true;
  }

  begin() {
    const p = this.data; const first = !p.runs && !p.wraps;
    this.sim = new Sim({ tuning: this.config.tuning, firstTown: p.runs < 2 ? this.config.firstTown : null, seed: (Math.random() * 1e9) | 0, taught: !first, on: (type, d) => this.happen(type, d) });
    this.first = first; this.shown = 0; this.combo = 0; this.stage.enter(this.sim); this.input.clear(); this.input.on = true; this.stage.dawn = 0;
    this.ui.play(); this.land(0.45);
    if (first) this.ui.say('Circle the house!', 0);
    if (this.data.runs) this.sound.play('voice_ho', 0.8);
  }

  land(t = 0.75) { this.state = 'land'; this.air = t; this.airs = t; this.sound.scene(true); this.sound.rate = 1; this.stage.zoom = 1; }

  meet(key, words) { const { met } = this.data; if (met.includes(key)) return; met.push(key); this.ui.say(words, 3200); }

  happen(type, d) {
    const { stage, sound, ui, sim } = this;
    if (type === 'wrap') {
      stage.wrap(d); sound.wrap(d.many); this.combo = 0; ui.gain(); ui.say('');
      const x = d.got.reduce((n, o) => n + o.x, 0) / d.got.length; const z = d.got.reduce((n, o) => n + o.z, 0) / d.got.length; const [px, y0] = stage.spot(x, 3, z); const py = sim.left.length ? y0 : Math.max(y0, 690);
      ui.pop((d.many > 1 ? '<b>×' + d.many + '</b>' : '') + '+' + number(d.points), px, py, d.many > 2 ? 'gold' : '');
      if (d.many >= 5) { this.slow = 0.35; stage.shake = 0.5; sound.play('voice_ho', 0.9, 6000); this.buzz('success'); } else this.buzz(d.many > 1 ? { intensity: 0.9, sharpness: 0.5 } : 'tap');
      if (d.got.some((o) => o.type === 'deer')) setTimeout(() => ui.pop('+1 reindeer', px, py + 90), 260);
      if (d.got.some((o) => o.type === 'house')) sound.play('sfx_cheer', 0.4, 2500);
      if (sim.town === 0 && this.first && sim.left.length === 2) ui.say('Loop more at once:<br>×2, ×3, ×4!', 3200);
    }
    if (type === 'empty') { stage.knot(d.loop, false); sound.empty(); }
    if (type === 'snip') { if (d.bits.length > 24) { sound.snip(); this.buzz('tick'); const [x, y] = stage.spot(d.f.x, 2, d.f.z); ui.pop('Snip!', x, y, 'bad'); } d.bits.forEach(([x, z], i) => { if (i % 3 === 0) stage.burst(x, 0.4, z, 1, { speed: 1.4, colors: [stage.ribbon.a, stage.ribbon.b], size: 0.3, life: 0.7 }); }); this.meet('snip', 'Grumps cut ribbons.<br>Loop them too!'); }
    if (type === 'ping') { sound.close(); stage.burst(d.x, 1, d.z, 14, { colors: GOLD }); }
    if (type === 'bump') { sound.bump(); this.buzz('error'); stage.shake = 1; stage.burst(sim.x, 1, sim.z, 26, { colors: [[1, 1, 1], [0.8, 0.86, 1]], size: 0.32, spin: false }); const [x, y] = stage.spot(sim.x, 3, sim.z); ui.pop('−' + Math.round(d.lost) + ' s', x, y, 'bad'); }
    if (type === 'close') { sound.close(); this.buzz('tick'); const [x, y] = stage.spot(sim.x, 2.5, sim.z); ui.pop('Close! +25', x, y); }
    if (type === 'aim') sound.aim();
    if (type === 'star') { sound.star(); this.meet('star', 'Loop the star<br>for more time!'); }
    if (type === 'saved') { sound.win(); ui.say('Second chance!', 1800, 'huge'); stage.shake = 0.6; }
    if (type === 'clear') this.cleared(d);
    if (type === 'over') this.done();
  }

  popped(o) { if (this.state === 'home' || this.state === 'edit') return; if (o.type === 'deer') this.sound.bell(1568, 0.12); this.sound.note(this.combo++); }

  cleared({ bonus, all, win }) {
    this.state = 'fly'; this.air = 0; this.win = win; this.input.clear(); this.ui.point([]);
    setTimeout(() => { if (win) this.sound.win(); else this.sound.town(); }, 350);
    this.ui.say((win ? (festive() ? 'Merry Christmas!' : 'Night saved!') : all ? 'Perfect town!' : 'Town lit!') + '<br><span style="font-size:58px;color:#fff">+' + number(bonus) + '</span>', 0, 'huge'); this.buzz('success');
    if (win) this.data.wins++;
  }

  offer() {
    this.state = 'cards'; this.deal = this.sim.offer(Object.keys(PERKS).filter((k) => PERKS[k].from <= this.data.wraps + this.sim.wrapped));
    this.ui.cards(this.deal, this.sim, this.win, this.win ? 'Night saved!' : 'Town ' + (this.sim.town + 1) + ' lit!'); this.sound.scene(false, true);
  }

  take(k) {
    this.sim.take(k); this.sim.next(); this.stage.enter(this.sim); this.ui.play(); this.ui.white.classList.add('on'); setTimeout(() => this.ui.white.classList.remove('on'), 60);
    this.input.clear(); this.land(); this.ui.say('Town ' + (this.sim.town + 1), 1100, 'huge');
  }

  done() {
    const p = this.data; const { sim } = this; const before = p.wraps; const best = p.best;
    p.wraps += sim.wrapped; p.runs++; p.best = Math.max(best, sim.score);
    const news = TRACK.filter((o) => o.from > before && o.from <= p.wraps);
    for (const o of news) if (o.kind !== 'gift') { p.wear[o.kind] = o.id; this.fresh = true; }
    this.outcome = { sim, before, wraps: p.wraps, best, news }; this.state = 'fade'; this.wait = 0.9; this.input.clear(); this.input.on = false;
    this.sound.over(); this.sound.scene(false, true); this.sound.rate = 1; this.buzz('warning'); this.ui.say('Sunrise!', 0, 'huge'); this.progress.save(); this.dress();
    this.ranked = null;
    if (sim.score > 0) Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(sim.score)).then((r) => { this.ranked = r && r.userRank; if (this.state === 'result') this.ui.rank(this.ranked); }).catch((e) => window.lib.log('score not sent: ' + e.message));
  }

  pause() { if (this.state !== 'play' && this.state !== 'land') return; this.state = 'pause'; this.input.clear(); this.ui.say(''); this.ui.pause(this.data.set, true); this.sound.scene(false, true); }

  act(a, of) {
    this.sound.start(); this.sound.tap(); this.buzz('tick');
    if (this.editor) return this.editor.act(a, of);
    if (a === 'pause') this.pause();
    if (a === 'resume') { this.ui.play(); this.stage.up = 0; this.air = 0; this.state = 'play'; this.hold = 0.5; this.sound.scene(true); }
    if (a === 'again') this.begin();
    if (a === 'take' && this.state === 'cards') this.take(of);
    if (a === 'settings') { this.state = 'menu'; this.ui.pause(this.data.set, false); }
    if (a === 'flip') { this.data.set[of] = !this.data.set[of]; this.apply(); this.progress.save(); this.ui.pause(this.data.set, this.state === 'pause'); if (of === 'buzz') this.buzz('thud'); }
    if (a === 'closet') { this.fresh = false; if (this.state === 'result') this.home(); this.state = 'menu'; this.stage.shift = 6.5; this.ui.closet(this.data); }
    if (a === 'wear') { const [kind, id] = of.split(':'); this.data.wear[kind] = id; this.dress(); this.progress.save(); this.ui.closet(this.data); }
    if (a === 'board') this.board();
    if (a === 'home') { if (this.back) { this.back = false; this.state = 'result'; this.ui.result(this.outcome); this.ui.rank(this.ranked); } else this.home(); }
    if (a === 'share') this.share();
  }

  async board() {
    this.back = this.state === 'result'; this.state = this.back ? 'board' : 'menu'; const from = this.state; this.ui.board(null);
    try { const r = await window.lib.getTopNEntriesFromLeaderboard(10); if (this.state === from) this.ui.board((r && r.entries) || [], r && r.userRank); } catch (e) { if (this.state === from) this.ui.board([], null); }
  }

  share() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d');
    this.stage.draw(this.sim, 0); x.drawImage(this.stage.gl.domElement, 0, 100, this.stage.gl.domElement.width, this.stage.gl.domElement.height * (1080 / 1280), 0, 0, 720, 1080);
    x.textAlign = 'center'; x.lineJoin = 'round'; x.fillStyle = '#fff'; x.strokeStyle = '#a3121f'; x.lineWidth = 18;
    for (const [text, size, y] of [['I scored', 64, 150], [number(this.outcome.sim.score), 140, 290]]) { x.font = size + "px 'Titan One', sans-serif"; x.strokeText(text, 360, y); x.fillText(text, 360, y); }
    Promise.resolve(window.lib.share?.({ image: c, title: number(this.outcome.sim.score) + ' points. Can you beat it?', description: 'Circle the houses with your ribbon and light up the night.' })).catch(() => {});
  }

  frame(now) {
    if (this.gone) return; this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000; this.last = now; this.pace(raw); this.tick(Math.min(0.11, Math.max(0, raw)));
  }

  // Drop the picture size when the phone cannot keep up.
  pace(raw) {
    if (!this.auto || document.hidden || raw > 0.5) return; this.times.push(raw); if (this.times.length < 50) return;
    const mid = this.times.sort((a, b) => a - b)[25]; this.times = []; const s = this.stage.scale;
    if (mid > 0.0225 && s > 0.55) this.stage.quality(Math.round((s - 0.15) * 100) / 100);
  }

  tick(dt) {
    const { sim, stage, ui } = this; let hint = null; this.clock = (this.clock || 0) + dt;
    if (this.state === 'edit') { this.editor.draw(dt); return; }
    this.slow += (1 - this.slow) * Math.min(1, dt * 3);
    if (this.state === 'home' || this.state === 'menu') this.demo(dt);
    if (this.state === 'land') { this.air -= dt; stage.up = 8 * Math.max(0, this.air / this.airs) ** 2; if (this.air <= 0) { stage.up = 0; this.state = 'play'; } sim.coast(dt * 0.8); }
    if (this.state === 'play') {
      if (this.hold > 0) this.hold -= dt;
      else {
        const dir = this.input.heading; const steps = Math.max(1, Math.ceil((dt * this.slow) / 0.017)); for (let i = 0; i < steps && this.state === 'play'; i++) sim.step((dt * this.slow) / steps, dir);
        const low = sim.time < 10 ? 1.1 : 1; this.sound.rate = low; if (sim.time < 5 && Math.ceil(sim.time) !== this.beat && sim.time > 0) { this.beat = Math.ceil(sim.time); this.sound.tick(); this.buzz('tick'); }
      }
      if (this.first && sim.calm) { const o = sim.left[0]; hint = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; hint.push([o.x + Math.cos(a) * 3.3, o.z + Math.sin(a) * 3.3, 0.55 + 0.25 * Math.max(0, Math.cos(a + this.clock * 4)), 0.7 + 0.5 * Math.max(0, Math.cos(a + this.clock * 4))]); } }
      if (sim.town > 0 && sim.foes.length) for (const f of sim.foes) if (f.type !== 'grump' && Math.hypot(f.x - sim.x, f.z - sim.z) < 11) { if (f.type === 'giant') this.meet('giant', 'Big grump: two loops!'); }
    }
    if (this.state === 'fly') { this.air += dt; stage.up = Math.max(0, this.air - 0.55) ** 2 * 7; sim.coast(dt); if (this.rnd > 0.2) { this.rnd = 0; const a = this.clock * 7; stage.burst(sim.x + Math.cos(a) * 6, 3 + Math.sin(a * 1.7) * 2, sim.z + Math.sin(a) * 6, 22, { speed: 6 }); } this.rnd = (this.rnd || 0) + dt; if (this.air > 1.75) this.offer(); }
    if (this.state === 'cards') sim.coast(dt * 0.5);
    if (this.state === 'fade') { this.wait -= dt; if (this.wait <= 0) { this.state = 'result'; ui.result(this.outcome); ui.rank(this.ranked); } }
    const busy = this.state !== 'play';
    if (ui.e && ['play', 'land', 'fly', 'fade'].includes(this.state)) { this.shown += (sim.score - this.shown) * Math.min(1, dt * 9); if (sim.score - this.shown < 1) this.shown = sim.score; ui.tick(sim, this.shown, busy); }
    stage.draw(sim, this.state === 'pause' ? 0 : dt * (this.state === 'play' ? this.slow : 1), { hint });
    if (this.state === 'play') this.compass(); this.sound.tick_(dt);
  }

  compass() {
    const { sim, stage } = this; const out = [];
    for (const o of [...sim.left, ...sim.stars].map((q) => ({ q, d: Math.hypot(q.x - sim.x, q.z - sim.z) })).sort((a, b) => a.d - b.d)) {
      const [x, y] = stage.spot(o.q.x, 1, o.q.z); if (x > -40 && x < 760 && y > 170 && y < 1300) continue;
      const [cx, cy] = stage.spot(sim.x, 0.5, sim.z); const a = Math.atan2(y - cy, x - cx); const c = Math.cos(a); const s = Math.sin(a);
      const k = Math.min(c > 0 ? (654 - cx) / c : c < 0 ? (66 - cx) / c : 1e9, s > 0 ? (1200 - cy) / s : s < 0 ? (280 - cy) / s : 1e9);
      out.push({ x: cx + c * k, y: cy + s * k, a, icon: o.q.type }); if (out.length > 2) break;
    }
    this.ui.point(out);
  }

  stop() {
    this.gone = true; cancelAnimationFrame(this.raf); this.input.stop(); this.editor?.close(); this.sound.stop(); this.ui.stop();
    document.removeEventListener('visibilitychange', this.hide); window.removeEventListener('pointerup', this.wake); window.removeEventListener('keydown', this.wake); window.removeEventListener('keydown', this.esc);
    this.stage?.gl.dispose();
  }
}
