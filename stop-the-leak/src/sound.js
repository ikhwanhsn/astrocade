// All sound is synthesised at runtime with WebAudio. No audio files.
export class Sound {
  constructor() {
    this.on = true;
    this.ctx = null;
    this.master = null;
    this.hissGain = null;
    this.hissTarget = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
      // looping noise for the water hiss
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.6;
      this.hissGain = this.ctx.createGain();
      this.hissGain.gain.value = 0;
      src.connect(bp); bp.connect(this.hissGain); this.hissGain.connect(this.master);
      src.start();
      this.noiseBuf = buf;
    } catch (e) { this.ctx = null; }
  }

  setOn(on) {
    this.on = on;
    if (this.master) this.master.gain.value = on ? 0.9 : 0;
  }

  setHiss(level) {
    this.hissTarget = level;
    if (this.ctx && this.hissGain) {
      const t = this.ctx.currentTime;
      this.hissGain.gain.setTargetAtTime(level * 0.11, t, 0.08);
    }
  }

  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || !this.on) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }

  noise(dur, freq, q, vol, delay, type) {
    if (!this.ctx || !this.on || !this.noiseBuf) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q || 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.3, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  click() { this.tone(660, 0.07, 'triangle', 0.16); }
  plug(combo) {
    const step = Math.min(combo || 1, 12);
    const base = 300 + step * 38;
    this.tone(180, 0.09, 'sine', 0.5, 70);
    this.noise(0.11, 900, 0.9, 0.3);
    this.tone(base, 0.1, 'triangle', 0.24, base * 1.5, 0.02);
  }
  step() { this.tone(520, 0.07, 'square', 0.13, 700); }
  slip() { this.tone(320, 0.09, 'sine', 0.15, 190); }
  burst() {
    this.noise(0.7, 500, 0.4, 0.6, 0, 'lowpass');
    this.tone(240, 0.6, 'sawtooth', 0.35, 50);
    this.noise(0.5, 2400, 0.5, 0.25, 0.05);
  }
  clear() {
    const n = [523, 659, 784, 1047];
    n.forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.26, null, i * 0.085));
  }
  over() {
    const n = [392, 330, 262, 196];
    n.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.3, null, i * 0.16));
  }
  bonk() { this.tone(900, 0.07, 'square', 0.16, 1500); this.noise(0.08, 1800, 1.2, 0.18); }
  squeak() { this.tone(880, 0.09, 'sine', 0.11, 1400); }
  warn() { this.tone(980, 0.06, 'square', 0.1); }
  tool() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.22, null, i * 0.08)); }
  splash() { this.noise(0.35, 900, 0.5, 0.22); }
}
