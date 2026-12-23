// Nabídka: vlastní hra. Vlevo mapa, vpravo hráči a týmy nebo pravidla (druh hry, zásoby, světlo, mlha…).
import { MAPS } from '../data/maps.js';
import { FACTIONS, FACTION_IDS, COLORS } from '../data/factions.js';
import { DIFFS } from '../sim/ai.js';
import { DRUHY } from '../sim/druhy.js';
import { buildMap } from '../sim/mapgen.js';
import { store } from '../core/settings.js';
import { mapPreview } from './minimap.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { seg } from './spolecne.js';

export const LIGHT_OPT = { mapa: undefined, rychle: { k: 0.55 }, svetlo: { lock: 1 }, tma: { lock: 0 } };
/** Výchozí zásoby každého hráče: iridium, helium. */
export const ZASOBY = { bezne: [60, 0], bohate: [600, 200], valecne: [2500, 1000] };
export const VYCHOZI = {
  map: 'hraz',
  f: 'hut',
  color: 0,
  tym: 1,
  light: 'mapa',
  neznamo: 2,
  zver: 1,
  druh: 'zniceni',
  cile: { ruda: 8000, jatka: 20 },
  zasoby: 'bezne',
  loziska: 1,
  strop: 0,
  mlha: 'tma',
  starty: 'losem',
};
const AI = (i) => ({ on: i ? 0 : 1, f: 'nahodny', d: 1, tym: i + 2 });
/** Pravidla v nabídce: klíč, jméno, volby [hodnota, jméno, vysvětlení]. */
const PRAVIDLA = [
  ['druh', 'Druh hry', Object.entries(DRUHY).map(([k, d]) => [k, d.name, d.text])],
  [
    'zasoby',
    'Zásoby na začátku',
    [
      ['bezne', 'Běžné', 'Každý začíná od nuly s hlavní stavbou a dělníky.'],
      ['bohate', 'Bohaté', '600 iridia a 200 helia. Rozjezd se zkrátí asi o tři minuty.'],
      ['valecne', 'Válečné', '2 500 iridia a 1 000 helia. Boj začne skoro hned.'],
    ],
  ],
  [
    'loziska',
    'Ložiska na mapě',
    [
      [1, 'Běžná', 'Ložiska časem dojdou a je potřeba se rozšiřovat.'],
      [3, 'Trojnásobná', 'Základna vydrží celou bitvu.'],
      [50, 'Nevyčerpatelná', 'Iridium nedojde nikdy, rozhoduje jen vojsko.'],
    ],
  ],
  [
    'strop',
    'Největší vojsko',
    [
      [0, 'Podle mapy', 'Zázemí nejvýš 120 ve dvou hráčích, 90 ve více.'],
      [60, '60', 'Malé armády, každá jednotka se počítá.'],
      [200, '200', 'Velké bitvy. Slabší počítač se u nich zapotí.'],
    ],
  ],
  [
    'light',
    'Světlo',
    [
      ['mapa', 'Podle mapy', 'Pás světla obejde mapu zhruba za tři a půl minuty.'],
      ['rychle', 'Rychlé střídání', 'Světlo se střídá dvakrát rychleji, než je zvykem.'],
      ['svetlo', 'Trvalé světlo', 'Pluton má stále nabité štíty, Benthos se nehojí. Helia přitéká málo.'],
      ['tma', 'Trvalá tma', 'Benthos je ve svém, Pluton závisí na Daystarech. Helium teče naplno.'],
    ],
  ],
  [
    'neznamo',
    'Neznámo',
    [
      [2, 'Místa a události', 'Zahalená místa a k tomu občas meteorit, výpadek zrcadel nebo písečná bouře.'],
      [1, 'Jen místa', 'Na mapě leží místa zahalená mlhou. Co skrývají, se losuje pro každou partii.'],
      [0, 'Nic', 'Čistá bitva bez náhody: žádná zahalená místa ani události.'],
    ],
  ],
  [
    'zver',
    'Zvěř',
    [
      [1, 'Žije', 'Plaché houfy prozradí, že někdo jde. Krotká zvířata nosí iridium. Dravci hlídají vzdálená ložiska.'],
      [0, 'Nežije', 'Na mapě jsou jen hráči.'],
    ],
  ],
  [
    'mlha',
    'Mapa',
    [
      ['tma', 'Neprozkoumaná', 'Krajinu musíš nejdřív obejít.'],
      ['teren', 'Známý terén', 'Krajinu znáš předem, soupeře ne.'],
      ['odkryta', 'Odkrytá', 'Vidíš všechno a všichni vidí tebe.'],
    ],
  ],
  [
    'starty',
    'Startovní místa',
    [
      ['losem', 'Losem', 'Kdo kde začne, rozhodne náhoda. Spojenci jsou vždy sousedé.'],
      ['pevne', 'Pevná', 'Začínáš na prvním místě mapy, ostatní po řadě.'],
    ],
  ],
];
/** Uložené volby doplní o výchozí a převede je ze starší verze, kde měl soupeř jen „spojenec“. */
function nacti() {
  const u = store.get('bitva', {}),
    c = { ...VYCHOZI, ...u, cile: { ...VYCHOZI.cile, ...u.cile } };
  c.ai = [0, 1, 2].map((i) => {
    const q = { ...AI(i), ...u.ai?.[i] };
    if (q.on === 2) Object.assign(q, { on: 1, tym: c.tym });
    return q;
  });
  if (!MAPS[c.map]) c.map = VYCHOZI.map;
  for (const [k, , l] of PRAVIDLA) if (!l.some((q) => q[0] === c[k])) c[k] = VYCHOZI[k];
  return c;
}

/** Metody třídy Menu (this = nabídka). */
export const MenuBitva = {
  bitva(s) {
    this.root.classList.add('full');
    const a = this.app,
      c = (this.cfg ||= nacti());
    this.head(s, 'Vlastní hra', () => this.open('hlavni'));
    const g = el('div', 'skir'),
      L = el('div', 'scroll'),
      R = el('div', 'vh'),
      z = el('div', 'zal'),
      T = el('div', 'scroll vht'),
      P = el('div', 'vhp');
    s.append(g);
    g.append(L, R);
    R.append(z, T, P);
    // ── mapy ──
    const maps = el('div', 'maps'),
      mt = el('p', 'mapt'),
      cards = {};
    L.append(maps, mt);
    for (const id in MAPS) {
      const m = MAPS[id],
        b = el('button', 'map', `<canvas></canvas><b>${m.name}</b><span>${m.players} hráči, ${m.size}</span>`);
      b.onclick = () => {
        c.map = id;
        a.audio?.ui('klik');
        draw();
      };
      maps.append(b);
      cards[id] = b;
    }
    const todo = Object.keys(MAPS);
    const step = () => {
      if (this.name !== 'bitva' || !todo.length) return;
      const id = todo.shift(),
        cv = cards[id].querySelector('canvas');
      a.maps ||= {};
      a.maps[id] ||= buildMap(structuredClone(MAPS[id]));
      mapPreview(a.maps[id], cv);
      setTimeout(step, 16);
    };
    setTimeout(step, 30);

    /** Přepínač, který zapíše hodnotu do nastavení a stránku překreslí. */
    const volba = (e, cil, klic, cislo) => {
      e.onclick = (x) => {
        const v = x.target.dataset.v;
        if (v === undefined) return;
        cil[klic] = cislo ? +v : v;
        a.audio?.ui('klik');
        draw();
      };
    };
    const FO = [...FACTION_IDS.map((f) => [f, FACTIONS[f].name]), ['nahodny', 'Náhoda']],
      TYM = [1, 2, 3, 4].map((t) => [t, t]);
    const hraci = (M) => {
      const rows = el('div', 'rows'),
        vic = M.players > 2,
        free = COLORS.map((_, i) => i).filter((i) => i !== c.color);
      if (vic) {
        const pr = el('div', 'predv', '<span>Rychle nastavit</span>');
        for (const [n, tymy] of [
          ['Každý sám', [1, 2, 3, 4]],
          ['Dva na dva', [1, 1, 2, 2]],
          ['Jeden proti třem', [1, 2, 2, 2]],
        ]) {
          const b = el('button', 'back pill', n);
          b.onclick = () => {
            c.tym = tymy[0];
            c.ai.forEach((q, i) => Object.assign(q, { on: 1, tym: tymy[i + 1] }));
            a.audio?.ui('klik');
            draw();
          };
          pr.append(b);
        }
        T.append(pr);
      }
      const tym = (v) => (vic ? `<span class="sws">Tým${seg(TYM, v, 't')}</span>` : '');
      const me = el(
        'div',
        'row',
        `<div class="em">${icon(c.f === 'nahodny' ? 'kostka' : c.f)}</div><div class="kdo"><b>Ty</b>${tym(c.tym)}</div><div class="ss"><span class="sws">Barva<button class="sw" title="Barva: ${COLORS[c.color].name}" aria-label="Změnit barvu"></button></span>${seg(FO, c.f, 'f')}</div>`
      );
      me.style.setProperty('--col', COLORS[c.color].hex);
      volba(me.querySelector('.f'), c, 'f');
      if (vic) volba(me.querySelector('.t'), c, 'tym', true);
      me.querySelector('.sw').onclick = () => {
        c.color = (c.color + 1) % COLORS.length;
        a.audio?.ui('klik');
        draw();
      };
      rows.append(me);
      for (let i = 0; i < M.players - 1; i++) {
        const q = c.ai[i],
          r = el('div', 'row' + (q.on || !vic ? '' : ' off'));
        r.style.setProperty('--col', COLORS[free[i]].hex);
        r.innerHTML = `<div class="em">${icon(q.f === 'nahodny' ? 'kostka' : q.f)}</div><div class="kdo">${
          vic
            ? seg(
                [
                  [1, 'Počítač'],
                  [0, 'Nikdo'],
                ],
                q.on,
                'k'
              )
            : '<b>Počítač</b>'
        }${tym(q.tym)}</div><div class="ss">${seg(FO, q.f, 'f')}${seg(
          DIFFS.map((d, j) => [j, d.name]),
          q.d,
          'd'
        )}</div>`;
        if (vic) {
          volba(r.querySelector('.k'), q, 'on', true);
          volba(r.querySelector('.t'), q, 'tym', true);
        }
        volba(r.querySelector('.f'), q, 'f');
        volba(r.querySelector('.d'), q, 'd', true);
        rows.append(r);
      }
      T.append(rows);
      const souperi = c.ai.slice(0, M.players - 1).filter((q) => (q.on || !vic) && (!vic || q.tym !== c.tym));
      if (souperi.length) T.append(el('p', 'dd', DIFFS[Math.max(...souperi.map((q) => q.d))].text));
      if (c.f !== 'nahodny') {
        const F = FACTIONS[c.f];
        T.append(
          el(
            'div',
            `facd pan f-${c.f}`,
            `<h2>${F.name}</h2><p>${F.lead}</p><div class="t">${F.traits.map((t) => `<div><b>${t[0]}</b>${t[1]}</div>`).join('')}</div>`
          )
        );
      } else T.append(el('div', 'facd pan', '<h2>Náhoda</h2><p>Národ se vylosuje při startu.</p>'));
    };
    const pravidla = () => {
      const w = el('div', 'prav');
      for (const [k, jmeno, l] of PRAVIDLA) {
        const v = el('div', '', seg(l, c[k])),
          D = DRUHY[c.druh];
        volba(v.firstChild, c, k, typeof l[0][0] === 'number');
        w.append(el('span', 'pj', jmeno), v);
        if (k === 'druh' && D.cile) {
          const o = el(
            'div',
            'cil',
            `<span>Cíl</span>${seg(
              D.cile.map((q) => [q, D.popis(q)]),
              c.cile[c.druh]
            )}`
          );
          volba(o.lastChild, c.cile, c.druh, true);
          v.append(o);
        }
        v.append(el('p', 'dd', l.find((q) => q[0] === c[k])[2]));
      }
      T.append(w);
    };
    const draw = () => {
      store.set('bitva', c);
      for (const id in cards) cards[id].classList.toggle('on', id === c.map);
      const M = MAPS[c.map],
        vic = M.players > 2,
        prav = this.vhz === 'pravidla',
        jine = PRAVIDLA.filter(([k]) => c[k] !== VYCHOZI[k]),
        kde = T.scrollTop;
      mt.textContent = M.text;
      z.innerHTML = seg(
        [
          ['hraci', 'Hráči'],
          ['pravidla', `Pravidla${jine.length ? ` (${jine.length})` : ''}`],
        ],
        prav ? 'pravidla' : 'hraci'
      );
      z.onclick = (e) => {
        if (!e.target.dataset.v) return;
        this.vhz = e.target.dataset.v;
        a.audio?.ui('klik');
        draw();
        T.scrollTop = 0;
      };
      T.innerHTML = '';
      if (prav) pravidla();
      else hraci(M);
      T.scrollTop = kde;
      // ── spodní lišta: co se bude hrát a start ──
      P.innerHTML = '';
      const jmena = PRAVIDLA.filter(([k]) => k === 'druh' || c[k] !== VYCHOZI[k]).map(([k, n, l]) => {
        const t = l.find((q) => q[0] === c[k])[1];
        if (k === 'druh') return DRUHY[c.druh].cile ? `${t} (${DRUHY[c.druh].popis(c.cile[c.druh])})` : t;
        return `${n.toLowerCase()}: ${t.toLowerCase()}`;
      });
      if (!jine.length) jmena.push('běžná pravidla');
      const hraje = c.ai.slice(0, M.players - 1).filter((q) => !vic || q.on),
        ok = !vic || hraje.some((q) => q.tym !== c.tym);
      P.append(
        el(
          'p',
          'dd',
          ok ? `Hraje se: ${jmena.join(', ')}` : 'Všichni jsou v jednom týmu. Dej aspoň jednoho soupeře do jiného.'
        )
      );
      const bt = el('div', 'btns'),
        go = el('button', 'go', 'Do boje'),
        wa = el('button', 'go alt', 'Jen se dívat');
      go.disabled = wa.disabled = !ok;
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c);
      };
      wa.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c, true);
      };
      wa.title = 'Za tebe bude hrát počítač a ty jen sleduješ celou mapu.';
      go.dataset.first = 1;
      bt.append(go, wa);
      if (jine.length) {
        const v = el('button', 'back pill', 'Výchozí pravidla');
        v.onclick = () => {
          for (const [k] of PRAVIDLA) c[k] = VYCHOZI[k];
          c.cile = { ...VYCHOZI.cile };
          a.audio?.ui('klik');
          draw();
        };
        bt.append(v);
      }
      P.append(bt);
    };
    draw();
  },
};
