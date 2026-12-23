// How each kind of piece travels and strikes. Every move is over in well under a second.
import { Color, Vector3 } from '../vendor/three.js';
import { ease } from './clock.js';
import { KINDS } from './army.js';
import { LENS, spot } from './stage.js';

const PLAYER = '#6db8ff';
const v = new Vector3();

export class Choreography {
  constructor(app) {
    this.app = app;
  }

  get stage() { return this.app.stage; }
  get clock() { return this.app.clock; }
  get fx() { return this.app.stage.fx; }

  hue(side) {
    return side > 0 ? PLAYER : this.stage.realm.blood;
  }

  light(at, color, power = 14, y = 0.9) {
    this.stage.flash.color.set(color);
    this.stage.flash.position.set(at.x, y, at.z);
    this.stage.flash.intensity = power;
  }

  // Moves piece to a square; victim, if any, breaks when it is struck.
  async move(piece, to, victim) {
    const { stage, app } = this;
    const from = piece.mesh.position.clone();
    const end = spot(to, new Vector3());
    const way = end.clone().sub(from);
    const push = way.clone().normalize().multiplyScalar(1.5);
    const hue = this.hue(piece.side);
    piece.busy = true;
    piece.fx.uFlash.value = 0;
    piece.square = to;
    let struck = !victim;
    const strike = () => {
      if (struck) return;
      struck = true;
      this.crush(victim, push, hue);
    };
    await this[KINDS[piece.kind]]({ piece, mesh: piece.mesh, from, end, way, far: way.length(), hue, strike, victim });
    strike();
    piece.mesh.position.copy(end);
    piece.mesh.rotation.set(0, piece.face, 0);
    piece.mesh.scale.setScalar(piece.size);
    piece.busy = false;
    stage.stir();
    if (victim) await app.clock.wait(0.12);
  }

  crush(victim, push, hue) {
    const { stage, fx, app } = this;
    const at = victim.mesh.position.clone();
    const own = this.hue(victim.side);
    const big = victim.kind > 1;
    app.sound.play('sfx_shatter', big ? 0.9 : 0.6, 1.15 - victim.kind * 0.06);
    window.lib.haptics.play(big ? 'thud' : { intensity: 0.8, sharpness: 0.4 });
    stage.shatter(victim, push, this.clock, big ? 1.05 : 0.85);
    fx.burst(at, big ? 46 : 28, own, { speed: 2.6, up: 3.2, size: 0.07, life: 0.75, power: 4 });
    fx.burst(at, 14, '#ffffff', { speed: 1.6, up: 2, size: 0.05, life: 0.4, power: 5 });
    fx.dust(at, 12, '#8a8078', 1.6);
    fx.ring(at, own, big ? 3 : 2.2, 0.5, 0, 2.8);
    fx.ring(at, hue, 1.6, 0.9, 2, 1.4);
    this.light(at, own, big ? 34 : 22);
    stage.shake = Math.max(stage.shake, big ? 1.5 : 0.9);
    // A breath of slow motion on the blow.
    this.clock.speed = 0.25;
    clearTimeout(this.slowed);
    this.slowed = setTimeout(() => { this.clock.speed = 1; }, 70);
    app.stirEnemy?.(victim.side);
  }

  // Two heavy hops, like a soldier in step.
  async pawn({ mesh, from, way, far, end, hue, strike }) {
    const hops = Math.max(1, Math.round(far / 1.1));
    let last = 0;
    await this.clock.run(0.2 + 0.17 * hops, (t) => {
      const u = t * hops;
      const k = Math.min(hops - 1, Math.floor(u));
      const w = u - k;
      mesh.position.copy(from).addScaledVector(way, (k + ease.both(w)) / hops);
      mesh.position.y = Math.sin(w * Math.PI) * 0.34;
      mesh.rotation.z = Math.sin(w * Math.PI) * (k % 2 ? -0.13 : 0.13);
      mesh.rotation.x = 0;
      this.stage.stir();
      if (k > last) { last = k; this.fx.dust(mesh.position, 6); this.app.sound.play('sfx_step', 0.4, 1.2); }
      if (t > 0.82) strike();
    });
    this.fx.dust(end, 12);
    this.fx.ring(end, hue, 1.5, 0.45, 0, 1.6);
    this.fx.burst(end, 8, hue, { speed: 1.2, up: 1.2, size: 0.045, life: 0.45, y: 0.05 });
    this.app.sound.play('sfx_step', 0.7, 1.05);
    window.lib.haptics.play('tap');
    this.stage.shake = Math.max(this.stage.shake, 0.18);
  }

  // Lifts, then lands like a dropped tower and ploughs a line of sparks on the way.
  async rook({ mesh, from, way, far, end, hue, strike }) {
    await this.clock.run(0.13, (t) => { mesh.position.y = 0.16 * t; this.stage.stir(); }, ease.out);
    const side = v.set(-way.z, 0, way.x).normalize().clone();
    await this.clock.run(0.13 + 0.055 * far, (t) => {
      mesh.position.copy(from).addScaledVector(way, t);
      mesh.position.y = 0.16 - 0.1 * t;
      mesh.rotation.x = 0;
      for (const s of [-0.3, 0.3]) {
        const p = mesh.position;
        this.fx.dot(p.x + side.x * s, 0.05, p.z + side.z * s, side.x * s * 5 - way.x * 0.4, 1 + Math.random() * 1.6, side.z * s * 5 - way.z * 0.4, 0.06, 0.45, '#ffc070', 4, 0, -5);
        this.fx.dot(p.x + side.x * s, 0.08, p.z + side.z * s, side.x * s * 2, 0.3, side.z * s * 2, 0.3, 0.7, '#8a8078', 0.14, 0.32, 0, 2.5);
      }
      this.stage.stir();
      if (t > 0.86) strike();
    }, ease.in);
    this.app.sound.play('sfx_slam', 0.8, 1);
    window.lib.haptics.play('thud');
    this.stage.shake = Math.max(this.stage.shake, 1.0);
    this.fx.ring(end, hue, 3.1, 0.55, 0, 2.6);
    this.fx.ring(end, '#ffb060', 2.1, 0.9, 2, 1.1);
    this.fx.dust(end, 22, '#8a8078', 2.4);
    this.fx.burst(end, 16, '#ffc070', { speed: 2.6, up: 1.8, size: 0.05, life: 0.5, y: 0.05, power: 4 });
    this.light(end, hue, 14, 0.5);
    await this.clock.run(0.12, (t) => { mesh.position.y = 0.06 * (1 - t); mesh.scale.y = 1 - 0.1 * Math.sin(t * Math.PI); });
  }

  // A high leap with a comet tail; lightning marks the landing.
  async knight({ piece, mesh, from, way, end, hue, strike }) {
    this.app.sound.play('sfx_leap', 0.8, 1);
    await this.clock.run(0.1, (t) => { mesh.scale.y = piece.size * (1 - 0.14 * t); this.stage.stir(); }, ease.out);
    await this.clock.run(0.42, (t) => {
      mesh.position.copy(from).addScaledVector(way, ease.both(t));
      mesh.position.y = Math.sin(t * Math.PI) * 1.7;
      mesh.rotation.x = 0;
      mesh.rotation.y = piece.face + Math.sin(t * Math.PI) * 0.5;
      mesh.scale.y = piece.size * (1 + 0.12 * Math.sin(t * Math.PI));
      const p = mesh.position;
      for (let i = 0; i < 3; i++) this.fx.dot(p.x + (Math.random() - 0.5) * 0.3, p.y + 0.3 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * 0.3, 0, 0.2, 0, 0.14, 0.42, hue, 1.8);
      this.stage.stir();
      if (t > 0.95) strike();
    });
    const sky = new Vector3(end.x + 0.5, 4.2, end.z - 0.6);
    this.fx.bolt(sky, end, hue, 0.3);
    this.fx.bolt(sky.clone().setX(end.x - 0.6), end, hue, 0.22);
    this.fx.ring(end, hue, 2.5, 0.5, 0, 2.6);
    this.fx.ring(end, hue, 1.7, 0.8, 2, 1.8);
    this.fx.burst(end, 18, hue, { speed: 2.2, up: 2, size: 0.055, life: 0.5, y: 0.05, power: 4 });
    this.fx.dust(end, 10);
    this.light(end, hue, 26);
    window.lib.haptics.play('thud');
    this.stage.shake = Math.max(this.stage.shake, 0.8);
    await this.clock.run(0.12, (t) => { mesh.scale.y = piece.size * (1 - 0.16 * Math.sin(t * Math.PI)); });
  }

  // Burns away into a streak of light and re-forms at the far end.
  async bishop({ piece, mesh, from, end, way, far, hue, strike }) {
    this.app.sound.play('sfx_glide', 0.75, 1.05);
    piece.fx.uFire.value.set(hue);
    this.fx.ring(from, hue, 1.5, 0.6, 1, 1.4);
    await this.clock.run(0.2, (t) => { piece.fx.uBurn.value = t; mesh.position.y = 0.1 * t; this.stage.stir(); });
    mesh.visible = false;
    const a = from.clone().setY(0.6);
    const b = end.clone().setY(0.6);
    this.fx.bolt(a, b, hue, 0.3);
    await this.clock.run(0.07 + 0.03 * far, (t) => {
      const x = from.x + way.x * t;
      const z = from.z + way.z * t;
      for (let i = 0; i < 6; i++) this.fx.dot(x + (Math.random() - 0.5) * 0.24, 0.15 + Math.random() * 1.1, z + (Math.random() - 0.5) * 0.24, 0, 0.35, 0, 0.13, 0.5, hue, 2.2, 0, 0, 1, 3);
    });
    strike();
    mesh.visible = true;
    mesh.position.copy(end);
    this.fx.pillar(end, hue, 0.36, 2.6, 0.55, 1.4);
    this.fx.ring(end, hue, 1.8, 0.7, 1, 1.8);
    this.light(end, hue, 14);
    window.lib.haptics.play('tap');
    await this.clock.run(0.2, (t) => { piece.fx.uBurn.value = 1 - t; this.stage.stir(); });
    piece.fx.uBurn.value = 0;
  }

  // Rises in a whirl, crosses the board as a storm.
  async queen({ piece, mesh, from, end, way, far, hue, strike }) {
    this.app.sound.play('sfx_storm', 0.85, 1);
    const whirl = (p, n, r) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283;
        this.fx.dot(p.x + Math.cos(a) * r, Math.random() * 1.4, p.z + Math.sin(a) * r, -Math.sin(a) * 2.4, 0.8, Math.cos(a) * 2.4, 0.09, 0.5, hue, 2.6, 0, 0, 0.6, 5);
      }
    };
    await this.clock.run(0.16, (t) => { mesh.position.y = 0.35 * t; whirl(mesh.position, 3, 0.4); this.stage.stir(); }, ease.out);
    await this.clock.run(0.2 + 0.03 * far, (t) => {
      mesh.position.copy(from).addScaledVector(way, t);
      mesh.position.y = 0.35;
      mesh.rotation.y = piece.face + t * Math.PI * 2;
      whirl(mesh.position, 5, 0.34);
      this.stage.stir();
      if (t > 0.85) strike();
    }, ease.both);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.283 + Math.random();
      this.fx.bolt(end.clone().setY(1.5), new Vector3(end.x + Math.cos(a) * 1.1, 0.02, end.z + Math.sin(a) * 1.1), hue, 0.3);
    }
    this.fx.ring(end, hue, 3.2, 0.6, 0, 2.8);
    this.fx.ring(end, hue, 2, 0.9, 1, 2);
    this.fx.burst(end, 24, hue, { speed: 2.6, up: 2.4, size: 0.06, life: 0.6, power: 4, swirl: 3 });
    this.light(end, hue, 30);
    window.lib.haptics.play('thud');
    this.stage.shake = Math.max(this.stage.shake, 0.8);
    await this.clock.run(0.12, (t) => { mesh.position.y = 0.35 * (1 - t); this.stage.stir(); }, ease.in);
  }

  // One slow step inside a circle of runes.
  async king({ piece, mesh, from, way, end, hue, strike }) {
    this.app.sound.play('sfx_royal', 0.7, 1);
    this.fx.ring(from, hue, 1.9, 0.7, 1, 1.8);
    await this.clock.run(0.42, (t) => {
      mesh.position.copy(from).addScaledVector(way, ease.both(t));
      mesh.position.y = Math.sin(t * Math.PI) * 0.14;
      mesh.rotation.z = Math.sin(t * Math.PI * 2) * 0.05;
      piece.fx.uFlash.value = Math.sin(t * Math.PI) * 0.35;
      this.stage.stir();
      if (t > 0.8) strike();
    });
    piece.fx.uFlash.value = 0;
    this.fx.ring(end, hue, 2.4, 0.8, 1, 2.4);
    this.fx.ring(end, hue, 1.8, 0.5, 0, 1.8);
    this.fx.pillar(end, hue, 0.44, 2.2, 0.6, 0.9);
    this.fx.dust(end, 10);
    this.light(end, hue, 12);
    window.lib.haptics.play('tap');
    this.stage.shake = Math.max(this.stage.shake, 0.35);
  }

  // The king steps aside while the rook vaults over it.
  async castle(king, rook, kingTo, rookTo) {
    const a = rook.mesh.position.clone();
    const b = spot(rookTo, new Vector3());
    rook.busy = true;
    rook.square = rookTo;
    const hue = this.hue(king.side);
    const jump = this.clock.run(0.5, (t) => {
      rook.mesh.position.lerpVectors(a, b, ease.both(t));
      rook.mesh.position.y = Math.sin(t * Math.PI) * 2;
      this.stage.stir();
    }).then(() => {
      rook.mesh.position.copy(b);
      rook.busy = false;
      this.app.sound.play('sfx_slam', 0.7, 1.1);
      this.fx.ring(b, hue, 2.8, 0.55, 0, 2.4);
      this.fx.dust(b, 16);
      this.stage.shake = 0.8;
    });
    await Promise.all([this.move(king, kingTo), jump]);
  }

  // The pawn goes up in a column of light and a queen steps out.
  async crown(pawn, make) {
    const { stage, fx, app } = this;
    const at = pawn.mesh.position.clone();
    const hue = pawn.side > 0 ? '#ffd98a' : stage.realm.blood;
    app.sound.play('sfx_crown', 0.9, 1);
    window.lib.haptics.play('success');
    fx.pillar(at, hue, 0.55, 7, 1.5, 3);
    fx.ring(at, hue, 3.4, 1.3, 1, 3);
    pawn.busy = true;
    pawn.fx.uFire.value.set(hue);
    await this.clock.run(0.4, (t) => {
      pawn.fx.uBurn.value = t;
      pawn.mesh.position.y = 0.5 * t;
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; fx.dot(at.x + Math.cos(a) * 0.6, 0.1, at.z + Math.sin(a) * 0.6, -Math.cos(a), 3, -Math.sin(a), 0.08, 0.7, hue, 3.5, 0, 0, 0.5, 4); }
      stage.stir();
    });
    stage.remove(pawn);
    const queen = make();
    queen.busy = true;
    queen.fx.uFire.value.set(hue);
    this.light(at, hue, 40, 1.4);
    stage.shake = 1.2;
    fx.ring(at, hue, 4.2, 0.8, 0, 3.2);
    fx.burst(at, 50, hue, { speed: 3, up: 3.4, size: 0.07, life: 1, power: 4, swirl: 2 });
    await this.clock.run(0.45, (t) => {
      queen.fx.uBurn.value = 1 - t;
      queen.mesh.position.y = 0.5 * (1 - t);
      queen.mesh.rotation.y = queen.face + (1 - t) * 3;
      stage.stir();
    }, ease.out);
    queen.fx.uBurn.value = 0;
    queen.mesh.position.y = 0;
    queen.mesh.rotation.y = queen.face;
    queen.busy = false;
    return queen;
  }

  async check(king) {
    const { stage, fx, app } = this;
    const at = king.mesh.position;
    const { hurt, hue } = stage.post.final.uniforms;
    hue.value.set(king.side > 0 ? '#ff1020' : PLAYER);
    app.sound.play('sfx_check', 0.8, 1);
    window.lib.haptics.play('warning');
    fx.ring(at, king.side > 0 ? '#ff2030' : '#8fd0ff', 3.6, 0.8, 0, 3);
    fx.ring(at, king.side > 0 ? '#ff2030' : '#8fd0ff', 2.2, 1.1, 1, 2.6);
    king.fx.uFire.value.set(king.side > 0 ? '#ff2030' : '#8fd0ff');
    this.light(at, king.side > 0 ? '#ff2030' : '#8fd0ff', 20);
    await this.clock.run(0.5, (t) => {
      hurt.value = Math.sin(t * Math.PI) * 0.9;
      king.fx.uFlash.value = Math.sin(t * Math.PI) * 1.4;
    });
    hurt.value = 0;
    king.fx.uFlash.value = 0;
  }

  camera(at, look, seconds, curve = ease.both) {
    const { view3 } = this.stage;
    const pos = at.clone().sub(look).multiplyScalar(LENS).add(look);
    return this.glide(pos, look, seconds, curve);
  }

  glide(pos, look, seconds, curve = ease.both) {
    const { view3 } = this.stage;
    const p = view3.pos.clone();
    const l = view3.look.clone();
    return this.clock.run(seconds, (t) => { view3.pos.lerpVectors(p, pos, t); view3.look.lerpVectors(l, look, t); }, curve);
  }

  back(seconds = 0.7) {
    return this.glide(this.stage.home.pos, this.stage.home.look, seconds);
  }

  // The camera closes in, the beaten king splits, and its army falls after it.
  async fall(king) {
    const { stage, fx, app } = this;
    const at = king.mesh.position.clone();
    const hue = this.hue(king.side);
    app.sound.play('sfx_fall', 1, 1);
    const near = at.clone().add(new Vector3(at.x > 0 ? -1.2 : 1.2, 3.0, 6.4));
    this.camera(near, at.clone().setY(0.85), 0.75);
    king.busy = true;
    king.fx.uFire.value.set(hue);
    await this.clock.run(0.85, (t) => {
      king.fx.uFlash.value = t * t * 1.1;
      king.mesh.position.x = at.x + Math.sin(t * 90) * 0.025 * t;
      king.mesh.position.z = at.z + Math.cos(t * 77) * 0.02 * t;
      stage.shake = Math.max(stage.shake, t * 0.5);
      if (Math.random() < 0.5) fx.burst(at, 2, hue, { speed: 1, up: 2, size: 0.06, life: 0.5, y: 1 });
      stage.stir();
    });
    window.lib.haptics.play([{ intensity: 1, sharpness: 0.2 }, { intensity: 0.7, duration: 350 }]);
    fx.pillar(at, hue, 0.6, 8, 1.2, 1.3);
    fx.ring(at, hue, 6, 1, 0, 2.4);
    fx.ring(at, '#ffffff', 3.5, 0.5, 0, 1.4);
    fx.burst(at, 90, hue, { speed: 3.6, up: 4.5, size: 0.06, life: 1.1, power: 3 });
    this.light(at, hue, 30, 1.2);
    stage.shake = 2.4;
    this.clock.speed = 0.35;
    setTimeout(() => { this.clock.speed = 1; }, 300);
    const { warp } = stage.post.final.uniforms;
    this.clock.run(0.7, (t) => { warp.value = (1 - t) * 0.9; });
    stage.shatter(king, new Vector3(0, 0, king.side > 0 ? 0.6 : -0.6), this.clock, 1.3);
    const rest = [...stage.pieces].filter((p) => p.side === king.side).sort((x, y) => x.mesh.position.distanceTo(at) - y.mesh.position.distanceTo(at));
    await this.clock.wait(0.35);
    for (const p of rest) {
      const q = p.mesh.position.clone();
      fx.burst(q, 14, hue, { speed: 1.6, up: 2.4, size: 0.06, life: 0.7 });
      fx.ring(q, hue, 1.8, 0.5, 0, 1.6);
      stage.shatter(p, q.clone().sub(at).normalize(), this.clock, 0.9);
      await this.clock.wait(0.07);
    }
    await this.clock.wait(0.45);
  }

  // Pieces burn into being, nearest ranks first.
  async rise(pieces, hue, seconds = 0.6, gap = 0.07) {
    for (const p of pieces) { p.busy = true; p.fx.uBurn.value = 1; p.mesh.visible = true; }
    await Promise.all(pieces.map(async (p, i) => {
      await this.clock.wait(i * gap);
      p.fx.uFire.value.set(hue);
      this.fx.ring(p.mesh.position, hue, 1.5, 0.7, p.kind > 4 ? 1 : 0, 1.6);
      if (p.side < 0) this.fx.burst(p.mesh.position, 7, hue, { speed: 0.8, up: 2.2, size: 0.055, life: 0.8, y: 0.05, pull: 0 });
      await this.clock.run(seconds, (t) => {
        p.fx.uBurn.value = 1 - t;
        p.mesh.position.y = -0.28 * (1 - ease.out(t));
        this.stage.stir();
      });
      p.fx.uBurn.value = 0;
      p.mesh.position.y = 0;
      p.busy = false;
    }));
  }
}

export const tone = (c) => new Color(c);
