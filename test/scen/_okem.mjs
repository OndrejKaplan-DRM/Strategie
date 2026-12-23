// Pohled hráče: začátek partie a chvíle po ní, každá krajina jiný národ
export default async (p, T) => {
  const L = (process.env.KDE || 'hraz:0.0,zrcadlo:1:0,zebra:0:1,kotel:1:0').split(',').map((q) => q.split(':'));
  const N = [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
    ['hut', 'chor'],
  ];
  let i = 0;
  for (const [map, c, l] of L) {
    const fs = N[i++ % 4];
    await T.start({ map, fs, noAI: true, light: { lock: +(l ?? 0) } });
    await T.sim(20);
    await T.js(() => {
      const S = app.session,
        W = S.W,
        h = W.builds.find((b) => b.owner === 0 && b.def.hq);
      const Z = {
        hut: ['nytar', 'nytar', 'topic', 'beran', 'houfnice', 'magnet'],
        priliv: ['hejno', 'hejno', 'jezovka', 'zelva', 'pistolnice', 'sirena'],
        chor: ['tenor', 'tenor', 'sopran', 'fuga', 'kanon', 'kantor'],
      };
      for (const o of [0, 1])
        Z[W.players[o].faction].forEach((t, i) => {
          const u = W.addUnit(t, o, h.x + (o ? 9 : 2) + (i % 3) * 2.2, h.z + 5.4 + ((i / 3) | 0) * 2.4);
          u.order = { t: 'hold' };
          u.mute = 99;
        });
      const w = W.units.find((u) => u.owner === 0 && u.def.worker);
      if (window.VYB) S.input.select([w.id]);
    });
    await T.sim(1.5);
    await T.wait(1200);
    await T.shot('okem_' + map);
  }
};
