// Ovládání dotykem: TOUCH=1 node tools/play.mjs test/scen/dotyk.mjs 1180 820
export default async (p, T) => {
  const cdp = await p.context().newCDPSession(p),
    ev = (type, pts) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  const tap = async (x, y) => {
      await ev('touchStart', [[x, y]]);
      await T.wait(40);
      await ev('touchEnd', []);
      await T.wait(350);
    },
    drag = async (x0, y0, x1, y1, hold = 0) => {
      await ev('touchStart', [[x0, y0]]);
      await T.wait(hold || 30);
      for (let i = 1; i <= 6; i++) {
        await ev('touchMove', [[x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6]]);
        await T.wait(30);
      }
      await ev('touchEnd', []);
      await T.wait(300);
    };
  ok(await T.js(() => /Dotykem/.test(document.querySelector('.foot').textContent)), 'nabídka poradí s dotykem');
  await T.start({ fs: ['hut', 'priliv'], noAI: true });
  await T.js(() => {
    const S = app.session,
      h = S.W.builds.find((b) => b.owner === 0);
    for (let i = 0; i < 5; i++) S.W.addUnit('nytar', 0, h.x + 5 + i, h.z + 5);
    S.V.cam.x = h.x + 4;
    S.V.cam.z = h.z + 3;
    S.V.cam.d = S.V.cam.td = 34;
  });
  await T.wait(1500);
  await T.js(() => {
    const V = app.session.V;
    V.render0 = V.render;
    V.render = () => 0;
  }); /* bez kreslení, ať stroj stíhá gesta */
  const at = (q) =>
      T.js((q) => {
        const S = app.session,
          W = S.W,
          e =
            q === 'hq' ? W.builds.find((b) => b.owner === 0) : W.units.filter((u) => u.type === q && u.owner === 0)[0],
          y = W.map.heightAt(e.x, e.z),
          s = S.V.project(e.x, y + 0.6, e.z);
        return [s.x, s.y];
      }, q),
    sel = () => T.js(() => [...app.session.V.sel].map((i) => app.session.W.get(i)?.type));
  const h = await at('hq');
  await tap(h[0], h[1]);
  ok((await sel())[0] === 'pec', 'ťuknutí vybere stavbu', await sel());
  ok(
    await T.js(() => document.querySelector('.lb[data-l="zrus"]').offsetParent !== null),
    'je vidět tlačítko pro zrušení výběru'
  );
  const b = await T.js(() => {
    const r = document.querySelector('.lb[data-l="zrus"]').getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await tap(...b);
  ok((await sel()).length === 0, 'tlačítko výběr zruší');
  const c0 = await T.js(() => [app.session.V.cam.x, app.session.V.cam.z]);
  await drag(600, 500, 450, 420);
  const c1 = await T.js(() => [app.session.V.cam.x, app.session.V.cam.z]);
  ok(c1[0] > c0[0] + 1 && c1[1] > c0[1] + 0.5, 'tažení posune kameru', [c0, c1]);
  await T.js(() => {
    const S = app.session,
      u = S.W.units.find((q) => q.type === 'nytar');
    S.V.cam.x = u.x + 2;
    S.V.cam.z = u.z + 1;
  });
  await T.wait(600);
  const u = await at('nytar');
  await drag(u[0] - 60, u[1] - 60, u[0] + 260, u[1] + 60, 480);
  ok((await sel()).length >= 4, 'podržení a tažení vybere skupinu', await sel());
  await tap(560, 200);
  ok(
    await T.js(() => app.session.W.units.filter((q) => q.type === 'nytar' && q.order.t === 'amove').length >= 4),
    'ťuknutí na zem pošle skupinu'
  );
  const z0 = await T.js(() => app.session.V.cam.td);
  await ev('touchStart', [
    [500, 400],
    [600, 400],
  ]);
  for (let i = 1; i <= 5; i++) {
    await ev('touchMove', [
      [500 - i * 14, 400],
      [600 + i * 14, 400],
    ]);
    await T.wait(30);
  }
  await ev('touchEnd', []);
  await T.wait(300);
  const z1 = await T.js(() => app.session.V.cam.td);
  ok(z1 < z0 - 3, 'dva prsty přiblíží', [z0, z1]);
  await T.js(() => {
    const V = app.session.V;
    V.render = V.render0;
  });
  await T.wait(900);
  await T.shot('dotyk');
  console.log('nepovedlo se:', bad);
};
