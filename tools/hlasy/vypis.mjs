// Vypíše všechny repliky hry jako JSON pro namlouvání: node tools/hlasy/vypis.mjs
// Zdroj pravdy je src/data/hlasy.js; klíče jsou stejné jako v tabulce zvuků (typ_druhN, por_národ_id, id dialogu).
import { HLASKY, TAZENI, PORADCI } from '../../src/data/hlasy.js';
import { UNITS } from '../../src/data/units.js';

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
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
