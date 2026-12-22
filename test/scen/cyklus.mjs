// Úklid po partii: opakovaný cyklus nabídka → bitva → nabídka nesmí hromadit paměť grafiky ani posluchače. N=počet kol
export default async (p, T) => {
  const N = +(process.env.N || 5),
    ok = (n, v, x = '') => T.log(v ? '  ok ' : '  CHYBA ', n, x);
  await T.js(() => {
    // počítání posluchačů na okně a dokumentu
    window.POSL = 0;
    for (const o of [window, document]) {
      const a = o.addEventListener.bind(o),
        r = o.removeEventListener.bind(o);
      o.addEventListener = (...q) => (window.POSL++, a(...q));
      o.removeEventListener = (...q) => (window.POSL--, r(...q));
    }
  });
  const rows = [];
  for (let i = 0; i < N; i++) {
    await T.start({ fs: ['hut', 'priliv'], map: 'hraz', seed: 5 });
    await T.sim(90);
    await T.js(() => {
      app.hold = true;
      for (let k = 0; k < 3; k++) app.session.frame(0.05);
      app.hold = false;
    });
    await T.js(() => app.toMenu());
    await p.waitForFunction(() => app.state === 'menu' && !app.hold, null, { timeout: 120000 });
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.detach();
    rows.push(
      await T.js(() => {
        const m = app.E.r.info.memory;
        return {
          geo: m.geometries,
          tex: m.textures,
          posl: window.POSL,
          uzly: document.querySelectorAll('*').length,
          mb: Math.round(performance.memory.usedJSHeapSize / 1048576),
        };
      })
    );
    T.log('kolo', i + 1, rows.at(-1));
  }
  const a = rows[1],
    z = rows.at(-1),
    rust = (k) => +(((z[k] - a[k]) / Math.max(1, a[k])) * 100).toFixed(1);
  ok('geometrie nerostou', z.geo <= a.geo, `${a.geo} → ${z.geo}`);
  ok('textury nerostou', z.tex <= a.tex, `${a.tex} → ${z.tex}`);
  ok('posluchači nerostou', z.posl <= a.posl, `${a.posl} → ${z.posl}`);
  ok('prvky stránky nerostou', z.uzly <= a.uzly + 3, `${a.uzly} → ${z.uzly}`);
  ok('paměť skriptu roste nejvýš o desetinu', rust('mb') <= 10, `${a.mb} → ${z.mb} MB (${rust('mb')} %)`);
};
