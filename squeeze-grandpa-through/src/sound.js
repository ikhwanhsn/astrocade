// Pops and squeaks are synthesised so they answer at once and climb the scale in a chain; the voices, the burp and the music are recordings.
export class Sound {
  constructor(level) { this.level = level; this.on = true; this.musicOn = true; this.loops = {}; this.pools = {}; this.last = {}; this.rate = 1; }
  element(id) { const a0 = window.lib.getAsset(id); if (!a0 || !a0.url) return null; const a = new Audio(a0.url); a.preload = 'auto'; return a; }
  // Call from a tap: browsers only allow sound after one.
  start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    if (this.started) return; this.started = true;
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = (this.c = new C());
      this.out = c.createGain(); const squash = c.createDynamicsCompressor(); this.out.connect(squash); squash.connect(c.destination);
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    } catch (e) { this.c = null; }
    this.apply();
  }
  beep(hz, len, { type = 'triangle', gain = 0.1, at = 0, to, fade = true } = {}) {
    if (!this.c || !this.on) return; const t = this.c.currentTime + at; const o = this.c.createOscillator(); const g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); if (fade) g.gain.exponentialRampToValueAtTime(0.0008, t + len); else { g.gain.setValueAtTime(gain, t + len - 0.03); g.gain.linearRampToValueAtTime(0, t + len); }
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(len, from, to, gain = 0.2, at = 0) {
    if (!this.c || !this.on) return; const t = this.c.currentTime + at; const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = this.c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; const g = this.c.createGain();
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + len * 0.25); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len);
  }
  bell(hz, gain = 0.12, at = 0) { this.beep(hz, 0.7, { type: 'sine', gain, at }); this.beep(hz * 2.76, 0.3, { type: 'sine', gain: gain * 0.4, at }); this.beep(hz * 5.4, 0.12, { type: 'sine', gain: gain * 0.2, at }); }
  // One note up the scale for every thing that goes in a chain
  clink(n, type) { const scale = [0, 2, 4, 7, 9]; const i = Math.min(29, n); const hz = 330 * 2 ** ((scale[i % 5] + 12 * Math.floor(i / 5)) / 12); this.beep(hz, 0.08, { type: 'triangle', gain: 0.07 });  }
  // A cork leaves the bottle, and rubber gives.
  cork(s) { this.beep(260 + s * 120, 0.07, { type: 'sine', gain: 0.45, to: 1100 + s * 500 }); this.beep(120, 0.16, { type: 'sine', gain: 0.4, to: 50 }); this.hiss(0.06, 2400, 800, 0.3); this.beep(480, 0.42, { type: 'sine', gain: 0.07, to: 900 + s * 900, at: 0.05 }); }
  creak(s) { this.beep(170 + s * 330 + Math.random() * 30, 0.07, { type: 'sawtooth', gain: 0.028, to: 210 + s * 420 }); }
  crunch(big) { const g = 0.16 + big * 0.12; this.hiss(0.09 + big * 0.07, 1700 - big * 380, 260, g); this.beep(170 - big * 34, 0.12 + big * 0.06, { type: 'triangle', gain: g * 1.1, to: 52 }); }
  pop() { this.beep(700, 0.07, { type: 'sine', gain: 0.2, to: 1500 }); this.hiss(0.05, 2600, 900, 0.2); }
  whoosh(c) { this.hiss(0.3 + c * 0.22, 420, 1500 + c * 900, 0.13 + c * 0.14); }
  boom() { this.beep(110, 0.5, { type: 'sine', gain: 0.6, to: 30 }); this.hiss(0.5, 1100, 120, 0.5); }
  bonk() { this.beep(520, 0.16, { type: 'triangle', gain: 0.18, to: 1100 }); this.beep(110, 0.18, { type: 'sine', gain: 0.35, to: 50 }); }
  boing() { this.beep(180, 0.3, { type: 'sine', gain: 0.18, to: 520 }); }
  squeak() { this.beep(900, 0.07, { type: 'square', gain: 0.045, to: 1500 }); this.beep(1400, 0.08, { type: 'square', gain: 0.04, to: 800, at: 0.08 }); }
  squelch() { this.beep(260, 0.14, { type: 'sine', gain: 0.18, to: 120 }); this.hiss(0.08, 900, 300, 0.12); }
  poot() { this.beep(120, 0.32, { type: 'sawtooth', gain: 0.12, to: 62 }); this.hiss(0.25, 300, 160, 0.16); }
  splash() { this.hiss(0.32, 900, 3000, 0.22); }
  gulp() { this.beep(520, 0.08, { type: 'sine', gain: 0.16, to: 900 }); this.beep(780, 0.09, { type: 'sine', gain: 0.12, to: 1300, at: 0.07 }); }
  treat() { [784, 1047, 1319].forEach((h, i) => this.bell(h, 0.12, i * 0.06)); }
  up() { [392, 523, 659, 784, 1047].forEach((h, i) => this.beep(h, 0.16, { type: 'square', gain: 0.045, at: i * 0.06 })); this.beep(70, 0.7, { type: 'sine', gain: 0.4, to: 160 }); }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((h, i) => this.bell(h, 0.13, i * 0.09)); }
  over() { [392, 330, 262, 196].forEach((h, i) => this.beep(h, 0.5, { type: 'sine', gain: 0.12, at: i * 0.3 })); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 3, Math.min(dt * 1.5, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  scene(playing, soft = false) { this.playing = playing; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.5 : 1) : 0); }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.playing, this.soft); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; }
}
