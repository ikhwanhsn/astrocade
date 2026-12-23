// Serves the game with a stand-in for the Astrocade host: window.lib, gameConfig and mode.
// ?mode=edit opens the editor, ?quality=0..3 fixes the graphics level.
// ARMIES=folder serves freshly sculpted .glb files from there instead of the uploaded ones.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const armies = process.env.ARMIES;
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };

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
  window.lib = {
    getAsset: (id) => assets[id],
    log: (message) => { window.stubCalls.push(['log', message]); console.warn(message); },
    showGameParameters: note('showGameParameters'),
    getUserGameState: async () => ({ success: true, state: JSON.parse(localStorage.getItem('stub-save') || 'null') }),
    saveUserGameState: async (state) => { localStorage.setItem('stub-save', JSON.stringify(state)); return { success: true, state }; },
    addPlayerScoreToLeaderboard: async (score) => { window.stubCalls.push(['score', score]); localStorage.setItem('stub-score', score); return { success: true, entries: [], userRank: 1 }; },
    getTopNEntriesFromLeaderboard: async () => ({ success: true, entries: localStorage.getItem('stub-score') ? [{ username: 'you', score: Number(localStorage.getItem('stub-score')) }] : [] }),
    share: async (options) => { window.stubCalls.push(['share', options.title, options.image?.width]); },
    haptics: { supported: false, play: note('haptic'), start: note('hapticStart'), stop: note('hapticStop') },
  };
  window.addEventListener('load', () => window.run(window.mode));
</script>`;

http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname.replace(/^\/$/, '/index.html');
  const local = armies && name.startsWith('/armies/');
  const file = local ? path.join(armies, path.basename(name)) : path.join(root, name);
  if (!(local || file.startsWith(root)) || !fs.existsSync(file)) {
    res.writeHead(name === '/favicon.ico' ? 204 : 404).end();
    return;
  }
  let body = fs.readFileSync(file);
  if (name === '/index.html') {
    const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
    body = body.toString().replace('</head>', () => `${stub.replace('__ASSETS__', () => {
      const map = JSON.parse(read('asset_map.json'));
      if (armies) for (const n of ['dawn', 'obsidian', 'iron', 'bone', 'deep', 'mare']) map[`army_${n}`] = { url: `/armies/${n}.glb`, type: 'model_3d' };
      return JSON.stringify(map);
    }).replace('__CONFIG__', () => read('game_config.json'))}</head>`);
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', () => console.log('ready'));
