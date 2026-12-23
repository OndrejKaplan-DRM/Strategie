// Zvěř na mapě: stáda zblízka i z výšky, lov a přivyknutí. MAP=hraz F=hut → out/zver_<MAP>_<co>.jpg
export default async (p, T) => {
  const E = process.env,
    map = E.MAP || 'hraz',
    F = E.F || 'hut';
  await T.start({
    map,
    fs: [F, F === 'priliv' ? 'hut' : 'priliv'],
    d: 1,
    zver: true,
    light: E.L === '' ? undefined : { lock: +(E.L ?? 1) },
  });
  const chyby = [],
    ok = (co, v, x = '') => {
      console.log(v ? 'ok  ' : 'CHYBA', co, x);
      if (!v) chyby.push(co);
    };
  const stada = await T.js(() => {
    const S = app.session,
      V = S.V;
    app.hold = true;
    V.all = true;
    V.barsAll = 'none';
    V.terrain.revealAll();
    return S.W.stada.map((s) => ({ id: s.id, t: s.t, x: s.x, z: s.z, n: s.ids.length }));
  });
  ok('na mapě žije zvěř', stada.length >= 4, stada.map((s) => `${s.t}×${s.n}`).join(' '));
  const snim = async (x, z, d, jm) => {
    await T.js(
      ([x, z, d]) => {
        const S = app.session,
          V = S.V;
        document.getElementById('ui').style.display = 'none';
        Object.assign(V.cam, { x, z: z + d * 0.06, d, td: d });
        for (let i = 0; i < 14; i++) {
          S.W.step();
          S.W.events.length = 0;
          V.frame(0.05, 1);
        }
        V.render();
      },
      [x, z, d]
    );
    await p.screenshot({
      path: `out/zver_${map}_${jm}${E.PRIP || ''}.jpg`,
      type: 'jpeg',
      quality: 90,
      timeout: 180000,
    });
  };
  const videl = new Set();
  for (const s of stada) {
    if (videl.has(s.t)) continue;
    videl.add(s.t);
    await snim(s.x, s.z, +(E.D || 13), s.t);
    if (E.DAL) await snim(s.x, s.z, 30, s.t + '_dal');
  }
  if (chyby.length) throw new Error('zvěř: ' + chyby.join(', '));
};
