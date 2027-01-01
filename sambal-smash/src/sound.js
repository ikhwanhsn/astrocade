// Small WebAudio synth: crunching, squishing, serving chimes and a soft pentatonic loop.
// No audio files are loaded.
export class Sfx {
  constructor() {
    this.ctx = null; this.master = null; this.noiseBuf = null;
    this.on = true; this.musicOn = true; this.musicClock = 0; this.step = 0; this.lastChop = 0;
  }

  ensure() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { this.ctx = new AC(); } catch (e) { return false; }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.on ? 0.55 : 0;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  resume() {
    if (!this.ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setOn(on) {
    this.on = on;
    if (this.master) this.master.gain.value = on ? 0.55 : 0;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  noise(dur, vol, type, f0, f1, q) {
    if (!this.on || !this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q || 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.03);
  }

  chop(power) {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastChop < 55) return;
    this.lastChop = now;
    const p = Math.min(1, power || 0.5);
    this.noise(0.07, 0.25 + p * 0.35, 'bandpass', 700 + Math.random() * 900, 240, 1.6);
    this.tone(110 + Math.random() * 40, 0.07, 'sine', 0.16 + p * 0.2, 60);
  }

  squish() {
    this.noise(0.14, 0.22, 'lowpass', 900, 260, 1);
    this.tone(220, 0.12, 'sine', 0.12, 90);
  }

  mash() {
    this.noise(0.22, 0.3, 'lowpass', 1600, 200, 0.8);
    this.tone(300, 0.18, 'triangle', 0.16, 80);
  }

  tick() { this.tone(880, 0.05, 'triangle', 0.12); }

  drop() {
    this.tone(360, 0.16, 'sine', 0.22, 880);
    this.noise(0.1, 0.16, 'bandpass', 1200, 2400, 2);
  }

  serveOk(level) {
    const base = level > 0.45 ? 523 : 392;
    this.tone(base, 0.12, 'triangle', 0.2);
    this.tone(base * 1.25, 0.12, 'triangle', 0.16);
    if (level > 0.45) { this.tone(base * 1.5, 0.16, 'triangle', 0.18); this.tone(base * 2, 0.22, 'sine', 0.14); }
  }

  serveBad() {
    this.tone(260, 0.18, 'sawtooth', 0.14, 130);
    this.noise(0.16, 0.16, 'lowpass', 600, 200, 1);
  }

  heartLost() {
    this.tone(180, 0.3, 'sawtooth', 0.16, 70);
    this.tone(90, 0.3, 'sine', 0.2, 50);
  }

  placeClear() {
    const notes = [392, 440, 523, 587, 659, 784, 880, 1046];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.34, 'triangle', 0.16), i * 95);
      setTimeout(() => this.tone(f * 2, 0.2, 'sine', 0.06), i * 95 + 10);
    });
  }

  flame() {
    this.noise(0.4, 0.22, 'bandpass', 300, 1500, 0.9);
  }

  // Soft pentatonic plucks; called from the game loop.
  update(dt, playing) {
    if (!this.on || !this.ctx || !this.musicOn) return;
    this.musicClock -= dt;
    if (this.musicClock <= 0) {
      this.musicClock = playing ? 0.34 : 0.6;
      const scale = [262, 294, 330, 392, 440, 523, 587, 659];
      const pat = playing ? [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1] : [0, 4, 2, 5, 0, 4, 2, 5];
      const n = scale[pat[this.step % pat.length]];
      this.step++;
      this.tone(n, 0.42, 'sine', 0.045);
      this.tone(n * 2, 0.18, 'triangle', 0.012);
      if (this.step % 4 === 0) this.noise(0.05, 0.025, 'lowpass', 300, 120, 1);
    }
  }
}
