// Serves Bigger Than Me! with a stand-in for the Astrocade host: window.lib, gameConfig and mode.
// ?mode=edit opens the editor. ?cam=granted makes the stand-in camera return a bright orange room;
// ?cam=denied refuses it; ?cam=none hides it. ASSETS=folder serves local audio files.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const local = process.env.ASSETS;
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };

const stub = `<script>
  window.stubCalls = [];
  const assets = __ASSETS__;
  const config = __CONFIG__;
  delete config.persistent_storage_config;
  window.gameConfig = config;
  const qs = new URLSearchParams(location.search);
  window.mode = qs.get('mode') || 'play';
  const note = (name) => (...args) => { window.stubCalls.push([name, ...args]); };
  const board = [["Maya", 1845], ["Rico", 1290], ["Holly", 842], ["Wen", 312], ["Olu", 51]].map(([username, score]) => ({ username, score, profilePicture: null }));
  // a stand-in camera picture: a warm orange room with a bright lamp
  function fakeVideo() {
    const c = document.createElement('canvas'); c.width = 160; c.height = 120;
    const g = c.getContext('2d');
    g.fillStyle = '#f58a2a'; g.fillRect(0, 0, 160, 120);
    g.fillStyle = '#ffb347'; g.fillRect(0, 0, 160, 70);
    g.fillStyle = '#7a5230'; g.fillRect(0, 88, 160, 32);
    g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(124, 22, 12, 0, 6.2832); g.fill();
    return c;
  }
  const camMode = qs.get('cam') || 'granted';
  const video = fakeVideo();
  window.lib = {
    getAsset: (id) => assets[id],
    log: (message) => { window.stubCalls.push(['log', message]); },
    showGameParameters: note('showGameParameters'),
    getUserGameState: async () => ({ success: true, state: JSON.parse(localStorage.getItem('stub-save') || 'null') }),
    saveUserGameState: async (state) => { localStorage.setItem('stub-save', JSON.stringify(state)); return { success: true, state }; },
    addPlayerScoreToLeaderboard: async (score) => { window.stubCalls.push(['score', score]); const mine = Math.max(score, Number(localStorage.getItem('stub-score') || 0)); localStorage.setItem('stub-score', mine); return { success: true, entries: [], userRank: 1 + board.filter((b) => b.score > mine).length }; },
    getTopNEntriesFromLeaderboard: async () => { const mine = Number(localStorage.getItem('stub-score') || 0); const entries = [...board, ...(mine ? [{ username: 'You', score: mine }] : [])].sort((a, b) => b.score - a.score); return { success: true, entries, userRank: mine ? entries.findIndex((e) => e.username === 'You') + 1 : null }; },
    share: async (options) => { window.lastShare = options.image && options.image.toDataURL ? options.image.toDataURL('image/jpeg', 0.85) : null; window.stubCalls.push(['share', options.title, options.image && options.image.width]); },
    haptics: { supported: false, play: note('haptic'), start: note('hapticStart'), stop: note('hapticStop') },
    camera: {
      supported: camMode !== 'none',
      video: camMode === 'granted' ? video : null,
      stream: null,
      start: async (opt) => { note('cameraStart')(opt && opt.once ? 'once' : 'first'); window.stubCalls.push(['camStart', camMode]); return camMode === 'granted' ? 'granted' : camMode === 'denied' ? 'denied' : 'unavailable'; },
      stop: note('cameraStop'),
      snapshot: async () => null,
    },
  };
  window.addEventListener('load', () => window.run(window.mode));
</script>`;

http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname.replace(/^\/$/, '/index.html');
  const inside = local && name.startsWith('/local/');
  const file = inside ? path.join(local, path.basename(name)) : path.join(root, name);
  if (!(inside || file.startsWith(root)) || !fs.existsSync(file)) { res.writeHead(name === '/favicon.ico' ? 204 : 404).end(); return; }
  let body = fs.readFileSync(file);
  if (name === '/index.html') {
    const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
    const map = JSON.parse(read('asset_map.json'));
    if (local) for (const f of fs.readdirSync(local)) map[path.parse(f).name] = { ...map[path.parse(f).name], url: '/local/' + f };
    body = body.toString().replace('</head>', () => stub.replace('__ASSETS__', () => JSON.stringify(map)).replace('__CONFIG__', () => read('game_config.json')) + '</head>');
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', () => console.log('ready'));
