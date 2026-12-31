// Boots the game, holds the thumb, blows, and reports the first look. node test/smoke.mjs <out>
import fs from 'node:fs';
import { open } from './drive.mjs';
const out = process.argv[2] || '/tmp/pp'; fs.mkdirSync(out, { recursive: true });
const g = await open({ out });
let s = await g.state();
console.log('boot', JSON.stringify(s));
await g.shot('01-start');
await g.touch('touchStart', 360, 880);
await g.step(60);
s = await g.state();
console.log('held 1s', JSON.stringify({ blow: s.blow, r: s.r, d: s.d, items: s.items, haz: s.haz }));
await g.shot('02-blown');
await g.touch('touchEnd');
await g.step(30);
s = await g.state();
console.log('released 0.5s', JSON.stringify({ blow: s.blow, r: s.r, d: s.d }));
console.log('errors', g.errors);
await g.browser.close();
