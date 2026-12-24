// Soupeř: co nakupuje (tabulky z měření v src/data/souhra.js, cílové složení, šetření helia), stejný plán pro všechny národy
// a bezpečí jeho dělníků.
import { UNITS } from '../src/data/units.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { obvykle, osvedcena, prinos, spolu, vyber } from '../src/data/souhra.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { utratHelium, vejdeSeDoHelia } from '../src/sim/ai_vyroba.js';
import { buildMap } from '../src/sim/mapgen.js';
import { MAPS } from '../src/data/maps.js';
import { FACTIONS } from '../src/data/factions.js';
import { plan } from '../src/sim/ai_plany.js';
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
      const l = osvedcena(f, g, faze),
        jm = `${f} proti ${g}, fáze ${faze}`;
      over(jm + ': má z čeho vybírat', l.length > 0 && l.every(([w]) => w > 0));
      for (const z of [...l.map((q) => q[1]), obvykle(f, g, faze)]) {
        const s = Object.values(z).reduce((a, b) => a + b, 0);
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
      // vkus vybírá podle toho, jak často se které vojsko hraje
      const krat = l.map(() => 0);
      for (let i = 0; i < 200; i++) krat[l.findIndex((q) => q[1] === vyber(l, (i + 0.5) / 200))]++;
      const vse = l.reduce((s, q) => s + q[0], 0);
      over(
        jm + ': vkus dodržuje četnosti',
        l.every(([w], i) => Math.abs(krat[i] / 200 - w / vse) < 0.02),
        krat.join()
      );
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
  // co čeká u nepřítele, má dát dohromady jedničku, ať už viděl nic, něco, nebo všechno (jednou to bylo stokrát víc a nákup ujel)
  for (const videl of [{}, { [jde[0]]: 0.3 }, { [jde[0]]: 1 }]) {
    ai.comp = videl;
    const s = Object.values(ai.ciziVojsko(1)).reduce((a, b) => a + b, 0);
    over(`${f}: čekané vojsko nepřítele dá jedničku`, Math.abs(s - 1) < 0.05, s);
  }
  ai.comp = {};
  over(`${f}: podíly dají jedničku`, Math.abs(Object.values(chudy).reduce((a, b) => a + b, 0) - 1) < 1e-6);
  // vojsko, které uvidí, musí cílem pohnout směrem, kterým ukazuje tabulka
  const nepr = druhy(g).filter((t) => UNITS[t].w);
  for (const t of nepr) {
    ai.comp = { [t]: 1 };
    ai.prijem.podil = 0.3;
    const a = ai.slozeni(jde),
      z = vyber(osvedcena(f, g, 1), ai.vkus),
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
// plán staveb je pro všechny národy jeden a každá stavba v něm existuje
for (const styl of ['vyrovnany', 'spech', 'hospodar']) {
  const l = N.map((f) => plan(FACTIONS[f], styl));
  over(
    `plán ${styl}: stejné kroky u všech národů`,
    l.every((p) => p.length === l[0].length && p.every((k, i) => k[1] === l[0][i][1] && k[2] === l[0][i][2]))
  );
  over(
    `plán ${styl}: stavby existují a patří národu`,
    l.every((p, i) => p.every((k) => k[0] === 'vyrobna' || BUILDINGS[k[0]]?.f === N[i]))
  );
  over(
    `plán ${styl}: jde po řadě`,
    l[0].every((k, i) => !i || k[2] >= l[0][i - 1][2])
  );
}
// další výrobna je ta, kterou cílové vojsko potřebuje: bez Pulsarů nestaví soupeř druhé Resonance Core, bez Korditů druhý Arzenál
{
  const { ai } = svet('chor', 'priliv', ['zkusebna', 'kur', 'majak']);
  ai.cil = { tenor: 0.5, sopran: 0.5 };
  over('chce Paragony a Refractory → Threshold', ai.chybiVyrobna() === 'zkusebna', ai.chybiVyrobna());
  ai.cil = { tenor: 0.2, kanon: 0.8 };
  over('chce Pulsary → Resonance Core', ai.chybiVyrobna() === 'kur', ai.chybiVyrobna());
  ai.lelkuje = { kur: 0.6 };
  over('Resonance Core lelkuje bez helia → druhé nechybí', ai.chybiVyrobna() === 'zkusebna', ai.chybiVyrobna());
  ai.lelkuje = { kur: 0.6, zkusebna: 0.4 };
  over('všechno lelkuje → nechybí nic', ai.chybiVyrobna() === null, ai.chybiVyrobna());
}
// dělníci před vojskem utečou a po boji se vrátí; na dva slabé nájezdníky si troufnou sami
for (const [kolik, utecou] of [
  [8, true],
  [2, false],
]) {
  const { W, ai } = svet('hut', 'chor', []),
    h = W.builds.find((b) => b.owner === 0),
    t = W.treesNear(h.x, h.z, 11),
    del = W.units.filter((u) => u.owner === 0 && u.def.worker);
  for (let i = 0; i < 6; i++) del.push(W.addUnit('kovar', 0, h.x + 4 + (i % 3), h.z + 4 + (i >> 1)));
  del.forEach((u, i) => ai.cmd([u.id], { t: 'gather', id: t[i % t.length].id }));
  for (let i = 0; i < 100; i++) W.step();
  const nepr = [];
  for (let i = 0; i < kolik; i++)
    nepr.push(W.addUnit('tenor', 1, t[0].x + (i % 4) * 0.8, t[0].z + (i >> 2) * 0.8 + 1.5));
  W.fog.sees = () => true;
  W.step(); // zařadí je do mřížky, ve které se hledá okolí
  ai.look();
  ai.ukryj();
  const pryc = del.filter((u) => !u.dead && ai.pryc?.has(u.id)),
    blizko = del.filter((u) => nepr.some((q) => Math.hypot(q.x - u.x, q.z - u.z) < 3.4));
  over(
    `${kolik} útočníků: dělníci ${utecou ? 'na dosah utečou' : 'zůstanou'}`,
    blizko.length > 0 && (utecou ? blizko.every((u) => pryc.includes(u)) : !pryc.length),
    `${pryc.length} z ${blizko.length}`
  );
  if (!utecou) continue;
  const vzd = () =>
    Math.min(...del.filter((u) => !u.dead && ai.pryc.has(u.id)).map((u) => Math.hypot(u.x - t[0].x, u.z - t[0].z)));
  for (let i = 0; i < 60; i++) W.step();
  over('a jsou dál od nich', vzd() > 6 && vzd() < 99, vzd().toFixed(1));
  for (const u of nepr) W.kill(u, null);
  for (let i = 0; i < 200; i++) {
    W.step();
    if (i % 10 === 0) {
      ai.look();
      ai.ukryj();
    }
  }
  over(
    'po boji zase těží',
    ai.pryc.size === 0 && del.filter((u) => !u.dead).every((u) => u.order.t === 'gather'),
    del.map((u) => u.order.t).join()
  );
}
// Helium, které leží ve skladu, se utratí za to, co ve vojsku je, ne za druhy, které tam nemají co dělat
{
  const h = ['nytar', 'beran', 'magnet'].map((t) => UNITS[t].cost[1] / (UNITS[t].cost[0] + UNITS[t].cost[1])),
    podil = (v) => v.reduce((q, x, i) => q + x * h[i], 0),
    v = [0.6, 0.39, 0.01],
    w = utratHelium(v, h, 0.15);
  over('nahromaděné helium zvedne podíl těžkých strojů', Math.abs(podil(w) - 0.15) < 0.01, podil(w).toFixed(3));
  over('ale ne podíl druhu, který ve vojsku skoro není', w[2] <= 0.011, w[2].toFixed(3));
  over('součet zůstane jedna', Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  over('kdo helium utrácí dost, tomu se nic nemění', utratHelium(v, h, 0.05) === v);
}
// Na druhou centrálu dojde i při rychlém útoku. Dřív soupeř seděl na 300 až 350 iridia: šetřil tři čtvrtiny ceny a zbytek mu ukusovaly
// jednotky za 50, takže ji Molot stavěl v šesté minutě, nebo vůbec, a uměl zatím kupovat jen Kordity.
for (const f of N) {
  const W = new World(
    buildMap(structuredClone(MAPS.hraz)),
    [0, 1].map((start) => ({ faction: f, start })),
    { seed: 11, style: ['spech', 'spech'], mista: true, zver: true }
  );
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  const kdy = [0, 0];
  let sedi = 0;
  while (W.t < 285 && !W.over) {
    W.step();
    W.events.length = 0;
    if (W.tick % 20) continue;
    for (const i of [0, 1]) {
      if (W.players[i].J >= 300 && W.t > 60) sedi++;
      if (!kdy[i] && W.builds.filter((b) => !b.dead && b.owner === i && b.def.hq).length > 1) kdy[i] = W.t;
    }
  }
  over(`${f}: druhá centrála při rychlém útoku do 4:45`, kdy[0] && kdy[1], kdy.map((t) => t.toFixed(0)).join());
  over(`${f}: nesedí na iridiu`, sedi < 60, sedi);
}
over('odpověď na cizí vojsko něco přinese', zisk.reduce((a, b) => a + b, 0) / zisk.length > 0.05);
console.log(`soupeř: ${ok} v pořádku, ${chyb} chyb`);
process.exit(chyb ? 1 : 0);
