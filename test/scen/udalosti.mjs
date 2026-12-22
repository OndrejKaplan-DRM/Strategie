// Události světa: let a dopad meteoritu, výpadek zrcadel, písečná bouře; K=meteor,vypadek,boure
export default async (p, T) => {
  const K = (process.env.K || 'meteor,vypadek,boure').split(',');
  await T.start({
    fs: [process.env.A || 'hut', 'priliv'],
    map: process.env.MAP || 'zebra',
    light: { phase: 0.1 },
    noAI: true,
    mista: true,
    udalosti: true,
  });
  await T.js(() => {
    const S = app.session,
      W = S.W;
    app.hold = true;
    const s = W.map.starts[0];
    window.__c = { x: s.x + (s.x < W.map.w / 2 ? 9 : -9), z: s.z + (s.z < W.map.h / 2 ? 8 : -8) };
    for (let i = 0; i < 16; i++)
      W.addUnit(
        ['nytar', 'topic', 'beran'][i % 3],
        0,
        window.__c.x - 6 + (i % 8) * 1.7,
        window.__c.z + 4 + ((i / 8) | 0) * 1.8
      );
    Object.assign(S.V.cam, { x: window.__c.x, z: window.__c.z + 2, d: 30, td: 30 });
    // vlastní krok efektů i světa bez kreslení
    window.__krok = (s, dt = 0.05) => {
      app.hold = true;
      for (let i = 0; i < s / dt; i++) {
        W.step();
        for (const e of W.events) if (!e.seen) ((e.seen = true), S.on(e));
        S.V.frame(dt, 1, dt);
        W.events.length = 0;
      }
      app.hold = false;
    };
  });
  await T.sim(1);
  for (const k of K) {
    await T.js((k) => {
      const W = app.session.W,
        c = window.__c;
      W.ud.akt = { k, t0: W.t, t1: W.t + { meteor: 14, vypadek: 26, boure: 38 }[k], v: 0, x: c.x, z: c.z };
      if (k === 'vypadek') W.light.vypadek = { v: +(window.__v || 0), k: 0 };
      if (k === 'boure') W.boure = 1;
      W.emit({ e: 'udalost', k, x: c.x, z: c.z, v: 0, za: W.ud.akt.t1 - W.t });
    }, k);
    const T_ = { meteor: [5, 7.9, 0.75, 0.45, 5], vypadek: [6], boure: [7] }[k];
    for (let i = 0; i < T_.length; i++) {
      await T.js((s) => window.__krok(s), T_[i]);
      await p.evaluate(() => {
        app.hold = true;
        app.session.V.render();
      });
      await p.screenshot({ path: `out/ud_${k}_${i}.png`, timeout: 180000 });
    }
    await T.js((k) => {
      const W = app.session.W;
      window.__krok(k === 'meteor' ? 4 : 1);
      if (k === 'vypadek') W.ud.akt.t1 = W.t + 0.1;
      if (k === 'boure') W.ud.akt.t1 = W.t + 0.1;
      window.__krok(6);
    }, k);
  }
  T.log(await T.js(() => ({ stats: app.session.V.stats, lozisek: app.session.W.trees.length })));
};
