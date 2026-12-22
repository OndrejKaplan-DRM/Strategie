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
  await click('Vlastní hra', '.menu button');
  await T.wait(900);
  await click('^Benthos$', '.menu button');
  await T.wait(300);
  await click('Do boje', '.menu button');
  await p.waitForFunction(
    () => window.__dinferno.state === 'game' && window.__dinferno.session?.opened && !window.__dinferno.busy,
    null,
    { timeout: 120000 }
  );
  await T.wait(5000);
  const o = await g(() => {
    const a = window.__dinferno,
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
  ok(o.zvuk === 'running' && o.bufs.includes('zvuky') && !o.err.length, 'zvuky načtené', o);
  ok(o.hudba && o.hudba[1] > 0 && !o.hudba[2], 'hudba hraje', o.hudba);
  await p.keyboard.press('h');
  await p.keyboard.press('q');
  await T.wait(700);
  ok(
    await g(() => window.__dinferno.session.W.builds.find((b) => b.owner === 0).queue.length > 0),
    'H a Q vyrábí dělníka'
  );
  await p.screenshot({ path: 'out/ostra.png', timeout: 120000 });
  // technický pohled a uložené hry v ostrém sestavení
  await p.keyboard.down('Alt');
  await p
    .waitForFunction(() => window.__dinferno.session.V.tech.k > 0.9, null, { timeout: 30000 })
    .then(() => ok(true, 'levý Alt rozsvítí technický pohled'))
    .catch(() => ok(false, 'levý Alt rozsvítí technický pohled'));
  await p.keyboard.up('Alt');
  const kam = await g(() => window.__dinferno.poz.zkouska());
  ok(kam === 'databáze', 'hry se ukládají do databáze prohlížeče', kam);
  await p.keyboard.press('F5');
  await p.waitForFunction(() => window.__dinferno.poz.l.some((q) => q.typ === 'rychla'), null, { timeout: 30000 });
  const tik = await g(() => window.__dinferno.poz.l.find((q) => q.typ === 'rychla').tick);
  await T.wait(4000);
  await g(() => {
    window.__stara = window.__dinferno.session;
  });
  await p.keyboard.press('F9');
  await p.waitForFunction(
    () => {
      const a = window.__dinferno;
      return a.state === 'game' && a.session?.opened && !a.busy && a.session !== window.__stara;
    },
    null,
    { timeout: 120000 }
  );
  const po = await g(() => window.__dinferno.session.W.tick);
  ok(po >= tik && po - tik < 60, 'F5 a F9 vrátí partii na uložené místo', [tik, po]);
  console.log('nepovedlo se:', bad);
};
