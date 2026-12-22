// Sestaví hru do dist/ (ostrá verze) nebo out/dev (--dev, nezmenšená, vystaví window.app): node tools/pack.mjs [--dev]
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';

const dev = process.argv.includes('--dev'),
  out = dev ? 'out/dev' : 'dist';
const newer = (a, b) => existsSync(a) && statSync(a).mtimeMs > statSync(b).mtimeMs;

mkdirSync(out, { recursive: true });
await build({
  entryPoints: ['src/main.js'],
  outfile: `${out}/app.js`,
  bundle: true,
  format: 'iife',
  minify: !dev,
  target: 'es2022',
  legalComments: 'none',
  logLevel: 'warning',
  define: { __DEV__: String(dev) },
  loader: { '.css': 'text', '.txt': 'text', '.json': 'json' },
});
cpSync('src/index.html', `${out}/index.html`);
cpSync('assets/audio', `${out}/audio`, { recursive: true, filter: (f) => !f.endsWith('.json') });

// Grafika: modely, povrchy, odrazy a oheň. Binární soubory jdou jako base64 v .txt, protože .bin leckterý hostitel nepodá.
for (const d of ['mod', 'zem', 'env', 'fx']) {
  const to = `${out}/g/${d}`,
    want = new Set();
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(`assets/${d}`)) {
    const bin = f.endsWith('.bin'),
      n = bin ? f.slice(0, -4) + '.txt' : f,
      src = `assets/${d}/${f}`;
    want.add(n);
    if (newer(`${to}/${n}`, src)) continue;
    if (bin) writeFileSync(`${to}/${n}`, readFileSync(src).toString('base64'));
    else cpSync(src, `${to}/${n}`);
  }
  for (const f of readdirSync(to)) if (!want.has(f)) rmSync(`${to}/${f}`);
}
console.log(out, 'app.js', (statSync(`${out}/app.js`).size / 1024).toFixed(0), 'kB');
