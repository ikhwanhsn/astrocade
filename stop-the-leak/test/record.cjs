// Records a gameplay clip with a simulated touch player: node test/record.cjs <folder> <seconds> [skill]
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const folder = process.argv[2] || '/tmp/rec';
const seconds = Number(process.argv[3] || 20);
const skill = process.argv[4] || 'casual';
const raw = path.join(folder, 'raw');
fs.rmSync(raw, { recursive: true, force: true });
fs.mkdirSync(raw, { recursive: true });
spawnSync('node', [path.join(__dirname, 'session.cjs'), skill, String(seconds)], { stdio: 'inherit', env: Object.assign({}, process.env, { RECORD: raw }), timeout: (seconds + 40) * 1000 });
const out = path.join(folder, 'gameplay.mp4');
const r = spawnSync('ffmpeg', ['-y', '-framerate', '6', '-i', path.join(raw, 'f_%04d.png'), '-vf', 'scale=360:640', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '28', out], { stdio: 'inherit' });
console.log('clip', out, fs.existsSync(out) ? fs.statSync(out).size : 'missing');
