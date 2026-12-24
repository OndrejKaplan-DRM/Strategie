// Zkoušky pravidel bez obrazu: každá zbraň zraňuje, co má; schopnosti, zahalená místa a události dělají, co slibují; partie jde zopakovat.
import { UNITS } from '../src/data/units.js';
import { MAPS } from '../src/data/maps.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { buildMap } from '../src/sim/mapgen.js';
import { command } from '../src/sim/commands.js';
import { mistoDopadu } from '../src/sim/mista.js';
import { canPlace, vyhrada } from '../src/sim/place.js';
import { ozivni, sejmi } from '../src/game/snimek.js';

let ok = 0;
const bad = [],
  zk = (n, v, info = '') => (v ? ok++ : bad.push(`${n} ${info}`));
const plan = buildMap({
    id: 'p',
    w: 60,
    h: 40,
    sym: 1,
    seed: 3,
    biome: 'plane',
    ground: 1,
    shapes: [],
    ramps: [],
    bases: [],
    flora: 0,
    light: {},
    mista: [{ x: 30, z: 20, k: 'sklad' }],
  }),
  svet = (a, b, o = {}) =>
    new World(
      plan,
      [
        { faction: a, team: 0 },
        { faction: b, team: 1 },
      ],
      { seed: 5, light: { lock: 0.5 }, empty: true, noEnd: true, ...o }
    ),
  bez = (W, s) => {
    const ud = {};
    for (let i = 0; i < s * 20; i++) {
      W.step();
      for (const e of W.events) ud[e.e] = (ud[e.e] || 0) + 1;
      W.events.length = 0;
    }
    return ud;
  };

// zbraně: na zem a do vzduchu podle popisu
for (const u of Object.values(UNITS)) {
  if (!u.w || u.neutral) continue;
  for (const [cil, vz] of [
    ['beran', false],
    ['vzducholod', true],
  ]) {
    const W = svet(u.f, 'hut'),
      a = W.addUnit(u.id, 0, 25, 20),
      c = W.addUnit(cil, 1, 25 + Math.max(2, (u.w.min || 0) + 2.5), 20);
    c.hp = c.hpMax = 5000;
    c.def = { ...c.def, w: null, speed: 0 };
    command(W, 0, [a.id], { t: 'attack', id: c.id });
    bez(W, 9);
    const zran = c.hp < 5000,
      ma = vz ? !!u.w.air : !u.w.jenVzduch;
    zk(`${u.name} → ${vz ? 'vzduch' : 'zem'}`, zran === ma, zran ? 'zraňuje, a nemá' : 'nezraňuje, a má');
  }
}
// jed zpomalí
{
  const W = svet('priliv', 'hut'),
    a = W.addUnit('jezovka', 0, 25, 20),
    c = W.addUnit('beran', 1, 28, 20);
  W.finishResearch(W.players[0], 'jed', { x: 0, z: 0 });
  command(W, 0, [a.id], { t: 'attack', id: c.id });
  let j = 0;
  for (let i = 0; i < 80; i++) {
    W.step();
    j = Math.max(j, c.jed || 0);
  }
  zk('Conotoxin otráví', j > 0);
}
// život bez kyslíku: po smrtelném zásahu ještě chvíli žije
{
  const W = svet('hut', 'priliv'),
    c = W.addUnit('hejno', 1, 28, 20);
  W.finishResearch(W.players[1], 'anaer', { x: 0, z: 0 });
  c.hp = 1;
  const a = W.addUnit('nytar', 0, 25, 20);
  command(W, 0, [a.id], { t: 'attack', id: c.id });
  let zil = 0;
  for (let i = 0; i < 100; i++) {
    W.step();
    if (c.posledni && !c.dead) zil++;
  }
  zk('Anaerobiosis prodlouží boj', Math.abs(zil - UPGRADES.anaer.vydrz * 20) <= 1.01, `${zil} kroků`);
  zk('a pak tělo opravdu padne', c.dead);
}
// zahalená místa
for (const k of ['sklad', 'kolos', 'hnizdo', 'vysilac', 'zrcadlo', 'past']) {
  const W = svet('hut', 'chor', { mista: true });
  W.mista[0].k = k;
  const N = W.players.find((p) => p.neutral);
  zk('místo je zahalené', W.fog.veil[20 * 60 + 30] === 1);
  const u = W.addUnit('beran', 0, 30, 26),
    n0 = W.units.length;
  command(W, 0, [u.id], { t: 'move', x: 30, z: 22 });
  const ud = bez(W, 5),
    m = W.mista[0];
  zk(`${k}: otevře se`, m.open && ud.misto === 1);
  zk(`${k}: mlha zmizí`, W.fog.veil[20 * 60 + 30] === 0);
  if (k === 'sklad') zk('sklad dá suroviny', W.players[0].stat.J >= 150);
  if (k === 'kolos') zk('kolos přejde k nálezci', W.units.length === n0 + 1 && W.units.at(-1).owner === 0);
  if (k === 'hnizdo') {
    zk(
      'hnízdo má strážce',
      W.units.some((q) => q.type === 'strazce' && q.owner === N.id)
    );
    for (const q of W.units) if (q.owner === N.id) W.kill(q, u);
    bez(W, 1);
    zk('po strážci zbude kořist', W.players[0].stat.J >= 200);
  }
  if (k === 'vysilac') zk('vysílač vidí', W.zones.filter((z) => z.t === 'eye').length >= 1);
  if (k === 'zrcadlo') zk('zrcadlo svítí', W.light.at(30, 20) === 1);
  if (k === 'past') zk('past zraní', u.dead || u.hp < u.hpMax, `${u.hp}`);
}
// události
for (const k of ['meteor', 'vypadek', 'boure']) {
  const W = svet('hut', 'chor', { udalosti: true }),
    u = W.addUnit('beran', 0, 30, 20);
  W.ud.akt = { k, t0: W.t, t1: W.t + 3, v: 0, x: 30.5, z: 20.5 };
  if (k === 'vypadek') W.light.vypadek = { v: 0, k: 0 };
  if (k === 'boure') W.boure = 1;
  const r0 = W.fog.sight(u);
  const n0 = W.trees.length;
  bez(W, 1);
  if (k === 'vypadek') zk('výpadek ztmaví', W.light.at(30, 20) < 0.25, String(W.light.at(30, 20)));
  bez(W, 4);
  if (k === 'meteor') zk('meteorit zraní a nechá rudu', (u.dead || u.hp < u.hpMax) && W.trees.length > n0);
  if (k === 'vypadek') zk('světlo se vrátí', W.light.vypadek === null);
  if (k === 'boure') zk('bouře zkracuje dohled a přejde', W.fog.sight(u) > r0 * 1.3 && !W.boure);
}
// meteorit nezasype místo pro základnu: po každém dopadu jde na všech volných ložiskách stavět centrála
{
  let padlo = 0;
  const zasypane = [];
  for (const id in MAPS) {
    if (MAPS[id].mise) continue;
    const W = new World(buildMap(structuredClone(MAPS[id])), [{ faction: 'hut' }, { faction: 'chor' }], { seed: 4, udalosti: true, noEnd: true, reveal: true }); // prettier-ignore
    for (let i = 0; i < 14; i++) {
      const c = mistoDopadu(W);
      if (!c) continue;
      padlo++;
      W.ud.akt = { k: 'meteor', t0: W.t, t1: W.t, ...c };
      bez(W, 0.1);
    }
    for (const b of W.map.bases)
      if (!W.builds.some((q) => q.def.hq && Math.hypot(q.x - b.x, q.z - b.z) < 7)) {
        const proc = canPlace(W, W.players[0], 'pec', Math.round(b.x - 2.5), Math.round(b.z - 2.5));
        if (proc) zasypane.push(`${id} ${b.x},${b.z}: ${proc}`);
      }
  }
  zk('meteority v této zkoušce padají', padlo > 80, padlo);
  zk('po meteoritech jde všude postavit centrála', !zasypane.length, zasypane.join(' | '));
}
// stejné semínko → stejná partie
{
  const beh = () => {
    const W = new World(
      buildMap(structuredClone(MAPS.hraz)),
      [
        { faction: 'priliv', start: 0 },
        { faction: 'chor', start: 1 },
      ],
      { seed: 77, mista: true, udalosti: true }
    );
    W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
    bez(W, 300);
    let h = 0;
    for (const u of W.units)
      h = (h * 31 + Math.round(u.x * 1000) * 7 + Math.round(u.z * 1000) + Math.round(u.hp * 10)) % 1e9;
    return `${W.units.length}/${h}`;
  };
  const a = beh(),
    b = beh();
  zk('stejné semínko dá stejnou partii', a === b, `${a} × ${b}`);
}
// strop zázemí: strážci zahalených míst se nesmí počítat mezi hráče (ve verzi 2.0 kvůli nim spadl ze 120 na 90)
{
  const strop = (id, n) =>
    new World(
      buildMap(structuredClone(MAPS[id])),
      Array.from({ length: n }, (_, start) => ({ faction: 'hut', start })),
      { seed: 1, mista: true }
    ).players[0].cap;
  zk('strop zázemí ve dvou je 120', strop('hraz', 2) === 120, strop('hraz', 2));
  zk('strop zázemí ve čtyřech je 90', strop('kotel', 4) === 90, strop('kotel', 4));
}
// bunkr: nástup, střelba ze střílen, ochrana posádky, výstup, zničení, uložení
{
  const W = svet('hut', 'priliv'),
    b = W.addBuilding('kasemata', 0, 20, 18, 1),
    N = Array.from({ length: 5 }, (_, i) => W.addUnit('nytar', 0, 18 + i, 24)),
    ven = () => W.units.filter((u) => u.owner === 0 && !u.dead).length;
  W.recount();
  const zaz = W.players[0].supUsed;
  zk('do bunkru jdou jen čtyři', command(W, 0, N.map((u) => u.id), { t: 'nastup', id: b.id }) && (bez(W, 12), b.uv.length === 4), b.uv.length); // prettier-ignore
  zk('posádka není na mapě, ale do zázemí se počítá', ven() === 1 && (W.recount(), W.players[0].supUsed === zaz), `${ven()} ${W.players[0].supUsed}/${zaz}`); // prettier-ignore
  zk('pátý se do plného bunkru nevejde', command(W, 0, [N.find((u) => !u.v).id], { t: 'nastup', id: b.id }) === false);
  zk('posádku nejde rozkazem poslat pryč', command(W, 0, [b.uv[0].id], { t: 'move', x: 5, z: 5 }) !== false && b.uv.length === 4 && !b.uv[0].queue.length); // prettier-ignore
  N.find((u) => !u.v).inv = true; // pátý jen počítá, kolik jich je venku
  const c = W.addUnit('zelva', 1, b.x + b.size / 2 + 6.2 + 1, b.z);
  Object.assign(c, { def: { ...c.def, w: null, speed: 0 }, hp: 900, hpMax: 900 });
  const ud = bez(W, 6);
  zk('z bunkru se střílí o pole dál', c.hp < 900 && ud.shot > 10, `${c.hp} ${ud.shot}`);
  W.kill(c, null);
  const t = Array.from({ length: 3 }, (_, i) => W.addUnit('pistolnice', 1, b.x + 5, b.z - 2 + i * 2)),
    hp0 = b.hp;
  for (const u of t) u.hp = u.hpMax = 4000;
  command(W, 1, t.map((u) => u.id), { t: 'amove', x: b.x, z: b.z }); // prettier-ignore
  bez(W, 6);
  zk('nepřítel střílí do bunkru, ne do posádky', b.hp < hp0 && b.uv.every((u) => u.hp === u.hpMax), `${b.hp}/${hp0}`);
  const X = ozivni(sejmi(W), W.map),
    bx = X.get(b.id);
  zk('uložená pozice zná posádku', bx.uv.length === 4 && bx.uv[0] === X.get(bx.uv[0].id) && X.uvnitr.length === 4);
  command(W, 0, [b.id], { t: 'vystup', i: 1 });
  zk('vystoupí jen vybraný', b.uv.length === 3 && ven() === 2);
  for (const u of t) W.kill(u, null);
  W.kill(b, null);
  zk('po zničení bunkru posádka vyjde živá', ven() === 5 && !W.uvnitr.length && N.every((u) => !u.dead && !u.v && u.r === u.def.r), ven()); // prettier-ignore
  zk(
    'nikdo nezůstane ve zdi',
    N.every((u) => !W.nav.isBlocked(W.nav.idx(u.x, u.z)))
  );
}
// bunkr s plamenometem a místo srazu ve výrobně rovnou do bunkru
{
  const W = svet('hut', 'hut'),
    b = W.addBuilding('kasemata', 0, 20, 18, 1),
    k = W.addBuilding('kovarna', 0, 10, 18, 1);
  W.addBuilding('pec', 0, 4, 28, 1);
  W.recount();
  Object.assign(W.players[0], { J: 999, R: 999 });
  command(W, 0, [k.id], { t: 'rally', x: b.x, z: b.z, id: b.id });
  command(W, 0, [k.id], { t: 'train', type: 'topic' });
  bez(W, 40);
  zk('nový stroj ze srazu nastoupí do bunkru', b.uv.length === 1, W.units.map((u) => `${u.type}:${u.order.t}`).join());
  const c = W.addUnit('nytar', 1, b.x + b.size / 2 + 2.2, b.z);
  Object.assign(c, { def: { ...c.def, w: null, speed: 0 } });
  bez(W, 5);
  zk('plamenomet z bunkru pálí', c.dead || c.hp < c.hpMax, c.hp);
}
// radar: ukáže kus mapy i s číhajícím, pak zhasne a přebíjí se
{
  const W = svet('hut', 'priliv', { light: { lock: 0 } }),
    b = W.addBuilding('rysovna', 0, 6, 6, 1),
    N = UNITS.jezovka.lurk ? 'jezovka' : Object.values(UNITS).find((u) => u.lurk && u.f === 'priliv').id,
    e = W.addUnit(N, 1, 48.5, 28.5),
    d = W.addUnit(N, 1, 48.5, 12.5);
  W.addBuilding('polyp', 1, 52, 32, 1);
  bez(W, 9);
  zk('číhající je schovaný', e.hidden && !W.fog.sees(0, e), `${e.hidden} ${e.still}`);
  zk('radar projde', command(W, 0, [b.id], { t: 'sken', x: 48, z: 28 }));
  bez(W, 1);
  zk('radar ukáže i číhajícího', W.fog.sees(0, e) && !W.fog.sees(0, d));
  zk('druhý radar hned nejde', command(W, 0, [b.id], { t: 'sken', x: 48, z: 12 }) === false);
  zk('radar neumí jiná stavba ani soupeř', command(W, 1, [b.id], { t: 'sken', x: 9, z: 9 }) === false);
  bez(W, 11);
  zk('po deseti vteřinách zhasne', !W.fog.sees(0, e) && !W.zones.length, W.zones.length);
  bez(W, 50);
  zk('za minutu je zase připravený', command(W, 0, [b.id], { t: 'sken', x: 48, z: 12 }));
}
// stavění: průduch ani ložisko nejde zazdít a do cesty dělníkům se dá stavět jen s varováním
{
  const W = new World(buildMap(structuredClone(MAPS.hraz)), [{ faction: 'hut', start: 0 }, { faction: 'priliv', start: 1 }], { seed: 1, noEnd: true, reveal: true }), // prettier-ignore
    p = W.players[0],
    hq = W.builds.find((q) => q.owner === 0 && q.def.hq),
    w = W.wells.filter((q) => Math.hypot(q.x - hq.x, q.z - hq.z) < 14)[0];
  p.J = 9999;
  W.addBuilding('kovarna', 0, 40, 40, 1);
  W.recount();
  zk('na průduch jde jen jímka', !!canPlace(W, p, 'kotelna', w.cx, w.cz) && !canPlace(W, p, 'jimka', w.cx, w.cz), canPlace(W, p, 'jimka', w.cx, w.cz)); // prettier-ignore
  let zak = 0,
    var_ = 0,
    vol = 0;
  for (let z = -11; z <= 11; z++)
    for (let x = -11; x <= 11; x++) {
      const cx = Math.round(hq.x + x - 1.5),
        cz = Math.round(hq.z + z - 1.5);
      if (canPlace(W, p, 'kotelna', cx, cz)) zak++;
      else if (vyhrada(W, p, 'kotelna', cx, cz)) var_++;
      else vol++;
    }
  zk(
    'kolem základny jsou zakázaná, oranžová i volná místa',
    zak > 100 && var_ > 12 && vol > 60,
    `${zak}/${var_}/${vol}`
  );
}
console.log(`pravidla: ${ok} v pořádku, ${bad.length} chyb`);
for (const b of bad) console.log('✗', b);
process.exit(bad.length ? 1 : 0);
