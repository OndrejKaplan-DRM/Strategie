// Všechny obrazovky v několika velikostech: nic nesmí přetékat a každé tlačítko musí jít zasáhnout.
// S proměnnou TOUCH=1 totéž na telefonu a tabletu: chyby rozložení na malém displeji byly druhá nejčastější příčina v deníku.
const POCITAC = [
    [1536, 864],
    [1366, 768],
    [1280, 640],
    [1024, 600],
    [1920, 1080],
    [2560, 1300],
    [1100, 900],
  ],
  DOTYK = [
    [390, 844],
    [844, 390],
    [360, 640],
    [640, 360],
    [820, 1180],
    [1180, 820],
  ];
export default async (p, T) => {
  const telefon = process.env.TOUCH === '1',
    V = telefon ? DOTYK : POCITAC,
    SC = [
      ['hlavni'],
      ['bitva', 'hraci'],
      ['bitva', 'pravidla'],
      ['tazeni'],
      ['urovne'],
      ['kronika'],
      ['kronika', 'planeta'],
      ['nastaveni'],
      ['ohre'],
      ['pozice'],
      ['zaver'],
    ];
  let bad = 0;
  const check = (n) =>
    T.js((n) => {
      const o = [],
        W = innerWidth,
        H = innerHeight;
      if (document.documentElement.scrollWidth > W + 1) o.push('stránka přetéká do šířky');
      const vis = (e) => {
        const r = e.getBoundingClientRect();
        return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden';
      };
      for (const b of document.querySelectorAll('.menu button, .menu select, .menu input')) {
        if (!vis(b)) continue;
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const r = b.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2;
        if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) {
          o.push(`mimo okno: ${b.textContent.slice(0, 24) || b.className}`);
          continue;
        }
        const e = document.elementFromPoint(x, y);
        if (!e || !(b.contains(e) || (e.contains(b) && e.tagName === 'LABEL')))
          o.push(`překryto: ${b.textContent.slice(0, 24) || b.className} ← ${e?.className || e?.tagName}`);
      }
      for (const e of document.querySelectorAll('.menu .pan, .menu .brief, .menu .mid'))
        if (e.scrollWidth > e.clientWidth + 2) o.push(`panel přetéká: ${e.className}`);
      // ikona bez stylu se roztáhne přes celý panel
      for (const e of document.querySelectorAll('.menu .pan .ic, .menu .brief .ic'))
        if (e.getBoundingClientRect().width > Math.max(110, W * 0.08))
          o.push(`ikona přes panel: ${e.parentElement.className}`);
      return o.map((q) => n + ' ' + q);
    }, n);
  await T.js(() => {
    app.hold = true;
    app.menu.cfg = null;
    localStorage.setItem('dinferno.bitva', JSON.stringify({ map: 'kotel', druh: 'jatka', zasoby: 'bohate' }));
    // plný seznam pozic, aby se zkoušelo i jeho posouvání
    app.poz.l = Array.from({ length: 14 }, (_, i) => ({
      id: 'z' + i,
      sid: 'z' + i,
      typ: ['pozice', 'rychla', 'auto', 'zaznam'][i % 4],
      nazev: i % 3 ? 'Přehrada Sigma 12:34' : 'Hodně dlouhé jméno uložené pozice před útokem',
      at: Date.now() - i * 7e6,
      title: 'Přehrada Sigma, Závod Omega a Vox Abyssi',
      f: ['hut', 'priliv', 'chor'][i % 3],
      misto: 'Přehrada Sigma',
      hraci: ['hut', 'priliv', 'chor', 'hut'].map((f, q) => ({
        name: 'Silent Theorem',
        f,
        color: q,
        team: q,
        zije: q < 3,
      })),
      t: 754,
      tick: 15080,
      cfg: { map: 'hraz', players: ['hut', 'priliv', 'chor', 'hut'].map((f, q) => ({ human: !q, team: q, diff: q })) },
      obr: '',
    }));
    app.poz.obnov = async () => 0;
  });
  for (const [w, h] of V) {
    await p.setViewportSize({ width: w, height: h });
    await T.wait(150);
    for (const [s, zalozka] of SC) {
      await T.js(
        ([s, z]) => {
          if (s === 'kronika') app.menu.kro = { f: 'hut', t: 'pribeh', rules: z === 'planeta' };
          else if (z) app.menu.vhz = z;
          app.menu.open(s, s === 'nastaveni' ? () => 0 : undefined);
        },
        [s, zalozka]
      );
      await T.wait(120);
      const e = await check(`${w}×${h} ${s}:`);
      for (const q of e) {
        bad++;
        if (bad < 40) console.log('  ✗', q);
      }
    }
  }
  const konec = () => {
    console.log('vad:', bad);
    if (bad) T.errs.push('rozložení: ' + bad + ' vad');
  };
  if (telefon) return konec(); // samotnou hru na telefonu hlídá telefon.mjs a uroven.mjs
  await p.setViewportSize({ width: 1536, height: 864 });
  await T.js(() => {
    app.hold = false;
    app.last = performance.now();
    app.menu.open('hlavni');
  });
  await T.start({ fs: ['chor', 'hut'], noAI: true });
  await T.sim(30);
  for (const [w, h] of V) {
    await p.setViewportSize({ width: w, height: h });
    await T.wait(700);
    await T.js(() => {
      const S = app.session;
      S.V.sel.clear();
      for (const u of S.W.units) if (u.owner === 0) S.V.sel.add(u.id);
      S.hud.changed();
    });
    await T.wait(500);
    const o = await T.js(() => {
      const o = [],
        q = (s) => document.querySelector('.hud ' + s),
        box = (s) => q(s)?.getBoundingClientRect(),
        R = { mini: box('.mini'), info: box('.info'), card: box('.card'), res: box('.res'), obj: box('.obj') };
      for (const [k, r] of Object.entries(R))
        if (r && r.width > 2 && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1))
          o.push(k + ' mimo okno');
      if (R.mini.right > R.info.left + 2) o.push('minimapa přes panel');
      if (R.info.right > R.card.left + 2) o.push('panel přes kartu');
      const i = q('.info');
      if (i.scrollHeight > i.clientHeight + 3) o.push(`panel přetéká o ${i.scrollHeight - i.clientHeight} px`);
      for (const b of document.querySelectorAll('.card button')) {
        const r = b.getBoundingClientRect();
        if (r.width < 24) o.push('příkazy jsou moc malé');
        break;
      }
      return o;
    });
    for (const q of o) {
      bad++;
      console.log('  ✗', `${w}×${h} hra:`, q);
    }
    if (w === 1024 || w === 2560) await T.shot('hra_' + w);
  }
  konec();
};
