// Kontrola zvuků bez prohlížeče: každé jméno, které hra volá, musí být v tabulce, a naopak se nic nevozí zbytečně.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const T = JSON.parse(readFileSync('assets/audio/tabulka.json', 'utf8')),
  kod = (d) =>
    readdirSync(d).flatMap((f) => {
      const p = join(d, f);
      return statSync(p).isDirectory() ? kod(p) : p.endsWith('.js') ? [readFileSync(p, 'utf8')] : [];
    }),
  src = kod('src').join('\n'),
  vola = new Set(),
  bad = [];
for (const m of src.matchAll(/\b(?:snd|A\.at)\(\s*([^;]*?),\s*[a-zA-Z]/g))
  for (const s of m[1].matchAll(/'([a-z_0-9]+)'/g)) {
    if (s[1].endsWith('_')) for (const f of ['hut', 'priliv', 'chor']) vola.add(s[1] + f);
    else vola.add(s[1]);
  }
const uvnitr = readFileSync('src/audio/audio.js', 'utf8');
for (const [t, r] of [
  [src, /(?:audio\??|\bA\??|\ba)\.ui\(([^)]*)\)/g],
  [uvnitr, /this\.ui\(([^)]*)\)/g],
])
  for (const m of t.matchAll(r)) for (const s of m[1].matchAll(/'([a-z_0-9]+)'/g)) vola.add('ui_' + s[1]);
for (const n of ['hut', 'priliv', 'chor', 'vypadek']) vola.delete(n);
vola.delete('ui_vypadek_');
const zna = new Set(Object.keys(T.zvuky));
for (const n of vola) if (!zna.has(n)) bad.push(`hra volá ${n}, v tabulce není`);
// jména volaná jinak než přímo
const jinak = /^(dal_|amb_|.*_dal$|servo|rev_male|cink|cvak|bublina|zasad|zaloz|polozit)/;
for (const n of zna)
  if (!vola.has(n) && !jinak.test(n) && !src.includes(`'${n}'`)) bad.push(`${n} v tabulce je, ale hra ho nevolá`);
for (const n of Object.keys(T.smycky)) if (!src.includes(`'${n}'`)) bad.push(`smyčku ${n} hra nepouští`);
for (const n of Object.keys(T.hudba)) if (!existsSync(`assets/audio/hudba_${n}.mp3`)) bad.push(`chybí skladba ${n}`);
console.log(
  `zvuky: ${zna.size} jmen, ${Object.values(T.zvuky).flat().length} úseků, hra volá ${vola.size}, chyb ${bad.length}`
);
for (const b of bad) console.log('✗', b);
process.exit(bad.length ? 1 : 0);
