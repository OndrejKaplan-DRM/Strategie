// Soupeř: co vyrábět. Cílové složení vojska vychází z toho, co jednotky ve smíšené bitvě opravdu přidají (src/data/souhra.js),
// z vojska, které u nepřítele viděl, a z helia, na které má. Helium se rozděluje do přihrádek, aby vyšlo i na drahé jednotky.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { hyp } from '../core/math.js';
import { prinos, spolu, zaklad } from '../data/souhra.js';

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
  /** Co má nepřítel: co viděl, a dokud neviděl dost, tak obvyklé vojsko jeho národa. */
  ciziVojsko(faze) {
    const { W, p } = this,
      videl = this.comp || {},
      s = Math.min(1, soucet(videl)),
      b = {};
    for (const t in videl) b[t] = videl[t];
    if (s < 0.95) {
      const cizi = W.players.filter((o) => o.alive && !o.neutral && !W.ally(o.id, p.id));
      for (const o of cizi) {
        const z = zaklad(o.faction, p.faction, faze);
        for (const t in z) b[t] = (b[t] || 0) + ((1 - s) * z[t]) / cizi.length;
      }
    }
    return b;
  },
  /** Cílové složení vojska z druhů, které jde teď vyrobit: podíly na jeho ceně. */
  slozeni(druhy) {
    const { p, D, W } = this,
      faze = p.done[this.F.air] ? 2 : p.done[this.F.tech] ? 1 : 0,
      cizi = W.players.find((o) => o.alive && !o.neutral && !W.ally(o.id, p.id))?.faction || p.faction,
      z = zaklad(p.faction, cizi, faze),
      n = druhy.length,
      s0 = druhy.reduce((s, t) => s + (z[t] || 2), 0),
      a0 = druhy.map((t) => (z[t] || 2) / s0),
      ven = (v) => Object.fromEntries(druhy.map((t, i) => [t, v[i]]));
    if (!D.id) return ven(a0);
    const b = Object.entries(this.ciziVojsko(faze)),
      h = druhy.map(naHelium),
      strop = this.heliaNaVojsko(),
      proti = druhy.map((t) => b.reduce((s, [q, k]) => s + k * prinos(t, q), 0)),
      S = druhy.map((t) => druhy.map((q) => spolu(t, q, cizi))),
      // čeká se od něj tohle; za každé uhnutí od osvědčeného základu se platí, protože tabulka je jen odhad
      hodnota = (v) => {
        let s = 0;
        for (let i = 0; i < n; i++) {
          let g = proti[i] - OPATRNOST[D.id] * Math.log(v[i] / a0[i] + 1e-9);
          for (let k = 0; k < n; k++) g += v[k] * S[i][k];
          s += v[i] * g;
        }
        return s;
      };
    let v = vejdeSeDoHelia(a0, h, strop),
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
    return ven(v);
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
  /** Která výrobna chybí nejvíc: kolik práce jí cílové vojsko dá na jednu stojící. První technickou a leteckou zakládá plán. */
  chybiVyrobna() {
    const { F, p, W } = this;
    let co = F.basic,
      nej = 0;
    for (const typ of [F.basic, F.tech, F.air]) {
      const d = BUILDINGS[typ],
        n = this.bs.filter((b) => b.type === typ).length + this.planned(typ);
      if (!n || W.missing(p, d)) continue;
      let prace = 0;
      for (const t of d.train) prace += ((this.cil?.[t] || 0) * UNITS[t].time) / cena(t);
      if (prace / n > nej) {
        nej = prace / n;
        co = typ;
      }
    }
    return co;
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
      // drahá jednotka má helium našetřené a chybí na ni už jen kousek iridia: levné chvíli počkají
      draha = D.id
        ? jde.find((t) => {
            const c = UNITS[t].cost;
            return c[0] > 200 && plnost(t) < 0.9 && p.R - bokem(t) >= c[1] && p.J < c[0] && p.J > c[0] * 0.5;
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
        // za helium jen to, co ve vojsku chybí; čeho je dost, to počká, dokud se helium nehromadí
        if (c[1] && D.id && (p.R - bokem(t) < c[1] || (s > 1.2 && p.R < 350))) continue;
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
    const r = this.rallyPoint();
    for (const b of prod)
      if (!b.rally || hyp(b.rally.x - r.x, b.rally.z - r.z) > 5)
        b.rally = { x: r.x + (b.seed - 0.5) * 4, z: r.z + (((b.seed * 7) % 1) - 0.5) * 4, id: 0 };
  },
};
