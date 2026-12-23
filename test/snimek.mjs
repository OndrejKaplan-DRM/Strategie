// Uložená pozice: svět ze snímku musí pokračovat přesně stejně jako původní. Pustí partii počítačů, sejme ji, oživí a obě dohraje.
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { MISSIONS, Mission } from '../src/game/missions.js';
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
    W.mission && [W.mission.goals, W.mission.timers, W.mission.flags, W.mission.over, W.mission.box],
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
const krok = (Q, s) => {
  for (let i = 0; i < s * 20; i++) {
    Q.step();
    Q.events.length = 0;
  }
};
/** Sejme svět, oživí ho a obě verze dohraje po kouscích vedle sebe. */
function zkus(jmeno, W, mapa, sezeni, kusy) {
  const t0 = performance.now(),
    data = structuredClone(sejmi(W)), // totéž udělá úložiště prohlížeče
    Q = ozivni(data, mapa(), sezeni);
  ms = Math.max(ms, performance.now() - t0);
  bajtu = Math.max(bajtu, velikost(data));
  let kde = otisk(W) === otisk(Q) ? '' : 'hned po načtení';
  for (let m = 1; m <= kusy && !kde; m++) {
    krok(W, 45);
    krok(Q, 45);
    if (otisk(W) !== otisk(Q)) kde = `do ${m * 45} s po načtení`;
  }
  if (kde) {
    chyb++;
    console.log(`CHYBA ${jmeno}: snímek se rozchází ${kde}`);
  }
}
for (const [map, fs, seed, od] of [
  ['hraz', ['hut', 'priliv'], 3, 240],
  ['zebra', ['chor', 'hut'], 5, 420],
  ['kotel', ['priliv', 'chor', 'hut'], 8, 330],
]) {
  const mapa = () => buildMap(structuredClone(MAPS[map])),
    W = new World(
      mapa(),
      fs.map((faction, start) => ({ faction, start })),
      { seed, mista: true, udalosti: true, zver: true }
    );
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  krok(W, od);
  zkus(map, W, mapa, null, 4);
}
// mise: rozepsaný děj (naplánované vlny, úkoly, příznaky) se musí uložit s ní
for (const [id, od] of [
  ['pec', 270],
  ['svetla', 200],
  ['ladicky', 90],
  ['svetlolom', 160],
]) {
  const def = MISSIONS.find((m) => m.id === id),
    mapa = () => buildMap(structuredClone(def.map)),
    ms1 = new Mission(def, { ff: false }, 1),
    pl = ms1.players(),
    W = new World(mapa(), pl, {
      seed: 4,
      light: def.light,
      noEnd: true,
      empty: true,
      cap: def.cap,
      mista: !!def.map.mista,
    });
  W.ai = W.players.filter((p) => !p.neutral && !p.human && !pl[p.id].noAI).map((p) => new AI(W, p, 1));
  W.mission = ms1;
  ms1.start(W);
  krok(W, od);
  zkus(id, W, mapa, { ff: false }, 3);
}
console.log(
  `snímek partie: ${chyb ? chyb + ' chyb' : 'v pořádku'}, nejvýš ${(bajtu / 1e6).toFixed(1)} MB a ${ms.toFixed(0)} ms`
);
process.exit(chyb ? 1 : 0);
