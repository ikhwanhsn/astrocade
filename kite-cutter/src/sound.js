// A tiny WebAudio synth: string swishes, snaps, a dive warning and a soft gamelan-flavoured loop.
// No audio files are loaded, so the game stays small.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.on = true;
    this.musicOn = true;
    this.musicClock = 0;
    this.step = 0;
    this.placeStrength = 0;
    this.lastCut = 0;
  }

  ensure() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
    } catch (e) {
      return false;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.on ? 0.5 : 0;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 0.5);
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
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  }

  tone(freq, dur, type, vol, slideTo, when) {
    if (!this.on || !this.ctx) return;
    const t = (when || 0) + this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  noise(dur, vol, type, f0, f1, q, when) {
    if (!this.on || !this.ctx || !this.noiseBuf) return;
    const t = (when || 0) + this.ctx.currentTime;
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
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t, Math.random() * 0.2);
    s.stop(t + dur + 0.03);
  }

  // The money sound: a glassy slice that climbs with the combo.
  cut(combo) {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastCut < 40) return;
    this.lastCut = now;
    const c = Math.min(9, combo || 1);
    const base = 620 + c * 70;
    this.noise(0.10, 0.26, 'bandpass', 3200 + c * 260, 900, 2.2);
    this.tone(base, 0.10, 'triangle', 0.20, base * 2.1);
    this.tone(base * 1.5, 0.14, 'sine', 0.10, base * 3);
  }

  clang() {
    this.noise(0.07, 0.3, 'bandpass', 2400, 1200, 5);
    this.tone(240, 0.14, 'square', 0.10, 130);
  }

  hurt() {
    this.tone(320, 0.28, 'sawtooth', 0.16, 70);
    this.noise(0.22, 0.22, 'lowpass', 900, 180, 1);
  }

  dive() {
    this.tone(760, 0.09, 'square', 0.08);
    this.tone(760, 0.09, 'square', 0.08, null, 0.14);
  }

  catchIt() {
    this.tone(520, 0.10, 'sine', 0.16, 1040);
    this.tone(1040, 0.16, 'sine', 0.10, 1560, 0.06);
  }

  escape() {
    this.tone(300, 0.18, 'sine', 0.07, 190);
  }

  coin() {
    this.tone(1180, 0.07, 'square', 0.06);
    this.tone(1560, 0.1, 'square', 0.05, null, 0.05);
  }

  // gamelan-ish five-note arpeggio (slendro-like)
  placeClear() {
    const notes = [523, 587, 698, 784, 880, 1046, 1174];
    notes.forEach((f, i) => {
      this.tone(f, 0.4, 'triangle', 0.14, null, i * 0.075);
      this.tone(f * 2, 0.22, 'sine', 0.05, null, i * 0.075 + 0.01);
    });
  }

  over() {
    const notes = [523, 466, 392, 349, 294];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.14, null, i * 0.13));
  }

  unlock() {
    [659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.14, null, i * 0.07));
  }

  start() {
    this.tone(392, 0.12, 'triangle', 0.14, null, 0);
    this.tone(587, 0.16, 'triangle', 0.14, null, 0.09);
  }

  // a soft plucked loop; the tempo rises with the place
  music(dt, playing) {
    if (!this.ctx || !this.on) return;
    this.musicClock -= dt;
    if (this.musicClock > 0) return;
    const tempo = 0.34 - Math.min(0.1, this.placeStrength * 0.015);
    this.musicClock = tempo;
    if (!playing) return;
    const scale = [392, 440, 523, 587, 659, 784, 880, 1046];
    const i = this.step % 16;
    this.step++;
    const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 5, 4, 6, 5, 3, 2];
    const f = scale[pattern[i] % scale.length];
    this.tone(f * 0.5, 0.34, 'triangle', 0.055);
    if (i % 4 === 2) this.tone(f, 0.2, 'sine', 0.045);
    if (i % 8 === 0) this.noise(0.05, 0.05, 'highpass', 4000, null, 0.6);
  }
}
