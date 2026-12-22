// Jeden soubor na flashku: node tools/offline.mjs → out/Svetlolom.html (stránka, program, grafika i zvuk uvnitř)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';

execFileSync('node', ['tools/pack.mjs'], { stdio: 'inherit' });
mkdirSync('out', { recursive: true });
const b64 = (f) => readFileSync(f).toString('base64'),
  parts = [],
  put = (o, k, v) => parts.push(`<script>${o}[${JSON.stringify(k)}]="${v}"</script>`);
for (const f of readdirSync('dist/audio').filter((n) => n.endsWith('.mp3'))) put('__ZVUK', f, b64(`dist/audio/${f}`));
for (const d of ['mod', 'zem', 'env', 'fx'])
  for (const f of readdirSync(`assets/${d}`)) put('__DATA', `${d}/${f}`, b64(`assets/${d}/${f}`));

const js = readFileSync('dist/app.js', 'utf8').replace(/<\/script/gi, '<\\/script'),
  tag = /<script[^>]*src="app\.js"[^>]*><\/script>/;
let h = readFileSync('dist/index.html', 'utf8');
if (!tag.test(h)) throw new Error('index.html nemá značku app.js');
h = h.replace(
  tag,
  () => `<script>window.__ZVUK={};window.__DATA={}</script>\n${parts.join('\n')}\n<script>${js}</script>`
);
if (!/^<!doctype/i.test(h.trim())) h = '<!DOCTYPE html>\n' + h;
writeFileSync('out/Svetlolom.html', h);
console.log('out/Svetlolom.html', (statSync('out/Svetlolom.html').size / 1048576).toFixed(1), 'MB');
