// Every splash, plop, ratchet and fanfare is synthesised on the phone, so it answers the thumb at once.
// The music loop is a recording from Astrocade's music generator when present.
export class Sound {
  constructor() { this.on = true; this.musicOn = true; this.c = null; this.last = {}; this.musicEl = null; this.started = false; }
  asset(id, loop) {
    const a = window.lib.getAsset && window.lib.getAsset(id);
    if (!a || !a.url) return null;
    const el = new Audio(a.url); el.preload = 'auto'; el.loop = !!loop; return el;
  }
  start() {
    if (this.c) { if (this.c.state === 'suspended') { try { this.c.resume(); } catch (e) {} } return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const c = (this.c = new AC());
      this.out = c.createGain(); this.out.gain.value = 0.9; this.out.connect(c.destination);
      const len = Math.floor(c.sampleRate * 1.2);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    } catch (e) { this.c = null; }
  }
  music() {
    if (this.musicEl) return;
    const el = this.asset('music_main', true);
    if (!el) return;
    const mv = window.gameConfig && window.gameConfig.tuning && typeof window.gameConfig.tuning.music === 'number' ? window.gameConfig.tuning.music : 0.5;
    el.volume = Math.max(0, Math.min(1, mv));
    this.musicEl = el;
  }
  apply() {
    if (this.musicEl) { this.musicEl.muted = !(this.musicOn && this.on); if (!this.musicEl.paused) return; }
    if (this.musicOn && this.on && this.musicEl && this.started) { try { this.musicEl.play().catch(() => {}); } catch (e) {} }
  }
  wake() { this.started = true; this.music(); this.apply(); }
  stop() { if (this.musicEl) { try { this.musicEl.pause(); } catch (e) {} } }
  tone(hz, len, opt) {
    if (!this.c || !this.on) return;
    const { type = 'sine', gain = 0.2, at = 0, to } = opt || {};
    const t = this.c.currentTime + at;
    const o = this.c.createOscillator(), g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.03);
  }
  hiss(len, from, to, gain, at, type) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime + (at || 0);
    const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = this.c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = 1.1;
    const g = this.c.createGain();
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + len * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len + 0.02);
  }
  ok(name, gap) { const now = performance.now(); if (gap && now - (this.last[name] || 0) < gap) return false; this.last[name] = now; return true; }
  click() { if (!this.ok('click', 40)) return; this.tone(720, 0.06, { type: 'triangle', gain: 0.12, to: 520 }); }
  whoosh() { this.hiss(0.22, 500, 2400, 0.22, 0, 'bandpass'); }
  plop() {
    this.tone(380, 0.16, { type: 'sine', gain: 0.4, to: 110 });
    this.tone(900, 0.07, { type: 'sine', gain: 0.14, to: 1600, at: 0.03 });
    this.hiss(0.16, 1400, 500, 0.1, 0, 'lowpass');
  }
  nibble() { this.tone(620, 0.07, { type: 'sine', gain: 0.2, to: 380 }); }
  bite(big) {
    this.tone(big ? 300 : 460, 0.22, { type: 'triangle', gain: 0.35, to: big ? 720 : 1000 });
    this.tone(big ? 620 : 920, 0.14, { type: 'square', gain: 0.1, at: 0.06 });
    this.hiss(0.2, 600, 2200, 0.14, 0, 'bandpass');
  }
  hookSet(perfect) {
    this.tone(180, 0.12, { type: 'square', gain: 0.3, to: 90 });
    this.hiss(0.1, 2600, 700, 0.22, 0, 'bandpass');
    if (perfect) { this.tone(880, 0.12, { type: 'triangle', gain: 0.22, at: 0.05 }); this.tone(1320, 0.16, { type: 'triangle', gain: 0.2, at: 0.11 }); }
  }
  ratchet() { if (!this.ok('ratchet', 80)) return; this.tone(1400 + Math.random() * 160, 0.025, { type: 'square', gain: 0.05 }); this.hiss(0.02, 3000, 2000, 0.05, 0, 'highpass'); }
  warn() { if (!this.ok('warn', 200)) return; this.tone(1180, 0.06, { type: 'square', gain: 0.1 }); }
  runCue() { this.tone(220, 0.16, { type: 'sawtooth', gain: 0.16, to: 420 }); this.hiss(0.2, 500, 2000, 0.14, 0, 'bandpass'); }
  splash() {
    this.hiss(0.5, 2400, 240, 0.5, 0, 'lowpass');
    this.tone(150, 0.3, { type: 'sine', gain: 0.45, to: 48 });
    this.tone(520, 0.12, { type: 'sine', gain: 0.22, to: 940, at: 0.05 });
    for (let i = 0; i < 4; i++) this.tone(420 + i * 140, 0.09, { type: 'sine', gain: 0.13, to: 900 + i * 180, at: 0.16 + i * 0.05 });
  }
  snap() {
    this.tone(520, 0.06, { type: 'sawtooth', gain: 0.3, to: 180 });
    this.hiss(0.24, 2600, 300, 0.3, 0, 'bandpass');
    this.tone(240, 0.3, { type: 'triangle', gain: 0.2, to: 80, at: 0.08 });
  }
  escape() { this.tone(360, 0.16, { type: 'triangle', gain: 0.18, to: 240 }); this.tone(240, 0.2, { type: 'triangle', gain: 0.16, to: 160, at: 0.14 }); }
  coin() { this.tone(1320, 0.08, { type: 'square', gain: 0.08 }); this.tone(1760, 0.12, { type: 'square', gain: 0.08, at: 0.07 }); }
  catchFish(big) {
    const notes = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((f, i) => { this.tone(f, 0.3, { type: 'triangle', gain: 0.2, at: i * 0.07 }); this.tone(f * 2, 0.2, { type: 'sine', gain: 0.07, at: i * 0.07 }); });
    if (big) for (let i = 0; i < 6; i++) this.tone(2000 + i * 320, 0.14, { type: 'sine', gain: 0.07, at: 0.5 + i * 0.05 });
  }
  unlock() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', gain: 0.17, at: i * 0.09 })); }
  lookChime() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.24, { type: 'sine', gain: 0.14, at: i * 0.07 })); }
  buzz() { this.tone(150, 0.16, { type: 'square', gain: 0.16, to: 110 }); }
}
