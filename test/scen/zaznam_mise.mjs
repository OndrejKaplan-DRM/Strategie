// Záznam každé zkušební úrovně a první mise se musí otevřít a běžet bez chyby.
export default async (p, T) => {
  const ready = () =>
    p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 90000 });
  await p.mouse.click(5, 5);
  const ids = await T.js(async () => {
    for (const q of [...app.poz.l]) await app.poz.smaz(q.id);
    return ['pec', 'zakladni', 'stredni', 'plna'];
  });
  for (const id of ids) {
    // chyba z 26. 12.: panel úkolů v záznamu nemá rodiče a záznam mise se zastavil hned na začátku
    const jde = await T.js((i) => {
      try {
        app.startMission(i, 1);
        return true;
      } catch (e) {
        return String(e);
      }
    }, id);
    if (jde !== true) {
      T.errs.push(id + ' nejde spustit: ' + jde);
      continue;
    }
    await ready();
    await T.sim(30);
    await T.js(() => app.session.end(false, 'Vzdal ses.'));
    await p.waitForFunction(() => app.state === 'end', null, { timeout: 60000 });
    await p.waitForFunction(() => app.poz.l.some((q) => q.id === 'zaznam-' + app.session.sid), null, {
      timeout: 60000,
    });
    await T.js(() => app.poz.nahraj(app.poz.seznam(true)[0], true));
    await T.wait(500);
    await ready();
    const t0 = await T.js(() => app.session.W.t);
    await T.js(() => {
      app.session.wspeed = 8;
    });
    await p.waitForFunction((t) => app.state === 'end' || app.session.W.t > t + 5, t0, { timeout: 60000 });
    console.log(
      '  ok ',
      id,
      'záznam běží',
      JSON.stringify(await T.js(() => ({ stav: app.state, prehrava: app.session?.replaying })))
    );
  }
};
