// Ovládání skutečnou myší a klávesnicí: výběr, rozkazy, stavba, skupiny, minimapa, pauza.
export default async (p, T) => {
  const ok = (n, v, x = '') => {
    T.log((v ? '  ok  ' : 'CHYBA ') + n, x);
    if (!v) T.errs.push('neprošlo: ' + n);
  };
  await T.start({ fs: ['hut', 'hut'], d: 0 });
  await T.js(() => {
    app.set.v.okraj = false;
    app.quality.tick = () => 0;
    app.E.scale = 0.35;
    app.E.size(innerWidth, innerHeight, 1);
    app.session.V.cam.d = app.session.V.cam.td = 34;
  });
  const at = (sel) =>
      T.js((sel) => {
        const S = app.session,
          W = S.W, // eslint-disable-line no-unused-vars -- používá ho výraz v sel
          V = S.V,
          e = eval(sel);
        const q = V.pos(e),
          s = V.project(q.x, q.y + (e.kind === 'b' ? 0.8 : q.h * 0.4), q.z);
        return { x: s.x, y: s.y, id: e.id };
      }, sel),
    sel = () => T.js(() => [...app.session.V.sel].map((i) => app.session.W.get(i)?.type)),
    ord = (id) =>
      T.js((id) => {
        const u = app.session.W.get(id);
        return { t: u.order.t, q: u.queue.length, x: u.order.x, z: u.order.z };
      }, id);
  await T.wait(700);
  let u = await at('W.units.find((u) => u.owner === 0)');
  await p.mouse.click(u.x, u.y);
  await T.wait(200);
  ok('klik vybere dělníka', (await sel()).join() === 'kovar', await sel());
  await T.js(() => {
    app.session.p.J = 3000;
    app.session.p.R = 2000;
  });
  await p.mouse.click(880, 600, { button: 'right' });
  await T.wait(150);
  let o = await ord(u.id);
  ok('pravé tlačítko dá rozkaz jít', o.t === 'move', o);
  await p.keyboard.down('Shift');
  await p.mouse.click(900, 560, { button: 'right' });
  await p.keyboard.up('Shift');
  await T.wait(150);
  o = await ord(u.id);
  ok('Shift řadí rozkazy', o.q >= 1, o);
  await p.mouse.move(330, 90);
  await p.mouse.down();
  await p.mouse.move(700, 400, { steps: 4 });
  await p.mouse.move(1210, 640, { steps: 4 });
  await T.wait(120);
  ok('rámeček výběru je vidět', await T.js(() => !document.querySelector('.selbox').hidden));
  await p.mouse.up();
  await T.wait(200);
  let s = await sel();
  ok('tažením se vyberou jednotky', s.length >= 5 && s.every((q) => q === 'kovar'), s.length);
  await p.keyboard.press('Control+Digit1');
  await p.mouse.click(1210, 150);
  await T.wait(100);
  ok('klik do prázdna zruší výběr', (await sel()).length === 0, await sel());
  await p.keyboard.press('Digit1');
  await T.wait(120);
  ok('skupina 1 se vyvolá', (await sel()).length === s.length);
  ok('lišta skupin ukazuje skupinu', await T.js(() => document.querySelectorAll('.groups .g').length === 1));
  await p.keyboard.press('KeyH');
  await T.wait(150);
  ok('H vybere hlavní stavbu', (await sel()).join() === 'pec');
  await p.keyboard.press('KeyQ');
  await T.wait(100);
  ok('Q zařadí dělníka', await T.js(() => app.session.hud.sel[0].queue.length === 1));
  const r = await T.js(() => {
    const e = document.querySelector('.qu .q'),
      b = e?.getBoundingClientRect();
    return b && { x: b.x, y: b.y };
  });
  ok('fronta je v panelu', !!r);
  if (r) {
    await p.mouse.click(r.x + 10, r.y + 10);
    await T.wait(120);
    ok('klik do fronty zruší', await T.js(() => app.session.hud.sel[0].queue.length === 0));
  }
  await p.keyboard.press('Digit1');
  await p.keyboard.press('KeyQ');
  await T.wait(80);
  ok('Q u dělníka otevře stavby', await T.js(() => app.session.hud.menu === 'build'));
  await p.keyboard.press('KeyW');
  await T.wait(80);
  ok('W zvolí Kotelnu', await T.js(() => app.session.input.placing === 'kotelna'));
  const pl = await T.js(async () => {
    const S = app.session;
    const hq = S.W.builds.find((b) => b.owner === 0);
    for (let r = 4; r < 12; r++)
      for (let a = 0; a < 6.28; a += 0.3) {
        const x = hq.x + Math.cos(a) * r,
          z = hq.z + Math.sin(a) * r,
          y = S.W.map.heightAt(x, z),
          q = S.V.project(x, y, z);
        if (q.x < 300 || q.x > 1200 || q.y < 90 || q.y > 600) continue;
        S.input.mx = q.x;
        S.input.my = q.y;
        S.input.updatePlace();
        if (S.V.place.ok) return { x: q.x, y: q.y };
      }
    return null;
  });
  await p.mouse.move(pl.x, pl.y);
  await T.wait(120);
  await p.mouse.click(pl.x, pl.y);
  await T.wait(200);
  ok(
    'stavba je zadaná',
    await T.js(() => app.session.W.units.some((u) => u.order.t === 'build' && u.order.type === 'kotelna'))
  );
  ok('po položení režim skončí', await T.js(() => !app.session.input.placing));
  await T.sim(30);
  ok('Kotelna stojí', await T.js(() => app.session.W.builds.some((b) => b.type === 'kotelna' && b.ready)));
  await T.js(() => {
    const S = app.session,
      h = S.W.builds[0];
    for (let i = 0; i < 6; i++) S.W.addUnit('nytar', 0, h.x + 5 + i * 0.9, h.z + 5);
    S.W.addUnit('hejno', 1, h.x + 1, h.z + 9).order = { t: 'hold' };
  });
  await p.keyboard.press('F2');
  await T.wait(150);
  s = await sel();
  ok('F2 vybere vojsko', s.length === 6 && s[0] === 'nytar', s);
  await T.js(() => app.session.input.center([...app.session.V.sel]));
  await T.wait(500);
  await p.keyboard.press('KeyA');
  await T.wait(60);
  ok(
    'A zapne útok s postupem',
    await T.js(() => app.session.input.m?.t === 'amove' && document.body.dataset.cur === 'attack')
  );
  await p.mouse.click(800, 330);
  await T.wait(100);
  ok(
    'útok s postupem je zadaný',
    await T.js(() => app.session.hud.sel.every((u) => u.order.t === 'amove' || u.order.t === 'attack'))
  );
  const e = await at("W.units.find((u) => u.type === 'hejno')").catch(() => null);
  if (e) {
    await p.mouse.click(e.x, e.y, { button: 'right' });
    await T.wait(80);
    ok(
      'pravé na nepřítele útočí',
      await T.js(() => app.session.hud.sel.filter((u) => u.order.t === 'attack').length >= 5)
    );
  }
  await p.keyboard.press('KeyS');
  await T.wait(60);
  ok('S zastaví', await T.js(() => app.session.hud.sel.every((u) => u.order.t === 'idle' || u.order.t === 'attack')));
  await p.keyboard.press('KeyD');
  await T.wait(60);
  ok('D drží pozici', await T.js(() => app.session.hud.sel.every((u) => u.order.t === 'hold')));
  const mm = await T.js(() => {
    const r = document.querySelector('.mini').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await p.mouse.click(mm.x, mm.y);
  await T.wait(100);
  ok(
    'minimapa přesune kameru',
    await T.js(() => Math.abs(app.session.V.cam.x - 48) < 3 && Math.abs(app.session.V.cam.z - 48) < 3)
  );
  await p.mouse.click(mm.x, mm.y, { button: 'right' });
  await T.wait(80);
  ok(
    'pravé v minimapě pošle vojsko',
    await T.js(() => app.session.hud.sel[0].order.t === 'move' && Math.abs(app.session.hud.sel[0].order.x - 48) < 3)
  );
  await p.mouse.click(700, 800, { button: 'right' });
  await T.wait(60);
  ok('klik na desku nejde do světa', await T.js(() => Math.abs(app.session.hud.sel[0].order.x - 48) < 3));
  await p.keyboard.press('KeyP');
  await T.wait(100);
  const t0 = await T.js(() => app.session.W.t);
  await T.wait(700);
  ok('P zastaví čas', t0 === (await T.js(() => app.session.W.t)));
  await p.keyboard.press('KeyP');
  await T.wait(700);
  ok('P čas pustí', t0 < (await T.js(() => app.session.W.t)));
  await p.keyboard.press('Escape');
  await T.wait(200);
  ok('Esc otevře pauzu', await T.js(() => app.state === 'pause' && !!document.querySelector('.mid')));
  await p.keyboard.press('Escape');
  await T.wait(200);
  ok('Esc pauzu zavře', await T.js(() => app.state === 'game'));
  await p.mouse.move(700, 300);
  await p.mouse.wheel(0, -300);
  await T.wait(300);
  ok('kolečko přiblíží', await T.js(() => app.session.V.cam.td < 33));
  // ostatní klávesy z registru (src/ui/ovladani.js)
  await p.keyboard.press('KeyH');
  ok('H vybere hlavní stavbu', (await sel()).join() === 'pec');
  await T.js(() => app.session.V.sel.clear());
  await p.keyboard.press('KeyB');
  await T.wait(100);
  ok(
    'B otevře stavby a vezme volného dělníka',
    (await T.js(() => app.session.hud.menu)) === 'build' && (await sel()).join() === 'kovar'
  );
  await p.keyboard.press('Escape');
  await T.wait(100);
  ok('Esc nabídku staveb zavře a hra běží', await T.js(() => !app.session.hud.menu && app.state === 'game'));
  await p.keyboard.press('KeyG');
  ok(
    'G přepne ukazatele zdraví',
    await T.js(() => app.set.get('zdravi') === 'vsechny' && app.session.V.barsAll === 'all')
  );
  await p.keyboard.press('KeyG');
  await p.keyboard.press('KeyG');
  ok('třetí G se vrátí na začátek', await T.js(() => app.set.get('zdravi') === 'zranene'));
  const vykon = await T.js(() => app.set.get('ukazatel'));
  await p.keyboard.press('F8');
  ok('F8 přepne ukazatel výkonu', vykon !== (await T.js(() => app.set.get('ukazatel'))));
  await p.keyboard.press('F8');
  const vyska = await T.js(() => app.session.V.cam.td);
  await p.keyboard.press('NumpadSubtract');
  ok('mínus na numerické klávesnici oddálí', (await T.js(() => app.session.V.cam.td)) > vyska);
};
