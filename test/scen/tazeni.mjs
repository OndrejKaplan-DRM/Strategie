// Tažení v obraze: menu, úvod mise, dialog, cíle, příběhové stavby.
export default async (p, T) => {
  const only = process.env.ONLY?.split(',');
  const on = (k) => !only || only.includes(k);
  await p.mouse.click(5, 5);
  await T.wait(800);
  if (on('menu')) {
    await T.js(() => app.toMenu('tazeni'));
    await T.wait(2500);
    await T.shot('taz_menu');
  }
  for (const [id, t, cam] of [
    ['pec', 5, null],
    ['svetla', 6, null],
    ['ladicky', 6, null],
    ['svetlolom', 6, [64, 66]],
  ]) {
    if (!on(id)) continue;
    await T.js((id) => app.startMission(id, 1), id);
    await p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 150000 });
    await T.wait(t * 1000);
    if (cam)
      await T.js((c) => {
        const S = app.session;
        S.V.cam.x = c[0];
        S.V.cam.z = c[1];
        S.V.cam.td = 30;
        S.V.all = true;
      }, cam);
    await T.wait(2500);
    await T.shot('taz_' + id);
    T.log(
      id,
      await T.js(() => ({
        t: +app.session.W.t.toFixed(1),
        cur: app.session.mission.cur?.k,
        q: app.session.mission.q.length,
        goals: app.session.mission.goals.map((g) => g.text),
        err: app.audio.stat.err,
      }))
    );
  }
};
