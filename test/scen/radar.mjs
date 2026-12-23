// Radar Bloku VX: tlačítko, míření do malé mapy, obraz na místě, přebíjení, zpráva soupeři.
export default async (p, T) => {
  const ok = (n, v, i = '') => T.log((v ? '✓ ' : '✗ ') + n + (v ? '' : ' ' + i)) || (v ? 0 : (process.exitCode = 1));
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq),
      n = W.builds.find((b) => b.owner === 1 && b.def.hq);
    const b = W.addBuilding('rysovna', 0, Math.round(h.x + 5), Math.round(h.z - 1), 1);
    window.R = { b: b.id, x: n.x, z: n.z + 2 };
    S.V.sel = new Set([b.id]);
    S.hud.changed();
  });
  await T.wait(2500);
  const kar = () => T.js(() => app.session.hud.cur.findIndex((q) => q && q.name === 'Radar'));
  const i = await kar();
  ok('Blok VX nabízí radar', i >= 0, i);
  await T.shot('radar1');
  await T.js((k) => app.session.hud.press(k), i);
  ok('radar čeká na místo', await T.js(() => app.session.input.m?.t === 'sken'));
  // kliknutí do malé mapy na cizí základnu
  const kde = await T.js(() => {
    const m = app.session.hud.mm,
      r = m.cv.getBoundingClientRect(),
      q = r.width / m.cv.width;
    return [r.left + (m.ox + window.R.x * m.k) * q, r.top + (m.oz + window.R.z * m.k) * q];
  });
  await p.mouse.click(kde[0], kde[1]);
  await p.waitForFunction(() => app.session.W.zones.some((z) => z.sken), null, { timeout: 60000 });
  const z = await T.js(() => {
    const W = app.session.W,
      q = W.zones.find((k) => k.sken);
    return { d: Math.hypot(q.x - window.R.x, q.z - window.R.z), m: app.session.input.m };
  });
  ok('kliknutí do malé mapy namířilo radar', z.d < 3 && !z.m, JSON.stringify(z));
  await T.js(() => {
    const c = app.session.V.cam;
    c.x = window.R.x;
    c.z = window.R.z + 2;
    c.d = c.td = 30;
  });
  await T.sim(1.2);
  ok(
    'cizí hlavní stavba je vidět',
    await T.js(() => {
      const W = app.session.W;
      return W.fog.sees(
        0,
        W.builds.find((b) => b.owner === 1 && b.def.hq)
      );
    })
  );
  await T.wait(1500);
  await T.shot('radar2');
  const k = await T.js(() => {
    const s = app.session.hud.slots()[10];
    return { dis: s.dis, cd: s.cd };
  });
  ok('radar se přebíjí', k.dis && k.cd > 0.5, JSON.stringify(k));
  await T.sim(12);
  ok('obraz zhasl', await T.js(() => !app.session.W.zones.some((q) => q.sken)));
};
