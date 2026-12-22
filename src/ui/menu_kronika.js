// Nabídka: Kronika (encyklopedie jednotek, staveb a pravidel).
import { models } from '../gfx/view.js';
import { FACTIONS, FACTION_IDS } from '../data/factions.js';
import { UNITS, ABILITIES } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { VS } from '../data/vs.js';
import { icon } from './icons.js';
import { el } from './hud.js';

const TAGN = {
  lehky: 'lehký',
  tezky: 'těžký',
  stroj: 'stroj',
  tvor: 'tvor',
  sklo: 'sklo',
  obr: 'kolos',
  vzduch: 'letec',
  stavba: 'stavba',
};

const RULES = `<h3>Pravidla Morany</h3><p>Nad Moranou obíhá věnec zrcadel. Přes krajinu proto putuje pás světla a za ním tma. Nahoře uprostřed vidíš lištu: kde na mapě právě svítí a za jak dlouho se to u tebe změní.</p><p><b style="color:#ffd27a">Rudu</b> lámou dělníci v ložiskách. Na slunci skála praská a odkrývá další, i v těch skoro vytěžených.</p><p><b style="color:#7fe6f5">Voda</b> se sráží z páry na průduších. Ve tmě čtyřikrát rychleji než na světle.</p><p><b style="color:#ffb27a">Zázemí</b> určuje, kolik vojska uživíš.</p><p><b>Wolfram</b> světlo neřeší. <b>Abyssalis</b> se ve tmě hojí a zrychluje. <b>Axiom</b> si na světle nabíjí štíty a ve tmě mu je obnoví jen Daystar.</p><p>Kdy zaútočit, je proto stejně důležité jako čím. Proti Axiomu choď v noci, proti Abyssalis ve dne.</p>`;

/** Metody třídy Menu (this = nabídka). */
export const MenuKronika = {
  kronika(s) {
    this.root.classList.add('vit');
    const a = this.app,
      K = this.kro;
    this.head(s, 'Kronika', () => this.open('hlavni'));
    const g = el('div', 'chron');
    s.append(g);
    const L = el('div', 'scroll');
    g.append(L);
    const draw = () => {
      const F = FACTIONS[K.f];
      this.root.className = `menu vit f-${K.f}`;
      L.innerHTML = '';
      const tb = el(
        'div',
        'tabs',
        FACTION_IDS.map(
          (f) =>
            `<button class="tab f-${f}${f === K.f && !K.rules ? ' on' : ''}" data-f="${f}">${icon(f)}${FACTIONS[f].name}</button>`
        ).join('') +
          `<button class="tab${K.rules ? ' on' : ''}" data-r="1" style="--ac:#ffd27a">${icon('slunce')}Pravidla</button>`
      );
      tb.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        a.audio?.ui('klik');
        if (b.dataset.r) K.rules = true;
        else {
          K.rules = false;
          K.f = b.dataset.f;
          K.t = FACTIONS[K.f].lead_unit || { hut: 'nytar', priliv: 'hejno', chor: 'tenor' }[K.f];
        }
        draw();
      };
      L.append(tb);
      const us = Object.values(UNITS).filter((u) => u.f === K.f),
        bs = Object.values(BUILDINGS).filter((u) => u.f === K.f),
        M = models(),
        need = K.rules ? ['majak'] : [...us, ...bs].map((u) => u.id);
      if (need.some((k) => !M.has(k))) {
        a.vit = null;
        L.append(el('p', 'cd2 pan', 'Vytahuji modely ze skladu…'));
        M.load(need).then(() => {
          if (this.name === 'kronika') draw();
        });
        return;
      }
      if (K.rules) {
        a.vit = { type: 'majak', color: 2, zoom: 1.9 };
        L.append(el('div', 'cd2 pan', RULES));
        return;
      }
      const col = { hut: 0, priliv: 1, chor: 4 }[K.f],
        ic = a.iconsFor(col);
      const gr = (l) => {
        const e = el(
          'div',
          'cgr',
          l
            .map(
              (u) =>
                `<button class="ci${u.id === K.t ? ' on' : ''}" data-t="${u.id}" title="${u.name}" aria-label="${u.name}"><img src="${ic[u.id]}" alt=""></button>`
            )
            .join('')
        );
        e.onclick = (q) => {
          const b = q.target.closest('button');
          if (b) {
            K.t = b.dataset.t;
            a.audio?.ui('klik');
            draw();
            if (UNITS[K.t]) a.audio?.unit({ type: K.t, def: UNITS[K.t] }, 'vyber', null);
          }
        };
        return e;
      };
      L.append(gr(us), gr(bs));
      const u = UNITS[K.t] || BUILDINGS[K.t];
      a.vit = { type: u.id, color: col, walk: u.kind === 'u' && !u.air, hit: !!u.w };
      L.append(el('div', 'cd2 pan', this.detail(u, F)));
    };
    draw();
  },
  detail(u) {
    const w = u.w,
      st = [
        ['Zdraví', u.hp],
        u.lesk && ['Štít', u.lesk],
        ['Pancíř', u.armor],
        u.speed && ['Rychlost', String(u.speed).replace('.', ',')],
        w && [
          'Útok',
          w.kind === 'canon'
            ? `${w.dmg}, ${w.dmg + w.step}, ${w.dmg + 2 * w.step}`
            : w.kind === 'ramp'
              ? `${w.dmg} až ${w.max}`
              : `${w.dmg}${w.targets ? ' × ' + w.targets : ''}`,
        ],
        w && ['Dostřel', w.range < 1 ? 'zblízka' : String(w.range).replace('.', ',')],
        w && ['Rána každých', String(w.cd).replace('.', ',') + ' s'],
        w && ['Na letce', w.air ? 'ano' : 'ne'],
        ['Cena', `${u.cost[0]}${u.cost[1] ? ' + ' + u.cost[1] + ' vody' : ''}`],
        ['Čas', u.time + ' s'],
        u.sup && [u.kind === 'u' ? 'Zázemí' : 'Dává zázemí', u.sup],
      ].filter(Boolean);
    const v = VS[u.id];
    return `<h3>${u.name}${u.kod ? ` <small class="kod">${u.kod}</small>` : ''}</h3><div class="rl">${u.role || (u.hq ? 'Hlavní stavba' : u.tower ? 'Obranná věž' : u.lab ? 'Výzkum' : u.train ? 'Výrobna' : u.well ? 'Sběr vody' : 'Zázemí')} <span style="color:var(--dim);font-weight:500">${(
      u.tags || []
    )
      .filter((t) => t !== 'stavba')
      .map((t) => TAGN[t])
      .join(
        ', '
      )}</span></div><p>${u.desc}</p><div class="cst">${st.map(([k, q]) => `<i>${k}</i><b>${q}</b>`).join('')}</div>${(u.abil || []).map((x) => `<p style="margin-top:.6em"><b style="color:var(--ac)">${ABILITIES[x].name}.</b> ${ABILITIES[x].desc}</p>`).join('')}${v ? `<div class="vs">${v.g.length ? `<div><b>Silný proti:</b> ${v.g.map((t) => UNITS[t].name).join(', ')}</div>` : ''}${v.b.length ? `<div><b class="n">Pozor na:</b> ${v.b.map((t) => UNITS[t].name).join(', ')}</div>` : ''}</div>` : ''}${u.lab ? `<p style="margin-top:.6em">${u.lab.map((x) => `<b style="color:var(--ac)">${UPGRADES[x].name[u.f]}.</b> ${UPGRADES[x].desc}`).join('<br>')}</p>` : ''}`;
  },
};
