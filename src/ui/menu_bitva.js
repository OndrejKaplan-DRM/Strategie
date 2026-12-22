// Nabídka: volná bitva (mapa, soupeři, světlo) a výběr mise tažení.
import { MAPS } from '../data/maps.js';
import { FACTIONS, FACTION_IDS, COLORS } from '../data/factions.js';
import { MISSIONS } from '../game/missions.js';
import { DIFFS } from '../sim/ai.js';
import { buildMap } from '../sim/mapgen.js';
import { store } from '../core/settings.js';
import { mapPreview } from './minimap.js';
import { Light } from '../sim/light.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { seg } from './spolecne.js';

const LIGHTS = [
  ['mapa', 'Podle mapy'],
  ['rychle', 'Rychlé střídání'],
  ['svetlo', 'Trvalé světlo'],
  ['tma', 'Trvalá tma'],
];
const LT = {
  mapa: 'Pás světla obejde mapu zhruba za tři a půl minuty.',
  rychle: 'Světlo se střídá dvakrát rychleji, než je zvykem.',
  svetlo: 'Pluton má stále nabité štíty, Benthos se nehojí. Pára se sráží pomalu.',
  tma: 'Benthos je ve svém, Pluton závisí na Daystarech. Pára se sráží naplno.',
};
const NEZNAMO = [
    [2, 'Místa a události'],
    [1, 'Jen místa'],
    [0, 'Nic'],
  ],
  NT = [
    'Čistá bitva bez náhody: žádná zahalená místa ani události.',
    'Na mapě leží místa zahalená mlhou. Co skrývají, se losuje pro každou partii.',
    'Zahalená místa a k tomu občas meteorit, výpadek zrcadel nebo písečná bouře.',
  ];
export const LIGHT_OPT = { mapa: undefined, rychle: { k: 0.55 }, svetlo: { lock: 1 }, tma: { lock: 0 } };

/** Metody třídy Menu (this = nabídka). */
export const MenuBitva = {
  bitva(s) {
    this.root.classList.add('full');
    const a = this.app,
      c = (this.cfg ||= {
        map: 'hraz',
        f: 'hut',
        color: 0,
        light: 'mapa',
        ai: [
          { on: 1, f: 'nahodny', d: 1 },
          { on: 0, f: 'nahodny', d: 1 },
          { on: 0, f: 'nahodny', d: 1 },
        ],
        ...store.get('bitva', {}),
      });
    if (!MAPS[c.map]) c.map = 'hraz';
    this.head(s, 'Bitva', () => this.open('hlavni'));
    const g = el('div', 'skir');
    s.append(g);
    const L = el('div', 'scroll'),
      R = el('div', 'scroll');
    g.append(L, R);
    const maps = el('div', 'maps'),
      mt = el('p', 'mapt');
    L.append(maps, mt);
    const cards = {};
    for (const id in MAPS) {
      const m = MAPS[id],
        b = el(
          'button',
          'map',
          `<canvas></canvas><b>${m.name}</b><span>${m.players === 2 ? '2 hráči' : m.players + ' hráči'}, ${m.size} mapa</span>`
        );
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
    const FO = [...FACTION_IDS.map((f) => [f, FACTIONS[f].name]), ['nahodny', 'Náhoda']];
    const draw = () => {
      store.set('bitva', c);
      for (const id in cards) cards[id].classList.toggle('on', id === c.map);
      const M = MAPS[c.map];
      mt.textContent = M.text;
      R.innerHTML = '';
      const rows = el('div', 'rows');
      R.append(rows);
      const free = COLORS.map((_, i) => i).filter((i) => i !== c.color);
      if (!c.ai.slice(0, M.players - 1).some((q) => q.on === 1)) c.ai[0].on = 1;
      const me = el(
        'div',
        'row',
        `<div class="em">${icon(c.f === 'nahodny' ? 'kostka' : c.f)}</div><b>Ty</b><div class="ss"><span class="sws">Barva<button class="sw" title="Barva: ${COLORS[c.color].name}" aria-label="Změnit barvu"></button></span>${seg(FO, c.f)}</div>`
      );
      me.style.setProperty('--col', COLORS[c.color].hex);
      me.querySelector('.seg').onclick = (e) => {
        const v = e.target.dataset.v;
        if (v) {
          c.f = v;
          a.audio?.ui('klik');
          draw();
        }
      };
      me.querySelector('.sw').onclick = () => {
        c.color = (c.color + 1) % COLORS.length;
        a.audio?.ui('klik');
        draw();
      };
      rows.append(me);
      for (let i = 0; i < M.players - 1; i++) {
        const q = c.ai[i],
          r = el('div', 'row' + (q.on ? '' : ' off'));
        r.style.setProperty('--col', COLORS[free[i]].hex);
        r.innerHTML = `<div class="em">${icon(q.f === 'nahodny' ? 'kostka' : q.f)}</div><div>${
          M.players > 2
            ? seg(
                [
                  [1, 'Soupeř'],
                  [2, 'Spojenec'],
                  [0, 'Nikdo'],
                ],
                q.on,
                'k'
              )
            : '<b>Soupeř</b>'
        }</div><div class="ss">${seg(FO, q.f, 'f')}${seg(
          DIFFS.map((d, j) => [j, d.name]),
          q.d,
          'd'
        )}</div>`;
        r.querySelector('.k')?.addEventListener('click', (e) => {
          if (e.target.dataset.v) {
            q.on = +e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        });
        r.querySelector('.f').onclick = (e) => {
          if (e.target.dataset.v) {
            q.f = e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        };
        r.querySelector('.d').onclick = (e) => {
          if (e.target.dataset.v) {
            q.d = +e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        };
        rows.append(r);
      }
      const dm = Math.max(
        ...c.ai
          .slice(0, M.players - 1)
          .filter((q) => q.on === 1)
          .map((q) => q.d)
      );
      R.append(el('p', 'dd', DIFFS[dm].text));
      const o = el('div', 'opt', `<span>Světlo</span>${seg(LIGHTS, c.light)}`);
      o.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          c.light = e.target.dataset.v;
          a.audio?.ui('klik');
          draw();
        }
      };
      const n = el('div', 'opt', `<span>Neznámo</span>${seg(NEZNAMO, c.neznamo ?? 2)}`);
      n.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          c.neznamo = +e.target.dataset.v;
          a.audio?.ui('klik');
          draw();
        }
      };
      R.append(o, el('p', 'dd', LT[c.light]), n, el('p', 'dd', NT[c.neznamo ?? 2]));
      if (c.f !== 'nahodny') {
        const F = FACTIONS[c.f],
          d = el(
            'div',
            `facd pan f-${c.f}`,
            `<h2>${F.name}</h2><p>${F.lead}</p><div class="t">${F.traits.map((t) => `<div><b>${t[0]}</b>${t[1]}</div>`).join('')}</div>`
          );
        R.append(d);
      } else R.append(el('div', 'facd pan', '<h2>Náhoda</h2><p>Národ se vylosuje při startu.</p>'));
      const bt = el('div', 'btns'),
        go = el('button', 'go', 'Do boje'),
        wa = el('button', 'go alt', 'Jen se dívat');
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c);
      };
      wa.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c, true);
      };
      wa.title = 'Za tebe bude hrát soupeř a ty jen sleduješ celou mapu.';
      go.dataset.first = 1;
      bt.append(go, wa);
      R.append(bt);
    };
    draw();
  },
  tazeni(s, sel) {
    this.root.classList.add('full');
    const done = store.get('tazeni', {}),
      a = this.app;
    this.head(s, 'Tažení', () => this.open('hlavni'));
    const g = el('div', 'miss');
    s.append(g);
    const l = el('div', 'mlist scroll'),
      B = el('div', 'brief pan');
    g.append(l, B);
    const open = (i) => i === 0 || done[MISSIONS[i - 1].id] || done[MISSIONS[i].id] || a.dev;
    let cur =
      sel ??
      Math.max(
        0,
        MISSIONS.findIndex((m) => !done[m.id])
      );
    let diff = store.get('tazeniObt', 1);
    const draw = () => {
      l.innerHTML = '';
      MISSIONS.forEach((m, i) => {
        const b = el(
          'button',
          `mi f-${m.f}${i === cur ? ' on' : ''}${open(i) ? '' : ' lock'}`,
          `<div class="em">${icon(m.f)}</div><div><b>${i + 1}. ${m.name}</b><span>${m.sub}</span></div><div class="st">${done[m.id] ? icon('fajfka') : open(i) ? '' : icon('zamek')}</div>`
        );
        b.onclick = () => {
          cur = i;
          a.audio?.ui('klik');
          draw();
        };
        l.append(b);
      });
      const m = MISSIONS[cur];
      B.className = `brief pan f-${m.f}`;
      B.innerHTML = `<h2>${m.name}</h2><div class="scroll" style="flex:1;min-height:0">${m.brief.map((t) => `<p>${t}</p>`).join('')}<div class="mrow"><canvas class="mprev"></canvas><div><h2 style="font-size:1.2em">Úkoly</h2><ul>${m.goals.map((t) => `<li>${t}</li>`).join('')}</ul></div></div></div><div class="opt"><span>Obtížnost</span>${seg(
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
      B.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          diff = +e.target.dataset.v;
          store.set('tazeniObt', diff);
          a.audio?.ui('klik');
          draw();
        }
      };
      const bt = el('div', 'btns'),
        go = el('button', 'go', open(cur) ? 'Začít misi' : 'Zamčeno');
      go.disabled = !open(cur);
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startMission(m.id, diff);
      };
      go.dataset.first = 1;
      bt.append(go);
      if (!open(cur)) bt.append(el('p', 'dd', 'Nejdřív dokonči předchozí misi.'));
      B.append(bt);
    };
    draw();
  },
};
