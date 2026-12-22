// Registr ovládání: žádná klávesa nemá dva významy, každá akce opravdu existuje a je v nápovědě.
import { KLAVESY, NAPOVEDA, SLOT, akceKlavesy } from '../src/ui/ovladani.js';
import { InputKlavesy } from '../src/ui/input_klavesy.js';
import { readFileSync } from 'node:fs';

const chyby = [],
  ok = (v, t) => v || chyby.push(t),
  vsude = [...SLOT, ...KLAVESY.flatMap((q) => q.kody)],
  vstup = readFileSync('src/ui/input.js', 'utf8');
ok(new Set(vsude).size === vsude.length, `dvojí význam: ${vsude.filter((k, i) => vsude.indexOf(k) !== i)}`);
ok(
  new Set(KLAVESY.map((q) => q.akce)).size === KLAVESY.length,
  'dvě položky registru mají stejnou akci, patří do jedné'
);
for (const q of KLAVESY) {
  const metoda = q.akce in InputKlavesy || new RegExp(`^  ${q.akce}\\(`, 'm').test(vstup);
  ok(q.jinde || q.akce === 'technika' || metoda, `akce ${q.akce} (${q.jmeno}) nemá metodu`);
  ok(q.popis && NAPOVEDA.some(([j, p]) => j === q.jmeno && p === q.popis), `${q.jmeno} chybí v nápovědě`);
  ok(
    q.kody.every((k) => akceKlavesy(k) === q.akce),
    `${q.jmeno} se nedá najít podle kódu`
  );
}
for (const c of chyby) console.log('CHYBA', c);
console.log(`klávesy: ${vsude.length} kódů, ${KLAVESY.length} akcí, chyb ${chyby.length}`);
process.exit(chyby.length ? 1 : 0);
