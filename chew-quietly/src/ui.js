// DOM overlays: title, HUD, upgrade cards, pause, result, leaderboard, looks. Canvas draws the world.
import { say, sayPair, fill, getLang } from './words.js';
import { LOOKS, UPGRADES, snackLabel, placeLabel } from './data.js';

const ICON = { jaw: '\u00BB', clock: '\u25D4', shoe: '\u2713', heart: '\u2665', bonus: '\u2605' };

export class UI {
  constructor(root, onAction) {
    this.root = root;
    this.onAction = onAction;
    this.last = {};
    this.root.innerHTML = `
      <div id="hud" class="off">
        <div id="hearts"></div>
        <div id="scorebox"><b id="score">0</b></div>
        <div id="hudbtns">
          <button id="btnSound" class="ib" data-act="sound" aria-label="sound">\u266A</button>
          <button id="btnPause" class="ib" data-act="pause" aria-label="pause">\u275A\u275A</button>
        </div>
        <div id="snackpill"><span id="snackname"></span><span id="snackpips"></span></div>
        <div id="hint" class="off"></div>
      </div>
      <div id="title" class="screen off"></div>
      <div id="pick" class="screen off"></div>
      <div id="pause" class="screen off"></div>
      <div id="over" class="screen off"></div>
      <div id="board" class="screen off"></div>
      <div id="looks" class="screen off"></div>
    `;
    // Buttons answer on pointerdown: a tap right after a touch drag is swallowed by the browser's click synthesis,
    // and this also makes every button feel instant. A click that follows is ignored.
    this.lastFire = 0;
    const find = (ev) => {
      let el = ev.target;
      while (el && el !== this.root && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
      return el && el !== this.root ? el : null;
    };
    this.root.addEventListener('pointerdown', (ev) => {
      const el = find(ev);
      if (!el || el.disabled) return;
      this.lastFire = performance.now();
      this.onAction(el.getAttribute('data-act'), el);
    });
    this.root.addEventListener('click', (ev) => {
      if (performance.now() - this.lastFire < 700) return;
      const el = find(ev);
      if (!el || el.disabled) return;
      this.onAction(el.getAttribute('data-act'), el);
    });
    this.el = (id) => document.getElementById(id);
  }

  show(name, on) { const e = this.el(name); if (e) e.classList.toggle('off', !on); }

  // ---------- title --------------------------------------------------------
  drawTitle(s) {
    const t = sayPair('title');
    this.el('title').innerHTML = `
      <div class="twrap">
        <h1 class="logo out"><span class="l1">${t[0]}</span><span class="l2">${t[1]}</span></h1>
        <div class="bestline">${say('best')} <b>${s.best}</b>${s.bestSnack ? ' \u00B7 ' + say('bestSnack', s.bestSnack) : ''}</div>
        <div class="tbtns">
          <button class="btn round" data-act="looks" aria-label="looks">\u263A</button>
          <button class="btn big" data-act="play">${say('play')}</button>
          <button class="btn round" data-act="board" aria-label="top">\u2605</button>
        </div>
        <div class="hintline">${say('hintIdle')}</div>
      </div>`;
  }

  // ---------- HUD ----------------------------------------------------------
  hud(s) {
    const key = s.hearts + '/' + s.maxHearts + '|' + s.score + '|' + s.snackIndex + '|' + s.bitesLeft + '|' + s.double + '|' + getLang();
    if (key === this.last.hud) return;
    this.last.hud = key;
    let h = '';
    for (let i = 0; i < s.maxHearts; i++) h += '<span class="heart' + (i < s.hearts ? '' : ' gone') + '">\u2665</span>';
    this.el('hearts').innerHTML = h;
    this.el('score').textContent = s.score;
    const name = snackLabel(s.snackIndex, getLang());
    this.el('snackname').innerHTML = (s.double ? '<i class="x2">x2</i> ' : '') + (s.snackIndex >= 24 ? '<i class="lap">' + say('lap', Math.floor(s.snackIndex / 24) + 1) + '</i> ' : '') + name;
    let p = '';
    const n = Math.min(s.bitesTotal, 14);
    for (let i = 0; i < n; i++) p += '<i class="' + (i < s.bitesLeft ? 'on' : 'off') + '"></i>';
    this.el('snackpips').innerHTML = s.bitesTotal > 14 ? '<em>' + s.bitesLeft + '</em>' : p;
  }
  hint(text) {
    const e = this.el('hint');
    if (this.last.hint === text) return; this.last.hint = text;
    if (!text) { e.classList.add('off'); return; }
    e.classList.remove('off'); e.innerHTML = text;
  }
  soundIcon(on) { const b = this.el('btnSound'); if (!b) return; b.textContent = on ? '\u266A' : '\u2715'; b.classList.toggle('mute', !on); }

  // ---------- upgrade pick -------------------------------------------------
  drawPick(choices, nextName, nextNum) {
    const cards = choices.map((u) => {
      const pair = (arr) => arr[getLang() === 'id' ? 1 : 0];
      return `<button class="card" data-act="pick" data-id="${u.id}">
        <span class="cic c-${u.id}">${ICON[u.icon] || '\u2605'}</span>
        <b>${pair(u.name)}</b><i>${pair(u.desc)}</i></button>`;
    }).join('');
    this.el('pick').innerHTML = `<div class="pickwrap"><div class="ptitle out">${say('choose')}</div>
      <div class="cards">${cards}</div>
      <div class="nextline">${say('next', nextName)} \u00B7 ${say('snackN', nextNum)}</div></div>`;
  }
  popPick(which) {
    const card = this.el('pick').querySelectorAll('.card')[which];
    if (card) card.classList.add('chosen');
  }

  // ---------- result -------------------------------------------------------
  drawOver(s) {
    const t = say('detention');
    this.el('over').innerHTML = `<div class="owrap">
      <div class="otitle out">${t}</div>
      <div class="caughtby">${say('over', s.by)}</div>
      <div class="oscore">${s.score}<small>${say('score')}</small></div>
      ${s.newBest ? `<div class="newbest out">${say('newBest')}</div>` : `<div class="bestline">${say('best')} <b>${s.best}</b></div>`}
      <div class="osnack">${s.snacksDone > 0 ? say('bestSnack', s.bestSnackName) + ' \u00B7 ' + s.snacksDone + '\u00D7' : ''}</div>
      <div class="obtns">
        <button class="btn big" data-act="again">${say('again')}</button>
        <button class="btn half" data-act="share">${say('share')}</button>
        <button class="btn half" data-act="board">${say('board')}</button>
        <button class="btn small" data-act="menu">${say('menu')}</button>
      </div>
      <div class="rankline">${s.rank ? '#' + s.rank : ''}</div>
    </div>`;
  }
  rank(r) { const el = document.querySelector('#over .rankline'); if (el && r) el.textContent = '#' + r; }

  // ---------- pause --------------------------------------------------------
  drawPause(set) {
    this.el('pause').innerHTML = `<div class="pwrap">
      <div class="ptitle out">${say('pause')}</div>
      <button class="btn big" data-act="resume">${say('resume')}</button>
      <div class="toggles">
        <button class="tg ${set.sound ? 'on' : ''}" data-act="sound">${say('sound')}</button>
        <button class="tg ${set.buzz ? 'on' : ''}" data-act="buzz">${say('buzz')}</button>
      </div>
      <button class="btn small" data-act="menu">${say('menu')}</button>
    </div>`;
  }

  // ---------- leaderboard --------------------------------------------------
  drawBoard(entries, myScore) {
    const rows = (entries && entries.length) ? entries.map((e, i) => `<li><span>${i + 1}</span><b>${esc(e.username)}</b><em>${e.score}</em></li>`).join('') : `<li class="empty">${say('none')}</li>`;
    this.el('board').innerHTML = `<div class="bwrap">
      <div class="ptitle out">${say('board')}</div>
      <ol class="blist">${rows}</ol>
      <button class="btn small" data-act="closeBoard">${say('back')}</button></div>`;
  }

  // ---------- looks --------------------------------------------------------
  drawLooks(unlocked, current, bestSnacks) {
    const cards = LOOKS.map((l, i) => {
      const ok = unlocked.indexOf(l.id) >= 0;
      return `<button class="lcard ${ok ? '' : 'lock'} ${l.id === current ? 'cur' : ''}" data-act="look" data-id="${l.id}" ${ok ? '' : 'disabled'}>
        <span class="lsw" style="background:${l.color}"></span>
        <b>${l.name[getLang() === 'id' ? 1 : 0]}</b>
        <i>${ok ? (l.id === current ? '\u2713' : '') : fill(say('locked'), l.unlock)}</i></button>`;
    }).join('');
    this.el('looks').innerHTML = `<div class="lwrap">
      <div class="ptitle out">${say('looks')}</div>
      <div class="lgrid">${cards}</div>
      <button class="btn small" data-act="closeLooks">${say('back')}</button></div>`;
  }
}

function esc(s) { return String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }
