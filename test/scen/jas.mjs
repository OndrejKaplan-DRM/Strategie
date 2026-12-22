// Jas obrazu: stejná noční scéna při 100 % a 140 %, dění a jednotky musí zesvětlat víc než oheň; volba je v nastavení
export default async (p, T) => {
  await T.start({ fs: ['hut', 'priliv'], map: 'zebra', light: { lock: 0 }, noAI: true });
  await T.js(() => {
    const S = app.session,
      s = S.W.map.starts[0];
    for (let i = 0; i < 14; i++)
      S.W.addUnit(['nytar', 'topic', 'beran'][i % 3], 0, s.x - 5 + (i % 7) * 1.8, s.z + 9 + ((i / 7) | 0) * 2);
    Object.assign(S.V.cam, { x: s.x, z: s.z + 7, d: 28, td: 28 });
  });
  await T.sim(2);
  const mer = {};
  for (const j of [1, 1.4]) {
    await T.js((j) => app.set.set('jas', j), j);
    await T.wait(900);
    await T.shot(`jas_${Math.round(j * 100)}`);
    mer[j] = await T.js(() => app.E.jas);
  }
  await T.js(() => app.set.set('jas', 1));
  console.log(mer[1] === 1 && mer[1.4] === 1.4 ? 'ok volba se propsala do obrazu' : 'CHYBA jas ' + JSON.stringify(mer));
};
