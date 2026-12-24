// Zkoušky výsadků počítače: letí a pochoduje se tak, aby na nepřítele přišli zároveň, před přesilou se stroj otočí a vysazené nenechá na místě.
import { World } from '../src/sim/world.js';
import { buildMap } from '../src/sim/mapgen.js';
import { MAPS } from '../src/data/maps.js';
import { AI } from '../src/sim/ai.js';
import { hyp } from '../src/core/math.js';

let ok = 0;
const bad = [],
  zk = (n, v, info = '') => (v ? ok++ : bad.push(`${n} ${info}`)),
  NOSIC = { hut: 'dural', priliv: 'nautilus', chor: 'tesseract' },
  LETI = { hut: 'nytar', priliv: 'jezovka', chor: 'tenor' };

/** Dva národy na skutečné mapě v sedmé minutě: počítač má vojsko u srazu a transportér, druhý jen základnu. */
function partie(f, g) {
  const W = new World(buildMap(structuredClone(MAPS.hraz)), [{ faction: f }, { faction: g }], {
      seed: 11,
      light: { lock: 0.5 },
    }),
    A = new AI(W, W.players[0], 2);
  W.ai = [A];
  W.tick = 420 * 20;
  W.t = 420;
  A.look();
  const r = A.rallyPoint(),
    N = Array.from({ length: 30 }, (_, i) => W.addUnit(LETI[f], 0, r.x - 3 + (i % 6), r.z - 2 + ((i / 6) | 0))),
    c = W.addUnit(NOSIC[f], 0, r.x + 2, r.z + 4);
  Object.assign(W.players[0], { cap: 200 });
  return { W, A, N, c };
}
/** Kroky, dokud fce nevrátí pravdu; vrací čas, nebo null. */
const nez = (W, s, fce) => {
  for (let i = 0; i < s * 20; i++) {
    W.step();
    W.events.length = 0;
    if (fce()) return W.t;
  }
  return null;
};

for (const [f, g] of [
  ['hut', 'priliv'],
  ['priliv', 'chor'],
  ['chor', 'hut'],
]) {
  const { W, A, c } = partie(f, g),
    start = nez(W, 140, () => A.vys); // Benthos čeká na tmu, Pluton na světlo
  zk(`${f}: výsadek vyrazí dřív než vojsko`, start && A.state === 'home', `${start} ${A.state}`);
  if (!A.vys) continue;
  const { ids, kam } = A.vys,
    vse = A.power(A.us),
    leti = A.power(ids.map((i) => W.get(i)));
  zk(`${f}: letí nejvýš třetina vojska`, leti > 0 && leti < vse * 0.34, `${leti} z ${vse}`);
  let pochod = null,
    fronta = null,
    dole = null;
  nez(W, 120, () => {
    if (!pochod && A.state === 'attack') pochod = W.t;
    if (!fronta && A.state === 'attack' && hyp(A.center.x - A.tgt.x, A.center.z - A.tgt.z) < 13) fronta = W.t;
    if (!dole && ids.some((i) => W.get(i) && !W.get(i).v) && hyp(c.x - kam.x, c.z - kam.z) < 6) dole = W.t;
    return fronta && dole;
  });
  zk(`${f}: vojsko vyrazí, až když stroj letí`, pochod > start + 3, `${start} → ${pochod}`);
  zk(
    `${f}: vojsko a výsadek dorazí zároveň`,
    fronta && dole && Math.abs(fronta - dole) < 14,
    `fronta ${fronta}, výsadek ${dole}`
  );
}

// u cíle čeká přesila, která na stroj nedostřelí: otočí se a nikdo nezůstane venku
{
  const { W, A, c } = partie('hut', 'hut');
  nez(W, 140, () => A.vys);
  const { ids, kam } = A.vys;
  for (let i = 0; i < 14; i++) W.addUnit('beran', 1, kam.x - 3 + (i % 5) * 1.5, kam.z - 2 + ((i / 5) | 0) * 1.5);
  let venku = 0;
  const t = nez(W, 100, () => {
    if (hyp(c.x - kam.x, c.z - kam.z) < 14) venku = Math.max(venku, ids.filter((i) => W.get(i) && !W.get(i).v).length);
    return A.vys?.faze === 'domu';
  });
  zk('před přesilou se stroj otočí', t, A.vys?.faze);
  zk('a nikdo tam nevystoupí', venku === 0, venku);
  nez(W, 80, () => !A.vys);
  zk(
    'všichni jsou zpátky doma',
    ids.every((i) => W.get(i)) && hyp(c.x - A.home.x, c.z - A.home.z) < 40,
    ids.filter((i) => W.get(i)).length
  );
}

// přesila přijde, až když první vystoupili: nastoupí zpátky, stroj bez nich neodletí
{
  const { W, A, c } = partie('hut', 'hut');
  nez(W, 140, () => A.vys);
  const { ids, kam } = A.vys;
  nez(W, 100, () => ids.some((i) => W.get(i) && !W.get(i).v) && hyp(c.x - kam.x, c.z - kam.z) < 6);
  const h = W.map.starts[1];
  for (let i = 0; i < 9; i++) W.addUnit('beran', 1, h.x + (i % 3) * 1.5, h.z + ((i / 3) | 0) * 1.5);
  let nechal = 0;
  nez(W, 60, () => {
    const venku = ids.filter((i) => W.get(i) && !W.get(i).v && hyp(W.get(i).x - kam.x, W.get(i).z - kam.z) < 14).length;
    if (!c.dead && A.vys?.faze === 'domu' && hyp(c.x - kam.x, c.z - kam.z) > 16) nechal = Math.max(nechal, venku);
    return !A.vys;
  });
  zk('stroj nenechá víc než dva kusy na místě', nechal <= 2, nechal);
}
console.log(`vysadek: ${ok} v pořádku, ${bad.length} chyb`);
for (const b of bad) console.log('  ✗', b);
process.exit(bad.length ? 1 : 0);
