// Úrovně s přibývajícími možnostmi: co která vrstva dovolí stavět, vyrábět a zkoumat, a společné úkoly s počítadlem.
// Zákaz platí pro hráče i soupeře stejně. Plán všech úrovní je v docs/UROVNE.md.
import { UNITS } from '../../data/units.js';
import { BUILDINGS } from '../../data/buildings.js';
import { UPGRADES } from '../../data/upgrades.js';
import { plan } from '../../sim/ai_plany.js';

/** Co přidá vrstva 1, 2 a 3; vyšší má i všechno z nižších. Každá stavba, jednotka a výzkum národa patří právě do jedné. */
export const VRSTVY = {
  hut: [
    ['pec', 'kotelna', 'kovarna', 'kovar', 'nytar'],
    [
      ...['jimka', 'valcovna', 'rysovna', 'baterie', 'kasemata'],
      ...['topic', 'beran', 'houfnice', 'magnet'],
      ...['utok1', 'pancir1', 'hlaven', 'trist', 'dalkomer', 'dilna', 'serie', 'pist'],
    ],
    ['dok', 'vzducholod', 'dural', 'vyhen', 'utok2', 'pancir2', 'odpich'],
  ],
  priliv: [
    ['utes', 'polyp', 'lihen', 'poustevnik', 'hejno'],
    [
      ...['vak', 'hlubina', 'perlorodka', 'sasanka'],
      ...['jezovka', 'zelva', 'pistolnice', 'sirena'],
      ...['utok1', 'pancir1', 'jed', 'enzym', 'cara', 'proud', 'solna', 'anaer'],
    ],
    ['vir', 'manta', 'nautilus', 'leviatan', 'utok2', 'pancir2', 'hlas'],
  ],
  chor: [
    ['klenba', 'majak', 'zkusebna', 'stripek', 'tenor'],
    [
      ...['kalich', 'kur', 'ladirna', 'cocka'],
      ...['sopran', 'fuga', 'kanon', 'kantor'],
      ...['utok1', 'lesk1', 'vrt', 'ringwood', 'seismo', 'tah', 'kvinta', 'imploze'],
    ],
    ['rozeta', 'flazolet', 'tesseract', 'requiem', 'utok2', 'lesk2', 'partitura'],
  ],
};
/** Věci, které hráč národa v dané vrstvě teprve čekají. */
export const zakazy = (f, vrstva) => VRSTVY[f].slice(vrstva).flat();
/** Co smí a co z toho je v téhle vrstvě nové: { stavby, stroje, vyzkum }, u každého [id, nové]. */
export function moznosti(f, vrstva) {
  const o = { stavby: [], stroje: [], vyzkum: [] };
  VRSTVY[f].slice(0, vrstva).forEach((l, i) => {
    for (const id of l)
      o[BUILDINGS[id] ? 'stavby' : UNITS[id] ? 'stroje' : 'vyzkum'].push([id, i === vrstva - 1 && i > 0]);
  });
  return o;
}

/**
 * Omezí všechny hráče na vrstvu. Soupeř si zakázané stavby vyškrtne i z plánu: nad zákazem zázemí, jímky nebo hlavní stavby by jeho
 * rozvrh spadl, protože čeká, že každá zakázaná stavba na něčem závisí (ai_hospodarstvi.js).
 */
export function omez(W, vrstva) {
  for (const p of W.players) {
    if (p.neutral) continue;
    p.ban = new Set(zakazy(p.faction, vrstva));
    if (p.ai) p.ai.plan = p.ai.plan.filter(([typ]) => !p.ban.has(typ));
  }
}
/** Soupeř bez losu: vždycky stejné otevření a stejná chuť k útoku, aby úroveň nebyla jednou lehká a podruhé těžká. Volat před omez(). */
export function styl(ai, jaky = 'vyrovnany') {
  ai.style = jaky;
  ai.chut = 1;
  ai.plan = plan(ai.F, jaky, ai.D);
}
/** Změní povahu soupeře jen v téhle partii (společnou tabulku obtížností nechá být). */
export function povaha(W, i, zmeny) {
  const { ai } = W.players[i];
  if (ai) ai.D = { ...ai.D, ...zmeny };
}
/**
 * Tempo soupeře: kolik staveb zázemí smí zrovna mít. Tím je dané i největší vojsko, takže náskok neroste sám od sebe. Volá se z tick();
 * poprvé v setup(), kde zároveň zmizí zázemí z plánu (viz omez).
 */
export function tempo(W, i, kolik) {
  const p = W.players[i],
    typ = p.F.supply;
  let n = 0;
  for (const b of W.builds) if (!b.dead && b.owner === i && b.type === typ) n++;
  if (p.ai && W.tick < 2) p.ai.plan = p.ai.plan.filter(([t]) => t !== typ);
  if (n < kolik) p.ban.delete(typ);
  else p.ban.add(typ);
}
/** Jednotka, kterou má řídit soupeř sám; kusy z M.unit si řídí mise. */
export function predej(W, ids) {
  for (const id of ids) W.get(id).script = false;
}

// ── úkoly s počítadlem ──
/** Hotové stavby jednoho druhu, které hráč postavil sám (co stálo na začátku, se nepočítá). */
export function postaveno(M, W, typ) {
  const n = W.builds.filter((b) => !b.dead && b.ready && b.owner === 0 && b.type === typ).length;
  return n - (M.odZacatku?.[typ] || 0);
}
/** Kolik jednotek hráč od začátku vycvičil po druzích; padlé se nepočítají zpátky, úkol se tedy nevrací. */
export function vycviceno(M, W) {
  const c = (M.cvik ||= { od: 0, n: {} });
  let max = c.od;
  for (const u of W.units)
    if (u.owner === 0 && u.id > c.od) {
      c.n[u.type] = (c.n[u.type] || 0) + 1;
      max = Math.max(max, u.id);
    }
  c.od = max;
  return c.n;
}
/** Co stojí a chodí na začátku, do úkolů nepatří. Volá se na konci přípravy mise. */
export function odTedka(M, W) {
  M.odZacatku = {};
  for (const b of W.builds) if (b.owner === 0) M.odZacatku[b.type] = (M.odZacatku[b.type] || 0) + 1;
  M.cvik = { od: Math.max(0, ...W.units.map((u) => u.id)), n: {} };
}
/** Úkol „text (kolik/z kolika)“: přepíše počítadlo a při splnění ho odškrtne. Vrátí, jestli je hotovo. */
export function pocitej(M, id, text, mam, chci) {
  const g = M.goals.find((q) => q.id === id);
  if (!g || g.done) return !!g?.done;
  M.text(id, `${text} (${Math.min(mam, chci)}/${chci})`);
  if (mam >= chci) M.done(id);
  return g.done;
}
/** Úkol zničit nepřítele: píše, kolik staveb mu ještě stojí. */
export function zbyva(M, W, id, text) {
  const n = W.builds.filter(
      (b) => !b.dead && !W.ally(b.owner, 0) && b.owner >= 0 && !W.players[b.owner].neutral
    ).length,
    g = M.goals.find((q) => q.id === id);
  if (!g || g.done) return;
  if (W.over?.team === W.players[0].team) M.done(id);
  else M.text(id, `${text} (zbývá ${n} ${n === 1 ? 'stavba' : n > 1 && n < 5 ? 'stavby' : 'staveb'})`);
}
/** Vymění radu pod úkolem; rada má mluvit o tom, co hráč ještě nemá. */
export function porad(M, id, tip) {
  const g = M.goals.find((q) => q.id === id);
  if (g && g.tip !== tip) g.tip = tip;
}

/** Vítězství i s větou, co hráč z úrovně získal. */
export function vyhra(M, text) {
  if (M.over) return;
  M.over = 'win';
  M.ui('end', true, text);
}
/** Pravidla konce jako ve volné hře: kdo přijde o všechno, končí, a po pádu hlavní stavby je zbytek vidět na mapě. */
export const bezneKonce = (W) => {
  W.opt.noEnd = false;
};
export const JMENO = (id) => (UNITS[id] || BUILDINGS[id])?.name || UPGRADES[id]?.name;
