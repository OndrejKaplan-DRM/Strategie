// Prostřední část ovládací desky: co je vybrané. Jedna jednotka s údaji, stavba s frontou, nebo mřížka vojska.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES, prospiva, popisVyzkumu } from '../data/upgrades.js';
import { COLORS } from '../data/factions.js';
import { weaponRange } from '../sim/cile.js';
import { volno } from '../sim/posadka.js';
import { NESE } from '../sim/zver.js';
import { SUROVINY } from '../data/suroviny.js';
import { icon } from './icons.js';
import { proPrst } from './zarizeni.js';

const TAGS = {
  lehky: 'lehký',
  tezky: 'těžký',
  stroj: 'stroj',
  tvor: 'tvor',
  sklo: 'sklo',
  obr: 'kolos',
  vzduch: 'letec',
  stavba: 'stavba',
};
const BON = {
  lehky: 'lehkým',
  tezky: 'těžkým',
  stavba: 'stavbám',
  vzduch: 'letcům',
  obr: 'kolosům',
  tvor: 'tvorům',
  stroj: 'strojům',
  sklo: 'krystalu',
};
const num = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');

/** Pořadí ve výběru: bojovníci podle ceny, dělníci a stavby nakonec. */
export const rank = (t) => {
  const d = UNITS[t] || BUILDINGS[t];
  return d.kind === 'b'
    ? (d.hq ? 3 : d.train ? 2 : 1) - 10
    : (d.support ? 60 : 0) + d.cost[0] + d.cost[1] * 1.2 - (d.worker ? 200 : 0);
};
/** Hodnost podle počtu zničených cílů, 0 až 3. Jen čest, sílu nemění. */
const hodnost = (e) => (e.zas >= 25 ? 3 : e.zas >= 12 ? 2 : e.zas >= 5 ? 1 : 0);

const pruh = (c, v, m, l) =>
  `<div class="b ${c}"><i style="width:${Math.max(0, Math.min(100, (v / m) * 100))}%"></i><span>${Math.ceil(v)} / ${Math.round(m)}${l ? ' ' + l : ''}</span></div>`;

/** Útok, dostřel, pancíř a počet zásahů. */
function udaje(W, e, p) {
  const st = [],
    { w, armor } = e.def;
  if (w) {
    const up = 1 + 0.12 * p.up.dmg,
      n =
        w.kind === 'canon'
          ? `${Math.round(w.dmg * up)}–${Math.round((w.dmg + 2 * w.step) * up)}`
          : w.kind === 'ramp'
            ? `${Math.round(w.dmg * up)}–${Math.round(w.max * up)}`
            : num(w.dmg * up) + (w.targets > 1 ? ` × ${w.targets}` : '');
    st.push(`Útok <b>${n}</b>`);
    for (const k in w.bonus || {}) st.push(`<b>+${Math.round(w.bonus[k] * up)}</b> proti ${BON[k] || TAGS[k]}`);
    st.push(`Dostřel <b>${w.range < 1 ? 'zblízka' : num(weaponRange(W, e))}</b>`);
    if (w.jenVzduch) st.push('jen letce');
    else if (!w.air) st.push('jen na zem');
  }
  st.push(`Pancíř <b>${armor + (e.kind === 'u' ? p.up.armor : 0)}</b>`);
  if (e.zas) st.push(`Zničeno <b>${e.zas}</b>`);
  return `<div class="st">${st.map((s) => `<span>${s}</span>`).join('')}</div>`;
}
/** Hotová vylepšení, která jednotce nebo stavbě pomáhají. */
function vylepseni(e, p) {
  const l = [...p.tech].filter((id) => UPGRADES[id] && !p.tech.has(UPGRADES[id].next) && prospiva(id, e.def));
  return l.length
    ? `<div class="vyl">${l
        .map((id) => `<span title="${popisVyzkumu(id, p.faction)}">${icon(id)}${UPGRADES[id].name[p.faction]}</span>`)
        .join('')}</div>`
    : '';
}
function fronta(H, e, p) {
  const jmeno = (q) => (q.kind === 'u' ? UNITS[q.type].name : UPGRADES[q.type].name[p.faction]),
    q0 = e.queue[0],
    polozky = e.queue
      .map(
        (q, i) =>
          `<button class="q" data-q="${i}" title="Zrušit: ${jmeno(q)}">${q.kind === 'u' ? `<img src="${H.icons[q.type]}" alt="">` : icon(q.type)}${i === 0 ? `<i style="width:${(q.t / q.total) * 100}%"></i>` : ''}</button>`
      )
      .join('');
  return `<div class="qu">${polozky}<div class="qn">${e.block ? '<b class="warn">Chybí zázemí</b>' : jmeno(q0)}${e.block ? '' : ` · ${Math.max(0, Math.ceil(q0.total - q0.t))} s`}</div></div>`;
}
/** Místa v bunkru nebo transportéru: kdo je uvnitř, kliknutím vystoupí. */
function posadka(H, e) {
  const nese = !!e.def.naklad,
    mist = e.def.posadka || e.def.naklad,
    zbyva = volno(e),
    l =
      e.uv
        .map(
          (u, i) =>
            `<button class="q ps" data-v="${i}" title="${u.def.name}: vystoupit"><img src="${H.icons[u.type]}" alt="">${nese && u.def.sup > 1 ? `<em>${u.def.sup}</em>` : ''}<i style="width:${(u.hp / u.hpMax) * 100}%"></i></button>`
        )
        .join('') + '<span class="q ps volne"></span>'.repeat(zbyva),
    n = mist - zbyva,
    co = nese ? 'Na palubě' : 'Posádka',
    prazdno = nese
      ? 'Prázdný. Vyber vojsko a klikni na něj pravým tlačítkem.'
      : 'Prázdná. Vyber Kordity nebo Thermity a klikni na ni pravým tlačítkem.';
  return `<div class="qu${nese ? ' male' : ''}">${l}<div class="qn">${n ? `${co} <b>${n} / ${mist}</b>${zbyva ? '. Další pošli pravým tlačítkem.' : ''}` : prazdno}</div></div>`;
}
/** Povaha zvířete, u přivyklého i to, komu nosí. */
function zverPatri(W, e) {
  const p = e.zv.pan >= 0 && W.players[e.zv.pan];
  return p
    ? ` <small style="color:${COLORS[p.color].hex}">nosí iridium: ${p.name}</small>`
    : ` <small>${e.def.role.toLowerCase()}</small>`;
}
/** Co se s vybraným zvířetem dá dělat: jinak u divokého, jinak u toho, které už někomu nosí. */
function zverPopis(H, e) {
  const { W } = H,
    pan = e.zv.pan;
  if (pan < 0) return `${e.def.desc}<div class="tg">Za skolení ${e.def.dar} iridia</div>`;
  return W.players[pan].team === W.players[H.me].team
    ? `Pase se u ložiska a po ${NESE} kusech nosí iridium k hlavní stavbě.<div class="tg">Když u něj nikdo z tvých není, může si ho odvést soupeř.</div>`
    : 'Nosí iridium soupeři. Pošli k němu někoho po zemi: když ho nikdo nehlídá, půjde s tebou.';
}
function jedno(H, e) {
  const { W } = H,
    d = e.def,
    p = W.players[e.owner],
    mine = e.owner === H.me,
    hod = e.kind === 'u' && hodnost(e);
  let h = `<div class="l"><div class="nm">${e.title || d.name}${!e.title && d.kod ? ` <small class="kod">${d.kod}</small>` : ''}${hod ? ` <small class="hod h${hod}">${p.F.hodnosti[hod - 1]}</small>` : ''}${mine ? '' : e.zv ? zverPatri(W, e) : ` <small style="color:${COLORS[p.color].hex}">${p.name}</small>`}</div>${pruh('hp', e.hp, e.hpMax)}${e.leskMax ? pruh('ls', e.lesk, e.leskMax, 'štít') : ''}${e.enMax ? pruh('en', e.en, e.enMax, 'síla') : ''}`;
  if (e.kind === 'b' && !e.ready)
    h += `<div class="ds">Staví se: <b>${Math.floor(e.prog * 100)} %</b>${d.f === 'hut' && !e.builders ? ' · čeká na Karbid' : ''}</div>`;
  h += udaje(W, e, p) + '</div>';
  if (e.kind === 'b' && e.ready && mine) {
    if (d.posadka) h += posadka(H, e);
    else if (e.queue.length) h += fronta(H, e, p);
    else if (d.well)
      h += `<div class="ds r2 vzdy">${SUROVINY.helium.name}: <b>+${num((e.flow || 0) * 60)}</b> za minutu<br>${W.light.at(e.x, e.z) > 0.5 ? 'Svítí na ni, jímá pomalu.' : 'Je tma, jímá naplno.'}${vylepseni(e, p)}</div>`;
    else h += `<div class="ds r2">${d.desc}${vylepseni(e, p)}</div>`;
  } else if (mine && d.naklad) h += posadka(H, e);
  else if (e.kind === 'u')
    h += `<div class="ds r2">${e.zv ? zverPopis(H, e) : `${d.desc}<div class="tg">${d.tags.map((q) => TAGS[q]).join(' · ')}</div>${mine ? vylepseni(e, p) : ''}`}</div>`;
  return h;
}
function mnoho(H) {
  const act = H.active();
  return `<div class="mul">${[...H.sel]
    .sort((a, b) => rank(b.type) - rank(a.type) || a.id - b.id)
    .slice(0, 40)
    .map((e) => {
      const k = e.hp / e.hpMax,
        hod = hodnost(e);
      return `<button class="m${e.type === act ? ' on' : ''}" data-e="${e.id}" title="${e.def.name}${hod ? ', zničeno ' + e.zas : ''}"><img src="${H.icons[e.type]}" alt="">${hod ? `<em class="h${hod}"></em>` : ''}<i style="width:${k * 100}%;background:${k > 0.6 ? '#58d65a' : k > 0.3 ? '#f2b733' : '#f0452c'}"></i></button>`;
    })
    .join('')}</div>`;
}
/** HTML popisu toho, co je vybrané. */
export const popisVyberu = (H) => proPrst(popis(H));
function popis(H) {
  if (H.sel.length > 1) return mnoho(H);
  if (H.sel.length) return jedno(H, H.sel[0]);
  const r = H.V.selRes && H.W.get(H.V.selRes);
  if (!r) return `<div class="hintb">${H.p.F.motto}</div>`;
  const k = r.kind === 't' ? 'iridium' : 'helium',
    s = SUROVINY[k],
    jak =
      k === 'iridium'
        ? `Zbývá <b>${Math.floor(r.amt)}</b>. Pošli sem dělníka pravým tlačítkem, dál nosí sám.`
        : H.p.ban?.has(H.p.F.well)
          ? 'V téhle úrovni ho nemáš čím jímat.'
          : `Postav na něj <b>${BUILDINGS[H.p.F.well].name}</b> (${BUILDINGS[H.p.F.well].cost[0]} iridia). Pak už teče samo.`;
  return `<div class="l"><div class="nm" style="color:${s.barva}">${icon(s.ikona)} ${k === 'iridium' ? 'Krystaly iridia' : 'Heliový průduch'}</div><div class="ds">${jak}</div></div><div class="ds r2">${s.co}<br><b>K čemu:</b> ${s.kcemu}</div>`;
}
/** Kliknutí do panelu výběru: zrušit položku fronty, vybrat jednotku, Ctrl celý druh, Shift vyřadit. */
export function ovladejVyber(H) {
  H.info.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    const v = ev.target.closest('[data-v]');
    if (v) {
      H.S.cmd({ t: 'vystup', i: +v.dataset.v });
      H.sig = '';
      return;
    }
    const q = ev.target.closest('[data-q]'),
      m = ev.target.closest('[data-e]');
    if (q) {
      H.S.cmd({ t: 'cancel', i: +q.dataset.q });
      H.sig = '';
    }
    if (!m) return;
    const id = +m.dataset.e,
      e = H.W.get(id);
    if (!e) return;
    if (ev.shiftKey) H.V.sel.delete(id);
    else if (ev.ctrlKey || ev.detail > 1) H.S.input.select(H.sel.filter((u) => u.type === e.type).map((u) => u.id));
    else H.S.input.select([id]);
    H.changed();
  });
}
