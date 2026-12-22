// Sestavení: node tools/build.mjs [vstup výstup] | --dev
import { build } from 'esbuild';
const [i, o] = process.argv.slice(2).filter((a) => !a.startsWith('-'));
await build({
  entryPoints: [i],
  outfile: o,
  bundle: true,
  format: 'iife',
  minify: !process.argv.includes('--dev'),
  target: 'es2022',
  legalComments: 'none',
  define: { __DEV__: process.argv.includes('--dev') ? 'true' : 'false' },
  logLevel: 'warning',
  loader: { '.css': 'text', '.txt': 'text' },
});
