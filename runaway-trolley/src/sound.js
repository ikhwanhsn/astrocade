// Every effect is synthesized in code, so there is nothing to download; the music is an Astrocade-generated loop.
export class Sound {
  constructor(vol) {
    this.ctx = null; this.on = true; this.musicOn = true; this.music = null; this.vol = vol === undefined ? 0.4 : vol;
    this.lastSqueak = 0; this.skidGain = null; this.squeakT = 0;
  }
  start() {
    if (this.on === false && this.ctx) { this.ctx.resume && this.ctx.resume(); return; }
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = 0.85; this.master.connect(this.ctx.destination);
        // noise buffer for skids and crashes
        const len = this.ctx.sampleRate * 1.2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noise = buf;
        const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.1;
        const g = this.ctx.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(this.master); src.start();
        this.skidGain = g; this.skidFilter = f;
      } catch (e) { this.ctx = null; }
    } else if (this.ctx.state === 'suspended') { this.ctx.resume && this.ctx.resume(); }
  }
  apply() {
    if (this.music) { this.music.muted = !this.musicOn; if (this.musicOn) { const p = this.music.play && this.music.play(); if (p && p.catch) p.catch(() => {}); } }
    if (this.master) this.master.gain.value = this.on ? 0.85 : 0;
    if (!this.on && this.skidGain) this.skidGain.gain.value = 0;
  }
  loadMusic(url) {
    if (!url) return;
    try { this.music = new Audio(url); this.music.loop = true; this.music.volume = this.vol; this.apply(); } catch (e) { this.music = null; }
  }
  stop() { if (this.music) { try { this.music.pause(); } catch (e) { /* ignore */ } } if (this.skidGain) this.skidGain.gain.value = 0; }
  tone(type, f0, f1, dur, gain, delay, curve) {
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
  noiseHit(dur, freq, q, gain, delay) {
    if (!this.ctx || !this.on) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.8;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }
  tap() { this.tone('triangle', 660, 520, 0.06, 0.08); }
  pick(combo) {
    const k = 1 + (Math.min(combo || 1, 8) - 1) * 0.11;
    this.tone('triangle', 620 * k, 980 * k, 0.11, 0.14);
    this.tone('sine', 1240 * k, 1480 * k, 0.09, 0.07, 0.03);
  }
  bump(s) {
    const v = Math.max(0.15, Math.min(1, s || 0.5));
    this.noiseHit(0.16, 520 + v * 900, 0.9, 0.22 * v + 0.06);
    this.tone('sine', 150 - v * 40, 60, 0.16, 0.22 * v + 0.05);
  }
  squeak(amount) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSqueak < 0.16) return;
    this.lastSqueak = now;
    try {
      const t0 = now;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sawtooth';
      const f = 1500 + (amount || 0.5) * 700 + Math.random() * 220;
      o.frequency.setValueAtTime(f, t0);
      o.frequency.linearRampToValueAtTime(f * 1.28, t0 + 0.05);
      o.frequency.linearRampToValueAtTime(f * 0.92, t0 + 0.11);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.035 + (amount || 0.5) * 0.03, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
      const flt = this.ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1800; flt.Q.value = 2;
      o.connect(flt); flt.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 0.15);
    } catch (e) { /* ignore */ }
  }
  skid(v) {
    if (!this.skidGain) return;
    const target = this.on ? Math.min(0.11, Math.max(0, v) * 0.11) : 0;
    try { this.skidGain.gain.value += (target - this.skidGain.gain.value) * 0.25; } catch (e) { /* ignore */ }
  }
  cash() {
    const notes = [1046, 1318, 1568, 2093];
    for (let i = 0; i < notes.length; i++) { this.tone('triangle', notes[i], notes[i], 0.16, 0.13, i * 0.065); this.tone('sine', notes[i] * 2, notes[i] * 2, 0.12, 0.04, i * 0.065); }
    this.noiseHit(0.3, 6000, 0.5, 0.05, 0.24);
  }
  listDone() { this.tone('sine', 784, 784, 0.12, 0.1); this.tone('sine', 1046, 1046, 0.16, 0.1, 0.1); }
  turbo() {
    this.tone('sawtooth', 220, 880, 0.35, 0.09);
    this.noiseHit(0.45, 2600, 1.2, 0.09);
    this.tone('triangle', 1320, 1760, 0.2, 0.08, 0.28);
  }
  tip() {
    this.tone('sawtooth', 420, 380, 0.16, 0.1);
    this.tone('sawtooth', 360, 320, 0.16, 0.1, 0.18);
    this.tone('sawtooth', 300, 150, 0.5, 0.11, 0.36);
    this.noiseHit(0.25, 420, 0.7, 0.18);
  }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f, 0.18, 0.11, i * 0.07)); }
}
