// Everything drawn as page elements: the title, the bar, comic words and the newspaper.
import { ICONS } from './icons.js';
import { NOSES } from './progress.js';
import { COUNT, roomId } from './rooms.js';
import { ROOM, WORST } from './symptoms.js';
import { comma, does, headline, money, nose, place, say, symptom } from './words.js';

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const round = (act, icon, label, cls = '', of = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + ICONS[icon] + '</button>';
export const NOSE_COLOR = { red: '#ff5348', berry: '#e8203a', carrot: '#ff8a1f', clown: '#ffd034', long: '#f2b98c', bulb: '#fff3a0', horn: '#f0ac22', gold: '#ffd700' };

const pips = (lv, was = lv) => '<b class="pips">' + Array.from({ length: WORST }, (_, i) => '<u class="' + (i < lv ? (i < was ? 'on' : 'on new') : '') + '"></u>').join('') + '</b>';

export class UI {
  constructor(root, act) {
    this.root = root; root.innerHTML = '<div class="hud"></div><div class="stick"><i></i></div><div class="aah out"><div></div></div><div class="pops"></div><div class="screen"></div>';
    // Answer on release: a click never comes when a tap follows quickly on a drag. Clicks still serve the keyboard.
    this.on = (e) => { const b = e.target.closest('[data-act]'); if (e.type === 'pointerdown') { this.pressed = b; return; } if (!b || (e.type === 'click' ? e.detail !== 0 : b !== this.pressed)) return; this.pressed = null; act(b.dataset.act, b.dataset.of); };
    for (const type of ['pointerdown', 'pointerup', 'click']) root.addEventListener(type, this.on); [this.hud, this.stick, this.ah, this.pops, this.screen] = root.children;
  }

  title(p) { this.hud.innerHTML = ''; this.say(''); this.tip(''); this.screen.innerHTML = '<div class="logo">DON’T<b>SNEEZE!</b></div>' + (p.far ? round('settings', 'gear', say('settings'), 'corner right') + round('places', roomId(p.room), say('places'), 'corner left pic') + round('board', 'cup', say('board'), 'corner mid') : round('settings', 'gear', say('settings'), 'tr')) + '<div class="finger">' + ICONS.hand + '</div><div class="start out">' + say('start') + '</div>'; }

  play(sim, id, kit = []) {
    this.screen.innerHTML = ''; this.old = {}; this.hud.classList.remove('more'); this.hud.innerHTML = '<div class="cash out"><i></i></div><div class="bar"><u></u></div><div class="goal">' + ICONS[id] + '</div><div class="lives">' + Array.from({ length: Math.max(3, sim.hearts) }, () => '<s>' + ICONS.heart + '</s>').join('') + '</div><div class="ills">' + kit.map((s) => '<span class="ill" data-ill="' + s.id + '">' + ICONS[s.id] + pips(s.lv) + '</span>').join('') + '</div>' + round('pause', 'pause', say('paused'), 'tr');
    const q = (s) => this.hud.querySelector(s); this.e = { cash: q('.cash'), text: q('.cash i'), bar: q('.bar u'), goal: q('.goal'), lives: [...this.hud.querySelectorAll('.lives s')] }; if (sim.clear) this.encore();
  }
  // Once a place is cleared there is a way out, up where a thumb does not rest.
  encore() { this.hud.classList.add('more'); const b = (this.e.run = document.createElement('button')); b.className = 'run'; b.dataset.act = 'run'; this.hud.append(b); }
  gone() { this.e?.run?.remove(); }
  put(key, value, write) { if (this.old[key] !== value) { this.old[key] = value; write(value); } }
  tick(sim, cash) { const { e } = this; if (!e) return; this.put('cash', money(cash), (v) => { e.text.textContent = v; }); if (sim.clear && this.e.run) { this.put('run', sim.pot ? say('take') + ' ' + money(sim.pot) : say('leave'), (v) => { this.e.run.textContent = v; }); this.put('times', sim.round, (v) => { this.e.goal.innerHTML = '<b>×' + (v + 1) + '</b>'; }); this.put('risk', sim.hearts < 2, (v) => { this.e.run.className = 'run' + (v ? ' risk' : ''); }); } this.put('bar', Math.round(sim.part * 100) / 100, (v) => { e.bar.style.transform = 'scaleX(' + v + ')'; }); this.put('lives', sim.hearts, (v) => e.lives.forEach((s, i) => { s.className = i < v ? '' : 'off'; })); }
  // His symptom shows itself
  nudge(id) { const k = id && this.hud.querySelector('[data-ill=' + id + ']'); if (!k) return; k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); }
  thump() { const k = this.e?.cash; if (!k) return; k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); }

  thumb(s) { this.stick.style.display = s ? 'block' : 'none'; if (s) { this.stick.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'; this.stick.firstChild.style.transform = 'translate(' + s.dx + 'px,' + s.dy + 'px)'; } }
  // The breath, written out over his head
  breath(k, x, y, state) { if (k === null) { if (this.inn) { this.ah.style.display = 'none'; this.inn = ''; } return; } const word = k < 0.25 ? 'a…' : k < 0.5 ? 'aa…' : k < 0.8 ? 'aaah…' : 'AAAAH!'; if (this.inn !== word) { this.inn = word; this.ah.firstChild.textContent = word; this.ah.style.display = 'block'; } this.ah.className = 'aah out ' + state; const s = 0.5 + Math.min(1.5, k) * 0.75; const j = k > 0.7 ? Math.sin(performance.now() / 18) * 5 : 0; this.ah.style.transform = 'translate(' + (Math.max(60 + 200 * s, Math.min(660 - 200 * s, x)) + j).toFixed(0) + 'px,' + Math.max(330, y).toFixed(0) + 'px) scale(' + s.toFixed(2) + ')'; }
  pop(html, x, y, cls = '') { if (this.pops.children.length > 6) this.pops.firstChild.remove(); if (cls.includes('big')) for (const p of this.pops.querySelectorAll('.pop.big')) p.remove(); const d = document.createElement('div'); d.className = 'pop out ' + cls; const w = cls.includes('big') ? 300 : 230; d.style.transform = 'translate(' + Math.max(w, Math.min(720 - w, x)).toFixed(0) + 'px,' + Math.max(250, Math.min(1180, y)).toFixed(0) + 'px)'; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); setTimeout(() => d.remove(), 1300); }
  say(html, ms = 1800, cls = '') { this.said?.remove(); clearTimeout(this.st); if (!html) return; const d = (this.said = document.createElement('div')); d.className = 'say out ' + cls; d.innerHTML = html; this.pops.append(d); if (ms) this.st = setTimeout(() => d.remove(), ms); }
  tip(html, now = false, cls = '') { if (this.tipped === html + now) return; this.tipped = html + now; this.tipper?.remove(); this.tipper = null; if (!html) return; const d = (this.tipper = document.createElement('div')); d.className = 'tip out' + (now ? ' now' : '') + ' ' + cls; d.textContent = html; this.hud.append(d); }
  flash() { const d = document.createElement('div'); d.className = 'flash'; this.pops.append(d); setTimeout(() => d.remove(), 500); }
  clear() { this.hud.innerHTML = ''; this.e = null; this.tipped = ''; this.tipper = null; this.say(''); this.thumb(null); this.breath(null); this.pops.innerHTML = ''; }

  // The front page. o: { won, id, bill, best, record, chain, gift, photo }
  paper(o) {
    this.clear(); this.screen.className = 'screen' + (o.offer.length ? ' choice' : ''); this.screen.innerHTML = '<div class="paper"><h1>' + say('paper') + '</h1><h2 class="' + ((o.bust ? say('greedy') : o.won ? headline(o.id) : say('lost')).length > 29 ? 'long' : '') + '">' + (o.bust ? say('greedy') : o.won ? headline(o.id) : say('lost')) + '</h2><div class="photo"></div><div class="sum"><b class="' + (money(o.bill).length > 6 ? 'long' : '') + '">' + money(o.bill) + '</b><p><span class="' + (o.record ? 'new' : '') + '">' + (o.record ? say('record') : o.best ? say('best') + ' ' + money(o.best) : '') + '</span><br>' + (o.dropped ? '<span class="gone">' + say('dropped') + ' ' + money(o.dropped) + '</span>' : o.rounds ? say('encore').replace('!', '') + ' ×' + (o.rounds + 1) : say('longest') + ' ×' + o.chain) + '</p></div></div>' + (o.gift ? '<div class="gift">' + say('nose') + ': ' + nose(o.gift) + '!</div>' : '') +
      (o.offer.length ? this.choose(o) : '<div class="go"><button class="btn ' + (o.won ? 'green' : '') + '" data-act="' + (o.won ? 'next' : 'again') + '">' + (o.won ? '<em></em>' : '') + '<span>' + say(o.won ? 'next' : 'again') + '</span></button></div>') + '<div class="foot">' + (o.won ? '<button class="round redo' + (o.bust ? ' hot' : '') + '" data-act="again" data-of="">' + say('again') + '</button>' : round('places', o.id, say('places'), 'pic')) + round('noses', 'star', say('noses')) + round('board', 'cup', say('board')) + round('share', 'share', 'Share') + '</div>';
    if (o.photo) this.screen.querySelector('.photo').append(o.photo); this.fill = this.screen.querySelector('.go em, .picks em'); const picks = this.screen.querySelector('.picks'); setTimeout(() => picks?.classList.remove('wait'), 600); // a thumb still sneezing must not choose
  }
  // Three symptoms; tapping one starts the next place, or the same one again after a loss.
  choose(o) {
    const slots = Array.from({ length: ROOM }, (_, i) => '<span class="ill' + (o.kit[i] ? '' : ' none') + '">' + (o.kit[i] ? ICONS[o.kit[i].id] + pips(o.kit[i].lv) : '') + '</span>').join('');
    return '<div class="pick out"><span>' + say('catch') + '</span>' + slots + '</div><div class="picks wait">' + o.offer.map((s, i) => '<button class="card' + (o.won ? '' : ' red') + '" style="animation-delay:' + (0.25 + i * 0.08) + 's" data-act="' + (o.won ? 'next' : 'again') + '" data-of="' + s.id + '">' + (o.won && !o.bust && !i ? '<em></em>' : '') + '<i>' + ICONS[s.id] + '</i><strong>' + symptom(s.id) + '</strong><small>' + (s.lv > 1 ? say('worse') : does(s.id)) + '</small>' + pips(s.lv, s.lv - 1) + (s.fresh ? '<q>' + say('fresh') + '</q>' : s.out ? '<q class="lose">' + ICONS[s.out] + '</q>' : '') + '</button>').join('') + '</div>';
  }
  auto(k) { if (this.fill) this.fill.style.transform = 'scaleX(' + k.toFixed(3) + ')'; }

  toggles(s) { return '<div class="row">' + round('flip', 'sound', 'Sound', s.sound ? '' : 'off', 'sound') + round('flip', 'music', 'Music', s.music ? '' : 'off', 'music') + round('flip', 'buzz', 'Vibration', s.buzz ? '' : 'off', 'buzz') + '</div>'; }
  pause(s, playing) { this.thumb(null); this.breath(null); this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:390px"><h3>' + say(playing ? 'paused' : 'settings') + '</h3>' + this.toggles(s) + '<button class="btn green" style="margin-top:40px" data-act="' + (playing ? 'resume' : 'back') + '">' + say(playing ? 'go' : 'ok') + '</button>' + (playing ? '<div class="row" style="margin-top:40px">' + round('again', 'back', say('over')) + round('places', 'cards', say('places'), 'pic') + '</div>' : '') + '</div>'; }
  places(p, total, today) { const from = Math.max(0, Math.floor((p.far - 8) / 3) * 3); this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:110px"><h3>' + say('total') + ' ' + money(total) + '</h3><div class="shelf p">' + Array.from({ length: 12 }, (_, i) => from + i).map((n) => { const open = n <= p.far; const id = roomId(n); return '<button class="item ' + (n === p.room ? 'on' : '') + (open ? '' : ' shut') + '" ' + (open ? 'data-act="enter" data-of="' + n + '"' : '') + '>' + ICONS[open ? id : 'lock'] + (n + 1) + '. ' + (open ? place(id) : '?') + '<small>' + (p.best[n] ? money(p.best[n]) : '') + '</small>' + (open && n % COUNT === today ? '<span class="dbl">' + ICONS.star + '</span>' : '') + '</button>'; }).join('') + '</div><button class="btn green" style="height:110px;font-size:52px" data-act="back">' + say('ok') + '</button></div>'; }
  noses(p) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:330px"><h3>' + say('noses') + '</h3><div class="shelf">' + Object.keys(NOSES).map((id) => { const open = p.far >= NOSES[id]; return '<button class="item ' + (p.nose === id ? 'on' : '') + (open ? '' : ' shut') + '" ' + (open ? 'data-act="wear" data-of="' + id + '"' : '') + '><i style="background:' + (open ? NOSE_COLOR[id] : '#2a1a30;padding:16px') + '">' + (open ? '' : ICONS.lock) + '</i>' + (open ? nose(id) : NOSES[id]) + '</button>'; }).join('') + '</div><button class="btn green" style="height:110px;font-size:52px" data-act="back">' + say('ok') + '</button></div>'; }
  board(rows, rank) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:180px"><h3>' + say('board') + '</h3><div class="list">' + (rows ? rows.slice(0, 10).map((r, i) => '<p class="' + (rank === i + 1 ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + safe(r.username) + '</i>' + money(r.score) + '</p>').join('') || '<p>' + say('none') + '</p>' : '<p>…</p>') + '</div>' + (rank ? '<h3 style="font-size:34px;margin-bottom:20px">' + say('rank') + ' ' + comma(rank) + '</h3>' : '') + '<button class="btn green" data-act="back">' + say('ok') + '</button></div>'; }
  stop() { for (const type of ['pointerdown', 'pointerup', 'click']) this.root.removeEventListener(type, this.on); clearTimeout(this.st); this.root.innerHTML = ''; }
}
