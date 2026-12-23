// Stavění: zelená, oranžová a červená pole, ochrana průduchu a krystalů, dvojí potvrzení, záře zdrojů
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
  await T.sim(6);
  const kde = (typ, dx, dz) =>
    T.js(
      ([typ, dx, dz]) => {
        const S = app.session,
          { W, V, input: I } = S,
          h = W.builds.find((b) => b.owner === 0 && b.def.hq);
        S.p.J = S.p.R = 5000;
        S.p.done.pec = S.p.done.kovarna = 1;
        V.cam.x = h.x + 1;
        V.cam.z = h.z + 2;
        V.cam.d = V.cam.td = 34;
        V.frame(0.01);
        if (I.placing !== typ) {
          I.cancel(true);
          I.select([W.units.find((u) => u.owner === 0 && u.def.worker).id]);
          I.startPlace(typ);
        }
        const q = V.project(h.x + dx, W.map.heightAt(h.x + dx, h.z + dz), h.z + dz);
        I.mx = q.x;
        I.my = q.y;
        I.inside = false;
        I.updatePlace();
        const n = [0, 0, 0, 0, 0];
        for (const c of V.place.cells || []) n[c[2]]++;
        return { ok: V.place.ok, why: V.place.why, warn: V.place.warn, hlaska: document.querySelector('.hintl')?.textContent, n }; // prettier-ignore
      },
      [typ, dx, dz]
    );
  const klik = () => T.js(() => { const S = app.session, j = S.p.J; S.input.putBuilding({ shiftKey: false }); return { zaplaceno: j - S.p.J, ceka: !!S.V.place }; }); // prettier-ignore
  let q = await kde('kovarna', 7.5, 4.5);
  ok(q.ok && !q.warn, 'volné místo je zelené', q);
  await T.wait(700);
  await T.shot('st_dobre');
  let k = await klik();
  ok(k.zaplaceno === 150 && !k.ceka, 'na zelené místo se staví prvním kliknutím', k);
  q = await kde('kotelna', -4.6, -1);
  ok(q.ok && /cest/.test(q.warn || ''), 'cesta ke krystalům varuje', q);
  await T.wait(700);
  await T.shot('st_cesta');
  k = await klik();
  ok(k.zaplaceno === 0 && k.ceka, 'první kliknutí na oranžové místo jen upozorní', k);
  k = await klik();
  ok(k.zaplaceno === 100 && !k.ceka, 'druhé kliknutí postaví', k);
  const pr = await T.js(() => {
    const W = app.session.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq),
      w = [...W.wells].sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    return [w.x - h.x, w.z - h.z];
  });
  q = await kde('kotelna', ...pr);
  ok(!q.ok && /průduch/i.test(q.why || ''), 'průduch nejde zastavět něčím jiným', q);
  k = await klik();
  ok(k.zaplaceno === 0, 'na červené místo se nepostaví ani kliknutím', k);
  await T.js(() => app.session.input.cancel(true));
  q = await kde('jimka', pr[0] + 2.5, pr[1] + 2);
  ok(q.ok, 'Kondenzátor se k průduchu přichytí sám', q);
  await T.wait(700);
  await T.shot('st_jimka');
  await T.js(() => app.session.input.cancel(true));
  const dal = await T.js(() => {
    // místo na obrazovce, od kterého je ke každému průduchu dál než šest polí
    const W = app.session.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    for (let z = -7; z < 8; z++)
      for (let x = -9; x < 10; x++)
        if (W.wells.every((w) => Math.hypot(w.x - h.x - x, w.z - h.z - z) > 6.6)) return [x, z];
    return [0, 0];
  });
  q = await kde('jimka', ...dal);
  ok(!q.ok && /průduch/i.test(q.hlaska || q.why || ''), 'daleko od průduchu poradí, kam kliknout', q);
  await T.js(() => app.session.input.cancel(true));
  // výběr dělníka rozsvítí zdroje
  const z = await T.js(async () => {
    const S = app.session;
    S.input.select([]);
    S.V.frame(0.3);
    const a = { ...S.V.zajemZdroju(0.5) };
    S.input.select([S.W.units.find((u) => u.owner === 0 && u.def.worker).id]);
    S.V.frame(0.3);
    return [a, { ...S.V.zajemZdroju(0.5) }];
  });
  ok(z[1] && z[1].iridium > z[0].iridium, 'vybraný dělník rozsvítí krystaly', z);
  console.log('nepovedlo se:', bad);
};
