// Zvuk ve stránce: načtení, přehrání, hudba podle boje, chybějící klíče.
export default async (p, T) => {
  await p.mouse.click(5, 5);
  await T.wait(1500);
  T.log(
    'kontext',
    await T.js(() => ({
      st: app.audio.ctx?.state,
      mus: app.audio.mus?.name || app.audio.cur || '',
      stat: app.audio.stat,
    }))
  );
  await T.start({ fs: ['hut', 'priliv'], map: 'hraz', d: 1 });
  await T.wait(4000);
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0);
    for (let i = 0; i < 8; i++) {
      W.addUnit('nytar', 0, h.x + 7 + (i % 4), h.z + 6 + (i >> 2));
      W.addUnit('hejno', 1, h.x + 12 + (i % 4), h.z + 9 + (i >> 2));
    }
    S.V.cam.x = h.x + 9;
    S.V.cam.z = h.z + 7;
  });
  await T.wait(9000);
  T.log(
    'po boji',
    await T.js(() => ({
      t: app.session.W.t.toFixed(1),
      stat: app.audio.stat,
      miss: app.audio.miss,
      heat: app.audio.heat,
    }))
  );
  T.log(
    'klice',
    await T.js(() => {
      const a = app.audio,
        W = app.session.W,
        S = app.session;
      for (const u of W.units.slice(0, 6))
        for (const k of ['vyber', 'rozkaz', 'utok', 'schopnost', 'zrozeni']) a.unit(u, k, S);
      for (const k of [
        'start',
        'tma',
        'svetlo',
        'zazemi',
        'stavba',
        'vyzkum',
        'zakladna',
        'delnici',
        'boj',
        'malorudy',
        'malovody',
      ])
        a.adviser('hut', k, S);
      a.dialog('m1a');
      return { miss: a.miss, stat: a.stat };
    })
  );
  await T.wait(1500);
  T.log('mluvi', await T.js(() => ({ talk: app.audio.talking, busy: !!app.audio.busy })));
};
