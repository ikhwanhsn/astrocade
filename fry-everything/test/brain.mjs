// How a simulated player thinks: it sees the wok a moment late, picks a spot and moves there at its own speed.
export const SKILLS = { clumsy: { v: 7, err: 1.2, sweep: 7, idle: 0.35 }, newcomer: { v: 11, err: 0.6, sweep: 5, idle: 0.15 }, casual: { v: 16, err: 0.35, sweep: 5, idle: 0.05 }, good: { v: 26, err: 0.15, sweep: 6, idle: 0 }, scrub: { v: 16, scrub: true, idle: 0 } };
const PALE = 0.9;

export class Brain {
  constructor(skill, lag = 0.3, rnd = Math.random) { this.s = SKILLS[skill]; this.lag = lag; this.rnd = rnd; this.x = 0; this.z = 2; this.q = []; this.goal = null; this.t = 0; }
  reset() { this.q.length = 0; this.goal = null; }
  // things: { x, z, puff, cook, kind, drop }; giant: the big one is in the wok. Returns where the skimmer should be.
  move(dt, things, giant) {
    const { s, rnd } = this; this.t += dt; const { t } = this; this.q.push({ t, things, giant }); while (this.q.length > 1 && this.q[0].t < t - this.lag) this.q.shift(); const see = this.q[0];
    if (s.scrub) { const a = t * 3.1; const r = 3.6 + 2.2 * Math.sin(t * 1.7); this.goal = [Math.cos(a) * r, Math.sin(a * 1.3) * r]; }
    else if (see.giant) { const a = t * 9; this.goal = [Math.cos(a) * 1.8, Math.sin(a) * 1.8]; }
    else if (!this.goal || Math.hypot(this.goal[0] - this.x, this.goal[1] - this.z) < 0.25) {
      if (this.goal && this.goal.next) this.goal = this.goal.next; else if (rnd() < s.idle * 0.12) { this.goal = [this.x, this.z]; this.goal.wait = t + 0.6; } else {
        const e = () => (rnd() - 0.5) * 2 * s.err; const ice = see.things.find((o) => o.kind === 'ice'); const ok = (o) => !ice || Math.hypot(o.x - ice.x, o.z - ice.z) > 1.8; const ripe = see.things.filter((o) => ((o.puff && o.cook >= PALE) || o.lit) && ok(o)); const raw = see.things.filter((o) => !o.puff && !o.lit && o.kind !== 'ice' && o.drop <= 0 && ok(o)); const old = ripe.filter((o) => o.cook > 4.5 || o.lit);
        const near = (l) => l.sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
        if (ripe.length >= s.sweep || old.length || !raw.length) { const o = near(old.length ? old : ripe.slice()); if (o) { const d = Math.hypot(o.x, o.z) + 0.01; const c = Math.max(0, d - 1.6) / d; this.goal = [o.x * c + e(), o.z * c + e()]; this.goal.next = [(o.x / d) * 5.5 + e(), (o.z / d) * 5.5 + e()]; } else this.goal = null; } else { const o = near(raw); this.goal = [o.x + e(), o.z + e()]; }
      }
    }
    const { goal } = this; if (goal && !(goal.wait > t)) { if (goal.wait) this.goal = null; else { const dx = goal[0] - this.x; const dz = goal[1] - this.z; const d = Math.hypot(dx, dz); const m = Math.min(d, s.v * dt); if (d) { this.x += (dx / d) * m; this.z += (dz / d) * m; } } }
    return [this.x, this.z];
  }
}
export const seen = (things) => things.map((o) => ({ x: o.x, z: o.z, puff: o.puff, cook: o.cook, kind: o.kind, drop: o.drop, lit: o.lit }));
