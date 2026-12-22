// Čas procesoru na snímek bez kreslení: klid, základna, velká bitva 120 + 120.
export default async (p, T) => {
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', d: 2 });
  await T.sim(200);
  const measure = (name, prep) =>
    T.js(
      async ([name, prep]) => {
        const S = app.session,
          V = S.V,
          W = S.W;
        app.hold = true;
        (0, eval)('(' + prep + ')')(S, W, V);
        const E = V.E,
          R = E.r.render.bind(E.r);
        void R;
        const rn = V.render;
        const calls = { sim: 0, view: 0, hud: 0 },
          N = 90;
        let w = 0;
        const st = W.step.bind(W),
          vf = V.frame.bind(V),
          hf = S.hud.update.bind(S.hud);
        W.step = () => {
          const t = performance.now();
          st();
          calls.sim += performance.now() - t;
        };
        V.frame = (...a) => {
          const t = performance.now();
          vf(...a);
          calls.view += performance.now() - t;
        };
        S.hud.update = (d) => {
          const t = performance.now();
          hf(d);
          calls.hud += performance.now() - t;
        };
        V.render = () => 0;
        for (let i = 0; i < 20; i++) S.frame(1 / 60);
        calls.sim = calls.view = calls.hud = 0;
        const t0 = performance.now();
        for (let i = 0; i < N; i++) {
          const t = performance.now();
          S.frame(1 / 60);
          w = Math.max(w, performance.now() - t);
        }
        const tot = performance.now() - t0;
        W.step = st;
        V.frame = vf;
        S.hud.update = hf;
        V.render = rn;
        V.render();
        return `${name}: ${(tot / N).toFixed(2)} ms/snímek (sim ${(calls.sim / N).toFixed(2)}, obraz ${(calls.view / N).toFixed(2)}, panel ${(calls.hud / N).toFixed(2)}), nejhorší ${w.toFixed(1)} ms, jednotek ${W.units.length}, volání ${V.stats.calls}, trojúhelníků ${V.stats.tris}`;
      },
      [name, prep]
    );
  T.log(
    await measure(
      'základna',
      '(S, W, V) => { const h = W.builds.find((b) => b.owner === 0); V.cam.x = h.x; V.cam.z = h.z; }'
    )
  );
  T.log(
    await measure(
      'velká bitva',
      "(S, W, V) => { const put = (t, o, n, x) => { for (let i = 0; i < n; i++) W.addUnit(t, o, x + (i % 8) * 1.1 * (o ? 1 : -1), 26 + Math.floor(i / 8) * 1.3); }; put('nytar', 0, 60, 46); put('topic', 0, 20, 44); put('beran', 0, 12, 40); put('houfnice', 0, 10, 36); put('tenor', 1, 40, 54); put('sopran', 1, 40, 58); put('fuga', 1, 20, 56); put('kanon', 1, 8, 64); V.cam.x = 50; V.cam.z = 32; V.cam.d = V.cam.td = 40; for (let i = 0; i < 60; i++) { W.step(); S.drain(); } }"
    )
  );
  await T.shot('vykon');
};
