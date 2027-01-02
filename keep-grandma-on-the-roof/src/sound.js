// Motor, bumps, coins and jumps are synthesised so they answer at once; Grandma's voice, the crowd and the music are recordings.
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
  coin(n) { const scale = [0, 2, 4, 7, 9]; const i = Math.min(19, n); this.beep(620 * 2 ** ((scale[i % 5] + 12 * Math.floor(i / 5)) / 12), 0.09, { type: 'triangle', gain: 0.07 }); }
  // The motor: one low note that follows the speed. Call every frame; 0 is silence.
  motor(speed) { if (!this.c) return; if (!this.eng) { const o = this.c.createOscillator(); const w = this.c.createOscillator(); const wg = this.c.createGain(); const f = this.c.createBiquadFilter(); const g = this.c.createGain(); o.type = 'sawtooth'; w.type = 'square'; w.frequency.value = 13; wg.gain.value = 5; w.connect(wg); wg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(this.out); o.start(); w.start(); this.eng = { o, w, f, g }; } const { o, w, f, g } = this.eng; const t = this.c.currentTime; o.frequency.setTargetAtTime(38 + speed * 3.4, t, 0.08); w.frequency.setTargetAtTime(9 + speed * 0.7, t, 0.08); f.frequency.setTargetAtTime(220 + speed * 26, t, 0.1); g.gain.setTargetAtTime(speed > 0 && this.on ? 0.055 : 0, t, 0.08); }
  boing(k = 1) { this.beep(170 * k, 0.32, { type: 'sine', gain: 0.22, to: 560 * k }); }
  hop(n = 0) { this.beep(300 + n * 40, 0.16, { type: 'sine', gain: 0.18, to: 760 + n * 60 }); }
  land(h) { this.beep(110, 0.18, { type: 'sine', gain: Math.min(0.5, 0.15 + h * 0.03), to: 45 }); this.hiss(0.12, 900, 300, 0.16); }
  thud(k = 1) { this.beep(100, 0.25, { type: 'sine', gain: 0.4 * k, to: 38 }); this.hiss(0.14, 700, 200, 0.2 * k); }
  crunch() { this.hiss(0.16, 2600, 700, 0.3); this.beep(260, 0.1, { type: 'square', gain: 0.06, to: 90 }); }
  near() { this.hiss(0.16, 900, 2600, 0.14); }
  saved() { [659, 880].forEach((h, i) => this.bell(h, 0.13, i * 0.07)); }
  wish(n) { [0, 4, 7, 12].forEach((h, i) => this.bell(587 * 2 ** ((h + Math.min(10, n)) / 12), 0.12, i * 0.06)); }
  whistle() { this.beep(1900, 0.8, { type: 'sine', gain: 0.05, to: 700 }); }
  horn() { this.beep(311, 0.18, { type: 'sawtooth', gain: 0.06 }); this.beep(392, 0.18, { type: 'sawtooth', gain: 0.06 }); this.beep(311, 0.3, { type: 'sawtooth', gain: 0.06, at: 0.24 }); this.beep(392, 0.3, { type: 'sawtooth', gain: 0.06, at: 0.24 }); }
  tuba() { this.beep(98, 0.28, { type: 'sawtooth', gain: 0.16 }); this.beep(131, 0.4, { type: 'sawtooth', gain: 0.16, at: 0.3 }); }
  cluck() { [880, 990, 1320].forEach((h, i) => this.beep(h, 0.06, { type: 'square', gain: 0.03, at: i * 0.08 })); }
  moo() { this.beep(190, 0.7, { type: 'sawtooth', gain: 0.1, to: 130 }); }
  roar() { this.hiss(0.6, 300, 120, 0.6); this.beep(140, 0.6, { type: 'sawtooth', gain: 0.12, to: 60 }); }
  slip() { this.beep(900, 0.7, { type: 'sine', gain: 0.16, to: 220 }); }
  climb() { [392, 494, 587, 784].forEach((h, i) => this.beep(h, 0.12, { type: 'triangle', gain: 0.14, at: i * 0.07 })); }
  turbo() { this.hiss(0.6, 400, 3000, 0.35); [523, 659, 784, 1047].forEach((h, i) => this.beep(h, 0.14, { type: 'square', gain: 0.06, at: i * 0.05 })); }
  board() { [523, 784].forEach((h, i) => this.beep(h, 0.12, { type: 'triangle', gain: 0.16, at: i * 0.08 })); }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  star(i) { this.bell([659, 784, 1047][i], 0.16); }
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((h, i) => this.bell(h, 0.13, i * 0.09)); }
  buy() { [784, 988, 1175, 1568].forEach((h, i) => this.bell(h, 0.12, i * 0.06)); }
  over() { [392, 370, 349, 262].forEach((h, i) => this.beep(h, i === 3 ? 0.6 : 0.24, { type: 'sawtooth', gain: 0.07, at: i * 0.26, to: i === 3 ? 230 : undefined })); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 3, Math.min(dt * 1.5, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  scene(playing, soft = false) { this.playing = playing; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.5 : 1) : 0); }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.playing, this.soft); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { this.motor(0); for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; this.eng = null; }
}
