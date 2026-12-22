// Hlídá, že deník drží krok s prací: když se zdrojáky mění a poslední záznam je starší než 90 minut, zkouška spadne.
// Audit počítá záznamy, ne mezery mezi nimi; 22. 12. 2026 tak deník mlčel přes čtyři hodiny a nikdo si toho nevšiml.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const MEZ = 90, // minut práce bez záznamu
  HLIDANE = ['src', 'test', 'tools', 'blender', 'desktop'];
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim(),
  radky = (t) => t.split('\n').filter(Boolean);

let zmena = 0;
try {
  zmena = +git('log', '-1', '--format=%ct', '--', ...HLIDANE) * 1000;
  // k tomu rozdělané soubory, které ještě nejsou v gitu
  for (const f of radky(git('ls-files', '-m', '-o', '--exclude-standard', '--', ...HLIDANE)))
    try {
      zmena = Math.max(zmena, statSync(f).mtimeMs);
    } catch {
      /* smazaný soubor */
    }
} catch {
  console.log('deník: bez gitu se nedá porovnat, přeskakuji');
  process.exit(0);
}
const zapis = Math.max(...radky(readFileSync('.std/journal.jsonl', 'utf8')).map((l) => Date.parse(JSON.parse(l).t))),
  mezera = Math.round((zmena - zapis) / 6e4);
if (mezera > MEZ) {
  console.log(`deník mlčí ${mezera} minut, a kód se mezitím měnil. Zapiš, co se stalo: std log exp|dec|bug|win …`);
  process.exit(1);
}
console.log(`deník drží krok (poslední záznam ${Math.max(0, mezera)} min před poslední změnou)`);
