// Zánik hlavních staveb tří národů ve třech časech.
export default async (p, T) => {
  await T.start({ fs: ['hut', 'chor'], map: 'zebra', light: { lock: +(process.env.LOCK || 0.35) }, noAI: true });
  await T.js(() => {
    app.hold = true;
    const S = app.session,
      V = S.V,
      W = S.W;
    V.all = true;
    V.terrain.revealAll?.();
    document.getElementById('ui').style.display = 'none';
    const cx = W.map.w / 2,
      cz = W.map.h / 2;
    window.B3 = [
      ['pec', 0, -9],
      ['utes', 0, 0],
      ['klenba', 1, 9],
    ].map(([t, o, x]) => W.addBuilding(t, o, Math.round(cx + x - 2.5), Math.round(cz - 2.5), 1));
    V.cam.x = cx;
    V.cam.z = cz + 0.5;
    V.cam.d = V.cam.td = 30;
    for (let i = 0; i < 30; i++) S.frame(0.05);
  });
  let i = 0;
  for (const [n, kill] of [
    [5, 1],
    [9, 0],
    [20, 0],
  ]) {
    await T.js(
      ([n, kill]) => {
        const S = app.session,
          W = S.W;
        if (kill)
          for (const b of window.B3) {
            b.hp = 0;
            W.kill(b, null);
          }
        for (let k = 0; k < n; k++) S.frame(0.05);
        S.V.render();
      },
      [n, kill]
    );
    await p.screenshot({ path: `out/zanik${++i}.png`, timeout: 180000 });
  }
};
