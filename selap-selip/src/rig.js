// The player's bike and rider: a handful of parts that lean, steer, dive and fall.
import { Group, Mesh, Vector4 } from '../vendor/three.js';
import { shape } from './flock.js';
import { linear, material } from './look.js';

const parts = {};
const get = (name) => (parts[name] ||= shape(name));

export const PAINTS = { merah: '#e0322a', biru: '#1f6fc4', kuning: '#f7b91c', hijau: '#1f9e6a', putih: '#f1ede2', hitam: '#23252b' };

export class Rig {
  constructor(scene) {
    this.root = new Group();
    this.tilt = new Group();
    this.root.add(this.tilt);
    this.steer = new Group();
    this.steer.position.set(0, 0.9, -0.42);
    this.torso = new Group();
    this.head = new Group();
    this.head.position.set(0, 1.6, 0.03);
    this.tilt.add(this.steer, this.torso);
    this.torso.add(this.head);
    scene.add(this.root);
    this.meshes = [];
    this.wheels = [];
    this.roll = 0; this.fallen = 0; this.spin = 0; this.dive = 0; this.turn = 0;
  }

  part(name, into, at = [0, 0, 0]) {
    const mats = ['main', 'mirror', 'shade'].map((pass) => material({ rig: true, pass }));
    const g = new Group();
    g.position.set(...at);
    into.add(g);
    const list = mats.map((m, i) => { const mesh = new Mesh(get(name), m); mesh.frustumCulled = false; mesh.renderOrder = [2, 0, 5][i]; g.add(mesh); return mesh; });
    const p = { g, list, mats };
    this.meshes.push(p);
    return p;
  }

  wear({ bike, paint, helmet, helmetInk, shirt, wet }) {
    const key = [bike, paint, helmet, helmetInk, shirt, wet].join();
    if (key === this.key) return;
    this.key = key;
    for (const p of this.meshes) { p.g.parent.remove(p.g); for (const m of p.mats) m.dispose(); }
    this.meshes = [];
    const ink = (p, hex) => { const c = linear(hex); for (const m of p.mats) m.uniforms.uInk.value = new Vector4(c.r, c.g, c.b, 0); return p; };
    this.body = ink(this.part('motor_' + bike, this.tilt), paint);
    this.bars = ink(this.part('setang_' + bike, this.steer), paint);
    this.wheels = [this.part('roda', this.steer, [0, 0.285 - 0.9, -0.66 + 0.42]), this.part('roda', this.tilt, [0, 0.285, 0.6])];
    this.man = ink(this.part(wet ? 'rider_ponco' : 'rider', this.torso), wet ? '#f0a51c' : shirt);
    this.arms = ink(this.part(wet ? 'lengan_ponco' : 'lengan', this.torso), wet ? '#f0a51c' : shirt);
    this.hat = ink(this.part('helm_' + helmet, this.head), helmetInk);
  }

  pose(sim, dt, { wetRoad, shade, firstPerson, show = true }) {
    const k = Math.min(1, dt * 12);
    const down = sim.state === 'jatuh' || sim.state === 'habis';
    const want = down ? 0 : -sim.vx * 0.085 * Math.min(1, 0.4 + sim.v / 12);
    this.roll += (want - this.roll) * k;
    this.fallen += ((down ? 1 : 0) - this.fallen) * Math.min(1, dt * (down ? 7 : 5));
    this.turn += ((down ? 0.5 : -sim.vx * 0.05) - this.turn) * k;
    this.dive += ((sim.braking && sim.v > 1 ? 1 : 0) - this.dive) * Math.min(1, dt * 9);
    this.spin -= (sim.v * dt) / 0.285;
    const shake = sim.wobble > 0 ? Math.sin(sim.t * 42) * sim.wobble * 0.16 : 0;
    const swing = sim.sway > 0 && !down ? Math.sin(sim.t * 11) * Math.min(1, sim.sway) * 0.11 : 0;
    const hop = sim.air > 0 ? Math.sin(Math.min(1, sim.air / 0.55) * Math.PI) * (sim.air > 0.21 ? 0.42 : 0.1) : 0;
    const idle = sim.v < 0.6 && !down ? 0.07 : 0;
    this.root.position.set(sim.x, hop, 0);
    this.root.rotation.set(hop * 0.35 - this.dive * 0.035, -sim.vx * 0.035 + this.fallen * 0.5, 0);
    this.tilt.rotation.z = this.roll + shake + swing + idle + this.fallen * 1.32;
    this.steer.rotation.y = this.turn + shake * 0.8 - swing;
    this.torso.rotation.set(-this.dive * 0.07 + (sim.v < 1 ? 0 : -0.03), 0, -this.roll * 0.3);
    this.torso.position.y = this.dive * 0.0 + Math.abs(Math.sin(sim.t * 9)) * 0.004 * Math.min(1, sim.v / 5);
    this.head.rotation.set(0.06 + this.dive * 0.1, -sim.vx * 0.05, -this.roll * 0.55);
    for (const w of this.wheels) w.g.rotation.x = this.spin;
    const bits = (sim.braking ? 1 : 0);
    this.body.mats[0].uniforms.uInk.value.w = bits;
    this.body.mats[1].uniforms.uInk.value.w = bits;
    const blink = sim.ghost > 0 && Math.sin(sim.t * 26) > 0.2 ? 0.45 : 1;
    this.root.visible = show;
    for (const p of this.meshes) {
      p.list[1].visible = wetRoad; p.list[2].visible = shade;
      p.mats[0].uniforms.uFade.value = blink;
      p.g.visible = !(firstPerson && (p === this.man || p === this.hat));
    }
  }
}
