// Panel jedné jednotky v nejplnější podobě (hodnost, všechna vylepšení) a odznaky v mřížce vojska; nic nesmí přetéct z desky
import { UPGRADES } from '../../src/data/upgrades.js';

export default async (p, T) => {
  const PLNE = { hut: ['nytar', 'houfnice'], priliv: ['jezovka', 'zelva'], chor: ['kanon', 'tenor'] };
  let vad = 0;
  for (const f of Object.keys(PLNE)) {
    await T.start({ fs: [f, 'hut'], map: 'hraz', noAI: true, light: { lock: 0.8 } });
    await T.sim(5);
    for (const [i, t] of PLNE[f].entries()) {
      const r = await T.js(
        ([t, tech]) => {
          const S = app.session,
            W = S.W,
            P = W.players[0],
            h = W.builds.find((b) => b.owner === 0 && b.def.hq);
          for (const id of tech) if (!P.tech.has(id)) W.finishResearch(P, id, h);
          const u = W.addUnit(t, 0, h.x + 6, h.z + 5);
          u.zas = 27;
          S.V.sel.clear();
          S.V.sel.add(u.id);
          S.hud.changed();
          S.hud.update(0.2);
          const e = document.querySelector('.hud .info');
          return {
            sirka: [e.scrollWidth, e.clientWidth],
            vyska: [e.scrollHeight, e.clientHeight],
            text: e.innerText.replace(/\s+/g, ' ').slice(0, 400),
          };
        },
        [t, Object.keys(UPGRADES).filter((id) => UPGRADES[id].name[f])]
      );
      const ok = r.sirka[0] <= r.sirka[1] + 1 && r.vyska[0] <= r.vyska[1] + 1;
      if (!ok) vad++;
      console.log(ok ? 'ok' : 'CHYBA', f, t, 'šířka', r.sirka.join('/'), 'výška', r.vyska.join('/'), '|', r.text);
      await T.wait(300);
      await T.shot(`hodnost_${f}${i}`);
    }
  }
  await T.js(() => {
    const S = app.session,
      W = S.W,
      h = W.builds.find((b) => b.owner === 0 && b.def.hq);
    S.V.sel.clear();
    [0, 3, 6, 14, 30].forEach((z, i) => {
      const u = W.addUnit(i % 2 ? 'tenor' : 'sopran', 0, h.x + 5 + i, h.z + 7);
      u.zas = z;
      S.V.sel.add(u.id);
    });
    S.hud.changed();
    S.hud.update(0.2);
  });
  await T.wait(300);
  await T.shot('hodnost_mrizka');
  console.log(vad ? `CHYBA: ${vad} přetečení` : 'ok panel se vejde');
};
