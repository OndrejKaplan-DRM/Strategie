// Řada výbuchů, kouře a ohně v několika časech ve dne a v noci: NAME=pred|po
export default async (p, T) => {
  const n = process.env.NAME || 'pred';
  for (const [i, l] of [
    [1, 1],
    [2, 0],
  ]) {
    await T.start({ fs: ['hut', 'chor'], map: 'zebra', light: { lock: l }, noAI: true });
    await T.js(() => {
      app.hold = true;
      const S = app.session,
        V = S.V,
        W = S.W,
        h = W.builds.find((b) => b.owner === 0 && b.def.hq);
      const x = h.x + 13,
        z = h.z + 11;
      V.all = true;
      V.terrain.revealAll?.();
      document.getElementById('ui').style.display = 'none';
      V.cam.x = x;
      V.cam.z = z + 1;
      V.cam.d = V.cam.td = 22;
      let s = 7;
      Math.random = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const at = (k) => [x - 12.5 + k * 5.4, V.fx.h(x - 12.5 + k * 5.4, z), z];
      V.time = 30;
      V.frame(0.01, 1, 0.01);
      const step = (dt) => {
        for (let q = 0; q < Math.round(dt / 0.04); q++) {
          for (let k = 0; k < 5; k++) {
            const [a, b, c] = at(k);
            if (q % 3 === 0) V.fx.flames(a, b, c + 6, 1, 0.5 + k * 0.12);
          }
          V.frame(0.04, 1, 0.04);
        }
      };
      const seq = [0.9, 0.5, 0.3, 0.16, 0.06];
      let t = 0;
      for (let k = 0; k < 5; k++) {
        const [a, b, c] = at(k);
        V.fx.boom(a, b, c, 1.4);
        V.fx.smoke(a, b, c - 5, 7, 0.55 + 0.2 * k, [0.8, 0.8, 0.85], 1.1, 0.8, 0.4);
        step(k < 4 ? seq[k] - seq[k + 1] : seq[k]);
      }
      void t;
      V.render();
    });
    await p.screenshot({ path: `out/ef_${n}${i}.png`, timeout: 120000 });
    await T.js(() => {
      app.hold = false;
      app.last = performance.now();
      document.getElementById('ui').style.display = '';
    });
  }
};
