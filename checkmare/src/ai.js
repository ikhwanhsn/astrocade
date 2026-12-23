// Runs the computer player in a worker so the board never stutters while it thinks.
import { createEngine } from './engine.js';

function listen(create) {
  const engine = create();
  self.onmessage = ({ data }) => {
    if (data.forget) { engine.forget(); return; }
    engine.load(data.state);
    self.postMessage({ id: data.id, ...engine.think(data.brain) });
  };
  self.postMessage({ ready: true });
}

export class Mind {
  constructor() {
    this.waiting = new Map();
    this.serial = 0;
    try {
      // __name is what some bundlers wrap functions in; the worker needs its own.
      const url = URL.createObjectURL(new Blob([`var __name=(f)=>f;(${listen})(${createEngine})`], { type: 'text/javascript' }));
      this.worker = new Worker(url);
      this.worker.onmessage = ({ data }) => {
        if (data.ready) { this.ready = true; return; }
        this.waiting.get(data.id)?.done(data);
        this.waiting.delete(data.id);
      };
      this.worker.onerror = () => this.local();
    } catch {
      this.worker = null;
    }
  }

  // Where workers are not allowed, think on the page itself, but only briefly.
  local() {
    this.worker?.terminate();
    this.worker = null;
    for (const { job, done } of this.waiting.values()) done(this.here(job));
    this.waiting.clear();
  }

  here({ state, brain }) {
    this.engine ||= createEngine();
    this.engine.load(state);
    return this.engine.think({ ...brain, ms: Math.min(brain.ms, 90) });
  }

  think(state, brain) {
    const job = { id: ++this.serial, state, brain };
    if (!this.worker) return new Promise((done) => setTimeout(() => done(this.here(job)), 30));
    return new Promise((done) => {
      this.waiting.set(job.id, { job, done });
      this.worker.postMessage(job);
      if (!this.ready) setTimeout(() => { if (!this.ready && this.worker) this.local(); }, 4000);
    });
  }

  forget() {
    this.worker?.postMessage({ forget: true });
  }

  stop() {
    this.worker?.terminate();
    this.waiting.clear();
  }
}
