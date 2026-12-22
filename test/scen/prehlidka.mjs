// Přehlídka jednoho národa ve hře: stavby a jednotky na rovině. F=hut|priliv|chor, L=0..1 světlo, D=vzdálenost, CO=stavby|jednotky, Y=natočení kamery, ID=a,b,c jen vybrané
export default async (p, T) => {
  const E = process.env,
    f = E.F || 'hut';
  await T.start({
    map: E.MAP || 'hraz',
    fs: [f, f === 'hut' ? 'priliv' : 'hut'],
    noAI: true,
    light: { lock: +(E.L ?? 1) },
  });
  const r = await T.js(
    async ([f, L, D, co, yaw, ids, ticks]) => {
      const S = app.session,
        W = S.W,
        V = S.V,
        M = W.map;
      app.hold = true;
      V.all = true;
      V.barsAll = 'none';
      V.terrain.revealAll();
      W.light.lock = L;
      let best = [1e9, 0, 0];
      const busy = (x, z) => [...W.ents.values()].some((e) => Math.hypot(e.x - x, e.z - z) < 11);
      for (let z = 12; z < M.h - 12; z += 2)
        for (let x = 14; x < M.w - 14; x += 2) {
          if (busy(x, z)) continue;
          const h = M.heightAt(x, z);
          let d = 0;
          for (let j = -8; j <= 8; j += 2)
            for (let i = -12; i <= 12; i += 2) d = Math.max(d, Math.abs(M.heightAt(x + i, z + j) - h));
          if (h < 0) d += 9;
          if (d < best[0]) best = [d, x, z];
        }
      const [, cx, cz] = best,
        list = ids ? ids.split(',') : [],
        out = [];
      const all =
        co === 'stavby'
          ? Object.keys(window.__B).filter((k) => window.__B[k].f === f && !window.__B[k].story)
          : Object.keys(app.UNITS).filter((k) => app.UNITS[k].f === f);
      const use = list.length ? list : all,
        cols = co === 'stavby' ? 4 : Math.min(6, use.length),
        dx = co === 'stavby' ? 5.6 : 3.2,
        dz = co === 'stavby' ? 5.6 : 3.4,
        rows = Math.ceil(use.length / cols);
      use.forEach((k, i) => {
        const x = cx + ((i % cols) - (Math.min(cols, use.length) - 1) / 2) * dx,
          z = cz + (((i / cols) | 0) - (rows - 1) / 2) * dz;
        if (co === 'stavby') {
          const s = window.__B[k].size,
            b = W.addBuilding(k, 0, Math.round(x - s / 2), Math.round(z - s / 2), 1);
          out.push(b.id);
        } else {
          const e = W.addUnit(k, 0, x, z);
          e.order = { t: 'hold' };
          out.push([e.id, x, z]);
        }
      });
      V.cam.x = cx;
      V.cam.z = cz;
      V.cam.d = V.cam.td = D;
      V.cam.yaw = yaw;
      for (let i = 0; i < ticks; i++) {
        S.frame(0.05);
        for (const o of out)
          if (Array.isArray(o)) {
            const e = W.ents.get(o[0]);
            if (e) {
              e.x = e.px = o[1];
              e.z = e.pz = o[2];
              e.face = e.pface = 0.5;
            }
          }
      }
      S.V.frame(0.001);
      V.render();
      return use.join(' ');
    },
    [f, +(E.L ?? 1), +(E.D || 24), E.CO || 'stavby', +(E.Y || 0), E.ID || '', +(E.K || 50)]
  );
  await T.js(() => {
    document.getElementById('ui').style.display = 'none';
  });
  await p.screenshot({ path: `out/${E.N || 'prehlidka'}.jpg`, type: 'jpeg', quality: 92, timeout: 180000 });
  T.log(r);
};
