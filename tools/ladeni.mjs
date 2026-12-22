// Vyvažování: kdo ve svém složení prohrává se vším, dostane přidáno, kdo vyhrává se vším, ubráno. Klíčová jednotka složení
// se násobí (poškození i výdrž), dokud průměry složení neleží u nuly. node tools/ladeni.mjs [kol] [--rychle] [--json soubor]
import { writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { SLOZENI, bitva, cenaHry } from './vojska.mjs';

const KLIC = {
    hut: { pěchota: 'nytar', obrněnci: 'beran', dělostřelba: 'houfnice', obři: 'vyhen', vzduch: 'vzducholod' },
    priliv: { roj: 'hejno', krunýře: 'zelva', výstřely: 'pistolnice', obři: 'leviatan', vzduch: 'manta' },
    chor: { úder: 'tenor', paprsky: 'sopran', pulsary: 'kanon', obři: 'requiem', vzduch: 'flazolet' },
  },
  F = ['hut', 'priliv', 'chor'],
  arg = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  KOL = +(arg[0] || 6),
  R = process.argv.includes('--rychle'),
  J = process.argv.indexOf('--json'),
  zaklad = structuredClone(
    Object.fromEntries(
      Object.entries(UNITS).map(([k, u]) => [k, { hp: u.hp, lesk: u.lesk, dmg: u.w?.dmg, bonus: u.w?.bonus }])
    )
  ),
  s = {}; // logaritmus násobku síly
const nastav = () => {
  for (const k in s) {
    const u = UNITS[k],
      z = zaklad[k],
      m = Math.exp(s[k] / 2);
    u.hp = z.hp * m;
    if (z.lesk) u.lesk = z.lesk * m;
    if (u.w) {
      u.w.dmg = z.dmg * m;
      if (z.bonus) u.w.bonus = Object.fromEntries(Object.entries(z.bonus).map(([a, b]) => [a, b * m]));
    }
  }
};
for (let kolo = 0; kolo <= KOL; kolo++) {
  nastav();
  const m = {},
    n = {},
    ceny = {},
    poT = [0, 0, 0].map(() => ({ hut: 0, priliv: 0, chor: 0 }));
  let c = 0;
  for (const [f, g] of [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
  ]) {
    const M = Object.entries(SLOZENI[f]).map(([ki, a]) =>
      Object.entries(SLOZENI[g]).map(([kj, b]) => {
        let v = 0,
          q = 0;
        for (const tech of R ? [0, 2] : [0, 1, 2])
          for (const faze of R ? [0.15] : [0.1, 0.6]) {
            const w =
              (q + c) % 2
                ? -bitva(g, b, f, a, { tech, faze, sem: 3 + c })
                : bitva(f, a, g, b, { tech, faze, sem: 3 + c });
            v += w;
            poT[tech][f] += w;
            poT[tech][g] -= w;
            q++;
            c++;
          }
        v /= q;
        m[f + ki] = (m[f + ki] || 0) + v;
        n[f + ki] = (n[f + ki] || 0) + 1;
        m[g + kj] = (m[g + kj] || 0) - v;
        n[g + kj] = (n[g + kj] || 0) + 1;
        return v;
      })
    );
    ceny[f + '-' + g] = cenaHry(M);
  }
  for (const k in m) m[k] /= n[k];
  console.log(
    `kolo ${kolo} cena her ${Object.entries(ceny)
      .map(([k, v]) => k + ' ' + v.v.toFixed(2))
      .join(
        ', '
      )} | národ podle výzkumu ${F.map((f) => f + ' ' + poT.map((p) => ((p[f] / c) * 3).toFixed(2)).join('/')).join(', ')}`
  );
  console.log(
    '  průměr složení ' +
      F.map((f) =>
        Object.keys(SLOZENI[f])
          .map((k) => `${k} ${m[f + k].toFixed(2)}`)
          .join(' ')
      ).join(' | ')
  );
  if (kolo === KOL) break;
  const eta = 0.55 * (kolo > KOL * 0.6 ? 0.55 : 1);
  for (const f of F)
    for (const k in KLIC[f]) {
      const u = KLIC[f][k];
      s[u] = Math.max(-0.7, Math.min(0.9, (s[u] || 0) - eta * m[f + k]));
    }
  console.log(
    '  násobky síly ' +
      Object.entries(s)
        .map(([k, v]) => `${k} ${Math.exp(v).toFixed(2)}`)
        .join(' ')
  );
  if (J > 0) writeFileSync(process.argv[J + 1], JSON.stringify(s));
}
