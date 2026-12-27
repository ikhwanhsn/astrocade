// Pops, crunches and bells are synthesised so they answer at once; music, sizzle, cheers and the cook are recordings.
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
  note(i) { const scale = [0, 2, 4, 7, 9]; i = Math.min(22, i); return 330 * 2 ** ((scale[i % 5] + 12 * Math.floor(i / 5)) / 12); }
  // The puff: a tick, a rising blip and a little spit of oil. Quick ones in a row climb.
  pop() { const now = performance.now(); this.run = now - (this.popped || 0) < 420 ? Math.min(10, (this.run || 0) + 1) : 0; if (now - (this.popped || 0) < 24) { this.popped = now; return; } this.popped = now; const hz = 210 + this.run * 26 + Math.random() * 40; this.beep(hz, 0.09, { type: 'sine', gain: 0.3, to: hz * 2.7 }); this.hiss(0.06, 3200, 1500, 0.2); }
  // Every piece eaten: a dry crunch with one note up the scale.
  crunch(combo) { const now = performance.now(); if (now - (this.bit || 0) < 30) return; this.bit = now; for (let i = 0; i < 3; i++) this.hiss(0.028, 2600 - i * 400 + Math.random() * 500, 900, 0.34, i * 0.032 + Math.random() * 0.008); this.beep(this.note(combo), 0.12, { type: 'triangle', gain: 0.11 }); }
  plop() { const now = performance.now(); if (now - (this.fell || 0) < 60) return; this.fell = now; this.hiss(0.12, 1400, 3800, 0.09); }
  gold(i) { this.bell(1320 + (i % 4) * 110, 0.035); }
  warn() { this.beep(300, 0.12, { type: 'square', gain: 0.03, to: 220 }); }
  burn() { this.hiss(0.4, 900, 200, 0.24); this.beep(170, 0.25, { type: 'sawtooth', gain: 0.07, to: 70 }); }
  yuck() { this.beep(240, 0.3, { type: 'square', gain: 0.07, to: 90 }); }
  whoosh() { this.hiss(0.7, 300, 3200, 0.5); this.beep(120, 0.6, { type: 'sawtooth', gain: 0.08, to: 700 }); }
  pops() { for (let i = 0; i < 12; i++) { const at = i * 0.035 + Math.random() * 0.02; this.beep(260 + i * 30, 0.07, { type: 'sine', gain: 0.2, to: 900, at }); this.hiss(0.04, 3400, 1500, 0.15, at); } }
  splash() { this.hiss(0.6, 700, 5200, 0.6); this.hiss(0.9, 4200, 900, 0.3, 0.1); this.beep(90, 0.3, { type: 'sine', gain: 0.5, to: 40 }); }
  boom() { this.beep(130, 0.6, { type: 'sine', gain: 0.8, to: 32 }); this.hiss(0.5, 1200, 160, 0.6); }
  thud() { this.beep(105, 0.45, { type: 'sine', gain: 0.9, to: 34 }); this.hiss(0.25, 700, 200, 0.5); [523, 659, 784, 1047].forEach((h, i) => this.bell(h, 0.13, 0.12 + i * 0.06)); }
  fall() { this.beep(1200, 0.7, { type: 'sine', gain: 0.1, to: 200 }); }
  swell(i) { this.beep(150 * 1.25 ** i, 0.28, { type: 'sawtooth', gain: 0.09, to: 230 * 1.25 ** i }); this.hiss(0.3, 900, 2800, 0.3); this.bell(392 * 2 ** (i / 5), 0.08); }
  spin() { this.hiss(1.6, 300, 1500, 0.3); this.beep(200, 1.4, { type: 'sine', gain: 0.1, to: 620 }); }
  fizz() { this.hiss(2.4, 5200, 6400, 0.12); }
  lucky() { for (let i = 0; i < 9; i++) this.bell(784 * 2 ** ([0, 4, 7, 12][i % 4] / 12) * (i > 3 ? 1.5 : 1), 0.08, i * 0.05); }
  knead(n) { this.beep(120 + n * 30, 0.16, { type: 'sine', gain: 0.35, to: 60 }); }
  buy() { this.bell(988, 0.12); this.bell(1319, 0.12, 0.07); this.beep(440, 0.1, { gain: 0.1, at: 0.02 }); }
  no() { this.beep(200, 0.12, { type: 'square', gain: 0.05, to: 150 }); }
  siren() { for (let i = 0; i < 4; i++) this.beep(i % 2 ? 620 : 880, 0.2, { type: 'square', gain: 0.05, at: i * 0.21, fade: false }); this.hiss(1.8, 2400, 1200, 0.35, 0.2); }
  win() { [523, 523, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((h, i) => this.bell(h, 0.14, i * 0.12)); }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 1.5, Math.min(dt * 0.9, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  // heat 0..1 is how loudly the oil sizzles; soft turns the music down behind a menu
  scene(heat, soft = false) { this.heat = heat; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.5 : 1) : 0); this.loop('sfx_sizzle', go && this.on ? heat * 0.5 : 0); }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.heat || 0, this.soft); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(0); this.rest(); if (this.c) this.c.close(); this.c = null; }
}
