// Uložená pozice: svět ze snímku musí pokračovat přesně stejně jako původní. Pustí partii počítačů, sejme ji, oživí a obě dohraje.
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { sejmi, ozivni } from '../src/game/snimek.js';

let chyb = 0,
  bajtu = 0,
  ms = 0;
const otisk = (W) =>
  JSON.stringify([
    W.tick,
    W.nextId,
    W.rand.state(),
    W.players.map((p) => [p.J, p.R, p.supUsed, [...p.tech], p.stat.made, p.stat.lost]),
    W.units.map((u) => [u.id, u.type, u.x, u.z, u.hp, u.lesk, u.cd, u.order.t]),
    W.builds.map((b) => [b.id, b.type, b.hp, b.prog, b.queue.length]),
    W.shots.length,
    W.zones.length,
  ]);
const velikost = (v, memo = new Set()) => {
  if (v === null || typeof v !== 'object') return 9;
  if (memo.has(v)) return 5;
  memo.add(v);
  if (ArrayBuffer.isView(v)) return v.byteLength;
  let n = 5;
  if (v instanceof Map) for (const [k, x] of v) n += velikost(k, memo) + velikost(x, memo);
  else if (v instanceof Set) for (const x of v) n += velikost(x, memo);
  else for (const k in v) n += k.length + velikost(v[k], memo);
  return n;
};
for (const [map, fs, seed, od] of [
  ['hraz', ['hut', 'priliv'], 3, 240],
  ['zebra', ['chor', 'hut'], 5, 420],
  ['kotel', ['priliv', 'chor', 'hut'], 8, 330],
]) {
  const mapa = () => buildMap(structuredClone(MAPS[map])),
    W = new World(
      mapa(),
      fs.map((faction, start) => ({ faction, start })),
      { seed, mista: true, udalosti: true }
    );
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  const krok = (Q, s) => {
    for (let i = 0; i < s * 20; i++) {
      Q.step();
      Q.events.length = 0;
    }
  };
  krok(W, od);
  const t0 = performance.now(),
    data = structuredClone(sejmi(W)), // totéž udělá úložiště prohlížeče
    Q = ozivni(data, mapa());
  ms = Math.max(ms, performance.now() - t0);
  bajtu = Math.max(bajtu, velikost(data));
  if (otisk(W) !== otisk(Q)) {
    chyb++;
    console.log(`CHYBA ${map}: snímek se liší hned po načtení`);
    continue;
  }
  for (let m = 0; m < 4; m++) {
    krok(W, 45);
    krok(Q, 45);
    if (otisk(W) !== otisk(Q)) {
      chyb++;
      console.log(`CHYBA ${map}: rozchod do ${(m + 1) * 45} s po načtení`);
      break;
    }
  }
}
console.log(
  `snímek partie: ${chyb ? chyb + ' chyb' : 'v pořádku'}, nejvýš ${(bajtu / 1e6).toFixed(1)} MB a ${ms.toFixed(0)} ms`
);
process.exit(chyb ? 1 : 0);
