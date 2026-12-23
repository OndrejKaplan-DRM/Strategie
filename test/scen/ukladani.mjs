// Uložení a nahrání: pojmenovaná pozice, přepsání, rychlé uložení, samočinné při pauze, mise, záznam, smazání a záchrana po pádu
export default async (p, T) => {
  const ok = (v, t) => console.log(v ? 'ok' : 'CHYBA', t);
  const klik = (sel, text) =>
    p.evaluate(
      ([s, t]) => {
        const b = [...document.querySelectorAll(s)].find((q) => !t || q.textContent.includes(t));
        if (!b) throw new Error('není tlačítko ' + s + ' ' + t);
        const r = b.getBoundingClientRect(),
          e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!b.contains(e)) throw new Error('překryto: ' + t + ' ← ' + e?.className);
        b.click();
      },
      [sel, text]
    );
  const hra = () => p.waitForFunction(() => app.state === 'game' && !app.busy, null, { timeout: 120000 });
  const otisk = () =>
    T.js(() => {
      const W = app.session.W;
      return JSON.stringify([
        W.tick,
        W.rand.state(),
        W.units.map((u) => [u.id, u.type, +u.x.toFixed(4), +u.z.toFixed(4), u.hp]),
        W.players.map((q) => [q.J, q.R]),
      ]);
    });
  await T.js(async () => {
    for (const q of [...app.poz.l]) await app.poz.smaz(q.id);
    localStorage.removeItem('dinferno.nouzova');
  });
  await T.start({ fs: ['hut', 'priliv'], map: 'hraz', zver: true });
  await T.sim(150);
  await T.js(() => {
    const S = app.session;
    S.input.groups = { 3: S.W.units.filter((u) => u.owner === 0).map((u) => u.id) };
    Object.assign(S.V.cam, { x: 21, z: 25, d: 33, td: 33 });
    app.pause();
  });
  await T.wait(500);
  await T.shot('uloz_pauza');
  ok(await T.js(() => app.poz.seznam().some((q) => q.typ === 'auto')), 'pauza sama uložila');
  await klik('.nav button', 'Uložit hru');
  await T.wait(300);
  await p.keyboard.press('ArrowRight');
  await p.fill('.jm input', 'Před útokem na východ');
  await T.shot('uloz_1');
  const pred = await otisk();
  await p.keyboard.press('Enter');
  await hra();
  const u1 = await T.js(() => app.poz.seznam().find((q) => q.typ === 'pozice'));
  ok(
    u1?.nazev === 'Před útokem na východ' && u1.obr.length > 2000,
    `pozice uložená i s obrázkem (${u1?.obr.length} znaků)`
  );
  await T.sim(60);
  ok((await otisk()) !== pred, 'partie mezitím běží dál');
  // nahrání z pauzy
  await T.js(() => app.pause());
  await klik('.nav button', 'Nahrát hru');
  await T.wait(400);
  await T.shot('uloz_2');
  await klik('.pz', 'Před útokem');
  await klik('.pzr .go', 'Nahrát');
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  const po = await T.js(() => ({
    t: app.session.W.t,
    cam: app.session.V.cam.x,
    sk: app.session.input.groups[3]?.length,
  }));
  ok(Math.abs(po.t - u1.t) < 3, `po nahrání je čas ${po.t.toFixed(0)} s (uloženo v ${u1.t} s)`);
  ok(Math.abs(po.cam - 21) < 0.6 && po.sk > 3, 'pohled a skupiny jsou zpět');
  // přepsání stejného jména se ptá
  await T.js(() => app.menu.close());
  await T.sim(20);
  await T.js(() => app.pause());
  await klik('.nav button', 'Uložit hru');
  await T.wait(250);
  await klik('.pz', 'Před útokem');
  await T.shot('uloz_3');
  await klik('.pzr .go', 'Přepsat');
  ok(await T.js(() => !!document.querySelector('.pzr') && app.state === 'pause'), 'přepsání se nejdřív zeptá');
  await klik('.pzr .go', 'Opravdu');
  await hra();
  ok(
    await T.js((t) => {
      const l = app.poz.seznam().filter((q) => q.typ === 'pozice');
      return l.length === 1 && l[0].t > t + 10;
    }, u1.t),
    'přepsaná je jen jedna a novější'
  );
  // obydlená zem a zvěř se vrátí s pozicí: ochočené zvíře a vyšlapaná cesta přes půl mapy
  const zem = () =>
    T.js(() => {
      const S = app.session,
        q = (l) => l.reduce((n, a) => n + a.reduce((x, v) => x + v, 0), 0);
      return { cesty: q(S.V.stopy.ces), zazemi: q(S.V.stopy.zak), stad: S.W.stada.length, moje: S.W.units.filter((u) => u.zv?.pan === 0).length }; // prettier-ignore
    });
  await T.js(() => {
    const S = app.session;
    for (let i = 4000; i < 4400; i++) S.V.stopy.ces[0][i] = 0.8;
    S.W.units.find((u) => u.def.zver === 'krotka').zv.pan = 0;
  });
  const zemPred = await zem();
  // rychlé uložení a návrat klávesami
  await p.keyboard.press('F5');
  await p.waitForFunction(() => app.poz.seznam().some((q) => q.typ === 'rychla'), null, { timeout: 20000 });
  const t5 = await T.js(() => app.session.W.t);
  await T.sim(25);
  await p.keyboard.press('F9');
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  ok(Math.abs((await T.js(() => app.session.W.t)) - t5) < 4, 'F5 a F9 fungují');
  const zemPo = await zem();
  ok(
    zemPred.cesty > 300 &&
      Math.abs(zemPo.cesty - zemPred.cesty) < zemPred.cesty * 0.1 &&
      zemPo.zazemi > zemPred.zazemi * 0.9,
    `vyšlapaná zem je zpátky ${JSON.stringify([zemPred, zemPo])}`
  );
  ok(zemPo.stad === zemPred.stad && zemPred.stad > 0 && zemPo.moje >= 1, 'zvěř taky, i ochočená');
  // začít znovu se ptá a pak začne od nuly
  await T.js(() => app.pause());
  await klik('.nav button', 'Začít znovu');
  ok(await T.js(() => app.state === 'pause'), 'začít znovu se nejdřív zeptá');
  await klik('.nav button', 'Opravdu od začátku');
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  ok((await T.js(() => app.session.W.t)) < 4, 'partie začala znovu');
  // mise: rozepsaný děj se vrátí i s úkoly
  await T.js(() => app.startMission('pec', 1));
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  await T.sim(40);
  await T.js(() => app.poz.uloz('pozice', 'Mise'));
  const m1 = await T.js(() => JSON.stringify([app.session.mission.goals, app.session.mission.timers]));
  await T.sim(30);
  await T.js(() => app.poz.nahraj(app.poz.seznam().find((q) => q.nazev === 'Mise')));
  await hra();
  const m2 = await T.js(() => JSON.stringify([app.session.mission.goals, app.session.mission.timers]));
  ok(m1 === m2, 'mise se vrátila i s úkoly');
  await T.wait(600);
  await T.shot('uloz_4');
  // hra vyšla s jinými čísly jednotek: pozice platí dál, záznamy ne
  const stare = await T.js(async () => {
    const P = app.poz,
      m = P.seznam().find((q) => q.nazev === 'Mise'),
      d = await P.u.nacti(m.id);
    await P.u.uloz({ ...m, id: 'stara', nazev: 'Ze starší verze', v: '1.9' }, d);
    await P.u.uloz({ ...m, id: 'staryzaznam', typ: 'zaznam', v: '1.9' }, { log: d.log });
    await P.u.uloz({ ...m, id: 'jinytvar', nazev: 'Jiný tvar', v: '1.9', tvar: -1 }, d);
    await P.obnov();
    const l = { pozice: !!P.get('stara'), zaznam: !!P.get('staryzaznam'), tvar: !!P.get('jinytvar') };
    l.prehrat = await P.nahraj(P.get('stara'), true);
    return l;
  });
  await T.js(() => app.poz.nahraj(app.poz.get('stara')));
  await hra();
  ok(
    stare.pozice && !stare.zaznam && !stare.tvar && !stare.prehrat,
    'pozice ze starší verze se nabízí, její záznam ani cizí tvar ne'
  );
  const dal = await T.js(async () => {
    const S = app.session,
      P = app.poz,
      id = await P.uloz('pozice', 'Znovu uložená');
    P.nouze();
    return {
      hraje: !S.odRozkazu && S.mission.goals.length > 0,
      znovu: P.get(id)?.v !== P.get('stara').v && !P.prehratelna(P.get(id)),
      zaznam: await P.uloz('zaznam'),
      nouze: localStorage.getItem('dinferno.nouzova'),
    };
  });
  ok(
    dal.hraje && dal.znovu && dal.zaznam === null && !dal.nouze,
    `hraje se dál a jde znovu uložit, jen bez záznamu ${JSON.stringify(dal).slice(0, 90)}`
  );
  await T.js(async () => {
    await app.poz.u.smaz(['staryzaznam', 'jinytvar']);
  });
  // pád prohlížeče: zůstane jen záchranný záznam rozkazů
  await T.start({ fs: ['chor', 'hut'], map: 'hraz' });
  await T.sim(70);
  const n = await T.js(async () => {
    const S = app.session,
      auto = `auto-${S.sid}`;
    app.poz.nouze();
    const zbylo = !!localStorage.getItem('dinferno.nouzova');
    await app.poz.smaz(auto);
    app.poz.l = [];
    await app.poz.start();
    const m = app.poz.get(auto);
    return { zbylo, m: m && { t: m.t, typ: m.typ }, uklid: localStorage.getItem('dinferno.nouzova') === null };
  });
  ok(n.zbylo && n.m?.typ === 'auto' && n.m.t >= 69 && n.uklid, 'po pádu zbyde partie k pokračování');
  await T.js(() => {
    return app.poz.nahraj(app.poz.seznam().find((q) => q.typ === 'auto' && q.sid === app.session.sid));
  });
  await p.waitForFunction(() => app.busy, null, { timeout: 5000 });
  await hra();
  const tz = await T.js(() => app.session.W.t);
  ok(tz >= n.m.t && tz < n.m.t + 5, 'a z rozkazů se znovu odehraje');
  // smazání z nabídky
  await T.js(() => app.toMenu('pozice'));
  await p.waitForFunction(() => app.state === 'menu' && document.querySelector('.pz'), null, { timeout: 60000 });
  await T.wait(500);
  await T.shot('uloz_5');
  const k = await T.js(() => app.poz.seznam().length);
  await klik('.pzr .go', 'Smazat');
  await klik('.pzr .go', 'Opravdu smazat');
  await T.wait(300);
  ok((await T.js(() => app.poz.seznam().length)) === k - 1, 'smazání po dotazu');
};
