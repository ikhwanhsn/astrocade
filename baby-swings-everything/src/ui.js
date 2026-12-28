// Everything drawn as page elements: the title, the bars, comic words and the cards.
import { TOY_IDS } from './kinds.js';
import { ICONS } from './icons.js';
import { HATS } from './models.js';
import { COUNT, PLACES } from './places.js';
import { CARDS } from './sim.js';
import { card, comma, money, place, say, toy } from './words.js';

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const round = (act, icon, label, cls = '', of = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + ICONS[icon] + '</button>';
const pic = (id) => '<i class="pic" data-pic="' + id + '"></i>';
const star = (on) => '<i class="st' + (on ? '' : ' no') + '">' + ICONS.star + '</i>';

export class UI {
  // icon(id) gives a canvas with a small picture of a model.
  constructor(root, act, icon) {
    this.root = root; this.icon = icon; root.innerHTML = '<div class="hud"></div><div class="stick"><i></i></div><div class="arrow">' + '<svg viewBox="0 0 64 64"><path d="M32 4l24 34H42v22H22V38H8z" fill="#ffd23a" stroke="#2a1a30" stroke-width="4" stroke-linejoin="round"/></svg></div><div class="pops"></div><div class="screen"></div>';
    // Answer on release: a click never comes when a tap follows quickly on a drag. Clicks still serve the keyboard.
    this.on = (e) => { const b = e.target.closest('[data-act]'); if (e.type === 'pointerdown') { this.pressed = b; return; } if (!b || (e.type === 'click' ? e.detail !== 0 : b !== this.pressed)) return; this.pressed = null; act(b.dataset.act, b.dataset.of); };
    for (const type of ['pointerdown', 'pointerup', 'click']) root.addEventListener(type, this.on); [this.hud, this.stick, this.arrow, this.pops, this.screen] = root.children;
  }
  show(html) { this.screen.innerHTML = html; for (const e of this.screen.querySelectorAll('[data-pic]')) { const c = this.icon(e.dataset.pic); if (c) e.append(c); } }

  offer(head, ids, have) { return '<div class="choose out">' + head + '</div>' + this.picks(ids, have); }
  gift(id) { const d = document.createElement('div'); d.className = 'got-pic'; d.append(this.icon(id)); this.pops.append(d); setTimeout(() => d.remove(), 1500); }
  title(p, daily, offer = '') { this.clear(); this.show('<div class="logo">BABY SWINGS<b>EVERYTHING!</b></div>' + (p.far || p.total ? '<div class="dock">' + round('places', 'map', say('places')) + round('toys', 'duck', say('toys')) + round('daily', 'day', say('daily'), daily ? 'hot' : '') + round('board', 'cup', say('board')) + round('settings', 'gear', say('settings')) + '</div>' : round('settings', 'gear', say('settings'), 'tr')) + (offer || '<div class="finger">' + ICONS.hand + '</div><div class="start out">' + say('start') + '</div>')); }

  play(sim) {
    this.show(''); this.old = {}; const daily = sim.o.daily; this.hud.innerHTML = '<div class="cash out"><i></i></div><div class="bar"><u></u><b style="left:33%"></b><b style="left:66%"></b></div><div class="goal">' + (daily ? ICONS.day : pic(sim.place.big)) + '</div>' + (daily ? '<div class="clock out"></div>' : '<div class="eye"><span>' + ICONS.up + ICONS.down + '</span><div><u></u></div></div>') + round('pause', 'pause', say('paused'), 'tr'); for (const e of this.hud.querySelectorAll('[data-pic]')) e.append(this.icon(e.dataset.pic));
    const q = (s) => this.hud.querySelector(s); this.e = { text: q('.cash i'), cash: q('.cash'), bar: q('.bar u'), goal: q('.goal'), eye: q('.eye'), eyebar: q('.eye u'), clock: q('.clock'), wrap: q('.bar') };
  }
  put(key, value, write) { if (this.old[key] !== value) { this.old[key] = value; write(value); } }
  tick(sim, cash) {
    const { e } = this; if (!e) return; this.put('cash', money(cash), (v) => { e.text.textContent = v; }); const p = sim.stage === 'big' ? Math.max(0, sim.big.hp / (sim.big.k.hp * sim.hard * 1.5) / (sim.big.k.stack || 1) + (sim.big.floors - 1) / (sim.big.k.stack || 1)) : sim.got / sim.need; this.put('bar', Math.round(Math.min(1, p) * 200) / 200, (v) => { e.bar.style.transform = 'scaleX(' + v + ')'; }); this.put('boss', sim.stage === 'big', (v) => { e.wrap.className = 'bar' + (v ? ' boss' : ''); e.goal.className = 'goal' + (v ? ' hot' : ''); });
    if (e.eye) { this.put('wake', Math.round(sim.wake * 100) / 100, (v) => { e.eyebar.style.transform = 'scaleX(' + v + ')'; }); this.put('low', sim.wake < 0.3 ? 2 : sim.wake < 0.55 ? 1 : 0, (v) => { e.eye.className = 'eye l' + v; }); } if (e.clock) this.put('clock', Math.max(0, Math.ceil(sim.left)), (v) => { e.clock.textContent = v; e.clock.classList.toggle('low', v <= 10); });
  }
  thump() { const k = this.e?.cash; if (!k) return; k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); }

  thumb(s) { this.stick.style.display = s ? 'block' : 'none'; if (s) { this.stick.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'; this.stick.firstChild.style.transform = 'translate(' + s.dx + 'px,' + s.dy + 'px)'; } }
  point(at) { this.arrow.style.display = at ? 'block' : 'none'; if (at) this.arrow.style.transform = 'translate(' + at.x.toFixed(0) + 'px,' + at.y.toFixed(0) + 'px) rotate(' + (at.a + Math.PI / 2).toFixed(2) + 'rad)'; }
  pop(html, x, y, cls = '') { if (this.pops.children.length > 7) this.pops.firstChild.remove(); const d = document.createElement('div'); d.className = 'pop out ' + cls; const w = cls.includes('big') ? 250 : 150; d.style.transform = 'translate(' + Math.max(w, Math.min(720 - w, x)).toFixed(0) + 'px,' + Math.max(250, Math.min(1180, y)).toFixed(0) + 'px)'; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); setTimeout(() => d.remove(), 1100); }
  say(html, ms = 1800, cls = '') { this.said?.remove(); clearTimeout(this.st); if (!html) return; const d = (this.said = document.createElement('div')); d.className = 'say out ' + cls; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); if (ms) this.st = setTimeout(() => d.remove(), ms); }
  tip(html) { if (this.tipped === html) return; this.tipped = html; this.tipper?.remove(); this.tipper = null; if (!html) return; const d = (this.tipper = document.createElement('div')); d.className = 'tip out'; d.innerHTML = html; this.hud.append(d); }
  flash() { const d = document.createElement('div'); d.className = 'flash'; this.pops.append(d); setTimeout(() => d.remove(), 500); }
  clear() { this.hud.innerHTML = ''; this.e = null; this.tipped = ''; this.tipper = null; this.say(''); this.thumb(null); this.point(null); this.pops.innerHTML = ''; }

  picks(ids, have) { return '<div class="picks">' + ids.map((id) => '<button class="pick" data-act="card" data-of="' + id + '"><i>' + ICONS[id] + '</i><span>' + card(id) + '</span><em>' + Array.from({ length: CARDS[id] }, (_, i) => '<b class="' + (i < (have[id] || 0) ? 'on' : i === (have[id] || 0) ? 'new' : '') + '"></b>').join('') + '</em></button>').join('') + '</div>'; }
  // After a place. o: { won, n, money, best, record, stars, chain, time, share, offer, hat, photo }
  result(o, have) {
    this.clear(); const id = PLACES[o.n % COUNT].id; const head = o.daily ? say('daily') : o.won ? (o.end ? say('end') : say('gone', { x: place(id) })) : say('nap'); const row = o.won && !o.daily ? '<div class="stars">' + [say('star1'), say('star2', { n: o.par }), say('star3', { n: o.goal })].map((t, i) => '<div>' + star(o.stars[i]) + t + '</div>').join('') + '</div>' : o.daily ? '<div class="note">' + (o.record ? say('record') : say('best') + ' ' + money(o.best)) + '</div>' : '<div class="prog"><u style="width:' + o.share + '%"></u><span class="out">' + say('almost', { n: o.share }) + '</span></div>';
    this.show('<div class="card ' + (o.won ? '' : 'nap') + '"><h1 class="' + (head.length > 17 ? 'long' : '') + '">' + head + '</h1><div class="photo"></div><div class="sum">' + money(o.money) + (o.record && !o.daily ? '<small>' + say('record') + '</small>' : '') + '</div>' + row + '</div>' + (o.hat ? '<div class="gift">' + pic('hat:' + o.hat) + say('hat') + '!</div>' : '') +
      (o.offer && o.offer.length ? this.offer(say(o.daily ? 'prize' : 'choose'), o.offer, have) : '<div class="go"><button class="btn green" data-act="' + (o.won ? 'next' : 'again') + '">' + say(o.won ? (o.daily ? 'ok' : 'next') : 'wake') + '</button></div>') + '<div class="foot">' + (o.won ? round('again', 'back', say('again')) : round('toys', 'duck', say('toys'))) + round('places', 'map', say('places')) + round('board', 'cup', say('board')) + round('share', 'share', 'Share') + '</div>'); if (o.photo) this.screen.querySelector('.photo').append(o.photo);
  }

  toggles(s) { return '<div class="row">' + round('flip', 'sound', 'Sound', s.sound ? '' : 'off', 'sound') + round('flip', 'music', 'Music', s.music ? '' : 'off', 'music') + round('flip', 'buzz', 'Vibration', s.buzz ? '' : 'off', 'buzz') + '</div>'; }
  sheet(top, inner) { this.thumb(null); this.point(null); this.show('<div class="veil"></div><div class="panel" style="top:' + top + 'px">' + inner + '</div>'); }
  pause(s, playing) { this.sheet(370, '<h3>' + say(playing ? 'paused' : 'settings') + '</h3>' + this.toggles(s) + '<button class="btn green" style="margin-top:40px" data-act="' + (playing ? 'resume' : 'back') + '">' + say(playing ? 'go' : 'ok') + '</button>' + (playing ? '<div class="row" style="margin-top:40px">' + round('again', 'back', say('over')) + round('places', 'map', say('places')) + round('toys', 'duck', say('toys')) + '</div>' : '')); }
  places(p, stars) { const from = Math.max(0, Math.floor((p.far - 6) / 3) * 3); this.sheet(96, '<h3><span class="inl">' + ICONS.star + '</span> ' + stars + '</h3><div class="shelf">' + Array.from({ length: 12 }, (_, i) => from + i).map((n) => { const open = n <= p.far; const P = PLACES[n % COUNT]; const s = p.stars[n] || 0; return '<button class="item ' + (n === p.room ? 'on' : '') + (open ? '' : ' shut') + '" ' + (open ? 'data-act="enter" data-of="' + n + '"' : '') + '>' + (open ? pic(P.big) : ICONS.lock) + '<span>' + (open ? place(P.id) : '?') + '</span><small>' + (open ? [0, 1, 2].map((i) => star(i < s)).join('') : '') + '</small></button>'; }).join('') + '</div><button class="btn green low" data-act="back">' + say('ok') + '</button>'); }
  toys(p, stars) { this.sheet(70, '<h3>' + say('toys') + '</h3><div class="shelf four">' + TOY_IDS.map((id) => { const open = p.toys.includes(id); return '<button class="item ' + (p.toy === id ? 'on' : '') + (open ? '' : ' shut') + '" ' + (open ? 'data-act="tie" data-of="' + id + '"' : '') + '>' + (open ? pic('toy:' + id) : ICONS.lock) + '<span>' + (open ? toy(id) : '?') + '</span></button>'; }).join('') + '</div><h3>' + say('hats') + '</h3><div class="shelf four">' + Object.keys(HATS).map((id) => { const open = stars >= HATS[id]; return '<button class="item ' + (p.hat === id ? 'on' : '') + (open ? '' : ' shut') + '" ' + (open ? 'data-act="wear" data-of="' + id + '"' : '') + '>' + (open ? pic('hat:' + id) : ICONS.lock) + '<span>' + (open ? '' : '<span class="inl">' + ICONS.star + '</span> ' + HATS[id]) + '</span></button>'; }).join('') + '</div><button class="btn green low" data-act="back">' + say('ok') + '</button>'); }
  board(rows, rank, mine) { this.sheet(150, '<h3>' + say('board') + '</h3><div class="list">' + (rows ? rows.slice(0, 10).map((r, i) => '<p class="' + (rank === i + 1 ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + safe(r.username) + '</i>' + comma(r.score) + '</p>').join('') || '<p>' + say('none') + '</p>' : '<p>…</p>') + '</div><h3 class="mini">' + say('total') + ' ' + comma(mine) + (rank ? ' · ' + say('rank') + ' ' + comma(rank) : '') + '</h3><button class="btn green" data-act="back">' + say('ok') + '</button>'); }
  stop() { for (const type of ['pointerdown', 'pointerup', 'click']) this.root.removeEventListener(type, this.on); clearTimeout(this.st); this.root.innerHTML = ''; }
}
