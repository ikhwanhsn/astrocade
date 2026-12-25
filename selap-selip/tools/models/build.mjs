// Builds src/models.js: node tools/models/build.mjs (needs three, three-mesh-bvh and meshoptimizer).
import fs from 'node:fs';
import { packAll } from './kit.mjs';
import * as V from './vehicles.mjs';
import * as S from './scenery.mjs';

const started = Date.now();
const all = [...V.cars(), V.bajaj(), ...V.buses(), ...V.trucks(), V.bikeWheel(), ...V.playerBikes(), ...V.riders(), ...V.npcBikes(), V.door(), V.train(), ...S.plants(), ...S.houses(), ...S.street(), ...S.hazards(), ...S.people()];
const { head, data } = await packAll(all);
let tris = 0;
for (const [name, n, i, , , , , , , , far] of head) { tris += i / 3; console.log(name.padEnd(16), String(n).padStart(6), String(i / 3).padStart(6), String(far / 3).padStart(6)); }
console.log(all.length + ' models, ' + tris + ' triangles, ' + data.length + ' bytes, ' + (Date.now() - started) + ' ms');
fs.writeFileSync(new URL('../../src/models.js', import.meta.url), '// Made by tools/models/build.mjs.\nexport const HEAD = ' + JSON.stringify(head) + ';\nexport const DATA = "' + data.toString('base64') + '";\n');
