// Pohledy ze skutečné partie počítač proti počítači: ukáže základnu, bitvu a hranu světla tak, jak je uvidí hráč. FS=hut,priliv MAP=hraz T=420
export default async (p, T) => {
  const fs = (process.env.FS || 'hut,priliv').split(','),
    map = process.env.MAP || 'hraz',
    t = +(process.env.T || 420),
    tag = process.env.TAG || fs[0];
  await T.start({
    fs,
    map,
    d: 2,
    players: fs.map((f, i) => ({
      faction: f,
      color: i ? 4 : 0,
      team: i,
      start: i,
      human: false,
      name: i ? 'Soupeř' : 'Ty',
      diff: 2,
    })),
    watch: true,
  });
  await T.sim(t);
  // najdi chvíli, kdy se bojuje: nejvíc jednotek s cílem v okruhu 12
  const at = await T.js(() => {
    const S = app.session,
      W = S.W;
    app.hold = true;
    let best = null;
    for (let i = 0; i < 20 * 200; i++) {
      W.step();
      S.drain();
      W.events.length = 0;
      if (i % 20) continue;
      const f = W.units.filter((u) => !u.dead && u.tgt && !u.def.worker);
      if (f.length < 14) continue;
      for (const u of f.slice(0, 12)) {
        const n = f.filter((q) => Math.hypot(q.x - u.x, q.z - u.z) < 11),
          m = Math.min(n.filter((q) => q.owner === 0).length, n.filter((q) => q.owner === 1).length);
        if (m >= 6) {
          best = { x: u.x, z: u.z, n: n.length, t: W.t };
          break;
        }
      }
      if (best) break;
    }
    S.evq.length = 0;
    return best;
  });
  T.log('bitva', at);
  const shot = async (n, x, z, d, k = 14) => {
    await T.js(
      ([x, z, d, k]) => {
        const S = app.session,
          V = S.V;
        app.hold = true;
        V.all = true;
        V.terrain.revealAll?.();
        V.cam.x = x;
        V.cam.z = z;
        V.cam.d = V.cam.td = d;
        for (let i = 0; i < k; i++) S.frame(0.05);
        V.render();
      },
      [x, z, d, k]
    );
    await p.screenshot({ path: `out/p_${tag}_${n}.png`, timeout: 180000 });
  };
  if (at) {
    await shot('bitva', at.x, at.z, 34);
    await shot('blizko', at.x, at.z, 20, 12);
  }
  const b = await T.js(() => {
    const W = app.session.W;
    return [0, 1].map((o) => {
      const h = W.builds.find((q) => q.owner === o && q.def.hq && !q.dead);
      return h && [h.x, h.z];
    });
  });
  if (b[0]) await shot('zakladna', b[0][0] + 3, b[0][1] + 2, 38, 6);
  if (b[1]) await shot('zakladna2', b[1][0] - 2, b[1][1] + 2, 38, 6);
};
