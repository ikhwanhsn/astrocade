// Plain Audio elements: the platform's sound files cannot be read by the Web Audio API.
export class Sound {
  constructor(level) {
    this.level = level;
    this.on = true;
    this.pools = {};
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
    this.song(this.wanted);
    for (const id of ['sfx_step', 'sfx_shatter', 'sfx_pick', 'sfx_leap', 'sfx_glide', 'sfx_slam', 'sfx_royal']) (this.pools[id] ||= { list: [this.element(id)].filter(Boolean), at: 0 });
  }

  song(id) {
    this.wanted = id;
    if (!this.started || !id || this.music?.id === id) return;
    const old = this.music;
    const a = this.element(id);
    if (!a) return;
    a.loop = true;
    a.volume = 0;
    this.music = { id, a };
    this.apply();
    const began = performance.now();
    clearInterval(this.fade);
    this.fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - began) / 1400);
      a.volume = this.level * k;
      if (old) old.a.volume = this.level * (1 - k);
      if (k >= 1) { clearInterval(this.fade); old?.a.pause(); }
    }, 60);
  }

  apply() {
    const a = this.music?.a;
    if (!a) return;
    if (this.on && !document.hidden) a.play().catch(() => {});
    else a.pause();
  }

  toggle(on) {
    this.on = on;
    this.apply();
  }

  play(id, volume = 1, rate = 1) {
    const now = performance.now();
    if (!this.on || !this.started || now - (this.last[id] || 0) < 50) return;
    this.last[id] = now;
    const pool = (this.pools[id] ||= { list: [], at: 0 });
    if (pool.list.length < 3) {
      const a = this.element(id);
      if (!a) return;
      pool.list.push(a);
      pool.at = pool.list.length - 1;
    }
    const a = pool.list[pool.at++ % pool.list.length];
    a.currentTime = 0;
    a.volume = Math.max(0, Math.min(1, volume));
    a.playbackRate = rate;
    a.play().catch(() => {});
  }

  stop() {
    clearInterval(this.fade);
    this.music?.a.pause();
    this.on = false;
  }
}
