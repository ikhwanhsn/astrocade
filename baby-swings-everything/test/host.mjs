// Serves the game with a stand-in for the Astrocade host: window.lib, gameConfig and mode.
// ?mode=edit opens the editor, ?quality=0.6 (to 1) fixes the picture size. ASSETS=folder serves local pictures and sounds instead of the uploaded ones.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const local = process.env.ASSETS;
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };

const stub = `<script>
  window.stubCalls = [];
  const assets = __ASSETS__;
  const config = __CONFIG__;
  delete config.persistent_storage_config;
  const quality = new URLSearchParams(location.search).get('quality');
  if (quality) config.tuning.quality = quality;
  window.gameConfig = config;
  window.mode = new URLSearchParams(location.search).get('mode') || 'play';
  const note = (name) => (...args) => { window.stubCalls.push([name, ...args]); };
  const board = [['Holly', 184500], ['Jack F', 92900], ['Pine', 41200], ['Wen <b>', 16400], ['Olu', 3150]].map(([username, score]) => ({ username, score, profilePicture: null }));
  window.lib = {
    getAsset: (id) => assets[id],
    log: (message) => { window.stubCalls.push(['log', message]); console.warn(message); },
    showGameParameters: note('showGameParameters'),
    getUserGameState: async () => ({ success: true, state: JSON.parse(localStorage.getItem('stub-save') || 'null') }),
    saveUserGameState: async (state) => { localStorage.setItem('stub-save', JSON.stringify(state)); return { success: true, state }; },
    addPlayerScoreToLeaderboard: async (score) => { window.stubCalls.push(['score', score]); const mine = Math.max(score, Number(localStorage.getItem('stub-score') || 0)); localStorage.setItem('stub-score', mine); return { success: true, entries: [], userRank: 1 + board.filter((b) => b.score > mine).length }; },
    getTopNEntriesFromLeaderboard: async () => { const mine = Number(localStorage.getItem('stub-score') || 0); const entries = [...board, ...(mine ? [{ username: 'You', score: mine }] : [])].sort((a, b) => b.score - a.score); return { success: true, entries, userRank: mine ? entries.findIndex((e) => e.username === 'You') + 1 : null }; },
    share: async (options) => { window.lastShare = options.image && options.image.toDataURL('image/jpeg', 0.85); window.stubCalls.push(['share', options.title, options.image && options.image.width]); },
    haptics: { supported: false, play: note('haptic'), start: note('hapticStart'), stop: note('hapticStop') },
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
