// Plain Audio elements: the platform's sound files cannot be read by the Web Audio API.
export class Sound {
  constructor(musicLevel) {
    this.musicLevel = musicLevel;
    this.on = true;
    this.pools = {};
    this.loops = {};
    this.last = {};
  }

  element(id) {
    const url = window.lib.getAsset(id)?.url;
    if (!url) return null;
    const a = new Audio(url);
    a.preload = 'auto';
    a.preservesPitch = false;
    return a;
  }

  // Call from a tap: browsers only allow sound after one.
  start() {
    if (this.started) return;
    this.started = true;
    for (const [id, volume] of [['music', this.musicLevel], ['amb_lake', 0.35]]) {
      const a = this.element(id);
      if (!a) continue;
      a.loop = true;
      a.volume = volume;
      this.loops[id] = a;
    }
    this.apply();
  }

  apply() {
    for (const a of Object.values(this.loops)) {
      if (this.on && !document.hidden) a.play().catch(() => {});
      else a.pause();
    }
  }

  toggle(on) {
    this.on = on;
    this.apply();
  }

  play(id, volume = 1, rate = 1, gap = 0.05) {
    const now = performance.now() / 1000;
    if (!this.on || !this.started || now - (this.last[id] || 0) < gap) return;
    this.last[id] = now;
    const pool = (this.pools[id] ||= { list: [], at: 0 });
    if (pool.list.length < 4) {
      const a = this.element(id);
      if (!a) return;
      pool.list.push(a);
    }
    const a = pool.list[pool.at++ % pool.list.length];
    a.currentTime = 0;
    a.volume = Math.max(0, Math.min(1, volume));
    a.playbackRate = rate;
    a.play().catch(() => {});
  }
}
