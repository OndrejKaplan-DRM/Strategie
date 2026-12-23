export default async (p, T) => {
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.sim(6);
  const kde = async (typ, dx, dz, n) => {
    const r = await T.js(
      async ([typ, dx, dz]) => {
        const S = app.session,
          W = S.W,
          V = S.V,
          I = S.input,
          h = W.builds.find((b) => b.owner === 0 && b.def.hq);
        S.p.J = S.p.R = 5000;
        S.p.done.pec = S.p.done.kovarna = 1;
        V.cam.x = h.x + 1;
        V.cam.z = h.z + 2;
        V.cam.d = V.cam.td = 34;
        V.frame(0.01);
        I.startPlace(typ);
        const q = V.project(h.x + dx, W.map.heightAt(h.x + dx, h.z + dz), h.z + dz);
        I.mx = q.x;
        I.my = q.y;
        I.inside = false;
        I.updatePlace();
        return { ok: V.place.ok, why: V.place.why, warn: V.place.warn };
      },
      [typ, dx, dz]
    );
    T.log(n, typ, r);
    await T.wait(900);
    await T.shot('st_' + n);
    await T.js(() => app.session.input.cancel(true));
  };
  await kde('kovarna', 9, 5, 'dobre');
  await kde('kotelna', -4.6, -1, 'cesta');
  await kde('kotelna', 1.2, 8.6, 'spatne');
  await kde('jimka', 0, 12, 'jimka');
};
