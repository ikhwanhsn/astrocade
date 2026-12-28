import { W, H, INK } from './config.js';
import { SWEATERS } from './sweaters.js';
import { TRICKS, uncaught } from './tricks.js';
import { backdrop, giant, halo, label, roundRect, silhouette, sprite } from './draw.js';

const CORAL = '#ff6b57';
const TEAL = '#2fa898';
const PURPLE = '#7a55c7';

export const soundButton = (app) => ({ x: 600, y: 32, w: 96, h: 96, r: 30, color: PURPLE, icon: 'sound', off: app.save.muted, tap: () => app.toggleSound() });
const backButton = (app, to) => ({ x: 24, y: 32, w: 96, h: 96, r: 30, color: PURPLE, icon: 'back', tap: () => app.show(to) });

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 46);
  ctx.fillStyle = 'rgba(29,27,75,.86)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#8fa3ff';
  ctx.stroke();
}

// One trick sheep fitted into a square: its picture once caught, a dark shape
// before that.
function portrait(ctx, app, kind, x, y, size, rotate = 0) {
  const img = app.images[kind];
  if (!img) return label(ctx, '?', x, y, size * 0.6, '#8fa3ff');
  const width = size * Math.min(1, img.width / img.height);
  const known = app.save.flock[kind] > 0;
  sprite(ctx, known ? img : silhouette(img, '#343a8c'), x, y, width, { rotate });
}

function dim(ctx, amount) {
  ctx.fillStyle = `rgba(16,17,56,${amount})`;
  ctx.fillRect(0, 0, W, H);
}

function logo(ctx, time) {
  const word = (text, y, size, colors) => {
    const step = size * 0.8;
    [...text].forEach((ch, i) => {
      const x = W / 2 + (i - (text.length - 1) / 2) * step;
      label(ctx, ch, x, y + Math.sin(time * 2 + i * 0.6) * 6, size, colors[i % colors.length], { stroke: 0.22 });
    });
  };
  word('SWEATER', 250, 104, ['#ff6b57', '#ffb13d', '#ffe3b8']);
  word('THIEF', 368, 124, ['#ffffff', '#bfe9ff']);
}

export const title = {
  buttons: (app) => [
    { x: 210, y: 610, w: 300, h: 140, r: 50, color: CORAL, icon: 'play', tap: () => app.play() },
    { x: 80, y: 632, w: 104, h: 104, color: TEAL, icon: 'sweater', tap: () => app.show('wardrobe') },
    { x: 536, y: 632, w: 104, h: 104, color: TEAL, icon: 'trophy', tap: () => app.showLeaderboard('title') },
    { x: 24, y: 32, w: 96, h: 96, r: 30, color: PURPLE, icon: 'sheep', tap: () => app.showFlock('title') },
    soundButton(app),
  ],
  draw(ctx, app) {
    const { images, time, config } = app;
    backdrop(ctx, images.bg);
    const unravel = 0.72 + Math.sin(time * 0.9) * 0.26;
    giant(ctx, images.giant, SWEATERS[app.save.wear], unravel, { ...config.giant, time });
    for (const [x, y, p] of [[110, 480, 0], [610, 500, 2], [330, 505, 4]]) {
      const bob = Math.sin(time * 1.6 + p);
      sprite(ctx, images.sheep, x + Math.sin(time * 0.5 + p) * 24, y + bob * 10, 104, { flip: p === 2, rotate: bob * 0.06 });
    }
    logo(ctx, time);
  },
};

export const over = {
  buttons: (app) => [
    { x: 210, y: 780, w: 300, h: 140, r: 50, color: CORAL, icon: 'retry', tap: () => app.play() },
    { x: 80, y: 802, w: 104, h: 104, color: TEAL, icon: 'home', tap: () => app.show('title') },
    { x: 536, y: 802, w: 104, h: 104, color: TEAL, icon: 'trophy', tap: () => app.showLeaderboard('over') },
    { x: 80, y: 530, w: 560, h: 210, bare: true, tap: () => app.showFlock('over') },
  ],
  draw(ctx, app) {
    app.run.draw(ctx);
    dim(ctx, 0.45);
    panel(ctx, 80, 210, 560, 540);
    const { score, level } = app.run.world;
    label(ctx, String(score), W / 2, 310, 116, app.run.newBest ? '#ffe45c' : '#fff');
    label(ctx, app.run.newBest ? 'NEW BEST' : `BEST ${app.save.best}`, W / 2, 398, 42, app.run.newBest ? '#ff9f40' : '#b9c6ff');
    const shown = Math.min(level + 1, 6);
    for (let i = 0; i < shown; i++) {
      const design = SWEATERS[(app.save.wear + level - shown + 1 + i) % SWEATERS.length];
      giant(ctx, app.images.giant, design, 1, { x: W / 2 + (i - (shown - 1) / 2) * 86, y: 476, scale: 0.13 });
    }
    this.drawNext(ctx, app);
  },
  // Tonight's reason to go again: the shape of the sheep that opens the next
  // run, or the whole flock once there is nothing left to find.
  drawNext(ctx, app) {
    const next = uncaught(app.save.tricks, app.save.flock)[0];
    if (!next) {
      TRICKS.forEach((t, i) => portrait(ctx, app, t.kind, 154 + (i % 4) * 137, 590 + Math.floor(i / 4) * 96, 86));
      return;
    }
    const bob = Math.sin(app.time * 3);
    halo(ctx, 245, 640, 150, '255,228,92', 0.75 + bob * 0.2);
    portrait(ctx, app, next, 245, 640 + bob * 6, 168, bob * 0.07);
    label(ctx, '?', 245, 645 + bob * 6, 84, '#ffe45c');
    label(ctx, 'NEXT RUN', 470, 612, 46, '#ffe45c');
    label(ctx, `${TRICKS.filter((t) => app.save.flock[t.kind]).length}/${TRICKS.length}`, 470, 676, 46, '#b9c6ff');
  },
};

export const flock = {
  buttons: (app) => [backButton(app, app.flockFrom)],
  draw(ctx, app) {
    backdrop(ctx, app.images.bg);
    dim(ctx, 0.5);
    label(ctx, `${TRICKS.filter((t) => app.save.flock[t.kind]).length}/${TRICKS.length}`, W / 2, 82, 64);
    TRICKS.forEach((trick, i) => {
      const x = 52 + (i % 2) * 316;
      const y = 190 + Math.floor(i / 2) * 262;
      const count = app.save.flock[trick.kind] ?? 0;
      const medal = [[100, '#ffe45c'], [30, '#dfe7ff'], [10, '#ffb27a']].find(([n]) => count >= n);
      roundRect(ctx, x, y, 300, 240, 40);
      ctx.fillStyle = count ? 'rgba(122,140,255,.45)' : 'rgba(16,17,56,.6)';
      ctx.fill();
      ctx.lineWidth = medal ? 10 : 4;
      ctx.strokeStyle = medal ? medal[1] : INK;
      ctx.stroke();
      const bob = Math.sin(app.time * 2 + i);
      portrait(ctx, app, trick.kind, x + 150, y + 100 + bob * 5, 158, bob * 0.05);
      label(ctx, count ? `×${count}` : '?', x + 150, y + 206, 38, medal ? medal[1] : '#fff');
    });
  },
};

export const wardrobe = {
  buttons(app) {
    const cells = SWEATERS.map((_, i) => ({
      x: 52 + (i % 2) * 316, y: 190 + Math.floor(i / 2) * 262, w: 300, h: 240, r: 40, bare: true,
      tap: () => app.save.unlocked.includes(i) && app.wear(i),
    }));
    return [backButton(app, 'title'), ...cells];
  },
  draw(ctx, app) {
    backdrop(ctx, app.images.bg);
    dim(ctx, 0.5);
    label(ctx, `${app.save.unlocked.length}/${SWEATERS.length}`, W / 2, 82, 64);
    this.buttons(app).slice(1).forEach((cell, i) => {
      const owned = app.save.unlocked.includes(i);
      roundRect(ctx, cell.x, cell.y, cell.w, cell.h, cell.r);
      ctx.fillStyle = owned ? 'rgba(122,140,255,.45)' : 'rgba(16,17,56,.6)';
      ctx.fill();
      ctx.lineWidth = app.save.wear === i ? 10 : 4;
      ctx.strokeStyle = app.save.wear === i ? '#ffe45c' : INK;
      ctx.stroke();
      const cx = cell.x + cell.w / 2;
      const cy = cell.y + cell.h / 2;
      ctx.globalAlpha = owned ? 1 : 0.28;
      giant(ctx, app.images.giant, SWEATERS[i], owned ? 1 : 0, { x: cx, y: cy, scale: 0.4, time: app.time + i });
      ctx.globalAlpha = 1;
      if (!owned) label(ctx, '?', cx, cy + 30, 96);
    });
  },
};

export const leaderboard = {
  buttons: (app) => [backButton(app, app.leaderboardFrom)],
  draw(ctx, app) {
    backdrop(ctx, app.images.bg);
    dim(ctx, 0.5);
    label(ctx, 'TOP THIEVES', W / 2, 82, 54);
    panel(ctx, 50, 180, 620, 1030);
    const board = app.board;
    if (board === 'loading' || !board?.length) {
      const bob = Math.sin(app.time * 2) * 14;
      sprite(ctx, app.images.mouse, W / 2, 610 + bob, 150);
      if (board !== 'loading') label(ctx, board ? 'Be the first!' : 'Scores are offline', W / 2, 830, 42, '#b9c6ff');
      return;
    }
    board.forEach((entry, i) => {
      const y = 250 + i * 98;
      label(ctx, String(i + 1), 110, y, 46, ['#ffe45c', '#dfe7ff', '#ffb27a'][i] ?? '#8fa3ff');
      const name = String(entry.username ?? '?');
      label(ctx, name.length > 14 ? `${name.slice(0, 13)}…` : name, 165, y, 36, '#fff', { align: 'left', stroke: 0 });
      label(ctx, String(entry.score), 625, y, 42, '#fff', { align: 'right', stroke: 0 });
    });
  },
};
