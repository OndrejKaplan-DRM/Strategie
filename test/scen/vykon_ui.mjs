// Ukazatel výkonu, údaje ke zkopírování, uložené partie stejných pravidel a údaj o sestavení.
export default async (p, T) => {
  const ok = (n, v, x = '') => T.log(v ? '  ok ' : '  CHYBA ', n, x);
  await T.start({ fs: ['hut', 'chor'] });
  await T.js(() => {
    // napodobí 400 snímků bez kreslení, ať zkouška netrvá minuty
    for (let i = 0; i < 400; i++) app.vykon.tick(20 + (i % 10), 6, 0.02);
  });
  await p.keyboard.press('F8');
  await T.js(() => app.vykon.tick(20, 6, 1));
  const box = await T.js(() => document.querySelector('.vykon')?.textContent || '');
  ok('F8 ukáže výkon', /snímků\/s/.test(box) && /jednotek/.test(box), box.split('\n')[0]);
  await T.shot('vykon_hra');
  await p.keyboard.press('F8');
  await T.js(() => app.vykon.tick(20, 6, 1));
  ok('F8 ho schová', await T.js(() => !document.querySelector('.vykon')));
  const text = await T.js(() => app.vykon.text());
  ok('souhrn bitvy je k dispozici', /Poslední bitva: \d+ snímků/.test(text), text.split('\n')[3]);
  const n = await T.js(async () => {
    for (const q of [...app.poz.l]) await app.poz.smaz(q.id);
    app.session.W.t = 30;
    await app.poz.uloz('auto');
    app.session.sid = 'druha';
    await app.poz.uloz('auto');
    return app.poz.seznam().length;
  });
  ok('druhé uložení nesmaže první', n === 2, n);
  await T.js(() => {
    app.hold = true;
    app.pause();
    app.menu.open('nastaveni', () => app.menu.open('pauza'));
    document.querySelector('.sets').scrollTop = 1e5;
  });
  await p.waitForTimeout(700);
  ok(
    'nastavení z pauzy leží nad ovládacím panelem',
    await T.js(() => {
      const b = [...document.querySelectorAll('.sets button')].at(-1),
        r = b.getBoundingClientRect(),
        q = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return q === b;
    })
  );
  await p.screenshot({ path: 'out/vykon_nast.png', timeout: 180000 });
  ok('nastavení ukazuje údaje', await T.js(() => /Grafika/.test(document.querySelector('.mereni')?.textContent)));
  await T.js(() => app.menu.open('ohre'));
  ok(
    'O hře má verzi a sestavení',
    await T.js(() =>
      /Verze \d+\.\d+\.\d+, sestavení \d{4}-\d\d-\d\d/.test(document.querySelector('.about').textContent)
    )
  );
};
