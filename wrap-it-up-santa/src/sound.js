// Bells and effects are synthesised so they answer at once; music, sleigh, cheer and voice are recordings.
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
  // One note up the scale for every thing in the loop.
  note(i) { const scale = [0, 2, 4, 7, 9]; this.bell(523 * 2 ** ((scale[i % 5] + 12 * Math.min(2, Math.floor(i / 5))) / 12), 0.15); }
  wrap(n) { this.hiss(0.28, 500, 3200, 0.22); if (n > 2) for (let i = 0; i < 4; i++) this.bell([784, 988, 1175, 1568][i], 0.07, 0.35 + i * 0.07); }
  empty() { this.hiss(0.2, 900, 400, 0.12); }
  snip() { this.beep(2400, 0.05, { type: 'square', gain: 0.06 }); this.beep(1700, 0.07, { type: 'square', gain: 0.07, at: 0.07 }); }
  bump() { this.beep(170, 0.3, { type: 'sine', gain: 0.45, to: 50 }); this.hiss(0.3, 700, 250, 0.4); }
  aim() { this.beep(330, 0.14, { type: 'square', gain: 0.05, to: 420 }); this.beep(330, 0.14, { type: 'square', gain: 0.05, to: 520, at: 0.2 }); }
  close() { this.hiss(0.22, 700, 2400, 0.2); this.bell(1318, 0.07); }
  star() { for (let i = 0; i < 6; i++) this.bell(2093 * 0.89 ** i, 0.05, i * 0.07); }
  tick() { this.beep(880, 0.08, { type: 'square', gain: 0.045 }); }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  town() { [523, 659, 784, 1047, 1319].forEach((h, i) => this.bell(h, 0.13, i * 0.1)); }
  win() { [523, 523, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((h, i) => this.bell(h, 0.14, i * 0.12)); }
  over() { [784, 659, 587, 523].forEach((h, i) => this.bell(h, 0.13, i * 0.17)); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 1.5, Math.min(dt * 0.9, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  scene(riding, soft = false) { this.riding = riding; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.55 : 1) : 0); this.loop('sfx_sleigh', go && this.on && riding ? 0.3 : 0); }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.riding, this.soft); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; }
}
