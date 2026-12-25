// Transportér ovládaný skutečnou myší: nástup pravým tlačítkem, deska, výsadek na mapě i malé mapě, vyzvednutí, jeden ven, sestřelení
export default async (p, T) => {
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  const prst = process.env.TOUCH === '1';
  await T.start({ map: 'hraz', fs: ['hut', 'priliv'], noAI: true, light: { lock: 1 } });
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    // vojsko na volném místě dál od základny, za skálou v dohledu místo na výsadek
    let best = null;
    for (let z = 10; z < W.map.h - 10; z++)
      for (let x = 12; x < W.map.w - 12; x++) {
        const d = Math.hypot(x - h.x, z - h.z);
        if (d < 16 || d > 30) continue;
        let n = 0;
        for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) if (W.nav.clear[W.nav.idx(x + i, z + j)]) n++;
        if (!best || n > best[0]) best = [n, x, z];
      }
    const [, x, z] = best;
    window.C = W.addUnit('dural', 0, x - 4, z).id;
    window.N = Array.from({ length: 5 }, (_, i) => W.addUnit(i < 4 ? 'nytar' : 'topic', 0, x + (i % 3), z - 1 + (i / 3) * 1.4).id); // prettier-ignore
    window.P = { x, z };
    S.V.cam.x = x;
    S.V.cam.z = z + 1;
    S.V.cam.d = S.V.cam.td = 26;
    S.V.terrain.revealAll?.();
  });
  await T.wait(600);
  /** Bod na obrazovce: jednotka podle id, nebo místo na zemi. */
  const kde = (c) =>
    T.js((c) => {
      const S = app.session,
        e = typeof c === 'number' ? S.W.get(c) : null,
        q = e ? S.V.pos(e) : { x: c.x, y: S.W.map.heightAt(c.x, c.z), z: c.z, h: 0 },
        s = S.V.project(q.x, q.y + (q.h || 0) * 0.5, q.z);
      return [s.x, s.y];
    }, c);
  const klik = async (c, button = 'left') => {
    const [x, y] = await kde(c);
    if (prst) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y, { button });
    await T.wait(250);
  };
  const deska = (i) =>
    T.js((i) => {
      const H = app.session.hud;
      H.sig = '';
      H.refresh();
      const b = [...document.querySelectorAll('.card .cb')][i],
        r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, i);
  const tlacitko = async (i) => {
    const [x, y] = await deska(i);
    if (prst) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
    await T.wait(200);
  };
  const stav = () =>
    T.js(() => {
      const S = app.session,
        c = S.W.get(window.C);
      return { paluba: c?.uv.length, rozkaz: c?.order.t, x: c?.x, z: c?.z, vyber: S.V.sel.size, m: S.input.m?.t || '', kurzor: document.body.dataset.cur }; // prettier-ignore
    });
  await T.sim(3); // nový stroj teprve stoupá, ťuknutí by minulo
  await T.wait(300);
  // vojsko dovnitř pravým tlačítkem (na dotyku ťuknutím)
  await T.js(() => app.session.input.select(window.N));
  await klik(await T.js(() => window.C), 'right');
  await T.sim(9);
  let q = await stav();
  for (let i = 0; i < 40 && q.vyber; i++) {
    await T.wait(250); // výběr se pročistí s nejbližším překreslením panelu, to bez grafické karty trvá i vteřiny
    q = await stav();
  }
  ok(q.paluba === 5 && q.vyber === 0, 'pravé tlačítko na transportér naloží celé vojsko', q);
  await T.wait(500);
  await klik(await T.js(() => window.C));
  await T.wait(500);
  q = await T.js(() => ({ vyber: [...app.session.V.sel].join(), plna: document.querySelectorAll('.info [data-v]').length, volna: document.querySelectorAll('.info .volne').length, text: document.querySelector('.info .qn')?.textContent, karta: [...document.querySelectorAll('.card .cb')].filter((b) => !b.classList.contains('empty') && b.innerHTML.length > 60).length })); // prettier-ignore
  ok(q.plna === 5 && q.volna === 2 && /6 \/ 8/.test(q.text), 'deska ukazuje, kdo je na palubě a kolik zbývá míst', q);
  await T.shot('transport_deska');
  // výsadek: tlačítko a místo na mapě
  await tlacitko(1);
  q = await stav();
  ok(q.m === 'vyloz', 'tlačítko Vysadit čeká na místo', q);
  const cil = await T.js(() => {
    const W = app.session.W,
      c = W.get(window.C);
    for (const [i, j] of [
      [7, 2],
      [7, -2],
      [5, 3],
      [5, -3],
      [3, 3],
    ])
      // prettier-ignore
      if (W.nav.clear[W.nav.idx(c.x + i, c.z + j)] > 1) return { x: c.x + i, z: c.z + j };
    return { x: c.x + 3, z: c.z };
  });
  await klik(cil);
  q = await stav();
  ok(q.rozkaz === 'vyloz' && !q.m, 'kliknutí na mapu dá rozkaz vysadit', q);
  await T.sim(3.4);
  await T.wait(700);
  await T.shot('transport_vysadek');
  await T.sim(5);
  q = await T.js((cil) => ({ paluba: app.session.W.get(window.C).uv.length, vzdal: Math.max(...window.N.map((i) => Math.hypot(app.session.W.get(i).x - cil.x, app.session.W.get(i).z - cil.z))) }), cil); // prettier-ignore
  ok(q.paluba === 0 && q.vzdal < 5, 'všichni jsou venku u cíle', q);
  // vyzvednutí: vybraný transportér a pravé tlačítko na vlastní jednotku
  await T.js(() => app.session.input.select([window.C]));
  await T.wait(300);
  if (prst) {
    await tlacitko(0);
    await klik(await T.js(() => window.N[4]));
  } else await klik(await T.js(() => window.N[4]), 'right');
  await T.sim(5);
  q = await stav();
  ok(q.paluba === 1, 'transportér si pro vybranou jednotku doletí', q);
  // vojsko a stroj ve stejném výběru: Naložit bez dalšího klikání
  await T.js(() => {
    const S = app.session;
    S.input.select([window.C, ...window.N.filter((i) => !S.W.get(i).v)]);
    S.hud.sub = 'dural';
  });
  await tlacitko(0);
  await T.sim(8);
  q = await stav();
  ok(q.paluba === 5 && !q.m, 'společný výběr naloží jedním tlačítkem', q);
  // jeden ven kliknutím na jeho místo
  await T.js(() => app.session.input.select([window.C]));
  await T.wait(400);
  const [mx, my] = await T.js(() => {
    const r = document.querySelectorAll('.info [data-v]')[1].getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  if (prst) await p.touchscreen.tap(mx, my);
  else await p.mouse.click(mx, my);
  await T.sim(0.3);
  q = await stav();
  ok(q.paluba === 4, 'kliknutí na místo pustí jednoho ven', q);
  // výsadek přes malou mapu
  await tlacitko(1);
  await T.js(() => {
    // na dotyku se malá mapa ovládá stejnou událostí jako myší
    const S = app.session,
      r = S.hud.mini.getBoundingClientRect(),
      h = S.W.builds.find((b) => b.owner === 0 && b.def.hq),
      e = { clientX: r.left + (h.x / S.W.map.w) * r.width, clientY: r.top + ((h.z + 5) / S.W.map.h) * r.height };
    S.hud.mini.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, ...e }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, button: 0, ...e }));
  });
  q = await stav();
  ok(q.rozkaz === 'vyloz', 'místo výsadku jde vybrat i na malé mapě', q);
  await T.sim(16);
  q = await T.js(() => {
    const S = app.session,
      h = S.W.builds.find((b) => b.owner === 0 && b.def.hq);
    return { paluba: S.W.get(window.C).uv.length, u: Math.min(...window.N.map((i) => Math.hypot(S.W.get(i).x - h.x, S.W.get(i).z - h.z))) }; // prettier-ignore
  });
  ok(q.paluba === 0 && q.u < 10, 'vysadil u hlavní stavby', q);
  // sestřelení: Dural dosedne, posádka přežije
  await T.js(() => app.session.cmdIds([window.C, ...window.N], { t: 'naloz' }));
  await T.sim(12);
  q = await T.js(() => {
    const S = app.session,
      W = S.W,
      c = W.get(window.C),
      n = c.uv.length;
    S.V.cam.x = c.x;
    S.V.cam.z = c.z + 1;
    W.kill(c, null);
    return { n, zije: window.N.filter((i) => W.get(i)).length, venku: window.N.filter((i) => !W.get(i)?.v).length };
  });
  ok(q.n === 5 && q.zije === 5 && q.venku === 5, 'sestřelený Dural: posádka vyvázla', q);
  await T.wait(900);
  await T.shot('transport_pad');
  console.log('nepovedlo se:', bad);
};
