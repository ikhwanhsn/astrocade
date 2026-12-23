// Small timeline: every animation is a promise that settles when its time is up.
export const ease = {
  line: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 3,
  both: (t) => t * t * (3 - 2 * t),
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};

export class Clock {
  constructor() {
    this.jobs = new Set();
    this.speed = 1;
    this.time = 0;
  }

  run(seconds, step, curve = ease.line) {
    return new Promise((done) => {
      this.jobs.add({ t: 0, seconds, step, curve, done });
      step(curve(0), 0);
    });
  }

  wait(seconds) {
    return this.run(seconds, () => {});
  }

  update(dt) {
    this.time += dt;
    for (const j of [...this.jobs]) {
      j.t += dt * this.speed;
      const u = j.seconds > 0 ? Math.min(1, j.t / j.seconds) : 1;
      j.step(j.curve(u), u);
      if (u >= 1) {
        this.jobs.delete(j);
        j.done();
      }
    }
  }

  clear() {
    this.jobs.clear();
  }
}
