// Snímek ze zkoušky: rozehraje partii počítačů a vyfotí největší bitvu. A=hut B=priliv MAP=hraz SEM=1 ZAKLAD=1 (A staví jen základní jednotky)
// OD=480 (nejdřív v které vteřině) MEZ=12 (jak velká srážka stačí) N=jméno
export default async (p, T) => {
  const E = process.env,
    a = E.A || 'hut',
    b = E.B || 'priliv';
  await T.start({
    map: E.MAP || 'hraz',
    seed: +(E.SEM || 1),
    watch: true,
    mista: true,
    zver: true,
    udalosti: true,
    players: [a, b].map((f, i) => ({
      faction: f,
      color: i ? 1 : 0,
      team: i,
      start: i * (['kotel', 'lambda'].includes(E.MAP) ? 2 : 1),
      human: false,
      name: i ? 'Výzkum i technika' : E.ZAKLAD ? 'Jen základní jednotky' : 'Soupeř',
      diff: +(E.UROVEN || 2),
    })),
  });
  const r = await T.js(
    ([zaklad, od, mez]) => {
      const S = app.session,
        W = S.W;
      if (zaklad) {
        const q = W.ai[0];
        q.D = { ...q.D, lab: 0 };
        q.plan = q.plan.filter(([t]) => ![q.F.lab, q.F.tech, q.F.air].includes(t));
      }
      const krok = (s) => {
        for (let i = 0; i < s * 20 && !W.over; i++) {
          W.step();
          S.drain();
          W.events.length = 0;
        }
        S.evq.length = 0;
      };
      krok(od);
      // největší srážka: co nejvíc jednotek obou stran do deseti polí od sebe
      let nej = null;
      for (let k = 0; k < 240 && !W.over; k++) {
        krok(1);
        const v = [0, 1].map((o) => W.units.filter((u) => !u.dead && u.owner === o && !u.def.worker && !u.def.naklad));
        for (const u of v[0]) {
          const bl = v.map((l) => l.filter((q) => Math.hypot(q.x - u.x, q.z - u.z) < 9)),
            n = Math.min(bl[0].length, bl[1].length * 1.6);
          if (n > (nej?.n ?? 0)) {
            const vse = [...bl[0], ...bl[1]];
            nej = {
              n,
              t: W.t,
              x: vse.reduce((s, q) => s + q.x, 0) / vse.length,
              z: vse.reduce((s, q) => s + q.z, 0) / vse.length,
            };
          }
        }
        if (nej && nej.n >= mez && nej.t === W.t) break;
      }
      if (!nej) return null;
      krok(1.5);
      const V = S.V;
      app.hold = true;
      V.all = true;
      V.terrain.revealAll?.();
      V.cam.x = nej.x;
      V.cam.z = nej.z;
      V.cam.d = V.cam.td = 27;
      for (let i = 0; i < 12; i++) S.frame(0.05);
      return {
        t: W.t,
        n: nej.n,
        voj: [0, 1].map((o) => W.armyValue(o)),
        vyzkum: W.players.slice(0, 2).map((q) => [...q.tech].length),
        slozeni: [0, 1].map((o) => {
          const c = {};
          for (const u of W.units)
            if (!u.dead && u.owner === o && !u.def.worker) c[u.def.name] = (c[u.def.name] || 0) + 1;
          return c;
        }),
      };
    },
    [E.ZAKLAD === '1', +(E.OD || 480), +(E.MEZ || 12)]
  );
  T.log(r);
  await T.shot(E.N || 'souboj');
};
