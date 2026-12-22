// Nazkoušená bitva dvou frakcí: A=hut B=priliv LOCK=0..1 nebo prázdné (hrana světla), časy TT=3,6
const V = {
  hut: [
    ['nytar', 12],
    ['topic', 6],
    ['beran', 2],
    ['houfnice', 3],
    ['magnet', 2],
    ['vzducholod', 1],
  ],
  priliv: [
    ['hejno', 24],
    ['poustevnik', 8],
    ['jezovka', 6],
    ['zelva', 2],
    ['pistolnice', 3],
    ['manta', 2],
  ],
  chor: [
    ['tenor', 8],
    ['sopran', 8],
    ['fuga', 4],
    ['kanon', 2],
    ['kantor', 2],
    ['flazolet', 3],
  ],
};
export default async (p, T) => {
  const A = process.env.A || 'hut',
    B = process.env.B || 'priliv',
    L = process.env.LOCK,
    map = process.env.MAP || 'hraz',
    tt = (process.env.TT || '2.5,5').split(',').map(Number),
    D = +(process.env.D || 30);
  await T.start({ fs: [A, B], map, light: L ? { lock: +L } : { phase: +(process.env.PH || 0.02) }, noAI: true });
  await T.js(
    ([VA, VB, X, Z]) => {
      app.hold = true;
      const S = app.session,
        V = S.V,
        W = S.W,
        cx = X || W.map.w / 2,
        cz = Z || W.map.h / 2;
      V.all = true;
      V.terrain.revealAll?.();
      const put = (L, o, s) => {
        let i = 0;
        for (const [t, n] of L)
          for (let k = 0; k < n; k++, i++) {
            try {
              const u = W.addUnit(t, o, cx + s * (4 + (i % 4) * 1.5), cz - 7 + ((i * 1.7) % 14));
              u.order = { t: 'amove', x: cx - s * 8, z: cz + (u.z - cz) * 0.5 };
            } catch (e) {
              console.warn(t, e.message);
            }
          }
      };
      put(VA, 0, -1);
      put(VB, 1, 1);
      V.cam.x = cx;
      V.cam.z = cz + 1;
    },
    [V[A], V[B], +(process.env.X || 0), +(process.env.Z || 0)]
  );
  let t = 0,
    i = 0;
  for (const e of tt) {
    await T.js(
      ([n, d]) => {
        const S = app.session,
          V = S.V;
        V.cam.d = V.cam.td = d;
        for (let k = 0; k < n; k++) {
          S.frame(0.05);
        }
        V.render();
      },
      [Math.round((e - t) / 0.05), D]
    );
    t = e;
    await p.screenshot({ path: `out/b_${A}_${B}_${i++}.png`, timeout: 180000 });
  }
  T.log(
    await T.js(() => {
      const W = app.session.W;
      return { J: W.units.filter((u) => !u.dead).length, t: W.t };
    })
  );
};
