// Engine, horn and chimes are synthesised so they answer at once; music, crowd and voices are plain Audio elements.
export class Sound {
  constructor(level) { this.level = level; this.on = true; this.musicOn = true; this.loops = {}; this.pools = {}; this.last = {}; }

  element(id) {
    const url = window.lib.getAsset(id)?.url;
    if (!url) return null;
    const a = new Audio(url);
    a.preload = 'auto';
    return a;
  }

  // Call from a tap: browsers only allow sound after one.
  start() {
    if (this.started) return;
    this.started = true;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      const c = (this.c = new C());
      this.out = c.createGain(); this.out.gain.value = this.on ? 1 : 0;
      const squash = c.createDynamicsCompressor(); this.out.connect(squash); squash.connect(c.destination);
      // Two detuned saws and a sub through a low-pass: a small single-cylinder engine.
      this.engine = c.createGain(); this.engine.gain.value = 0;
      this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 500; this.tone.Q.value = 2;
      this.osc = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 1.012]].map(([type, k]) => { const o = c.createOscillator(); o.type = type; o.k = k; const g = c.createGain(); g.gain.value = 0.33; o.connect(g); g.connect(this.tone); o.start(); return o; });
      this.putt = c.createOscillator(); this.putt.type = 'square'; const depth = c.createGain(); depth.gain.value = 0.35; const chop = c.createGain(); chop.gain.value = 0.65; this.putt.connect(depth); depth.connect(chop.gain); this.putt.start();
      this.tone.connect(chop); chop.connect(this.engine); this.engine.connect(this.out);
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = n;
    } catch (e) { this.c = null; }
    this.apply();
  }

  rev(v, pull, quiet) {
    if (!this.c || !this.engine) return;
    const t = this.c.currentTime;
    // Four gears, so the note climbs and drops.
    const gear = Math.min(3, Math.floor(v / 5));
    const k = 0.35 + ((v - gear * 5) / 5) * 0.65;
    const hz = v < 0.5 ? 34 : 46 + k * 44 + gear * 8;
    for (const o of this.osc) o.frequency.setTargetAtTime(hz * o.k, t, 0.06);
    this.putt.frequency.setTargetAtTime(hz / 2.5, t, 0.06);
    this.tone.frequency.setTargetAtTime(320 + k * 700 * (pull ? 1 : 0.4), t, 0.08);
    this.engine.gain.setTargetAtTime(quiet ? 0 : 0.07 + (pull ? 0.045 : 0), t, 0.08);
  }

  beep(hz, len, { type = 'square', gain = 0.1, at = 0, to, lp } = {}) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime + at;
    const o = this.c.createOscillator(); const g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.setValueAtTime(gain, t + Math.max(0.01, len - 0.05)); g.gain.linearRampToValueAtTime(0, t + len);
    let end = g;
    if (lp) { const f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; g.connect(f); end = f; }
    o.connect(g); end.connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }

  hiss(len, from, to, gain = 0.2, at = 0) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime + at;
    const s = this.c.createBufferSource(); s.buffer = this.noise; const f = this.c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; const g = this.c.createGain();
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + len * 0.3); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len);
  }

  // Two short toots, the polite street kind.
  horn() { for (const at of [0, 0.13]) { this.beep(610, 0.1, { gain: 0.1, at, lp: 2600 }); this.beep(768, 0.1, { gain: 0.08, at, lp: 2600 }); } }
  reply(low) { const h = low ? 233 : 440; this.beep(h, 0.32, { gain: 0.05, lp: 1500 }); this.beep(h * 1.26, 0.32, { gain: 0.045, lp: 1500 }); }
  telolet() { [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.39], [784, 0.56], [880, 0.69], [1047, 0.82], [659, 0.99], [784, 1.12], [523, 1.25]].forEach(([hz, at]) => { this.beep(hz, 0.13, { type: 'sawtooth', gain: 0.07, at, lp: 3200 }); this.beep(hz * 1.26, 0.13, { type: 'sawtooth', gain: 0.035, at, lp: 3200 }); }); }
  // Slendro-like steps: each pass in a row climbs one.
  chime(step, bright) { const scale = [523, 599, 698, 799, 915]; const i = Math.min(step, 14); const hz = scale[i % 5] * 2 ** Math.floor(i / 5); this.beep(hz, 0.22, { type: 'triangle', gain: 0.13 }); this.beep(hz * 2.76, 0.09, { type: 'sine', gain: 0.05 }); if (bright) this.beep(hz * 1.5, 0.26, { type: 'triangle', gain: 0.09, at: 0.05 }); }
  whoosh() { this.hiss(0.24, 500, 1900, 0.2); }
  bell() { this.beep(1318, 0.16, { type: 'triangle', gain: 0.07 }); this.beep(1046, 0.16, { type: 'triangle', gain: 0.07, at: 0.3 }); }
  thud() { this.beep(120, 0.18, { type: 'sine', gain: 0.4, to: 44 }); this.hiss(0.12, 900, 300, 0.25); }
  scrape() { this.hiss(0.28, 2600, 1200, 0.3); this.beep(180, 0.1, { type: 'square', gain: 0.05, to: 90 }); }
  splash() { this.hiss(0.5, 1400, 400, 0.35); }
  tap() { this.beep(760, 0.05, { type: 'triangle', gain: 0.1 }); }
  coin(at = 0) { this.beep(988, 0.07, { type: 'square', gain: 0.045, at }); this.beep(1319, 0.18, { type: 'square', gain: 0.045, at: at + 0.07 }); }
  // Five coins in a row climb a scale.
  clink(step) { const hz = [988, 1109, 1319, 1480, 1760][step] || 1760; this.beep(hz, 0.05, { type: 'square', gain: 0.03 }); this.beep(hz * 1.5, 0.13, { type: 'triangle', gain: 0.07, at: 0.04 }); }
  win() { [523, 659, 784, 1047].forEach((h, i) => this.beep(h, 0.3, { type: 'triangle', gain: 0.13, at: i * 0.11 })); }

  loop(id, want) {
    let l = this.loops[id];
    if (!l) { if (want <= 0 || !this.started) return; const a = this.element(id); if (!a) return; a.loop = true; a.volume = 0; l = this.loops[id] = { a, now: 0 }; }
    l.want = want;
    if (want > 0 && l.a.paused && !document.hidden) l.a.play().catch(() => {});
  }

  // Fades towards what was asked for; call every frame.
  tick(dt) {
    for (const l of Object.values(this.loops)) {
      const want = document.hidden ? 0 : l.want || 0;
      l.now += Math.max(-dt * 1.2, Math.min(dt * 0.9, want - l.now));
      l.a.volume = Math.max(0, Math.min(1, l.now));
      if (l.now <= 0.001 && !l.a.paused) l.a.pause();
    }
  }

  scene({ song, crowd = 0, rain = 0 }) {
    this.song = song; this.crowd = crowd; this.rain = rain;
    for (const id of ['music_day', 'music_night', 'music_menu']) this.loop(id, this.musicOn && this.started && id === song ? this.level : 0);
    this.loop('amb_macet', this.on ? crowd : 0);
    this.loop('amb_hujan', this.on ? rain : 0);
  }

  apply() { if (this.out) this.out.gain.value = this.on ? 1 : 0; this.scene(this); }

  play(id, volume = 1, wait = 60) {
    const now = performance.now();
    if (!this.on || !this.started || now - (this.last[id] || -1e9) < wait) return false;
    this.last[id] = now;
    const a = (this.pools[id] ||= this.element(id));
    if (!a) return false;
    a.currentTime = 0; a.volume = volume; a.play().catch(() => {});
    return true;
  }

  rest() { this.rev(0, false, true); for (const l of Object.values(this.loops)) { l.want = 0; l.now = 0; l.a.pause(); } }
  stop() { this.rest(); this.on = false; this.c?.close?.(); this.c = null; }
}
