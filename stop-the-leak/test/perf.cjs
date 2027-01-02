// Page weight, and frame time in a real Chromium at 720x1280.
const { open } = require('./drive.cjs');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..');
function walk(d) { let out = []; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f === 'test' || f === '.git') continue; out = out.concat(walk(p)); } else if (!/\.(cjs|mjs)$/.test(f)) out.push(p); } return out; }
(async () => {
  const files = walk(root).filter((f) => !/\.(cjs|mjs)$/.test(f));
  let raw = 0, gz = 0;
  for (const f of files) { const b = fs.readFileSync(f); raw += b.length; gz += zlib.gzipSync(b).length; }
  console.log('files', files.length, 'raw', (raw / 1024).toFixed(1) + ' KB', 'gzip', (gz / 1024).toFixed(1) + ' KB');
  const { b, p, errs } = await open();
  await p.tap('#title [data-act="play"]');
  await p.waitForTimeout(1200);
  await p.evaluate(() => { window.leakgame.sim.startVessel(8); window.leakgame.sim.state = 'play'; window.leakgame.sim.loadAct(0); window.leakgame.sim.spawnT = 0; });
  await p.waitForTimeout(1200);
  const fps = await p.evaluate(() => new Promise((res) => {
    const ts = []; let n = 0;
    const tick = (t) => { ts.push(t); if (++n < 120) requestAnimationFrame(tick); else { const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]); d.sort((a, b) => a - b); res({ median: d[d.length >> 1], p90: d[Math.floor(d.length * 0.9)], avg: d.reduce((a, b) => a + b, 0) / d.length }); } };
    requestAnimationFrame(tick);
  }));
  console.log('frame ms median', fps.median.toFixed(1), 'p90', fps.p90.toFixed(1), '=> fps', (1000 / fps.median).toFixed(1));
  console.log('errors', errs.length ? errs.slice(0, 3) : 'none');
  await b.close();
})();
