// Panel za hry: smíšené vojsko, dělník s nabídkou stavění a popiskem, stavba s frontou.
export default async (p, T) => {
  const f = process.env.F || 'hut',
    map = 'hraz',
    L = {
      hut: ['nytar', 'topic', 'beran', 'houfnice', 'magnet', 'vzducholod'],
      priliv: ['hejno', 'poustevnik', 'jezovka', 'zelva', 'sirena', 'manta'],
      chor: ['tenor', 'sopran', 'fuga', 'kanon', 'kantor', 'flazolet'],
    }[f];
  await T.start({ fs: [f, 'chor'], map, noAI: true, light: { lock: 0.8 } });
  await T.sim(40);
  await T.js(
    ([L, f]) => {
      const S = app.session,
        W = S.W,
        h = W.builds.find((b) => b.owner === 0 && b.def.hq);
      W.players[0].J = 1240;
      W.players[0].R = 385;
      L.forEach((t, i) => {
        for (let k = 0; k < (i < 2 ? 5 : 2); k++) {
          const u = W.addUnit(t, 0, h.x + 5 + (i % 3) * 2.2 + k * 0.6, h.z + 3 + ((i / 3) | 0) * 3 + k * 0.5);
          if (k === 1) u.hp *= 0.45;
        }
      });
      S.V.sel.clear();
      for (const u of W.units) if (u.owner === 0 && !u.def.worker) S.V.sel.add(u.id);
      S.hud.changed();
      S.V.cam.x = h.x + 5;
      S.V.cam.z = h.z + 3;
      void f;
    },
    [L, f]
  );
  await T.wait(2500);
  await T.shot('panel_' + f + '1');
  await T.js(() => {
    const S = app.session,
      u = S.W.units.find((q) => q.owner === 0 && q.def.worker);
    S.V.sel.clear();
    S.V.sel.add(u.id);
    S.hud.changed();
  });
  await T.wait(1200);
  await p.keyboard.press('b');
  await T.wait(1200);
  const b = await T.js(() => {
    const r = document.querySelectorAll('.card button')[2]?.getBoundingClientRect();
    return r && [r.left + r.width / 2, r.top + r.height / 2];
  });
  if (b) await p.mouse.move(b[0], b[1]);
  await T.wait(1200);
  await T.shot('panel_' + f + '2');
};
