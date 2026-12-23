// Vlastní hra: stránka s hráči a pravidly, týmy, druhy hry s cílem, zásoby, strop, terén a výhra podle cíle
export default async (p, T) => {
  const ok = (v, t) => console.log(v ? 'ok' : 'CHYBA', t);
  const klik = (sel, text) =>
    p.evaluate(
      ([s, t]) => {
        const b = [...document.querySelectorAll(s)].find((q) => !t || q.textContent.includes(t));
        if (!b) throw new Error('není tlačítko ' + s + ' ' + t);
        b.scrollIntoView({ block: 'nearest' });
        const r = b.getBoundingClientRect(),
          e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!b.contains(e)) throw new Error('překryto: ' + t + ' ← ' + e?.className);
        b.click();
      },
      [sel, text]
    );
  const hra = () => p.waitForFunction(() => app.state === 'game' && !app.busy, null, { timeout: 120000 });
  await T.js(() => {
    localStorage.removeItem('dinferno.bitva');
    app.menu.cfg = null;
    app.menu.open('bitva');
  });
  await T.wait(900);
  await T.shot('vl_1');
  await klik('.map', 'Kaldera');
  await klik('.predv .pill', 'Dva na dva');
  await T.wait(200);
  await T.shot('vl_2');
  ok(
    await T.js(() => {
      const c = app.menu.cfg;
      return c.tym === 1 && c.ai.map((q) => q.tym).join() === '1,2,2' && c.ai.every((q) => q.on);
    }),
    'předvolba dva na dva rozdělí týmy'
  );
  await T.js(() => {
    const c = app.menu.cfg;
    for (const q of c.ai) q.tym = 1;
    app.menu.open('bitva');
  });
  ok(await T.js(() => document.querySelector('.vhp .go').disabled), 'všichni v jednom týmu: nejde spustit');
  await klik('.predv .pill', 'Dva na dva');
  await klik('.zal button', 'Pravidla');
  await klik('.prav button', 'Závod o iridium');
  await klik('.prav button', 'Bohaté');
  await klik('.prav button', 'Trojnásobná');
  await klik('.prav button', '200');
  await klik('.prav button', 'Známý terén');
  await T.wait(200);
  await T.js(() => (document.querySelector('.vht').scrollTop = 0));
  await T.shot('vl_3');
  await klik('.vhp .go', 'Do boje');
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  const s = await T.js(() => {
    const W = app.session.W,
      m = W.players[0],
      M = app.maps.kotel || app.maps[app.session.cfg.map],
      u = (p) => Math.atan2(M.starts[p.start].z - M.h / 2, M.starts[p.start].x - M.w / 2),
      d = Math.abs(((u(W.players[0]) - u(W.players[1]) + 9 * Math.PI) % (2 * Math.PI)) - Math.PI);
    return {
      tymy: W.players.filter((q) => !q.neutral).map((q) => q.team),
      J: m.J,
      R: m.R,
      cap: m.cap,
      ruda: Math.max(...W.trees.map((t) => t.amt)),
      zname: W.fog.exp[m.team].every((v) => v === 1),
      druh: W.opt.druh + W.opt.cil,
      soused: d < 2,
      mist: new Set(W.players.filter((q) => !q.neutral).map((q) => q.start)).size,
    };
  });
  T.log(JSON.stringify(s));
  ok(s.tymy.join() === '1,1,2,2' && s.mist === 4 && s.soused, 'týmy 2 na 2, spojenci začínají vedle sebe');
  ok(s.J >= 600 && s.R >= 200 && s.cap === 200, 'zásoby a strop podle nastavení');
  ok(s.zname && s.druh === 'ruda8000', 'terén je známý, druh hry sedí');
  await T.js(() => {
    app.session.W.players[2].stat.J = 4100;
  });
  await T.wait(1500);
  await T.shot('vl_4');
  ok(
    await T.js(() => /Natěž první 8.000 iridia/.test(document.querySelector('.obj').textContent)),
    'úkol a stav jsou vlevo nahoře'
  );
  await T.js(() => {
    app.session.W.players[1].stat.J = 8100;
  });
  await p.waitForFunction(() => app.state === 'end', null, { timeout: 120000 });
  ok(
    await T.js(() => /Vítězství/.test(document.querySelector('.mid h1').textContent)),
    'ruda spojence stačí k výhře týmu'
  );
  await T.shot('vl_5');
  // náhlá smrt: pád hlavní stavby ukončí partii, i když zbytek stojí
  await T.js(() =>
    app.startSkirmish({ map: 'hraz', druh: 'srdce', zasoby: 'valecne', ai: [{ on: 1, f: 'hut', d: 0 }] })
  );
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  await T.js(() => {
    const W = app.session.W,
      s = W.map.starts[W.players[1].start];
    W.addBuilding('kotelna', 1, Math.round(s.x + 6), Math.round(s.z - 2), 1);
    const h = W.builds.find((b) => b.owner === 1 && b.def.hq);
    h.hp = 1;
    W.kill(
      h,
      W.units.find((u) => u.owner === 0)
    );
  });
  await T.sim(3);
  ok(await T.js(() => app.session.W.over?.team === app.session.p.team), 'náhlá smrt rozhodne pádem hlavní stavby');
  // jatka: po vypršení času vyhrává skóre
  await T.js(() =>
    app.startSkirmish({ map: 'hraz', druh: 'jatka', cile: { jatka: 10 }, ai: [{ on: 1, f: 'chor', d: 0 }] })
  );
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  const j = await T.js(() => {
    const W = app.session.W;
    W.t = 599;
    W.players[1].stat.killVal = 300;
    for (let i = 0; i < 60; i++) W.step();
    return W.over && W.over.team === W.players[1].team;
  });
  ok(j, 'jatka vyhraje vyšší skóre po uplynutí času');
  // dva na mapě pro čtyři: proti sobě, ne v sousedních rozích
  const uhly = await T.js(() => {
    const M = app.maps.kotel,
      begin = app.begin,
      l = [];
    app.begin = (cfg) => l.push(cfg.players.map((q) => M.starts[q.start]));
    for (let i = 0; i < 12; i++)
      app.startSkirmish({ map: 'kotel', ai: [{ on: 1, f: 'hut', d: 0 }, { on: 0 }, { on: 0 }] });
    app.begin = begin;
    return l.map(([a, b]) => Math.hypot(a.x + b.x - M.w, a.z + b.z - M.h));
  });
  ok(uhly.length === 12 && uhly.every((d) => d < 3), 'dva na mapě pro čtyři začínají proti sobě');
};
