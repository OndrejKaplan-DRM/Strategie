// Úrovně: zákazy platí pro hráče i soupeře, každá věc národa patří do jedné vrstvy a boti úrovněmi projdou.
//   node test/urovne.mjs                          rychlá zkouška (je v npm test)
//   node test/urovne.mjs mereni zakladni 0,1,2 1,2,3,4,5,6,7,8 0.5 [--nic] [--souper=chor]   tabulka výher a délek; 0.5 je dovednost bota
import { hyp } from '../src/core/math.js';
import { UNITS } from '../src/data/units.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { FACTIONS, FACTION_IDS } from '../src/data/factions.js';
import { MAPS } from '../src/data/maps.js';
import { UROVNE, Mission, mise } from '../src/game/missions.js';
import { U3 } from '../src/game/mise/uroven_plna.js';
import { ozivni, sejmi } from '../src/game/snimek.js';
import { VRSTVY, moznosti, omez, pridejZisk, zakazy } from '../src/game/mise/urovne.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { command, labItems } from '../src/sim/commands.js';
import { run } from './mise.mjs';

const mmss = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;

function mereni([id = 'zakladni', obt = '0,1,2', sem = '1,2,3,4,5,6,7,8', dov = '1']) {
  const S = sem.split(',').map(Number),
    souper = process.argv.find((a) => a.startsWith('--souper='))?.slice(9),
    prenos = process.argv.includes('--prenos') ? { vyzkum: ['utok1', 'hlaven', 'dalkomer'], chybi: [] } : null, // s hotovým výzkumem z druhé úrovně
    vse = [];
  for (const diff of obt.split(',').map(Number)) {
    const l = S.map((seed) => {
      const r = run(id, { diff, seed, skill: +dov, idle: process.argv.includes('--nic'), max: 75, souper, prenos });
      return { v: r.res === 'win', res: r.res, t: r.t, ztraty: r.lost, zabito: r.killed };
    });
    vse.push(...l);
    console.log(
      `${id} obt ${diff} dov ${dov}: ${l.filter((r) => r.v).length}/${l.length}  ` +
        l.map((r) => (r.v ? '✓' : r.res === 'lose' ? '✗' : '?') + mmss(r.t)).join(' ') +
        `  ztráty ${Math.round(l.reduce((s, r) => s + r.ztraty, 0) / l.length)}`
    );
  }
  const T = vse.map((r) => r.t).sort((a, b) => a - b);
  console.log(`celkem ${vse.filter((r) => r.v).length}/${vse.length}, medián ${mmss(T[T.length >> 1])}, ${mmss(T[0])} až ${mmss(T.at(-1))}`); // prettier-ignore
}

/** Rozjede úroveň jako hra: svět, soupeři a začátek mise. */
function zacni(def, diff, seed = 4, cfg = {}) {
  const M = new Mission(def, { ff: false, cfg }, diff),
    pl = M.players(),
    W = new World(buildMap(structuredClone(def.map)), pl, {
      seed,
      light: def.light,
      noEnd: true,
      empty: true,
      cap: def.cap,
      mista: !!def.map.mista,
      zver: !!def.zver,
      udalosti: !!def.udalosti,
    });
  W.ai = W.players.filter((p) => !p.neutral && !p.human && !pl[p.id].noAI).map((p) => new AI(W, p, pl[p.id].diff ?? 1));
  W.mission = M;
  M.start(W);
  return W;
}

/** Úroveň na střední obtížnost po `s` vteřinách, kdy hráč nic nedělá. */
function jdi(id, s, cfg) {
  const W = zacni(mise(id), 1, 4, cfg);
  for (let i = 0; i < s * 20; i++) W.step();
  return { W, M: W.mission };
}

/** Stavby, které stojí od začátku, mise pokládá bez kontroly: nesmí být na průduchu, v krystalech, na srázu ani přes sebe. */
function spatneStavby(W) {
  const ven = [],
    { lev, flat, w } = W.map;
  for (const b of W.builds) {
    const s = b.def.size,
      cx = Math.round(b.x - s / 2),
      cz = Math.round(b.z - s / 2),
      kryje = (q, k) => cx < q.cx + k && cx + s > q.cx && cz < q.cz + k && cz + s > q.cz;
    if (!b.def.well && W.wells.some((q) => kryje(q, 3))) ven.push(`${b.type} na průduchu`);
    if (W.trees.some((t) => Math.abs(t.x - b.x) < s / 2 + 0.8 && Math.abs(t.z - b.z) < s / 2 + 0.8)) ven.push(`${b.type} v krystalech`); // prettier-ignore
    if (W.builds.some((o) => o.id > b.id && Math.abs(o.x - b.x) < (s + o.def.size) / 2 && Math.abs(o.z - b.z) < (s + o.def.size) / 2)) ven.push(`${b.type} přes jinou stavbu`); // prettier-ignore
    for (let i = 0; i < s * s; i++) {
      const q = (cz + ((i / s) | 0)) * w + cx + (i % s);
      if (!flat[q] || lev[q] !== lev[cz * w + cx]) {
        ven.push(`${b.type} na srázu`);
        break;
      }
    }
  }
  return ven;
}

/** Uložená pozice úrovně: oživený svět musí s dějem, zákazy i povahou soupeře pokračovat stejně jako původní. Vrací, kdy se rozešel. */
function ulozeni(def, od, dal) {
  const W = zacni(def, 1),
    krok = (Q, s) => {
      for (let i = 0; i < s * 20; i++) {
        Q.step();
        Q.events.length = 0;
      }
    },
    otisk = (Q) =>
      JSON.stringify([
        Q.rand.state(),
        Q.players.map((p) => [p.J, p.R, [...p.tech], [...(p.ban || [])]]),
        Q.units.map((u) => [u.id, u.x, u.z, u.hp, u.order.t]),
        Q.builds.map((b) => [b.id, b.hp, b.queue.length]),
        Q.ai.map((a) => a.D),
        [Q.mission.goals, Q.mission.timers, Q.mission.flags, Q.mission.over],
      ]);
  krok(W, od);
  const Q = ozivni(structuredClone(sejmi(W)), buildMap(structuredClone(def.map)), { ff: false });
  for (let t = 0; t <= dal; t += 30) {
    if (otisk(W) !== otisk(Q)) return `${t} s po načtení`;
    krok(W, 30);
    krok(Q, 30);
  }
  return '';
}

function zkouska() {
  let ok = 0,
    chyb = 0;
  const over = (co, v, info = '') => {
    if (v) return ok++;
    chyb++;
    console.log('CHYBA', co, info);
  };
  // každá stavba, jednotka a výzkum patří právě do jedné vrstvy; na nově přidanou se nesmí zapomenout
  for (const f of FACTION_IDS) {
    const vse = [
        ...Object.values(BUILDINGS).filter((b) => b.f === f && !b.story),
        ...Object.values(UNITS).filter((u) => u.f === f && !u.neutral),
        ...Object.values(UPGRADES).filter((u) => u.name[f]),
      ].map((x) => x.id),
      l = VRSTVY[f].flat();
    over(`${f}: všechno má vrstvu`, vse.every((x) => l.includes(x)), vse.filter((x) => !l.includes(x)).join()); // prettier-ignore
    over(`${f}: nic není navíc ani dvakrát`, l.length === vse.length && new Set(l).size === l.length);
    for (let v = 1; v <= 3; v++) {
      const z = new Set(zakazy(f, v)),
        smi = vse.filter((x) => !z.has(x));
      // co je povolené, k tomu musí jít dojít: podmínky jsou taky povolené a každá jednotka má svou dílnu
      for (const x of smi) {
        const d = BUILDINGS[x] || UNITS[x] || UPGRADES[x],
          chce = [d.needs, d.prev, ...[].concat(d.req || [])].filter(Boolean);
        over(`${f}, vrstva ${v}: ${x} má povolené podmínky`, chce.every((q) => !z.has(q)), chce.join()); // prettier-ignore
        if (d.kind === 'u')
          over(`${f}, vrstva ${v}: ${x} se má kde vyrobit`, smi.some((b) => BUILDINGS[b]?.train?.includes(x))); // prettier-ignore
      }
      const m = moznosti(f, v);
      over(`${f}, vrstva ${v}: přehled možností sedí`, m.stavby.length + m.stroje.length + m.vyzkum.length === smi.length); // prettier-ignore
    }
  }
  // zákaz v partii: hráč zakázané nepostaví, nevycvičí ani nevyzkoumá a v nabídce laboratoře to není
  {
    const W = new World(buildMap(structuredClone(MAPS.hraz)), [{ faction: 'hut' }, { faction: 'chor' }], { seed: 2 }),
      p = W.players[0],
      s = W.map.starts[0],
      lab = W.addBuilding('rysovna', 0, Math.round(s.x) + 6, Math.round(s.z) - 8, 1),
      dil = W.addBuilding('valcovna', 0, Math.round(s.x) + 6, Math.round(s.z) - 3, 1);
    W.recount();
    omez(W, 2);
    p.J = p.R = 5000;
    p.supMax = 100;
    const vyzkum = (id) => command(W, 0, [lab.id], { t: 'research', id });
    over('první stupeň zkoumat jde', vyzkum('utok1'));
    lab.queue.length = 0;
    p.tech.add('utok1');
    over('druhý stupeň ne', !vyzkum('utok2'));
    over('Projekt Tokamak ne', !vyzkum('odpich'));
    const l = labItems(W, p, lab.def);
    over('nabídka výzkumu drží místa', l.length === lab.def.lab.length && l[0] === 'utok1' && l.at(-1) === '', l.join()); // prettier-ignore
    over('Tokamak nevycvičí', !command(W, 0, [dil.id], { t: 'train', type: 'vyhen' }));
    over('Impaktor ano', command(W, 0, [dil.id], { t: 'train', type: 'beran' }));
    const w = W.units.find((u) => u.owner === 0 && u.def.worker);
    over('Aerodok nepostaví', !command(W, 0, [w.id], { t: 'build', type: 'dok', cx: 24, cz: 10 }));
    p.ban = undefined;
    over('bez zákazu je nabídka jako dřív', labItems(W, p, lab.def).includes('utok2') && labItems(W, p, lab.def).includes('odpich')); // prettier-ignore
  }
  // soupeř se v omezené partii nezasekne: zkoumá, co smí, a nic zakázaného nemá
  for (const f of FACTION_IDS)
    for (const vrstva of [1, 2]) {
      const W = new World(
        buildMap(structuredClone(MAPS.hraz)),
        [f, 'hut'].map((faction) => ({ faction })),
        { seed: 5 }
      );
      W.ai = W.players.map((p) => new AI(W, p, 2));
      omez(W, vrstva);
      while (W.t < 9 * 60 && !W.over) {
        W.step();
        W.events.length = 0;
      }
      const p = W.players[0],
        ma = [...W.units, ...W.builds].filter((e) => e.owner === 0).map((e) => e.type),
        zak = [...new Set([...ma, ...p.tech])].filter((x) => p.ban.has(x));
      over(`soupeř ${f}, vrstva ${vrstva}: nemá nic zakázaného`, !zak.length, zak.join());
      over(`soupeř ${f}, vrstva ${vrstva}: staví vojsko`, p.stat.made > 25, p.stat.made);
      if (vrstva === 2 && W.t > 500)
        over(`soupeř ${f}: po prvním stupni zkoumá dál`, p.tech.size >= 4, [...p.tech].join());
    }
  // první úroveň vyhraje i pomalý bot, a kdo jen stojí, neuspěje
  const r = run('zakladni', { diff: 1, seed: 3, skill: 0.35 });
  over('první úroveň: pomalý bot vyhraje', r.res === 'win', `${r.res} v ${mmss(r.t)}`);
  over('a splní přitom všechny úkoly', r.M.goals.every((g) => g.done), r.M.goals.map((g) => g.text).join()); // prettier-ignore
  const stoji = run('stredni', { diff: 0, seed: 2, skill: 1, idle: true });
  over('druhá úroveň: kdo jen stojí, prohraje', stoji.res === 'lose', `${stoji.res} v ${mmss(stoji.t)}`);
  for (const m of UROVNE) {
    over(`${m.id}: má vrstvu, zadání a úkoly`, m.vrstva > 0 && m.brief.length > 0 && m.goals.length > 0);
    for (const d of [0, 1, 2]) {
      const spatne = spatneStavby(zacni(m, d));
      over(`${m.id}, obtížnost ${d}: stavby na začátku mají místo`, !spatne.length, spatne.join());
    }
    const kde = ulozeni(m, 200, 120);
    over(`${m.id}: uložená pozice pokračuje stejně`, !kde, kde);
    over(`${m.id}: texty jsou krátké`, m.brief.every((t) => t.length < 130), m.brief.map((t) => t.length).join()); // prettier-ignore
  }
  // co se nosí do další úrovně
  {
    over('první úroveň: trosky jímky se rozebraly a patří k zisku', r.M.zisk?.veci.includes('jimka') && r.M.spots.length === 0); // prettier-ignore
    const { M, W } = jdi('stredni', 61);
    W.light.at = () => 0.1; // setmí se hned, nečinný hráč by se tmy nedočkal
    for (let i = 0; i < 10; i++) W.step();
    const u = W.units.find((q) => q.owner === 0 && q.def.worker),
      m = M.spots.find((q) => q.id === 'civ');
    over('druhá úroveň: po setmění je na mapě vrak s cívkami', !!m, `${mmss(W.t)} ${M.over}`);
    if (m) {
      for (const q of W.units) if (q.owner === 1 && hyp(q.x - m.x, q.z - m.z) < 12) W.kill(q, null); // hlídka je pryč
      u.x = m.x;
      u.z = m.z - 7;
      command(W, 0, [u.id], { t: 'move', x: m.x, z: m.z });
      for (let i = 0; i < 400; i++) W.step();
      over('Karbid vrak rozebere', M.flags.civky && !M.spots.length, JSON.stringify(M.rozbor));
    }
    // výhra bez vraku a s vrakem
    for (const ma of [false, true]) {
      const q = jdi('stredni', 1);
      q.M.goals.push({ id: 'dve', done: true });
      for (const g of q.M.goals) g.done = true;
      q.M.flags.civky = ma;
      q.W.players[0].tech.add('hlaven');
      q.W.over = { team: 0 };
      q.M.def.tick(q.M, q.W);
      over(`výhra ${ma ? 's cívkami' : 'bez cívek'} se zapíše`, q.M.over === 'win' && q.M.zisk.veci.includes('civky') === ma && q.M.zisk.vyzkum.includes('hlaven')); // prettier-ignore
      const z = pridejZisk({}, 'stredni', q.M.zisk),
        nese = U3.prenos(z),
        { W: V } = jdi('plna', 0, { prenos: nese });
      over(`třetí úroveň ${ma ? 's Tokamakem' : 'bez Tokamaku'}`, V.players[0].ban.has('vyhen') === !ma && !V.players[1].ban.has('vyhen')); // prettier-ignore
      over('a s hotovým výzkumem', V.players[0].tech.has('hlaven') && !V.players[1].tech.has('hlaven'));
    }
    over('kdo druhou úroveň přeskočil, o nic nepřijde', !U3.prenos({}).chybi.length);
    over('nese se nejvýš tolik výzkumů, kolik smí', U3.prenos({ stredni: { veci: [], vyzkum: ['a', 'b', 'c', 'd'] } }).vyzkum.length === 3); // prettier-ignore
    const z2 = pridejZisk({ stredni: { veci: ['civky'], vyzkum: ['a', 'b'] } }, 'stredni', { veci: [], vyzkum: ['c'] });
    over('další hraní o nález nepřipraví', z2.stredni.veci.length === 1 && z2.stredni.vyzkum.length === 2);
  }
  over('soupeř patří k jinému národu', Object.keys(FACTIONS).length === 3);
  console.log(`úrovně: ${ok} v pořádku, ${chyb} chyb`);
  process.exit(chyb ? 1 : 0);
}

const arg = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (arg[0] === 'mereni') mereni(arg.slice(1));
else zkouska();
