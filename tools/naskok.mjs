// Rychlé měření partií: neodehrává je do konce, v jedenácté minutě porovná, co kdo má (vojsko, dělníci, stavby, zásoby). Výsledek je
// spojitý, takže k rozhodnutí stačí třikrát míň partií než u výher; pozdní hru ale nevidí, na tu jsou celé partie (otevreni.mjs).
// node tools/naskok.mjs hraz,zebra 1 [--uprav '{"hut.vytez":1.1}'] [--dvojice hut-priliv] [--do 660] >> out/n.jsonl
// node tools/naskok.mjs --souhrn out/n.jsonl …
import { readFileSync } from 'node:fs';
import { play } from './match.mjs';
import { uprav } from './uprava.mjs';

const DVOJICE = [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
  ],
  STYLY = ['vyrovnany', 'spech', 'hospodar'],
  JMENO = { hut: 'Molot', priliv: 'Benthos', chor: 'Pluton' },
  arg = process.argv.slice(2),
  volba = (jm) => (arg.includes(jm) ? arg.splice(arg.indexOf(jm), 2)[1] : null);

/** Kolik co hráč má: jednotky celou cenou, stavby půlkou, zásoby celé. */
export function majetek(W, p) {
  let v = p.J + p.R + 60;
  for (const e of W.units) if (!e.dead && e.owner === p.id && !e.zv) v += e.def.cost[0] + e.def.cost[1];
  for (const e of W.uvnitr) if (e.owner === p.id) v += e.def.cost[0] + e.def.cost[1];
  for (const b of W.builds) if (!b.dead && b.owner === p.id) v += 0.5 * (b.def.cost[0] + b.def.cost[1]);
  return v;
}

if (arg[0] === '--souhrn') {
  for (const f of arg.slice(1)) {
    const P = readFileSync(f, 'utf8')
      .split('\n')
      .filter((l) => l.endsWith('}'))
      .map((l) => JSON.parse(l));
    console.log(
      f.split('/').pop().padEnd(16),
      DVOJICE.map(([a, b]) => {
        const l = P.filter((p) => p.a === a && p.b === b).map((p) => p.n);
        if (!l.length) return '';
        // střední hodnota zprůměrovaná přes dvojice otevření, aby neúplné měření nic nezkreslilo
        const S = new Map();
        for (const p of P) if (p.a === a && p.b === b) S.set(p.sa + p.sb, [...(S.get(p.sa + p.sb) || []), p.n]);
        const m = [...S.values()].map((q) => q.reduce((x, y) => x + y, 0) / q.length).reduce((x, y) => x + y, 0) / S.size,
          s = Math.sqrt(l.reduce((q, x) => q + (x - m) ** 2, 0) / l.length / l.length);
        return `${JMENO[a]}–${JMENO[b]} ${m >= 0 ? '+' : '−'}${Math.abs(m).toFixed(2)} ±${(1.96 * s).toFixed(2)} (${l.length})`;
      }).join('   ')
    );
  }
} else {
  const jen = volba('--dvojice'),
    konec = +(volba('--do') || 660),
    zmeny = uprav(); // přečte --uprav a přepíše čísla v datech hry
  if (arg.includes('--uprav')) volba('--uprav');
  const [mapy = 'hraz', sem = '1'] = arg,
    semeno = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7);
  void zmeny;
  for (const s of sem.split(',').map(Number))
    for (const sa of STYLY)
      for (const sb of STYLY)
        for (const obr of [0, 1])
          for (const map of mapy.split(','))
            for (const [a, b] of DVOJICE.filter((d) => !jen || jen.split(',').includes(d.join('-')))) {
              const { W } = play({
                fs: obr ? [b, a] : [a, b],
                style: obr ? [sb, sa] : [sa, sb],
                map,
                diff: [2, 2],
                seed: semeno([s, map, a, b, sa, sb, obr].join()),
                max: konec / 60,
                mista: true,
                udalosti: true,
                zver: true,
              });
              const A = W.players.find((p) => p.faction === a),
                B = W.players.find((p) => p.faction === b),
                n = Math.max(-1.6, Math.min(1.6, Math.log(majetek(W, A) / majetek(W, B))));
              console.log(JSON.stringify({ map, s, a, b, sa, sb, obr, n: +n.toFixed(3), t: Math.round(W.t) }));
            }
}
