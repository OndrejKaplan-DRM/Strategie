// „Kašlu na upgrady“: jedna strana staví jen jednotky ze základní dílny a nic nezkoumá, druhá hraje normálně. Obě hraje počítač.
// Rychlým útokem ze začátku smí taková strana vyhrát, dlouhou partii ne; jinak by výzkum a dražší stroje neměly cenu.
//   node tools/masovka.mjs hraz,lethe 1 [--dal soubor.jsonl] [--styl vyrovnany,spech] [--dvojice hut-hut,chor-priliv] [--uroven 2] [--uprav '{…}']
//   node tools/masovka.mjs --souhrn a.jsonl b.jsonl
import { existsSync, readFileSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';
import { FACTION_IDS } from '../src/data/factions.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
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
  return ai;
}

export function partie({ a, b, map, styl, obr, s, uroven = 2, max = 40 }) {
  const klic = [s, map, a, b, styl, obr, 'masovka'].join(),
    semeno = [...klic].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7),
    m = MAPS[map],
    styly = obr ? ['vyrovnany', styl] : [styl, 'vyrovnany'],
    W = new World(
      buildMap(structuredClone(m)),
      (obr ? [b, a] : [a, b]).map((f, i) => ({ faction: f, start: m.players === 4 ? i * 2 : i })),
      { seed: semeno, style: styly, mista: true, udalosti: true, zver: true }
    ),
    masa = obr ? 1 : 0;
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, uroven));
  jenZaklad(W.ai[masa]);
  while (!W.over && W.t < max * 60) {
    W.step();
    W.events.length = 0;
  }
  return { W, masa, vyhra: W.over ? (W.over.team === masa ? 1 : 0) : null };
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
    };
  console.log('Výhry strany, která staví jen základní jednotky bez výzkumu (řádek), proti normální hře (sloupec)');
  console.log(''.padEnd(9) + FACTION_IDS.map((f) => JMENO[f].padStart(16)).join(''));
  for (const a of FACTION_IDS)
    console.log(
      JMENO[a].padEnd(9) + FACTION_IDS.map((b) => podil(P.filter((p) => p.a === a && p.b === b)).padStart(16)).join('')
    );
  for (const [jm, od, po] of [
    ['do 9 minut', 0, 540],
    ['9 až 15 minut', 540, 900],
    ['nad 15 minut', 900, 1e9],
  ])
    console.log(jm.padEnd(15), podil(P.filter((p) => p.t >= od && p.t < po)));
  for (const s of new Set(P.map((p) => p.styl)))
    console.log(`otevření ${s}`.padEnd(20), podil(P.filter((p) => p.styl === s)));
  const T = P.map((p) => p.t).sort((x, y) => x - y);
  console.log('celkem', podil(P), `· medián délky ${minuty(T[T.length >> 1])}`);
}

if (process.argv[1]?.endsWith('masovka.mjs')) {
  if (arg[0] === '--souhrn') souhrn(arg.slice(1));
  else {
    const zmeny = uprav(arg),
      dal = volba('--dal'),
      styly = volba('--styl', 'vyrovnany,spech').split(','),
      jen = volba('--dvojice'),
      uroven = +volba('--uroven', '2'),
      [mapy = 'hraz', sem = '1'] = arg,
      klic = (p) => [p.s, p.map, p.a, p.b, p.styl, p.obr].join(),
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
                const p = { s, map, a, b, styl, obr };
                if (hotove.has(klic(p))) continue;
                const { W, vyhra } = partie({ ...p, uroven });
                console.log(JSON.stringify({ ...p, vyhra, t: Math.round(W.t) }));
              }
  }
}
