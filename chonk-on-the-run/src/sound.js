// Bites, thuds and bells are synthesised so they answer at once; music, cat, burp, rotor and voice are recordings.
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
  // One note up the scale for every bite in a row.
  bite(combo, big) { const scale = [0, 2, 4, 7, 9]; const i = Math.min(24, combo); const hz = 330 * 2 ** ((scale[i % 5] + 12 * Math.floor(i / 5)) / 12); this.beep(hz, 0.09, { type: 'triangle', gain: 0.13 }); this.hiss(0.05, 1800 - big * 400, 700, 0.16); if (big) { this.beep(150 - big * 25, 0.16, { type: 'sine', gain: 0.32, to: 60 }); this.hiss(0.16, 900, 300, 0.2, 0.02); } }
  leap(far) { this.beep(far ? 260 : 340, far ? 0.5 : 0.18, { type: 'sine', gain: 0.16, to: far ? 1500 : 760 }); }
  land(far) { this.beep(far ? 90 : 130, far ? 0.4 : 0.16, { type: 'sine', gain: far ? 0.6 : 0.3, to: 40 }); this.hiss(far ? 0.35 : 0.12, 600, 200, far ? 0.4 : 0.16); }
  bump() { this.beep(190, 0.1, { type: 'sine', gain: 0.2, to: 120 }); }
  toss() { this.hiss(0.24, 500, 1700, 0.13); }
  smack(d) { const g = Math.max(0.04, 0.3 - d * 0.025); this.hiss(0.07, 2600, 900, g); this.beep(260, 0.08, { type: 'square', gain: g * 0.3, to: 120 }); }
  hurt() { this.beep(420, 0.3, { type: 'square', gain: 0.12, to: 110 }); this.hiss(0.2, 1200, 300, 0.35); }
  aim() { for (const at of [0, 0.16]) this.beep(620, 0.09, { type: 'square', gain: 0.045, at }); }
  jet() { this.hiss(1, 1500, 900, 0.3); }
  bonk() { this.beep(520, 0.22, { type: 'triangle', gain: 0.3, to: 1300 }); this.beep(110, 0.25, { type: 'sine', gain: 0.5, to: 50 }); }
  treat() { [784, 1047, 1319].forEach((h, i) => this.bell(h, 0.12, i * 0.06)); }
  toot() { this.beep(120 + Math.random() * 40, 0.42, { type: 'sawtooth', gain: 0.16, to: 62 }); this.hiss(0.4, 300, 140, 0.2); }
  zap() { this.beep(1900, 0.2, { type: 'sawtooth', gain: 0.07, to: 260 }); this.hiss(0.14, 3000, 800, 0.12, 0.08); }
  clang() { this.bell(620, 0.26); this.bell(931, 0.14); this.hiss(0.05, 3000, 2000, 0.3); }
  power() { [523, 784, 1047, 1568].forEach((h, i) => this.bell(h, 0.15, i * 0.07)); }
  kick(k) { this.beep(300 + k * 620, 0.1, { type: 'triangle', gain: 0.2, to: 420 + k * 900 }); this.hiss(0.08, 900, 1900, 0.12); }
  splash() { this.beep(200, 0.3, { type: 'sine', gain: 0.4, to: 50 }); this.hiss(0.55, 2400, 400, 0.45); this.hiss(0.5, 1200, 2600, 0.15, 0.2); }
  dodge() { this.bell(1318, 0.06); }
  zoomies() { for (let i = 0; i < 8; i++) this.beep(440 * 2 ** (i / 6), 0.1, { type: 'square', gain: 0.05, at: i * 0.045 }); }
  up() { [392, 523, 659, 784, 1047, 1319].forEach((h, i) => this.bell(h, 0.13, 0.35 + i * 0.07)); }
  horn() { for (const at of [0, 0.2]) { this.beep(392, 0.14, { type: 'square', gain: 0.06, at, fade: false }); this.beep(494, 0.14, { type: 'square', gain: 0.06, at, fade: false }); } }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  win() { [523, 523, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((h, i) => this.bell(h, 0.14, i * 0.12)); }
  over() { [784, 659, 587, 392].forEach((h, i) => this.beep(h, 0.22, { type: 'triangle', gain: 0.16, at: i * 0.17 })); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 1.5, Math.min(dt * 0.9, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  scene(riding, soft = false, heli = false) { this.riding = riding; this.heli = heli; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.55 : 1) : 0); this.loop('sfx_heli', go && this.on && riding && heli ? 0.22 : 0); }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.riding, this.soft, this.heli); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; }
}
