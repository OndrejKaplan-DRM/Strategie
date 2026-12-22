// Pozadí hlavní nabídky v několika časech.
export default async (p, T) => {
  for (const [i, n] of [
    [1, 60],
    [2, 240],
    [3, 300],
    [4, 300],
  ]) {
    await T.js((n) => {
      app.hold = true;
      const S = app.stage,
        V = S.V,
        r = V.render;
      V.render = () => 0;
      for (let k = 0; k < n; k++) S.frame(0.05);
      V.render = r;
      S.frame(0.001);
    }, n);
    await p.screenshot({ path: `out/nab${i}.png`, timeout: 180000 });
  }
};
