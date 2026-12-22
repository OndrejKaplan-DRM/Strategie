import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('out', { recursive: true });
const n = process.argv[2];
await build({
  entryPoints: [`tools/dev/${n}.js`],
  outfile: `out/${n}.js`,
  bundle: true,
  format: 'iife',
  logLevel: 'warning',
  define: { __DEV__: 'true' },
  loader: { '.css': 'text' },
});
writeFileSync(`out/${n}.html`, `<!doctype html><meta charset=utf-8><body><script src="${n}.js"></script>`);
