// Zahalená místa zblízka: K=sklad|hnizdo|vysilac|zrcadlo|past|kolos, před otevřením, při rozpadu mlhy a potom
export default async (p, T) => {
  const K = (process.env.K || 'sklad,hnizdo').split(','),
    A = process.env.A || 'hut';
  await T.start({
    fs: [A, 'priliv'],
    map: process.env.MAP || 'hraz',
    light: process.env.LOCK ? { lock: +process.env.LOCK } : { phase: 0.1 },
    noAI: true,
    mista: true,
    udalosti: true,
  });
  for (const k of K) {
    await T.js(
      ([k, A]) => {
        app.hold = true;
        const S = app.session,
          W = S.W,
          m = W.mista.find((q) => !q.open);
        window.__m = m;
        m.k = k;
        const V = { hut: ['nytar', 'topic'], priliv: ['hejno', 'jezovka'], chor: ['tenor', 'sopran'] }[A];
        window.__u = [];
        for (let i = 0; i < 9; i++) {
          const x = m.x - 3 + (i % 5) * 1.5,
            z = m.z + m.r + 2.2 + ((i / 5) | 0) * 1.4;
          window.__u.push(W.addUnit(V[i % 2], 0, x, z).id);
        }
        Object.assign(S.V.cam, { x: m.x, z: m.z + 2.5, d: 24, td: 24 });
        app.hold = false;
      },
      [k, A]
    );
    await T.sim(2);
    await T.wait(+(process.env.W0 || 5000));
    await T.shot(`misto_${k}_0`);
    await T.js(() => {
      const W = app.session.W,
        m = window.__m;
      for (const id of window.__u) {
        const u = W.get(id);
        u.order = { t: 'move', x: m.x + (Math.random() - 0.5) * 4, z: m.z + 1.5 };
        u.navT = 0;
      }
    });
    for (let i = 0; i < 40 && !(await T.js(() => window.__m.open)); i++) await T.sim(0.25);
    await T.wait(900);
    await T.shot(`misto_${k}_1`);
    // doběh efektů bez kreslení
    await T.js(
      (s) => {
        const V = app.session.V;
        app.hold = true;
        for (let i = 0; i < s * 12; i++) {
          app.session.W.step();
          V.frame(1 / 12, 1, 1 / 12);
          app.session.W.events.length = 0;
        }
        app.hold = false;
      },
      +(process.env.W2 || 5)
    );
    await T.wait(700);
    await T.shot(`misto_${k}_2`);
  }
  T.log(
    await T.js(() => ({
      mista: app.session.W.mista.map((m) => m.k + (m.open ? '+' : '')),
      stats: app.session.V.stats,
      gen: document.querySelector('.err')?.textContent,
    }))
  );
};
