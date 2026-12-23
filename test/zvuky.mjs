// Kontrola zvuků bez prohlížeče: každé jméno, které hra volá, musí být v tabulce, a naopak se nic nevozí zbytečně.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { repliky, soubor } from '../tools/hlasy/vypis.mjs';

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
// Hlasy: každá replika má nahrávku rozumné délky, nahrávka říká totéž co text a žádná nepřebývá po smazaném textu.
const zni = JSON.parse(readFileSync('zvuky/hlasy/namluveno.json', 'utf8'));
let hlasu = 0;
const zbyva = new Set(
  Object.entries(T)
    .filter(([f]) => f.startsWith('hlas_'))
    .flatMap(([f, t]) => Object.keys(t).map((k) => `${f}/${k}`))
);
for (const r of repliky())
  for (const cs of r.cesky ? [false, true] : [false]) {
    const f = soubor(r, cs),
      u = T[f]?.[r.id],
      text = cs ? r.cesky : r.text;
    zbyva.delete(`${f}/${r.id}`);
    if (!u) bad.push(`${f}: chybí hlas ${r.id} „${text}“`);
    else if (u[1] < 0.3 || u[1] > 2.4 + text.length * 0.13) bad.push(`${f}/${r.id} má ${u[1]} s na „${text}“`);
    else if (zni[r.id + (cs ? '_cs' : '')] !== text)
      bad.push(`${f}/${r.id}: text je „${text}“, nahrávka říká „${zni[r.id + (cs ? '_cs' : '')]}“`);
    else hlasu++;
  }
for (const k of zbyva) bad.push(`${k}: nahrávka bez textu`);
for (const f of Object.keys(T).filter((q) => q.startsWith('hlas_')))
  if (!existsSync(`assets/audio/${f}.mp3`)) bad.push(`chybí soubor ${f}.mp3`);
console.log(
  `zvuky: ${zna.size} jmen, ${Object.values(T.zvuky).flat().length} úseků, hra volá ${vola.size}, hlasů ${hlasu}, chyb ${bad.length}`
);
for (const b of bad) console.log('✗', b);
process.exit(bad.length ? 1 : 0);
