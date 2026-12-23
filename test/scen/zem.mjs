// Obydlená zem: partie počítačů po T vteřinách, základna národa F zblízka i z dálky. F=hut T=300 MAP=hraz L=1 → out/zem_<F>_<T>.jpg
export default async (p, T) => {
  const E = process.env,
    F = E.F || 'hut',
    t = +(E.T || 300),
    map = E.MAP || 'hraz';
  await T.start({
    map,
    fs: [F, F === 'priliv' ? 'hut' : 'priliv'],
    watch: true,
    d: 2,
    light: E.L === '' ? undefined : { lock: +(E.L ?? 1) },
  });
  const r = await T.js((t) => {
    const S = app.session,
      W = S.W,
      V = S.V;
    app.hold = true;
    V.all = true;
    V.barsAll = 'none';
    V.terrain.revealAll();
    const t0 = performance.now();
    let kr = 0;
    while (W.t < t && !W.over) {
      W.step();
      W.events.length = 0;
      const q = performance.now();
      V.stopy.krok();
      kr += performance.now() - q;
    }
    const q = performance.now();
    V.stopy.dal = 0;
    V.stopy.zmena = true;
    V.stopy.ukaz(1);
    const h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    Object.assign(V.cam, { x: h.x + 1.5, z: h.z + 3, d: 27, td: 27 });
    for (const b of W.builds) V.ground(b);
    return {
      t: W.t,
      stavby: W.builds.filter((b) => b.owner === 0).length,
      jednotky: W.units.filter((u) => u.owner === 0).length,
      sim: Math.round(performance.now() - t0),
      stopy: Math.round(kr),
      obraz: +(performance.now() - q).toFixed(1),
    };
  }, t);
  console.log(JSON.stringify(r));
  const snim = async (d, jm) => {
    await T.js((d) => {
      const V = app.session.V;
      document.getElementById('ui').style.display = 'none';
      V.cam.d = V.cam.td = d;
      for (let i = 0; i < 3; i++) V.frame(0.05, 1);
      V.render();
    }, d);
    await p.screenshot({ path: `out/${jm}.jpg`, type: 'jpeg', quality: 90, timeout: 180000 });
  };
  await snim(30, `zem_${F}_${t}`);
  await snim(16, `zem_${F}_${t}_blizko`);
};
