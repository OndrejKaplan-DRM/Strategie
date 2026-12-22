// Snímek celé stránky: node tools/pageshot.mjs stránka.html výstup.png [šířka výška] ['<js před snímkem>']
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const [page_, out, w = '1100', h = '700', expr = ''] = process.argv.slice(2);
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--allow-file-access-from-files',
  ],
});
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = [];
p.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 700));
});
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').slice(0, 600)));
await p.goto(page_.startsWith('http') ? page_ : pathToFileURL(page_).href);
await p
  .waitForFunction(() => window.READY, null, { timeout: 120000 })
  .catch((e) => errs.push('NENABĚHLO ' + e.message.slice(0, 200)));
if (expr) {
  const r = await p.evaluate(expr).catch((e) => errs.push('CHYBA ' + e.message.slice(0, 800)));
  if (r !== undefined && typeof r !== 'number') console.log(JSON.stringify(r).slice(0, 3000));
}
await p.screenshot({ path: out, timeout: 180000 });
for (const e of [...new Set(errs)].slice(0, 12)) console.log(e);
await b.close();
