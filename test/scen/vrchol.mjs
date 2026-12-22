// Najde vrchol skutečné bitvy soupeř–soupeř a vyfotí ho. env F=chor,hut MAPA=hraz SEED=3 NAME=vrchol
export default async (p, T) => {
  const f = (process.env.F || 'chor,hut').split(','),
    n = process.env.NAME || 'vrchol';
  await T.start({ fs: f, map: process.env.MAPA || 'hraz', seed: +(process.env.SEED || 3), d: 2, watch: true });
  const o = await T.js(
    async (min) => {
      app.hold = true;
      const S = app.session,
        W = S.W;
      let best = 0;
      const t0 = performance.now();
      while (W.t < 1300 && !W.over && performance.now() - t0 < 70000) {
        W.step();
        S.drain();
        S.evq.length = 0;
        W.events.length = 0;
        if (W.tick % 10 === 0) {
          let k = 0,
            x = 0,
            z = 0;
          for (const u of W.units)
            if (!u.dead && !u.def.worker && W.t - u.atkT < 1.2) {
              k += u.def.sup;
              x += u.x * u.def.sup;
              z += u.z * u.def.sup;
            }
          if (k > best) best = k;
          if (k >= min) {
            S.V.cam.x = x / k;
            S.V.cam.z = z / k + 1;
            S.V.cam.d = S.V.cam.td = 34;
            return { t: W.t, k, u: W.units.length, l: W.light.at(x / k, z / k) };
          }
        }
      }
      return { t: W.t, best, over: !!W.over };
    },
    +(process.env.MIN || 60)
  );
  T.log(o);
  await T.js(() => {
    app.hold = false;
    app.last = performance.now();
  });
  await T.wait(3500);
  await T.shot(n);
  T.log(await T.js(() => app.session.W.t));
};
