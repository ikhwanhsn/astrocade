// Screens and the riding display. Markup in, taps out through data-act.
import { AREAS, ORDER } from './areas.js';
import { ICONS } from './icons.js';
import { SHOP } from './progress.js';
import { km, number, rupiah, speaks, t } from './words.js';

export const GOALS = {
  selip: (n) => ['selip', n + ' ' + t('selip')], kombo: (n) => ['combo', t('Kombo') + ' ' + n], klakson: (n) => ['horn', t('Klakson maks') + ' ' + n],
  mulus: () => ['helmet', t('Tanpa jatuh')], bersih: () => ['clean', t('Tanpa senggol')], jepit: (n) => ['jepit', n + ' ' + t('jepit')],
};
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const ERRAND = { selip: 'Selip', jarak: 'Jarak', mulus: 'Polisi tidur mulus', jepit: 'Jepit', sampai: 'Antaran sampai', telolet: 'Telolet', kombo: 'Kombo' };
const btn = (act, icon, label, cls = 'round', extra = '') => '<button class="' + cls + '" data-act="' + act + '" aria-label="' + t(label) + '" ' + extra + '>' + ICONS[icon] + '</button>';
const stars = (mask) => '<span class="stars">' + [1, 2, 4].map((b) => '<i class="' + (mask & b ? 'on' : '') + '">' + ICONS.star + '</i>').join('') + '</span>';

export class UI {
  constructor(root, act) {
    this.root = root;
    // Phones send no click for a tap made while another finger is steering, so taps are read from the finger itself.
    const at = (e) => { const b = e.target.closest && e.target.closest('[data-act]'); return b && !b.disabled ? b : null; };
    const fire = (b) => act(b.dataset.act, b.dataset.of, b);
    this.presses = new Map(); this.lifted = -1e9;
    root.addEventListener('pointerdown', (e) => { const b = at(e); if (b && !e.button) this.presses.set(e.pointerId, { b, act: b.dataset.act, of: b.dataset.of }); });
    this.lift = (e) => {
      const was = this.presses.get(e.pointerId);
      if (!was) return;
      this.presses.delete(e.pointerId);
      this.lifted = performance.now();
      // The screen may have been redrawn under the finger: the same button in its new copy counts.
      const now = was.b.isConnected ? was.b : [...root.querySelectorAll('[data-act]')].find((q) => q.dataset.act === was.act && q.dataset.of === was.of);
      if (!now || now.disabled) return;
      const r = now.getBoundingClientRect();
      if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) fire(now);
    };
    this.drop = (e) => this.presses.delete(e.pointerId);
    window.addEventListener('pointerup', this.lift); window.addEventListener('pointercancel', this.drop);
    // Keyboards and screen readers still click.
    root.onclick = (e) => { const b = at(e); if (b && (e.detail === 0 || performance.now() - this.lifted > 700)) fire(b); };
    root.oninput = (e) => { const b = e.target.closest('[data-slide]'); if (b) act('slide', b.value, b); };
  }

  stop() { window.removeEventListener('pointerup', this.lift); window.removeEventListener('pointercancel', this.drop); this.root.onclick = this.root.oninput = null; this.root.innerHTML = ''; }

  show(name, html) { this.name = name; this.root.className = 'screen ' + name; this.root.removeAttribute('data-act'); this.root.innerHTML = html; this.refs = null; }
  q(s) { return this.root.querySelector(s); }

  home(p, missions) {
    const { data: d, errand } = p;
    const all = p.next === undefined;
    const i = all ? 0 : p.next;
    const go = 'data-act="' + (all ? 'endless' : 'mission') + '" data-of="' + i + '"';
    this.show('home', '<div class="veil" ' + go + '></div><div class="cash">' + rupiah(d.cash) + '</div><div class="corner">' + btn('board', 'trophy', 'Papan skor') + btn('settings', 'gear', 'Setelan') + '</div>' +
      '<h1><span>Selap</span><span>Selip</span><svg class="swoosh" viewBox="0 0 600 60"><path d="M4 40C150 4 420 4 596 26" stroke="#d8281f" stroke-width="13"/><path d="M40 51C190 20 430 18 570 38" stroke="#ffc928" stroke-width="9"/><path d="M96 57C230 34 420 32 530 48" stroke="#14907a" stroke-width="7"/></svg></h1>' +
      '<div class="dock"><button class="errand ' + (d.day.done ? 'done' : '') + '" data-act="none" tabindex="-1"><span class="tag">' + (d.day.done ? '<b>' + ICONS.check + t('Misi harian selesai!') + '</b><em>' + t('Besok balik lagi') + ' +' + rupiah(p.pay(d.day.streak)) + '</em>' : '<b>' + ICONS.flame + t('Misi harian') + '</b>' + (d.day.streak ? '<em>' + d.day.streak + ' ' + t('hari beruntun') + '</em>' : '')) + '</span>' + ICONS[errand.icon] + '<span class="what"><b>' + t(ERRAND[errand.type]) + '</b><u><s style="width:' + Math.min(100, (d.day.n / errand.n) * 100) + '%"></s></u></span><em>' + (d.day.done ? ICONS.check : number(d.day.n) + '/' + number(errand.n)) + '</em><strong>+' + number(errand.pay) + '</strong></button>' +
      '<button class="gas" ' + go + '><b>' + t('Gas!') + '</b><span>' + (all ? t('Bebas') : p.place(i) + 1 + ' · ' + t(missions[i].name)) + '</span></button>' +
      '<div class="row"><button class="tile" data-act="map">' + ICONS.map + '<b>' + t('Antaran') + '</b></button><button class="tile" data-act="endless">' + ICONS.endless + '<b>' + t('Bebas') + '</b></button><button class="tile" data-act="garage">' + ICONS.bike + '<b>' + t('Garasi') + '</b></button></div></div>');
  }

  map(p, missions) {
    let html = '<header>' + btn('home', 'back', 'Kembali') + '<h2>' + t('Antaran') + '</h2><div class="cash still">' + ICONS.star.replace('<svg', '<svg class="gold"') + missions.reduce((n, _, i) => n + p.count(i), 0) + '/' + missions.length * 3 + '</div></header><div class="scroll">';
    p.order.forEach((i, n) => {
      const m = missions[i];
      if (n % 6 === 0) html += (n ? '</div></section>' : '') + '<section><h3>' + t('Hari') + ' ' + (n / 6 + 1) + '</h3><div class="stops">';
      const open = p.open(i);
      html += '<button class="stop ' + (i === p.next ? 'now' : '') + '" style="--a:' + AREAS[m.area].top + ';--b:' + AREAS[m.area].fog + '" data-act="brief" data-of="' + i + '" ' + (open ? '' : 'disabled') + '><b>' + (open ? n + 1 : ICONS.lock) + '</b>' + stars(p.starsOf(i)) + '</button>';
    });
    this.show('map', html + '</div></section></div>');
    this.q('.now')?.scrollIntoView({ block: 'center' });
  }

  goals(m, mask) {
    const [icon, text] = GOALS[m.goal.type](m.goal.n);
    return '<ul class="goals">' + [['finish', t('Sampai tujuan')], ['clock', t('Sebelum') + ' ' + clock(m.par)], [icon, text]].map(([ic, t], k) => '<li class="' + (mask & (1 << k) ? 'on' : '') + '">' + ICONS[ic] + '<span>' + t + '</span><i>' + ICONS.star + '</i></li>').join('') + '</ul>';
  }

  brief(p, m, i) {
    this.show('brief', '<div class="shade"></div><div class="card"><small>' + t(AREAS[m.area].name) + '</small><h2 class="' + (t(m.name).length > 12 ? 'long' : '') + '">' + t(m.name) + '</h2>' + this.goals(m, p.starsOf(i)) + '<div class="row">' + btn('map', 'back', 'Kembali') + '<button class="big" data-act="mission" data-of="' + i + '">' + t('Gas!') + '</button></div></div>');
  }

  ride(sim, set, m) {
    const goal = m && GOALS[m.goal.type](m.goal.n);
    this.show('ride ' + (set.left ? 'left' : ''), '<div class="bar"><div class="side">' + btn('pause', 'pause', 'Jeda') + '<div class="lives"></div><div class="chip purse">' + ICONS.coin + '<b></b><u><s></s></u></div></div><div class="mid"><div class="score">0</div><div class="combo"><b></b><u><s></s></u></div>' + (m ? '' : '<div class="record"><b></b></div>') + '</div><div class="side r">' + btn('view', 'camera', 'Ganti kamera') + (m ? '<div class="chip t">' + ICONS.clock + '<b></b></div><div class="chip g">' + ICONS[goal[0]] + '<b></b></div>' : '<div class="chip d">' + ICONS.finish + '<b></b></div>') + '</div></div>' +
      (m ? '<div class="route"><s></s><i>' + ICONS.helmet + '</i><em>' + ICONS.finish + '</em></div>' : '') +
      '<div class="signs"></div><div class="pops"></div><div class="talk"></div><div class="coach"></div><div class="speed"><b>0</b><small>' + t('km/j') + '</small></div>' +
      '<div class="pads"><div class="pad horn" data-hold="horn" role="button" aria-label="' + t('Klakson') + '" data-say="' + t('Klakson!') + '"><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle class="fill" cx="50" cy="50" r="45" pathLength="100"/></svg>' + ICONS.horn + '</div><div class="pad brake" data-hold="brake" role="button" aria-label="' + t('Rem') + '" data-say="' + t('Tahan rem') + '">' + ICONS.brake + '<span>' + t('REM') + '</span></div></div><div class="edge"></div>');
    const q = (s) => this.q(s);
    this.refs = { score: q('.score'), combo: q('.combo'), comboN: q('.combo b'), comboT: q('.combo s'), rec: q('.record'), recN: q('.record b'), lives: q('.lives'), purse: q('.purse'), purseN: q('.purse b'), purseS: q('.purse s'), t: q('.chip.t b'), tc: q('.chip.t'), g: q('.chip.g b'), gc: q('.chip.g'), d: q('.chip.d b'), route: q('.route s'), dot: q('.route i'), speed: q('.speed b'), horn: q('.pad.horn'), ring: q('.ring .fill'), pops: q('.pops'), signs: q('.signs'), talk: q('.talk'), coach: q('.coach'), edge: q('.edge') };
    this.was = {};
  }

  set(key, value, fn) { if (this.was[key] !== value) { this.was[key] = value; fn(value); } }

  tick(sim, m, p) {
    const r = this.refs;
    if (!r) return;
    this.set('score', Math.round(sim.points / 5) * 5, (v) => { r.score.textContent = number(v); });
    this.set('lives', sim.chances, (v) => { const n = Math.max(sim.full ||= v, v); r.lives.innerHTML = Array.from({ length: n }, (_, i) => '<i class="' + (i < v ? 'on' : '') + '">' + ICONS.helmet + '</i>').join(''); });
    // The purse fills towards the next thing in the garage.
    this.set('purse', p.data.cash, (v) => { const w = p.wish; r.purseN.textContent = number(v); r.purseS.style.transform = 'scaleX(' + (w ? Math.min(1, v / w.cost) : 1).toFixed(3) + ')'; r.purse.classList.toggle('full', !!w && v >= w.cost); });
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
    } else {
      this.set('d', Math.floor(sim.s / 10), (v) => { r.d.textContent = v < 100 ? v * 10 + ' m' : km(v * 10); });
      // The record to chase, right under the score: the target on the way up, the breakthrough once past it.
      const best = p.data.best;
      this.set('record', best ? (sim.points > best ? 'beat' : String(best)) : '', (v) => {
        r.rec.classList.toggle('on', !!v);
        r.rec.classList.toggle('beat', v === 'beat');
        r.recN.textContent = v === 'beat' ? t('Rekor baru!') : v ? t('Terbaik') + ' ' + number(best) : '';
      });
    }
  }

  pop(text, gain, x, y, cls = '') {
    const p = this.refs?.pops;
    if (!p) return;
    while (p.children.length > 3) p.firstChild.remove();
    const e = document.createElement('div');
    e.className = 'pop ' + cls;
    e.style.left = Math.max(180, Math.min(540, x)) + 'px'; e.style.top = Math.max(380, Math.min(980, y)) + 'px';
    e.innerHTML = '<b>' + t(text) + '</b>' + (gain ? '<i>+' + number(gain) + '</i>' : '');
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
    const box = this.refs?.talk;
    if (!box) return;
    box.innerHTML = '<div style="left:' + Math.max(190, Math.min(530, x)) + 'px;top:' + Math.max(330, Math.min(760, y)) + 'px">' + t(text) + '</div>';
  }

  coach(kind) {
    const c = this.refs?.coach;
    if (!c || this.coaching === kind) return;
    this.coaching = kind;
    c.innerHTML = kind === 'geser' ? '<div class="swipe">' + ICONS.hand + '<b>' + t('Geser') + '</b></div>' : '';
    this.root.classList.toggle('teach-brake', kind === 'rem'); this.root.classList.toggle('teach-horn', kind === 'klakson');
  }

  count(n) { const c = document.createElement('div'); c.className = 'count'; c.textContent = n; this.q('.count')?.remove(); this.root.append(c); }

  pause(m) {
    const d = document.createElement('div');
    d.className = 'over'; d.innerHTML = '<div class="shade"></div><div class="card"><h2>' + t('Rehat') + '</h2><button class="big" data-act="resume">' + t('Teruskan') + '</button><div class="row">' + btn('again', 'retry', 'Ulang') + btn('settings', 'gear', 'Setelan') + btn('home', 'home', 'Pulang') + '</div>' + '</div>';
    this.root.append(d);
  }

  result(r) {
    const head = r.day ? t('Hari') + ' ' + r.day + ' ' + t('selesai') + '!' : r.won ? t('Sampai!') : r.why === 'orang' ? t('Dahulukan pejalan kaki') : t('Jatuh!');
    this.show('result', '<div class="shade"></div><div class="card ' + (r.won ? 'won' : '') + '"><h2 class="' + (head.length > 12 ? 'long' : '') + '">' + head + '</h2>' +
      (r.m ? (r.won ? (r.days ? this.days(r) : '<div class="row3">' + [1, 2, 4].map((b, i) => '<i class="' + (r.mask & b ? 'on' : '') + '" style="animation-delay:' + (0.25 + i * 0.22) + 's">' + ICONS.star + '</i>').join('') + '</div>') + this.goals(r.m, r.mask) : '<div class="track"><s style="width:' + Math.round(r.part * 100) + '%"></s><em>' + ICONS.finish + '</em></div>') : '<div class="huge">' + number(r.points) + '</div><p class="beat">' + (r.record ? t('Rekor baru!') : t('Terbaik') + ' ' + number(r.best) + (r.gap ? '<small>' + (speaks() === 'en' ? number(r.gap) + ' to go' : 'kurang ' + number(r.gap)) + '</small>' : '')) + '</p>') +
      '<div class="facts"><span>' + ICONS.selip + r.selips + '</span><span>' + ICONS.combo + r.combo + '</span><span>' + (r.m ? ICONS.clock + clock(r.t) : ICONS.finish + km(r.far)) + '</span></div>' +
      '<div class="earn">+' + rupiah(r.cash) + (r.errand ? '<i>' + ICONS.check + t('Misi harian') + ' +' + number(r.errand) + '</i>' : '') + '</div>' +
      '<button class="big' + (r.day && r.nextOpen ? ' with' : '') + '" data-act="' + (r.won && r.nextOpen ? 'next' : 'again') + '">' + (r.won && r.nextOpen ? (r.day ? '<b>' + t('Lanjut') + '</b><small>' + t('Hari') + ' ' + (r.day + 1) + ' · ' + r.up + '</small>' : t('Lanjut')) : t('Lagi!')) + '</button>' +
      '<div class="row">' + (r.won && r.nextOpen ? btn('again', 'retry', 'Ulang') : '') + btn('home', 'home', 'Pulang') + (r.won && r.nextOpen ? '' : btn('garage', 'bike', 'Garasi')) + (r.m ? btn('map', 'map', 'Antaran') : btn('board', 'trophy', 'Papan skor')) + btn('share', 'share', 'Bagikan') + '</div>' + this.photo(r) + '</div>');
    this.paste(r);
  }

  // The whole day at the end of it: its six errands with the stars each one earned.
  days(r) {
    return '<div class="days">' + r.days.map((d) => '<span class="dt" style="--a:' + d.a + ';--b:' + d.b + '"><b>' + d.n + '</b>' + stars(d.s) + '</span>').join('') + '</div>' +
      '<p class="daytotal">' + ICONS.star.replace('<svg', '<svg class="gold"') + '<b>' + r.dayStars + '</b>/' + r.days.length * 3 + '</p>';
  }

  // The ride's best moment, as a print that can be sent on.
  photo(r) { return r.shot ? '<button class="photo" data-act="share" aria-label="' + t('Bagikan') + '"><span></span><i>' + ICONS.share + '</i></button>' : ''; }
  paste(r) { if (r.shot) this.q('.photo span').append(r.shot); }

  // What comes next, on top of the road, going on by itself.
  wish(w, cash) {
    if (!w) return '';
    const can = cash >= w.cost;
    return '<div class="wish">' + (w.ink ? '<i style="background:' + w.ink + '"></i>' : ICONS.bike) + '<span><b>' + t({ bike: 'Motor', paint: 'Cat', helmet: 'Helm', shirt: 'Batik' }[w.tab]) + ' · ' + t(w.name) + '</b><u><s style="width:' + Math.min(100, (cash / w.cost) * 100) + '%"></s></u></span>' + (can ? '<button data-act="grab">' + rupiah(w.cost) + '</button>' : '<em>' + number(cash) + '/' + number(w.cost) + '</em>') + '</div>';
  }

  flow(r) {
    this.show('ride flow ' + (r.won ? 'won' : ''), '<div class="card"><h2 class="' + (r.why === 'orang' && !r.won ? 'long' : '') + '">' + (r.won ? t('Sampai!') : r.why === 'orang' ? t('Dahulukan pejalan kaki') : t('Jatuh!')) + '</h2>' +
      (r.won ? '<div class="row3">' + [1, 2, 4].map((b, i) => '<i class="' + (r.mask & b ? 'on' : '') + '" style="animation-delay:' + (0.1 + i * 0.16) + 's">' + ICONS.star + '</i>').join('') + '</div>' + this.goals(r.m, r.mask) : '<div class="track"><s style="width:' + Math.round(r.part * 100) + '%"></s><em>' + ICONS.finish + '</em></div>') +
      '<div class="earn">+' + rupiah(r.cash) + (r.errand ? '<i>' + ICONS.check + t('Misi harian') + ' +' + number(r.errand) + '</i>' : '') + '</div>' + this.wish(r.wish, r.purse) +
      '<button class="big on" data-act="' + (r.won ? 'next' : 'again') + '"><s></s><b>' + (r.won ? t('Lanjut') : t('Lagi!')) + '</b>' + (r.won ? '<small>' + r.up + '</small>' : '') + '</button>' +
      '<div class="row">' + btn('home', 'home', 'Pulang') + (r.won ? btn('again', 'retry', 'Ulang') : '') + btn('map', 'map', 'Antaran') + btn('garage', 'bike', 'Garasi') + '</div>' + this.photo(r) + '</div>');
    // The card rolls on by itself; a tap anywhere on the screen takes it at once.
    this.root.dataset.act = r.won ? 'next' : 'again';
    this.paste(r);
  }
  flowing(k) { const s = this.q('.big.on s'); if (s) s.style.transform = 'scaleX(' + Math.max(0, Math.min(1, k)).toFixed(3) + ')'; }

  garage(p, tab, pick) {
    const items = SHOP[tab];
    const { own, wear, cash } = p.data;
    const [name, price] = items[pick];
    const has = own[tab].includes(pick);
    const tabs = [['bike', 'bike', t('Motor')], ['paint', 'paint', t('Cat')], ['helmet', 'helmet', t('Helm')], ['shirt', 'shirt', t('Batik')]];
    this.show('garage', '<header>' + btn('home', 'back', 'Kembali') + '<div class="cash still">' + rupiah(cash) + '</div></header><div class="spin" data-spin></div><div class="bench"><nav>' + tabs.map(([k, ic, l]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="tab" data-of="' + k + '">' + ICONS[ic] + '<b>' + l + '</b></button>').join('') + '</nav><div class="shelf">' +
      Object.entries(items).map(([k, [n, cost, ink]]) => '<button class="' + (k === pick ? 'on ' : '') + (own[tab].includes(k) ? 'mine' : '') + '" data-act="pick" data-of="' + k + '">' + (ink ? '<i style="background:' + ink + '"></i>' : ICONS.bike) + '<b>' + t(n) + '</b><small>' + (wear[tab] === k ? ICONS.check : own[tab].includes(k) ? '&nbsp;' : number(cost)) + '</small></button>').join('') + '</div>' +
      '<button class="big" data-act="' + (has ? 'wear' : 'buy') + '" data-of="' + pick + '" ' + ((!has && cash < price) || wear[tab] === pick ? 'disabled' : '') + '>' + (wear[tab] === pick ? t('Dipakai') : has ? t('Pakai') : rupiah(price)) + '</button></div>');
    void name;
  }

  settings(set, from) {
    const flip = (k, label) => '<button class="line" data-act="flip" data-of="' + k + '" role="switch" aria-checked="' + !!set[k] + '"><span>' + t(label) + '</span><i class="switch ' + (set[k] ? 'on' : '') + '"></i></button>';
    const pick = (k, label, list) => '<div class="line ' + (list.length > 3 ? 'tall' : '') + '"><span>' + t(label) + '</span><div class="seg">' + list.map(([v, l]) => '<button data-act="set" data-of="' + k + ':' + v + '" class="' + (String(k === 'lang' ? speaks() : set[k]) === String(v) ? 'on' : '') + '">' + t(l) + '</button>').join('') + '</div></div>';
    const old = this.q('.lines')?.scrollTop || 0;
    this.show('settings', '<div class="shade"></div><div class="card"><header>' + btn('close', 'back', 'Kembali', 'round', 'data-of="' + from + '"') + '<h2>' + t('Setelan') + '</h2></header><div class="lines"><div class="line slide"><span>' + t('Kepekaan geser') + '</span><input type="range" min="0" max="4" step="1" value="' + set.feel + '" data-slide="feel" aria-label="' + t('Kepekaan geser') + '"></div>' +
      pick('lang', 'Bahasa', [['id', 'Indonesia'], ['en', 'English']]) + pick('left', 'Tombol', [['true', 'Kiri'], ['false', 'Kanan']]) + pick('view', 'Kamera', [['belakang', 'Belakang'], ['setang', 'Setang'], ['atas', 'Atas'], ['sinema', 'Sinema']]) + flip('easy', 'Mode santai') + flip('calm', 'Kurangi guncangan') + flip('sound', 'Suara') + flip('music', 'Musik') + flip('buzz', 'Getar') + pick('gfx', 'Grafis', [['auto', 'Otomatis'], ['0', 'Hemat'], ['2', 'Bagus']]) + '</div></div>');
    if (this.q('.lines')) this.q('.lines').scrollTop = old;
  }

  board(list, rank) {
    this.show('board', '<div class="shade"></div><div class="card"><header>' + btn('home', 'back', 'Kembali') + '<h2>' + t('Papan Skor') + '</h2></header><div class="lines">' + (list ? list.length ? list.map((e, i) => '<div class="who ' + (rank === i + 1 ? 'me' : '') + '"><em>' + (i + 1) + '</em><span></span><b>' + number(e.score) + '</b></div>').join('') : '<p>' + t('Belum ada skor') + '</p>' : '<p>…</p>') + '</div><button class="big" data-act="endless">' + t('Bebas') + '</button></div>');
    if (list) this.root.querySelectorAll('.who span').forEach((s, i) => { s.textContent = list[i].username || t('Pemain'); });
  }
}
void ORDER;
