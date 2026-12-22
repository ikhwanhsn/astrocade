import { ARENA, buildShape, clamp, pushOut } from './geometry.js';
import { BOSSES } from './bosses.js';
import { GOALS, PER_TABLE, TABLES } from './missions.js';
import { ICONS } from './icons.js';
import { drawBall, paintTable } from './painter.js';
import { codeIcon } from './screens.js';

const CODES = ['1', '2', '3', '4', '5', '6', '7', '9', '10', '11', '12', '13', '14', '15'];
const NEW = {
  rail: () => ({ t: 'rail', x: 360, y: 560, w: 180, h: 36, a: 0 }),
  pin: () => ({ t: 'pin', x: 360, y: 560, r: 34 }),
  chalk: () => ({ t: 'chalk', x: 360, y: 560 }),
  wedge: () => ({ t: 'wedge', x: 320, y: 520, s: 110, a: 0 }),
};

// Edit mode: drag cushions and the start spot, and pick the bots of every wave. All changes land in gameConfig.
export class Editor {
  constructor(app) {
    this.config = app.config;
    this.canvas = app.canvas;
    this.ctx = this.canvas.getContext('2d');
    this.root = document.getElementById('ui');
    this.index = 0;
    this.selected = null;
    this.off = new AbortController();
    const on = (type, fn) => this.canvas.addEventListener(type, fn, { signal: this.off.signal });
    on('pointerdown', (e) => this.down(e));
    on('pointermove', (e) => this.drag(e));
    on('pointerup', () => { this.held = null; });
    on('pointercancel', () => { this.held = null; });
    this.render();
  }

  get mission() {
    return this.config.missions[this.index];
  }

  get layout() {
    return this.config.layouts[this.mission.layout];
  }

  spot(e) {
    const box = this.canvas.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * 720, ((e.clientY - box.top) / box.height) * 1280];
  }

  down(e) {
    const [x, y] = this.spot(e);
    const start = this.layout.start || [360, 890];
    this.selected = null;
    if (Math.hypot(x - start[0], y - start[1]) < 44) this.held = { start: true };
    else {
      const item = [...this.layout.items].reverse().find((it) => {
        const probe = { x, y, r: 14 };
        pushOut([buildShape(it)], probe);
        return Math.hypot(probe.x - x, probe.y - y) > 0.5;
      });
      if (item) {
        this.selected = item;
        this.held = { item, dx: item.x - x, dy: item.y - y };
      }
    }
    this.canvas.setPointerCapture?.(e.pointerId);
    this.render();
  }

  drag(e) {
    if (!this.held) return;
    const [x, y] = this.spot(e);
    const cx = (v) => Math.round(clamp(v, ARENA.l, ARENA.r));
    const cy = (v) => Math.round(clamp(v, ARENA.t, ARENA.b));
    if (this.held.start) this.layout.start = [cx(clamp(x, 60, 660)), cy(clamp(y, 150, 960))];
    else {
      this.held.item.x = cx(x + this.held.dx);
      this.held.item.y = cy(y + this.held.dy);
    }
    this.draw();
  }

  change(fn) {
    fn();
    this.render();
  }

  resize(by) {
    const it = this.selected;
    if (it.t === 'rail') it.w = clamp(it.w + by * 20, 50, 500);
    if (it.t === 'pin') it.r = clamp(it.r + by * 4, 18, 90);
    if (it.t === 'wedge') it.s = clamp(it.s + by * 10, 50, 260);
  }

  draw() {
    const c = this.ctx;
    const table = TABLES[Math.floor(this.index / PER_TABLE) % TABLES.length];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(paintTable(this.layout.items.map(buildShape), table), 0, 0);
    const start = this.layout.start || [360, 890];
    drawBall(c, { x: start[0], y: start[1], r: 24, n: 0, hero: true, face: -Math.PI / 2 });
    if (this.mission.goal === 'hold') {
      const [x, y, r] = this.mission.zone;
      c.strokeStyle = '#ffcf4a';
      c.lineWidth = 5;
      c.setLineDash([20, 14]);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
    if (!this.selected) return;
    const s = buildShape(this.selected);
    c.strokeStyle = '#fff';
    c.lineWidth = 4;
    c.setLineDash([10, 8]);
    c.beginPath();
    c.arc(s.x, s.y, s.circle ? s.r + 14 : Math.max(...s.points.map(([x, y]) => Math.hypot(x - s.x, y - s.y))) + 12, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }

  render() {
    this.draw();
    const make = (className, html, fn, label) => {
      const node = document.createElement('button');
      node.className = className;
      node.innerHTML = html;
      if (label) node.setAttribute('aria-label', label);
      node.addEventListener('click', () => this.change(fn));
      return node;
    };
    const total = this.config.missions.length;
    const go = (by) => () => {
      this.index = (this.index + by + total) % total;
      this.selected = null;
    };
    const top = document.createElement('div');
    top.className = 'edit-top';
    const name = document.createElement('div');
    name.innerHTML = `<b>Mission ${this.index + 1}</b><span>${GOALS[this.mission.goal || 'clear']}</span>`;
    top.append(make('round', ICONS.back, go(-1), 'Previous mission'), name, make('round flip', ICONS.back, go(1), 'Next mission'));

    const bottom = document.createElement('div');
    bottom.className = 'edit-bottom';
    const tools = document.createElement('div');
    tools.className = 'row';
    if (this.selected) {
      const it = this.selected;
      if (it.t !== 'chalk') tools.append(make('tool', '−', () => this.resize(-1), 'Smaller'), make('tool', '+', () => this.resize(1), 'Bigger'));
      if (it.t !== 'pin') tools.append(make('tool', ICONS.retry, () => { it.a = ((it.a || 0) + 15) % 360; }, 'Turn'));
      tools.append(make('tool danger', ICONS.close, () => {
        this.layout.items.splice(this.layout.items.indexOf(it), 1);
        this.selected = null;
      }, 'Delete'));
    } else {
      for (const [id, label] of [['rail', 'Rail'], ['wedge', 'Wedge'], ['pin', 'Post'], ['chalk', 'Chalk']]) {
        tools.append(make('tool', `+ ${label}`, () => {
          const item = NEW[id]();
          this.layout.items.push(item);
          this.selected = item;
        }));
      }
    }
    const waves = document.createElement('div');
    waves.className = 'waves';
    this.mission.waves.forEach((wave, w) => {
      const codes = wave.split(' ').filter(Boolean);
      const save = (next) => { this.mission.waves[w] = next.join(' '); };
      const row = document.createElement('div');
      codes.forEach((code, i) => {
        const bot = make('bot', '', () => {
          const at = CODES.indexOf(code);
          if (at === CODES.length - 1) save(codes.filter((_, k) => k !== i));
          else save(codes.map((c, k) => (k === i ? CODES[at + 1] : c)));
        }, `Bot ${code}`);
        if (BOSSES[code]) bot.disabled = true;
        bot.append(codeIcon(code, 84));
        row.append(bot);
      });
      if (codes.length < 7) row.append(make('bot plus', '+', () => save([...codes, '1']), 'Add bot'));
      waves.append(row);
    });
    bottom.append(tools, waves);
    this.root.replaceChildren(top, bottom);
  }

  destroy() {
    this.off.abort();
  }
}
