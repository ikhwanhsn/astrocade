// Edit mode: dress the animals. Swipe or press the arrows to change animal, pick a coat, drag up and down for fluff, and the eyes for size. Kept in gameConfig.looks.
import { Animal } from './animal.js';
import { KINDS, PLACES } from './cast.js';
import { ICONS } from './icons.js';
import { nick } from './words.js';

const COATS = [0xe9b06a, 0xf0752e, 0xf2553d, 0xffa9bd, 0xb77af0, 0x5f8df0, 0x4ac0d8, 0x6cc644, 0xffd84a, 0xfff4ea, 0x9aa3b5, 0x3a3444]; const IDS = Object.keys(KINDS);
export class Editor {
  constructor(app) { this.app = app; this.n = 1; this.t = 0; }
  get id() { return IDS[this.n]; }
  get look() { const all = window.gameConfig.looks; return all[this.id] || (all[this.id] = {}); }
  open() {
    this.app.input.stop(); this.fresh(); this.panel(); const g = (this.root = document.getElementById('game')); const { stage } = this.app; const y = (e) => { const r = g.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 1280]; };
    this.down = (e) => { if (e.target.closest('[data-act]')) return; const [px, py] = y(e); const o = this.look; const h = this.a.hit(stage.cam.position, stage.ray(px, py)); this.grab = { x: px, y: py, eyes: h && h.zone === 'head' ? 1 : this.eyeAt(px, py), fluff: o.fluff === undefined ? 1 : o.fluff, eye: o.eye || 1 }; if (this.eyeAt(px, py)) this.grab.eyes = 1; else this.grab.eyes = 0; };
    this.move = (e) => { if (!this.grab) return; const [, py] = y(e); const k = (this.grab.y - py) / 300; const o = this.look; if (this.grab.eyes) o.eye = Math.round(Math.max(0.6, Math.min(1.7, this.grab.eye + k)) * 20) / 20; else o.fluff = Math.round(Math.max(0, Math.min(2.5, this.grab.fluff + k * 1.6)) * 10) / 10; const key = JSON.stringify(o); if (key !== this.key) { this.key = key; this.fresh(); } };
    this.up = () => { this.grab = null; }; g.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
  }
  eyeAt(px, py) { const { stage } = this.app; for (const e of this.a.eyes) { const m = e.matrixWorld.elements; const [x, y] = stage.at(m[12], m[13], m[14]); if (Math.hypot(x - px, y - py) < 64) return 1; } return 0; }
  close() { if (!this.root) return; this.root.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); }
  fresh() { const { stage } = this.app; const place = Math.max(0, PLACES.findIndex((p) => p.cast.includes(this.id) || p.boss === this.id)); if (place !== this.place) { stage.enter(place); this.place = place; } stage.clear(); const o = this.look; if (!Object.keys(o).length) delete window.gameConfig.looks[this.id]; this.w = { uid: 1, id: this.id, slot: 0, mood: 'calm', t: 1, joy: 0, k: KINDS[this.id], liked: 0, on: 0 }; stage.beat([this.w], window.gameConfig.looks); this.a = stage.of(this.w); this.a.fall = null; this.a.delay = 0; this.a.pos[1] = 0; }
  panel() { const b = (act, inside, of = '', style = '') => '<button style="' + style + '" data-act="' + act + '" data-of="' + of + '">' + inside + '</button>'; const o = this.look; this.app.ui.screen.innerHTML = '<div class="edname out">' + nick(this.id) + '</div><div class="kit">' + COATS.map((c) => b('coat', o.coat === c ? '✔' : '', c, 'background:#' + c.toString(16).padStart(6, '0'))).join('') + b('turn', '◀', -1) + b('eye', '👁 −', -0.1) + b('eye', '👁 +', 0.1) + b('fluff', 'fluff −', -0.3) + b('fluff', 'fluff +', 0.3) + b('turn', '▶', 1) + b('bin', ICONS.bin, '', 'grid-column:3/5') + '</div>'; }
  act(a, of) { const o = this.look; if (a === 'turn') this.n = (this.n + Number(of) + IDS.length) % IDS.length; if (a === 'coat') o.coat = Number(of); if (a === 'eye') o.eye = Math.round(Math.max(0.6, Math.min(1.7, (o.eye || 1) + Number(of))) * 20) / 20; if (a === 'fluff') o.fluff = Math.round(Math.max(0, Math.min(2.5, (o.fluff === undefined ? 1 : o.fluff) + Number(of))) * 10) / 10; if (a === 'bin') delete window.gameConfig.looks[this.id]; this.fresh(); this.panel(); }
  draw(dt) { this.w.t += dt; this.app.stage.draw(dt, { visitors: [this.w], hand: false }); }
}
