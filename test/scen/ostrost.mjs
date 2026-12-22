// Výřez obrazu při daném měřítku kreslení: NAME=a SC=0.76
export default async (p, T) => {
  const sc = +(process.env.SC || 0.84);
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', light: { lock: 0.8 }, noAI: true });
  await T.js((sc) => {
    app.hold = true;
    const S = app.session,
      V = S.V,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0);
    for (let k = 0; k < 6; k++)
      W.addUnit(k % 2 ? 'nytar' : 'topic', 0, h.x + 5 + (k % 3) * 1.6, h.z + 3 + ((k / 3) | 0) * 1.8);
    app.E.scale = sc;
    app.E.size(innerWidth, innerHeight, 1.25);
    V.cam.x = h.x + 4;
    V.cam.z = h.z + 2;
    V.cam.d = V.cam.td = 34;
    Math.random = () => 0.5;
    for (let k = 0; k < 6; k++) {
      V.time = 20 + k;
      V.frame(0.05, 1, 0.05);
    }
    V.render();
  }, sc);
  await p.screenshot({ path: `out/ostr_${process.env.NAME || 'a'}.png`, timeout: 120000 });
};
