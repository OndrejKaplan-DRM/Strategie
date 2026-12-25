// Otisk běžných partií: tři celé partie počítačů na třech mapách, polohy a zdraví každých 50 kroků. Po úpravě, která nemá měnit
// pravidla, musí vyjít stejná čísla jako před ní: node tools/otisk.mjs [minut]
import { createHash } from 'node:crypto';
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';

const MINUT = +(process.argv[2] || 14);
for (const [map, fs, urovne, seed] of [
  ['hraz', ['hut', 'priliv'], [2, 2], 41],
  ['zebra', ['chor', 'hut'], [1, 3], 42],
  ['kotel', ['priliv', 'chor', 'hut'], [2, 0, 2], 43],
]) {
  const h = createHash('sha256'),
    W = new World(
      buildMap(structuredClone(MAPS[map])),
      fs.map((faction, start) => ({ faction, start })),
      { seed, mista: true, udalosti: true, zver: true }
    );
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new AI(W, p, urovne[i]));
  while (W.t < MINUT * 60 && !W.over) {
    W.step();
    W.events.length = 0;
    if (W.tick % 50) continue;
    for (const u of W.units) h.update(`${u.id},${u.type},${u.x},${u.z},${u.hp},${u.lesk};`);
    for (const b of W.builds) h.update(`${b.id},${b.type},${b.hp},${b.prog},${b.queue.length};`);
    for (const p of W.players) h.update(`${p.J},${p.R},${[...p.tech]};`);
  }
  console.log(
    `${map.padEnd(6)} ${h.digest('hex').slice(0, 16)}  ${(W.t / 60).toFixed(1)} min, jednotek ${W.units.length}`
  );
}
