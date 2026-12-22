import { GADGETS, PERKS, UPGRADES, WEAPONS } from './arsenal.js';
import { botBrain } from './bots.js';
import { BOSSES } from './bosses.js';
import { ICONS } from './icons.js';
import { GOALS, PER_TABLE, TABLES, rankFor, readMission } from './missions.js';
import { ballIcon } from './painter.js';

const INTROS = {
  1: ['Rookie', 'Its line turns solid, then it fires'],
  2: ['Leader', 'Aims where you are heading'],
  3: ['Rusher', 'Fires wide from up close'],
  4: ['Sniper', 'Hides, then fires very fast'],
  5: ['Dodger', 'Sidesteps straight shots'],
  6: ['Banker', 'Shoots off the cushions too'],
  7: ['Captain', 'Calls volleys and flanks'],
  9: ['Striped', 'Only bounced shots hurt it'],
  10: ['Striped Leader', 'Only bounced shots hurt it'],
  big1: ['Big One', 'Hit it while it is dizzy'],
  twinA: ['Blue Twins', 'One solid, one striped'],
  splitter: ['Triple Threat', 'Breaks into smaller ones'],
  banker: ['The House', 'Grows stripes. Bounce to break them'],
  mirror: ['Black Cue', 'Dodges like you do'],
  eight: ['The Eight', 'Everything you have learned'],
};

function el(tag, className, html = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

export function codeIcon(code, size) {
  const boss = BOSSES[code];
  if (boss) return ballIcon(boss.n, !!boss.armour, size, true);
  const n = Number(code);
  return ballIcon(n > 8 ? n - 8 : n, n > 8, size);
}

// All menus. Each method replaces what is on screen and reports taps through `app`.
export class Screens {
  constructor(root, app) {
    this.root = root;
    this.app = app;
  }

  art(id) {
    const asset = this.app.lib.getAsset(id);
    return asset ? `<img src="${asset.url}" alt="" draggable="false">` : '';
  }

  button(className, html, onTap, label) {
    const node = el('button', className, html);
    if (label) node.setAttribute('aria-label', label);
    node.addEventListener('click', () => {
      this.app.sound.unlock();
      this.app.sound.tap();
      onTap();
    });
    return node;
  }

  show(name, ...children) {
    const screen = el('div', `screen ${name}`);
    screen.append(...children);
    this.root.replaceChildren(screen);
    return screen;
  }

  overlay(name, ...children) {
    this.root.querySelector('.overlay')?.remove();
    const shade = el('div', `overlay ${name}`);
    const box = el('div', 'box');
    box.append(...children);
    shade.append(box);
    this.root.append(shade);
    return shade;
  }

  clear() {
    this.root.replaceChildren();
  }

  muteButton() {
    const { app } = this;
    const node = this.button('round', ICONS[app.progress.data.muted ? 'mute' : 'sound'], () => {
      app.toggleMute();
      node.innerHTML = ICONS[app.progress.data.muted ? 'mute' : 'sound'];
    }, 'Sound');
    return node;
  }

  coins() {
    return el('div', 'coins', `${ICONS.coin}<b>${this.app.progress.data.coins}</b>`);
  }

  title() {
    const { app } = this;
    const screen = this.show('title');
    screen.style.backgroundImage = `url("${app.lib.getAsset('title_bg')?.url || ''}")`;
    screen.append(el('div', 'logo', this.art('logo')));
    const row = el('div', 'corner');
    row.append(this.muteButton(), this.button('round', ICONS.trophy, () => this.scores(), 'Scores'));
    screen.append(row, this.button('primary big', 'Play', () => app.openMap()));
  }

  map() {
    const { app } = this;
    const { progress, config } = app;
    const rank = rankFor(progress.totalStars);
    const top = el('div', 'topbar');
    const badge = el('div', 'rank', `<b>${rank.name}</b><span class="meter"><i style="width:${rank.next ? ((progress.totalStars - rank.from) / (rank.next - rank.from)) * 100 : 100}%"></i></span><em>${ICONS.star}${progress.totalStars}${rank.next ? `/${rank.next}` : ''}</em>`);
    top.append(this.button('round', ICONS.back, () => app.openTitle(), 'Back'), badge, this.coins());
    const list = el('div', 'tables');
    const next = config.missions.findIndex((_, i) => progress.starCount(i) === 0);
    let focus = null;
    for (let t = 0; t * PER_TABLE < config.missions.length; t++) {
      const look = TABLES[t % TABLES.length];
      const card = el('section', 'card', `<h2>${look.name}</h2>`);
      card.style.setProperty('--felt', look.felt);
      card.style.setProperty('--dark', look.dark);
      const row = el('div', 'nodes');
      for (let i = t * PER_TABLE; i < Math.min((t + 1) * PER_TABLE, config.missions.length); i++) {
        const open = progress.isOpen(i);
        const boss = config.missions[i].goal === 'boss';
        const node = this.button(`node${open ? '' : ' shut'}${i === next ? ' next' : ''}${boss ? ' boss' : ''}`, `<b>${open ? i + 1 : ICONS.lock}</b><span>${[0, 1, 2].map((s) => `<i class="${progress.hasStar(i, s) ? 'on' : ''}">${ICONS.star}</i>`).join('')}</span>`, () => open && this.mission(i), `Mission ${i + 1}`);
        node.disabled = !open;
        row.append(node);
        if (i === next) focus = card;
      }
      card.append(row);
      list.append(card);
    }
    const endlessOpen = progress.cleared >= 10;
    const bottom = el('div', 'bottombar');
    const endless = this.button(`wide${endlessOpen ? '' : ' shut'}`, `${endlessOpen ? ICONS.endless : ICONS.lock}<span>Endless</span>${endlessOpen ? '' : '<small>Mission 10</small>'}`, () => endlessOpen && this.endless());
    endless.disabled = !endlessOpen;
    bottom.append(this.button('wide', `${ICONS.bag}<span>Gear</span>${this.canUpgrade() ? '<u></u>' : ''}`, () => this.gear('weapon', () => this.map())), endless);
    this.show('map', top, list, bottom);
    focus?.scrollIntoView({ block: 'center' });
  }

  canUpgrade() {
    const { progress } = this.app;
    const all = [...Object.keys(WEAPONS).map((id) => ['weapon', id]), ...Object.keys(GADGETS).map((id) => ['gadget', id]), ['hearts', 'hearts'], ['dash', 'dash']];
    return all.some(([kind, id]) => {
      const offer = progress.offer(kind, id);
      return !offer.locked && offer.price && offer.price <= progress.data.coins;
    });
  }

  loadoutRow(back) {
    const { data } = this.app.progress;
    const row = el('div', 'loadout');
    row.append(this.button('slot', `${this.art(`gun_${data.weapon}`)}<span>${WEAPONS[data.weapon].name}</span>`, () => this.gear('weapon', back)));
    row.append(this.button('slot', data.gadget ? `${this.art(`gad_${data.gadget}`)}<span>${GADGETS[data.gadget].name}</span>` : `${ICONS.lock}<span>Gadget</span>`, () => this.gear('gadget', back)));
    return row;
  }

  mission(index) {
    const { app } = this;
    if (!this.root.querySelector('.map')) this.map();
    const mission = readMission(app.config, index);
    const { progress } = app;
    const brain = botBrain(mission.level, app.config.tuning.botSkill);
    const back = () => this.mission(index);
    const head = el('header', '', `<h1>Mission ${index + 1}</h1><div class="goal">${ICONS[mission.goal]}<span>${GOALS[mission.goal]}</span></div>`);
    const kinds = [...new Set([...mission.waves.flat(), ...(['clear', 'boss'].includes(mission.goal) ? [] : mission.reserve)])];
    const foes = el('div', 'foes');
    for (const code of kinds.slice(0, 8)) foes.append(codeIcon(code, 78));
    const iq = el('div', 'iq', `<span>Bot IQ</span><b>${brain.iq}</b><span class="meter"><i style="width:${Math.min(100, ((brain.iq - 50) / 150) * 100)}%"></i></span>`);
    const parts = [head];
    const intro = INTROS[mission.intro];
    if (intro) {
      const card = el('div', 'intro');
      card.append(codeIcon(mission.intro, 120), el('p', '', `<b>${intro[0]}</b>${intro[1]}`));
      parts.push(card);
    } else parts.push(foes);
    const stars = el('div', 'aims', [
      ['boss', 'Win'],
      ['heart', 'Take 2 hits or fewer'],
      mission.par ? ['clock', `Win in ${mission.par}s`] : ['bank', `${mission.bank} bounce knockout${mission.bank === 1 ? '' : 's'}`],
    ].map(([icon, text], i) => `<div class="${progress.hasStar(index, i) ? 'on' : ''}">${ICONS.star}<span>${text}</span></div>`).join(''));
    const close = this.button('round close', ICONS.close, () => this.map(), 'Close');
    this.overlay('sheet', close, ...parts, iq, stars, this.loadoutRow(back), this.button('primary', 'Start', () => app.startMission(index)));
  }

  endless() {
    const { app } = this;
    const { data } = app.progress;
    const close = this.button('round close', ICONS.close, () => this.map(), 'Close');
    this.overlay('sheet', close,
      el('header', '', `<h1>Endless</h1><div class="goal">${ICONS.endless}<span>Best wave ${data.wave + (data.endless ? 1 : 0)}</span></div>`),
      this.loadoutRow(() => this.endless()),
      this.button('primary', 'Start', () => app.startEndless()));
  }

  gear(tab, back) {
    const { app } = this;
    const { progress } = app;
    const top = el('div', 'topbar');
    top.append(this.button('round', ICONS.back, back, 'Back'), el('h1', '', 'Gear'), this.coins());
    const tabs = el('div', 'tabs');
    for (const [id, name] of [['weapon', 'Weapons'], ['gadget', 'Gadgets'], ['body', 'Body']]) {
      tabs.append(this.button(id === tab ? 'on' : '', name, () => this.gear(id, back)));
    }
    const list = el('div', 'items');
    const add = (kind, id, name, picture, detail) => {
      const offer = progress.offer(kind, id);
      const equipped = progress.data[kind] === id;
      const item = el('div', `item${equipped ? ' equipped' : ''}${offer.locked ? ' locked' : ''}`);
      const pips = offer.max ? `<div class="pips">${Array.from({ length: offer.max }, (_, i) => `<i class="${i < offer.level ? 'on' : ''}"></i>`).join('')}</div>` : '';
      item.append(el('div', 'pic', picture), el('div', 'info', `<b>${name}</b>${detail}${pips}`));
      const side = el('div', 'side');
      if (offer.locked) side.append(el('div', 'need', `${ICONS.lock}<span>Mission ${offer.need}</span>`));
      else {
        if (offer.price !== null) {
          const buy = this.button('buy', `${ICONS.coin}${offer.price}`, () => {
            if (progress.buy(kind, id)) {
              app.save();
              app.lib.haptics?.play('success');
              this.gear(tab, back);
            }
          }, `Buy ${name}`);
          buy.disabled = offer.price > progress.data.coins;
          side.append(buy);
        }
        if (offer.owned && (kind === 'weapon' || kind === 'gadget')) {
          const use = this.button('use', equipped ? 'In use' : 'Use', () => {
            progress.equip(kind, id);
            app.save();
            this.gear(tab, back);
          });
          use.disabled = equipped;
          side.append(use);
        }
      }
      item.append(side);
      list.append(item);
    };
    const bars = (w) => `<div class="stats">${[['Power', (w.damage * w.pellets) / 50], ['Speed', w.rate / 5], ['Bounces', w.bounces / 4]].map(([n, v]) => `<span>${n}<i style="--v:${Math.min(100, v * 100)}%"></i></span>`).join('')}</div>`;
    if (tab === 'weapon') for (const [id, w] of Object.entries(WEAPONS)) add('weapon', id, w.name, this.art(`gun_${id}`), bars(w));
    const about = { decoy: 'Bots shoot the dummy', rack: 'Sends shots back', focus: 'Slows the bots down' };
    if (tab === 'gadget') for (const [id, g] of Object.entries(GADGETS)) add('gadget', id, g.name, this.art(`gad_${id}`), `<p>${about[id]}</p>`);
    if (tab === 'body') {
      add('hearts', 'hearts', UPGRADES.hearts.name, ICONS.heart, '<p>+1 heart</p>');
      add('dash', 'dash', UPGRADES.dash.name, ICONS.dash, '<p>Ready sooner</p>');
    }
    this.show('gear', top, tabs, list);
  }

  hud() {
    this.show('hud', this.button('round pause', ICONS.pause, () => this.app.pause(), 'Pause'));
  }

  coach(step) {
    const old = this.root.querySelector('.coach');
    if (old?.dataset.step === step) return;
    old?.remove();
    if (!step) return;
    const node = el('div', `coach ${step}`, '<i></i>');
    node.dataset.step = step;
    this.root.append(node);
  }

  banner(html) {
    this.root.querySelector('.banner')?.remove();
    const node = el('div', 'banner', html);
    this.root.append(node);
    node.addEventListener('animationend', () => node.remove());
  }

  paused() {
    const { app } = this;
    const row = el('div', 'row');
    row.append(this.button('round', ICONS.home, () => app.leaveFight(), 'Missions'), this.button('round', ICONS.retry, () => app.retry(), 'Restart'), this.muteButton());
    this.overlay('middle', el('h1', '', 'Paused'), this.button('primary', 'Resume', () => app.resume()), row);
  }

  perks(offers, onPick) {
    const cards = offers.map((id) => this.button('perk', `${ICONS[id]}<b>${PERKS[id].name}</b>`, () => onPick(id)));
    this.overlay('middle perks', el('h1', '', 'Pick one'), ...cards);
  }

  // The nearest thing still locked, so every result screen shows what the next win brings.
  nextUnlock() {
    const { progress } = this.app;
    const locked = [
      ...Object.entries(WEAPONS).map(([id, w]) => ({ need: w.unlock, name: w.name, art: `gun_${id}` })),
      ...Object.entries(GADGETS).map(([id, g]) => ({ need: g.unlock, name: g.name, art: `gad_${id}` })),
    ].filter((item) => item.need > progress.cleared).sort((a, b) => a.need - b.need)[0];
    if (!locked) return null;
    return el('div', 'unlock', `${this.art(locked.art)}<div><b>${locked.name}</b><span class="meter"><i style="width:${(progress.cleared / locked.need) * 100}%"></i></span></div><em>${progress.cleared}/${locked.need}</em>`);
  }

  result(mission, world, result) {
    const { app } = this;
    const parts = [];
    if (mission.endless) parts.push(el('h1', '', `Wave ${world.wave + 1}`));
    else parts.push(el('h1', '', result.won ? 'Table cleared' : 'Knocked out'));
    if (result.won) parts.push(el('div', 'stars', result.stars.map((on, i) => `<i class="${on ? 'on' : ''}" style="--d:${i * 0.18}s">${ICONS.star}</i>`).join('')));
    if (!result.won && !mission.endless) {
      const boss = world.bots.filter((b) => b.boss);
      const total = boss.reduce((n, b) => n + b.maxHp, 0);
      const done = total ? 1 - boss.reduce((n, b) => n + b.hp, 0) / total : ['hold', 'survive', 'target'].includes(mission.goal) ? world.progress : (Math.max(0, world.wave) + (world.bots.length ? 0.5 : 0)) / mission.waves.length;
      parts.push(el('div', 'far', `<span class="meter"><i style="width:${Math.round(done * 100)}%"></i></span><b>${Math.round(done * 100)}%</b>`));
    }
    parts.push(el('div', 'tally', `<div>${ICONS.coin}<b>+${result.coins}</b></div>${result.score ? `<div class="${result.record ? 'record' : ''}">${ICONS.trophy}<b>${result.score}</b></div>` : ''}<div>${ICONS.bank}<b>${world.stats.bankKills}</b></div>`));
    const unlock = this.nextUnlock();
    if (unlock) parts.push(unlock);
    const last = mission.index >= app.config.missions.length - 1;
    if (result.won && !last) parts.push(this.button('primary', 'Next mission', () => { this.map(); this.mission(mission.index + 1); }));
    else if (result.won) parts.push(this.button('primary', 'Missions', () => app.openMap()));
    else parts.push(this.button('primary', 'Retry', () => app.retry()));
    const row = el('div', 'row');
    row.append(this.button('round', ICONS.home, () => app.openMap(), 'Missions'));
    if (result.won) row.append(this.button('round', ICONS.retry, () => app.retry(), 'Play again'));
    row.append(this.button(`round${this.canUpgrade() ? ' alert' : ''}`, ICONS.bag, () => this.gear('weapon', () => { this.map(); if (!mission.endless) this.mission(result.won && !last ? mission.index + 1 : mission.index); }), 'Gear'));
    parts.push(row);
    this.overlay(`middle result ${result.won ? 'won' : 'lost'}`, ...parts);
  }

  async scores() {
    const { app } = this;
    const list = el('ol', 'board', '<li class="wait"></li>');
    this.overlay('middle', this.button('round close', ICONS.close, () => this.title(), 'Close'), el('h1', '', 'Top scores'), list);
    let entries = [];
    try {
      const reply = await app.lib.getTopNEntriesFromLeaderboard(8);
      entries = reply?.entries || [];
    } catch {
      entries = [];
    }
    list.replaceChildren(...entries.map((entry, i) => {
      const row = el('li', '', `<em>${i + 1}</em>`);
      const name = el('span');
      name.textContent = entry.username;
      const score = el('b');
      score.textContent = entry.score;
      row.append(name, score);
      return row;
    }));
    if (!entries.length) list.append(el('li', 'none', 'No scores yet'));
  }
}
