// Nabídka: výběr mise tažení nebo zkušební úrovně se zadáním, úkoly, náhledem mapy a přehledem, co hráč smí stavět.
import { EPIZODY, MISSIONS, UROVNE, epizoda, hlasyMise, rada } from '../game/missions.js';
import { moznosti } from '../game/mise/urovne.js';
import { buildMap } from '../sim/mapgen.js';
import { store } from '../core/settings.js';
import { FACTIONS, FACTION_IDS } from '../data/factions.js';
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { models } from '../gfx/view.js';
import { mapPreview } from './minimap.js';
import { Light } from '../sim/light.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { seg } from './spolecne.js';

const veta = (l) => l.join(', ').replace(/, ([^,]*)$/, ' a $1');
const zisky = () => store.get('urovneZisk', {});
/** S čím hráč do úrovně přichází z té minulé: co mu chybí (místo věty, odkud nové věci jsou) a který výzkum už má. */
const prineseno = (m) => {
  const n = m.prenos?.(zisky()) || { vyzkum: [], chybi: [] },
    jm = (id) => (UNITS[id] || BUILDINGS[id]).name;
  return [
    ...(n.chybi.length ? n.chybi.map((id) => `${jm(id)} chybí: ${m.proc[id]}`) : [m.odkud]),
    n.vyzkum.length && `Hotový výzkum z minulé úrovně: ${veta(n.vyzkum.map((id) => UPGRADES[id].name[m.f]))}.`,
  ].filter(Boolean);
};
/** Věta pod dohranou úrovní: co si z ní hráč odnesl a co tam ještě leží. */
const odneseno = (m) => {
  const z = zisky()[m.id];
  if (!z || !m.lezi) return '';
  const co = [...z.veci.map((v) => m.lezi[v]).filter(Boolean)],
    zbylo = Object.keys(m.lezi).filter((v) => !z.veci.includes(v));
  return [
    co.length && `Odnesl sis: ${veta(co)}.`,
    zbylo.length && `Leží tu ještě: ${veta(zbylo.map((v) => m.lezi[v]))}.`,
  ]
    .filter(Boolean)
    .join(' ');
};

/** Metody třídy Menu (this = nabídka). */
export const MenuTazeni = {
  tazeni(s, id) {
    this.vyberMise(s, 'Tažení', [...MISSIONS, ...EPIZODY.filter((e) => !e.skryta).flatMap((e) => e.mise)], id);
  },
  /** Zkušební úrovně: stejná stránka, jen s přehledem možností a volbou odemknout všechny. */
  urovne(s, id) {
    this.vyberMise(s, 'Zkušební úrovně', UROVNE, id);
  },
  vyberMise(s, nazev, L, id) {
    this.root.classList.add('full');
    const done = store.get('tazeni', {}),
      a = this.app,
      stranka = this.name;
    this.head(s, nazev, () => this.open('hlavni'));
    const g = el('div', 'miss');
    s.append(g);
    const l = el('div', 'mlist scroll'),
      B = el('div', 'brief pan'),
      Z = L[0].vrstva ? el('div', 'smis pan scroll') : null; // co hráč v úrovni umí; pod seznamem, kde je místo
    if (Z) {
      const levy = el('div', 'levy');
      levy.append(l, Z);
      g.append(levy, B);
    } else g.append(l, B);
    const open = (i) => {
        const r = rada(L[i]),
          k = r.indexOf(L[i]);
        return (
          k === 0 || done[r[k - 1].id] || done[L[i].id] || a.dev || (!!L[i].vrstva && store.get('urovneVsechny', false))
        );
      },
      // jméno tiché mise se hráč dozví až na jejím konci
      jmeno = (m) => (m.tise && !done[m.id] ? m.sub : m.name);
    let cur = Math.max(
      0,
      L.findIndex((m) => (id ? m.id === id : !done[m.id]))
    );
    let diff = store.get('tazeniObt', 1),
      cteno = -1;
    // zadání čte vypravěč: samo jen napoprvé po výběru mise, pak na tlačítko
    const cti = () =>
      a.audio?.cti(
        hlasyMise(L[cur]),
        hlasyMise(L[cur]) ? L[cur].brief.map((_, i) => `m${MISSIONS.indexOf(L[cur]) + 1}z${i}`) : []
      );
    /** Zkušební úrovně jde otevřít všechny najednou, i bez dohrání té předchozí. */
    const odemkni = () => {
      const o = el('button', 'back pill vse', 'Odemknout všechny');
      o.onclick = () => {
        store.set('urovneVsechny', true);
        a.audio?.ui('vyber');
        draw();
      };
      return o;
    };
    const draw = () => {
      l.innerHTML = '';
      L.forEach((m, i) => {
        const e = epizoda(m),
          k = rada(m).indexOf(m);
        if (e && !k) l.append(el('h3', 'epi', `Epizoda ${e.id}: ${e.name}`));
        const b = el(
          'button',
          `mi f-${m.f}${i === cur ? ' on' : ''}${open(i) ? '' : ' lock'}`,
          `<div class="em">${icon(m.f)}</div><div><b>${k + 1}. ${jmeno(m)}</b><span>${m.tise && !done[m.id] ? 'Zadání nepřišlo' : m.sub}</span></div><div class="st">${done[m.id] ? icon('fajfka') : open(i) ? '' : icon('zamek')}</div>`
        );
        b.onclick = () => {
          cur = i;
          a.audio?.ui('klik');
          draw();
        };
        l.append(b);
      });
      if (L.some((m, i) => m.vrstva && !open(i))) l.append(odemkni());
      const m = L[cur],
        ukoly = m.tise && !done[m.id] ? ['Zjistíš na místě'] : m.goals,
        neseno = odneseno(m),
        souper = m.souperi && store.get('uroven3Souper', m.souperi[0]);
      if (Z)
        Z.replaceChildren(
          el(
            'div',
            '',
            this.smis(m, () => this.name === stranka && draw())
          )
        );
      B.className = `brief pan f-${m.f}`;
      B.innerHTML = `<h2>${jmeno(m)}<button class="cist"${hlasyMise(m) && m.brief.length ? '' : ' hidden'} aria-label="Přečíst zadání znovu" title="Přečíst zadání znovu">${icon('zvuk')}</button></h2><div class="scroll" style="flex:1;min-height:0">${m.brief.map((t) => `<p>${t}</p>`).join('')}<div class="mrow"><canvas class="mprev"></canvas><div><h2 style="font-size:1.2em">Úkoly</h2><ul>${ukoly.map((t) => `<li>${t}</li>`).join('')}</ul>${m.delka ? `<p class="dd">Asi ${m.delka}.</p>` : ''}${prineseno(
        m
      )
        .map((t) => `<p class="dd odk">${t}</p>`)
        .join('')}${neseno ? `<p class="dd odk">${neseno}</p>` : ''}</div></div></div>${
        m.souperi
          ? `<div class="opt sou"><span>Soupeř</span>${seg(
              m.souperi.map((f) => [f, FACTIONS[f]?.name || 'Náhoda']),
              souper
            )}</div>`
          : ''
      }<div class="opt obt"><span>Obtížnost</span>${seg(
        [
          [0, 'Lehká'],
          [1, 'Střední'],
          [2, 'Těžká'],
        ],
        diff
      )}</div>`;
      {
        const mp = (this.mm ||= {}),
          q = (mp[m.id] ||= buildMap(structuredClone(m.map)));
        mapPreview(
          q,
          B.querySelector('.mprev'),
          520,
          new Light(q, { ...m.light, lock: m.light.lock ?? null }),
          m.marks
        );
      }
      B.querySelector('.cist').onclick = cti;
      if (cteno !== cur && open(cur)) {
        cteno = cur;
        cti();
      }
      const volba = (kde, fn) => {
        const e = B.querySelector(kde);
        if (e)
          e.onclick = (x) => {
            const { v } = x.target.dataset;
            if (v === undefined) return;
            fn(v);
            a.audio?.ui('klik');
            draw();
          };
      };
      volba('.obt .seg', (v) => {
        diff = +v;
        store.set('tazeniObt', diff);
      });
      volba('.sou .seg', (v) => store.set('uroven3Souper', v));
      const bt = el('div', 'btns'),
        go = el('button', 'go', open(cur) ? (m.vrstva ? 'Hrát' : 'Začít misi') : 'Zamčeno');
      go.disabled = !open(cur);
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startMission(
          m.id,
          diff,
          m.souperi && { souper: FACTIONS[souper] ? souper : FACTION_IDS[(Math.random() * 3) | 0] }
        );
      };
      go.dataset.first = 1;
      bt.append(go);
      if (!open(cur)) {
        bt.append(
          el(
            'p',
            'dd',
            m.vrstva
              ? 'Otevře se po předchozí úrovni, nebo hned tlačítkem pod seznamem.'
              : 'Nejdřív dokonči předchozí misi.'
          )
        );
      }
      B.append(bt);
    };
    draw();
  },
  /** Co hráč v úrovni smí postavit, vyrobit a vyzkoumat; co přibylo proti minulé, je zvýrazněné. */
  smis(m, znovu) {
    const o = moznosti(m.f, m.vrstva),
      nese = m.prenos?.(zisky()) || { vyzkum: [], chybi: [] },
      veci = [...o.stavby, ...o.stroje],
      M = models(),
      nemaji = veci.map(([id]) => id).filter((id) => !M.has(id)),
      ic = nemaji.length ? {} : this.app.iconsFor(0),
      jm = (id) => (UNITS[id] || BUILDINGS[id]).name,
      radek = (l) =>
        l
          .map(([id, nove]) => {
            const chybi = nese.chybi.includes(id);
            return `<span class="vec${chybi ? ' chybi' : nove ? ' nove' : ''}" title="${jm(id)}${chybi ? ', chybí' : nove ? ', nové' : ''}">${ic[id] ? `<img src="${ic[id]}" alt="">` : '<i></i>'}<small>${jm(id)}</small></span>`;
          })
          .join('');
    if (nemaji.length) M.load(nemaji).then(znovu);
    const vyzkum = o.vyzkum.length
      ? `Výzkum: ${veta(o.vyzkum.map(([id]) => UPGRADES[id].name[m.f]))}.`
      : 'Výzkum zatím žádný.';
    return `<h2 style="font-size:1.2em">Co umíš</h2><div class="veci">${radek(veci)}</div><p class="dd">${vyzkum}</p>`;
  },
};
