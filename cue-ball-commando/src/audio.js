const CLIPS = { sfx_clack: [6, 0.35], sfx_boom: [3, 0.6], sfx_break: [4, 0.5] };
const SONGS = ['music_menu', 'music_fight', 'music_boss'];

// Generated clips for the big moments, short synth notes for everything that repeats quickly.
export class Sound {
  constructor(lib, volume) {
    this.muted = false;
    this.last = {};
    this.pools = {};
    this.songs = {};
    for (const [id, [size, gain]] of Object.entries(CLIPS)) {
      const asset = lib.getAsset(id);
      if (!asset) continue;
      this.pools[id] = Array.from({ length: size }, () => {
        const clip = new Audio(asset.url);
        clip.preload = 'auto';
        clip.volume = gain;
        return clip;
      });
    }
    for (const id of SONGS) {
      const asset = lib.getAsset(id);
      if (!asset) continue;
      const song = new Audio(asset.url);
      song.loop = true;
      song.preload = 'none';
      song.volume = volume;
      this.songs[id] = song;
    }
  }

  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.muted && this.song?.paused) this.song.play().catch(() => {});
  }

  music(id) {
    const next = this.songs[id];
    if (next === this.song) return;
    this.song?.pause();
    this.song = next;
    if (next) {
      next.currentTime = 0;
      if (this.ctx && !this.muted) next.play().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.song?.pause();
    else this.unlock();
  }

  clip(id) {
    const pool = this.pools[id];
    if (!pool || this.muted) return;
    const clip = pool.shift();
    pool.push(clip);
    clip.currentTime = 0;
    clip.play().catch(() => {});
  }

  tone(from, to, length, volume, type = 'triangle', delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  // Skips a sound that would only stack on top of the same one.
  ready(id, gap) {
    const now = performance.now();
    if (now - (this.last[id] || 0) < gap) return false;
    this.last[id] = now;
    return true;
  }

  chord(notes, step = 0.09) {
    notes.forEach((n, i) => this.tone(n, n, 0.3, 0.13, 'triangle', i * step));
  }

  take(event) {
    switch (event.type) {
      case 'shoot': {
        const low = { rifle: 420, scatter: 240, longcue: 300, popper: 180 }[event.weapon];
        this.tone(low * 1.8, low * 0.5, 0.09, 0.09, 'square');
        break;
      }
      case 'botShoot': if (this.ready('botShoot', 60)) this.tone(260, 110, 0.12, 0.06, 'sawtooth'); break;
      case 'bounce': if (event.mine && this.ready('bounce', 50)) this.clip('sfx_clack'); break;
      case 'hit': if (this.ready('hit', 35)) this.tone(500 + event.bounced * 260, 300 + event.bounced * 200, 0.08, 0.1); break;
      case 'clank': if (this.ready('clank', 80)) this.tone(1900, 1500, 0.09, 0.05, 'square'); break;
      case 'kill': this.clip(event.boss ? 'sfx_boom' : 'sfx_break'); if (event.bounced) this.chord([660, 990], 0.06); break;
      case 'boom': this.clip('sfx_boom'); break;
      case 'slam': this.clip('sfx_boom'); break;
      case 'hurt': this.tone(300, 70, 0.35, 0.22, 'sawtooth'); break;
      case 'guard': this.tone(700, 1100, 0.18, 0.12); break;
      case 'dash': this.tone(240, 760, 0.14, 0.08, 'sine'); break;
      case 'loaded': this.tone(900, 1300, 0.06, 0.06, 'square'); break;
      case 'gadget': this.chord([440, 660, 880], 0.05); break;
      case 'volley': this.tone(1200, 1700, 0.3, 0.08, 'square'); break;
      case 'bossWind': this.tone(130, 90, 0.4, 0.13, 'sawtooth'); break;
      case 'wave': this.chord([392, 523]); break;
      case 'won': this.chord([523, 659, 784, 1047]); break;
      case 'lost': this.chord([392, 330, 262, 196], 0.14); break;
      default:
    }
  }

  tap() {
    this.tone(620, 820, 0.06, 0.08);
  }

  stop() {
    this.song?.pause();
    this.ctx?.close().catch(() => {});
  }
}
