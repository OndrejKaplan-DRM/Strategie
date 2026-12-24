// Co soupeř nakupuje: tabulky z měření (src/data/souhra.js), cílové složení vojska a šetření na jednotku, která nejvíc chybí.
import { UNITS } from '../src/data/units.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { prinos, spolu, zaklad } from '../src/data/souhra.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { vejdeSeDoHelia } from '../src/sim/ai_vyroba.js';
import { buildMap } from '../src/sim/mapgen.js';
import { MAPS } from '../src/data/maps.js';
let ok = 0,
  chyb = 0;
const over = (co, v, info = '') => {
  if (v) ok++;
  else {
    chyb++;
    console.log('CHYBA', co, info);
  }
};
const N = ['hut', 'priliv', 'chor'],
  POZDNI = ['vzducholod', 'vyhen', 'manta', 'leviatan', 'flazolet', 'requiem'],
  druhy = (f) => Object.keys(UNITS).filter((t) => UNITS[t].f === f && !UNITS[t].worker && !UNITS[t].naklad),
  helium = (m) => {
    const s = Object.values(m).reduce((a, b) => a + b, 0);
    return Object.keys(m).reduce(
      (q, t) => q + ((m[t] / s) * UNITS[t].cost[1]) / (UNITS[t].cost[0] + UNITS[t].cost[1]),
      0
    );
  };
for (const f of N)
  for (const g of N)
    for (const faze of [0, 1, 2]) {
      const z = zaklad(f, g, faze),
        s = Object.values(z).reduce((a, b) => a + b, 0),
        jm = `${f} proti ${g}, fáze ${faze}`;
      over(jm + ': podíly dají sto', Math.abs(s - 100) < 6, s);
      over(
        jm + ': jen vlastní jednotky',
        Object.keys(z).every((t) => UNITS[t]?.f === f)
      );
      if (faze < 2)
        over(
          jm + ': bez letectva a kolosů',
          POZDNI.every((t) => !z[t])
        );
      over(jm + ': stačí na to helium', helium(z) < 0.27, helium(z).toFixed(2));
    }
for (const f of N)
  for (const g of N)
    if (f < g)
      for (const a of druhy(f))
        for (const b of druhy(g)) {
          if (Math.abs(prinos(a, b) + prinos(b, a)) > 1e-9) over('přínos je souměrný', false, a + ' ' + b);
          if (!Number.isFinite(prinos(a, b))) over('přínos je číslo', false, a + ' ' + b);
        }
for (const f of N)
  for (const g of N)
    if (f !== g)
      for (const a of druhy(f))
        for (const b of druhy(f)) if (spolu(a, b, g) !== spolu(b, a, g)) over('souhra je souměrná', false, a + ' ' + b);
over('tabulky přečtené', true);

/** Svět se základnou, ve které stojí všechny výrobny. */
function svet(f, g, stavby) {
  const W = new World(
      buildMap(structuredClone(MAPS.hraz)),
      [
        { faction: f, start: 0 },
        { faction: g, start: 1 },
      ],
      { seed: 3 }
    ),
    p = W.players[0],
    s = W.map.starts[0];
  let i = 0;
  for (const t of stavby)
    W.addBuilding(t, 0, Math.round(s.x) - 12 + (i++ % 4) * 7, Math.round(s.z) + 8 + Math.floor(i / 4) * 7, 1);
  W.recount();
  const ai = new AI(W, p, 2);
  ai.look();
  return { W, p, ai };
}
const zisk = [],
  kde = { hut: ['kovarna', 'valcovna'], priliv: ['lihen', 'hlubina'], chor: ['zkusebna', 'kur'] };
for (const f of N) {
  const g = N[(N.indexOf(f) + 1) % 3],
    { ai } = svet(f, g, kde[f]),
    jde = kde[f].flatMap((b) => BUILDINGS[b].train).filter((t) => !POZDNI.includes(t));
  ai.prijem = { t: 1e9, J: 0, R: 0, podil: 0.12 };
  const chudy = ai.slozeni(jde);
  over(`${f}: málo helia → levné vojsko`, helium(chudy) <= 0.13 + 0.03, helium(chudy).toFixed(2));
  over(`${f}: podíly dají jedničku`, Math.abs(Object.values(chudy).reduce((a, b) => a + b, 0) - 1) < 1e-6);
  // vojsko, které uvidí, musí cílem pohnout směrem, kterým ukazuje tabulka
  const nepr = druhy(g).filter((t) => UNITS[t].w);
  for (const t of nepr) {
    ai.comp = { [t]: 1 };
    ai.prijem.podil = 0.3;
    const a = ai.slozeni(jde),
      z = zaklad(f, g, 1),
      s = jde.reduce((q, r) => q + (z[r] || 2), 0),
      // základní vojsko, upravené jen na to, kolik je helia
      b = vejdeSeDoHelia(
        jde.map((r) => (z[r] || 2) / s),
        jde.map((r) => UNITS[r].cost[1] / (UNITS[r].cost[0] + UNITS[r].cost[1])),
        0.3
      ),
      hodnota = (v) =>
        jde.reduce((s, q, i) => s + v[i] * (prinos(q, t) + jde.reduce((w, r, k) => w + v[k] * spolu(q, r, g), 0)), 0),
      pred = hodnota(b),
      po = hodnota(jde.map((r) => a[r]));
    over(
      `${f}: odpověď na ${UNITS[t].name} není horší než základ`,
      po >= pred - 0.005,
      `${pred.toFixed(2)} → ${po.toFixed(2)}`
    );
    zisk.push(po - pred);
  }
}
{
  // na Pulsar není helium: Refractor smí jen za svůj díl, Paragon bez helia se staví dál, a jakmile je našetřeno, koupí se Pulsar
  const { W, p, ai } = svet('chor', 'hut', ['zkusebna', 'zkusebna', 'kur', 'majak', 'majak']);
  ai.slozeni = () => ({ tenor: 0.4, sopran: 0.2, kanon: 0.4 });
  ai.R = () => 0;
  p.J = 900;
  for (let i = 0; i < 6; i++) W.addUnit('tenor', 0, W.map.starts[0].x + 3 + i, W.map.starts[0].z + 3);
  W.recount();
  const koupeno = {},
    fronty = () => W.builds.filter((b) => b.owner === 0 && !b.def.hq),
    kolo = () => {
      ai.look();
      ai.train(null, false);
      for (const b of fronty()) {
        for (const q of b.queue) koupeno[q.type] = (koupeno[q.type] || 0) + 1;
        b.queue.length = 0; // hned hotovo, jde jen o to, co si objedná
      }
    };
  kolo();
  over('bez helia staví Paragony', koupeno.tenor > 0 && !koupeno.kanon && !koupeno.sopran, JSON.stringify(koupeno));
  for (let i = 0; i < 150; i++) {
    p.R += 4;
    p.stat.R += 4;
    p.J = 900;
    kolo();
  }
  over('z 600 helia vyjdou aspoň tři Pulsary', koupeno.kanon >= 3, JSON.stringify(koupeno));
  over('a Refractory taky', koupeno.sopran >= 3, JSON.stringify(koupeno));
  over('helium neleží ladem', p.R < 160, p.R);
}
over('odpověď na cizí vojsko něco přinese', zisk.reduce((a, b) => a + b, 0) / zisk.length > 0.05);
console.log(`nákup soupeře: ${ok} v pořádku, ${chyb} chyb`);
process.exit(chyb ? 1 : 0);
