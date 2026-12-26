// Everything drawn as page elements: buttons, bars, cards and messages.
import { ICONS } from './icons.js';
import { PERKS, RIBBONS, SLEIGHS, TRACK } from './perks.js';
import { TOWNS } from './sim.js';

export const number = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const safe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const rgb = (c) => 'rgb(' + c.map((x) => Math.round(x * 255)).join(',') + ')';
const round = (act, icon, label, cls = '', of = '') => '<button class="round ' + cls + '" data-act="' + act + '" data-of="' + of + '" aria-label="' + label + '">' + ICONS[icon] + '</button>';
const swatch = (kind, id) => { if (kind === 'sleigh') return 'background:' + rgb(SLEIGHS[id].c); const r = RIBBONS[id]; if (r.flow === 2) return 'background:conic-gradient(red,orange,gold,limegreen,deepskyblue,violet,red)'; if (r.flow) return 'background:linear-gradient(135deg,' + rgb(r.a) + ',' + rgb(r.b) + ')'; return 'background:repeating-linear-gradient(135deg,' + rgb(r.a) + ' 0 14px,' + rgb(r.b) + ' 14px 20px)'; };
const badge = (o) => (o.kind === 'gift' ? '<span>' + ICONS[o.id] + '</span>' : '<span><i style="display:block;height:100%;border-radius:50%;border:5px solid #fff;' + swatch(o.kind, o.id) + '"></i></span>');
const title = (o) => (o.kind === 'gift' ? 'Gift: ' : '') + o.name + (o.kind === 'ribbon' ? ' ribbon' : o.kind === 'sleigh' ? ' sleigh' : '');
const herd = (deer, fresh) => '<div class="herd">' + Array.from({ length: TOWNS + 1 }, (_, i) => '<span class="' + (i < deer ? 'on' : '') + (fresh && i === deer - 1 ? ' new' : '') + '">' + ICONS.deer + '</span>').join('') + '</div>';

export class UI {
  constructor(root, act) {
    this.root = root; root.innerHTML = '<div class="hud"></div><div class="arrows"></div><div class="stick"><i></i></div><div class="pops"></div><div class="white"></div><div class="screen"></div>';
    // Answer on release: a click never comes when a tap follows quickly on a drag. Clicks still serve the keyboard.
    this.on = (e) => {
      const b = e.target.closest('[data-act]');
      if (e.type === 'pointerdown') { this.pressed = b; return; }
      if (!b || (e.type === 'click' ? e.detail !== 0 : b !== this.pressed)) return;
      this.pressed = null; act(b.dataset.act, b.dataset.of);
    };
    for (const type of ['pointerdown', 'pointerup', 'click']) root.addEventListener(type, this.on);
    this.hud = root.children[0]; this.arrows = root.children[1]; this.stick = root.children[2]; this.pops = root.children[3]; this.white = root.children[4]; this.screen = root.children[5];
    this.chips = Array.from({ length: 4 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;display:none'; d.innerHTML = '<div class="chip"></div>'; this.arrows.append(d); return d; });
  }

  title(p, fresh) { this.hud.innerHTML = ''; this.screen.innerHTML = '<div class="logo">Wrap It Up,<b>Santa!</b></div>' + round('settings', 'gear', 'Settings', 'tr') + (p.runs ? round('closet', 'sleigh', 'Sleigh and ribbon', 'corner left' + (fresh ? ' dot' : '')) + round('board', 'cup', 'Best scores', 'corner right') : '') + '<div class="orbit"></div><div class="finger">' + ICONS.hand + '</div><div class="start">Hold and circle</div>'; }

  play() {
    this.screen.innerHTML = ''; this.old = {};
    this.hud.innerHTML = '<div class="night"><u><i></i></u><s>' + ICONS.moon + '</s><s>' + ICONS.sun + '</s></div><div class="score">0</div><div class="goal"><span>' + ICONS.house + '</span><b style="font-weight:400"></b><em>' + ICONS.deer + '</em></div>' + round('pause', 'pause', 'Pause', 'tr') + '<div class="count"></div>';
    const q = (s) => this.hud.querySelector(s); this.e = { night: q('.night'), bar: q('.night u i'), score: q('.score'), goal: q('.goal b'), deer: q('.goal em'), count: q('.count') };
  }

  put(key, value, write) { if (this.old[key] !== value) { this.old[key] = value; write(value); } }

  tick(sim, shown, busy) {
    const { e } = this;
    this.put('bar', Math.round((sim.time / sim.nightMax) * 200) / 200, (v) => { e.bar.style.transform = 'scaleX(' + Math.max(0, v) + ')'; });
    this.put('low', sim.time < 10 && !busy, (v) => e.night.classList.toggle('low', v));
    this.put('score', number(shown), (v) => { e.score.textContent = v; });
    const all = sim.things.filter((o) => o.type === 'house'); this.put('goal', all.filter((o) => o.lit).length + '/' + all.length, (v) => { e.goal.textContent = v; });
    const d = sim.things.find((o) => o.type === 'deer'); this.put('deer', d ? (d.lit ? 'on' : 'off') : 'none', (v) => { e.deer.className = v; e.deer.style.display = v === 'none' ? 'none' : ''; });
    this.put('count', !busy && sim.time <= 5 && sim.time > 0 ? Math.ceil(sim.time) : 0, (v) => { e.count.innerHTML = v ? '<div class="big10">' + v + '</div>' : ''; });
  }
  gain() { const n = this.e?.night; if (!n) return; n.classList.add('gain'); clearTimeout(this.gt); this.gt = setTimeout(() => n.classList.remove('gain'), 350); }

  // Pointers at the edge of the screen for whatever is still dark.
  point(list) {
    this.chips.forEach((c, i) => {
      const o = list[i]; if (!o) { if (c.style.display !== 'none') c.style.display = 'none'; return; }
      c.style.display = ''; const chip = c.firstChild; if (chip.dataset.k !== o.icon) { chip.dataset.k = o.icon; chip.innerHTML = ICONS[o.icon]; }
      c.style.transform = 'translate(' + o.x.toFixed(0) + 'px,' + o.y.toFixed(0) + 'px)'; chip.style.setProperty('--a', o.a.toFixed(2) + 'rad');
    });
  }

  thumb(s) { this.stick.style.display = s ? 'block' : 'none'; if (s) { this.stick.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'; this.stick.firstChild.style.transform = 'translate(' + s.dx + 'px,' + s.dy + 'px)'; } }

  pop(html, x, y, cls = '') { if (this.pops.children.length > 6) this.pops.firstChild.remove(); const d = document.createElement('div'); d.className = 'pop ' + cls; d.style.transform = 'translate(' + Math.max(130, Math.min(590, x)).toFixed(0) + 'px,' + Math.max(260, Math.min(1150, y)).toFixed(0) + 'px)'; d.innerHTML = '<div>' + html + '</div>'; this.pops.append(d); setTimeout(() => d.remove(), 1150); }
  say(html, ms = 2200, cls = '') { this.said?.remove(); if (!html) return; const d = (this.said = document.createElement('div')); d.className = 'say ' + cls; d.innerHTML = html; this.pops.append(d); clearTimeout(this.st); if (ms) this.st = setTimeout(() => d.remove(), ms); }

  cards(deal, sim, win, head) {
    this.say(''); this.point([]);
    this.screen.innerHTML = '<div class="veil"></div><div class="won"><h1>' + head + '</h1>' + herd(sim.deer, true) + '<p>' + (win ? 'Keep going! +5,000' : 'Pick a gift') + '</p></div><div class="cards">' + deal.map((k) => '<button class="card" data-act="take" data-of="' + k + '"><span>' + ICONS[k] + '</span>' + PERKS[k].name + (PERKS[k].max < 9 && PERKS[k].max > 1 ? '<i>' + Array.from({ length: PERKS[k].max }, (_, i) => '<u class="' + (i <= sim.has(k) ? 'on' : '') + '"></u>').join('') + '</i>' : '') + '</button>').join('') + '</div>';
  }

  result({ sim, before, wraps, best, news }) {
    this.hud.innerHTML = ''; this.say(''); this.point([]); this.thumb(null);
    const next = TRACK.find((o) => o.from > wraps); const gap = best - sim.score; const last = [...TRACK].reverse().find((o) => o.from <= wraps)?.from || 0;
    const line = gap < 0 ? 'New best!' : gap === 0 ? '' : number(gap) + ' to your best';
    this.screen.innerHTML = '<div class="veil"></div><div class="panel result"><h2>' + (sim.won ? 'Night saved!' : 'Good morning!') + '</h2><div class="pts">' + number(sim.score) + '</div><div class="best">' + line + '</div><div class="rank"></div>' + herd(sim.deer) +
      news.slice(-2).map((o) => '<div class="next new">' + badge(o) + '<div>New! ' + title(o) + '</div></div>').join('') +
      (next && news.length < 2 ? '<div class="next">' + badge(next) + '<div>' + title(next) + '<div class="bar"><i style="transform:scaleX(' + Math.max(0, (before - last) / (next.from - last)).toFixed(3) + ')"></i></div><small style="font-size:28px;color:#cfd6ff">' + number(next.from - wraps) + ' more wraps</small></div></div>' : '') +
      '<button class="btn" data-act="again">Play again</button><div class="row">' + round('closet', 'sleigh', 'Sleigh and ribbon', news.some((o) => o.kind !== 'gift') ? 'dot' : '') + round('board', 'cup', 'Best scores') + round('share', 'share', 'Share') + '</div></div>';
    const bar = this.screen.querySelector('.bar i'); if (bar) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = 'scaleX(' + Math.max(0.02, (wraps - last) / (next.from - last)).toFixed(3) + ')'; }));
  }
  rank(n) { const r = this.screen.querySelector('.rank'); if (r && n) r.textContent = 'World rank ' + number(n); }

  toggles(s) { return '<div class="row row3">' + round('flip', 'sound', 'Sound', s.sound ? '' : 'off', 'sound') + round('flip', 'music', 'Music', s.music ? '' : 'off', 'music') + round('flip', 'buzz', 'Vibration', s.buzz ? '' : 'off', 'buzz') + '</div>'; }
  pause(s, playing) { this.point([]); this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:400px"><h3>' + (playing ? 'Paused' : 'Settings') + '</h3>' + this.toggles(s) + '<button class="btn green" style="margin-top:40px" data-act="' + (playing ? 'resume' : 'home') + '">' + (playing ? 'Go on' : 'Done') + '</button>' + (playing ? '<button class="btn small" data-act="again">Start over</button>' : '') + '</div>'; }

  closet(p) {
    const items = (kind, set, wear) => '<div class="shelf">' + Object.entries(set).map(([id, o]) => { const open = p.wraps >= o.from; return '<button class="item ' + (wear === id ? 'on' : '') + (open ? '' : ' shut') + '" aria-label="' + o.name + '" ' + (open ? 'data-act="wear" data-of="' + kind + ':' + id + '"' : '') + '><b style="' + swatch(kind, id) + '"></b>' + (open ? '' : number(o.from)) + '</button>'; }).join('') + '</div>';
    this.screen.innerHTML = '<div class="panel" style="bottom:36px;padding:22px 28px 0"><h3>Ribbon</h3>' + items('ribbon', RIBBONS, p.wear.ribbon) + '<h3>Sleigh</h3>' + items('sleigh', SLEIGHS, p.wear.sleigh) + '</div>' + round('home', 'back', 'Back', 'tl') + '<div class="goal" style="top:36px"><span>' + ICONS.gift + '</span>' + number(p.wraps) + '</div>';
  }

  board(rows, rank) { this.screen.innerHTML = '<div class="veil"></div><div class="panel" style="top:180px"><h3>Best scores</h3><div class="list">' + (rows ? rows.slice(0, 10).map((r, i) => '<p class="' + (rank === i + 1 ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + safe(r.username) + '</i>' + number(r.score) + '</p>').join('') || '<p>No scores yet</p>' : '<p>…</p>') + '</div><button class="btn green" data-act="home">Done</button></div>'; }
  stop() { for (const type of ['pointerdown', 'pointerup', 'click']) this.root.removeEventListener(type, this.on); clearTimeout(this.gt); clearTimeout(this.st); this.root.innerHTML = ''; }
}
