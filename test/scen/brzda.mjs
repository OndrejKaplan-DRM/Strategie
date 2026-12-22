// Čtvrtá mise zblízka: Brzda v kráteru, boj, zničení, rozjezd světla.
export default async (p, T) => {
  await p.mouse.click(5, 5);
  await T.js(() => app.toMenu('tazeni', 3));
  await T.wait(1800);
  await T.shot('taz_menu4');
  await T.js(() => app.startMission('svetlolom', 1));
  await p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 150000 });
  await T.wait(2500);
  await T.js(() => {
    const S = app.session;
    S.mission.wait = 99;
    S.mission.cur = null;
    S.hud.dialog(null);
    S.hud.unbanner();
    S.V.all = true;
    S.V.terrain.revealAll();
    for (let i = 0; i < 12; i++) {
      S.mission.unit('nytar', 0, 70 + (i % 4), 72 + (i >> 2));
    }
    for (let i = 0; i < 4; i++) S.mission.unit('beran', 0, 68 + i * 2, 70);
  });
  await T.sim(3);
  await T.js(() => {
    const S = app.session;
    S.V.cam.x = 64;
    S.V.cam.z = 66;
    S.V.cam.d = S.V.cam.td = 25;
  });
  await T.wait(2500);
  await T.shot('brzda1');
  await T.js(() => {
    const S = app.session,
      b = S.W.get(S.mission.bid);
    b.hp = 60;
  });
  await T.sim(2.4);
  await T.wait(700);
  await T.shot('brzda2');
  await T.wait(5000);
  await T.shot('brzda3');
  T.log(
    await T.js(() => ({
      g: app.session.mission.goals.map((q) => q.text + (q.done ? ' ✓' : '')),
      box: app.session.mission.q.length,
    }))
  );
};
