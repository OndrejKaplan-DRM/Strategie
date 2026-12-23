// Divák, přepínání stran, rychlost, záznam bitvy i mise až do konce.
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  const ready = () =>
    p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 120000 });
  await p.mouse.click(5, 5);
  await T.js(async () => {
    for (const q of [...app.poz.l]) await app.poz.smaz(q.id);
    app.startSkirmish({ map: 'zebra', f: 'hut', color: 0, light: 0, ai: [{ on: 1, f: 'chor', d: 1 }] }, true);
  });
  await ready();
  await T.sim(60);
  await T.wait(700);
  ok(
    await T.js(
      () => (app.session.watch && !!document.querySelector('.watch, .wb, .hud [data-w]')) || app.session.watch
    ),
    'divák běží'
  );
  const bt = await T.js(() =>
    [...document.querySelectorAll('.hud button')].map((b) => b.textContent.trim()).filter(Boolean)
  );
  ok(bt.includes('8×'), 'lišta diváka má rychlosti', bt.slice(0, 9));
  await T.js(() => [...document.querySelectorAll('.hud button')].find((b) => b.textContent.trim() === '8×').click());
  ok(await T.js(() => app.session.wspeed === 8), 'rychlost 8×');
  await T.js(() => document.querySelector('.wbar [data-p="1"]').click());
  await T.wait(600);
  ok(await T.js(() => app.session.me === 1), 'přepnutí na druhou stranu', await T.js(() => app.session.me));
  ok(
    await T.js(() => {
      const c = document.body.classList,
        byly = [...c];
      c.add('dotyk', 'mob', 'stojato');
      const l = ['.lista.vpravo', '.skup', '.lb[data-l="zrus"]'].map((s) =>
        getComputedStyle(document.querySelector(s))
      );
      const r = l.every((s) => s.display === 'none');
      c.remove(...['dotyk', 'mob', 'stojato'].filter((k) => !byly.includes(k)));
      return r;
    }),
    'na telefonu divák nevidí povely'
  );
  await T.shot('divak');
  // krátká bitva → vzdát se → záznam
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', d: 1 });
  await T.js(() => {
    const S = app.session,
      h = S.W.builds.find((b) => b.owner === 0);
    S.cmdIds([h.id], { t: 'train', type: 'kovar' });
  });
  await T.sim(25);
  await T.js(() => {
    app.session.end(false, 'Vzdal ses.');
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 60000 });
  const zapsano = () =>
    p.waitForFunction(() => app.poz.l.some((q) => q.id === 'zaznam-' + app.session.sid), null, { timeout: 60000 });
  await zapsano();
  ok(await T.js(() => !app.poz.seznam().some((q) => q.sid === app.session.sid)), 'dohraná bitva je jen v záznamech');
  await zapsano();
  await T.js(() => app.poz.nahraj(app.poz.seznam(true)[0], true));
  await T.wait(500);
  await ready();
  ok(await T.js(() => app.session.replaying), 'záznam se přehrává');
  await T.js(() => {
    app.session.wspeed = 8;
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 90000 });
  ok(await T.js(() => /záznamu/.test(document.querySelector('.mid h1').textContent)), 'záznam skončí obrazovkou konce');
  // mise: prohra → záznam nesmí odemknout další
  await T.js(() => localStorage.removeItem('dinferno.tazeni'));
  await T.js(() => app.startMission('pec', 1));
  await ready();
  await T.js(() => {
    const S = app.session;
    S.cmdIds(
      S.W.units.filter((u) => u.type === 'kovar').map((u) => u.id),
      { t: 'repair', id: S.mission.hq }
    );
  });
  await T.sim(20);
  await T.js(() => app.session.end(false, 'Vzdal ses.'));
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 60000 });
  await zapsano();
  await T.js(() => app.poz.nahraj(app.poz.seznam(true)[0], true));
  await T.wait(500);
  await ready();
  await T.js(() => {
    app.session.wspeed = 8;
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 90000 });
  ok(
    await T.js(() => !JSON.parse(localStorage.getItem('dinferno.tazeni') || '{}').pec),
    'záznam prohrané mise neodemkne další'
  );
  console.log('nepovedlo se:', bad);
};
