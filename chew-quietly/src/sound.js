// All sound is synthesized in code with WebAudio, so the game ships with no audio downloads.
// The chalk scratch is the game's most important sound: when it stops, the teacher is about to turn.
export class Sound {
  constructor() {
    this.ctx = null; this.on = true; this.lastChomp = 0; this.chalkLevel = 0; this.chalkTarget = 0;
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // continuous chalk scratch
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 1.1;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      const lfo = this.ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 9;
      const lg = this.ctx.createGain(); lg.gain.value = 0.035;
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
      this.chalkGain = g; this.chalkFilter = f;
    } catch (e) { this.ctx = null; }
  }
  apply() { if (this.master) this.master.gain.value = this.on ? 0.8 : 0; }
  setOn(v) { this.on = !!v; this.apply(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended' && this.ctx.resume) { try { this.ctx.resume(); } catch (e) { /* ignore */ } } }
  // chalk level 0..1 (writing = 1, stopped = 0)
  chalk(level) {
    this.chalkTarget = level;
    if (!this.chalkGain || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      this.chalkGain.gain.setTargetAtTime(this.on ? level * 0.075 : 0, t, 0.03);
      this.chalkFilter.frequency.setTargetAtTime(1850 + level * 500, t, 0.05);
    } catch (e) { /* ignore */ }
  }
  tone(type, f0, f1, dur, gain, delay) {
    if (!this.ctx || !this.on) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  burst(dur, gain, freq, q, delay) {
    if (!this.ctx || !this.on || !this.noise) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      s.playbackRate.value = 1 + Math.random() * 0.4;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  chomp(pitch) {
    const p = pitch || 0;
    this.burst(0.075, 0.24, 850 + p * 230, 1.3);
    this.tone('sine', 150 + p * 22, 68, 0.085, 0.2);
  }
  gulp() {
    this.tone('sine', 300, 95, 0.19, 0.34);
    this.tone('triangle', 140, 60, 0.22, 0.2, 0.02);
    this.burst(0.06, 0.12, 420, 2, 0.16);
  }
  warn() {
    this.tone('square', 620, 720, 0.07, 0.07);
    this.tone('square', 880, 990, 0.07, 0.08, 0.09);
  }
  caught() {
    this.tone('sawtooth', 420, 110, 0.42, 0.22);
    this.tone('square', 311, 190, 0.36, 0.12, 0.03);
    this.burst(0.22, 0.28, 600, 0.8);
  }
  phew() {
    this.burst(0.28, 0.14, 1300, 0.7);
    this.tone('sine', 760, 520, 0.16, 0.07);
  }
  snackDone(lap) {
    const base = 523 + (lap || 0) * 40;
    [0, 4, 7, 12].forEach((n, i) => this.tone('triangle', base * Math.pow(2, n / 12), null, 0.16, 0.2, i * 0.07));
    this.burst(0.2, 0.1, 2400, 1.4, 0.26);
  }
  tick() { this.tone('triangle', 880, 660, 0.05, 0.09); }
  pick() { this.tone('triangle', 660, 990, 0.14, 0.15); this.tone('triangle', 990, 1320, 0.12, 0.1, 0.07); }
  over() {
    [440, 415, 392, 330].forEach((f, i) => this.tone('sawtooth', f, f * 0.94, 0.26, 0.14, i * 0.2));
    this.tone('sine', 110, 70, 0.6, 0.18, 0.1);
  }
  startBlip() { this.tone('triangle', 520, 780, 0.11, 0.16); this.tone('triangle', 780, 1040, 0.13, 0.12, 0.08); }
  heart() { [0, 5, 9].forEach((n, i) => this.tone('sine', 620 * Math.pow(2, n / 12), null, 0.14, 0.13, i * 0.06)); }
  closeCall() { this.tone('triangle', 990, 1320, 0.1, 0.1); }
  step() { this.burst(0.05, 0.08, 300, 1); }
}
