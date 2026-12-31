// Serves the game with a stand-in for the Astrocade host (window.lib, gameConfig, mode).
// ?mode=edit opens the editor.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.png': 'image/png' };

const stub = `<script>
  window.stubCalls = [];
  const assets = __ASSETS__;
  const config = __CONFIG__;
  delete config.persistent_storage_config;
  window.gameConfig = config;
  window.mode = new URLSearchParams(location.search).get('mode') || 'play';
  const note = (name) => (...args) => { window.stubCalls.push([name, ...args]); };
  const board = [['Holly', 18450], ['Jack F', 11290], ['Pine', 6420], ['Wen <b>', 2140], ['Olu', 420]].map(([username, score]) => ({ username, score, profilePicture: null }));
  window.lib = {
    getAsset: (id) => assets[id],
    log: (message) => { window.stubCalls.push(['log', message]); console.warn(message); },
    showGameParameters: note('showGameParameters'),
    getUserGameState: async () => ({ success: true, state: JSON.parse(localStorage.getItem('stub-save') || 'null') }),
    saveUserGameState: async (state) => { localStorage.setItem('stub-save', JSON.stringify(state)); return { success: true, state }; },
    addPlayerScoreToLeaderboard: async (score) => { window.stubCalls.push(['score', score]); const mine = Math.max(score, Number(localStorage.getItem('stub-score') || 0)); localStorage.setItem('stub-score', mine); return { success: true, entries: [], userRank: 1 + board.filter((b) => b.score > mine).length }; },
    getTopNEntriesFromLeaderboard: async () => { const mine = Number(localStorage.getItem('stub-score') || 0); const entries = [...board, ...(mine ? [{ username: 'You', score: mine }] : [])].sort((a, b) => b.score - a.score); return { success: true, entries, userRank: mine ? entries.findIndex((e) => e.username === 'You') + 1 : null }; },
    share: async (options) => { window.lastShare = options.image && options.image.toDataURL('image/jpeg', 0.85); window.lastShareInfo = { title: options.title, description: options.description, text: options.text, w: options.image && options.image.width, h: options.image && options.image.height }; window.stubCalls.push(['share', options.title, options.image && options.image.width]); },
    haptics: { supported: true, play: note('haptic'), start: note('hapticStart'), stop: note('hapticStop') },
  };
  window.addEventListener('load', () => window.run(window.mode));
</script>`;

http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname.replace(/^\/$/, '/index.html');
  const file = path.join(root, name);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(name === '/favicon.ico' ? 204 : 404).end(); return; }
  let body = fs.readFileSync(file);
  if (name === '/index.html') {
    const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
    body = body.toString().replace('</head>', () => stub.replace('__ASSETS__', () => read('asset_map.json')).replace('__CONFIG__', () => read('game_config.json')) + '</head>');
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', () => console.log('ready'));
