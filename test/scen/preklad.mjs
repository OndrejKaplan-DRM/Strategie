// Všechny shadery mají být přeložené za načítací obrazovkou: počet programů se během hry nesmí zvýšit.
export default async (p, T) => {
  const n = () => T.js(() => app.E.r.info.programs.length),
    a = await n(),
    log = { poNacteni: a, dobaNacteni: Math.round(await T.js(() => performance.now())) };
  let bad = 0;
  const chk = async (k) => {
    const q = await n();
    log[k] = q;
    if (q > a) {
      bad++;
      T.errs.push(k + ': přibyly programy ' + a + ' → ' + q);
    }
  };
  for (const f of ['hut', 'priliv', 'chor']) {
    await T.start({ fs: [f, 'chor'], map: f === 'hut' ? 'kotel' : 'hraz', noAI: true });
    await chk('start ' + f);
    await T.js((f) => {
      const S = app.session,
        W = S.W,
        h = W.builds.find((b) => b.owner === 0);
      app.hold = true;
      W.players[0].J = 5000;
      W.players[0].R = 5000;
      const t = { hut: 'kotelna', priliv: 'polyp', chor: 'majak' }[f];
      S.V.setPlace({ type: t, cx: (h.x + 6) | 0, cz: (h.z + 4) | 0, ok: true });
      S.V.frame(0.05, 1, 0.05);
      S.V.render();
      S.V.setPlace(null);
      const b = W.addBuilding(t, 0, (h.x + 7) | 0, (h.z + 5) | 0, 0.4);
      S.V.sel.add(b.id);
      for (let i = 0; i < 10; i++)
        (W.addUnit({ hut: 'topic', priliv: 'hejno', chor: 'sopran' }[f], 0, h.x + 5 + (i % 4), h.z + 8),
          W.addUnit('tenor', 1, h.x + 8 + (i % 4), h.z + 9));
      for (let i = 0; i < 60; i++) S.frame(0.05);
      S.V.render();
      app.hold = false;
      app.last = performance.now();
    }, f);
    await chk('stavba a boj ' + f);
  }
  T.log(log);
  void bad;
};
