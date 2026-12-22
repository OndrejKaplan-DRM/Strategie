export default async (p, T) => {
  const run = async (n, o, sec, f) => {
    await T.start({ watch: true, d: 2, ...o });
    await T.js(() => {
      app.session.watch = false;
      app.quality.tick = () => 0;
      app.quality.i = 0;
      app.quality.size();
    });
    await T.js((s) => {
      const S = app.session;
      app.hold = true;
      for (let i = 0; i < s * 20; i++) {
        S.W.step();
        S.W.events.length = 0;
      }
      for (const b of S.W.builds) S.V.ground(b, true);
      S.V.terrain.updateFog(S.W.fog, S.V.team, 0, true);
      app.hold = false;
    }, sec);
    await T.js(f);
    await T.wait(1600);
    await T.shot(n);
  };
  await run('b1', { fs: ['priliv', 'hut'], seed: 4 }, 430, () => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    S.V.cam.x = h.x + 3;
    S.V.cam.z = h.z + 6;
    S.V.cam.d = S.V.cam.td = 40;
    S.input.select(W.units.filter((u) => u.owner === 0 && !u.def.worker).map((u) => u.id));
  });
  await run('b2', { fs: ['chor', 'priliv'], seed: 9 }, 470, () => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    S.V.cam.x = h.x + 3;
    S.V.cam.z = h.z + 6;
    S.V.cam.d = S.V.cam.td = 40;
    const b = W.builds.find((q) => q.owner === 0 && q.type === 'zkusebna');
    S.input.select([b.id]);
  });
};
