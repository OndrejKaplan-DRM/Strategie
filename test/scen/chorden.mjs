// Základna Axiomu ve dne a v noci vedle sebe, rozestavěná stavba Wolframu.
export default async (p, T) => {
  for (const [n, f, l] of [
    ['chor_den', 'chor', 1],
    ['chor_noc', 'chor', 0],
    ['hut_stavba', 'hut', 0],
  ]) {
    await T.start({ fs: [f, 'priliv'], map: 'hraz', light: { lock: l }, noAI: true });
    await T.js((f) => {
      const S = app.session,
        W = S.W,
        h = W.builds.find((b) => b.owner === 0),
        L =
          f === 'chor'
            ? ['kur', 'zkusebna', 'majak', 'rozeta', 'ladirna', 'cocka', 'kalich']
            : ['valcovna', 'kovarna', 'dok', 'kotelna', 'rysovna', 'baterie'];
      L.forEach((t, i) => {
        const a = -0.5 + i * 0.62,
          b = W.addBuilding(
            t,
            0,
            Math.round(h.x + Math.cos(a) * 9 - 2),
            Math.round(h.z + Math.sin(a) * 7 - 1),
            f === 'hut' ? 0.12 + i * 0.16 : 1
          );
        W.emit({ e: 'placed', id: b.id, owner: 0, x: b.x, z: b.z, type: t });
      });
      if (f === 'chor')
        for (let i = 0; i < 9; i++)
          W.addUnit(
            ['tenor', 'sopran', 'fuga', 'kanon', 'kantor'][i % 5],
            0,
            h.x + 4 + (i % 3) * 1.5,
            h.z + 5 + ((i / 3) | 0) * 1.6
          );
      S.V.cam.x = h.x + 3;
      S.V.cam.z = h.z + 3;
      S.V.cam.td = 33;
    }, f);
    await T.wait(3500);
    await T.shot(n);
  }
};
