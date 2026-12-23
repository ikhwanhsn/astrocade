// Everything drawn over the board: the match display, menus and messages.
import { ICONS, PIECE_ICONS } from './icons.js';
import { FINISHES, ORDER, REALMS, levelAt } from './realms.js';

const star = (n) => `<span class="stars">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${ICONS.star}</i>`).join('')}</span>`;

export class UI {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.root.onclick = (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      app.sound.start();
      app.sound.play('sfx_pick', 0.6);
      window.lib.haptics.play('tick');
      app.command(b.dataset.do, b.dataset.of);
    };
  }

  show(name, html) {
    this.name = name;
    this.root.innerHTML = `<section class="screen ${name}">${html}</section>`;
  }

  find(q) {
    return this.root.querySelector(q);
  }

  home() {
    const { data } = this.app.progress;
    const level = levelAt(this.app.config, data.level);
    this.show('home', `
      <h1>CHECK<b>MARE</b></h1>
      <div class="dock">
        <button class="primary" data-do="play">Level ${level.n}${data.match ? ` ${ICONS.next}` : ''}</button>
        <div class="row">
          <button class="tile" data-do="levels" aria-label="Levels">${ICONS.levels}</button>
          <button class="tile" data-do="gallery" aria-label="Armies">${ICONS.army}</button>
          <button class="tile" data-do="scores" aria-label="Leaderboard">${ICONS.trophy}</button>
          <button class="tile" data-do="help" aria-label="How to play">${ICONS.help}</button>
          <button class="tile" data-do="sound" aria-label="Sound">${data.sound ? ICONS.sound : ICONS.mute}</button>
        </div>
      </div>`);
  }

  play(level) {
    this.show('hud', `
      <button class="round left" data-do="home" aria-label="Menu">${ICONS.back}</button>
      <div class="level"><b>${level.n}</b><span>${Array.from({ length: level.steps }, (_, i) => `<i class="${i < level.step ? 'done' : i === level.step ? 'on' : ''}"></i>`).join('')}</span></div>
      <button class="round right" data-do="help" aria-label="How to play">${ICONS.help}</button>
      <div class="dawn">${ICONS.sun}<em></em></div>
      <button class="round low left" data-do="undo" aria-label="Take back a move">${ICONS.undo}<u></u></button>
      <button class="round low right" data-do="hint" aria-label="Hint">${ICONS.hint}<u></u></button>
      <div class="shout"></div><div class="hand">${ICONS.hand}</div>`);
    this.find('.level').style.setProperty('--hue', REALMS[level.realm].blood);
  }

  hud(match) {
    if (this.name !== 'hud') return;
    const undo = this.find('[data-do=undo]');
    const hint = this.find('[data-do=hint]');
    undo.querySelector('u').textContent = match.undos;
    hint.querySelector('u').textContent = match.hints;
    undo.classList.toggle('off', !match.undos || !match.trail.length);
    hint.classList.toggle('off', !match.hints);
    // Dawn shows itself only once it is near.
    const left = Math.ceil((match.engine.limit - match.engine.quiet) / 2);
    const dawn = this.find('.dawn');
    dawn.classList.toggle('on', left <= 8);
    dawn.classList.toggle('good', match.engine.lead() >= 0);
    dawn.querySelector('em').textContent = left;
  }

  thinking(on) {
    this.find('.level')?.classList.toggle('busy', on);
  }

  shout(text, good) {
    const s = this.find('.shout');
    if (!s) return;
    s.textContent = text;
    s.className = `shout ${good ? 'good' : 'bad'}`;
    void s.offsetWidth;
    s.classList.add('go');
  }

  hand(points) {
    const h = this.find('.hand');
    if (!h) return;
    if (!points) { h.classList.remove('on'); return; }
    const [a, b] = points;
    h.style.setProperty('--x', `${a.x}px`);
    h.style.setProperty('--y', `${a.y}px`);
    h.style.setProperty('--dx', `${b.x - a.x}px`);
    h.style.setProperty('--dy', `${b.y - a.y}px`);
    h.classList.add('on');
  }

  // Shown over the falling army; goes away by itself.
  won(level, stars, next) {
    const fresh = next.realm !== level.realm;
    this.show('won', `<div class="burst">${star(stars)}<h2>Level ${next.n}</h2>${fresh || next.twist ? `<p>${REALMS[next.realm].name}</p>` : ''}</div>`);
    this.root.firstElementChild.style.setProperty('--hue', REALMS[next.realm].blood);
  }

  lost(match, over, draw) {
    const why = { mate: 'Checkmate', trapped: 'No moves left', alone: 'Your king stands alone', dawn: 'Outnumbered at dawn', repeat: 'Draw: same position three times' }[over];
    this.show(`lost ${draw ? 'draw' : ''}`, `
      <div class="verdict"><h2>${draw ? 'Draw' : 'Defeat'}</h2><p>${draw ? why.slice(6) : why}</p></div>
      <div class="dock">
        <button class="primary" data-do="retry">${ICONS.retry} Retry</button>
        <div class="row">
          <button class="tile" data-do="home" aria-label="Menu">${ICONS.back}</button>
          ${match.undos && match.trail.length ? `<button class="tile wide" data-do="rewind">${ICONS.undo} ${match.undos}</button>` : ''}
        </div>
      </div>`);
  }

  levels() {
    const { app } = this;
    const { data } = app.progress;
    const list = app.config.levels;
    const cards = ORDER.map((id) => {
      const mine = list.map((l, i) => ({ ...l, n: i + 1 })).filter((l) => l.realm === id);
      if (!mine.length) return '';
      const open = mine[0].n <= data.level;
      const art = window.lib.getAsset(`back_${id}`)?.url;
      return `<article class="${open ? '' : 'shut'}" style="background-image:url('${art}')"><h3>${open ? REALMS[id].name : '? ? ?'}</h3><div>${mine.map((l) => `
        <button ${l.n > data.level ? 'disabled' : ''} class="${l.n === data.level ? 'now' : ''}" data-do="level" data-of="${l.n}">${l.n > data.level ? ICONS.lock : `<b>${l.n}</b>${star(data.stars[l.n - 1] || 0)}`}</button>`).join('')}</div></article>`;
    }).join('');
    const past = data.level > list.length ? `<button class="primary" data-do="level" data-of="${data.level}">Level ${data.level}</button>` : '';
    this.show('sheet', `<button class="round left" data-do="home" aria-label="Back">${ICONS.back}</button><h2>${ICONS.star} ${app.progress.score}</h2><div class="scroll">${past}${cards}</div>`);
  }

  gallery(id, open, finish) {
    const mine = id === 'dawn';
    const { data } = this.app.progress;
    const reached = this.app.realmsCleared();
    this.show('gallery', `
      <button class="round left" data-do="home" aria-label="Back">${ICONS.back}</button>
      <h2>${mine ? 'Dawn Court' : open ? REALMS[id].name : '? ? ?'}</h2>
      <button class="round side left" data-do="turn" data-of="-1" aria-label="Previous">${ICONS.back}</button>
      <button class="round side right" data-do="turn" data-of="1" aria-label="Next">${ICONS.next}</button>
      ${mine ? `<div class="finishes">${FINISHES.map((f, i) => `<button data-do="finish" data-of="${f.id}" ${i > reached ? 'disabled' : ''} class="${f.id === finish ? 'on' : ''}" style="--a:${f.stone};--b:${f.metal}" aria-label="${f.id}">${i > reached ? ICONS.lock : ''}</button>`).join('')}</div>` : ''}
      ${open ? '' : `<div class="closed">${ICONS.lock}</div>`}`);
    return data;
  }

  help() {
    const at = (list) => {
      const on = new Set(list.map(([x, y]) => `${x},${y}`));
      return Array.from({ length: 25 }, (_, i) => { const x = (i % 5) - 2; const y = 2 - Math.floor(i / 5); return `<i class="${x || y ? (on.has(`${x},${y}`) ? 'on' : '') : 'me'}"></i>`; }).join('');
    };
    const line = (dirs) => dirs.flatMap(([x, y]) => [[x, y], [x * 2, y * 2]]);
    const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const cards = [['pawn', [[0, 1], [0, 2]], [[-1, 1], [1, 1]]], ['knight', [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]], ['bishop', line(diag)], ['rook', line(straight)], ['queen', line([...diag, ...straight])], ['king', [...diag, ...straight]]];
    const card = ([name, list, take]) => {
      let g = at(list);
      if (take) take.forEach(([x, y]) => { const i = (2 - y) * 5 + x + 2; const parts = g.split('</i>'); parts[i] = '<i class="take">'; g = parts.join('</i>'); });
      return `<div class="card"><svg viewBox="0 0 24 24" fill="currentColor">${PIECE_ICONS[name]}</svg><div class="grid">${g}</div></div>`;
    };
    this.layer(`<button class="round left" data-do="close" aria-label="Close">${ICONS.back}</button><div class="scroll help">
      <div class="cards">${cards.map(card).join('')}</div>
      <ul><li>Win by checkmate, by trapping the enemy with no move, or by leaving its king alone.</li>
      <li>${ICONS.sun}<span>After 15 turns without a capture or pawn move, dawn breaks: you win unless the enemy army is worth more.</span></li>
      <li>A pawn that reaches the far end becomes a queen.</li><li>The same position three times is a draw.</li></ul></div>`);
  }

  async scores() {
    this.layer(`<button class="round left" data-do="close" aria-label="Close">${ICONS.back}</button><h2>${ICONS.trophy}</h2><div class="scroll scores"><p class="wait"></p></div>`);
    let rows = '';
    try {
      const { entries } = await window.lib.getTopNEntriesFromLeaderboard(20);
      rows = entries.map((e, i) => `<div><em>${i + 1}</em><span></span><b>${Number(e.score)}</b></div>`).join('');
      const box = this.find('.scores');
      if (!box) return;
      box.innerHTML = rows || `<p>${ICONS.star} ${this.app.progress.score}</p>`;
      box.querySelectorAll('span').forEach((s, i) => { s.textContent = entries[i].username; });
    } catch {
      const box = this.find('.scores');
      if (box) box.innerHTML = `<p>${ICONS.star} ${this.app.progress.score}</p>`;
    }
  }

  layer(html) {
    this.close();
    const d = document.createElement('section');
    d.className = 'screen sheet layer';
    d.innerHTML = html;
    this.root.append(d);
  }

  close() {
    this.find('.layer')?.remove();
  }
}
