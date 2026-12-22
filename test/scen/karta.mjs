export default async (p, T) => {
  await T.start({ fs: ['chor', 'hut'], noAI: true });
  await T.js(() => {
    const S = app.session;
    for (const u of S.W.units) if (u.owner === 0) S.V.sel.add(u.id);
    S.hud.changed();
  });
  await T.wait(900);
  await T.shot('karta1');
  T.log(
    await T.js(() =>
      [...document.querySelectorAll('.card button')].map(
        (b, i) => `${i}:${b.className}|${getComputedStyle(b).backgroundColor}|${b.innerHTML.length}`
      )
    )
  );
  await p.setViewportSize({ width: 1024, height: 600 });
  await T.wait(1200);
  await T.shot('karta2');
  T.log(
    await T.js(() =>
      [...document.querySelectorAll('.card button')].map((b, i) => `${i}:${b.className}|${b.innerHTML.length}`)
    )
  );
};
