// Druhy volné hry: podle čeho se vyhrává. Rozhoduje simulace, takže výsledek platí i v záznamu a v uložené pozici.
const min = (n) => `${n} min`,
  tis = (n) => n.toLocaleString('cs-CZ');
export const DRUHY = {
  zniceni: {
    name: 'Zničení',
    text: 'Vyhrává tým, kterému zůstane poslední stavba. Klasická bitva na život a na smrt.',
  },
  srdce: {
    name: 'Náhlá smrt',
    text: 'Kdo přijde o poslední hlavní stavbu, okamžitě končí. Rychlý úder na srdce základny rozhodne celou partii.',
    ukol: 'Zboř soupeři hlavní stavby a svou ubraň',
  },
  ruda: {
    name: 'Závod o iridium',
    text: 'Vyhrává tým, který první natěží určené množství iridia. Bojovat se smí, ale samo o sobě to nestačí.',
    cile: [4000, 8000, 16000],
    popis: tis,
    ukol: (c) => `Natěž první ${tis(c)} iridia`,
    skore: (p) => p.stat.J,
  },
  jatka: {
    name: 'Jatka',
    text: 'Počítá se cena všeho, co zničíš. Až vyprší čas, vyhrává tým s nejvyšším skóre.',
    cile: [10, 20, 30, 45],
    popis: min,
    ukol: (c) => `Znič víc než ostatní, hraje se ${c} minut`,
    skore: (p) => p.stat.killVal,
  },
};
/** Týmy podle skóre, nejlepší napřed. */
export function poradi(W) {
  const D = DRUHY[W.opt.druh],
    m = new Map();
  if (!D?.skore) return [];
  for (const p of W.players) {
    if (p.neutral) continue;
    const t = m.get(p.team) || { team: p.team, hraci: [], skore: 0 };
    t.hraci.push(p.id);
    t.skore += D.skore(p);
    m.set(p.team, t);
  }
  return [...m.values()].sort((a, b) => b.skore - a.skore);
}
/** Kdo podle druhu hry právě vyhrál: číslo týmu, nebo null. */
export function vitez(W) {
  const { druh, cil } = W.opt;
  if (druh !== 'ruda' && druh !== 'jatka') return null;
  const l = poradi(W);
  if (druh === 'jatka' ? W.t < cil * 60 : l[0].skore < cil) return null;
  // při shodě se hraje dál, dokud někdo nevede
  return l.length > 1 && l[0].skore <= l[1].skore ? null : l[0].team;
}
