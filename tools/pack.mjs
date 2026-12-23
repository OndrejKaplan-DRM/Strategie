// Sestaví hru do dist/ (ostrá verze) nebo out/dev (--dev, nezmenšená, vystaví window.app): node tools/pack.mjs [--dev]
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';

const dev = process.argv.includes('--dev'),
  out = dev ? 'out/dev' : 'dist';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const commit = () => {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'bez gitu';
  }
};
const stamp = `${new Date().toISOString().slice(0, 10)} ${commit()}`;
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
  define: { __DEV__: String(dev), __VERSION__: JSON.stringify(version), __BUILD__: JSON.stringify(stamp) },
  loader: { '.css': 'text', '.txt': 'text', '.json': 'json' },
});
cpSync('src/index.html', `${out}/index.html`);
cpSync('assets/audio', `${out}/audio`, { recursive: true, filter: (f) => !f.endsWith('.json') });

// Grafika: modely, povrchy, odrazy a oheň. Binární soubory jdou jako base64 v .txt, protože .bin leckterý hostitel nepodá.
for (const d of ['mod', 'mod_puvodni', 'zem', 'env', 'fx']) {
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
// Otisky všech souborů: podle nich jde ověřit, že artefakt nebo stažená složka je opravdu tohle sestavení.
if (!dev) {
  const sha256 = {};
  for (const f of readdirSync(out, { recursive: true }).map(String).sort()) {
    if (f === 'BUILD.json' || !statSync(`${out}/${f}`).isFile()) continue;
    sha256[f.replaceAll('\\', '/')] = createHash('sha256')
      .update(readFileSync(`${out}/${f}`))
      .digest('hex');
  }
  writeFileSync(
    `${out}/BUILD.json`,
    JSON.stringify({ name: 'Dinferno', version, build: stamp, sha256 }, null, 1) + '\n'
  );
}
console.log(out, 'app.js', (statSync(`${out}/app.js`).size / 1024).toFixed(0), 'kB');
