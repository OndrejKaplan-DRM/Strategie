// Zkoušky zvěře bez obrazu: souměrné rozmístění na každé mapě, útěk, krocení, dravci a odměny. Každé pravidlo má svou zkoušku.
import { UNITS } from '../src/data/units.js';
import { SMYSLY, ZVER, ZVIRATA } from '../src/data/zver.js';
import { MAPS } from '../src/data/maps.js';
import { AI } from '../src/sim/ai.js';
import { World } from '../src/sim/world.js';
import { buildMap, obrazy } from '../src/sim/mapgen.js';
import { command } from '../src/sim/commands.js';
import { canPlace } from '../src/sim/place.js';
import { NESE, stado } from '../src/sim/zver.js';

let ok = 0;
const bad = [],
  zk = (n, v, info = '') => (v ? ok++ : bad.push(`${n} ${info}`)),
  hyp = Math.hypot;

// rozmístění: souměrné, každý start má krotký pár a houf, nikdo nestojí ve skále, u startu žádný dravec
for (const def of Object.values(MAPS)) {
  const W = new World(
      buildMap(structuredClone(def)),
      [{ faction: 'hut' }, { faction: 'chor', start: def.players > 2 ? 2 : 1 }],
      {
        seed: 3,
        zver: true,
        mista: true,
      }
    ),
    S = W.stada,
    O = obrazy(def),
    druh = (k) => S.filter((s) => UNITS[s.t].zver === k);
  zk(`${def.id}: krotký pár u každého hráče`, druh('krotka').length === 2, druh('krotka').length);
  zk(`${def.id}: houf pro každý start`, druh('placha').length === O.length, druh('placha').length);
  zk(`${def.id}: dravci hlídají aspoň dvě ložiska`, druh('drava').length >= 2, druh('drava').length);
  zk(
    `${def.id}: druhy podle krajiny`,
    S.every((s) => Object.values(ZVER[def.biome]).includes(s.t))
  );
  for (const s of druh('placha'))
    zk(
      `${def.id}: houf má souměrný protějšek`,
      O.every((f) => druh('placha').some((q) => hyp(q.x - f(s.x, s.z)[0], q.z - f(s.x, s.z)[1]) < 1))
    );
  zk(
    `${def.id}: nikdo nestojí v překážce`,
    S.every((s) => s.ids.every((id) => !W.nav.isBlocked(W.nav.idx(W.get(id).x, W.get(id).z))))
  );
  for (const p of W.players)
    if (!p.neutral) {
      const z = W.map.starts[p.start];
      zk(
        `${def.id}: dravec nedosáhne na základnu`,
        druh('drava').every((s) => hyp(s.x - z.x, s.z - z.z) > 17),
        Math.min(...druh('drava').map((s) => hyp(s.x - z.x, s.z - z.z))).toFixed(1)
      );
    }
}
{
  const W = new World(buildMap(structuredClone(MAPS.hraz)), [{ faction: 'hut' }, { faction: 'chor' }], { seed: 3 });
  zk('vypnutá zvěř na mapě není', !W.stada.length && W.players.length === 2);
}

// prázdná rovina, kam se zvířata postaví ručně
const plan = buildMap({
    id: 'z',
    w: 80,
    h: 60,
    sym: 1,
    seed: 3,
    biome: 'plane',
    ground: 1,
    shapes: [],
    ramps: [],
    bases: [],
    flora: 0,
    light: {},
  }),
  svet = (a, b = 'hut', o = {}) =>
    new World(
      plan,
      [
        { faction: a, team: 0 },
        { faction: b, team: 1 },
      ],
      { seed: 5, light: { lock: 1 }, empty: true, noEnd: true, reveal: true, zver: true, ...o }
    ),
  bez = (W, s, fn) => {
    const ud = {};
    for (let i = 0; i < s * 20; i++) {
      W.step();
      for (const e of W.events) (ud[e.e] ||= []).push(e);
      W.events.length = 0;
      if (fn?.()) break;
    }
    return ud;
  },
  VOJAK = { hut: 'nytar', priliv: 'jezovka', chor: 'sopran' };

// plachá: každý národ ji vyplaší na svou vzdálenost, ne na větší
for (const f in SMYSLY)
  for (const [kus, ma] of [
    [-1, true],
    [1.6, false],
  ]) {
    const W = svet(f),
      s = stado(W, 'ligia', 40, 30, 5),
      d = SMYSLY[f].plach + kus,
      v = W.addUnit(VOJAK[f], 0, 40 - d, 30);
    command(W, 0, [v.id], { t: 'hold' });
    const ud = bez(W, 1.5);
    zk(`${f} na ${d} polí houf ${ma ? 'vyplaší' : 'nevyplaší'}`, !!ud.splaseno === ma);
    if (ma) {
      bez(W, 3);
      const u = s.ids.map((id) => W.get(id)).filter(Boolean);
      zk(`${f}: houf utekl`, u.every((e) => hyp(e.x - v.x, e.z - v.z) > d + 2) && u.length === 5);
    }
  }
// krotká: dělník ji na rozkaz přivede, vrátí se k práci a zvíře nosí iridium z ložiska (ve tmě, kde ložiska nedorůstají)
{
  const W = svet('hut', 'hut', { light: { lock: 0 } }),
    p = W.players[0];
  W.addBuilding('pec', 0, 30, 28, 1);
  const lo = [
      [25.5, 27.5],
      [24.5, 30.5],
      [26.5, 33.5],
    ].map(([x, z]) => W.addTree(x, z)),
    s = stado(W, 'limulus', 45, 30, 1),
    a = W.get(s.ids[0]),
    d = W.addUnit('kovar', 0, 28, 25);
  command(W, 0, [d.id], { t: 'gather', id: lo[0].id });
  bez(W, 1);
  zk('krotké zvíře samo nikomu nepatří', a.zv.pan === -1);
  zk('rozkaz krocení se přijme', command(W, 0, [d.id], { t: 'ochoc', id: a.id }));
  const ud = bez(W, 9);
  zk('zvíře přivyklo', a.zv.pan === 0 && ud.privyklo?.length === 1);
  zk('dělník se vrátil k těžbě', d.order.t === 'gather', d.order.t);
  d.dead = W.deadAny = true; // ať je vidět jen to, co přinese zvíře
  p.J = 0;
  const pred = lo.reduce((q, t) => q + t.amt, 0),
    dal = bez(W, 90).dar || [];
  zk('zvíře nosí iridium', p.J >= NESE * 2 && p.J === dal.length * NESE, p.J);
  zk('iridium ubylo z ložiska', pred - lo.reduce((q, t) => q + t.amt, 0) >= NESE);
  // bez dozoru ho odvede soupeř, u stráže ne
  W.addBuilding('pec', 1, 60, 28, 1);
  a.x = a.px = 45;
  a.z = a.pz = 40;
  const muj = W.addUnit('nytar', 0, 46, 41),
    jeho = W.addUnit('nytar', 1, 44, 39);
  for (const u of [muj, jeho]) u.def = { ...u.def, w: null };
  bez(W, 0.8);
  zk('hlídané zvíře soupeř neodvede', a.zv.pan === 0);
  muj.dead = W.deadAny = true;
  a.x = 45;
  a.z = 40;
  bez(W, 0.8);
  zk('nehlídané zvíře soupeř odvede', a.zv.pan === 1);
}
// Benthos krotká zvířata přitáhne z dálky, ostatní ne
for (const f of ['priliv', 'hut']) {
  const W = svet(f);
  W.addBuilding(W.players[0].F.hq, 0, 30, 28, 1);
  const a = W.get(stado(W, 'limulus', 50, 30, 1).ids[0]),
    v = W.addUnit(W.players[0].F.worker, 0, 45.5, 30);
  command(W, 0, [v.id], { t: 'hold' });
  bez(W, 0.6);
  zk(`${f} na čtyři pole ${f === 'priliv' ? 'přitáhne' : 'nepřitáhne'}`, (a.zv.pan === 0) === (f === 'priliv'));
}
// draví: na koho a na jakou dálku vyrazí
for (const [f, d, ma] of [
  ['hut', 6, true],
  ['hut', 8.5, false],
  ['chor', 8.5, true],
  ['priliv', 3, false],
]) {
  const W = svet(f),
    s = stado(W, 'mixopterus', 40, 30, 2),
    v = W.addUnit(VOJAK[f], 0, 40 - d, 30);
  v.def = { ...v.def, w: null };
  command(W, 0, [v.id], { t: 'hold' });
  bez(W, 1.2);
  zk(`dravec na ${f} ve ${d} polích ${ma ? 'vyrazí' : 'nevyrazí'}`, s.ids.some((id) => W.get(id).tgt === v.id) === ma);
  if (f === 'priliv') {
    command(W, 0, [v.id], { t: 'stop' });
    v.def = UNITS[VOJAK[f]];
    command(W, 0, [v.id], { t: 'attack', id: s.ids[0] });
    const ud = bez(W, 4);
    zk('Benthos si dravce rozzlobí, když zaútočí', !!ud.dravec);
  }
}
// stavba na doupěti: dravci ji nedovolí nikomu, ani Benthosu, kterého jinak nechávají být
for (const f of ['hut', 'priliv', 'chor']) {
  const W = svet(f);
  stado(W, 'mixopterus', 40, 30, 3);
  zk(`${f} na doupěti stavět nesmí`, canPlace(W, W.players[0], W.players[0].F.hq, 38, 28) !== '');
}
// soupeř to ví: k ložisku, které dravci hlídají, dělníka nepošle a nejdřív tam vyrazí vojsko (Benthos kdysi stavbu zkoušel donekonečna)
for (const f of ['hut', 'priliv', 'chor']) {
  const W = svet(f),
    ai = new AI(W, W.players[0], 2),
    s = stado(W, 'mixopterus', 40, 30, 3);
  ai.look();
  ai.doupata = new Map([[s.id, { id: s.id, x: 40, z: 30, sila: 500, n: 3 }]]);
  zk(`${f}: ložisko u doupěte je pro soupeře hlídané`, !!ai.hlidano({ x: 42, z: 32 }));
  zk(`${f}: vzdálené ložisko hlídané není`, !ai.hlidano({ x: 70, z: 10 }));
}
// výprava na doupě ho opravdu vyčistí, i když si dravci národa sami nevšímají (Benthos kvůli tomu nikdy nezaložil třetí základnu)
for (const f of ['hut', 'priliv', 'chor']) {
  const W = svet(f),
    ai = new AI(W, W.players[0], 2),
    s = stado(W, 'mixopterus', 40, 30, 3),
    typ = { hut: 'nytar', priliv: 'jezovka', chor: 'sopran' }[f],
    l = Array.from({ length: 16 }, (_, i) => W.addUnit(typ, 0, 22 + (i % 4), 26 + (i >> 2)));
  W.fog.sees = () => true;
  ai.look();
  ai.vyp = { ids: l.map((u) => u.id), m: { x: 40, z: 30, k: 'doupe', id: s.id, open: false }, t: W.t, konec: 0 };
  ai.cmd(ai.vyp.ids, { t: 'amove', x: 40, z: 30 });
  for (let i = 0; i < 1000 && ai.vyp && !ai.vyp.konec; i++) {
    W.step();
    if (i % 10 === 0) ai.pruzkum([]);
  }
  zk(`${f}: výprava doupě vyčistila`, !s.ids.some((id) => W.get(id)), s.ids.filter((id) => W.get(id)).length);
}
// kořist nehoní donekonečna a doma se zahojí
{
  const W = svet('hut'),
    s = stado(W, 'mixopterus', 20, 30, 2),
    v = W.addUnit('kovar', 0, 25, 30);
  v.hp = v.hpMax = 9000;
  W.get(s.ids[0]).hp = 80;
  command(W, 0, [v.id], { t: 'move', x: 70, z: 30 });
  bez(W, 34);
  const u = s.ids.map((id) => W.get(id));
  zk(
    'dravci se vrátili domů',
    u.every((e) => hyp(e.x - s.hx, e.z - s.hz) < 5),
    u.map((e) => e.x.toFixed(0)).join()
  );
  zk('doma se hojí', u[0].hp > 120, u[0].hp);
}
// vojáci si neškodné zvěře nevšímají, dravce berou jako nepřítele; za skolení je odměna
{
  const W = svet('chor'),
    n = stado(W, 'limulus', 30, 30, 2),
    v = [0, 1, 2, 3].map((i) => W.addUnit('tenor', 0, 20, 27 + i * 1.2));
  command(
    W,
    0,
    v.map((u) => u.id),
    { t: 'amove', x: 40, z: 30 }
  );
  bez(W, 8);
  zk(
    'vojsko na pochodu krotká zvířata nestřílí',
    n.ids.every((id) => W.get(id))
  );
  const s = stado(W, 'mixopterus', 48, 30, 1),
    p = W.players[0];
  p.J = 0;
  command(
    W,
    0,
    v.map((u) => u.id),
    { t: 'amove', x: 48, z: 30 }
  );
  const ud = bez(W, 20);
  zk('dravce skolí', !W.get(s.ids[0]));
  zk('za dravce je odměna', p.J === ZVIRATA.mixopterus.dar && ud.dar?.[0].lov === 1, p.J);
  zk('zvěř se nepočítá mezi zničené nepřátele', p.stat.killed === 0);
}
// stavba zvěř odsune, dravec stavět nedovolí
{
  const W = svet('chor');
  stado(W, 'limulus', 30, 30, 2);
  zk('stavět jde i tam, kde se pase zvíře', canPlace(W, W.players[0], 'majak', 29, 29) === '');
  const e = W.get(stado(W, 'eunice', 50, 30, 1).ids[0]),
    proc = canPlace(W, W.players[0], 'majak', Math.floor(e.x - 0.5), Math.floor(e.z - 0.5));
  zk('v doupěti dravce se nestaví', proc.includes('dravec'), proc);
}
// u startů a prvního dalšího ložiska dravci dělníky neloví
for (const def of Object.values(MAPS)) {
  const W = new World(
      buildMap(structuredClone(def)),
      ['hut', 'chor'].map((faction, i) => ({ faction, start: def.players === 4 ? i * 2 : i })),
      { seed: 3, zver: true }
    ),
    S = W.map.starts,
    dalsi = W.map.bases.filter((b) => !S.some((s) => hyp(s.x - b.x, s.z - b.z) < 3)),
    prvni = S.map((s) => dalsi.reduce((a, b) => (hyp(b.x - s.x, b.z - s.z) < hyp(a.x - s.x, a.z - s.z) ? b : a))),
    D = W.stada.filter((s) => W.get(s.ids[0]).def.zver === 'drava');
  zk(`${def.id}: dravci tu žijí`, D.length > 1, D.length);
  zk(
    `${def.id}: dravci nechají těžaře na pokoji`,
    D.every((s) => prvni.every((b) => hyp(b.x - s.hx, b.z - s.hz) - s.dal > 6.5)),
    D.map((s) => Math.min(...prvni.map((b) => hyp(b.x - s.hx, b.z - s.hz) - s.dal)).toFixed(1)).join()
  );
}
// k rozestavěné stavbě, kterou hlídají dravci, soupeř další dělníky neposílá
{
  const W = new World(
      buildMap(structuredClone(MAPS.hraz)),
      [
        { faction: 'hut', start: 0 },
        { faction: 'chor', start: 1 },
      ],
      { seed: 3, zver: true }
    ),
    p = W.players[0],
    h = W.map.starts[0],
    ai = new AI(W, p, 2);
  for (let i = 0; i < 6; i++) W.addUnit('kovar', 0, h.x + 4 + (i % 3), h.z + 4 + (i >> 1));
  ai.look();
  const b = W.addBuilding('kotelna', 0, Math.round(h.x + 8), Math.round(h.z + 2), 0.1);
  for (const u of ai.ws) ai.cmd([u.id], { t: 'idle' });
  W.step();
  ai.look();
  ai.assign(ai.hqs());
  const stavi = () => ai.ws.filter((u) => ['repair', 'construct'].includes(u.order.t) && u.order.id === b.id).length;
  zk('na volné staveniště dělníka pošle', stavi() > 0, stavi());
  ai.doupata = new Map([[1, { id: 1, x: b.x + 4, z: b.z, sila: 900, n: 3 }]]);
  ai.pastevec();
  zk('od dravců ho odvolá', stavi() === 0, stavi());
  ai.assign(ai.hqs());
  zk('a jiného tam nepošle', stavi() === 0, stavi());
}
// červ v noře se nehne ani o kus
{
  const W = svet('hut'),
    s = stado(W, 'eunice', 40, 30, 1),
    u = W.get(s.ids[0]),
    x = u.x,
    v = W.addUnit('kovar', 0, u.x - 2, u.z);
  v.hp = v.hpMax = 900;
  command(W, 0, [v.id], { t: 'hold' });
  bez(W, 5);
  zk('červ kouše', v.hp < 900);
  zk('červ zůstal v noře', Math.abs(u.x - x) < 0.05);
}
for (const b of bad) console.log('CHYBA', b);
console.log(`zvěř: ${ok} v pořádku, ${bad.length} chyb`);
process.exit(bad.length ? 1 : 0);
