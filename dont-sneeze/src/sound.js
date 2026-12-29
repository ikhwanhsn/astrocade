// Clinks, thuds and breath are synthesised so they answer at once; the big sneezes, screams and music are recordings.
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
  clink(n, type) { const scale = [0, 2, 4, 7, 9]; const i = Math.min(29, n); const hz = 330 * 2 ** ((scale[i % 5] + 12 * Math.floor(i / 5)) / 12); this.beep(hz, 0.08, { type: 'triangle', gain: 0.07 }); if (type) this[type](n); }
  card() { this.hiss(0.05, 3200, 1400, 0.1); }
  china() { this.hiss(0.12, 5200, 2600, 0.16); this.beep(2100 + Math.random() * 1400, 0.16, { type: 'sine', gain: 0.05 }); this.beep(3300 + Math.random() * 1500, 0.1, { type: 'sine', gain: 0.03, at: 0.03 }); }
  wood() { this.beep(210 + Math.random() * 60, 0.09, { type: 'triangle', gain: 0.16, to: 110 }); }
  click(n) { this.beep(620 + (n % 12) * 40, 0.035, { type: 'square', gain: 0.05 }); }
  piano() { for (const h of [131, 185, 196, 277, 311]) this.beep(h, 1.1, { type: 'triangle', gain: 0.09 }); }
  drum() { this.beep(120, 0.3, { type: 'sine', gain: 0.5, to: 55 }); this.hiss(0.08, 900, 300, 0.2); }
  string() { this.beep(147 + Math.random() * 90, 0.5, { type: 'sawtooth', gain: 0.06, to: 110 }); }
  horn() { this.beep(233 * (1 + Math.floor(Math.random() * 3) * 0.25), 0.4, { type: 'sawtooth', gain: 0.07, to: 150 }); }
  breathe() { if (!this.c || !this.on) return; this.hush(); const t = this.c.currentTime; const o = this.c.createOscillator(); const f = this.c.createBiquadFilter(); const g = this.c.createGain(); const w = this.c.createOscillator(); const wg = this.c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(130, t); o.frequency.linearRampToValueAtTime(300, t + 1.5); w.frequency.value = 9; wg.gain.value = 9; w.connect(wg); wg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(620, t); f.frequency.linearRampToValueAtTime(1150, t + 1.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.15); g.gain.linearRampToValueAtTime(0.2, t + 1.3); o.connect(f); f.connect(g); g.connect(this.out); o.start(t); w.start(t); this.hiss(0.9, 500, 2400, 0.12); this.air = { o, w, g }; }
  hush() { if (!this.air) return; const { o, w, g } = this.air; this.air = null; const t = this.c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.015); o.stop(t + 0.1); w.stop(t + 0.1); }
  choo(power) { this.hush(); this.hiss(0.35 + power * 0.15, 3600, 500, 0.35 + power * 0.25); this.beep(150, 0.35, { type: 'sine', gain: 0.35 * power, to: 45 }); this.beep(520, 0.16, { type: 'sawtooth', gain: 0.06, to: 180 }); }
  toot() { [0, 0.07, 0.14, 0.22].forEach((at, i) => this.beep(118 - i * 9, 0.09, { type: 'sawtooth', gain: 0.16, at, to: 70 })); this.hiss(0.3, 300, 160, 0.25); }
  hic() { this.beep(480, 0.09, { type: 'triangle', gain: 0.2, to: 980 }); this.hiss(0.1, 1600, 700, 0.12, 0.05); }
  slip() { this.beep(1100, 0.28, { type: 'sine', gain: 0.16, to: 260 }); }
  whistle() { this.beep(1500, 0.75, { type: 'sine', gain: 0.09, to: 320 }); }
  ready() { this.bell(1047, 0.07); }
  slam(big) { this.beep(big ? 80 : 130, big ? 0.35 : 0.12, { type: 'sine', gain: big ? 0.6 : 0.2, to: 40 }); this.hiss(big ? 0.25 : 0.08, 700, 200, big ? 0.35 : 0.12); }
  thud(v) { const g = Math.min(0.5, v * 0.04); this.beep(120, 0.16, { type: 'sine', gain: g, to: 45 }); }
  bonk() { this.beep(520, 0.2, { type: 'triangle', gain: 0.24, to: 1200 }); this.beep(110, 0.2, { type: 'sine', gain: 0.4, to: 50 }); }
  yelp(k = 1) { this.beep(420 * k, 0.22, { type: 'sawtooth', gain: 0.045, to: 900 * k }); }
  boing() { this.beep(180, 0.3, { type: 'sine', gain: 0.18, to: 520 }); }
  wipe() { this.hiss(0.3, 1800, 900, 0.3); this.beep(420, 0.3, { type: 'square', gain: 0.08, to: 130 }); }
  pop() { this.beep(700, 0.07, { type: 'sine', gain: 0.2, to: 1500 }); }
  treat() { [784, 1047, 1319].forEach((h, i) => this.bell(h, 0.12, i * 0.06)); }
  freeze() { [2093, 2637, 3136].forEach((h, i) => this.bell(h, 0.05, i * 0.04)); }
  fire() { this.hiss(0.5, 400, 1200, 0.3); }
  rumble() { this.hiss(2.4, 180, 700, 0.7); this.beep(60, 2.2, { type: 'sine', gain: 0.5, to: 90 }); }
  tap() { this.beep(700, 0.08, { gain: 0.12 }); }
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((h, i) => this.bell(h, 0.13, i * 0.09)); }
  over() { [392, 370, 349, 262].forEach((h, i) => this.beep(h, i === 3 ? 0.6 : 0.24, { type: 'sawtooth', gain: 0.07, at: i * 0.26, to: i === 3 ? 230 : undefined })); }
  loop(id, want) { let l = this.loops[id]; if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; } l.want = want; if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {}); }
  // Fades towards what was asked for; call every frame.
  tick_(dt) { for (const l of Object.values(this.loops)) { const want = document.hidden ? 0 : l.want || 0; l.now += Math.max(-dt * 3, Math.min(dt * 1.5, want - l.now)); l.a.volume = Math.max(0, Math.min(1, l.now)); if (l.now <= 0.001 && !want && !l.a.paused) l.a.pause(); } const m = this.loops.music_main; if (m && Math.abs(m.a.playbackRate - this.rate) > 0.01) m.a.playbackRate = this.rate; }
  scene(playing, soft = false) { this.playing = playing; this.soft = soft; const go = this.started && !this.muted; this.loop('music_main', go && this.musicOn ? this.level * (soft ? 0.5 : 1) : 0); }
  // The music holds its breath with him.
  duck(k) { const l = this.loops.music_main; if (l) l.want = this.musicOn && this.started && !this.muted ? this.level * (this.soft ? 0.5 : 1) * k : 0; }
  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this.playing, this.soft); }
  play(id, volume = 1, wait = 400) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; }
}
