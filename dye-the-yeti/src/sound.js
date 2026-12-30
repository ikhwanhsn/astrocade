// Every blip, squelch, splash and cheer is synthesised with the phone's own Web Audio, so it answers
// the finger at once. The music loop is a recording from Astrocade's music generator when present.
export class Sound {
  constructor() { this.on = true; this.musicOn = true; this.c = null; this.last = {}; this.musicEl = null; this.started = false; }
  asset(id, loop) {
    const a = window.lib.getAsset && window.lib.getAsset(id);
    if (!a || !a.url) return null;
    const el = new Audio(a.url);
    el.preload = 'auto'; el.loop = !!loop;
    return el;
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
    const mv = window.gameConfig && window.gameConfig.tuning && typeof window.gameConfig.tuning.music === 'number' ? window.gameConfig.tuning.music : 0.55;
    el.volume = Math.max(0, Math.min(1, mv));
    this.musicEl = el;
  }
  apply() {
    if (this.musicEl) { this.musicEl.muted = !(this.musicOn && this.on); if (!this.musicEl.paused) return; }
    if (this.musicOn && this.on && this.musicEl && this.started) { try { this.musicEl.play().catch(() => {}); } catch (e) {} }
  }
  wake() { this.started = true; this.music(); this.apply(); }
  tone(hz, len, opt) {
    if (!this.c || !this.on) return;
    const { type = 'sine', gain = 0.2, at = 0, to, curve = 'exp' } = opt || {};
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
    const f = this.c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = 1.2;
    const g = this.c.createGain();
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + len * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len + 0.02);
  }
  ok(name, gap) {
    const now = performance.now();
    if (gap && now - (this.last[name] || 0) < gap) return false;
    this.last[name] = now; return true;
  }
  click() { if (!this.ok('click', 40)) return; this.tone(720, 0.06, { type: 'triangle', gain: 0.12, to: 520 }); }
  bloop(k) {
    const f = 0.85 + (k || 0) * 0.14;
    this.tone(300 * f, 0.16, { type: 'sine', gain: 0.3, to: 780 * f });
    this.tone(900 * f, 0.07, { type: 'sine', gain: 0.1, to: 1500 * f, at: 0.02 });
    this.hiss(0.07, 500, 1900, 0.08, 0);
  }
  squish(speed) {
    if (!this.ok('squish', 110)) return;
    const v = Math.min(1, Math.max(0.15, speed));
    this.hiss(0.12, 240 + v * 420, 620 + v * 1200, 0.05 + v * 0.1, 0, 'bandpass');
  }
  splash() {
    this.hiss(0.55, 2400, 220, 0.5, 0, 'lowpass');
    this.tone(150, 0.35, { type: 'sine', gain: 0.5, to: 46 });
    this.tone(520, 0.12, { type: 'sine', gain: 0.22, to: 940, at: 0.05 });
    for (let i = 0; i < 4; i++) this.tone(420 + i * 140, 0.09, { type: 'sine', gain: 0.13, to: 900 + i * 180, at: 0.16 + i * 0.05 });
  }
  pop() { this.tone(680, 0.08, { type: 'sine', gain: 0.22, to: 240 }); }
  cheer(stars) {
    const notes = stars >= 3 ? [523, 659, 784, 1047, 1319] : stars === 2 ? [440, 554, 659, 880] : [392, 494, 587];
    notes.forEach((f, i) => {
      this.tone(f, 0.38, { type: 'triangle', gain: 0.2, at: i * 0.07 });
      this.tone(f * 2, 0.24, { type: 'sine', gain: 0.08, at: i * 0.07 });
    });
    if (stars >= 3) for (let i = 0; i < 5; i++) this.tone(2000 + i * 320, 0.14, { type: 'sine', gain: 0.07, at: 0.42 + i * 0.05 });
  }
  fail() {
    this.tone(330, 0.2, { type: 'triangle', gain: 0.2, to: 300 });
    this.tone(250, 0.28, { type: 'triangle', gain: 0.2, to: 190, at: 0.19 });
    this.hiss(0.14, 500, 180, 0.12, 0.32, 'lowpass');
  }
  sparkle() {
    if (!this.ok('sparkle', 60)) return;
    for (let i = 0; i < 3; i++) this.tone(1500 + i * 520 + Math.random() * 260, 0.13, { type: 'sine', gain: 0.09, at: i * 0.035 });
  }
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, { type: 'square', gain: 0.07, at: i * 0.06 }));
  }
  unlock() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.32, { type: 'triangle', gain: 0.16, at: i * 0.09 }));
  }
  stop() {
    if (this.musicEl) { try { this.musicEl.pause(); } catch (e) {} }
  }
}
