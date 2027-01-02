// Edit mode: drag the sun, tap an opening stone to change it, step through places and set when each one opens.
import { ICONS } from './icons.js';
import { COMMON, ROCKTYPES } from './minerals.js';
import { PLACES, PLACE_IDS } from './places.js';
import { makeShape } from './shapes.js';

const FORMS = ['slab', 'loaf', 'block', 'wedge', 'egg', 'shard'];

export class Editor {
  constructor(app) {
    this.app = app;
    this.config = app.config;
    this.at = 0;
    this.serial = 0;
    for (const id of PLACE_IDS) this.config.places[id] ||= { unlock: 0, sun: PLACES[id].sun, light: 1 };
    this.config.opening ||= [];
  }

  get place() {
    return this.config.places[PLACE_IDS[this.at]];
  }

  async open() {
    const { app } = this;
    await app.goTo(PLACE_IDS[this.at]);
    app.standTower();
    const { stage } = app;
    stage.plank.visible = true;
    stage.pole.visible = false;
    stage.zoom = 1.1;
    stage.focus = 2;
    this.tray();
    this.draw();
    const view = document.getElementById('view');
    this.tap = (e) => {
      const r = view.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 720;
      const y = ((e.clientY - r.top) / r.height) * 1280;
      if (y > 940 && y < 1130) this.change(Math.min(2, Math.floor(x / 240)));
    };
    view.addEventListener('pointerdown', this.tap);
    app.unlisten = () => view.removeEventListener('pointerdown', this.tap);
  }

  tray() {
    const { stage } = this.app;
    for (const s of this.stones || []) stage.discard(s);
    this.stones = [0, 1, 2].map((i) => {
      const o = (this.config.opening[i] ||= { form: 'slab', type: 'granite' });
      return { id: `edit-${++this.serial}`, type: ROCKTYPES[o.type] ? o.type : 'granite', shape: makeShape(o.form, 900 + i * 7 + FORMS.indexOf(o.form)) };
    });
    this.stones.forEach((s, i) => stage.rest(s, i, 0));
    const { update } = stage;
    if (!this.hooked) {
      this.hooked = true;
      stage.update = (dt) => {
        update.call(stage, dt);
        this.stones.forEach((s, i) => stage.rest(s, i, 0));
      };
    }
  }

  // Each tap moves to the next shape; after the last shape the rock changes too.
  change(i) {
    const o = this.config.opening[i];
    const next = (FORMS.indexOf(o.form) + 1) % FORMS.length;
    o.form = FORMS[next];
    if (!next) {
      const types = [...new Set(Object.values(COMMON).flat().map(([t]) => t))];
      o.type = types[(types.indexOf(o.type) + 1) % types.length];
    }
    this.tray();
  }

  // The sun handle: left to right is the direction, up and down the height, lower half means behind the player.
  knob() {
    const [x, y, z] = this.place.sun;
    return { x: 360 + (Math.atan2(x, 1.2) / 0.9) * 300, y: 420 - (y / Math.hypot(x, y, z)) * 300 };
  }

  draw() {
    const ui = document.getElementById('ui');
    const id = PLACE_IDS[this.at];
    const k = this.knob();
    ui.innerHTML = `<div class="screen edit"><div class="knob" style="left:${k.x}px;top:${k.y}px">${ICONS.sun}</div>
      <div class="bar2"><button class="round" data-e="prev" aria-label="Previous place">${ICONS.back}</button><button class="round" data-e="less" aria-label="Opens sooner">−</button>
      <b>${PLACES[id].name}<span>${this.place.unlock} m</span></b>
      <button class="round" data-e="more" aria-label="Opens later">+</button><button class="round" data-e="next" aria-label="Next place" style="transform:scaleX(-1)">${ICONS.back}</button></div></div>`;
    ui.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => this.press(b.dataset.e)));
    const knob = ui.querySelector('.knob');
    knob.onpointerdown = (e) => {
      knob.setPointerCapture(e.pointerId);
      this.dragging = true;
    };
    knob.onpointerup = () => (this.dragging = false);
    knob.onpointermove = (e) => {
      if (!this.dragging) return;
      const r = ui.getBoundingClientRect();
      const px = Math.max(60, Math.min(660, ((e.clientX - r.left) / r.width) * 720));
      const py = Math.max(130, Math.min(405, ((e.clientY - r.top) / r.height) * 1280));
      knob.style.left = `${px}px`;
      knob.style.top = `${py}px`;
      const up = (420 - py) / 300;
      const side = Math.tan(((px - 360) / 300) * 0.9) * 1.2;
      const z = this.place.sun[2] < 0 ? -0.5 : 0.45;
      const flat = Math.sqrt(Math.max(0.01, 1 - up * up)) / Math.hypot(side, z);
      this.place.sun = [side * flat, up, z * flat].map((v) => Math.round(v * 1000) / 1000);
      this.app.stage.aimSun(this.place.sun);
    };
  }

  async press(what) {
    if (this.busy) return;
    if (what === 'less' || what === 'more') {
      if (this.at) this.place.unlock = Math.max(0, this.place.unlock + (what === 'more' ? 1 : -1));
      this.draw();
      return;
    }
    this.busy = true;
    this.at = (this.at + (what === 'next' ? 1 : PLACE_IDS.length - 1)) % PLACE_IDS.length;
    await this.app.goTo(PLACE_IDS[this.at]);
    this.busy = false;
    this.draw();
  }
}
