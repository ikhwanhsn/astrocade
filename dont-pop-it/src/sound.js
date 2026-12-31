// Every effect is synthesized in code; the music is an Astrocade-generated loop loaded from the asset map.
export class Sound {
  constructor(vol) {
    this.ctx = null; this.on = true; this.musicOn = true; this.music = null;
    this.vol = vol === undefined ? 0.4 : vol;
    this.blowGain = null; this.blowTone = null; this.lastWarn = 0; this.lastBounce = 0;
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.85; this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // the blowing voice: air through a band-pass that opens as the bubble swells
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      this.blowGain = g; this.blowFilter = f;
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 150;
      const og = this.ctx.createGain(); og.gain.value = 0;
      o.connect(og); og.connect(this.master); o.start();
      this.blowTone = o; this.blowToneGain = og;
    } catch (e) { this.ctx = null; }
  }
  apply() {
    if (this.music) { this.music.muted = !this.musicOn; }
    if (this.master) this.master.gain.value = this.on ? 0.85 : 0;
    if (!this.on && this.blowGain) { this.blowGain.gain.value = 0; if (this.blowToneGain) this.blowToneGain.gain.value = 0; }
  }
  loadMusic(url) {
    if (!url) return;
    try { this.music = new Audio(url); this.music.loop = true; this.music.volume = this.vol; this.apply(); } catch (e) { this.music = null; }
  }
  playMusic() { if (this.music && this.musicOn) { const p = this.music.play && this.music.play(); if (p && p.catch) p.catch(() => {}); } }
  stop() { if (this.music) { try { this.music.pause(); } catch (e) { /* ignore */ } } if (this.blowGain) this.blowGain.gain.value = 0; if (this.blowToneGain) this.blowToneGain.gain.value = 0; }
  // level 0..1 while blowing, 0 when not
  blow(level, danger) {
    if (!this.blowGain) return;
    const v = this.on ? Math.min(0.16, level * 0.15) : 0;
    try {
      this.blowGain.gain.value += (v - this.blowGain.gain.value) * 0.3;
      this.blowFilter.frequency.value = 360 + level * 900;
      this.blowTone.frequency.value = 130 + level * 300 + (danger ? 60 : 0);
      this.blowToneGain.gain.value += ((this.on ? level * 0.045 : 0) - this.blowToneGain.gain.value) * 0.3;
    } catch (e) { /* ignore */ }
  }
  tone(type, f0, f1, dur, gain, delay) {
    if (!this.ctx || !this.on) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  noiseHit(dur, freq, q, gain, delay, type) {
    if (!this.ctx || !this.on) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const f = this.ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.8;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }
  tap() { this.tone('triangle', 660, 520, 0.06, 0.07); }
  gulp(combo) {
    const k = 1 + (Math.min(combo || 1, 9) - 1) * 0.09;
    this.tone('sine', 420 * k, 130 * k, 0.13, 0.2);
    this.tone('triangle', 840 * k, 520 * k, 0.07, 0.06, 0.01);
    this.noiseHit(0.06, 900, 1.2, 0.05, 0, 'bandpass');
  }
  gold() {
    const notes = [880, 1108, 1318, 1760];
    for (let i = 0; i < notes.length; i++) { this.tone('triangle', notes[i], notes[i], 0.14, 0.12, i * 0.055); this.tone('sine', notes[i] * 2, notes[i] * 2, 0.1, 0.04, i * 0.055); }
  }
  bounce() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime; if (now - this.lastBounce < 0.12) return; this.lastBounce = now;
    this.tone('sine', 1500, 900, 0.08, 0.07);
  }
  warn() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime; if (now - this.lastWarn < 0.16) return; this.lastWarn = now;
    this.tone('square', 1000, 1200, 0.05, 0.035);
  }
  pop() {
    this.noiseHit(0.32, 1400, 0.8, 0.5, 0, 'lowpass');
    this.tone('sawtooth', 520, 70, 0.34, 0.22);
    this.tone('square', 180, 60, 0.22, 0.1, 0.02);
    this.noiseHit(0.08, 5000, 0.6, 0.1, 0.01, 'highpass');
  }
  gulpWorld() {
    // a huge slurp, then a happy chomp of notes
    this.tone('sawtooth', 140, 900, 0.42, 0.1);
    this.tone('sine', 900, 90, 0.5, 0.24, 0.34);
    this.noiseHit(0.3, 700, 0.7, 0.2, 0.78);
    const notes = [523, 659, 784, 1046];
    for (let i = 0; i < notes.length; i++) this.tone('triangle', notes[i], notes[i], 0.2, 0.1, 0.82 + i * 0.07);
  }
  unlock() { const n = [659, 880, 1174]; for (let i = 0; i < n.length; i++) this.tone('triangle', n[i], n[i], 0.16, 0.1, i * 0.08); }
  over() {
    const n = [392, 349, 294, 220];
    for (let i = 0; i < n.length; i++) this.tone('sawtooth', n[i], n[i] * 0.96, 0.22, 0.07, i * 0.16);
    this.noiseHit(0.2, 500, 0.7, 0.1, 0.5);
  }
}
