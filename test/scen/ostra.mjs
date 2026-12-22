// Ostrá verze (přes web i z disku): start skutečnou myší, zvuk, hra, uložení. URL=... node tools/play.mjs test/scen/ostra.mjs
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  const g = (f) => p.evaluate(f);
  const click = async (re, sel = 'button') => {
    const q = await p.evaluate(
      ([re, sel]) => {
        const b = [...document.querySelectorAll(sel)].find(
          (e) => new RegExp(re).test(e.textContent) && e.getBoundingClientRect().width > 2
        );
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return [r.left + Math.min(60, r.width / 2), r.top + r.height / 2];
      },
      [re, sel]
    );
    if (!q) throw new Error('není tlačítko ' + re);
    await p.mouse.move(...q);
    await p.mouse.click(...q);
  };
  ok(await g(() => typeof window.app === 'undefined' || !window.app.begin), 'vývojové rozhraní není venku');
  await T.wait(1500);
  await click('Bitva', '.menu button');
  await T.wait(900);
  await click('^Příliv$', '.menu button');
  await T.wait(300);
  await click('Do boje', '.menu button');
  await p.waitForFunction(
    () => window.__svetlolom.state === 'game' && window.__svetlolom.session?.opened && !window.__svetlolom.busy,
    null,
    { timeout: 120000 }
  );
  await T.wait(5000);
  const o = await g(() => {
    const a = window.__svetlolom,
      u = a.audio;
    return {
      f: a.session.p.faction,
      zvuk: u.ctx?.state,
      bufs: Object.keys(u.buf),
      err: u.stat.err,
      hudba: u.mus && [u.mus.n, +u.mus.a.currentTime.toFixed(1), u.mus.a.error?.code || 0],
    };
  });
  ok(o.f === 'priliv', 'myší zvolený národ', o.f);
  ok(
    o.zvuk === 'running' && o.bufs.includes('zvuky') && o.bufs.includes('hlas_priliv') && !o.err.length,
    'zvuky a hlasy načtené',
    o
  );
  ok(o.hudba && o.hudba[1] > 0 && !o.hudba[2], 'hudba hraje', o.hudba);
  await p.keyboard.press('h');
  await p.keyboard.press('q');
  await T.wait(700);
  ok(
    await g(() => window.__svetlolom.session.W.builds.find((b) => b.owner === 0).queue.length > 0),
    'H a Q vyrábí dělníka'
  );
  await p.screenshot({ path: 'out/ostra.png', timeout: 120000 });
  console.log('nepovedlo se:', bad);
};
