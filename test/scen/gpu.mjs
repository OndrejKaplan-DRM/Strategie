// Podíl jednotlivých průchodů na kreslení (softwarově, platí jen poměry).
export default async (p, T) => {
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', d: 2 });
  await T.sim(260);
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0);
    app.hold = true;
    for (let i = 0; i < 24; i++) W.addUnit(i % 3 ? 'nytar' : 'topic', 0, h.x + 5 + (i % 6), h.z + 5 + ((i / 6) | 0));
    S.V.cam.x = h.x + 4;
    S.V.cam.z = h.z + 5;
    S.V.cam.d = S.V.cam.td = 36;
    for (let i = 0; i < 5; i++) S.frame(0.05);
  });
  const o = await T.js(() => {
    const S = app.session,
      V = S.V,
      E = V.E,
      gl = E.r.getContext(),
      px = new Uint8Array(4);
    const t = (f) => {
      let b = 1e9;
      for (let i = 0; i < 3; i++) {
        const t0 = performance.now();
        f();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        b = Math.min(b, performance.now() - t0);
      }
      return +b.toFixed(0);
    };
    const full = t(() => V.render()),
      r = { rozliseni: `${E.W}×${E.H}`, cele: full };
    const D = E.draw.bind(E);
    const skip = (name, sc) => {
      E.draw = (s, c) => {
        if (sc.includes(s)) return;
        D(s, c);
      };
      r['bez ' + name] = t(() => V.render());
      E.draw = D;
    };
    skip('terénu', [V.terrain.scene]);
    skip('vody', [V.terrain.water]);
    skip('jednotek a staveb', [V.batch.scene]);
    skip('květeny', [V.flora.scene]);
    const SD = E.sh.draw.bind(E.sh);
    E.sh.draw = () => 0;
    r['bez stínové mapy'] = t(() => V.render());
    E.sh.draw = SD;
    skip('kontaktního stínu', [V.ao.scene]);
    skip('efektů', [V.fxScene, V.O.scene, V.O.top]);
    const bl = E.bloom,
      aa = E.aa;
    const F = E.finish.bind(E);
    E.finish = () => 0;
    r['bez závěrečných úprav'] = t(() => V.render());
    E.finish = F;
    const L = E.lm.draw.bind(E.lm);
    E.lm.draw = () => 0;
    r['bez mapy světel'] = t(() => V.render());
    E.lm.draw = L;
    void bl;
    void aa;
    const hk = V.hook;
    V.hook = null;
    r['bez portrétu'] = t(() => V.render());
    V.hook = hk;
    for (const s of [0.84, 0.68, 0.52]) {
      E.scale = s;
      E.size(innerWidth, innerHeight, 1);
      r['měřítko ' + s] = t(() => V.render());
    }
    return r;
  });
  for (const [k, v] of Object.entries(o))
    console.log(
      k.padEnd(26),
      v,
      typeof v === 'number' && k.startsWith('bez')
        ? `(průchod stojí ${((100 * (o.cele - v)) / o.cele).toFixed(0)} %)`
        : ''
    );
};
