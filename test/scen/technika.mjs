// Technický pohled: klávesa, vydržení po ťuknutí, siluety, spojené obrysy; ve dne i v noci, nic nesmí prozradit skrytého nepřítele
export default async (p, T) => {
  const ok = (v, t) => console.log(v ? 'ok' : 'CHYBA', t);
  await T.start({ fs: ['hut', 'priliv'], map: 'hraz', noAI: true, light: { lock: 0.85 } });
  await T.js(() => {
    const S = app.session,
      W = S.W,
      s = W.map.starts[0],
      c = (window.__c = { x: s.x + 14, z: s.z + 15 });
    const dej = (t, o, x, z) => W.addUnit(t, o, c.x + x, c.z + z);
    for (let i = 0; i < 8; i++) dej('nytar', 0, -7 + (i % 4) * 1.3, -4 + ((i / 4) | 0) * 1.4);
    dej('topic', 0, -3, -1.5);
    dej('topic', 0, -5, -1.2);
    dej('houfnice', 0, -8, -7);
    dej('magnet', 0, -4, -6.5);
    for (let i = 0; i < 7; i++) dej('jezovka', 1, 1 + (i % 4) * 1.4, -3 + ((i / 4) | 0) * 1.5);
    dej('zelva', 1, 0.5, 0.6);
    dej('manta', 1, 4, -6);
    W.addBuilding('baterie', 0, Math.round(c.x - 1), Math.round(c.z - 8), 1);
    W.addBuilding('sasanka', 1, Math.round(c.x + 5), Math.round(c.z + 2), 1);
    for (const u of W.units) if (!u.def.worker) u.order = { t: 'hold' };
    Object.assign(S.V.cam, { x: c.x, z: c.z + 1, d: 36, td: 36 });
  });
  await T.sim(0.4);
  await T.js(() => document.querySelector('.hud .big')?.remove());
  await T.wait(600);
  await T.shot('tech_0');
  await p.keyboard.down('Alt');
  await T.wait(260);
  await T.shot('tech_1');
  await p.waitForFunction(() => app.session.V.tech.k >= 1 && app.session.V.tech.vlna > 120, null, { timeout: 60000 });
  await T.wait(400);
  await T.shot('tech_2');
  const drzi = await T.js(() => ({ k: app.session.V.tech.k, n: app.session.V.tech.n }));
  ok(drzi.k === 1 && drzi.n >= 18, `podržení svítí (${drzi.n} dosahů)`);
  await p.keyboard.up('Alt');
  await p.waitForFunction(() => app.session.V.tech.k === 0, null, { timeout: 60000 });
  ok(true, 'po puštění zhasne');
  await T.js(() => {
    app.session.technika(true);
    app.session.technika(false);
  });
  const t = await T.js(async () => {
    const V = app.session.V,
      do_ = V.tech.do - V.time;
    return do_;
  });
  ok(t > 2.5 && t < 3.5, `po ťuknutí vydrží ${t.toFixed(1)} s`);
  await T.js(() => {
    app.session.V.tech.zrus();
  });
  await p.waitForFunction(() => app.session.V.tech.k === 0, null, { timeout: 60000 });
  await T.js(() => {
    app.session.W.light.lock = 0;
    app.session.technika(true);
  });
  await p.waitForFunction(() => app.session.V.tech.k >= 1 && app.session.V.tech.vlna > 120, null, { timeout: 60000 });
  await T.wait(500);
  await T.shot('tech_3');
  // vybrané jednotky mají navíc svůj vlastní kruh
  await T.js(() => {
    const S = app.session;
    S.W.light.lock = 0.85;
    S.V.sel.clear();
    for (const t of ['houfnice', 'topic', 'nytar'])
      S.V.sel.add(S.W.units.find((u) => u.owner === 0 && u.type === t).id);
    S.hud.changed();
  });
  await T.wait(700);
  await T.shot('tech_4');
  await T.js(() => app.session.V.sel.clear());
  // skrytá Diadema nesmí mít siluetu ani dosah
  const skryt = await T.js(() => {
    const S = app.session,
      W = S.W,
      u = W.units.find((q) => q.owner === 1 && q.type === 'jezovka');
    const pred = S.V.vidi(u);
    u.hidden = true;
    u.det = 0;
    const po = S.V.vidi(u);
    u.hidden = false;
    return [pred, po];
  });
  ok(skryt[0] && !skryt[1], 'číhající jednotku neprozradí');
};
