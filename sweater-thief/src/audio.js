const VOLUME = { sfx_catch: 0.55, sfx_snip: 0.6, sfx_sneeze: 0.9, sfx_newsweater: 0.7, sfx_popcorn: 0.6, sfx_rocket: 0.6, sfx_thunder: 0.55, sfx_magic: 0.55 };

export class Sound {
  constructor(lib) {
    this.muted = false;
    this.clips = {};
    for (const id of Object.keys(VOLUME)) {
      const asset = lib.getAsset(id);
      if (!asset) continue;
      const clip = new Audio(asset.url);
      clip.preload = 'auto';
      clip.volume = VOLUME[id];
      this.clips[id] = clip;
    }
    const music = lib.getAsset('music');
    if (music) {
      this.music = new Audio(music.url);
      this.music.loop = true;
      this.music.volume = 0.32;
    }
  }

  // Browsers only allow sound after a tap, so this runs on every press.
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.music?.paused && !this.muted) this.music.play().catch(() => {});
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.music?.pause();
    else this.unlock();
  }

  play(id) {
    const clip = this.clips[id];
    if (!clip || this.muted) return;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  }

  note(step, length = 0.16, volume = 0.13) {
    if (!this.ctx || this.muted) return;
    const scale = [0, 2, 4, 7, 9];
    const semitone = scale[step % 5] + 12 * Math.floor(step / 5);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 392 * 2 ** (semitone / 12);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  stop() {
    this.music?.pause();
    this.ctx?.close().catch(() => {});
  }
}
