// Nerovné souboje počítačů: jedna strana hraje jinak a měří se, jak často vyhraje a jak dlouho partie trvá.
//   zaklad     „kašlu na upgrady“: strana A staví jen jednotky ze základní dílny a nic nezkoumá, strana B hraje normálně. Rychlým útokem ze
//              začátku smí vyhrát, dlouhou partii ne; jinak by výzkum a dražší stroje neměly cenu.
//   uroven:3-2 strana A hraje na úrovni 3 (Stratég), strana B na úrovni 2 (Velitel)
// node tools/souboje.mjs zaklad hraz,lethe 1 [--dal soubor.jsonl] [--styl vyrovnany,spech] [--dvojice hut-hut,chor-priliv] [--uprav '{…}']
// node tools/souboje.mjs uroven:3-2 kotel 1 --styl vyrovnany
// node tools/souboje.mjs --souhrn a.jsonl b.jsonl
import { existsSync, readFileSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';
import { FACTION_IDS } from '../src/data/factions.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI, DIFFS } from '../src/sim/ai.js';
import { uprav } from './uprava.mjs';

const arg = process.argv.slice(2),
  volba = (jm, vychozi = null) => (arg.includes(jm) ? arg.splice(arg.indexOf(jm), 2)[1] : vychozi),
  JMENO = { hut: 'Molot', priliv: 'Benthos', chor: 'Pluton' },
  minuty = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;

/** Z obyčejného soupeře udělá takového, který zná jen základní dílnu. */
export function jenZaklad(ai) {
  const { F } = ai;
  ai.D = { ...ai.D, lab: 0 };
  ai.plan = ai.plan.filter(([t]) => ![F.lab, F.tech, F.air].includes(t));
}

/** Odehraje partii. druh = 'zaklad' nebo 'uroven:X-Y', obr = strana A začíná na druhém místě. */
export function partie({ druh, a, b, map, styl, obr, s, max = 60 }) {
  const klic = [s, map, a, b, styl, obr, druh].join(),
    semeno = [...klic].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7),
    m = MAPS[map],
    [x, y] = druh.startsWith('uroven:') ? druh.slice(7).split('-').map(Number) : [2, 2],
    otoc = (l) => (obr ? [l[1], l[0]] : l),
    A = obr ? 1 : 0,
    urovne = otoc([x, y]),
    W = new World(
      buildMap(structuredClone(m)),
      otoc([a, b]).map((f, i) => ({ faction: f, start: m.players === 4 ? i * 2 : i })),
      { seed: semeno, style: otoc([styl, 'vyrovnany']), mista: true, udalosti: true, zver: true }
    );
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new AI(W, p, urovne[i]));
  if (druh === 'zaklad') jenZaklad(W.ai[A]);
  while (!W.over && W.t < max * 60) {
    W.step();
    W.events.length = 0;
  }
  return { W, vyhra: W.over ? (W.over.team === A ? 1 : 0) : null };
}

function souhrn(soubory) {
  const P = soubory
      .flatMap((f) => readFileSync(f, 'utf8').split('\n'))
      .filter((l) => l.endsWith('}'))
      .map((l) => JSON.parse(l)),
    podil = (l) => {
      const n = l.filter((p) => p.vyhra !== null),
        v = n.filter((p) => p.vyhra).length;
      return `${v}/${n.length}`.padStart(6) + (n.length ? ` ${Math.round((100 * v) / n.length)} %`.padStart(6) : '');
    },
    median = (l) => {
      const T = l.map((p) => p.t).sort((q, w) => q - w);
      return T.length ? minuty(T[T.length >> 1]) : '–';
    };
  for (const druh of new Set(P.map((p) => p.druh || 'zaklad'))) {
    const D = P.filter((p) => (p.druh || 'zaklad') === druh),
      [x, y] = druh.slice(7).split('-');
    console.log(
      druh === 'zaklad'
        ? '\nVýhry strany, která staví jen základní jednotky bez výzkumu (řádek), proti normální hře (sloupec)'
        : `\nVýhry úrovně ${DIFFS[x].name} (řádek) nad úrovní ${DIFFS[y].name} (sloupec)`
    );
    console.log(''.padEnd(9) + FACTION_IDS.map((f) => JMENO[f].padStart(16)).join(''));
    for (const a of FACTION_IDS)
      console.log(
        JMENO[a].padEnd(9) +
          FACTION_IDS.map((b) => podil(D.filter((p) => p.a === a && p.b === b)).padStart(16)).join('')
      );
    for (const [jm, od, po] of [
      ['do 9 minut', 0, 540],
      ['9 až 15 minut', 540, 900],
      ['nad 15 minut', 900, 1e9],
    ])
      console.log(jm.padEnd(15), podil(D.filter((p) => p.t >= od && p.t < po)));
    for (const k of ['styl', 'map'])
      for (const s of new Set(D.map((p) => p[k])))
        console.log(
          `${k === 'styl' ? 'otevření' : 'mapa'} ${s}`.padEnd(20),
          podil(D.filter((p) => p[k] === s)),
          '· medián',
          median(D.filter((p) => p[k] === s))
        );
    console.log('celkem', podil(D), '· medián délky', median(D));
  }
}

if (process.argv[1]?.endsWith('souboje.mjs')) {
  if (arg[0] === '--souhrn') souhrn(arg.slice(1));
  else {
    const zmeny = uprav(arg),
      dal = volba('--dal'),
      styly = volba('--styl', 'vyrovnany,spech').split(','),
      jen = volba('--dvojice'),
      [druh = 'zaklad', mapy = 'hraz', sem = '1'] = arg,
      klic = (p) => [p.druh, p.s, p.map, p.a, p.b, p.styl, p.obr].join(),
      hotove = new Set(
        (dal && existsSync(dal) ? readFileSync(dal, 'utf8').split('\n') : [])
          .filter((l) => l.endsWith('}'))
          .map((l) => klic(JSON.parse(l)))
      );
    if (zmeny) console.error('zkušebně:', zmeny);
    // dvojice a mapy se střídají nejrychleji: i přerušené měření má všechno zastoupené stejně
    for (const s of sem.split(',').map(Number))
      for (const styl of styly)
        for (const obr of [0, 1])
          for (const map of mapy.split(','))
            for (const a of FACTION_IDS)
              for (const b of FACTION_IDS) {
                if (jen && !jen.split(',').includes(`${a}-${b}`)) continue;
                const p = { druh, s, map, a, b, styl, obr };
                if (hotove.has(klic(p))) continue;
                const { W, vyhra } = partie(p);
                console.log(JSON.stringify({ ...p, vyhra, t: Math.round(W.t) }));
              }
  }
}
