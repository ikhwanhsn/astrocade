// Everything drawn as page elements: the title, the bar at the top, messages and the poster.
import { ICONS } from './icons.js';
import { COATS } from './models.js';
import { KINDS, LAST, PLACES } from './places.js';
import { PRIZE } from './progress.js';
import { comma, count, fireDay, fireNow, place, power, row, say, strip, weight } from './words.js';

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const round = (act, icon, label, cls = '', of = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + (ICONS[icon] || icon) + '</button>';
const css = (h) => '#' + h.toString(16).padStart(6, '0');
export const portrait = (id) => ICONS.cat.replace(/#ff9a2e/g, css(COATS[id].a)).replace(/#d9641a/g, css(COATS[id].b)).replace('r="5" fill="#17131f"/><circle', 'r="6" fill="' + css(COATS[id].eye) + '"/><circle').replace('cx="42" cy="33" r="5" fill="#17131f"', 'cx="42" cy="33" r="6" fill="' + css(COATS[id].eye) + '"');
const icon = (p) => PLACES[Math.min(LAST, p)].id;
// The three proudest things on the list, biggest place first.
export const brag = (eaten) => { const rank = (k) => PLACES.findIndex((p) => [...p.s, ...p.m, ...p.l, ...p.xl].includes(k)) * 10 + KINDS[k].r + (k === 'moon' ? 500 : 0); return Object.keys(eaten).sort((a, b) => rank(b) - rank(a)).slice(0, 3).map((k) => count(k, eaten[k])); };
export const list = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ' + say('and') + ' ' + l[l.length - 1]);

export class UI {
  constructor(root, act) {
    this.root = root; root.innerHTML = '<div class="hud"></div><div class="arrows"></div><div class="stick"><i></i></div><div class="pops"></div><div class="screen"></div>';
    // Answer on release: a click never comes when a tap follows quickly on a drag. Clicks still serve the keyboard.
    this.on = (e) => { const b = e.target.closest('[data-act]'); if (e.type === 'pointerdown') { this.pressed = b; return; } if (!b || (e.type === 'click' ? e.detail !== 0 : b !== this.pressed)) return; this.pressed = null; act(b.dataset.act, b.dataset.of); };
    for (const type of ['pointerdown', 'pointerup', 'click']) root.addEventListener(type, this.on);
    [this.hud, this.arrows, this.stick, this.pops, this.screen] = root.children;
    this.chips = Array.from({ length: 3 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;display:none'; d.innerHTML = '<div class="chip"></div>'; this.arrows.append(d); return d; });
    this.names = Array.from({ length: 3 }, () => { const d = document.createElement('div'); d.className = 'name out'; d.innerHTML = '<div></div>'; this.arrows.append(d); return d; });
  }

  // One tap back to one place before the furthest reached, the same start the poster offers.
  jump(p) { const from = p.runs ? Math.min(4, (p.far || 0) - 1) : 0; return from > 0 ? '<button class="jump" data-act="from" data-of="' + from + '">' + say('from') + ' ' + place(PLACES[from].id) + '</button>' : ''; }
  title(p, order, fire) { this.hud.innerHTML = ''; this.say(''); this.screen.innerHTML = '<div class="logo"><b>CHONK</b>on the Run</div>' + round('settings', 'gear', say('settings'), 'tr') + (p.best ? '<div class="best">' + (fire?.on ? '<b>🔥 ' + row(fire.n) + (fire.on === 'yesterday' ? fireNow() : '') + '</b>' : '') + say('record') + ' ' + weight(p.best) + '</div>' : '') + (p.runs ? round('cats', portrait(p.coat), say('cats'), 'corner left pic') + round('board', 'cup', say('board'), 'corner right') : '') + '<div class="finger">' + ICONS.hand + '</div><div class="start out">' + say('hold') + '</div>' + (p.runs ? this.order(order) : '') + this.jump(p); }
  order(o) { return '<div class="order">' + say('today') + ': ' + (o.done ? say('done') + ' +' + PRIZE + ' 🐾' : (o.n || 0) + '/' + count(o.type, o.need)) + '</div>'; }

  play(sim) {
    this.screen.innerHTML = ''; this.old = {};
    this.hud.innerHTML = '<div class="kg out"><i></i></div><div class="bar"><u></u></div><div class="ico a"></div><div class="ico b"></div><div class="lives">' + '<s></s>'.repeat(3).replace(/<s>/g, '<s>' + ICONS.heart) + '</div>' + round('pause', 'pause', say('paused'), 'tr') + '<div class="gear"></div><div class="today"></div><div class="rec"></div>';
    const q = (s) => this.hud.querySelector(s); this.e = { kg: q('.kg'), text: q('.kg i'), bar: q('.bar u'), gear: q('.gear'), a: q('.ico.a'), b: q('.ico.b'), today: q('.today'), rec: q('.rec'), lives: [...this.hud.querySelectorAll('.lives s')] }; this.tick(sim, sim.kg);
  }
  // The day's order while it is still a goal.
  today(text, done) { if (!this.e?.today) return; const n = text + (done ? '!' : ''); if (this.old.today === n) return; this.old.today = n; this.e.today.textContent = text; this.e.today.classList.toggle('done', done); }
  // The heaviest weight to beat, and the moment this run passes it.
  rec(best, beat) { if (!this.e?.rec) return; const text = best > 0 ? (beat ? say('best') : say('record') + ' ' + weight(best)) : ''; const key = text + ':' + !!beat; if (this.old.rec === key) return; this.old.rec = key; const e = this.e.rec; e.textContent = text; e.style.display = text ? '' : 'none'; e.classList.toggle('beat', !!beat); }
  put(key, value, write) { if (this.old[key] !== value) { this.old[key] = value; write(value); } }
  tick(sim, kg) {
    const { e } = this; if (!e) return; this.put('kg', weight(kg), (v) => { e.text.textContent = v; e.kg.classList.toggle('long', v.length > 9); }); this.put('bar', Math.round(Math.min(1, sim.p) * 200) / 200, (v) => { e.bar.style.transform = 'scaleX(' + v + ')'; });
    this.put('place', sim.place + ':' + !!sim.moon + ':' + sim.loop, () => { e.a.innerHTML = ICONS[icon(sim.place)]; e.b.innerHTML = ICONS[sim.place === LAST - 1 ? 'moon' : icon(sim.place + 1)] + (sim.place === LAST ? '<b>×' + (sim.loop + 1) + '</b>' : ''); }); this.put('near', sim.p > 0.82, (v) => e.b.classList.toggle('near', v));
    this.put('gear', Object.entries(sim.power).join(), () => { e.gear.innerHTML = Object.entries(sim.power).map(([k, n]) => '<s data-k="' + k + '">' + ICONS[k] + (n > 1 ? '<b>' + n + '</b>' : '') + '</s>').join(''); this.old.pan = null; }); this.put('pan', sim.panIn > 0, (v) => { const s = e.gear.querySelector('[data-k=pan]'); if (s) s.className = v ? 'off' : ''; });
    this.put('lives', sim.hearts, (v) => e.lives.forEach((s, i) => { s.className = i < v ? '' : 'off'; }));
  }
  // How close the cat is to wriggling free.
  struggle(g) { if (!g) { if (this.tug) { this.tug.remove(); this.tug = null; } return; } if (!this.tug) { this.tug = document.createElement('div'); this.tug.className = 'tug'; this.tug.innerHTML = '<div><u></u></div><i>' + ICONS.hand + '</i><i>' + ICONS.hand + '</i>'; this.pops.append(this.tug); } this.tug.querySelector('u').style.transform = 'scaleX(' + Math.max(0, Math.min(1, g.lift)).toFixed(3) + ')'; this.tug.classList.toggle('low', g.lift < 0.3); }
  thump() { const k = this.e?.kg; if (!k) return; k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); }

  point(l) { this.chips.forEach((c, i) => { const o = l[i]; if (!o) { if (c.style.display !== 'none') c.style.display = 'none'; return; } c.style.display = ''; const chip = c.firstChild; if (chip.dataset.k !== o.icon) { chip.dataset.k = o.icon; chip.innerHTML = ICONS[o.icon]; } c.style.transform = 'translate(' + o.x.toFixed(0) + 'px,' + o.y.toFixed(0) + 'px)'; chip.style.setProperty('--a', o.a.toFixed(2) + 'rad'); }); }
  label(l) { this.names.forEach((d, i) => { const o = l[i]; const v = o ? 'block' : 'none'; if (d.style.display !== v) d.style.display = v; if (!o) return; if (d.dataset.k !== o.type) { d.dataset.k = o.type; d.firstChild.textContent = power(o.type)[0]; } d.style.transform = 'translate(' + o.x.toFixed(0) + 'px,' + o.y.toFixed(0) + 'px)'; }); }
  thumb(s) { this.stick.style.display = s ? 'block' : 'none'; if (s) { this.stick.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'; this.stick.firstChild.style.transform = 'translate(' + s.dx + 'px,' + s.dy + 'px)'; } }
  pop(html, x, y, cls = '') { if (this.pops.children.length > 5) this.pops.firstChild.remove(); const d = document.createElement('div'); d.className = 'pop out ' + cls; d.style.transform = 'translate(' + Math.max(150, Math.min(570, x)).toFixed(0) + 'px,' + Math.max(260, Math.min(1150, y)).toFixed(0) + 'px)'; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); setTimeout(() => d.remove(), 1000); }
  say(html, ms = 1800, cls = '') { this.said?.remove(); clearTimeout(this.st); if (!html) return; const d = (this.said = document.createElement('div')); d.className = 'say out ' + cls; d.innerHTML = html; this.pops.append(d); if (ms) this.st = setTimeout(() => d.remove(), ms); }
  strip(type, more = '') { this.stripe?.remove(); this.stripe = null; if (!type) return; this.say(''); const d = (this.stripe = document.createElement('div')); d.className = 'strip out'; d.innerHTML = '<div>' + (more || strip(type)) + '</div>'; this.pops.append(d); }

  result({ kg, best, eaten, bites, before, news, from, order, wins, bonus, fire }) {
    this.hud.innerHTML = ''; this.e = null; this.say(''); this.strip(null); this.point([]); this.label([]); this.thumb(null); this.pops.innerHTML = '';
    const ids = Object.keys(COATS); const next = ids.find((k) => COATS[k].from > bites); const last = Math.max(...ids.filter((k) => COATS[k].from <= bites).map((k) => COATS[k].from)); const got = news[news.length - 1]; const l = brag(eaten);
    const row = got ? '<div class="next new"><span>' + portrait(got) + '</span><div>' + say('fresh') + ' ' + COATS[got].name + '</div></div>' : next ? '<div class="next"><span style="filter:brightness(.3)">' + portrait(next) + '</span><div>' + say('next') + ': ' + COATS[next].name + ' · ' + comma(COATS[next].from - bites) + ' ' + say('more') + '<em><u style="transform:scaleX(' + Math.max(0, (before - last) / (COATS[next].from - last)).toFixed(3) + ')"></u></em></div></div>' : '';
    this.screen.innerHTML = '<div class="poster"><div class="hole"></div><h1>' + say('wanted') + '</h1><div class="w">' + weight(kg) + '</div><div class="b ' + (kg > best && best ? 'new' : '') + '" data-x="' + (kg > best && best ? say('best') : best ? say('togo') + ' ' + weight(Math.max(kg, best)) : '') + '">' + (kg > best && best ? say('best') : best ? say('togo') + ' ' + weight(Math.max(kg, best)) : say('reward')) + '</div><div class="ate"><div>' + say('for') + ' ' + list(l) + (bonus ? '<em>🔥 ' + fireDay(fire, bonus) + '</em>' : '') + '</div></div>' + (wins ? '<div class="stamp">' + (count('moon', 1)).toUpperCase() + '!</div>' : '') + row +
      '<button class="btn again" data-act="again">' + say('again') + '</button><div class="foot">' + round('cats', portrait(got || this.coat || 'oyen'), say('cats'), 'pic' + (news.length ? ' dot' : '')) + (from > 0 ? '<button class="from" data-act="from" data-of="' + from + '">' + say('from') + ' ' + place(PLACES[from].id) + '</button>' : order) + round('board', 'cup', say('board')) + round('share', 'share', 'Share') + '</div></div>';
    const u = this.screen.querySelector('.next em u'); if (u) requestAnimationFrame(() => requestAnimationFrame(() => { u.style.transform = 'scaleX(' + Math.max(0.02, (bites - last) / (COATS[next].from - last)).toFixed(3) + ')'; })); const ate = this.screen.querySelector('.ate'); if (ate && ate.firstChild.getBoundingClientRect().height > 84) ate.classList.add('tight');
  }
  rank(n) { const r = this.screen.querySelector('.poster .b'); if (r && n) r.textContent = (r.dataset.x || '') + (r.dataset.x ? ' · ' : '') + say('rank') + ' ' + comma(n); }

  toggles(s) { return '<div class="row">' + round('flip', 'sound', 'Sound', s.sound ? '' : 'off', 'sound') + round('flip', 'music', 'Music', s.music ? '' : 'off', 'music') + round('flip', 'buzz', 'Vibration', s.buzz ? '' : 'off', 'buzz') + '</div>'; }
  pause(s, playing) { this.point([]); this.label([]); this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:400px"><h3>' + say(playing ? 'paused' : 'settings') + '</h3>' + this.toggles(s) + '<button class="btn green" style="margin-top:40px" data-act="' + (playing ? 'resume' : 'home') + '">' + say(playing ? 'go' : 'ok') + '</button>' + (playing ? '<button class="btn small" data-act="again">' + say('over') + '</button>' : '') + '</div>'; }
  cats(p) { this.hud.innerHTML = ''; this.screen.innerHTML = '<div class="poster" style="animation:none"><div class="hole"></div><h1 style="font-size:96px">' + COATS[p.coat].name.toUpperCase() + '</h1></div><div class="panel" style="top:640px;padding:24px 28px 30px"><h3 style="font-size:34px">' + comma(p.bites) + ' 🐾</h3><div class="shelf">' + Object.entries(COATS).map(([id, o]) => { const open = p.bites >= o.from; return '<button class="item ' + (p.coat === id ? 'on' : '') + (open ? '' : ' shut') + '" aria-label="' + o.name + '" ' + (open ? 'data-act="wear" data-of="' + id + '"' : '') + '>' + portrait(id) + (open ? o.name : comma(o.from)) + '</button>'; }).join('') + '</div><button class="btn green" style="height:110px;font-size:52px" data-act="home">' + say('ok') + '</button></div>'; }
  board(rows, rank) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:180px"><h3>' + say('board') + '</h3><div class="list">' + (rows ? rows.slice(0, 10).map((r, i) => '<p class="' + (rank === i + 1 ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + safe(r.username) + '</i>' + weight(r.score) + '</p>').join('') || '<p>' + say('none') + '</p>' : '<p>…</p>') + '</div><button class="btn green" data-act="home">' + say('ok') + '</button></div>'; }
  stop() { for (const type of ['pointerdown', 'pointerup', 'click']) this.root.removeEventListener(type, this.on); clearTimeout(this.st); this.root.innerHTML = ''; }
}
