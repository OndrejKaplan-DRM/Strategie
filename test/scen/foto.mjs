// Snímek postavené scény: S='[["houfnice",0,0,0.5,{"set":1}],…]' (typ, x, z, natočení, volby) D=vzdálenost P=sklon L=světlo (0 noc, 1 den, jinak běží) MAP N=jméno AT=x,z
export default async (p, T) => {
  const E = process.env,
    list = JSON.parse(E.S || '[]'),
    map = E.MAP || 'hraz';
  await T.start({
    map,
    fs: (E.FS || 'hut,priliv').split(','),
    noAI: true,
    light: E.L === undefined ? undefined : { lock: +E.L },
  });
  const r = await T.js(
    async ([list, d, pit, L, at, yaw, ticks]) => {
      const S = app.session,
        W = S.W,
        V = S.V;
      app.hold = true;
      V.all = true;
      V.barsAll = 'none';
      V.terrain.revealAll?.();
      if (L !== null) W.light.lock = L;
      const h = W.builds.find((b) => b.owner === 0 && b.def.hq),
        cx = at ? at[0] : h.x + 14,
        cz = at ? at[1] : h.z + 14;
      const out = [];
      for (const [t, x, z, f = 0.5, o = {}] of list) {
        const own = o.p ?? 0;
        let e;
        if (window.__B[t]) {
          const s = window.__B[t].size,
            X = Math.round(cx + x - s / 2),
            Z = Math.round(cz + z - s / 2);
          e = W.addBuilding(t, own, X, Z, 1);
          if (o.prog !== undefined) {
            e.ready = false;
            e.prog = o.prog;
          }
        } else {
          e = W.addUnit(t, own, cx + x, cz + z);
          e.face = e.pface = f;
          if (o.set !== undefined) e.setup = o.set;
          e.order = { t: 'hold' };
        }
        out.push(e.id);
        if (o.k !== undefined) e.atkT = W.t;
      }
      V.cam.x = cx;
      V.cam.z = cz;
      V.cam.d = V.cam.td = d;
      if (pit) V.cam.p = pit;
      V.cam.yaw = yaw;
      for (let i = 0; i < ticks; i++) S.frame(0.05);
      V.fx && 0;
      for (let i = 0; i < list.length; i++) {
        const e = W.ents.get(out[i]),
          o = list[i][4] || {};
        if (!e) continue;
        if (o.set !== undefined) e.setup = o.set;
        if (e.face !== undefined && !window.__B[list[i][0]]) {
          e.face = e.pface = list[i][3] ?? 0.5;
          e.x = e.px = cx + list[i][1];
          e.z = e.pz = cz + list[i][2];
        }
        if (o.k !== undefined) e.atkT = W.t - o.k;
      }
      S.V.frame(0.001);
      V.render();
      return { n: V.stats, mus: 0 };
    },
    [
      list,
      +(E.D || 14),
      E.P ? +E.P : 0,
      E.L === undefined ? null : +E.L,
      E.AT ? E.AT.split(',').map(Number) : null,
      +(E.Y || 0),
      +(E.K || 6),
    ]
  );
  await T.js(() => {
    document.getElementById('ui').style.display = 'none';
  });
  await p.screenshot({ path: `out/${E.N || 'foto'}.jpg`, type: 'jpeg', quality: 90, timeout: 180000 });
  T.log(r);
};
