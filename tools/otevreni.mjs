// Vyvážení bez štěstí na otevření: každá dvojice národů, každá dvojice otevření, obě strany, zadané mapy a semínka.
// Měření: node tools/otevreni.mjs hraz,zebra 1,2 > out/otevreni_a.log   (54 partií na mapu a semínko, z obou míst; --bez-zvere vypne zvěř)
// Přerušené měření naváže: node tools/otevreni.mjs hraz,zebra 1 --dal out/a.jsonl >> out/a.jsonl
// Součet: node tools/otevreni.mjs --souhrn out/otevreni_*.log
import { existsSync, readFileSync } from 'node:fs';
import { play } from './match.mjs';

const DVOJICE = [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
  ],
  STYLY = ['vyrovnany', 'spech', 'hospodar'],
  JMENO = { hut: 'Molot', priliv: 'Benthos', chor: 'Pluton' };
const zver = !process.argv.includes('--bez-zvere'),
  arg = process.argv.slice(2).filter((q) => q !== '--bez-zvere'),
  volba = (jm) => (arg.includes(jm) ? arg.splice(arg.indexOf(jm), 2)[1] : null),
  dal = volba('--dal'),
  jen = volba('--dvojice'); // třeba hut-priliv,chor-hut

if (arg[0] === '--souhrn') {
  const P = arg
      .slice(1)
      .flatMap((f) => readFileSync(f, 'utf8').split('\n'))
      .filter((l) => l.startsWith('{'))
      .map((l) => JSON.parse(l)),
    podil = (l, f) => {
      const v = l.filter((p) => p.vitez === f).length,
        n = l.filter((p) => p.vitez).length;
      return `${v}/${n} ${n ? Math.round((100 * v) / n) : 0} %`;
    };
  for (const [a, b] of DVOJICE) {
    const l = P.filter((p) => p.a === a && p.b === b);
    console.log(
      `\n${JMENO[a]} proti ${JMENO[b]}: ${podil(l, a)}   (řádek = otevření ${JMENO[a]}, sloupec = ${JMENO[b]})`
    );
    console.log(''.padEnd(12) + STYLY.map((s) => s.padStart(14)).join(''));
    for (const s of STYLY)
      console.log(
        s.padEnd(12) +
          STYLY.map((q) =>
            podil(
              l.filter((p) => p.sa === s && p.sb === q),
              a
            ).padStart(14)
          ).join('')
      );
  }
  console.log('\nOtevření (výhry proti jinému otevření):');
  for (const f of ['hut', 'priliv', 'chor', null])
    console.log(
      (f ? JMENO[f] : 'všichni').padEnd(9),
      STYLY.map((s) => {
        let v = 0,
          n = 0;
        for (const p of P)
          for (const [r, x, y] of [
            [p.a, p.sa, p.sb],
            [p.b, p.sb, p.sa],
          ])
            if (x === s && y !== s && p.vitez && (!f || f === r)) {
              n++;
              if (p.vitez === r) v++;
            }
        return `${s} ${v}/${n} ${n ? Math.round((100 * v) / n) : 0} %`;
      }).join('   ')
    );
  const T = P.map((p) => p.t).sort((x, y) => x - y);
  console.log(
    `\nPartií ${P.length}, bez vítěze ${P.filter((p) => !p.vitez).length}, medián ${(T[T.length >> 1] / 60).toFixed(1)} min`
  );
} else {
  const [mapy = 'hraz', sem = '1'] = arg,
    // každá partie má vlastní semínko: soupeř podle něj losuje, jak brzy útočí, a se společným by se tahle náhoda opakovala všude
    semeno = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7),
    klic = (p) => [p.s, p.map, p.a, p.b, p.sa, p.sb, p.obr].join(),
    hotove = new Set(
      (dal && existsSync(dal) ? readFileSync(dal, 'utf8').split('\n') : [])
        .filter((l) => l.endsWith('}'))
        .map((l) => klic(JSON.parse(l)))
    );
  // mapy a dvojice se střídají nejrychleji, takže i přerušené měření má všechno zastoupené stejně
  for (const s of sem.split(',').map(Number))
    for (const sa of STYLY)
      for (const sb of STYLY)
        for (const obr of [0, 1])
          for (const map of mapy.split(','))
            for (const [a, b] of DVOJICE.filter((d) => !jen || jen.split(',').includes(d.join('-')))) {
              const k = klic({ s, map, a, b, sa, sb, obr });
              if (hotove.has(k)) continue;
              const { W } = play({
                fs: obr ? [b, a] : [a, b],
                style: obr ? [sb, sa] : [sa, sb],
                map,
                diff: [2, 2],
                seed: semeno(k),
                max: 40,
                mista: true,
                udalosti: true,
                zver,
              });
              const vitez = W.over ? W.players.find((p) => p.team === W.over.team).faction : null;
              console.log(JSON.stringify({ map, s, a, b, sa, sb, obr, vitez, t: Math.round(W.t) }));
            }
}
