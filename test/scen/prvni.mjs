// Co hráč uvidí jako první: hlavní nabídka, tažení a začátek první mise.
export default async (p, T) => {
  await T.wait(4000);
  await T.shot('prvni_1');
  await T.js(() => app.menu.open('tazeni'));
  await T.wait(3000);
  await T.shot('prvni_2');
  await T.js(() => (app.startMission ? app.startMission('pec', 1) : app.mission('pec', 1)));
  await p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.hold && !app.busy, null, {
    timeout: 120000,
  });
  await T.wait(6000);
  await T.shot('prvni_3');
};
