// Soupeř: co vyrábět. Vyjde z vojsk, která se osvědčila ve skutečných bitvách (src/data/souhra.js, našlo je tools/orakulum.mjs), vybere to,
// které platí na vojsko, co u nepřítele viděl, a trochu ho upraví podle toho, co jednotky ve směsi přidají a na co má helium. Helium se rozděluje do přihrádek, aby vyšlo i na drahé jednotky.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { hyp } from '../core/math.js';
import { obvykle, osvedcena, prinos, spolu, vyber } from '../data/souhra.js';

const cena = (t) => UNITS[t].cost[0] + UNITS[t].cost[1],
  naHelium = (t) => UNITS[t].cost[1] / cena(t),
  soucet = (o) => Object.values(o).reduce((a, b) => a + b, 0),
  OPATRNOST = [0, 1, 0.55, 0.55]; // jak moc se která obtížnost drží základního vojska

/** Upraví podíly tak, aby na ně stačilo helium: čím dražší druh na helium, tím víc se ubere (h = díl helia v ceně druhu). */
export function vejdeSeDoHelia(v, h, strop) {
  const uber = (mu) => {
      const w = v.map((q, i) => q * Math.exp(-mu * h[i])),
        s = w.reduce((a, b) => a + b, 0);
      return w.map((q) => q / s);
    },
    podil = (w) => w.reduce((s, q, i) => s + q * h[i], 0);
  if (podil(uber(0)) <= strop) return uber(0);
  let lo = 0,
    hi = 60;
  for (let i = 0; i < 10; i++) {
    const mu = (lo + hi) / 2;
    if (podil(uber(mu)) > strop) lo = mu;
    else hi = mu;
  }
  return uber(hi);
}

/**
 * Opak: když se helium hromadí, přidá na druzích, které ho berou, aby ho vojsko spotřebovalo aspoň tolik (dno). Jen na těch, které ve vojsku
 * opravdu jsou: jinak by se utrácelo za Catalysty a Chironexy, které v boji skoro nic nepřidají.
 */
export function utratHelium(v, h, dno) {
  const podil = (w) => w.reduce((s, q, i) => s + q * h[i], 0),
    pridej = (mu) => {
      const w = v.map((q, i) => (q > 0.04 ? q * Math.exp(mu * h[i]) : q)),
        s = w.reduce((a, b) => a + b, 0);
      return w.map((q) => q / s);
    };
  if (podil(v) >= dno) return v;
  let lo = 0,
    hi = 14;
  for (let i = 0; i < 9; i++) {
    const mu = (lo + hi) / 2;
    if (podil(pridej(mu)) < dno) lo = mu;
    else hi = mu;
  }
  return pridej(lo);
}

/** Metody třídy AI (this = soupeř). */
export const AiVyroba = {
  /** Jaký díl příjmu na vojsko tvoří helium. Měří se z těžby za poslední minutu a přičte se, co leží ve skladu. */
  heliaNaVojsko() {
    const { p, W } = this,
      z = (this.prijem ||= { t: W.t, J: p.stat.J, R: p.stat.R, podil: 0.12 });
    if (W.t - z.t > 20) {
      const J = p.stat.J - z.J,
        R = p.stat.R - z.R;
      // z iridia jde asi třetina na dělníky a stavby
      if (J + R > 0) z.podil += (R / (0.65 * J + R) - z.podil) * 0.5;
      z.t = W.t;
      z.J = p.stat.J;
      z.R = p.stat.R;
    }
    return Math.min(0.42, z.podil + Math.min(0.2, p.R / 1500));
  },
  /** Národ prvního živého nepřítele. */
  protivnik() {
    const { W, p } = this;
    return W.players.find((o) => o.alive && !o.neutral && !W.ally(o.id, p.id))?.faction || p.faction;
  },
  /** Co má nepřítel (podíly, dohromady 1): co viděl, a dokud neviděl dost, tak obvyklé vojsko jeho národa. */
  ciziVojsko(faze) {
    const { W, p } = this,
      videl = this.comp || {},
      s = Math.min(1, soucet(videl)),
      b = {};
    for (const t in videl) b[t] = videl[t];
    if (s < 0.95) {
      const cizi = W.players.filter((o) => o.alive && !o.neutral && !W.ally(o.id, p.id));
      for (const o of cizi) {
        const z = obvykle(o.faction, p.faction, faze);
        for (const t in z) b[t] = (b[t] || 0) + ((1 - s) * z[t]) / 100 / cizi.length;
      }
    }
    return b;
  },
  /** Cílové složení vojska z druhů, které jde teď vyrobit: podíly na jeho ceně. */
  slozeni(druhy) {
    const { p, D } = this,
      faze = p.done[this.F.air] ? 2 : p.done[this.F.tech] ? 1 : 0,
      cizi = this.protivnik(),
      n = druhy.length,
      naJednicku = (m) => {
        const v = druhy.map((t) => m[t] || 2),
          s = v.reduce((a, b) => a + b, 0);
        return v.map((q) => q / s);
      },
      ven = (v) => Object.fromEntries(druhy.map((t, i) => [t, v[i]])),
      vzory = osvedcena(p.faction, cizi, faze),
      muj = vyber(vzory, this.vkus);
    if (!D.id) return ven(naJednicku(muj));
    const b = Object.entries(this.ciziVojsko(faze)),
      h = druhy.map(naHelium),
      strop = this.heliaNaVojsko(),
      proti = druhy.map((t) => b.reduce((s, [q, k]) => s + k * prinos(t, q), 0)),
      S = druhy.map((t) => druhy.map((q) => spolu(t, q, cizi))),
      // jak má bitva dopadnout: co přidá každý druh proti tomu, co má nepřítel, a jak se ty druhy doplňují
      odhad = (v) => {
        let s = 0;
        for (let i = 0; i < n; i++) {
          let g = proti[i];
          for (let k = 0; k < n; k++) g += v[k] * S[i][k];
          s += v[i] * g;
        }
        return s;
      };
    // vyjde se z osvědčeného vojska: dokud nic neviděl, z toho svého, pak z toho, které na to nejlíp platí
    let a0 = null,
      nej = -1e9;
    const videl = Math.min(1, soucet(this.comp || {}));
    for (const [, m] of vzory) {
      const v = vejdeSeDoHelia(naJednicku(m), h, strop),
        q = videl * odhad(v) + (m === muj ? 0.08 : 0);
      if (q > nej) [nej, a0] = [q, v];
    }
    // za každé uhnutí od něj se platí, protože tabulka je jen odhad
    const hodnota = (v) => odhad(v) - OPATRNOST[D.id] * v.reduce((s, q, i) => s + q * Math.log(q / a0[i] + 1e-9), 0);
    let v = a0,
      c = hodnota(v);
    for (let krok = 0.24; krok > 0.02; krok /= 2)
      for (let i = 0; i < 3 * n; i++) {
        const w = vejdeSeDoHelia(
            v.map((q, k) => q * (1 - krok) + (k === i % n ? krok : 0)),
            h,
            strop
          ),
          d = hodnota(w);
        if (d > c) [v, c] = [w, d];
      }
    // Iridia je vždycky málo. Helium, které leží ve skladu, je vojsko navíc: za sto iridia se z něj postaví Impaktor o čtvrtinu dražší než
    // hromada Korditů. Molot ho jinak nechával ležet i sedm set.
    return ven(p.R > 200 ? utratHelium(v, h, Math.min(strop, this.prijem.podil + (p.R - 200) / 2000)) : v);
  },
  /** Přihrádky na helium: každý druh dostává z příjmu svůj díl, takže se na drahou jednotku ušetří a levnější se staví dál. */
  prihradky(cil) {
    const { p } = this,
      u = (this.ucet ||= {}),
      prirustek = p.stat.R - (this.ucetR ?? p.stat.R);
    this.ucetR = p.stat.R;
    let chci = 0,
      mam = 0;
    for (const t in cil) chci += cil[t] * naHelium(t);
    for (const t in u) if (!(t in cil)) delete u[t];
    for (const t in cil) {
      const c = UNITS[t].cost[1];
      u[t] = c && chci ? Math.min(c * 1.2, (u[t] || 0) + (prirustek * cil[t] * naHelium(t)) / chci) : 0;
      mam += u[t];
    }
    // výzkum a stavby si berou ze stejného skladu
    if (mam > p.R) for (const t in u) u[t] *= p.R / mam;
    return u;
  },
  /** Jaký díl obvyklého vojska proti tomuhle nepříteli se vyrábí v dané dílně. */
  zajem(typ) {
    const z = vyber(osvedcena(this.p.faction, this.protivnik(), 1), this.vkus),
      s = soucet(z) || 1;
    return BUILDINGS[typ].train.reduce((q, t) => q + (z[t] || 0) / s, 0);
  },
  /**
   * Která výrobna chybí nejvíc: kolik práce jí cílové vojsko dá na jednu stojící. Druh, jehož výrobny lelkují (třeba Resonance Core bez
   * helia), nechybí. Vrátí null, když nechybí žádná. První technickou a leteckou zakládá plán.
   */
  chybiVyrobna() {
    const { F, p, W } = this;
    // Základní dílny stojí, když chybí iridium nebo zázemí, a to další dílna nespraví. Molot takhle dřív zakládal třetí a čtvrtý Kombinát,
    // přestože ty první půlku času stály.
    if (this.lelkuje?.[F.basic] > 0.25) return null;
    let co = null,
      nej = 0;
    for (const typ of [F.basic, F.tech, F.air]) {
      const d = BUILDINGS[typ],
        n = this.bs.filter((b) => b.type === typ).length + this.planned(typ);
      if (!n || W.missing(p, d) || this.lelkuje?.[typ] > 0.25) continue;
      let prace = 0;
      for (const t of d.train) prace += ((this.cil?.[t] || 0) * UNITS[t].time) / cena(t);
      if (prace / n > nej) {
        nej = prace / n;
        co = typ;
      }
    }
    return this.cil ? co : F.basic;
  },
  /** Jak velká část výroben kterého druhu poslední půlminutu stála. */
  vytizeni(prod) {
    const L = (this.lelkuje ||= {}),
      k = Math.min(0.5, this.D.every / 400),
      stoji = {},
      vse = {};
    for (const b of prod) {
      vse[b.type] = (vse[b.type] || 0) + 1;
      if (!b.queue.length) stoji[b.type] = (stoji[b.type] || 0) + 1;
    }
    for (const t in vse) L[t] = (L[t] || 0) + ((stoji[t] || 0) / vse[t] - (L[t] || 0)) * k;
  },
  train(save, danger) {
    const { W, p, D } = this,
      prod = this.bs.filter((b) => b.ready && b.def.train && !b.def.hq).sort((a, b) => b.def.cost[1] - a.def.cost[1]),
      jde = [...new Set(prod.flatMap((b) => b.def.train))].filter((t) => !UNITS[t].naklad && !W.missing(p, UNITS[t]));
    if (!jde.length) return;
    const cil = (this.cil = this.slozeni(jde)),
      ucet = this.prihradky(cil),
      mam = {};
    let n = 0,
      vse = 0;
    const pridej = (t) => {
      mam[t] = (mam[t] || 0) + cena(t);
      vse += cena(t);
      n++;
    };
    for (const u of this.us) pridej(u.type);
    for (const b of this.bs) for (const q of b.queue) if (q.kind === 'u' && !UNITS[q.type].worker) pridej(q.type);
    if (D.id === 0 && n > 16) return;
    // 1 = přesně podle cíle, méně = chybí
    const plnost = (t) => ((mam[t] || 0) + 0.5 * cena(t)) / ((vse + cena(t)) * Math.max(0.004, cil[t])),
      nosic = !danger && this.chceNosic() ? this.F.nosic : '',
      res = danger ? 0 : save?.vse ? 1 : save ? 0.75 : 0,
      bokem = (t) => Object.keys(ucet).reduce((s, q) => s + (q === t ? 0 : ucet[q]), 0),
      // Jednotka, která ve vojsku chybí, má volnou výrobnu i helium, jen na ni ještě není iridium: levné chvíli počkají, jinak by iridium
      // pořád ukusovaly a na dražší by nikdy nedošlo. Na kolosa se čeká, až když je půlka pohromadě.
      volna = (t) => prod.some((b) => !b.queue.length && b.def.train.includes(t)),
      draha =
        D.id && !danger
          ? jde.find((t) => {
              const c = UNITS[t].cost;
              return (
                c[0] > 75 &&
                p.J < c[0] &&
                p.J > (c[0] > 200 ? c[0] * 0.5 : 0) &&
                plnost(t) < 0.8 &&
                p.R - bokem(t) >= c[1] &&
                volna(t)
              );
            })
          : null;
    for (const b of prod) {
      if (b.queue.length >= (p.J > 500 ? 2 : 1)) continue;
      if (nosic && b.def.train.includes(nosic) && p.supUsed + 2 <= p.supMax) {
        if (this.cmd([b.id], { t: 'train', type: nosic })) continue;
      }
      if (this.R() > D.prod) continue;
      let best = null,
        bs = 1e9;
      for (const t of b.def.train) {
        if (!(t in cil) || (draha && t !== draha && !danger)) continue;
        const c = UNITS[t].cost,
          s = plnost(t);
        if (p.J < c[0] + (save ? save[0] * res : 0) || p.R < c[1] + (save ? save[1] * res : 0)) continue;
        // za helium jen to, co ve vojsku chybí; čeho je dost, to počká, dokud se helium nehromadí. Ani potom ne to, co ve vojsku nemá
        // co dělat: levný Catalyst by jinak vyjídal iridium Paragonům
        if (c[1] && D.id && (p.R - bokem(t) < c[1] || s > (p.R < 350 ? 1.2 : 2.5))) continue;
        if (s < bs) {
          bs = s;
          best = t;
        }
      }
      if (best && p.supUsed + UNITS[best].sup <= p.supMax && this.cmd([b.id], { t: 'train', type: best })) {
        ucet[best] = Math.max(0, ucet[best] - UNITS[best].cost[1]);
        pridej(best);
      }
    }
    this.vytizeni(prod);
    const r = this.rallyPoint();
    for (const b of prod)
      if (!b.rally || hyp(b.rally.x - r.x, b.rally.z - r.z) > 5)
        b.rally = { x: r.x + (b.seed - 0.5) * 4, z: r.z + (((b.seed * 7) % 1) - 0.5) * 4, id: 0 };
  },
};
