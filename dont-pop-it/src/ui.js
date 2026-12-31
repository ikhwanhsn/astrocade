// The DOM side of the game: the HUD numbers, the flying "+points", the banners, and every panel.
import { say, comma, placeName, gumName } from './words.js';
import { metres } from './places.js';

export class UI {
  constructor(root, act) {
    this.root = root;
    this.act = act;
    root.innerHTML = `
      <div class="hud" id="hud">
        <div class="diam"><b id="dv">12</b><small id="du">cm</small></div>
        <div class="hearts" id="hearts"></div>
        <div class="place"><b id="pn"></b><div class="pips" id="pips"></div></div>
        <div class="score" id="sc">0</div>
        <button class="round pause" data-act="pause" aria-label="pause"><i></i><i></i></button>
      </div>
      <div class="mult" id="mult"></div>
      <div class="say" id="say"></div>
      <div class="pops" id="pops"></div>
      <div class="tip" id="tip"><div class="hand"><i></i></div><span id="tiptxt"></span></div>
      <div class="layer" id="layer"></div>
    `;
    this.hudEl = root.querySelector('#hud');
    this.dv = root.querySelector('#dv'); this.du = root.querySelector('#du');
    this.hearts = root.querySelector('#hearts'); this.pn = root.querySelector('#pn'); this.pips = root.querySelector('#pips');
    this.sc = root.querySelector('#sc'); this.mult = root.querySelector('#mult');
    this.sayEl = root.querySelector('#say'); this.pops = root.querySelector('#pops');
    this.tipEl = root.querySelector('#tip'); this.tipTxt = root.querySelector('#tiptxt');
    this.layer = root.querySelector('#layer');
    this.sayT = 0; this.lastSay = ''; this.lastD = ''; this.lastScore = -1; this.lastGoal = -1; this.lastPlace = '';
    this.lastHearts = -1; this.lastMult = -1;
    root.addEventListener('click', (e) => {
      let el = e.target;
      while (el && el !== root) { if (el.getAttribute && el.getAttribute('data-act')) { break; } el = el.parentNode; }
      if (el && el !== root && el.getAttribute) this.act(el.getAttribute('data-act'), el.getAttribute('data-of') || el.getAttribute('data-id') || '');
    });
    this.tipHide = 0;
  }

  showHud(on) { this.hudEl.style.display = on ? '' : 'none'; }
  showTip(on) { this.tipEl.className = 'tip' + (on ? ' on' : ''); }
  tip(text, cls) { if (this.tipTxt.textContent !== text) { this.tipTxt.textContent = text; } this.tipEl.className = 'tip on' + (cls ? ' ' + cls : ''); }

  hudInit(sim) {
    this.lastD = ''; this.lastScore = -1; this.lastGoal = -1; this.lastPlace = ''; this.lastHearts = -1; this.lastMult = -1;
    this.hearts.innerHTML = '<i></i><i></i><i></i>';
    this.pips.innerHTML = '';
    this.hudTick(sim);
  }
  hudTick(sim) {
    const m = metres(sim.metres);
    const d = m.v + '|' + m.u;
    if (d !== this.lastD) { this.lastD = d; this.dv.textContent = m.v; this.du.textContent = m.u; this.dv.className = ''; void this.dv.offsetWidth; this.dv.className = 'bump'; }
    const sc = comma(sim.score);
    if (sc !== this.lastScore) { this.lastScore = sc; this.sc.textContent = sc; }
    if (sim.goal !== this.lastGoal) {
      this.lastGoal = sim.goal; let h = '';
      for (let i = 0; i < sim.goal; i++) h += '<i></i>';
      this.pips.innerHTML = h; this.pipOn = -1;
    }
    if (sim.done !== this.pipOn) { this.pipOn = sim.done; const ks = this.pips.children; for (let i = 0; i < ks.length; i++) ks[i].className = i < sim.done ? 'on' : ''; }
    const nm = placeName(sim.def) + (sim.lap > 0 ? ' ' + say('lap', sim.lap + 1) : '');
    if (nm !== this.lastPlace) { this.lastPlace = nm; this.pn.textContent = nm; }
    if (sim.hearts !== this.lastHearts) { this.lastHearts = sim.hearts; const ks = this.hearts.children; for (let i = 0; i < ks.length; i++) ks[i].className = i < sim.hearts ? '' : 'off'; }
    if (sim.placeMult !== this.lastMult) { this.lastMult = sim.placeMult; this.mult.textContent = sim.placeMult > 1 ? '×' + sim.placeMult : ''; this.mult.className = 'mult' + (sim.placeMult > 1 ? ' on' : ''); }
  }

  say(text, ms, cls) {
    if (!text) { this.sayEl.className = 'say'; this.sayEl.textContent = ''; return; }
    this.sayEl.textContent = text;
    this.sayEl.className = 'say show ' + (cls || '');
    void this.sayEl.offsetWidth;
    this.sayEl.className = 'say dick ' + (cls || '');
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => { this.sayEl.className = 'say'; }, ms || 1000);
  }

  pop(text, x, y, cls) {
    const d = document.createElement('div');
    d.className = 'pop ' + (cls || '');
    d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    this.pops.appendChild(d);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
  }

  closePanel() { this.layer.innerHTML = ''; this.layer.className = 'layer'; }
  openPanel(html, cls) { this.layer.innerHTML = '<div class="veil"></div><div class="panel ' + (cls || '') + '">' + html + '</div>'; }

  result(r) {
    const m = metres(r.metres);
    this.showTip(false);
    this.openPanel(`
      <h2 class="out">${say('popped')}</h2>
      <div class="bigd out"><em>Ø</em> ${m.v}<small>${m.u}</small></div>
      <div class="row2">
        <div class="stat"><small>${say('score')}</small><b>${comma(r.score)}</b></div>
        <div class="stat"><small>${say('best')}</small><b>${comma(r.best)}</b></div>
      </div>
      ${r.record ? `<div class="newbest out">${say('newBest')}</div>` : ''}
      <div class="meta">${r.swallowed} ${r.swallowed === 1 ? say('thingOne') : say('thingMany')} · ${r.cleared} ${say('cleared')}</div>
      ${r.next ? `<div class="nextgum">${say('nextGum', gumName(r.next))} · ${say('needMore', r.next.need - r.cleared)}</div>` : ''}
      <button class="btn big" data-act="again">${say('again')}</button>
      <div class="row3">
        <button class="btn sm" data-act="share">${say('share')}</button>
        <button class="btn sm" data-act="gums">${say('gums')}</button>
        <button class="btn sm" data-act="board">${say('board')}</button>
      </div>
    `, 'res');
  }

  pause(set) {
    this.openPanel(`
      <h2 class="out">${say('paused')}</h2>
      <div class="togs">
        <button class="tog ${set.sound ? 'on' : ''}" data-act="flip" data-of="sound">${say('sound')}</button>
        <button class="tog ${set.music ? 'on' : ''}" data-act="flip" data-of="music">${say('music')}</button>
        <button class="tog ${set.buzz ? 'on' : ''}" data-act="flip" data-of="buzz">${say('buzz')}</button>
      </div>
      <button class="btn big" data-act="resume">${say('resume')}</button>
      <div class="row3"><button class="btn sm" data-act="home">${say('home')}</button></div>
    `, 'pause');
  }

  gums(data, list) {
    let h = '<h2 class="out">' + say('gums') + '</h2><div class="gums">';
    for (const g of list) {
      const own = data.gums.indexOf(g.id) >= 0;
      h += `<button class="gum ${own ? 'own' : 'lock'} ${data.pick === g.id ? 'pick' : ''}" data-act="${own ? 'wear' : 'no'}" data-of="${g.id}">
        <span class="bl" style="background:${g.rainbow ? 'conic-gradient(#ff5a5a,#ffb03a,#ffe14d,#5ee6a0,#4bb6ff,#a26bff,#ff5a5a)' : g.tint}"></span>
        <em>${gumName(g)}</em>
        ${own ? '' : '<small>' + say('need', g.need) + '</small>'}
      </button>`;
    }
    h += '</div><button class="btn sm" data-act="back">' + say('close') + '</button>';
    this.openPanel(h, 'gums-p');
  }

  board(entries, rank, best) {
    let h = '<h2 class="out">' + say('board') + '</h2><div class="listp">';
    if (!entries || !entries.length) h += '<p>' + say('boardNone') + '</p>';
    else for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      h += `<p class="${rank === i + 1 ? 'me' : ''}"><b>${i + 1}</b><i>${String(e.username || '').replace(/[<>&]/g, '')}</i><s>${comma(e.score)}</s></p>`;
    }
    h += '</div><button class="btn sm" data-act="back">' + say('close') + '</button>';
    this.openPanel(h, 'board-p');
  }

  stop() { clearTimeout(this.sayT); }
}
