// Hlasy: každá jednotka promluví svou řečí, česky po přepnutí, poradce i příběh mají nahrávky a neskáčou si do řeči
import { readFileSync } from 'node:fs';
export default async (p, T) => {
  const ok = (v, t) => console.log(v ? 'ok' : 'CHYBA', t);
  await p.mouse.click(5, 5);
  const mluvi = () =>
    T.js(() => {
      const b = app.audio.busy;
      return b ? { key: b.key, file: b.file, s: b.end - b.start, bub: app.session?.hud.sayE.textContent } : null;
    });
  // vypravěč: zadání přečte jednou po výběru mise, tlačítkem znovu, odchodem z nabídky zmlkne
  await T.js(() => app.menu.open('tazeni'));
  const cte = (k) =>
    p
      .waitForFunction((k) => app.audio.busy?.key === k, k, { timeout: 60000 })
      .then(
        () => true,
        () => false
      );
  const v0 = await cte('m1z0');
  await p.screenshot({ path: 'out/hlasy_tazeni.png' });
  await T.js(() => (app.audio.busy.end = 0));
  const v1 = await cte('m1z1');
  await T.js(() => document.querySelector('.cist').click());
  const v2 = await cte('m1z0');
  await T.js(() => app.menu.open('hlavni'));
  await T.wait(500);
  ok(v0 && v1 && v2 && !(await mluvi()), 'vypravěč čte zadání po odstavcích, znovu na tlačítko a po odchodu mlčí');
  // Kronika: jednotka se po kliknutí představí, věta s překladem zůstane pod jménem; v paměti nezůstanou hlasy všech
  const kron = [];
  for (const [f, t] of [
    ['hut', 'topic'],
    ['priliv', 'leviatan'],
    ['chor', 'requiem'],
  ]) {
    await T.js((f) => {
      app.menu.kro = { f, t: 'pribeh' };
      app.menu.open('kronika');
    }, f);
    await p.waitForFunction((f) => app.audio.buf['hlas_' + f] && document.querySelector('.cgr img'), f, {
      timeout: 120000,
    });
    kron.push(
      await T.js((t) => {
        if (app.audio.busy) app.audio.busy.end = 0;
        document.querySelector(`.ci[data-t="${t}"]`).click();
        return [app.audio.busy?.key, document.querySelector('.hlaska')?.textContent];
      }, t)
    );
    if (f === 'chor') await p.screenshot({ path: 'out/hlasy_kronika.png' });
  }
  ok(
    kron.every(([k, t], i) => k?.startsWith(['topic', 'leviatan', 'requiem'][i]) && t.length > 4),
    `Kronika: ${kron.map(([, t]) => t).join(' · ')}`
  );
  await T.js(async () => {
    for (const n of ['hlas_m1', 'hlas_m2', 'hlas_m3', 'hlas_m4', 'hlas_chor_cs']) await app.audio.load(n);
  });
  const pam = await T.js(() => Object.keys(app.audio.buf).filter((k) => k.startsWith('hlas_')));
  ok(pam.length <= 5 && pam.includes('hlas_chor_cs'), `v paměti je ${pam.length} souborů s hlasy`);
  await T.js(() => app.menu.open('hlavni'));
  const JED = {
    hut: ['kovar', 'nytar', 'topic', 'beran', 'houfnice', 'magnet', 'vzducholod', 'vyhen'],
    priliv: ['poustevnik', 'hejno', 'jezovka', 'zelva', 'pistolnice', 'sirena', 'manta', 'leviatan'],
    chor: ['stripek', 'tenor', 'sopran', 'fuga', 'kanon', 'flazolet', 'kantor', 'requiem'],
  };
  for (const [f, typy] of Object.entries(JED)) {
    await T.js(() => app.set.set('rec', 'vlastni'));
    await T.start({ fs: [f, 'hut'], map: 'hraz', noAI: true });
    await p.waitForFunction((f) => app.audio.buf['hlas_' + f], f, { timeout: 60000 });
    for (const rec of f === 'hut' ? ['vlastni'] : ['vlastni', 'cesky']) {
      await T.js((r) => app.set.set('rec', r), rec);
      const zdroj = `hlas_${f}${rec === 'cesky' ? '_cs' : ''}`;
      await p.waitForFunction((z) => app.audio.buf[z], zdroj, { timeout: 60000 });
      const spatne = [];
      let tik = 0;
      for (const t of typy) {
        await T.js((t) => {
          const A = app.audio,
            S = app.session,
            u = S.W.units.find((q) => q.type === t && q.owner === 0) || S.W.addUnit(t, 0, 20, 20);
          if (A.busy) A.busy.end = 0;
          A.clicks.n = 0;
          A.unit(u, 'vyber', S);
        }, t);
        const m = await mluvi();
        if (!m || !m.key.startsWith(t) || m.file !== zdroj || !m.bub) spatne.push([t, m]);
        await T.wait(350);
        if ((await T.js(() => app.audio.talking)) > 0.01) tik++;
      }
      ok(
        !spatne.length && tik >= 6,
        `${zdroj}: ${typy.length - spatne.length} z 8 jednotek mluví, zvuk je slyšet u ${tik}`
      );
      if (spatne.length) T.log(spatne);
    }
    const b = await T.js(() => app.session.hud.sayE.textContent);
    if (f !== 'hut') ok(!/\|/.test(b) && b.length > 2, `bublina česky: „${b}“`);
    // poradce: důležitá zpráva přeruší jednotku, běžná ne
    const por = await T.js((f) => {
      const A = app.audio,
        S = app.session;
      A.adviser(f, 'zakladna', S);
      const x = A.busy?.key;
      A.adviser(f, 'stavba', S);
      return [x, A.busy?.key];
    }, f);
    ok(
      por[0] === `por_${f}_zakladna` && por[1] === por[0],
      `poradce ${f}: poplach přeruší jednotku, běžná zpráva poplach ne`
    );
  }
  // příběh: první replika první mise a pořadí dialogů
  await T.js(() => {
    app.set.set('rec', 'vlastni');
    app.startMission('pec', 1);
  });
  await p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 120000 });
  await p.waitForFunction(() => app.audio.busy?.key === 'm1a', null, { timeout: 60000 });
  const d = await mluvi();
  ok(d.file === 'hlas_m1' && d.s > 4, `první replika tažení mluví ${d.s.toFixed(1)} s`);
  const rez = await T.js(() => {
    const A = app.audio,
      S = app.session;
    A.unit(
      S.W.units.find((u) => u.owner === 0),
      'vyber',
      S
    );
    A.adviser('hut', 'zakladna', S);
    return A.busy?.key;
  });
  ok(rez === 'm1a', 'do příběhu nemluví jednotka ani poradce');
  // odpočet repliky běží v herním čase: bez grafické karty je to i desetkrát pomaleji než zvuk, proto se posouvá ručně
  const sled = await T.js(() => {
    const M = app.session.mission,
      l = [app.audio.busy?.key];
    M.q = ['m1b', 'm1c'];
    for (let i = 0; i < 2; i++) {
      M.next();
      l.push(app.audio.busy?.key);
    }
    return l;
  });
  ok(sled.join() === 'm1a,m1b,m1c', `dialogy jdou po sobě: ${sled.join(' → ')}`);
  // žádná postava nesmí být uťatá další replikou
  const TAB = JSON.parse(readFileSync('assets/audio/tabulka.json', 'utf8')),
    klice = [1, 2, 3, 4].map((n) => Object.keys(TAB['hlas_m' + n]).filter((k) => !/z\d$/.test(k)));
  const utate = await T.js(async (klice) => {
    const A = app.audio,
      M = app.session.mission,
      zle = [];
    app.hold = true;
    for (const [i, l] of klice.entries()) {
      await A.load('hlas_m' + (i + 1));
      for (const k of l) {
        M.q = [k];
        M.next();
        const d = A.busy ? A.busy.end - A.busy.start : 0;
        if (A.busy?.key !== k || M.cur.t < d) zle.push(k);
      }
    }
    app.hold = false;
    return zle;
  }, klice);
  ok(
    !utate.length,
    `všech ${klice.flat().length} replik příběhu dostane čas domluvit${utate.length ? ': ' + utate : ''}`
  );
};
