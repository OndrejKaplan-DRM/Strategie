// Bunkr (Kasemata): obsazení pravým tlačítkem i z karty, místa na desce, výstup, skupina, střelba a snímek
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    window.B = W.addBuilding('kasemata', 0, Math.round(h.x + 6), Math.round(h.z + 3), 1).id;
    const b = W.get(window.B);
    window.N = Array.from({ length: 6 }, (_, i) => W.addUnit(i < 4 ? 'nytar' : 'topic', 0, b.x - 3 + i, b.z + 4).id);
    S.V.cam.x = b.x;
    S.V.cam.z = b.z + 2;
    S.V.cam.d = S.V.cam.td = 22;
    S.input.select(window.N);
    S.input.assign(1);
    S.input.smart({ x: b.x, z: b.z }, b, { shiftKey: false });
  });
  await T.sim(6);
  await T.wait(900);
  let q = await T.js(() => {
    const S = app.session,
      b = S.W.get(window.B);
    return { uvnitr: b.uv.length, vyber: S.V.sel.size, ven: S.W.units.filter((u) => u.owner === 0 && !u.def.worker).length }; // prettier-ignore
  });
  ok(q.uvnitr === 4 && q.vyber === 2 && q.ven === 2, 'pravé tlačítko pošle čtyři dovnitř, dva zůstanou vybraní', q);
  await T.js(() => app.session.input.select([window.B]));
  await T.wait(700);
  q = await T.js(() => ({ mista: document.querySelectorAll('.info .ps').length, plna: document.querySelectorAll('.info [data-v]').length, text: document.querySelector('.info .qn')?.textContent, karta: [...document.querySelectorAll('.card .cb')].filter((b) => !b.classList.contains('empty') && b.innerHTML.length > 60).length })); // prettier-ignore
  ok(q.mista === 4 && q.plna === 4 && /4 \/ 4/.test(q.text), 'deska ukazuje čtyři obsazená místa', q);
  await T.shot('bunkr_plny');
  await T.js(() => document.querySelectorAll('.info [data-v]')[2].dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }))); // prettier-ignore
  await T.sim(0.3);
  ok(await T.js(() => app.session.W.get(window.B).uv.length === 3), 'kliknutí na místo pustí jednoho ven');
  await T.js(() => {
    const S = app.session,
      b = S.W.get(window.B);
    window.C = [0, 1, 2].map((i) => S.W.addUnit('hejno', 1, b.x + 6.5, b.z - 2 + i * 2).id);
    for (const i of window.C) S.W.get(i).hp = S.W.get(i).hpMax = 600;
  });
  await T.wait(1500);
  await T.shot('bunkr_boj');
  await T.sim(4);
  q = await T.js(() => ({ zdravi: window.C.map((i) => app.session.W.get(i)?.hp ?? 0), posadka: app.session.W.get(window.B).uv.map((u) => u.hp / u.hpMax), bunkr: app.session.W.get(window.B).hp })); // prettier-ignore
  ok(q.zdravi.some((h) => h < 560) && q.posadka.every((h) => h === 1), 'posádka střílí a je v bezpečí', q);
  await T.js(() => {
    for (const i of window.C) if (app.session.W.get(i)) app.session.W.kill(app.session.W.get(i), null);
    app.session.input.select([window.B]);
    app.session.hud.sig = '';
    app.session.hud.refresh();
    app.session.hud.press(0);
  });
  await T.sim(6);
  ok(await T.js(() => app.session.W.get(window.B).uv.length === 4), 'tlačítko Obsadit doplní volné místo');
  await T.js(() => {
    const S = app.session;
    S.input.groups[2] = S.W.get(window.B).uv.map((u) => u.id);
    S.input.recall(2);
  });
  ok(await T.js(() => app.session.V.sel.has(window.B) && app.session.V.sel.size === 1), 'skupina, která je celá uvnitř, vybere bunkr'); // prettier-ignore
  await T.js(() => {
    const S = app.session;
    S.hud.sig = '';
    S.hud.refresh();
    S.hud.press(1);
  });
  await T.sim(0.5);
  ok(await T.js(() => app.session.W.get(window.B).uv.length === 0), 'Vystoupit vyprázdní bunkr');
  console.log('nepovedlo se:', bad);
};
