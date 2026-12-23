// Hlášení ztrát: souhrnná zpráva, křížky na malé mapě, skok na místo, mezerník
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  /** Počká, až se zpráva objeví; ve zkoušce bez grafické karty běží hra pomaleji než čas. */
  const az = (t) =>
    p
      .waitForFunction((t) => [...document.querySelectorAll('.msg')].some((m) => m.textContent === t), t, {
        timeout: 40000,
        polling: 60,
      })
      .then(
        () => true,
        () => false
      );
  const zpravy = () => T.js(() => [...document.querySelectorAll('.msg:not(.out)')].map((m) => m.textContent));
  await T.js(() => {
    const S = app.session,
      W = S.W;
    window.U = [0, 1, 2, 3].map((i) => W.addUnit(i < 3 ? 'nytar' : 'topic', 0, 60 + i, 40).id);
    for (const i of window.U.slice(0, 3)) W.kill(W.get(i), null);
  });
  ok(await az('Ztráty: 3× Kordit'), 'tři ztráty naráz jsou jedna zpráva', await zpravy());
  ok(await T.js(() => app.session.hud.mm.krize.length === 3), 'na malé mapě zůstaly tři křížky');
  await T.shot('ztraty');
  await T.js(() => app.session.W.kill(app.session.W.get(window.U[3]), null));
  ok(await az('Jednotka ztracena: Thermit'), 'jedna ztráta se jmenuje', await zpravy());
  await T.js(() => {
    const m = [...document.querySelectorAll('.msg.kde')].pop();
    app.session.V.cam.x = 10;
    m.click();
  });
  await p.waitForFunction(() => app.session.V.cam.x > 58, null, { timeout: 40000 }).catch(() => 0);
  const c = await T.js(() => [app.session.V.cam.x, app.session.V.cam.z]);
  ok(Math.abs(c[0] - 63) < 3 && Math.abs(c[1] - 42) < 4, 'kliknutí na zprávu skočí na místo', c);
  await T.js(() => {
    const W = app.session.W;
    W.kill(W.builds.find((b) => b.owner === 0 && b.def.hq) && W.addBuilding('kotelna', 0, 50, 40, 1), null);
  });
  ok(await az('Stavba zničena: Energoblok'), 'zničená stavba se ohlásí', await zpravy());
  await T.js(() => {
    app.session.V.cam.x = 10;
    app.session.lastEvent();
  });
  await p.waitForFunction(() => app.session.V.cam.x > 48, null, { timeout: 40000 }).catch(() => 0);
  ok(await T.js(() => Math.abs(app.session.V.cam.x - 51.5) < 3), 'mezerník skočí k poslední události');
  await T.js(() => {
    const W = app.session.W,
      u = W.addUnit('hejno', 1, 60, 40);
    window.pred = app.session.hud.mm.krize.length;
    W.kill(u, null);
  });
  await T.wait(1200);
  ok(!(await zpravy()).some((t) => /Ocypode/.test(t)), 'ztráty soupeře se nehlásí');
  console.log('nepovedlo se:', bad);
};
