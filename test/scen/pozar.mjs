// Poškozené budovy všech frakcí vedle sebe: LOCK=1|0
export default async (p, T) => {
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', light: { lock: +(process.env.LOCK || 1) }, noAI: true });
  T.log(
    await T.js(() => {
      app.hold = true;
      const S = app.session,
        V = S.V,
        W = S.W;
      V.all = true;
      V.terrain.revealAll?.();
      const cx = W.map.w / 2 + 4,
        cz = W.map.h / 2 - 2,
        L = [
          ['kovarna', 0, -9, -4],
          ['kotelna', 0, -3.5, -4],
          ['zkusebna', 1, 3, -4],
          ['majak', 1, 8, -4],
          ['kovarna', 0, -9, 3],
          ['jimka', 0, -3, 3],
          ['zkusebna', 1, 3, 3],
          ['cocka', 1, 8, 3],
        ],
        out = [];
      L.forEach(([t, o, x, z], i) => {
        try {
          const b = W.addBuilding(t, o, Math.round(cx + x), Math.round(cz + z), 1);
          b.hp = b.hpMax * (i < 4 ? 0.45 : 0.2);
          b.ready = true;
        } catch (e) {
          out.push(t + ' ' + e.message);
        }
      });
      V.cam.x = cx;
      V.cam.z = cz + 1;
      V.cam.d = V.cam.td = 27;
      for (let k = 0; k < 50; k++) V.frame(0.05, 1, 0.05);
      V.render();
      return out;
    })
  );
  await p.screenshot({ path: 'out/pozar.png', timeout: 180000 });
};
