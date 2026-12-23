export default async (p, T) => {
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.sim(4);
  await T.js(() => {
    const S = app.session,
      w = S.W.units.find((u) => u.owner === 0);
    S.input.select([w.id]);
  });
  await T.wait(1500);
  await T.shot('tel_' + process.env.N);
};
