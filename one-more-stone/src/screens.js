// Menus and the heads-up display. Plain DOM over the 3D canvas; the app decides what happens on each tap.
import { DAY } from './deck.js';
import { ICONS } from './icons.js';
import { MINERALS } from './minerals.js';
import { PLACES, PLACE_IDS } from './places.js';
import { THINGS, THING_IDS } from './things.js';

const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const metres = (cm) => (cm / 100).toFixed(cm < 1000 ? 1 : 0);
const pebbles = (medal, goals) => `<div class="medals">${goals.map((g, i) => `<div class="medal m${i} ${medal > i ? 'on' : ''}"><i></i><b>${g}</b></div>`).join('')}</div>`;
const tries = (left, all) => `<div class="tries">${Array.from({ length: all }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</div>`;

export class Screens {
  constructor(root, act) {
    this.root = root;
    // Browsers send no click for a tap that follows a drag closely, so buttons answer to the finger itself.
    const press = (b) => b && !b.disabled && act(b.dataset.do, b.dataset.arg);
    const down = new Map();
    root.addEventListener('pointerdown', (e) => down.set(e.pointerId, { b: e.target.closest('[data-do]'), x: e.clientX, y: e.clientY }));
    root.addEventListener('pointerup', (e) => {
      const d = down.get(e.pointerId);
      down.delete(e.pointerId);
      if (d?.b?.isConnected && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 60) press(d.b);
    });
    root.addEventListener('pointercancel', (e) => down.delete(e.pointerId));
    // Only the keyboard: its clicks count no presses.
    root.addEventListener('click', (e) => !e.detail && press(e.target.closest('[data-do]')));
    this.clock = setInterval(() => this.tick(), 1000);
  }

  show(node) {
    this.root.textContent = '';
    this.root.append(node);
    this.node = node;
    this.tick();
    return node;
  }

  tick() {
    const c = this.root.querySelector('.countdown');
    if (!c) return;
    const left = Math.max(0, DAY - (Date.now() % DAY));
    const two = (n) => String(Math.floor(n)).padStart(2, '0');
    c.textContent = `${two(left / 3600000)}:${two((left / 60000) % 60)}:${two((left / 1000) % 60)}`;
  }

  home({ sound, best, streak, dailyOpen, found, total, news }) {
    return this.show(el(`<div class="screen home">
      <button class="round top" data-do="sound" aria-label="Sound">${sound ? ICONS.sound : ICONS.mute}</button>
      <h1><small>One More</small>Stone</h1>
      ${best ? `<p class="best">${best}<em>cm</em></p>` : ''}
      <div class="dock">
        <button class="primary" data-do="play">Play</button>
        <div class="row">
          <button class="tile ${dailyOpen ? 'lit' : ''}" data-do="daily">${ICONS.sun}<span>Today</span>${streak ? `<u>${ICONS.flame}${streak}</u>` : ''}</button>
          <button class="tile" data-do="stones">${ICONS.gem}<span>${found}/${total}</span></button>
          <button class="tile ${news ? 'lit' : ''}" data-do="places">${ICONS.map}<span>Places</span></button>
        </div>
      </div></div>`));
  }

  hud({ mode, goals, slips }) {
    this.show(el(`<div class="screen hud">
      <button class="round top left" data-do="leave" aria-label="Leave">${ICONS.back}</button>
      <div class="height"><b>0</b><em>cm</em></div>
      ${mode === 'daily' ? pebbles(0, goals) : `<div class="slips">${'<i class="on"></i>'.repeat(slips + 1)}</div>`}
      <div class="float"></div><div class="note"></div><div class="hand">${ICONS.hand}</div></div>`));
    this.shown = 0;
  }

  height(cm, goals) {
    const b = this.root.querySelector('.height b');
    if (!b) return;
    const from = this.shown;
    this.shown = cm;
    const start = performance.now();
    const run = (now) => {
      const t = Math.min(1, (now - start) / 450);
      b.textContent = Math.round(from + (cm - from) * (1 - (1 - t) ** 3));
      if (t < 1 && b.isConnected) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
    b.parentElement.classList.remove('pop');
    void b.offsetWidth;
    b.parentElement.classList.add('pop');
    if (goals) this.root.querySelectorAll('.medal').forEach((m, i) => m.classList.toggle('on', cm >= goals[i]));
  }

  // Chances left: the last one means the next stone in the water ends the run.
  slip(left) {
    this.root.querySelectorAll('.slips i').forEach((dot, i) => dot.classList.toggle('on', i <= left));
  }

  float(text, { x, y }) {
    const f = this.root.querySelector('.float');
    if (!f) return;
    f.textContent = text;
    f.style.left = `${x}px`;
    f.style.top = `${y}px`;
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
  }

  // held: this one anchored the tower.
  note(text, isNew, held) {
    const n = this.root.querySelector('.note');
    if (!n) return;
    n.innerHTML = `${isNew ? '<i>NEW</i>' : ''}<b></b>${held ? ICONS.anchor : ''}`;
    n.querySelector('b').textContent = text;
    n.classList.remove('go');
    void n.offsetWidth;
    n.classList.add('go');
  }

  hand(kind) {
    const h = this.root.querySelector('.hand');
    if (h) h.className = `hand ${kind || ''}`;
  }

  result({ mode, cm, record, last, photo, finds, next, shelf, bar, opened, goals, medal, left, all, streak, tomorrow, canShare }) {
    const again = mode === 'free' || left > 0;
    const off = !record && last ? last - cm : 0;
    const node = el(`<div class="screen result">
      <div class="print"><div class="frame"></div><div class="cap"><div class="score"><b>${cm}<em>cm</em></b>${record && last ? '<i>BEST</i>' : ''}</div>${!record && last ? `<small>${off > 0 ? `${off} cm off your best ${last} cm` : `Matched your best ${last} cm`}</small>` : ''}</div></div>
      ${mode === 'daily' ? `<div class="panel daily">${pebbles(medal, goals)}${left > 0 ? tries(left, all) : ''}</div>` : ''}
      ${finds.length ? `<div class="finds">${finds.map((f) => `<div class="find" data-gem="${f}"></div>`).join('')}</div>` : ''}
      ${mode === 'daily' && !left ? `<div class="panel tomorrow"><div class="find dark" data-gem="${tomorrow}"></div><div><span>${ICONS.flame}${streak}</span><b class="countdown"></b></div></div>` : ''}
      ${mode === 'free' && bar ? `<div class="bar"><span>${opened ? ICONS.map : ICONS.lock}${bar.name}</span><div><i style="width:${bar.from}%"></i></div><small>${bar.text}</small></div>` : ''}
      ${mode === 'free' && next ? `<button class="next" data-do="again"><div class="find dark" data-gem="${next}"></div><span>Next find<small>${shelf}</small></span></button>` : ''}
      <div class="dock"><div class="row">
        <button class="round" data-do="home" aria-label="Home">${ICONS.home}</button>
        ${again ? `<button class="primary" data-do="again">${ICONS.again}</button>` : '<button class="primary" data-do="play">Play</button>'}
        ${canShare ? `<button class="round" data-do="share" aria-label="Share">${ICONS.share}</button>` : `<button class="round" data-do="stones" aria-label="Stones">${ICONS.gem}</button>`}
      </div></div></div>`);
    node.querySelector('.frame').append(photo);
    this.show(node);
    if (bar) setTimeout(() => node.querySelector('.bar i')?.style.setProperty('width', `${bar.to}%`), 350);
    return node;
  }

  daily({ goals, day, left, all, streak, find, tomorrow, name }) {
    const next = Object.entries(MINERALS).filter(([, m]) => m.days && m.days > streak).sort((a, b) => a[1].days - b[1].days)[0];
    const from = Math.floor(Math.max(0, streak - (streak % 7 === 0 && streak ? 1 : 0)) / 7) * 7;
    return this.show(el(`<div class="screen sheet daily">
      <button class="round top left" data-do="home" aria-label="Back">${ICONS.back}</button>
      <h2>Today</h2>
      <div class="gem big ${left ? '' : 'dark'}" data-gem="${left ? find : tomorrow}"></div>
      <p class="name">${left ? name : '<b class="countdown"></b>'}</p>
      ${pebbles(day.medal, goals)}
      <div class="week">${Array.from({ length: 7 }, (_, i) => `<i class="${from + i < streak ? 'on' : ''}">${from + i + 1}</i>`).join('')}</div>
      ${next ? `<div class="gift"><div class="find dark" data-gem="${next[0]}"></div><span>${ICONS.flame}${streak} / ${next[1].days}</span></div>` : ''}
      <div class="dock">${left ? `${tries(left, all)}<button class="primary" data-do="start-daily">Start</button>` : '<button class="primary" data-do="play">Play</button>'}</div></div>`));
  }

  stones(minerals, things) {
    const found = { ...minerals, ...things };
    const card = (id) => {
      const m = MINERALS[id] || THINGS[id];
      const have = found[id];
      return `<div class="gem ${have ? '' : 'dark'}" data-gem="${id}"><span>${have ? m.name : m.days ? `${ICONS.flame}${m.days}` : ''}</span></div>`;
    };
    const group = (title, ids) => `<h3>${title}</h3><div class="grid">${ids.map(card).join('')}</div>`;
    const ids = Object.keys(MINERALS);
    return this.show(el(`<div class="screen sheet">
      <button class="round top left" data-do="home" aria-label="Back">${ICONS.back}</button>
      <h2>${Object.keys(found).length}<em>/ ${ids.length + THING_IDS.length}</em></h2>
      <div class="scroll">${group('Washed up', THING_IDS)}${PLACE_IDS.map((p) => group(PLACES[p].name, ids.filter((id) => MINERALS[id].place === p))).join('')}${group('Streak', ids.filter((id) => MINERALS[id].days))}</div></div>`));
  }

  places({ current, isOpen, unlockAt, total, found }) {
    const node = el(`<div class="screen sheet">
      <button class="round top left" data-do="home" aria-label="Back">${ICONS.back}</button>
      <h2>${metres(total)}<em>m</em></h2>
      <div class="scroll">${PLACE_IDS.map((id) => {
        const open = isOpen(id);
        const own = Object.keys(MINERALS).filter((m) => MINERALS[m].place === id);
        return `<button class="place ${open ? '' : 'shut'} ${current === id ? 'here' : ''}" data-do="go" data-arg="${id}" ${open ? '' : 'disabled'}><div class="view" data-view="${id}"></div>
          <b>${PLACES[id].name}</b><span>${open ? `${ICONS.gem}${own.filter((m) => found[m]).length}/${own.length}` : `${ICONS.lock}${unlockAt(id)} m`}</span></button>`;
      }).join('')}</div></div>`);
    return this.show(node);
  }

  wait(on) {
    document.getElementById('wait').classList.toggle('on', on);
  }
}
