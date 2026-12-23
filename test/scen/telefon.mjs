// Telefon na výšku i na šířku: TOUCH=1 DPR=2 node tools/play.mjs test/scen/telefon.mjs 390 844 (nebo 844 390)
export default async (p, T) => {
  const cdp = await p.context().newCDPSession(p),
    { width: W0, height: H0 } = p.viewportSize(),
    jm = W0 < H0 ? 'vyska' : 'sirka',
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
  const tap = async (x, y, drz = 40) => {
      await ev('touchStart', [[x, y]]);
      await T.wait(drz);
      await ev('touchEnd', []);
      await T.wait(300);
    },
    drag = async (x0, y0, x1, y1) => {
      await ev('touchStart', [[x0, y0]]);
      await T.wait(40);
      for (let i = 1; i <= 6; i++) {
        await ev('touchMove', [[x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6]]);
        await T.wait(30);
      }
      await ev('touchEnd', []);
      await T.wait(250);
    },
    /** Střed prvku, když je vidět v okně a nic ho nezakrývá. */
    stred = (sel, text) =>
      T.js(
        ([sel, text]) => {
          const e = [...document.querySelectorAll(sel)].find(
            (q) => q.offsetParent !== null && (!text || q.textContent.includes(text))
          );
          if (!e) return null;
          e.scrollIntoView?.({ block: 'nearest' });
          const r = e.getBoundingClientRect(),
            x = r.left + r.width / 2,
            y = r.top + r.height / 2,
            t = document.elementFromPoint(x, y);
          return { x, y, w: r.width, h: r.height, vidno: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, kryje: t && !e.contains(t) && !t.contains(e) ? t.className : '' }; // prettier-ignore
        },
        [sel, text]
      ),
    klepni = async (sel, text) => {
      const s = await stred(sel, text);
      if (!s || !s.vidno || s.kryje) {
        ok(false, `na „${text || sel}“ nejde ťuknout`, s);
        return false;
      }
      await tap(s.x, s.y);
      return true;
    };
  // hlavní nabídka se vejde na šířku
  ok(await T.js(() => document.documentElement.scrollWidth <= innerWidth), 'nabídka nepřetéká');
  await T.shot('tel_menu_' + jm);
  await T.start({ fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.js(() => {
    const S = app.session,
      h = S.W.builds.find((b) => b.owner === 0);
    for (let i = 0; i < 6; i++) S.W.addUnit(i < 4 ? 'nytar' : 'topic', 0, h.x - 2 + i, h.z + 5.5);
    S.p.J = S.p.R = 900;
    S.V.cam.x = h.x;
    S.V.cam.z = h.z + 4;
    S.V.cam.d = S.V.cam.td = 30;
  });
  await T.sim(1);
  await T.wait(1200);
  ok(await T.js(() => document.body.classList.contains('mob')), 'telefon se pozná sám', jm);

  // tlačítka na palec a deska se nikde nepřekrývají a jsou celá vidět
  const kryti = () =>
    T.js(() => {
      const q = ['.lb', '.sk', '.cb', '.mini', '.res .r', '.bcas', '.bmenu', '.info', '.dial', '.potvrd:not([hidden])']
          .flatMap((s) => [...document.querySelectorAll('.hud ' + s)].map((e) => [s, e]))
          .filter(([, e]) => e.offsetParent !== null && !e.hidden),
        R = q.map(([s, e]) => [s + (e.dataset.l || e.dataset.k || ''), e.getBoundingClientRect()]).filter(([, r]) => r.width > 0), // prettier-ignore
        o = [];
      for (const [s, r] of R)
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
          o.push(s + ' mimo okno');
      for (let i = 0; i < R.length; i++)
        for (let j = i + 1; j < R.length; j++) {
          const [a, x] = R[i],
            [b, y] = R[j],
            w = Math.min(x.right, y.right) - Math.max(x.left, y.left),
            h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
          if (w > 2 && h > 2) o.push(`${a} × ${b}`);
        }
      return { n: R.length, o };
    });
  let k = await kryti();
  ok(k.n > 25 && !k.o.length, 'nic se nepřekrývá a vše je v okně', k);
  const m = await stred('.bmenu');
  ok(m && m.vidno && !m.kryje && m.h >= 34 && m.w >= 60, 'tlačítko Menu je vidět a dá se trefit', m);

  // pauza, uložení, nastavení
  await tap(m.x, m.y);
  ok(await T.js(() => app.state === 'pause'), 'Menu zastaví hru');
  for (const t of ['Pokračovat', 'Uložit hru', 'Nahrát hru', 'Začít znovu', 'Nastavení', 'Odejít do nabídky']) {
    const s = await stred('.menu button', t);
    ok(s && s.vidno && !s.kryje, `v nabídce je „${t}“`, s && s.vidno && !s.kryje ? undefined : s);
  }
  await T.shot('tel_pauza_' + jm);
  await klepni('.menu button', 'Nastavení');
  ok(await T.js(() => app.menu.name === 'nastaveni' && document.querySelector('.menu').scrollWidth <= innerWidth), 'nastavení se vejde na šířku'); // prettier-ignore
  await T.shot('tel_nastaveni_' + jm);
  await T.js(() => app.menu.open('pauza'));
  await klepni('.menu button', 'Uložit hru');
  await T.wait(300);
  await T.shot('tel_ulozit_' + jm);
  ok(await T.js(() => app.menu.name === 'pozice' && document.querySelector('.menu').scrollWidth <= innerWidth), 'uložení se vejde na šířku'); // prettier-ignore
  await T.js(() => app.resume());
  await T.wait(400);
  await T.js(() => {
    const V = app.session.V;
    V.render0 = V.render;
    V.render = () => 0;
  }); // bez kreslení, ať stroj stíhá gesta

  // palcová lišta
  const sel = () => T.js(() => [...app.session.V.sel].map((i) => app.session.W.get(i)?.type));
  await klepni('.lb[data-l="vojsko"]');
  ok((await sel()).length === 6, 'Vojsko vybere všechny bojové', await sel());
  await klepni('.sk[data-k="1"]');
  ok(await T.js(() => app.session.input.groups[1]?.length === 6), 'prázdná skupina se ťuknutím uloží');
  await klepni('.lb[data-l="zrus"]');
  ok((await sel()).length === 0, 'Zrušit výběr');
  await klepni('.sk[data-k="1"]');
  ok((await sel()).length === 6, 'skupina se ťuknutím vybere');
  await T.js(() => {
    const S = app.session;
    S.V.cam.z = S.W.builds.find((b) => b.owner === 0).z + 10;
  });
  await T.wait(500);
  const stredMapy = await T.js(() => {
    // volná zem pod základnou, dost daleko od tlačítek (prst není hrot)
    const { V } = app.session,
      volno = (x, y) => document.elementFromPoint(x, y)?.id === 'gl' && !V.pickEnt(x, y);
    for (let y = innerHeight * 0.3; y < innerHeight * 0.6; y += 12)
      for (let x = 90; x < innerWidth - 90; x += 12)
        if ([-26, 0, 26, 46].every((d) => volno(x + d, y) && volno(x, y + d * 0.8))) return [x, y];
    return [0, 0];
  });
  await T.js(() => {
    const S = app.session,
      c = S.cmdIds.bind(S);
    S.cmdIds = (ids, q) => {
      window.POSLEDNI = `${q.t} ${ids.length}`;
      return c(ids, q);
    };
  });
  await tap(...stredMapy);
  ok(await T.js(() => window.POSLEDNI === 'amove 6'), 'ťuknutí na zem: vojsko jde a cestou útočí'); // prettier-ignore
  await klepni('.lb[data-l="postup"]');
  // jinam než poprvé: tam už mezitím vojsko dochází a prst by se trefil do vlastního stroje
  const jinam = await T.js(([sx, sy]) => {
    const { V } = app.session,
      volno = (x, y) => document.elementFromPoint(x, y)?.id === 'gl' && !V.pickEnt(x, y);
    let b = [sx + 20, sy],
      bd = 0;
    for (let y = innerHeight * 0.15; y < innerHeight * 0.6; y += 12)
      for (let x = 60; x < innerWidth - 60; x += 12) {
        const d = Math.hypot(x - sx, y - sy);
        if (d > bd && d < 200 && [-26, 0, 26].every((q) => volno(x + q, y) && volno(x, y + q))) [b, bd] = [[x, y], d];
      }
    return b;
  }, stredMapy);
  await tap(...jinam);
  ok(await T.js(() => window.POSLEDNI === 'move 6'), 'po vypnutí Útočit se jen přesune', JSON.stringify([jinam, await T.js(() => window.POSLEDNI)])); // prettier-ignore
  await klepni('.lb[data-l="postup"]');
  await klepni('.lb[data-l="zrus"]');
  await T.js(() => {
    const S = app.session,
      h = S.W.builds.find((b) => b.owner === 0);
    let i = 0;
    for (const u of S.W.units)
      if (!u.def.worker && u.owner === 0) {
        u.order = { t: 'idle' };
        u.x = u.px = h.x - 2 + i++;
        u.z = u.pz = h.z + 5.5;
        u.gx = u.x;
        u.gz = u.z;
      }
    S.V.cam.x = h.x;
    S.V.cam.z = h.z + 4;
  });
  await T.wait(700);
  await klepni('.lb[data-l="ramecek"]');
  const r = await T.js(() => {
    const S = app.session,
      l = S.W.units
        .filter((u) => u.owner === 0 && !u.def.worker)
        .map((u) => S.V.project(u.x, S.W.map.heightAt(u.x, u.z) + 0.4, u.z));
    return [Math.min(...l.map((q) => q.x)) - 16, Math.min(...l.map((q) => q.y)) - 16, Math.max(...l.map((q) => q.x)) + 16, Math.max(...l.map((q) => q.y)) + 16]; // prettier-ignore
  });
  await drag(...r);
  ok((await sel()).length >= 5, 'Rámeček a tažení vybere skupinu', await sel());
  ok(await T.js(() => !app.session.input.ramecek), 'rámeček se po použití sám vypne');
  await T.js(() => {
    const W = app.session.W;
    for (const u of W.units) if (u.owner === 0 && u.def.worker) u.order = { t: 'idle' };
  });
  await klepni('.lb[data-l="delnik"]');
  ok((await sel())[0] === 'kovar', 'Dělník vybere nečinného', await sel());

  // stavění: vybrat, posunout prstem, potvrdit
  await klepni('.cb[data-i="0"], .card .cb');
  await T.wait(250);
  await T.js(() => app.session.input.startPlace('kotelna'));
  await T.wait(300);
  await T.js(() => {
    // náhled na jisté volné místo
    const S = app.session,
      I = S.input,
      V = S.V;
    for (let y = 120; y < innerHeight - S.hud.L.hC - 60; y += 14)
      for (let x = 70; x < innerWidth - 70; x += 14) {
        I.mx = x;
        I.my = y;
        I.updatePlace();
        if (V.place.ok && !V.place.warn) return;
      }
  });
  const pl0 = await T.js(() => ({ ...app.session.V.place, uni: 0 }));
  ok(pl0.ok, 'pro Energoblok je na obrazovce místo', pl0.why);
  k = await kryti();
  ok(!k.o.length && !!(await stred('.potvrd .ano')), 'potvrzení stavby se s ničím nepřekrývá', k.o);
  await drag(W0 * 0.5, H0 * 0.35, W0 * 0.5 + 40, H0 * 0.35);
  const pl1 = await T.js(() => ({ cx: app.session.V.place.cx }));
  ok(pl1.cx !== pl0.cx, 'náhled jde posunout prstem', [pl0.cx, pl1.cx]);
  await drag(W0 * 0.5 + 40, H0 * 0.35, W0 * 0.5, H0 * 0.35);
  const j0 = await T.js(() => app.session.p.J);
  await klepni('.potvrd .ano');
  ok(await T.js((j0) => app.session.p.J < j0 && !app.session.V.place, j0), 'Postavit zadá stavbu', j0);
  await T.js(() => {
    const V = app.session.V;
    V.render = V.render0;
    app.session.input.select(app.session.W.units.filter((u) => u.owner === 0 && !u.def.worker).map((u) => u.id));
  });
  await T.wait(1200);
  await T.shot('telefon_' + jm);
  console.log('nepovedlo se:', bad);
};
