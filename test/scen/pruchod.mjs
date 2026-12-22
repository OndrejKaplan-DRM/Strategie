// Průchod tažením ve stránce: přeskočení řeči, cíle, uložení a načtení mise, výhra, další mise, závěr, prohra.
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t) => {
    console.log(c ? '  ✓' : '  ✗ CHYBA', t);
    if (!c) {
      bad++;
      T.errs.push('NEPROŠLO ' + t);
    }
  };
  const game = () =>
      p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 150000 }),
    st = () =>
      T.js(() => {
        const S = app.session,
          W = S.W;
        let h = 0;
        for (const u of W.units)
          h = (h * 31 + Math.round(u.x * 100) * 7 + Math.round(u.z * 100) + Math.round(u.hp * 10)) % 1e9;
        return {
          tick: W.tick,
          h,
          n: W.units.length,
          J: Math.round(W.players[0].J),
          goals: S.mission.goals.map((g) => g.id + (g.done ? '+' : '-')).join(' '),
        };
      });
  await p.mouse.click(5, 5);
  await T.js(async () => {
    localStorage.removeItem('dinferno.tazeni');
    for (const q of [...app.poz.l]) await app.poz.smaz(q.id);
  });
  await T.js(() => app.toMenu('tazeni'));
  await T.wait(1200);
  ok(await T.js(() => document.querySelectorAll('.mi').length === 4), 'nabídka má 4 mise');
  await p.keyboard.press('Enter');
  await game().catch(() => 0);
  ok(await T.js(() => app.session?.mission?.def.id === 'pec'), 'Enter v nabídce spustí první misi');
  await p.waitForFunction(() => app.session.mission.cur, null, { timeout: 30000 });
  ok(
    await T.js(() => !document.querySelector('.dlg').hidden && app.session.hud.pn.textContent === 'Velitelka Halden'),
    'mluvčí je v dialogu i v portrétu'
  );
  await p.keyboard.press('Enter');
  await T.wait(500);
  ok(await T.js(() => document.querySelector('.dlg').hidden), 'Enter dialog zavře');
  // skutečné rozkazy: výběr dělníků a oprava pravým tlačítkem
  await T.js(() => {
    const S = app.session,
      ids = S.W.units.filter((u) => u.type === 'kovar').map((u) => u.id);
    S.cmdIds(ids, { t: 'repair', id: S.mission.hq });
  });
  await T.sim(28);
  await T.wait(900);
  ok(await T.js(() => app.session.mission.goals.find((g) => g.id === 'opr').done), 'oprava Konvertoru splní první cíl');
  await T.shot('pruchod_cil');
  await T.js(() => {
    const S = app.session;
    S.cmdIds([S.mission.hq], { t: 'train', type: 'kovar' });
  });
  await T.sim(20);
  const a = await st();
  await T.js(() => {
    app.hold = true;
  });
  const a2 = await st(),
    id = await T.js(() => app.poz.uloz('pozice', 'Zkouška mise'));
  ok(!!id, 'mise se uloží');
  await T.js(() => {
    app.hold = false;
    app.toMenu('pozice');
  });
  await T.wait(2500);
  await T.shot('pruchod_pozice');
  await T.js(() => {
    return app.poz.nahraj(app.poz.seznam()[0]);
  });
  await T.wait(600);
  await p.waitForFunction(() => app.session?.opened && app.state === 'game', null, { timeout: 90000 });
  const b = await T.js(() => {
    app.hold = true;
    return app.session.li + '/' + app.session.log.length;
  });
  const b2 = await st();
  T.log('před', a2, 'po', b2, b, a.tick);
  await T.js(() => {
    app.hold = false;
    app.last = performance.now();
  });
  ok(b2.goals === a2.goals && b2.tick - a2.tick < 12 && b2.n === a2.n, 'načtená mise má stejné cíle, jednotky i čas');
  await game();
  await T.js(() => {
    app.session.mission.q.length = 0;
    app.session.mission.cur = null;
    app.session.mission.win();
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 60000 });
  await T.wait(900);
  await T.shot('pruchod_vyhra');
  ok(
    await T.js(() => [...document.querySelectorAll('.mid button')].some((b) => b.textContent === 'Další mise')),
    'po výhře se nabídne další mise'
  );
  await T.js(() => [...document.querySelectorAll('.mid button')].find((b) => b.textContent === 'Další mise').click());
  await T.wait(2500);
  ok(
    await T.js(
      () => document.querySelector('.mi.on b')?.textContent.startsWith('2.') && !document.querySelector('.go').disabled
    ),
    'druhá mise je odemčená a vybraná'
  );
  await T.js(() => app.startMission('ladicky', 1));
  await game();
  await T.js(() => {
    const S = app.session;
    S.W.kill(S.W.get(S.mission.ut), null);
  });
  await T.sim(0.5);
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 90000 });
  await T.wait(600);
  ok(
    await T.js(() => /utichly/.test(document.querySelector('.mid p').textContent)),
    'smrt Seven je prohra s vysvětlením'
  );
  await T.shot('pruchod_prohra');
  await T.js(() => app.startMission('svetlolom', 0));
  await game();
  await T.js(() => {
    const S = app.session,
      b = S.W.get(S.mission.bid);
    S.W.kill(
      b,
      S.W.units.find((u) => u.owner === 0)
    );
  });
  await T.sim(1);
  await T.wait(1500);
  ok(
    await T.js(() => !app.session.W.light.stop && app.session.mission.goals.length === 2),
    'po zničení Gyrostatu se hne světlo a přibude cíl'
  );
  await T.js(() => {
    app.session.mission.q.length = 0;
    app.session.mission.cur = null;
    app.session.mission.win();
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 60000 });
  await T.js(() =>
    [...document.querySelectorAll('.mid button')].find((b) => b.textContent === 'Konec tažení')?.click()
  );
  await T.wait(3000);
  await T.shot('pruchod_zaver');
  ok(await T.js(() => /přistála jedna loď/.test(document.querySelector('#ui').textContent)), 'závěr tažení');
  T.log('nepovedlo se:', bad);
};
