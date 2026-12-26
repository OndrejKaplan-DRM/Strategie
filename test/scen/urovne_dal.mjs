// Druhá a třetí úroveň ve skutečné stránce: výběr v nabídce, zákazy v kartě, bot dohraje do konce, výsledek a cesta dál.
import { pomucky } from './pomucky_urovni.mjs';

export default async (p, T) => {
  const { prst, jm, stav, ok, na, text, ukoly, hra, odZacatku, nabidka, vlozBota } = await pomucky(p, T);

  /** Názvy staveb, které nabízí první Karbid. */
  const stavby = async () => {
      await T.js(() => {
        const S = app.session;
        S.hud.unbanner();
        S.input.select([S.W.units.find((q) => q.owner === 0 && q.def.worker).id]);
      });
      await T.wait(700);
      if (prst) await na('.card .cb');
      else await p.keyboard.press('KeyB');
      await T.wait(500);
      return T.js(() => app.session.hud.cur.filter((s) => s?.bld).map((s) => s.name));
    },
    /** Odehraje úroveň botem do konce; uprostřed vyfotí vojsko. */
    dohraj = async (jmeno, dovednost, foto) => {
      await vlozBota(dovednost);
      let t = 0;
      for (let i = 0; i < 160 && !(await T.js(() => app.session.mission.over)); i++) {
        t = await T.js(() => window.hraj(30));
        if (i !== foto) continue;
        await T.js(() => {
          const S = app.session,
            a = S.W.units.filter((q) => q.owner === 0 && !q.def.worker);
          if (a.length) S.input.jump({ x: a[0].x, z: a[0].z + 2 });
        });
        await T.wait(1800);
        await T.shot(jmeno + '_boj' + jm);
      }
      const konec = await T.js(() => app.session.mission.over);
      ok(konec === 'win' || konec === 'lose', `${jmeno}: partie skončila`, `${konec} v ${(t / 60).toFixed(1)} min`);
      await p.waitForFunction(() => app.state === 'end' && app.menu.name === 'konec', null, { timeout: 90000 });
      await T.wait(900);
      await T.shot(jmeno + '_vysledek' + jm);
      return konec;
    };

  await odZacatku();
  await na('.nav button', 'Zkušební úrovně');
  await T.wait(500);
  await na('.mlist .vse', 'Odemknout všechny');

  /** Po prohře nabídne hra opakování; zkouška se vrátí na seznam úrovní. */
  const poProhre = async (kde) => {
    ok(/Hrát znovu/.test(await text('.mid .btns')), `${kde}: po prohře jde hrát znovu`);
    await T.js(() => app.toMenu('urovne'));
  };
  // ── druhá ──
  await na('.mi', 'Druhé ložisko');
  await T.wait(1500);
  await T.shot('stredni_nabidka' + jm);
  await na('.brief .obt button', 'Lehká');
  await na('.brief .go', 'Hrát');
  await hra();
  await T.wait(2500);
  await T.shot('stredni_start' + jm);
  let u = await ukoly();
  ok(u.length === 3 && /zbývá \d+ staveb/.test(u[2]), 'druhá: tři úkoly a počítadlo', u);
  let s = await stavby();
  ok(s.length === 8 && !s.includes('Aerodok'), 'druhá: osm staveb, Aerodok ne', s);
  await T.shot('stredni_stavby' + jm);
  const vyhra = (await dohraj('stredni', 0.5, 13)) === 'win';
  if (vyhra) {
    ok(/Tokamak/.test(await text('.mid p')), 'druhá: výsledek říká, co hráč získal', await text('.mid p'));
    await na('.mid button', 'Další úroveň');
  } else await poProhre('druhá');
  await nabidka('urovne');
  await T.wait(800);

  // ── třetí: soupeře si hráč vybírá ──
  await na('.mi', 'Plné nasazení');
  await T.wait(800);
  await na('.brief button', 'Pluton');
  await T.wait(800);
  await T.shot('plna_nabidka' + jm);
  await na('.brief .go', 'Hrát');
  await hra();
  await T.wait(2500);
  ok(await T.js(() => app.session.W.players[1].faction === 'chor'), 'třetí: soupeř je zvolený Pluton');
  u = await ukoly();
  ok(u.length === 1 && /zbývá/.test(u[0]), 'třetí: jediný úkol s počítadlem', u);
  s = await stavby();
  ok(s.length === 9 && s.includes('Aerodok'), 'třetí: devět staveb i s Aerodokem', s);
  await T.shot('plna_start' + jm);
  const treti = (await dohraj('plna', 1, 22)) === 'win'; // semínko je pokaždé jiné, bot smí i prohrát
  ok(await T.js(() => ![...document.querySelectorAll('.mid button')].some((b) => /Další úroveň/.test(b.textContent))), 'po poslední úrovni se další nenabízí'); // prettier-ignore
  if (treti) await na('.mid button', 'Zpět na úrovně');
  else await poProhre('třetí');
  await nabidka('urovne');
  console.log('nepovedlo se:', stav.bad);
};
