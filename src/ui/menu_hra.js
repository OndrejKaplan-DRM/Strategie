// Nabídka ve hře: pauza, konec partie s grafem a závěr tažení.
import { COLORS } from '../data/factions.js';
import { MISSIONS, jeUroven, rada } from '../game/missions.js';
import { el } from './hud.js';
import { mmss } from './spolecne.js';

/** Vývoj síly vojska v čase. */
function graph(cv, W) {
  const d = Math.min(2, devicePixelRatio || 1),
    w = (cv.width = cv.clientWidth * d),
    h = (cv.height = cv.clientHeight * d),
    c = cv.getContext('2d'),
    P = W.players.filter((p) => !p.neutral),
    T = Math.max(1, ...P.flatMap((p) => p.stat.hist.map((q) => q.t))),
    M = Math.max(200, ...P.flatMap((p) => p.stat.hist.map((q) => q.a))) * 1.08,
    L = 46 * d,
    B = 22 * d,
    X = (t) => L + (t / T) * (w - L - 10 * d),
    Y = (v) => h - B - (v / M) * (h - B - 26 * d);
  c.font = `700 ${11 * d}px sans-serif`;
  c.fillStyle = '#a79f90';
  c.strokeStyle = '#ffffff18';
  c.lineWidth = d;
  const st = 10 ** Math.floor(Math.log10(M / 2)),
    step = M / st > 6 ? st * 2 : st;
  for (let v = 0; v < M; v += step) {
    c.beginPath();
    c.moveTo(L, Y(v));
    c.lineTo(w - 8 * d, Y(v));
    c.stroke();
    c.textAlign = 'right';
    c.fillText(v, L - 6 * d, Y(v) + 4 * d);
  }
  c.textAlign = 'center';
  const ms = Math.max(1, Math.ceil(T / 60 / 7));
  for (let q = 0; q * 60 <= T; q += ms) c.fillText(q + ' min', Math.max(L + 10 * d, X(q * 60)), h - 6 * d);
  c.textAlign = 'left';
  c.fillStyle = '#d9cfbd';
  c.fillText('Hodnota vojska', L, 15 * d);
  // pás světla nad hlavní základnou prvního hráče
  const s = W.map.starts[P[0].start];
  if (s && W.light.lock === null)
    for (let x = L; x < w - 10 * d; x += 2) {
      const t = ((x - L) / (w - L - 10 * d)) * T;
      c.fillStyle = W.light.at(s.x, s.z, t) > 0.5 ? 'rgba(255,190,90,.12)' : 'rgba(80,110,220,.10)';
      c.fillRect(x, 22 * d, 2, h - B - 22 * d);
    }
  for (const p of P) {
    c.strokeStyle = COLORS[p.color].hex;
    c.lineWidth = 2.4 * d;
    c.lineJoin = 'round';
    c.beginPath();
    p.stat.hist.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q.t), Y(q.a)));
    c.stroke();
  }
}
const ENDING = [
  'Gyrostat leží v kráteru na kusy a zrcadla se zase točí. Světlo přešlo Kalderu, Závod Delta i Ossarium a nikde se nezastavilo.',
  'Voss zůstal u své šachty. Halden ho nenechala zastřelit. Práce je dost a reaktorům pořád rozumí líp než kdokoli jiný.',
  'Molot dál taví, protože ocel nikdy nestačí. Benthos čeká na tmu, protože tma pokaždé přijde. A Pluton počítá, kolik světla ještě zbývá.',
  'Před šesti sty lety tu přistála jedna loď. Na jednu noc to tak zase vypadalo.',
];

/** Metody třídy Menu (this = nabídka). */
export const MenuHra = {
  pauza(s) {
    const a = this.app,
      S = a.session;
    this.root.className = `menu over f-${S.p.faction}`;
    this.back = () => a.resume();
    const m = el('div', 'mid', '<h1>Pauza</h1>');
    s.append(m);
    const it = [['Pokračovat', '', () => a.resume()]];
    if (!S.watch)
      it.push(['Uložit hru', 'Rychle klávesou F5', () => this.open('pozice', { ulozit: true, zpet: 'pauza' })]);
    it.push(
      ['Nahrát hru', S.watch ? '' : 'Rychle klávesou F9', () => this.open('pozice', { zpet: 'pauza' })],
      [
        'Začít znovu',
        S.mission ? (jeUroven(S.mission.def) ? 'Úroveň od začátku' : 'Mise od začátku') : 'Stejná mapa a soupeři',
        () => a.restart(),
        'Opravdu od začátku?',
      ],
      ['Nastavení', '', () => this.open('nastaveni', () => this.open('pauza'))],
      ['Ovládání', '', () => this.open('ohre', 'pauza')]
    );
    if (document.fullscreenEnabled && !window.obal)
      it.push([
        document.fullscreenElement ? 'Zmenšit okno' : 'Celá obrazovka',
        '',
        () => {
          a.full();
          a.resume();
        },
      ]);
    if (!S.watch)
      it.push([
        'Vzdát se',
        '',
        () => {
          a.resume();
          S.end(false, 'Vzdal ses.');
        },
        'Opravdu se vzdát?',
      ]);
    it.push([S.watch ? 'Zpět do nabídky' : 'Odejít do nabídky', S.watch ? '' : 'Partie se uloží', () => a.leave()]);
    if (window.obal) it.push(['Ukončit hru', S.watch ? '' : 'Partie se uloží', () => window.obal.konec()]);
    m.append(this.nav(it));
    m.querySelector('button').dataset.first = 1;
    if (S.mission) {
      // tichá mise úkoly předem neprozradí, ukáže jen ty, o kterých už hráč ví
      const l = S.mission.def.tise ? S.mission.goals.map((g) => g.text) : S.mission.def.goals;
      m.append(el('div', 'dd', l.map((t) => '• ' + t).join('<br>')));
    }
  },
  /** Návrat na obrazovku konce ze seznamu pozic. */
  konec2(s) {
    this.name = 'konec';
    this.konec(s, this.kon);
  },
  konec(s, o) {
    this.kon = o;
    const a = this.app,
      S = o.S,
      W = S.W;
    this.root.className = `menu over f-${S.p.faction}`;
    this.back = () => a.toMenu();
    const m = el(
      'div',
      'mid',
      // tichá mise se jmenuje až teď
      `<h1>${o.watch ? 'Konec záznamu' : o.win ? (S.mission?.def.tise ? S.mission.def.name : 'Vítězství') : 'Porážka'}</h1><p style="margin:-.2em 0 .8em;color:var(--dim)">${o.text ? o.text + ' ' : ''}${S.title}, ${mmss(W.t)}</p>`
    );
    s.append(m);
    const r = el('div', 'res2'),
      cv = document.createElement('canvas'),
      tb = el('table', 'sc');
    r.append(cv);
    m.append(r);
    tb.innerHTML =
      `<tr><th>Hráč</th><th>Vyrobeno</th><th>Ztraceno</th><th>Zničeno</th><th>Zbořeno</th><th>Iridium</th><th>Helium</th></tr>` +
      W.players
        .filter((p) => !p.neutral)
        .map(
          (p) =>
            `<tr><td style="color:${COLORS[p.color].hex}">${p.name}</td><td>${p.stat.made}</td><td>${p.stat.lost}</td><td>${p.stat.killed}</td><td>${p.stat.razed}</td><td>${Math.round(p.stat.J)}</td><td>${Math.round(p.stat.R)}</td></tr>`
        )
        .join('');
    m.append(tb);
    requestAnimationFrame(() => graph(cv, W));
    const b = el('div', 'btns');
    const add = (t, f, c = 'go alt') => {
      const q = el('button', c, t);
      q.onclick = () => {
        a.audio?.ui('vyber');
        f();
      };
      b.append(q);
      return q;
    };
    if (S.mission && o.win) {
      const d = S.mission.def,
        r = rada(d),
        dalsi = r[r.indexOf(d) + 1],
        [kam, jak] = jeUroven(d) ? ['urovne', 'Další úroveň'] : ['tazeni', 'Další mise'];
      if (dalsi) add(jak, () => a.toMenu(kam, dalsi.id), 'go').dataset.first = 1;
      else if (r === MISSIONS) add('Konec tažení', () => a.toMenu('zaver'), 'go').dataset.first = 1;
      else add(jeUroven(d) ? 'Zpět na úrovně' : 'Do tažení', () => a.toMenu(kam), 'go').dataset.first = 1;
    } else add('Hrát znovu', () => a.restart(), 'go').dataset.first = 1;
    if (!o.win && !o.watch && a.poz.seznam().length)
      add('Nahrát pozici', () => this.open('pozice', { zpet: 'konec2' }));
    if (o.zaznam)
      add('Přehrát záznam', async () => {
        const q = a.poz.get(await o.zaznam);
        if (q) a.poz.nahraj(q, true);
      });
    add('Do nabídky', () => a.toMenu());
    m.append(b);
    if (S.mission && jeUroven(S.mission.def) && !o.watch && S.prubeh) m.append(this.prubehPartie(S, o.win));
  },
  /** Tlačítko, které zkopíruje průběh úrovně jako text. Kde schránka nejde, text ukáže označený, aby šel zkopírovat ručně. */
  prubehPartie(S, win) {
    const k = el('div', 'prubeh'),
      t = el('pre', 'dd'),
      c = el('button', 'back pill', 'Zkopírovat průběh partie');
    t.textContent = S.prubeh.text(S, win);
    t.hidden = true;
    c.onclick = () => {
      this.app.audio?.ui('klik');
      const rucne = () => {
        t.hidden = false;
        getSelection().selectAllChildren(t);
        c.textContent = document.execCommand('copy') ? 'Zkopírováno' : 'Označ text a zkopíruj ho ručně';
      };
      (navigator.clipboard?.writeText(t.textContent) || Promise.reject()).then(() => (c.textContent = 'Zkopírováno, vlož ho do chatu'), rucne); // prettier-ignore
    };
    k.append(c, t);
    return k;
  },
  zaver(s) {
    this.back = () => this.open('hlavni');
    s.append(
      el('h1', 'logo lit', 'Dinferno'),
      el(
        'div',
        'about',
        ENDING.map(
          (t, i) => `<p style="font-size:1.24em;max-width:27em;animation-delay:${0.5 + i * 1.6}s" class="rise">${t}</p>`
        ).join('')
      )
    );
    const b = el('div', 'btns'),
      g = el('button', 'go', 'Do nabídky');
    g.onclick = () => this.open('hlavni');
    b.append(g);
    s.append(b);
  },
};
