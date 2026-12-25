// Pomůcky zkoušek úrovní ve skutečné stránce: klik myší nebo prstem, čekání na nabídku a hru, bot hrající za hráče.
import { build } from 'esbuild';

export async function pomucky(p, T) {
  const prst = !!process.env.TOUCH,
    { width: W0, height: H0 } = p.viewportSize(),
    jm = prst ? (W0 < H0 ? '_vyska' : '_sirka') : '';
  const stav = { bad: 0 };
  const ok = (c, t, x) => {
    console.log(c ? '  ok ' : '  ✗ CHYBA', t, x === undefined ? '' : JSON.stringify(x));
    if (!c) {
      stav.bad++;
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
  /** Otevře hlavní nabídku s čistým postupem. */
  const odZacatku = async () => {
    await klik(5, 5);
    await T.js(() => {
      localStorage.removeItem('dinferno.tazeni');
      localStorage.removeItem('dinferno.urovneVsechny');
      app.dev = false; // vývojové sestavení má jinak odemčené všechno
      app.toMenu();
    });
    await nabidka('hlavni');
    await T.wait(800);
  };
  /** Počká, až bude vidět stránka nabídky daného jména. */
  const nabidka = (jmeno) =>
    p.waitForFunction((j) => app.state === 'menu' && !app.hold && app.menu.name === j, jmeno, { timeout: 60000 });
  /** Vloží do stránky bota z test/boti_urovni.mjs; hraje stejnou cestou rozkazů jako hráč. window.hraj(s) odehraje s vteřin bez kreslení. */
  const vlozBota = async (dovednost) => {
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
    await T.js((k) => {
      window.bot = window.BOT(app.session, k);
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
    }, dovednost);
  };
  return { prst, jm, stav, ok, klik, na, text, ukoly, hra, odZacatku, nabidka, vlozBota };
}
