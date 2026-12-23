// Zkoušky transportérů: nástup, kapacita, let přes zeď, výsadek, zvláštnosti tří národů, sestřelení a uložená pozice za letu.
import { World } from '../src/sim/world.js';
import { buildMap } from '../src/sim/mapgen.js';
import { command } from '../src/sim/commands.js';
import { pristani } from '../src/sim/preprava.js';
import { ozivni, sejmi } from '../src/game/snimek.js';

let ok = 0;
const bad = [],
  zk = (n, v, info = '') => (v ? ok++ : bad.push(`${n} ${info}`));
const zed = { biome: 'plane', ground: 1, shapes: [], ramps: [], bases: [], flora: 0, light: {} },
  plan = buildMap({ id: 'p', w: 60, h: 40, sym: 1, seed: 3, ...zed });
// neprostupná zeď x 28–31 přes celou mapu a skalnatý kout vpravo nahoře s malou kapsou uprostřed
for (let z = 0; z < 40; z++) for (let x = 28; x < 32; x++) plan.stat[z * 60 + x] = 1;
for (let z = 1; z < 14; z++)
  for (let x = 46; x < 59; x++) if (!(x > 50 && x < 54 && z > 5 && z < 9)) plan.stat[z * 60 + x] = 1;
const svet = (a = 'hut', b = 'priliv', o = {}) =>
    new World(
      plan,
      [
        { faction: a, team: 0, human: true },
        { faction: b, team: 1 },
      ],
      { seed: 5, light: { lock: 0.5 }, empty: true, noEnd: true, ...o }
    ),
  bez = (W, s) => {
    const ud = [];
    for (let i = 0; i < s * 20; i++) {
      W.step();
      ud.push(...W.events);
      W.events.length = 0;
    }
    return ud;
  },
  ids = (...l) => l.flat().map((u) => u.id),
  rada = (W, t, n, x, z, p = 0) => Array.from({ length: n }, (_, i) => W.addUnit(t, p, x + (i % 4), z + (i >> 2)));

// nástup, kapacita podle zázemí, kdo se nevejde
{
  const W = svet(),
    c = W.addUnit('dural', 0, 12, 20),
    N = rada(W, 'nytar', 5, 14, 24),
    T = W.addUnit('topic', 0, 10, 24),
    H = W.addUnit('houfnice', 0, 9, 26),
    V = W.addUnit('vzducholod', 0, 8, 20),
    K = W.addUnit('vyhen', 0, 6, 26);
  W.recount();
  const zaz = W.players[0].supUsed;
  command(W, 0, ids(N, T), { t: 'nastup', id: c.id });
  bez(W, 8);
  zk('na palubu nastoupí všichni, kdo se vejdou', c.uv.length === 6 && W.units.length === 4, c.uv.length);
  zk('kdo letí, počítá se do zázemí', (W.recount(), W.players[0].supUsed === zaz), W.players[0].supUsed);
  zk('na dvě místa se tři nevejdou', command(W, 0, [H.id], { t: 'nastup', id: c.id }) === false && c.uv.length === 6);
  const D = svet(),
    d = D.addUnit('dural', 0, 12, 20),
    m = [D.addUnit('vzducholod', 0, 8, 20), D.addUnit('vyhen', 0, 6, 26)];
  zk('letoun ani kolos nenastoupí', command(D, 0, ids(m), { t: 'nastup', id: d.id }) === false, d.uv.length);
  zk(
    'cizí transportér nevezme',
    command(D, 1, [D.addUnit('hejno', 1, 14, 20).id], { t: 'nastup', id: d.id }) === false
  );
  void V;
  void K;
  const e = W.addUnit('hejno', 1, c.x + 3, c.z);
  bez(W, 2);
  zk(
    'vojsko na palubě nikdo netrefí',
    c.uv.every((u) => u.hp === u.hpMax && u.id !== e.tgt),
    e.tgt
  );
}
// naložit z výběru, přeletět zeď, vysadit; pořadí rozkazů se Shiftem
for (const [f, t, u] of [
  ['hut', 'dural', 'nytar'],
  ['priliv', 'nautilus', 'hejno'],
  ['chor', 'tesseract', 'tenor'],
]) {
  const W = svet(f, 'hut'),
    c = W.addUnit(t, 0, 12, 20),
    N = rada(W, u, f === 'chor' ? 4 : 8, 16, 22);
  zk(`${t}: naložit jde`, command(W, 0, ids(c, N), { t: 'naloz' }));
  command(W, 0, [c.id], { t: 'vyloz', x: 44, z: 24, queue: true });
  let plny = 0,
    prvni = 0,
    posledni = 0;
  for (let i = 0; i < 40; i++)
    for (const e of bez(W, 1)) {
      plny = Math.max(plny, c.uv.length);
      if (e.e === 'vystup') {
        prvni ||= W.t;
        posledni = W.t;
      }
    }
  zk(`${t}: všichni byli na palubě`, plny === N.length, plny);
  zk(`${t}: všichni vystoupili za zdí`, !c.uv.length && !W.uvnitr.length && N.every((q) => !q.v && q.x > 32), N.map((q) => q.x.toFixed(1)).join()); // prettier-ignore
  zk(`${t}: stojí na volné zemi blízko cíle`, N.every((q) => !W.nav.isBlocked(W.nav.idx(q.x, q.z)) && Math.hypot(q.x - 44, q.z - 24) < 5)); // prettier-ignore
  zk(`${t}: tempo výsadku`, t === 'tesseract' ? posledni - prvni < 1.1 : posledni - prvni >= 2, posledni - prvni);
  zk(`${t}: nikdo se neztratil`, W.units.length === N.length + 1 && W.players[0].stat.lost === 0);
}
// kde vysadit nejde a vysazení jednoho
{
  const W = svet(),
    c = W.addUnit('dural', 0, 12, 20),
    N = rada(W, 'nytar', 4, 13, 21);
  command(W, 0, ids(c, N), { t: 'naloz' });
  bez(W, 8);
  zk('nad skálou ani v malé kapse vysadit nejde', pristani(W, 49, 3) < 0 && pristani(W, 52.5, 7.5) < 0);
  zk('rozkaz nad skálu se odmítne', command(W, 0, [c.id], { t: 'vyloz', x: 52.5, z: 7.5 }) === false);
  zk(
    'hráč se dozví proč',
    W.events.some((e) => e.e === 'msg' && /vysadit nejde/.test(e.text))
  );
  zk('jeden ven', command(W, 0, [c.id], { t: 'vystup', i: 2 }) && c.uv.length === 3 && !N.every((u) => u.v));
  zk('vyložit na místě', command(W, 0, [c.id], { t: 'vystup' }) && (bez(W, 4), c.uv.length === 0), c.uv.length);
  zk('prázdný nemá co vyložit', command(W, 0, [c.id], { t: 'vyloz' }) === false);
  command(W, 0, [c.id], { t: 'naloz', x: N[0].x, z: N[0].z });
  bez(W, 8);
  zk('naložit všechny kolem bodu', c.uv.length === 4, c.uv.length);
  command(W, 0, [c.id], { t: 'move', x: 52.5, z: 7.5 });
  bez(W, 14);
  zk('nad skálou zůstanou na palubě', command(W, 0, [c.id], { t: 'vystup', i: 0 }) === false && c.uv.length === 4);
}
// dva transportéry se o vojsko podělí, stojící letí naproti přes zeď
{
  const W = svet(),
    C = [W.addUnit('dural', 0, 12, 20), W.addUnit('dural', 0, 12, 24)],
    N = rada(W, 'nytar', 12, 16, 20);
  command(W, 0, ids(C), { t: 'naloz', x: 17.5, z: 21 });
  bez(W, 12);
  zk('dva transportéry naberou dvanáct', C[0].uv.length + C[1].uv.length === 12, C.map((c) => c.uv.length).join());
  zk('žádný není přetížený', C.every((c) => c.uv.length <= 8) && N.every((u) => u.v));
  const d = W.addUnit('dural', 0, 12, 30),
    u = W.addUnit('nytar', 0, 40, 30);
  command(W, 0, [u.id], { t: 'nastup', id: d.id });
  bez(W, 14);
  zk('pro vojsko za zdí si doletí', d.uv.length === 1, `${d.x.toFixed(1)} ${u.x.toFixed(1)} ${u.order.t}`);
}
// sestřelení: posádka Duralu přežije, u ostatních padne s ním
for (const [f, t, u, zije] of [
  ['hut', 'dural', 'nytar', true],
  ['priliv', 'nautilus', 'hejno', false],
  ['chor', 'tesseract', 'tenor', false],
]) {
  const W = svet(f, 'hut'),
    c = W.addUnit(t, 0, 12, 20),
    N = rada(W, u, 4, 13, 21);
  command(W, 0, ids(c, N), { t: 'naloz' });
  bez(W, 8);
  const kdo = W.addUnit('nytar', 1, 20, 30);
  W.kill(c, kdo);
  const ud = bez(W, 1);
  zk(`${t}: po sestřelení ${zije ? 'posádka žije' : 'padne i vojsko'}`, N.every((q) => !q.dead === zije) && !W.uvnitr.length, ud.map((e) => e.e).join()); // prettier-ignore
  if (zije) zk('po nouzovém dosednutí mají půl zdraví', N.every((q) => Math.abs(q.hp - q.hpMax / 2) < 2 && !q.v), N[0].hp); // prettier-ignore
  zk(`${t}: ztráty se započítají`, W.players[0].stat.lost === (zije ? 1 : 5), W.players[0].stat.lost);
  zk(`${t}: po mrtvých nic nezůstane`, W.ents.size === W.units.length + W.builds.length + W.trees.length + W.wells.length, W.ents.size); // prettier-ignore
}
// za letu: Nautilus hojí, Tesseract dobíjí štíty
{
  const W = svet('priliv', 'hut', { light: { lock: 1 } }),
    c = W.addUnit('nautilus', 0, 12, 20),
    u = W.addUnit('zelva', 0, 13, 21);
  u.hp = 100;
  command(W, 0, ids(c, u), { t: 'naloz' });
  bez(W, 20);
  zk('Nautilus za letu hojí i na světle', u.hp > 170, u.hp);
  const X = svet('chor', 'hut', { light: { lock: 0 } }),
    d = X.addUnit('tesseract', 0, 12, 20),
    t = X.addUnit('tenor', 0, 13, 21);
  t.lesk = 0;
  command(X, 0, ids(d, t), { t: 'naloz' });
  bez(X, 14);
  zk('Tesseract dobije štíty i ve tmě', t.lesk === t.leskMax, `${t.lesk}/${t.leskMax}`);
}
// sraz z výrobny rovnou na palubu a uložená pozice za letu
{
  const W = svet(),
    c = W.addUnit('dural', 0, 20, 24),
    k = W.addBuilding('kovarna', 0, 10, 18, 1);
  W.addBuilding('pec', 0, 4, 28, 1);
  W.recount();
  Object.assign(W.players[0], { J: 999, R: 999 });
  command(W, 0, [k.id], { t: 'rally', x: c.x, z: c.z, id: c.id });
  command(W, 0, [k.id], { t: 'train', type: 'nytar' });
  command(W, 0, [k.id], { t: 'train', type: 'nytar' });
  bez(W, 45);
  zk('nové stroje nastoupí ze srazu na palubu', c.uv.length === 2, c.uv.length);
  command(W, 0, [c.id], { t: 'vyloz', x: 40, z: 24 });
  bez(W, 2);
  const X = ozivni(sejmi(W), W.map),
    stav = (S) => JSON.stringify([S.units.map((u) => [u.id, u.x, u.z, u.order.t, u.uv?.length]), S.uvnitr.length]);
  let stejne = true;
  for (let i = 0; i < 12; i++) {
    bez(W, 1);
    bez(X, 1);
    stejne &&= stav(W) === stav(X);
  }
  zk(
    'uložená pozice doletí a vysadí stejně',
    stejne && !X.uvnitr.length && X.units.filter((u) => u.x > 32).length === 3
  );
}
console.log(`preprava: ${ok} v pořádku, ${bad.length} chyb`);
for (const b of bad) console.log('  ✗', b);
process.exit(bad.length ? 1 : 0);
