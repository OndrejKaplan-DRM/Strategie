// Načítání s podporou souběžného překladu shaderů (tak to má Chrome na Windows): rozšíření se podvrhne a každý program je „hotový“ až po chvíli.
import { launch } from '../tools/prohlizec.mjs';
import { pathToFileURL } from 'node:url';
const b = await launch(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
  errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => {
  if (['error', 'warning'].includes(m.type()) && !/GPU stall|Driver Message/.test(m.text()))
    errs.push(m.text().slice(0, 300));
});
await p.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype,
    ge = P.getExtension,
    gp = P.getProgramParameter,
    lp = P.linkProgram,
    gs = P.getSupportedExtensions,
    born = new WeakMap();
  window.DOTAZY = { cekal: 0, predcasne: 0, programu: 0, kde: [] };
  P.getSupportedExtensions = function () {
    return [...gs.call(this), 'KHR_parallel_shader_compile'];
  };
  P.getExtension = function (n) {
    return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : ge.call(this, n);
  };
  P.linkProgram = function (q) {
    DOTAZY.programu++;
    born.set(q, performance.now() + 200 + 150 * DOTAZY.programu);
    return lp.call(this, q);
  };
  P.getProgramParameter = function (q, k) {
    if (k === 0x91b1) {
      const r = performance.now() > born.get(q);
      if (!r) DOTAZY.cekal++;
      return r;
    }
    if (k === this.LINK_STATUS && performance.now() < born.get(q)) {
      DOTAZY.predcasne++;
      DOTAZY.kde.push(q);
    }
    return gp.call(this, q, k);
  };
});
const t0 = Date.now(),
  bar = [];
await p.goto(pathToFileURL(process.argv[2] || 'out/dev/index.html').href);
const it = setInterval(async () => {
  try {
    bar.push(await p.evaluate(() => document.querySelector('.load .bar i')?.style.width || ''));
  } catch {
    /* stránka se zavírá */
  }
}, 250);
await p.waitForFunction(() => window.READY, null, { timeout: 100000 });
clearInterval(it);
const q = await p.evaluate(() => {
  const P = app.E.r.info.programs;
  DOTAZY.kde = DOTAZY.kde.map((q) => {
    const n = P.find((x) => x.program === q);
    const gl = app.E.r.getContext(),
      [, f] = gl.getAttachedShaders(q);
    return (n ? n.type : '?') + ' … ' + gl.getShaderSource(f).replace(/\s+/g, ' ').slice(-230);
  });
  return window.DOTAZY;
});
const kde = q.kde;
delete q.kde;
console.log('načteno za', ((Date.now() - t0) / 1000).toFixed(1), 's', q, 'pruh:', [...new Set(bar)].join(' '));
await p.screenshot({ path: 'out/soubezne.png', timeout: 100000 });
const bad = errs.length || q.predcasne > 0 || !q.cekal;
if (errs.length) console.log(errs.slice(0, 5));
if (kde.length) console.log('bez čekání na překlad:\n  ' + kde.join('\n  '));
console.log(bad ? 'CHYBA' : 'v pořádku');
await b.close();
process.exit(bad ? 1 : 0);
