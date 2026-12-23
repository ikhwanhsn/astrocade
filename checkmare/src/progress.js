// The player's save: levels won, stars, chosen court, settings and the match in progress.
const FRESH = { v: 1, level: 1, stars: [], finish: 'ivory', sound: true, taught: false, falls: 0, match: null };

export class Progress {
  constructor() {
    this.data = structuredClone(FRESH);
  }

  async load() {
    try {
      const wait = new Promise((done) => setTimeout(done, 3000));
      const answer = await Promise.race([window.lib.getUserGameState(), wait]);
      if (answer?.state?.v === 1) Object.assign(this.data, answer.state);
    } catch (e) {
      window.lib.log(`save not read: ${e.message}`);
    }
  }

  // Saves settle for a moment first, so a quick run of moves makes one request.
  save(now = false) {
    clearTimeout(this.timer);
    const go = () => { Promise.resolve(window.lib.saveUserGameState(structuredClone(this.data))).catch(() => {}); };
    if (now) go();
    else this.timer = setTimeout(go, 700);
  }

  get score() {
    return this.data.stars.reduce((n, s, i) => n + (s || 0) * (i + 1) * 10, 0);
  }

  won(level, stars) {
    const d = this.data;
    const before = this.score;
    // Endless levels past 200 still count, but the list stays bounded.
    if (level <= 200) {
      while (d.stars.length < level) d.stars.push(0);
      d.stars[level - 1] = Math.max(d.stars[level - 1], stars);
    }
    d.level = Math.max(d.level, level + 1);
    d.match = null;
    d.falls = 0;
    this.save(true);
    if (this.score > before) Promise.resolve().then(() => window.lib.addPlayerScoreToLeaderboard(this.score)).catch(() => {});
  }
}
