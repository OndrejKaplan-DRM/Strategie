export default async (p, T) => {
  await T.start();
  await T.js(() => {
    const S = app.session,
      W = S.W;
    S.p.J = 5000;
    S.p.R = 3000;
    S.input.select(
      W.units
        .filter((u) => u.owner === 0)
        .slice(0, 1)
        .map((u) => u.id)
    );
    S.input.startPlace('kotelna');
    S.input.mx = 1010;
    S.input.my = 430;
  });
  await T.wait(1500);
  await T.shot('p1');
  await T.js(() => {
    app.session.input.mx = 1100;
    app.session.input.my = 200;
  });
  await T.wait(900);
  await T.shot('p2');
};
