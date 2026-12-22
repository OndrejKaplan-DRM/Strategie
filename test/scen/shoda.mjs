// Snímky pevných pohledů pro porovnání před a po úpravě kreslení: NAME=pred|po
export default async (p, T) => {
  const n = process.env.NAME || 'pred';
  for (const [i, map, x, z, l] of [
    [1, 'hraz', 71, 25, 1],
    [2, 'hraz', 16, 18, 0],
    [3, 'kotel', 64, 66, 0.5],
    [4, 'zrcadlo', 40, 50, 0],
  ]) {
    await T.start({ fs: ['hut', 'chor'], map, light: { lock: l }, noAI: true });
    await T.js(
      ([x, z, i]) => {
        const S = app.session,
          W = S.W;
        if (i !== 2) for (let k = 0; k < 3; k++) W.addUnit('nytar', 0, x - 8 + k * 7, z + 8);
        W.fog.update(true);
        app.hold = true;
        S.V.cam.x = x;
        S.V.cam.z = z;
        S.V.cam.d = S.V.cam.td = 40;
        S.V.P.k = 0;
        S.time = 5;
        const R = Math.random;
        Math.random = () => 0.5;
        for (let q = 0; q < 6; q++) {
          S.V.time = 20 + q;
          S.V.frame(0.5, 1, 0.5);
        }
        S.V.render();
        Math.random = R;
      },
      [x, z, i]
    );
    await p.screenshot({ path: `out/shoda_${n}${i}.png`, timeout: 120000 });
    await T.js(() => {
      app.hold = false;
      app.last = performance.now();
    });
  }
};
