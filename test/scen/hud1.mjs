export default async (p, T) => {
  await T.start();
  await T.wait(1500);
  await T.shot('h1');
  await T.js(() => {
    const S = app.session,
      W = S.W;
    const hq = W.builds.find((b) => b.owner === 0);
    S.input.select([hq.id]);
    S.p.J = 900;
    S.p.R = 300;
    S.cmd({ t: 'train', type: 'kovar' });
    S.cmd({ t: 'train', type: 'kovar' });
  });
  await T.sim(6);
  await T.wait(1800);
  await T.shot('h2');
  await T.js(() => {
    const S = app.session,
      W = S.W;
    S.input.select(
      W.units
        .filter((u) => u.owner === 0)
        .slice(0, 1)
        .map((u) => u.id)
    );
    S.hud.menu = 'build';
    S.hud.refresh();
    S.input.startPlace('kovarna');
    S.input.mx = 900;
    S.input.my = 330;
  });
  await T.wait(1200);
  await T.shot('h3');
};
