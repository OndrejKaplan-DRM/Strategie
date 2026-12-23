// Zvěř očima hráče: volba ve vlastní hře, kapitola v Kronice, přivedení krotkého zvířete skutečnou myší (TOUCH=1 prstem), karta, dravec
export default async (p, T) => {
  let bad = 0;
  const prst = process.env.TOUCH === '1',
    ok = (c, t, x) => {
      console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
      if (!c) {
        bad++;
        T.errs.push(t);
      }
    },
    klikNa = (sel, text) =>
      p.evaluate(
        ([s, t]) => {
          const b = [...document.querySelectorAll(s)].find((q) => !t || q.textContent.trim().includes(t));
          if (!b) throw new Error('není tlačítko ' + s + ' ' + t);
          b.scrollIntoView({ block: 'nearest' });
          const r = b.getBoundingClientRect(),
            e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!b.contains(e)) throw new Error('překryto: ' + t + ' ← ' + e?.className);
          b.click();
        },
        [sel, text]
      );
  // volba ve vlastní hře
  await T.js(() => {
    localStorage.removeItem('dinferno.bitva');
    app.menu.cfg = null;
    app.menu.open('bitva');
  });
  await T.wait(700);
  await klikNa('.zal button', 'Pravidla');
  let q = await T.js(() => app.menu.cfg.zver);
  ok(q === 1 || q === true, 've vlastní hře zvěř sama od sebe žije', q);
  await klikNa('.prav button', 'Nežije');
  ok(!(await T.js(() => app.menu.cfg.zver)), 'jde vypnout');
  await klikNa('.prav button', 'Žije');
  await T.wait(200);
  await T.shot('zver_pravidla');
  // Kronika
  await T.js(() => app.menu.open('kronika'));
  await T.wait(900);
  await klikNa('.pill, .tab, .zal button, button', 'Zvěř');
  await T.wait(6000);
  await T.shot('zver_kronika');
  q = await T.js(() => {
    const t = [...document.querySelectorAll('.chron .tab')].map((b) => b.getBoundingClientRect()),
      L = document.querySelector('.chron .scroll').getBoundingClientRect();
    return { karet: document.querySelectorAll('.chron .ci').length, presah: Math.max(...t.map((r) => r.right)) - L.right, text: document.querySelector('.chron').textContent.includes('Plachá') }; // prettier-ignore
  });
  ok(q.karet >= 7 && q.text, 'Kronika má kapitolu o zvěři a sedmi druzích', q);
  ok(q.presah < 1, 'záložky Kroniky se vejdou vedle sebe', q.presah);
  await T.js(() => document.querySelectorAll('.chron .ci')[4].click());
  await T.wait(5000);
  await T.shot('zver_kronika2');
  // partie
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, zver: true, light: { lock: 1 } });
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq),
      s = W.stada
        .filter((s) => W.get(s.ids[0]).def.zver === 'krotka')
        .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    window.ZV = s.ids[0];
    window.D = W.units.find((u) => u.owner === 0 && u.def.worker).id;
    S.V.terrain.revealAll?.();
    S.V.cam.x = s.x;
    S.V.cam.z = s.z + 1;
    S.V.cam.d = S.V.cam.td = 24;
  });
  await T.wait(700);
  const kde = (c) =>
      T.js((c) => {
        const S = app.session,
          e = typeof c === 'number' ? S.W.get(c) : null,
          q = e ? S.V.pos(e) : { x: c.x, y: S.W.map.heightAt(c.x, c.z), z: c.z, h: 0 },
          s = S.V.project(q.x, q.y + (q.h || 0) * 0.5, q.z);
        return [s.x, s.y];
      }, c),
    klik = async (c, button = 'left') => {
      const [x, y] = await kde(c);
      if (prst) await p.touchscreen.tap(x, y);
      else await p.mouse.click(x, y, { button });
      await T.wait(250);
    };
  await T.js(() => app.session.input.select([window.D]));
  await klik(await T.js(() => window.ZV), 'right');
  q = await T.js(() => app.session.W.get(window.D).order.t);
  ok(q === 'ochoc', 'pravé tlačítko dělníkem na krotké zvíře ho pošle ochočit', q);
  await T.shot('zver_rozkaz');
  const iridium = await T.js(() => app.session.W.players[0].J);
  await T.sim(28);
  q = await T.js(() => ({ pan: app.session.W.get(window.ZV).zv.pan, rozkaz: app.session.W.get(window.D).order.t }));
  ok(q.pan === 0, 'zvíře si přivyklo', q);
  await T.js(() => {
    const S = app.session,
      z = S.W.get(window.ZV);
    S.V.cam.x = z.x;
    S.V.cam.z = z.z + 1;
  });
  await T.wait(600);
  await klik(await T.js(() => window.ZV));
  await T.wait(500);
  q = await T.js(() => ({
    vyber: [...app.session.V.sel],
    text: document.querySelector('.info')?.textContent.slice(0, 160),
  }));
  ok(q.vyber.includes(await T.js(() => window.ZV)), 'ochočené zvíře jde vybrat a má kartu', q);
  await T.shot('zver_karta');
  await T.sim(40);
  q = await T.js(() => app.session.W.players[0].J);
  ok(q > iridium, 'ochočené zvíře přináší iridium', [iridium, q]);
  // plaché: rozkaz jde skrz na zem, dravec: útok
  await T.js(() => {
    const S = app.session,
      W = S.W,
      s = (d) => W.stada.filter((q) => q.ids.length && W.get(q.ids[0])?.def.zver === d)[0],
      pl = s('placha'),
      dr = s('drava');
    window.PL = pl.ids[0];
    window.DR = dr.ids[0];
    window.V1 = [0, 1, 2].map((i) => W.addUnit('nytar', 0, pl.x + 7.5 + i, pl.z + 1).id);
    S.V.cam.x = pl.x + 3;
    S.V.cam.z = pl.z + 1;
    S.V.cam.d = S.V.cam.td = 30;
    S.input.select(window.V1);
  });
  await T.sim(0.1);
  await T.wait(600);
  await klik(await T.js(() => window.PL), 'right');
  q = await T.js(() => app.session.W.get(window.V1[0]).order.t);
  ok(q !== 'attack' && q !== 'ochoc', 'rozkaz na plaché zvíře vojsko jen pošle na místo', q);
  await T.js(() => {
    const S = app.session,
      W = S.W,
      d = W.get(window.DR);
    window.V2 = [0, 1, 2].map((i) => W.addUnit('nytar', 0, d.x + 7 + i, d.z + 1).id);
    S.V.cam.x = d.x + 3;
    S.V.cam.z = d.z + 1;
    S.input.select(window.V2);
  });
  await T.sim(0.2);
  await T.wait(600);
  await klik(await T.js(() => window.DR), 'right');
  q = await T.js(() => app.session.W.get(window.V2[0]).order.t);
  ok(q === 'attack', 'na dravce se útočí', q);
  await T.js(() => {
    app.session.technika(true);
    app.session.input.select([window.DR]);
  });
  await T.wait(500);
  await T.shot('zver_dravec');
  console.log('nepovedlo se:', bad);
};
