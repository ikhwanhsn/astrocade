// Screens and the riding display. Markup in, taps out through data-act.
import { AREAS, ORDER } from './areas.js';
import { ICONS } from './icons.js';
import { SHOP, number, rupiah } from './progress.js';

export const GOALS = {
  selip: (n) => ['selip', n + ' selip'], kombo: (n) => ['combo', 'Kombo ' + n], klakson: (n) => ['horn', 'Klakson maks ' + n],
  mulus: () => ['helmet', 'Tanpa jatuh'], bersih: () => ['clean', 'Tanpa senggol'], jepit: (n) => ['jepit', n + ' jepit'],
};
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const ERRAND = { selip: 'Selip', jarak: 'Jarak', mulus: 'Polisi tidur mulus', jepit: 'Jepit', sampai: 'Antaran sampai', telolet: 'Telolet', kombo: 'Kombo' };
const btn = (act, icon, label, cls = 'round', extra = '') => '<button class="' + cls + '" data-act="' + act + '" aria-label="' + label + '" ' + extra + '>' + ICONS[icon] + '</button>';
const stars = (mask) => '<span class="stars">' + [1, 2, 4].map((b) => '<i class="' + (mask & b ? 'on' : '') + '">' + ICONS.star + '</i>').join('') + '</span>';

export class UI {
  constructor(root, act) {
    this.root = root;
    root.onclick = (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset.of, b); };
    root.oninput = (e) => { const b = e.target.closest('[data-slide]'); if (b) act('slide', b.value, b); };
  }

  show(name, html) { this.name = name; this.root.className = 'screen ' + name; this.root.innerHTML = html; this.refs = null; }
  q(s) { return this.root.querySelector(s); }

  home(p, missions) {
    const { data: d, errand } = p;
    const i = Math.min(p.next, missions.length - 1);
    const all = p.next >= missions.length;
    this.show('home', '<div class="veil"></div><div class="cash">' + rupiah(d.cash) + '</div><div class="corner">' + btn('board', 'trophy', 'Papan skor') + btn('settings', 'gear', 'Setelan') + '</div>' +
      '<h1><span>Selap</span><span>Selip</span><svg class="swoosh" viewBox="0 0 600 60"><path d="M4 40C150 4 420 4 596 26" stroke="#d8281f" stroke-width="13"/><path d="M40 51C190 20 430 18 570 38" stroke="#ffc928" stroke-width="9"/><path d="M96 57C230 34 420 32 530 48" stroke="#14907a" stroke-width="7"/></svg></h1>' +
      '<div class="dock"><button class="errand ' + (d.day.done ? 'done' : '') + '" data-act="none" tabindex="-1">' + ICONS[errand.icon] + '<span><b>' + ERRAND[errand.type] + '</b><u><s style="width:' + Math.min(100, (d.day.n / errand.n) * 100) + '%"></s></u></span><em>' + (d.day.done ? ICONS.check : number(d.day.n) + '/' + number(errand.n)) + '</em><strong>+' + number(errand.pay) + '</strong></button>' +
      '<button class="gas" data-act="' + (all ? 'endless' : 'mission') + '" data-of="' + i + '"><b>Gas!</b><span>' + (all ? 'Bebas' : i + 1 + ' · ' + missions[i].name) + '</span></button>' +
      '<div class="row"><button class="tile" data-act="map">' + ICONS.map + '<b>Antaran</b></button><button class="tile" data-act="endless">' + ICONS.endless + '<b>Bebas</b></button><button class="tile" data-act="garage">' + ICONS.bike + '<b>Garasi</b></button></div></div>');
  }

  map(p, missions) {
    let html = '<header>' + btn('home', 'back', 'Kembali') + '<h2>Antaran</h2><div class="cash still">' + ICONS.star.replace('<svg', '<svg class="gold"') + missions.reduce((n, _, i) => n + p.count(i), 0) + '/' + missions.length * 3 + '</div></header><div class="scroll">';
    let last = '';
    missions.forEach((m, i) => {
      if (m.area !== last) { if (last) html += '</div></section>'; html += '<section style="--a:' + AREAS[m.area].top + ';--b:' + AREAS[m.area].fog + ';--g:' + AREAS[m.area].dirt + '"><h3>' + AREAS[m.area].name + '</h3><div class="stops">'; last = m.area; }
      const open = p.open(i);
      html += '<button class="stop ' + (i === p.next ? 'now' : '') + '" data-act="brief" data-of="' + i + '" ' + (open ? '' : 'disabled') + '><b>' + (open ? i + 1 : ICONS.lock) + '</b>' + stars(p.starsOf(i)) + '</button>';
    });
    this.show('map', html + '</div></section></div>');
    this.q('.now')?.scrollIntoView({ block: 'center' });
  }

  goals(m, mask) {
    const [icon, text] = GOALS[m.goal.type](m.goal.n);
    return '<ul class="goals">' + [['finish', 'Sampai tujuan'], ['clock', 'Sebelum ' + clock(m.par)], [icon, text]].map(([ic, t], k) => '<li class="' + (mask & (1 << k) ? 'on' : '') + '">' + ICONS[ic] + '<span>' + t + '</span><i>' + ICONS.star + '</i></li>').join('') + '</ul>';
  }

  brief(p, m, i) {
    this.show('brief', '<div class="shade"></div><div class="card"><small>' + AREAS[m.area].name + '</small><h2>' + m.name + '</h2>' + this.goals(m, p.starsOf(i)) + '<div class="row">' + btn('map', 'back', 'Kembali') + '<button class="big" data-act="mission" data-of="' + i + '">Gas!</button></div></div>');
  }

  ride(sim, set, m) {
    const goal = m && GOALS[m.goal.type](m.goal.n);
    this.show('ride ' + (set.left ? 'left' : ''), '<div class="bar"><div class="side">' + btn('pause', 'pause', 'Jeda') + '<div class="lives"></div></div><div class="mid"><div class="score">0</div><div class="combo"><b></b><u><s></s></u></div></div><div class="side r">' + btn('view', 'camera', 'Ganti kamera') + (m ? '<div class="chip t">' + ICONS.clock + '<b></b></div><div class="chip g">' + ICONS[goal[0]] + '<b></b></div>' : '<div class="chip d">' + ICONS.finish + '<b></b></div>') + '</div></div>' +
      (m ? '<div class="route"><s></s><i>' + ICONS.helmet + '</i><em>' + ICONS.finish + '</em></div>' : '') +
      '<div class="signs"></div><div class="pops"></div><div class="talk"></div><div class="coach"></div><div class="speed"><b>0</b><small>km/j</small></div>' +
      '<div class="pads"><div class="pad horn" data-hold="horn" role="button" aria-label="Klakson"><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle class="fill" cx="50" cy="50" r="45" pathLength="100"/></svg>' + ICONS.horn + '</div><div class="pad brake" data-hold="brake" role="button" aria-label="Rem">' + ICONS.brake + '<span>REM</span></div></div><div class="edge"></div>');
    const q = (s) => this.q(s);
    this.refs = { score: q('.score'), combo: q('.combo'), comboN: q('.combo b'), comboT: q('.combo s'), lives: q('.lives'), t: q('.chip.t b'), tc: q('.chip.t'), g: q('.chip.g b'), gc: q('.chip.g'), d: q('.chip.d b'), route: q('.route s'), dot: q('.route i'), speed: q('.speed b'), horn: q('.pad.horn'), ring: q('.ring .fill'), pops: q('.pops'), signs: q('.signs'), talk: q('.talk'), coach: q('.coach'), edge: q('.edge') };
    this.was = {};
  }

  set(key, value, fn) { if (this.was[key] !== value) { this.was[key] = value; fn(value); } }

  tick(sim, m) {
    const r = this.refs;
    if (!r) return;
    this.set('score', Math.round(sim.points / 5) * 5, (v) => { r.score.textContent = number(v); });
    this.set('lives', sim.chances, (v) => { const n = Math.max(sim.full ||= v, v); r.lives.innerHTML = Array.from({ length: n }, (_, i) => '<i class="' + (i < v ? 'on' : '') + '">' + ICONS.helmet + '</i>').join(''); });
    this.set('combo', sim.combo > 1 ? sim.combo : 0, (v) => { r.combo.classList.toggle('on', v > 0); r.combo.dataset.m = sim.mult; r.comboN.textContent = v ? v + (sim.mult > 1 ? ' ×' + sim.mult : '') : ''; });
    if (sim.combo > 1) r.comboT.style.transform = 'scaleX(' + Math.max(0, sim.comboT / 5.2).toFixed(3) + ')';
    this.set('kmh', Math.round(sim.v * 3.6), (v) => { r.speed.textContent = v; });
    this.set('ring', Math.round((sim.angry > 0 ? 0 : sim.charge / sim.hornMax) * 50) * 2, (v) => { r.ring.style.strokeDashoffset = 100 - v; });
    this.set('angry', sim.angry > 0, (v) => { r.horn.classList.toggle('mute', v); });
    if (m) {
      this.set('t', Math.floor(sim.t), () => { r.t.textContent = clock(Math.abs(m.par - sim.t)); r.tc.classList.toggle('late', sim.t > m.par); });
      const g = m.goal;
      const now = { selip: sim.selips, kombo: sim.best, klakson: sim.honks, mulus: sim.crashes, bersih: sim.crashes + sim.scrapes }[g.type];
      this.set('g', now, (v) => { const cap = g.type === 'selip' || g.type === 'kombo'; const good = cap ? v >= g.n : v <= g.n; r.g.innerHTML = g.n ? Math.min(v, cap ? g.n : 99) + '/' + g.n : good ? ICONS.check : ICONS.close; r.gc.classList.toggle('late', !cap && !good); r.gc.classList.toggle('good', cap && good); });
      const k = Math.min(1, sim.s / m.len);
      r.route.style.transform = 'scaleX(' + k.toFixed(3) + ')'; r.dot.style.transform = 'translateX(' + (k * 520).toFixed(1) + 'px)';
    } else this.set('d', Math.floor(sim.s / 10), (v) => { r.d.textContent = v < 100 ? v * 10 + ' m' : (v / 100).toFixed(1).replace('.', ',') + ' km'; });
  }

  pop(text, gain, x, y, cls = '') {
    const p = this.refs?.pops;
    if (!p) return;
    while (p.children.length > 3) p.firstChild.remove();
    const e = document.createElement('div');
    e.className = 'pop ' + cls;
    e.style.left = Math.max(110, Math.min(610, x)) + 'px'; e.style.top = Math.max(380, Math.min(980, y)) + 'px';
    e.innerHTML = '<b>' + text + '</b>' + (gain ? '<i>+' + number(gain) + '</i>' : '');
    e.onanimationend = () => e.remove();
    p.append(e);
  }

  sign(icon) {
    const p = this.refs?.signs;
    if (!p) return;
    const e = document.createElement('div');
    e.className = 'sign'; e.innerHTML = '<div>' + ICONS[icon] + '</div>';
    e.onanimationend = (ev) => { if (ev.target === e) e.remove(); };
    p.innerHTML = '';
    p.append(e);
  }

  say(text, x, y) {
    const t = this.refs?.talk;
    if (!t) return;
    t.innerHTML = '<div style="left:' + Math.max(190, Math.min(530, x)) + 'px;top:' + Math.max(330, Math.min(760, y)) + 'px">' + text + '</div>';
  }

  coach(kind) {
    const c = this.refs?.coach;
    if (!c || this.coaching === kind) return;
    this.coaching = kind;
    c.innerHTML = kind === 'geser' ? '<div class="swipe">' + ICONS.hand + '<b>Geser</b></div>' : '';
    this.root.classList.toggle('teach-brake', kind === 'rem'); this.root.classList.toggle('teach-horn', kind === 'klakson');
  }

  count(n) { const c = document.createElement('div'); c.className = 'count'; c.textContent = n; this.q('.count')?.remove(); this.root.append(c); }

  pause(m) {
    const d = document.createElement('div');
    d.className = 'over'; d.innerHTML = '<div class="shade"></div><div class="card"><h2>Rehat</h2><button class="big" data-act="resume">Lanjut</button><div class="row">' + btn('again', 'retry', 'Ulang') + btn('settings', 'gear', 'Setelan') + btn('home', 'home', 'Pulang') + '</div>' + '</div>';
    this.root.append(d);
  }

  result(r) {
    const head = r.won ? 'Sampai!' : r.why === 'orang' ? 'Dahulukan pejalan kaki' : 'Jatuh!';
    this.show('result', '<div class="shade"></div><div class="card ' + (r.won ? 'won' : '') + '"><h2 class="' + (head.length > 12 ? 'long' : '') + '">' + head + '</h2>' +
      (r.m ? (r.won ? '<div class="row3">' + [1, 2, 4].map((b, i) => '<i class="' + (r.mask & b ? 'on' : '') + '" style="animation-delay:' + (0.25 + i * 0.22) + 's">' + ICONS.star + '</i>').join('') + '</div>' + this.goals(r.m, r.mask) : '<div class="track"><s style="width:' + Math.round(r.part * 100) + '%"></s><em>' + ICONS.finish + '</em></div>') : '<div class="huge">' + number(r.points) + '</div><p class="beat">' + (r.record ? 'Rekor baru!' : 'Terbaik ' + number(r.best)) + '</p>') +
      '<div class="facts"><span>' + ICONS.selip + r.selips + '</span><span>' + ICONS.combo + r.combo + '</span><span>' + (r.m ? ICONS.clock + clock(r.t) : ICONS.finish + (r.far / 1000).toFixed(1).replace('.', ',') + ' km') + '</span></div>' +
      '<div class="earn">+' + rupiah(r.cash) + (r.errand ? '<i>' + ICONS.check + '+' + number(r.errand) + '</i>' : '') + '</div>' +
      '<button class="big" data-act="' + (r.won && r.nextOpen ? 'next' : 'again') + '">' + (r.won && r.nextOpen ? 'Lanjut' : 'Lagi!') + '</button>' +
      '<div class="row">' + (r.won && r.nextOpen ? btn('again', 'retry', 'Ulang') : '') + btn('home', 'home', 'Pulang') + (r.won && r.nextOpen ? '' : btn('garage', 'bike', 'Garasi')) + (r.m ? btn('map', 'map', 'Antaran') : btn('board', 'trophy', 'Papan skor')) + btn('share', 'share', 'Bagikan') + '</div></div>');
  }

  garage(p, tab, pick) {
    const items = SHOP[tab];
    const { own, wear, cash } = p.data;
    const [name, price] = items[pick];
    const has = own[tab].includes(pick);
    const tabs = [['bike', 'bike', 'Motor'], ['paint', 'paint', 'Cat'], ['helmet', 'helmet', 'Helm'], ['shirt', 'shirt', 'Batik']];
    this.show('garage', '<header>' + btn('home', 'back', 'Kembali') + '<div class="cash still">' + rupiah(cash) + '</div></header><div class="spin" data-spin></div><div class="bench"><nav>' + tabs.map(([k, ic, l]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="tab" data-of="' + k + '">' + ICONS[ic] + '<b>' + l + '</b></button>').join('') + '</nav><div class="shelf">' +
      Object.entries(items).map(([k, [n, cost, ink]]) => '<button class="' + (k === pick ? 'on ' : '') + (own[tab].includes(k) ? 'mine' : '') + '" data-act="pick" data-of="' + k + '">' + (ink ? '<i style="background:' + ink + '"></i>' : ICONS.bike) + '<b>' + n + '</b><small>' + (wear[tab] === k ? ICONS.check : own[tab].includes(k) ? '&nbsp;' : number(cost)) + '</small></button>').join('') + '</div>' +
      '<button class="big" data-act="' + (has ? 'wear' : 'buy') + '" data-of="' + pick + '" ' + ((!has && cash < price) || wear[tab] === pick ? 'disabled' : '') + '>' + (wear[tab] === pick ? 'Dipakai' : has ? 'Pakai' : rupiah(price)) + '</button></div>');
    void name;
  }

  settings(set, from) {
    const flip = (k, label) => '<button class="line" data-act="flip" data-of="' + k + '" role="switch" aria-checked="' + !!set[k] + '"><span>' + label + '</span><i class="switch ' + (set[k] ? 'on' : '') + '"></i></button>';
    const pick = (k, label, list) => '<div class="line ' + (list.length > 3 ? 'tall' : '') + '"><span>' + label + '</span><div class="seg">' + list.map(([v, l]) => '<button data-act="set" data-of="' + k + ':' + v + '" class="' + (String(set[k]) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
    const old = this.q('.lines')?.scrollTop || 0;
    this.show('settings', '<div class="shade"></div><div class="card"><header>' + btn('close', 'back', 'Kembali', 'round', 'data-of="' + from + '"') + '<h2>Setelan</h2></header><div class="lines"><div class="line slide"><span>Kepekaan geser</span><input type="range" min="0" max="4" step="1" value="' + set.feel + '" data-slide="feel" aria-label="Kepekaan geser"></div>' +
      pick('left', 'Tombol', [['true', 'Kiri'], ['false', 'Kanan']]) + pick('view', 'Kamera', [['belakang', 'Belakang'], ['setang', 'Setang'], ['atas', 'Atas'], ['sinema', 'Sinema']]) + flip('easy', 'Mode santai') + flip('calm', 'Kurangi guncangan') + flip('sound', 'Suara') + flip('music', 'Musik') + flip('buzz', 'Getar') + pick('gfx', 'Grafis', [['auto', 'Otomatis'], ['0', 'Hemat'], ['2', 'Bagus']]) + '</div></div>');
    if (this.q('.lines')) this.q('.lines').scrollTop = old;
  }

  board(list, rank) {
    this.show('board', '<div class="shade"></div><div class="card"><header>' + btn('home', 'back', 'Kembali') + '<h2>Papan Skor</h2></header><div class="lines">' + (list ? list.length ? list.map((e, i) => '<div class="who ' + (rank === i + 1 ? 'me' : '') + '"><em>' + (i + 1) + '</em><span></span><b>' + number(e.score) + '</b></div>').join('') : '<p>Belum ada skor</p>' : '<p>…</p>') + '</div><button class="big" data-act="endless">Bebas</button></div>');
    if (list) this.root.querySelectorAll('.who span').forEach((s, i) => { s.textContent = list[i].username || 'Pemain'; });
  }
}
void ORDER;
