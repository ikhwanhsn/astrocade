// The purr, the growl, slaps and pops are synthesised so they answer at once; animal calls, the grumpy voice and the music are recordings.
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
  thud(k = 1) { this.beep(100, 0.25, { type: 'sine', gain: 0.4 * k, to: 38 }); this.hiss(0.14, 700, 200, 0.2 * k); }
  // The purr under the thumb: call every frame; level 0 is silence, tone is how deep the animal is.
  purr(level, tone = 1, rub = 0) {
    if (!this.c) return; if (!this.eng) { const o = this.c.createOscillator(); const f = this.c.createBiquadFilter(); const g = this.c.createGain(); const n = this.c.createBufferSource(); const nf = this.c.createBiquadFilter(); const ng = this.c.createGain(); const trem = this.c.createOscillator(); const tg = this.c.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(this.out); n.buffer = this.noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 0.7; ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(this.out); trem.frequency.value = 3.1; tg.gain.value = 5; trem.connect(tg); tg.connect(o.frequency); o.start(); n.start(); trem.start(); this.eng = { o, f, g, nf, ng }; }
    const { o, f, g, nf, ng } = this.eng; const t = this.c.currentTime; o.frequency.setTargetAtTime(24 + 13 * tone + level * 6, t, 0.08); f.frequency.setTargetAtTime(170 + level * 320, t, 0.08); g.gain.setTargetAtTime(this.on ? level * 0.34 : 0, t, 0.05); nf.frequency.setTargetAtTime(900 + rub * 1600, t, 0.04); ng.gain.setTargetAtTime(this.on ? Math.min(0.09, rub * 0.09) : 0, t, 0.03);
  }
  growl(tone = 1) { this.beep(96 * tone, 0.5, { type: 'sawtooth', gain: 0.17, to: 62 * tone }); this.beep(101 * tone, 0.5, { type: 'square', gain: 0.06, to: 66 * tone }); }
  slap() { this.hiss(0.09, 3400, 900, 0.75); this.beep(210, 0.2, { type: 'sine', gain: 0.55, to: 60 }); this.beep(740, 0.28, { type: 'triangle', gain: 0.12, at: 0.05, to: 300 }); }
  pop(k = 1) { this.beep(330 * k, 0.12, { type: 'sine', gain: 0.32, to: 990 * k }); this.hiss(0.05, 2000, 4000, 0.12); }
  boing(k = 1) { for (let i = 0; i < 4; i++) this.beep(150 * k * (1 + i * 0.22), 0.13, { type: 'triangle', gain: 0.2 / (1 + i * 0.4), at: i * 0.08, to: 420 * k * (1 + i * 0.2) }); }
  land(h) { this.beep(120, 0.18, { type: 'sine', gain: Math.min(0.6, 0.16 + h * 0.3), to: 45 }); this.hiss(0.1, 900, 300, 0.1 + h * 0.2); }
  phew() { this.hiss(0.22, 2400, 700, 0.16); this.bell(988, 0.1, 0.05); this.bell(1319, 0.1, 0.12); }
  melt(n = 0) { [0, 4, 7, 12].forEach((h, i) => this.bell(392 * 2 ** ((h + Math.min(12, n)) / 12), 0.13, i * 0.06)); this.pop(1.1); }
  love() { this.bell(1175, 0.06); this.bell(1568, 0.05, 0.06); }
  stink() { this.beep(120, 0.6, { type: 'sawtooth', gain: 0.14, to: 74 }); this.hiss(0.5, 300, 180, 0.3); }
  fire() { this.hiss(0.6, 500, 2200, 0.6); }
  yawn() { this.beep(260, 0.55, { type: 'sine', gain: 0.1, to: 420 }); this.beep(420, 0.4, { type: 'sine', gain: 0.08, at: 0.5, to: 200 }); }
  creak(k) { this.beep(200 + k * 700, 0.05, { type: 'triangle', gain: 0.05 + k * 0.08 }); }
  // An animal's own call, higher for small ones, lower when cross
  say([kind, rate = 1], mood = 1, volume = 0.8) { const id = 'say_' + kind; this.play(id, volume, 160, Math.max(0.35, Math.min(2.4, rate * mood * (0.95 + Math.random() * 0.1)))); }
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
  play(id, volume = 1, wait = 400, rate = 1) { const now = performance.now(); if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return; this.last[id] = now; const a = (this.pools[id] = this.pools[id] || this.element(id)); if (!a) return; a.preservesPitch = false; a.webkitPreservesPitch = false; a.playbackRate = rate; a.currentTime = 0; a.volume = volume; a.play().catch(() => {}); }
  rest() { this.purr(0); for (const l of Object.values(this.loops)) { l.now = 0; l.a.pause(); } }
  stop() { this.muted = true; this.scene(false); this.rest(); if (this.c) this.c.close(); this.c = null; this.eng = null; }
}
