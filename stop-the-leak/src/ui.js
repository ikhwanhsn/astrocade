// DOM overlays: HUD, title, pause, result, leaderboard, toolbox.
import { say, fmt } from './words.js';
import { TOOLS, vesselLabel } from './data.js';

export class UI {
  constructor(root, onAction) {
    this.root = root;
    this.onAction = onAction;
    this.lastFire = 0;
    this.root.innerHTML = `
      <div id="hud" class="off">
        <div class="hudl">
          <div id="hearts"></div>
          <div id="vpill"><b id="vname"></b><span id="pips"></span></div>
        </div>
        <div id="scorebox"><b id="score">0</b><i>L</i></div>
        <div class="hudr">
          <button class="ib" data-act="sound">\u266A</button>
          <button class="ib" data-act="pause">\u275A\u275A</button>
        </div>
      </div>
      <div id="title" class="screen off"></div>
      <div id="pause" class="screen off"></div>
      <div id="over" class="screen off"></div>
      <div id="board" class="screen off"></div>
      <div id="tools" class="screen off"></div>
    `;
    const find = (ev) => {
      let el = ev.target;
      while (el && el !== this.root && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
      return el && el !== this.root ? el : null;
    };
    // Buttons answer on pointerdown so a tap right after a drag is never swallowed.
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
  }

  el(id) { return document.getElementById(id); }
  show(name, on) { const e = this.el(name); if (e) e.classList.toggle('off', !on); }

  hud(state) {
    this.show('hud', state.on);
    if (!state.on) return;
    const hs = this.el('hearts');
    let h = '';
    for (let i = 0; i < state.maxHearts; i++) h += `<span class="heart ${i < state.hearts ? '' : 'gone'}">\u2665</span>`;
    if (hs.innerHTML !== h) hs.innerHTML = h;
    const sc = this.el('score');
    const s = fmt(state.score);
    if (sc.textContent !== s) sc.textContent = s;
    const vn = this.el('vname');
    if (vn.textContent !== state.vesselName) vn.textContent = state.vesselName;
    let pips = '';
    for (let i = 0; i < state.total; i++) pips += `<i class="${i < state.done ? 'on' : ''}"></i>`;
    const pp = this.el('pips');
    if (pp.innerHTML !== pips) pp.innerHTML = pips;
  }

  setSound(on) {
    const b = this.root.querySelector('[data-act="sound"]');
    if (b) b.innerHTML = on ? '\u266A' : '\u266A\u0338';
    if (b) b.classList.toggle('muted', !on);
  }

  title(s) {
    const t = this.el('title');
    t.innerHTML = `
      <div class="twrap">
        <h1 class="logo"><span>${say('title1')}</span><b>${say('title2')}</b></h1>
        <div class="bestchip">${say('best')} <b>${fmt(s.best)}</b> L</div>
        <div class="tspace"></div>
        <button class="btn big" data-act="play">${say('play')}</button>
        <div class="trow gap">
          <button class="btn half" data-act="board">\u{1F3C6} ${say('board')}</button>
          <button class="btn half" data-act="tools">\u{1F9F0} ${say('tools')}</button>
        </div>
        <div class="daily">${say('leakOfDay')}: <b>${s.dailyName}</b> <em>${say('times2')}</em></div>
        <div class="startat">${say('startFrom')}: <b>${s.startName}</b></div>
      </div>`;
    this.show('title', true);
  }

  pause(s) {
    this.el('pause').innerHTML = `
      <div class="card">
        <h2>${say('pause')}</h2>
        <button class="btn big" data-act="resume">${say('resume')}</button>
        <button class="btn half wide" data-act="restart">${say('restart')}</button>
        <button class="btn half wide" data-act="menu">${say('quit')}</button>
      </div>`;
    this.show('pause', true);
  }

  over(r) {
    this.el('over').innerHTML = `
      <div class="card">
        <h2 class="flood">${say('flooded')}</h2>
        <div class="bigscore"><b>${fmt(r.score)}</b><i>L</i></div>
        <div class="sub">${say('litSaved')}${r.newBest ? ' \u2605' : ''}</div>
        <div class="row2">
          <div><small>${say('reached')}</small><b>${r.vesselName}</b></div>
          <div><small>${say('best')}</small><b>${fmt(r.best)}</b></div>
        </div>
        <div class="nextline">${say('next')}: <b>${r.startName}</b></div>
        <button class="btn big" data-act="play">${say('playAgain')}</button>
        <div class="trow gap">
          <button class="btn half" data-act="share">${say('share')}</button>
          <button class="btn half" data-act="board">\u{1F3C6} ${say('board')}</button>
        </div>
      </div>`;
    this.show('over', true);
  }

  board(entries, myRank) {
    let rows = '';
    if (!entries || !entries.length) rows = `<div class="empty">${say('boardEmpty')}</div>`;
    else {
      entries.forEach((e, i) => {
        rows += `<div class="brow ${e.you ? 'you' : ''}"><span class="rk">${i + 1}</span><span class="nm">${e.name}</span><span class="sc">${fmt(e.score)} L</span></div>`;
      });
    }
    this.el('board').innerHTML = `
      <div class="card">
        <h2>\u{1F3C6} ${say('board')}</h2>
        <div class="blist">${rows}</div>
        ${myRank ? `<div class="myrank">${say('rank')}: #${myRank}</div>` : ''}
        <button class="btn half wide" data-act="closeboard">${say('close')}</button>
      </div>`;
    this.show('board', true);
  }

  tools(save) {
    let rows = '';
    for (const t of TOOLS) {
      const got = save.furthest >= t.at;
      const name = say('toolName')[t.key] || t.en;
      rows += `<div class="trow2 ${got ? '' : 'locked'}">
        <span class="ticon">${got ? '\u2713' : '\u{1F512}'}</span>
        <span class="tname">${name}<small>${got ? say('toolHow')[t.key] : say('at') + ' ' + vesselLabel(t.at, document.documentElement.lang === 'id' ? 'id' : 'en')}</small></span>
      </div>`;
    }
    this.el('tools').innerHTML = `
      <div class="card">
        <h2>\u{1F9F0} ${say('tools')}</h2>
        <div class="tlist">${rows}</div>
        <button class="btn half wide" data-act="closetools">${say('close')}</button>
      </div>`;
    this.show('tools', true);
  }
}
