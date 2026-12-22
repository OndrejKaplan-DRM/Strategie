// Snímky z ladicích stránek: node tools/shot.mjs stránka.html výstup.png '<js výraz vracející dataURL nebo pole>' [šířka výška]
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [page_, out, expr, w = '1100', h = '700'] = process.argv.slice(2);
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
  if (m.type() === 'error' || m.type() === 'warning' || process.env.LOG) errs.push(m.text().slice(0, 900));
});
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').slice(0, 500)));
await p.goto(pathToFileURL(page_).href);
try {
  await p.waitForFunction(() => window.READY, null, { timeout: 90000 });
  const r = await p.evaluate(expr);
  const l = Array.isArray(r) ? r : [r];
  l.forEach((d, i) => {
    if (typeof d === 'string' && d.startsWith('data:'))
      writeFileSync(l.length > 1 ? out.replace('.png', `_${i}.png`) : out, Buffer.from(d.split(',')[1], 'base64'));
    else console.log(JSON.stringify(d));
  });
} catch (e) {
  errs.push('CHYBA ' + e.message.slice(0, 600));
}
for (const e of [...new Set(errs)].slice(0, 12)) console.log(e);
await b.close();
