// Ovládá hru ve skutečné stránce: node tools/play.mjs scénář.mjs [šířka výška]; scénář exportuje async (p, T) => {}
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const [scen, w = '1536', h = '864'] = process.argv.slice(2),
  url = process.env.URL || pathToFileURL('out/dev/index.html').href;
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--allow-file-access-from-files',
    '--autoplay-policy=no-user-gesture-required',
    '--mute-audio',
  ],
});
const cx = await b.newContext({
    viewport: { width: +w, height: +h },
    deviceScaleFactor: +(process.env.DPR || 1),
    ...(process.env.TOUCH ? { hasTouch: true, isMobile: true } : {}),
  }),
  p = await cx.newPage(),
  errs = [];
p.on('console', (m) => {
  const t = m.text();
  if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver Message/.test(t))
    errs.push(t.slice(0, 600));
});
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').slice(0, 700)));
const T = {
  errs,
  wait: (ms) => p.waitForTimeout(ms),
  js: (f, a) => p.evaluate(f, a),
  log: (...a) => console.log(...a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))),
  /** Snímek celé stránky se zastavenou smyčkou. */
  shot: async (n) => {
    await p.evaluate(() => {
      app.hold = true;
    });
    await p.waitForTimeout(60);
    await p.screenshot({ path: `out/${n}.png`, timeout: 180000 });
    await p.evaluate(() => {
      app.hold = false;
      app.last = performance.now();
    });
  },
  /** Spustí partii a počká, až běží. */
  start: async (o = {}) => {
    await p.evaluate((o) => {
      app.begin({
        map: o.map || 'hraz',
        light: o.light,
        seed: o.seed || 5,
        watch: o.watch,
        title: 'Zkouška',
        players:
          o.players ||
          (o.fs || ['hut', 'hut']).map((f, i) => ({
            faction: f,
            color: i,
            team: i,
            start: i,
            human: i === 0 && !o.watch,
            name: i ? 'Soupeř ' + i : 'Ty',
            diff: o.d ?? 1,
            noAI: o.noAI,
          })),
      });
    }, o);
    await p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.hold && !app.busy, null, {
      timeout: 120000,
    });
    await p.waitForTimeout(500);
  },
  /** Rychlý běh simulace bez kreslení. */
  sim: (s) =>
    p.evaluate((s) => {
      const S = app.session,
        n = Math.round(s * 20);
      for (let i = 0; i < n; i++) {
        S.W.step();
        S.drain();
        S.W.events.length = 0;
      }
      S.evq.length = 0;
      return S.W.t;
    }, s),
};
await p.goto(url);
await p
  .waitForFunction(() => window.READY, null, { timeout: 150000 })
  .catch((e) => errs.push('NENABĚHLO ' + e.message.slice(0, 200)));
if (!process.env.VOLNE)
  await p.evaluate(() => {
    if (window.app?.quality) app.quality.lock = true;
  }); // snímky mají být ostré i při softwarovém kreslení
try {
  const m = await import(pathToFileURL(scen).href);
  await m.default(p, T);
} catch (e) {
  errs.push('SCÉNÁŘ ' + e.message.slice(0, 900));
}
for (const e of [...new Set(errs)].slice(0, 14)) console.log('!', e);
console.log('chyb:', errs.length);
await b.close();
process.exit(errs.length ? 1 : 0);
