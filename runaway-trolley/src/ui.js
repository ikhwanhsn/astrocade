// The DOM layer: score, shopping list, wobble bar, popups and every panel.
import { say, storeName, itemName, comma, UPGRADES, upgName, upgDesc, lang } from './words.js';
import { ITEMS, drawItem } from './items.js';
import { TROLLEYS, drawTrolley } from './trolleys.js';
import { drawUpIcon } from './icons.js';

const ICON_PAUSE = '<svg viewBox="0 0 48 48"><rect x="11" y="9" width="10" height="30" rx="4" fill="#fff"/><rect x="27" y="9" width="10" height="30" rx="4" fill="#fff"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 48 48"><path d="M14 9 L38 24 L14 39 Z" fill="#fff"/></svg>';
const ICON_BACK = '<svg viewBox="0 0 48 48"><path d="M29 9 L13 24 L29 39" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_SHARE = '<svg viewBox="0 0 48 48"><path d="M24 30 V7 M14 16 L24 6 L34 16" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 24 V39 H38 V24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_STORES = '<svg viewBox="0 0 48 48"><path d="M8 20 L12 8 H36 L40 20 Z" fill="#fff"/><rect x="11" y="20" width="26" height="20" rx="3" fill="#fff"/><rect x="19" y="27" width="10" height="13" fill="#ff8a4c"/></svg>';
const ICON_CART = '<svg viewBox="0 0 48 48"><path d="M8 10 H14 L19 30 H36 L40 16 H16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="21" cy="38" r="4" fill="#fff"/><circle cx="34" cy="38" r="4" fill="#fff"/></svg>';
const ICON_TROPHY = '<svg viewBox="0 0 48 48"><path d="M14 8 H34 V20 C34 28 28 32 24 32 C20 32 14 28 14 20 Z" fill="#fff"/><rect x="21" y="32" width="6" height="7" fill="#fff"/><rect x="15" y="39" width="18" height="4" rx="2" fill="#fff"/><path d="M14 12 H8 V18 C8 22 11 24 14 24 M34 12 H40 V18 C40 22 37 24 34 24" stroke="#fff" stroke-width="4" fill="none"/></svg>';
const ICON_GEAR = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="7" fill="#fff"/><path d="M24 5 V12 M24 36 V43 M5 24 H12 M36 24 H43 M11 11 L16 16 M32 32 L37 37 M37 11 L32 16 M16 32 L11 37" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>';
const ICON_CAL = '<svg viewBox="0 0 48 48"><rect x="8" y="11" width="32" height="30" rx="5" fill="#fff"/><rect x="8" y="11" width="32" height="10" rx="5" fill="#ff5a6a"/><text x="24" y="36" text-anchor="middle" font-size="17" font-weight="900" fill="#2a1a30" font-family="Arial">' + new Date().getDate() + '</text></svg>';

export class UI {
  constructor(root, cb) {
    this.root = root; this.cb = cb;
    root.innerHTML = '<div id="hud"></div><div id="say"></div><div id="pops"></div><div id="tipbar"></div><div id="panel"></div>';
    this.hudEl = root.querySelector('#hud'); this.sayEl = root.querySelector('#say'); this.popsEl = root.querySelector('#pops');
    this.tipEl = root.querySelector('#tipbar'); this.panelEl = root.querySelector('#panel');
    this.sayT = 0; this.listEls = []; this.lastScore = -1; this.lastCombo = -1; this.lastLeft = -1;
    this.onClick = (e) => {
      const b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return; e.preventDefault(); e.stopPropagation();
      this.cb(b.getAttribute('data-act'), b.getAttribute('data-of'), b);
    };
    root.addEventListener('click', this.onClick);
    this.timers = [];
  }
  stop() { this.root.removeEventListener('click', this.onClick); for (const t of this.timers) clearTimeout(t); }

  // ---- helpers
  icon(kind, value, w, h) {
    const cv = document.createElement('canvas'); cv.width = (w || 56) * 2; cv.height = (h || 56) * 2; cv.style.width = (w || 56) + 'px'; cv.style.height = (h || 56) + 'px';
    const c = cv.getContext('2d'); c.scale(2, 2);
    const s = Math.min(w || 56, h || 56) / 2;
    if (kind === 'item') drawItem(c, value, s, s, s * 0.66);
    else if (kind === 'up') { c.translate(s, s); drawUpIcon(c, value, s * 0.92); }
    else if (kind === 'trolley') { const def = TROLLEYS.find((q) => q.id === value) || TROLLEYS[0]; c.translate(s, s); c.scale(s * 0.023, s * 0.023); c.rotate(-Math.PI / 2); drawTrolley(c, def, { steer: 0.4, vl: 0, sp: 300, t: 0.4, boost: false, tip: 0, cargo: [], wob: 0 }); }
    return cv;
  }
  clearHud() { this.hudEl.innerHTML = ''; this.listEls = []; this.lastScore = -1; this.lastLeft = -1; this.lastCombo = -1; }
  clearPanel() { this.panelEl.innerHTML = ''; this.panelEl.className = ''; }
  clearAll() { this.clearHud(); this.clearPanel(); this.tip(''); this.popsEl.innerHTML = ''; this.sayEl.innerHTML = ''; }

  // ---- the playing HUD
  hud(sim, n, left, total) {
    const def = sim.map.def;
    const name = storeName(def) + (this.lap > 1 ? ' ' + this.lap : '');
    this.hudEl.innerHTML =
      '<div class="hudtop">' +
      '<button class="rnd" data-act="pause" aria-label="pause">' + ICON_PAUSE + '</button>' +
      '<div class="tag"><small>' + say('storeWord') + ' ' + (sim.daily ? '★' : (n % 12) + 1) + '</small><b>' + name + '</b></div>' +
      '<div class="sc"><small>' + say('score') + '</small><b id="hSc">0</b></div>' +
      '</div>' +
      '<div class="list" id="hList"></div>' +
      '<div class="bars"><div class="bar wob"><u id="hWob"></u></div><div class="bar bst"><u id="hBst"></u></div></div>' +
      '<div class="combo" id="hCombo"></div>';
    this.listEls = [];
    const list = this.hudEl.querySelector('#hList');
    for (const it of sim.items) {
      const d = document.createElement('div'); d.className = 'chip' + (it.extra ? ' x' : '');
      const cv = this.icon('item', it.type, 46, 46); d.appendChild(cv);
      list.appendChild(d); this.listEls[it.i] = d;
    }
    this.hSc = this.hudEl.querySelector('#hSc'); this.hWob = this.hudEl.querySelector('#hWob'); this.hBst = this.hudEl.querySelector('#hBst'); this.hCombo = this.hudEl.querySelector('#hCombo');
    this.hudTick(sim, 0);
  }
  hudPick(i) { const d = this.listEls[i]; if (d) d.classList.add('got'); }
  hudTick(sim, score) {
    if (!this.hSc) return;
    const sc = Math.round(score);
    if (sc !== this.lastScore) { this.lastScore = sc; this.hSc.textContent = comma(sc); }
    const wp = Math.max(0, Math.min(1, sim.wobble / Math.max(1, sim.wobbleMax)));
    this.hWob.style.transform = 'scaleX(' + wp.toFixed(3) + ')';
    this.hWob.parentNode.classList.toggle('hot', wp > 0.6);
    const bp = sim.boostT > 0 ? 1 : sim.boost;
    this.hBst.style.transform = 'scaleX(' + Math.max(0, Math.min(1, bp)).toFixed(3) + ')';
    this.hBst.parentNode.classList.toggle('hot', sim.boostT > 0);
    if (sim.combo !== this.lastCombo) {
      this.lastCombo = sim.combo;
      if (sim.combo >= 2) { this.hCombo.innerHTML = '<span>x' + sim.combo + '</span>'; this.hCombo.classList.remove('on'); void this.hCombo.offsetWidth; this.hCombo.classList.add('on'); }
      else this.hCombo.innerHTML = '';
    }
  }

  // ---- little bits on top
  pop(html, x, y, cls) {
    const d = document.createElement('div'); d.className = 'pop ' + (cls || ''); d.innerHTML = '<div style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px">' + html + '</div>';
    this.popsEl.appendChild(d); const t = setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 900); this.timers.push(t);
  }
  say(html, ms, cls) {
    this.sayEl.innerHTML = '<div class="' + (cls || '') + '">' + html + '</div>';
    const t = setTimeout(() => { if (this.sayEl.firstChild && this.sayEl.firstChild.className === (cls || '')) this.sayEl.innerHTML = ''; }, ms || 1200); this.timers.push(t);
  }
  tip(text) { this.tipEl.innerHTML = text ? '<div class="hint"><span class="hand">☝</span> ' + text + '</div>' : ''; }
  flash() { const d = document.createElement('div'); d.className = 'flash'; this.popsEl.appendChild(d); const t = setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 480); this.timers.push(t); }

  // ---- overlays
  cleared(o) {
    const cards = o.offer.map((id) => {
      const u = UPGRADES.find((q) => q.id === id); const lv = o.up[id] || 0;
      let pips = ''; for (let i = 0; i < 3; i++) pips += '<b class="' + (i < lv ? 'on' : i === lv ? 'new' : '') + '"></b>';
      return '<button class="pick" data-act="pick" data-of="' + id + '"><i data-card="' + id + '"></i><span>' + upgName(u) + '</span><small>' + upgDesc(u) + '</small><em>' + pips + '</em></button>';
    }).join('');
    const stars = [0, 1, 2].map((i) => '<span class="st ' + (i < o.stars ? '' : 'no') + '">★</span>').join('');
    this.panelEl.className = 'on';
    this.panelEl.innerHTML =
      '<div class="veil"></div><div class="panel win">' +
      '<h1>' + say('cleared') + '</h1>' +
      '<div class="starline">' + stars + '</div>' +
      '<div class="gain">+' + comma(o.score) + '</div>' +
      '<div class="subline">' + (o.fast ? say('clean2') : '') + (o.clean ? (o.fast ? ' · ' : '') + say('clean3') : '') + '</div>' +
      (o.offer.length ? '<h3>' + say('upgrade') + '</h3><div class="picks">' + cards + '</div>' :
        '<button class="btn" data-act="next" style="margin-top:22px">' + say('next') + ' → ' + storeName(o.nextDef) + '</button>') +
      '</div>';
    for (const id of o.offer) { const slot = this.panelEl.querySelector('[data-card="' + id + '"]'); if (slot) slot.appendChild(this.icon('up', id, 86, 86)); }
  }
  tipped(o) {
    this.panelEl.className = 'on';
    this.panelEl.innerHTML =
      '<div class="veil"></div><div class="panel lose">' +
      '<h1>' + say('tipped') + '</h1>' +
      '<div class="crumple"><i id="pLoss"></i></div>' +
      '<small class="lbl">' + say('streak') + '</small><div class="gain">' + comma(o.streak) + '</div>' +
      '<div class="subline">' + (o.record ? '<b class="gold">' + say('newBest') + '</b>' : say('best') + ' ' + comma(o.best)) + '</div>' +
      '<div class="row"><button class="rnd" data-act="share" aria-label="share">' + ICON_SHARE + '</button><button class="rnd" data-act="home" aria-label="menu">' + ICON_STORES + '</button></div>' +
      '<button class="btn" data-act="again">' + say('retry') + '</button>' +
      '</div>';
    const cv = this.icon('trolley', o.pick, 150, 150); const slot = this.panelEl.querySelector('#pLoss'); if (slot) slot.appendChild(cv);
  }
  home(d) {
    this.panelEl.className = 'on home';
    this.panelEl.innerHTML =
      '<div class="homewrap"><div class="logo"><span>RUNAWAY</span><b>TROLLEY!</b></div>' +
      '<div class="hero" id="heroT"></div>' +
      '<div class="bestline">' + say('best') + ' <b>' + comma(d.best) + '</b> · ' + say('starsTotal') + ' <b>' + this.stars + '★</b></div>' +
      '<button class="btn big" data-act="play">' + say('play') + ' <small>· ' + storeName(this.def) + '</small></button>' +
      '<div class="dock">' +
      '<button class="round" data-act="daily" data-of="1">' + ICON_CAL + '<small>' + say('daily') + '</small></button>' +
      '<button class="round" data-act="stores">' + ICON_STORES + '<small>' + say('stores') + '</small></button>' +
      '<button class="round" data-act="trolleys">' + ICON_CART + '<small>' + say('trolleys') + '</small></button>' +
      '<button class="round" data-act="board">' + ICON_TROPHY + '<small>' + say('board') + '</small></button>' +
      '<button class="round" data-act="settings">' + ICON_GEAR + '<small>' + say('settings') + '</small></button>' +
      '</div></div>';
    const hero = this.panelEl.querySelector('#heroT'); if (hero) hero.appendChild(this.icon('trolley', d.pick, 240, 240));
  }
  pause(set, fromMenu) {
    const tg = (k, label) => '<button class="tog ' + (set[k] ? 'on' : '') + '" data-act="flip" data-of="' + k + '"><b>' + (set[k] ? 'ON' : 'OFF') + '</b><span>' + label + '</span></button>';
    this.panelEl.className = 'on';
    this.panelEl.innerHTML =
      '<div class="veil"></div><div class="panel pausep"><h1>' + say(fromMenu ? 'settings' : 'pause') + '</h1>' +
      (fromMenu ? '' : '<button class="btn" data-act="resume">' + say('resume') + '</button>') +
      '<div class="togs">' + tg('sound', say('sound')) + tg('music', say('music')) + tg('buzz', say('buzz')) + '</div>' +
      '<button class="btn low" data-act="' + (fromMenu ? 'back' : 'home') + '">' + (fromMenu ? say('back') : say('home')) + '</button></div>';
  }
  stores(maxStore, stars) {
    let rows = '';
    for (let i = 0; i < 12; i++) {
      const locked = i > maxStore;
      const st = stars[i] || 0;
      const starsHtml = [0, 1, 2].map((k) => '<span class="st ' + (k < st ? '' : 'no') + '">★</span>').join('');
      rows += '<button class="srow ' + (locked ? 'locked' : '') + '" ' + (locked ? 'disabled' : 'data-act="go" data-of="' + i + '"') + '><b>' + (i + 1) + '</b><span>' + this.defs[i].en + '</span><em>' + (locked ? say('locked') : starsHtml) + '</em></button>';
    }
    this.panelEl.className = 'on';
    this.panelEl.innerHTML = '<div class="veil"></div><div class="panel listp"><h1>' + say('stores') + '</h1><div class="srows">' + rows + '</div><button class="btn low" data-act="back">' + say('back') + '</button></div>';
  }
  trolleys(d, stars) {
    let cards = '';
    for (const tr of TROLLEYS) {
      const open = stars >= tr.need;
      const cur = d.pick === tr.id;
      cards += '<button class="tcard ' + (open ? '' : 'locked') + ' ' + (cur ? 'cur' : '') + '" ' + (open ? 'data-act="wear" data-of="' + tr.id + '"' : 'disabled') + '><i data-tr="' + tr.id + '"></i><span>' + (lang() === 'id' ? tr.idn : tr.en) + '</span><small>' + (cur ? say('current') : open ? say('wear') : say('unlock', { n: tr.need - stars })) + '</small></button>';
    }
    this.panelEl.className = 'on';
    this.panelEl.innerHTML = '<div class="veil"></div><div class="panel listp"><h1>' + say('trolleys') + '</h1><div class="tgrid">' + cards + '</div><button class="btn low" data-act="back">' + say('back') + '</button></div>';
    for (const tr of TROLLEYS) { const slot = this.panelEl.querySelector('[data-tr="' + tr.id + '"]'); if (slot) slot.appendChild(this.icon('trolley', tr.id, 92, 92)); }
  }
  board(entries, rank, mine) {
    let rows = '';
    const es = entries || [];
    if (!es.length) rows = '<p class="none">' + say('noScores') + '</p>';
    else rows = es.map((e, i) => '<p class="' + (e.username === 'You' ? 'me' : '') + '"><b>' + (i + 1) + '</b><i>' + String(e.username).replace(/</g, '&lt;') + '</i><span>' + comma(e.score) + '</span></p>').join('');
    this.panelEl.className = 'on';
    this.panelEl.innerHTML = '<div class="veil"></div><div class="panel listp"><h1>' + say('board') + '</h1><div class="listv">' + (entries ? rows : '<p class="none">…</p>') + '</div>' +
      (rank ? '<div class="yourrank">' + say('rank') + ' #' + rank + ' · ' + comma(mine) + '</div>' : '') +
      '<button class="btn low" data-act="back">' + say('back') + '</button></div>';
  }
  loading() { this.panelEl.className = ''; }
}
