// Zkoušky ve skutečné stránce jedna po druhé: node tools/zkousky.mjs [jméno…] [--bez-sestaveni]
// Běží nad kopií vývojového sestavení i scénářů v out/zkousky, takže během nich jde dál upravovat zdrojáky i zkoušky. Výpisy: out/zkousky.log
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SADA = [
  // jméno, šířka, výška, proměnné prostředí
  ['ovladani', 1536, 864],
  ['klik', 1536, 864],
  ['pruchod', 1536, 864],
  ['zaznam', 1536, 864],
  ['zaznam_mise', 1536, 864],
  ['ukladani', 1536, 864],
  ['vlastni', 1536, 864],
  ['divak', 1536, 864],
  ['vykon_ui', 1536, 864],
  ['technika', 1536, 864],
  ['hodnosti', 1536, 864],
  ['zvuk', 1280, 720],
  ['hlasy', 1280, 720],
  ['preklad', 1536, 864],
  ['velikosti', 1536, 864],
  ['velikosti', 390, 844, { TOUCH: '1', DPR: '2' }],
  ['stavba', 1536, 864],
  ['bunkr', 1536, 864],
  ['transport', 1536, 864],
  ['transport', 1180, 820, { TOUCH: '1' }],
  ['radar', 1536, 864],
  ['ztraty', 1536, 864],
  ['dotyk', 1180, 820, { TOUCH: '1' }],
  ['telefon', 390, 844, { TOUCH: '1', DPR: '2' }],
  ['telefon', 844, 390, { TOUCH: '1', DPR: '2' }],
  ['uroven', 1536, 864],
  ['uroven', 390, 844, { TOUCH: '1', DPR: '2' }],
  ['uroven', 844, 390, { TOUCH: '1', DPR: '2' }],
  ['urovne_dal', 1536, 864],
  ['urovne_dal', 390, 844, { TOUCH: '1', DPR: '2' }],
  ['cyklus', 1280, 720],
];
const args = process.argv.slice(2),
  jen = args.filter((a) => !a.startsWith('--')),
  LOG = 'out/zkousky.log',
  OUT = 'out/zkousky',
  SCEN = 'out/scen'; // stejně hluboko jako test/scen, aby scénářům platily cesty k datům hry
const run = (cmd, a, env = {}) =>
  spawnSync(cmd, a, { env: { ...process.env, ...env }, encoding: 'utf8', timeout: 1.8e6 });

if (!args.includes('--bez-sestaveni')) {
  const b = run('node', ['tools/pack.mjs', '--dev']);
  if (b.status) {
    console.log(b.stdout + b.stderr);
    process.exit(1);
  }
  rmSync(OUT, { recursive: true, force: true });
  cpSync('out/dev', OUT, { recursive: true });
  rmSync(SCEN, { recursive: true, force: true });
  cpSync('test/scen', SCEN, { recursive: true });
}
writeFileSync(LOG, '');
let bad = 0;
for (const [name, w, h, env] of SADA) {
  if (jen.length && !jen.includes(name)) continue;
  const t0 = Date.now(),
    r = run('node', ['tools/play.mjs', `${SCEN}/${name}.mjs`, w, h], {
      URL: pathToFileURL(`${OUT}/index.html`).href,
      ...env,
    }),
    out = (r.stdout || '') + (r.stderr || ''),
    fail = out.split('\n').filter((l) => /^\s*(CHYBA|✗|!)/.test(l)),
    ok = r.status === 0 && !fail.length;
  appendFileSync(LOG, `\n== ${name}\n${out}`);
  if (!ok) bad++;
  console.log(
    `${ok ? '✓' : '✗'} ${name.padEnd(10)} ${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${out.split('\n').filter((l) => /^\s*(ok|✓)/.test(l)).length} kontrol`
  );
  for (const l of fail.slice(0, 5)) console.log('    ' + l.trim().slice(0, 200));
}
console.log(bad ? `NEPROŠLO: ${bad}` : 'Všechny zkoušky prošly.');
process.exit(bad ? 1 : 0);
