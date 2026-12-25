// První úroveň od nabídky po výsledek ve skutečné stránce. Začátek myší a klávesnicí, nebo prstem (TOUCH=1 DPR=2 … 390 844), dál hraje
// tentýž bot jako v test/urovne.mjs, jen přes stejnou cestu rozkazů jako hráč.
import { build } from 'esbuild';

export default async (p, T) => {
  const prst = !!process.env.TOUCH,
    { width: W0, height: H0 } = p.viewportSize(),
    jm = prst ? (W0 < H0 ? '_vyska' : '_sirka') : '';
  let bad = 0;
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      bad++;
      T.errs.push(t);
    }
  };
  const cdp = prst && (await p.context().newCDPSession(p)),
    klik = async (x, y) => {
      if (!prst) return p.mouse.click(x, y);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] });
      await T.wait(40);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return T.wait(200);
    },
    /** Klikne na prvek; musí být v okně a nesmí ho nic zakrývat. */
    na = async (sel, text) => {
      let s = null;
      // nabídka najíždí; při softwarovém kreslení to trvá déle než ve hře
      for (let i = 0; i < 20 && !(s?.jde && s.w); i++) {
        if (i) await T.wait(250);
        s = await T.js(
          ([sel, text]) => {
            const e = [...document.querySelectorAll(sel)].find(
              (q) => q.offsetParent !== null && (!text || q.textContent.includes(text))
            );
            if (!e) return null;
            e.scrollIntoView({ block: 'center' });
            const r = e.getBoundingClientRect(),
              x = r.left + r.width / 2,
              y = r.top + r.height / 2,
              t = document.elementFromPoint(x, y);
            return { x, y, jde: !!t && (e.contains(t) || t.contains(e)), w: r.right <= innerWidth + 1 && r.left >= -1 };
          },
          [sel, text]
        );
      }
      ok(s?.jde && s.w, `na „${text || sel}“ jde kliknout`, s?.jde && s.w ? undefined : s);
      if (s) await klik(s.x, s.y);
      await T.wait(250);
    },
    text = (sel) => T.js((sel) => document.querySelector(sel)?.textContent || '', sel),
    ukoly = () => T.js(() => app.session.mission.goals.map((g) => (g.done ? '✓ ' : '') + g.text)),
    hra = () =>
      p.waitForFunction(() => app.state === 'game' && app.session?.opened && !app.busy, null, { timeout: 150000 });

  await klik(5, 5);
  await T.js(() => {
    localStorage.removeItem('dinferno.tazeni');
    localStorage.removeItem('dinferno.urovneVsechny');
    app.dev = false; // vývojové sestavení má jinak odemčené všechno
    app.toMenu();
  });
  await p.waitForFunction(() => app.state === 'menu' && !app.hold && app.menu.name === 'hlavni', null, {
    timeout: 60000,
  });
  await T.wait(800);

  // ── nabídka ──
  await na('.nav button', 'Zkušební úrovně');
  await T.wait(500);
  const n = await T.js(() => document.querySelectorAll('.mi').length);
  ok(n >= 1, 'stránka úrovní je plná', n);
  ok(await T.js(() => document.documentElement.scrollWidth <= innerWidth), 'stránka nepřetéká do šířky');
  await p.waitForFunction(() => document.querySelectorAll('.vec img').length > 0, null, { timeout: 60000 });
  ok(
    await T.js(() => document.querySelectorAll('.vec').length === document.querySelectorAll('.vec img').length),
    'u každé věci, kterou hráč umí, je obrázek'
  );
  await T.shot('uroven_nabidka' + jm);
  if (n > 1) {
    ok((await T.js(() => document.querySelectorAll('.mi.lock').length)) === n - 1, 'další úrovně jsou zamčené');
    await T.js(() => document.querySelectorAll('.mi')[1].click());
    await T.wait(300);
    ok((await text('.brief .go')) === 'Zamčeno', 'zamčená úroveň nejde spustit');
    await na('.brief .vse', 'Odemknout všechny');
    ok(await T.js(() => !document.querySelector('.mi.lock') && !document.querySelector('.brief .go').disabled), 'Odemknout všechny je otevře'); // prettier-ignore
    await T.wait(1200);
    await T.shot('uroven_nabidka2' + jm);
    await T.js(() => document.querySelectorAll('.mi')[0].click());
    await T.wait(200);
  }
  await na('.brief .obt button', 'Lehká');
  await na('.brief .go', 'Hrát');
  await hra();
  await T.wait(2500);

  // ── začátek hry ──
  let u = await ukoly();
  ok(u.length === 4 && /\(0\/4\)/.test(u[0]) && /zbývá \d/.test(u[3]), 'úkoly ukazují, kolik chybí', u);
  ok(!/ [QWERAFH]\b|F2/.test(prst ? await text('.obj') : ''), 'na dotyku rady nemluví o klávesách', prst ? await text('.obj') : undefined); // prettier-ignore
  await T.shot('uroven_start' + jm);
  await T.js(() => {
    app.set.v.okraj = false;
    app.quality.tick = () => 0;
  });
  const bod = await T.js(() => {
    const { V, W } = app.session,
      u = W.units.find((q) => {
        if (q.owner || !q.def.worker) return false;
        const m = V.pos(q),
          s = V.project(m.x, m.y + m.h * 0.4, m.z);
        return s.x > 20 && s.x < innerWidth - 90 && s.y > 130 && s.y < innerHeight * 0.55;
      }),
      m = V.pos(u),
      s = V.project(m.x, m.y + m.h * 0.4, m.z);
    return { x: s.x, y: s.y };
  });
  await T.js(() => {
    app.session.paused = true; // dělník se jinak při softwarovém kreslení hne dřív, než na něj dojde klik
  });
  await T.wait(300);
  await klik(bod.x, bod.y);
  await T.wait(300);
  if (!(await T.js(() => app.session.hud.sel[0]?.type === 'kovar'))) await na('.lb[data-l="delnik"], .side .idle');
  ok(await T.js(() => app.session.hud.sel[0]?.type === 'kovar'), 'klik vybere Karbid');
  if (prst) await na('.card .cb');
  else await p.keyboard.press('KeyB');
  await T.wait(250);
  const stavby = await T.js(() => app.session.hud.cur.filter((s) => s?.bld).map((s) => s.name));
  ok(stavby.join() === 'Konvertor,Energoblok,Arzenál', 'v nabídce staveb jsou jen tři povolené', stavby);
  await T.shot('uroven_stavby' + jm);
  if (prst) await na('.card .cb:nth-child(2)');
  else await p.keyboard.press('KeyW');
  await T.wait(200);
  ok(await T.js(() => app.session.input.placing === 'kotelna'), 'Energoblok jde umístit');
  const pl = await T.js(() => {
    const S = app.session,
      I = S.input;
    for (let y = innerHeight * 0.2; y < innerHeight - S.hud.L.hC - 70; y += 12)
      for (let x = innerWidth * 0.3; x < innerWidth - 90; x += 12) {
        I.mx = x;
        I.my = y;
        I.updatePlace();
        if (S.V.place.ok && !S.V.place.warn) return { x, y };
      }
    return null;
  });
  ok(!!pl, 'na obrazovce je pro něj místo');
  if (prst) await na('.potvrd .ano');
  else {
    await p.mouse.move(pl.x, pl.y);
    await T.wait(200);
    await p.mouse.click(pl.x, pl.y);
  }
  await T.wait(300);
  ok(await T.js(() => app.session.W.units.some((q) => q.order.t === 'build' && q.order.type === 'kotelna')), 'stavba je zadaná'); // prettier-ignore
  await T.js(() => {
    app.session.paused = false;
    app.session.hud.unbanner();
  });

  // ── zbytek odehraje bot ──
  const kod = await build({
    stdin: {
      contents: `import { BOTI_UROVNI } from './test/boti_urovni.mjs'; import { rng } from './src/core/math.js';
        window.BOT = (S, k) => BOTI_UROVNI[S.mission.def.id](S.W, S.p, S.mission, rng(5), k, (l, c) => S.cmdIds(l, c));`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'iife',
  });
  await p.addScriptTag({ content: kod.outputFiles[0].text });
  await T.js(() => {
    window.bot = window.BOT(app.session, 0.5);
    /** Odehraje s vteřin hry bez kreslení. */
    window.hraj = (s) => {
      const S = app.session;
      for (let i = 0; i < s * 20 && !S.mission.over; i++) {
        S.W.step();
        S.drain();
        S.W.events.length = 0;
        window.bot();
      }
      S.evq.length = 0;
      return S.W.t;
    };
  });
  await T.js(() => window.hraj(100));
  await T.wait(1200);
  u = await ukoly();
  ok(
    u.some((t) => /\([1-4]\/4\)/.test(t)),
    'počítadlo staveb běží',
    u
  );
  let t = 0;
  for (let i = 0; i < 30 && !(await T.js(() => app.session.mission.over)); i++) {
    t = await T.js(() => window.hraj(30));
    if (i === 6) {
      await T.js(() => {
        const S = app.session,
          a = S.W.units.filter((q) => q.owner === 0 && !q.def.worker);
        if (a.length) S.input.jump({ x: a[0].x, z: a[0].z + 2 });
      });
      await T.wait(1500);
      await T.shot('uroven_boj' + jm);
    }
  }
  ok((await T.js(() => app.session.mission.over)) === 'win', 'bot úroveň vyhrál', `${(t / 60).toFixed(1)} min`);
  u = await ukoly();
  ok(
    u.every((q) => q.startsWith('✓')),
    'všechny úkoly jsou odškrtnuté',
    u
  );

  // ── výsledek ──
  await p.waitForFunction(() => app.state === 'end' && app.menu.name === 'konec', null, { timeout: 90000 });
  await T.wait(900);
  ok(/Kondenzátor/.test(await text('.mid p')), 'výsledek říká, co hráč získal', await text('.mid p'));
  await T.shot('uroven_vysledek' + jm);
  ok(await T.js(() => JSON.parse(localStorage.getItem('dinferno.tazeni')).zakladni === 1), 'postup se uložil');
  if (n > 1) {
    await na('.mid button', 'Další úroveň');
    await p.waitForFunction(() => app.state === 'menu' && !app.hold && app.menu.name === 'urovne', null, {
      timeout: 60000,
    });
    await T.wait(800);
    ok(/^2\./.test(await text('.mi.on b')), 'nabídka nabízí druhou úroveň', await text('.mi.on b'));
  }
  console.log('nepovedlo se:', bad);
};
