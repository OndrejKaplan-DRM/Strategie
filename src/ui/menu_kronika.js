// Nabídka: Kronika (encyklopedie jednotek, staveb a pravidel).
import { PLANETA, PRIBEHY, ZAZNAMY } from '../data/pribehy.js';
import { store } from '../core/settings.js';
import { models } from '../gfx/view.js';
import { FACTIONS, FACTION_IDS } from '../data/factions.js';
import { UNITS } from '../data/units.js';
import { ABILITIES } from '../data/schopnosti.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES, popisVyzkumu } from '../data/upgrades.js';
import { SUROVINY, popisSuroviny } from '../data/suroviny.js';
import { VS } from '../data/vs.js';
import { ZVIRATA, zijeV } from '../data/zver.js';
import { BIOMES } from '../data/biomes.js';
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

const RULES = `<h3>Inferno d</h3>${PLANETA.map((t) => `<p>${t}</p>`).join('')}<h3>Co se těží a proč</h3>${Object.entries(
  SUROVINY
)
  .map(
    ([k, s]) =>
      `<div class="sur">${icon(s.ikona)}<p><b style="color:${s.barva}">${s.name}</b> ${popisSuroviny(k)}</p></div>`
  )
  .join(
    ''
  )}<h3>Pravidla noční strany</h3><p>Nad planetou obíhá věnec zrcadel. Přes krajinu proto putuje pás světla a za ním tma. Nahoře uprostřed vidíš lištu: kde na mapě právě svítí a za jak dlouho se to u tebe změní.</p><p><b style="color:#ffb27a">Zázemí</b> určuje, kolik vojska uživíš.</p><p><b>Molot</b> světlo neřeší. <b>Benthos</b> se ve tmě hojí a zrychluje. <b>Pluton</b> si na světle nabíjí štíty a ve tmě mu je obnoví jen Daystar.</p><p>Kdy zaútočit, je proto stejně důležité jako čím. Na Pluton choď v noci, na Benthos ve dne.</p><h3>Zahalená místa</h3><p>Některá místa leží pod mlhou, kterou žádný průzkum neprohlédne. Co skrývají, zjistíš, až do nich někoho pošleš. Občas se změní i svět kolem: spadne meteorit, zrcadla se stočí jinam, přižene se bouře.</p>`;
/** Kapitola o zvěři: tři povahy a tři smysly, které každý národ dráždí jinak. */
const ZVER_TEXT = `<h3>Zvěř</h3><p>Na planetě žijí i zvířata. Nikomu nepatří a každé se chová podle své povahy. Dají se vypnout v nastavení vlastní hry.</p><h4>Plachá</h4><p>Žijí v houfech u nejbližších volných ložisek. Před vojskem utečou, a když se to stane poblíž tvé základny, dozvíš se to. Neuvidíš, kdo jde, ale víš, že někdo jde.</p><h4>Krotká</h4><p>Pasou se u každé startovní základny. Pošli k nim kohokoli po zemi, třeba dělníka: pravým tlačítkem na zvíře. Přivykne a pak samo nosí iridium. Když ho necháš bez dozoru, může ho odvést soupeř.</p><h4>Dravá</h4><p>Hlídají vzdálenější ložiska. Než tam začneš stavět, vyčisti je vojskem (Benthos nemusí). V noci zaútočí z větší dálky.</p><h3>Koho čím dráždíš</h3><p><b style="color:#ff9d52">Molot</b> dupe. Plachá zvířata cítí jeho stroje přes půl obrazovky, takže se vojsko prozradí dřív.</p><p><b style="color:#38f2cf">Benthos</b> voní povědomě. Krotká zvířata za ním jdou sama. Dravci ho nechají být, dokud na ně nezaútočí: může stavět rovnou vedle nich a oni pak loví toho, kdo na ložisko přijde.</p><p><b style="color:#c3ccff">Pluton</b> je tichý, houfy skoro neplaší. Zato svítí a světlo dravce láká zdaleka.</p>`;
/** Co už hráč na planetě potkal. */
const zaznamy = () => {
  const O = store.get('objevy', {}),
    l = Object.entries(ZAZNAMY),
    n = l.filter(([k]) => O[k]).length;
  return `<h3>Záznamy z terénu <small>${n} z ${l.length}</small></h3><ul class="vet zaz">${l
    .map(([k, [a, b, ik]]) =>
      O[k]
        ? `<li>${icon(ik)}<span><b>${a}</b> ${b}</span></li>`
        : `<li class="nic">${icon('kostka')}<span><b>Neznámé</b> Tohle jsi ještě nepotkal.</span></li>`
    )
    .join('')}</ul>`;
};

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
      const Z = K.f === 'zver',
        F = FACTIONS[K.f];
      this.root.className = `menu vit f-${K.f}`;
      L.innerHTML = '';
      const tb = el(
        'div',
        'tabs',
        FACTION_IDS.map(
          (f) =>
            `<button class="tab f-${f}${f === K.f && !K.rules ? ' on' : ''}" data-f="${f}">${icon(f)}${FACTIONS[f].name}</button>`
        ).join('') +
          `<button class="tab${Z && !K.rules ? ' on' : ''}" data-f="zver" style="--ac:#d9b98a">${icon('zver')}Zvěř</button><button class="tab${K.rules ? ' on' : ''}" data-r="1" style="--ac:#ffd27a">${icon('slunce')}Planeta</button>`
      );
      tb.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        a.audio?.ui('klik');
        if (b.dataset.r) K.rules = true;
        else {
          K.rules = false;
          K.f = b.dataset.f;
          K.t = 'pribeh';
        }
        draw();
      };
      L.append(tb);
      const us = Z ? Object.values(ZVIRATA) : Object.values(UNITS).filter((u) => u.f === K.f && !u.neutral),
        bs = Object.values(BUILDINGS).filter((u) => u.f === K.f),
        M = models(),
        videl = !!store.get('objevy', {}).hnizdo,
        need = K.rules ? [videl ? 'strazce' : 'majak'] : [...us, ...bs].map((u) => u.id);
      if (need.some((k) => !M.has(k))) {
        a.vit = null;
        L.append(el('p', 'cd2 pan', 'Načítám modely…'));
        M.load(need).then(() => {
          if (this.name === 'kronika') draw();
        });
        return;
      }
      if (K.rules) {
        a.vit = videl ? { type: 'strazce', color: 5, walk: true } : { type: 'majak', color: 2, zoom: 1.9 };
        L.append(el('div', 'cd2 pan', RULES + zaznamy()));
        return;
      }
      const col = { hut: 0, priliv: 1, chor: 4 }[K.f],
        ic = a.iconsFor(col);
      // jednotka se představí a její věta zůstane pod jménem i s překladem
      const mluv = (t) => {
        const bubble = (r) => {
          const [o, c] = r.split('|'),
            e = L.querySelector('.hlaska');
          e?.replaceChildren(`„${o}“ `, c ? el('small', '', c) : '');
        };
        if (UNITS[t] && !Z) a.audio?.unit({ type: t, def: UNITS[t] }, 'vyber', { hud: { bubble } });
      };
      if (F) a.audio?.hlasy(K.f);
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
            mluv(K.t);
          }
        };
        return e;
      };
      const pb = el('button', `ci pri${K.t === 'pribeh' ? ' on' : ''}`, Z ? 'Jak se chovají' : 'Původ a vývoj');
      pb.onclick = () => {
        K.t = 'pribeh';
        a.audio?.ui('klik');
        draw();
      };
      L.append(pb, gr(us), gr(bs));
      if (Z && K.t === 'pribeh') {
        a.vit = { type: 'mixopterus', color: 5, walk: true, hit: true };
        L.append(el('div', 'cd2 pan', ZVER_TEXT));
        return;
      }
      if (K.t === 'pribeh') {
        const kolos = { hut: 'vyhen', priliv: 'leviatan', chor: 'requiem' }[K.f];
        a.vit = { type: kolos, color: col, walk: K.f === 'hut', hit: false };
        L.append(el('div', 'cd2 pan', this.pribeh(F, PRIBEHY[K.f])));
        return;
      }
      const u = UNITS[K.t] || BUILDINGS[K.t];
      a.vit = { type: u.id, color: col, walk: u.kind === 'u' && !u.air, hit: !!u.w };
      L.append(el('div', 'cd2 pan', this.detail(u, F)));
    };
    draw();
  },
  pribeh(F, q) {
    return `<h3>${F.name}</h3><div class="rl">${F.motto}</div><p>${q.jmeno}</p><h4>Původ</h4><p>${q.puvod}</p><h4>Vývoj</h4><p>${q.vyvoj}</p><h4>Čím se liší</h4>${F.traits.map(([a, b]) => `<p><b style="color:var(--ac)">${a}.</b> ${b}</p>`).join('')}<h4>Větve schopností</h4>${q.vetve.map(([a, b, l]) => `<p><b style="color:var(--ac)">${a}.</b> ${b}</p><ul class="vet">${l.map((x) => `<li>${icon(x)}<span><b>${UPGRADES[x].name[F.id]}</b> ${popisVyzkumu(x, F.id)}</span></li>`).join('')}</ul>`).join('')}<h4>Slabina</h4><p>${q.slabina}</p>`;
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
        u.zver && [
          'Žije v krajině',
          zijeV(u.id)
            .map((b) => BIOMES[b].name)
            .join(', '),
        ],
        u.zver && ['Za skolení', `${u.dar} iridia`],
        !u.zver && ['Cena', `${u.cost[0]}${u.cost[1] ? ' + ' + u.cost[1] + ' helia' : ''}`],
        !u.zver && ['Čas', u.time + ' s'],
        u.sup && [u.kind === 'u' ? 'Zázemí' : 'Dává zázemí', u.sup],
        u.posadka && ['Míst uvnitř', u.posadka],
        u.naklad && ['Míst na palubě', u.naklad],
      ].filter(Boolean);
    const v = VS[u.id];
    return `<h3>${u.name}${u.kod ? ` <small class="kod">${u.kod}</small>` : ''}</h3><div class="rl">${u.role || (u.hq ? 'Hlavní stavba' : u.tower ? 'Obranná věž' : u.lab ? 'Výzkum' : u.train ? 'Výrobna' : u.well ? 'Jímání helia' : u.posadka ? 'Bunkr pro pěchotu' : 'Zázemí')} <span style="color:var(--dim);font-weight:500">${(
      u.tags || []
    )
      .filter((t) => t !== 'stavba')
      .map((t) => TAGN[t])
      .join(
        ', '
      )}</span></div><p class="hlaska"></p><p>${u.desc}</p><div class="cst">${st.map(([k, q]) => `<i>${k}</i><b>${q}</b>`).join('')}</div>${(u.abil || []).map((x) => `<p style="margin-top:.6em"><b style="color:var(--ac)">${ABILITIES[x].name}.</b> ${ABILITIES[x].desc}</p>`).join('')}${v ? `<div class="vs">${v.g.length ? `<div><b>Silný proti:</b> ${v.g.map((t) => UNITS[t].name).join(', ')}</div>` : ''}${v.b.length ? `<div><b class="n">Pozor na:</b> ${v.b.map((t) => UNITS[t].name).join(', ')}</div>` : ''}</div>` : ''}${
      u.sken
        ? `<p style="margin-top:.6em"><b style="color:var(--ac)">Radar.</b> Jednou za ${u.sken.cd} s ukáže na ${u.sken.time} s kus mapy kdekoli, i s tím, co v něm číhá.</p>`
        : ''
    }${
      u.posadka
        ? `<p style="margin-top:.6em"><b style="color:var(--ac)">Dovnitř smí.</b> ${Object.values(UNITS)
            .filter((q) => q.f === u.f && q.pesi)
            .map((q) => q.name)
            .join(', ')}.</p>`
        : ''
    }${u.lab ? `<p style="margin-top:.6em">${u.lab.map((x) => `<b style="color:var(--ac)">${UPGRADES[x].name[u.f]}.</b> ${popisVyzkumu(x, u.f)}`).join('<br>')}</p>` : ''}`;
  },
};
