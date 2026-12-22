// Uložená partie se po načtení odehraje přesně stejně; totéž záznam.
export default async (p, T) => {
  const ok = (n, v, x = '') => {
    T.log((v ? '  ok  ' : 'CHYBA ') + n, x);
    if (!v) T.errs.push('neprošlo: ' + n);
  };
  const h = () =>
    T.js(() => {
      const W = app.session.W;
      let s = W.tick + '|';
      for (const u of W.units) s += u.id + ':' + u.x.toFixed(5) + ',' + u.z.toFixed(5) + ',' + u.hp.toFixed(3) + ';';
      return s + W.players.map((p) => p.J.toFixed(3) + '/' + p.R.toFixed(3)).join();
    });
  for (const fs of [
    ['priliv', 'hut'],
    ['chor', 'priliv'],
  ]) {
    await T.start({ fs, d: 2, seed: 77 });
    await T.js(() => {
      app.quality.tick = () => 0;
      app.hold = true;
      const S = app.session,
        W = S.W;
      let k = 1;
      const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 20 * 420; i++) {
        if (i % 40 === 0) {
          const hq = W.builds.find((b) => b.owner === 0 && b.def.hq);
          if (hq) S.cmdIds([hq.id], { t: 'train', type: S.p.F.worker });
        }
        if (i % 200 === 60) {
          const w = W.units.find((u) => u.owner === 0 && u.def.worker),
            hq = W.builds.find((b) => b.owner === 0 && b.def.hq);
          const t = S.p.supMax - S.p.supUsed < 4 ? S.p.F.supply : S.p.F.basic;
          if (w && hq)
            for (let q = 0; q < 14; q++)
              if (
                S.cmdIds([w.id], {
                  t: 'build',
                  type: t,
                  cx: Math.round(hq.x + (rnd() - 0.5) * 20),
                  cz: Math.round(hq.z + (rnd() - 0.5) * 20),
                })
              )
                break;
        }
        if (i % 90 === 10)
          for (const b of W.builds)
            if (b.owner === 0 && b.type === S.p.F.basic && b.ready)
              S.cmdIds([b.id], { t: 'train', type: b.def.train[0] });
        if (i % 900 === 899) {
          const a = W.units.filter((u) => u.owner === 0 && !u.def.worker).map((u) => u.id);
          if (a.length) S.cmdIds(a, { t: 'amove', x: W.map.starts[1].x, z: W.map.starts[1].z });
        }
        W.step();
        W.events.length = 0;
        S.evq.length = 0;
      }
    });
    const a = await h(),
      n = await T.js(async () => ({
        log: app.session.log.length,
        u: app.session.W.units.length,
        b: app.session.W.builds.length,
        t: app.session.W.t,
        id: await app.poz.uloz('pozice', 'Zkouška'),
        kb: Math.round(JSON.stringify(app.session.log).length / 1024),
      }));
    T.log(fs.join('/'), n);
    await T.js(() => {
      app.hold = false;
      return app.poz.nahraj(app.poz.seznam()[0]);
    });
    await p.waitForFunction(
      () => !app.busy && app.session?.opened && app.session.log.length && !app.hold && app.state === 'game',
      null,
      { timeout: 170000 }
    );
    await T.js(() => {
      app.session.paused = true;
    });
    const n2 = await T.js(() => app.session.W.tick);
    ok('načteno do stejného kroku (tolerance pár snímků)', Math.abs(n2 - Number(a.split('|')[0])) < 40, [
      n2,
      a.split('|')[0],
    ]);
    const b = await T.js(async (to) => {
      const { Session } = { Session: app.session.constructor };
      const s = app.poz.seznam().find((q) => q.typ === 'pozice');
      const S = new Session(app, { ...s.cfg }, { log: (await app.poz.u.nacti(s.id)).log, to: s.tick });
      const t0 = performance.now();
      await S.forward(s.tick);
      const W = S.W;
      let h = W.tick + '|';
      for (const u of W.units) h += u.id + ':' + u.x.toFixed(5) + ',' + u.z.toFixed(5) + ',' + u.hp.toFixed(3) + ';';
      return { h: h + W.players.map((p) => p.J.toFixed(3) + '/' + p.R.toFixed(3)).join(), ms: performance.now() - t0 };
    });
    ok('opakování je bajt po bajtu stejné', a === b.h, `${Math.round(b.ms)} ms`);
    if (a !== b.h) T.log(a.slice(0, 300), b.h.slice(0, 300));
  }
};
