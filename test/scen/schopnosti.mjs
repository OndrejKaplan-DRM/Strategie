// Nové schopnosti zblízka: jed a život bez kyslíku, enzymy, implozní pulz, Solenoid proti letounům, vlna vylepšení, bouře ve dne
export default async (p, T) => {
  const S_ = {
    jed: { a: 'priliv', A: [['jezovka', 8]], B: [['beran', 3]], b: 'hut', tech: ['jed'], t: 2.2, d: 17 },
    anaer: { a: 'priliv', A: [['hejno', 16]], B: [['topic', 8]], b: 'hut', tech: ['anaer', 'enzym'], t: 2.6, d: 17 },
    imploze: {
      a: 'chor',
      A: [['kanon', 3]],
      B: [['hejno', 18]],
      b: 'priliv',
      tech: ['imploze'],
      t: 1.75,
      d: 20,
      od: 9,
    },
    oblouk: { a: 'hut', A: [['magnet', 4]], B: [['manta', 6]], b: 'priliv', tech: [], t: 1.6, d: 21 },
    vyzkum: {
      a: 'chor',
      A: [
        ['tenor', 8],
        ['kanon', 2],
      ],
      B: [],
      b: 'hut',
      tech: [],
      t: 1,
      d: 20,
      vyz: 'utok1',
    },
    boure: {
      a: 'hut',
      A: [
        ['nytar', 10],
        ['beran', 3],
      ],
      B: [['hejno', 14]],
      b: 'priliv',
      tech: [],
      t: 7,
      d: 27,
      boure: 1,
    },
  };
  for (const k of (process.env.K || Object.keys(S_).join(',')).split(',')) {
    const q = S_[k];
    await T.start({
      fs: [q.a, q.b],
      map: process.env.MAP || 'zebra',
      light: { lock: +(process.env.LOCK || 0.85) },
      noAI: true,
      mista: false,
    });
    await T.js(
      ([q]) => {
        app.hold = true;
        const S = app.session,
          W = S.W,
          V = S.V,
          X = W.map.w / 2,
          Z = W.map.h / 2 + 4;
        V.all = true;
        V.terrain.revealAll();
        const P = (l, o, x) =>
          l.forEach(([t, n]) => {
            for (let i = 0; i < n; i++) {
              const u = W.addUnit(t, o, x + (o ? 1 : -1) * ((i / 6) | 0) * 1.5, Z - 3 + (i % 6) * 1.35);
              u.lesk = u.leskMax;
            }
          });
        for (const id of q.tech) W.finishResearch(W.players[0], id, { x: X, z: Z });
        P(q.A, 0, X - (q.od || 4) / 2);
        P(q.B, 1, X + (q.od || 4) / 2);
        if (q.boure) W.boure = 1;
        if (q.vyz) W.finishResearch(W.players[0], q.vyz, { x: X - 6, z: Z - 4 });
        Object.assign(V.cam, { x: X, z: Z, d: q.d, td: q.d });
        for (const u of W.units) if (!u.dead) u.order = { t: 'amove', x: X, z: Z };
        const dt = 0.05;
        for (let i = 0; i < q.t / dt; i++) {
          W.step();
          for (const e of W.events) if (!e.seen) ((e.seen = true), S.on(e));
          V.frame(dt, 1, dt);
          W.events.length = 0;
        }
        V.render();
      },
      [q]
    );
    await p.screenshot({ path: `out/sch_${k}.png`, timeout: 180000 });
  }
};
