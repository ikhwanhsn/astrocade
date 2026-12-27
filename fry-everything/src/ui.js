// Everything drawn as page elements: the title, the bar at the top, messages, the shop and the menus.
import { ICONS } from './icons.js';
import { LEVELS, price } from './sim.js';
import { comma, metres, say } from './words.js';

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const round = (act, icon, label, cls = '', of = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + (ICONS[icon] || icon) + '</button>';

export class UI {
  constructor(root, act) {
    this.root = root; root.innerHTML = '<div class="hud"></div><div class="pops"></div><div class="screen"></div>'; [this.hud, this.pops, this.screen] = root.children; this.old = {};
    // Answer on release: a click never comes when a tap follows quickly on a drag, or while another finger is down. Clicks still serve the keyboard.
    this.pressed = {}; this.on = (e) => { const b = e.target.closest('[data-act]'); if (e.type === 'pointerdown') { this.pressed[e.pointerId] = b; return; } const was = this.pressed[e.pointerId]; delete this.pressed[e.pointerId]; if (!b || (e.type === 'click' ? e.detail !== 0 : b !== was)) return; act(b.dataset.act, b.dataset.of); };
    for (const type of ['pointerdown', 'pointerup', 'click']) root.addEventListener(type, this.on);
  }

  title(tips) { this.hud.innerHTML = ''; this.e = null; this.say(''); this.screen.innerHTML = '<div class="logo"><b>FRY</b><i>EVERYTHING!</i></div><div class="finger">' + ICONS.hand + '</div>' + (tips ? '<div class="tips"><s>' + ICONS.coin + '</s>+' + comma(tips) + '<em>' + say('tips') + '</em></div>' : '') + round('pause', 'pause', say('paused'), 'tr'); }

  play(sim) {
    this.screen.innerHTML = ''; this.old = {}; this.hud.innerHTML = '<div class="purse"><s>' + ICONS.coin + '</s><i></i></div><div class="bar"><u></u></div><div class="ico a">' + ICONS.mouth + '</div><div class="ico b">?</div>' + round('pause', 'pause', say('paused'), 'tr') + '<div class="hint"></div>';
    const q = (s) => this.hud.querySelector(s); this.e = { coins: q('.purse i'), purse: q('.purse'), bar: q('.bar u'), a: q('.ico.a'), b: q('.ico.b'), hint: q('.hint') }; this.tick(sim, sim.coins);
  }
  put(key, value, write) { if (this.old[key] !== value) { this.old[key] = value; write(value); } }
  tick(sim, coins) { const { e } = this; if (!e) return; const p = sim.phase === 'fry' ? sim.served / sim.goal : 1; this.put('coins', comma(coins), (v) => { e.coins.textContent = v; }); this.put('bar', Math.round(p * 200) / 200, (v) => { e.bar.style.transform = 'scaleX(' + v + ')'; }); this.put('near', p > 0.8, (v) => e.b.classList.toggle('near', v)); }
  thump(what = 'a') { const k = this.e && this.e[what]; if (!k) return; k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); }
  // The drawn finger: '' none, 'stir' round and round, 'out' from the middle to the edge
  hint(kind) { if (!this.e) return; this.put('hint', kind, (v) => { this.e.hint.className = 'hint ' + v; this.e.hint.innerHTML = v ? '<div class="finger ' + v + '">' + ICONS.hand + '</div>' : ''; }); }

  pop(html, x, y, cls = '') { if (this.pops.children.length > 7) this.pops.firstChild.remove(); const d = document.createElement('div'); d.className = 'pop out ' + cls; d.style.transform = 'translate(' + Math.max(110, Math.min(610, x)).toFixed(0) + 'px,' + Math.max(230, Math.min(1180, y)).toFixed(0) + 'px)'; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); setTimeout(() => d.remove(), 900); }
  say(html, ms = 1800, cls = '') { if (this.said) this.said.remove(); clearTimeout(this.st); this.said = null; if (!html) return; const d = (this.said = document.createElement('div')); d.className = 'say out ' + cls; d.innerHTML = html; this.pops.append(d); if (ms) this.st = setTimeout(() => { d.remove(); if (this.said === d) this.said = null; }, ms); }

  shop(o) {
    this.hud.innerHTML = ''; this.e = null; this.say('');
    const card = (k) => { const n = o.ups[k]; const top = n >= LEVELS[k]; const c = price(k, n); const can = !top && o.coins >= c; return '<button class="card' + (can ? ' can' : '') + '" data-act="buy" data-of="' + k + '"><span>' + ICONS[k] + '</span><em>' + say(k) + '</em><u>' + (top ? say('max') : '<s>' + ICONS.coin + '</s>' + comma(c)) + '</u></button>'; };
    this.screen.innerHTML = '<div class="purse"><s>' + ICONS.coin + '</s><i>' + comma(o.coins) + '</i></div><div class="tall out' + (o.fresh ? ' fresh' : '') + '">' + (o.win ? '<em>' + say('all') + '</em>' : '<em>' + say('tower') + '</em>') + '<b>' + metres(o.height) + '</b></div>' + round('share', 'camera', say('share'), 'tr blue') + '<div class="cards">' + ['ladle', 'pour', 'spice'].map(card).join('') + '</div><button class="btn next" data-act="next">' + say('fry') + '<em>' + (o.win ? say('again') : say('next') + ': ' + say(o.next)) + '</em></button>';
  }

  pause(set, started) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:330px"><h3>' + say('paused') + '</h3><div class="row">' + ['sound', 'music', 'buzz'].map((k) => round('flip', k, say(k), set[k] ? '' : 'off', k)).join('') + round('board', 'cup', say('board'), 'blue') + '</div><button class="btn" data-act="resume">' + say(started ? 'go' : 'back') + '</button></div>'; }
  board(list, rank) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:150px"><h3>' + say('board') + '</h3><div class="list">' + (list === null ? '<p>' + say('wait') + '…</p>' : list.length ? list.slice(0, 10).map((e, i) => '<p class="' + (rank === i + 1 ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + safe(e.username) + '</i><span>' + metres(e.score) + '</span></p>').join('') : '<p>' + say('none') + '</p>') + '</div><button class="btn small" data-act="back">' + say('back') + '</button></div>'; }
  clear() { this.screen.innerHTML = ''; }
  stop() { for (const type of ['pointerdown', 'pointerup', 'click']) this.root.removeEventListener(type, this.on); clearTimeout(this.st); this.root.innerHTML = ''; }
}
