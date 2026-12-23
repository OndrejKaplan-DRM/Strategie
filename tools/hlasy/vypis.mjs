// Všechny repliky hry pro namlouvání: node tools/hlasy/vypis.mjs → JSON; stejný seznam čte i kontrola zvuků.
// Zdroj pravdy je src/data/hlasy.js; klíče jsou stejné jako v tabulce zvuků (typ_druhN, por_národ_id, id dialogu).
import { HLASKY, TAZENI, PORADCI } from '../../src/data/hlasy.js';
import { UNITS } from '../../src/data/units.js';
import { MISSIONS } from '../../src/game/missions.js';

export function repliky() {
  const out = [];
  for (const [typ, L] of Object.entries(HLASKY))
    for (const [druh, radky] of Object.entries(L))
      radky.forEach((s, n) => {
        const [text, cesky] = s.split('|');
        out.push({ id: `${typ}_${druh}${n}`, narod: UNITS[typ].f, role: typ, druh, text, cesky: cesky || null });
      });
  for (const [narod, P] of Object.entries(PORADCI))
    for (const [id, text] of Object.entries(P.l))
      out.push({ id: `por_${narod}_${id}`, narod, role: `por_${narod}`, druh: id, text });
  for (const [id, [role, text]] of Object.entries(TAZENI)) out.push({ id, narod: 'tazeni', role, druh: id, text });
  MISSIONS.forEach((m, i) =>
    m.brief.forEach((text, n) =>
      out.push({ id: `m${i + 1}z${n}`, narod: 'tazeni', role: 'vypravec', druh: 'zadani', text })
    )
  );
  return out;
}
/** Ve kterém zvukovém souboru replika leží. */
export const soubor = (r, cesky) =>
  r.narod === 'tazeni' ? `hlas_${r.id.slice(0, 2)}` : `hlas_${r.narod}${cesky ? '_cs' : ''}`;

if (process.argv[1].endsWith('vypis.mjs')) process.stdout.write(JSON.stringify(repliky(), null, 1) + '\n');
