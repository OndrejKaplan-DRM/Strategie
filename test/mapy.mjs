// Bojiště: na každé základně jde postavit hlavní stavba, na každém průduchu jímka, ruda i zahalená místa jsou dosažitelná a všichni
// začínají stejně (souměrnost).
import { MAPS } from '../src/data/maps.js';
import { MISSIONS, UROVNE } from '../src/game/missions.js';
import { buildMap } from '../src/sim/mapgen.js';
import { Nav } from '../src/sim/nav.js';
import { hyp } from '../src/core/math.js';

let chyb = 0,
  n = 0;
const vsechny = [
  ...Object.values(MAPS).map((m) => [m.id, m]),
  ...[...MISSIONS, ...UROVNE].map((m) => [`mise ${m.id}`, m.map]),
];
for (const [id, def] of vsechny) {
  const m = buildMap(structuredClone(def)),
    nav = new Nav(m.w, m.h, m.stat),
    i = (x, z) => (z | 0) * m.w + (x | 0),
    vady = [],
    okoli = (b, r, fn) => {
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (fn(i(b.x, b.z) + j * m.w + k)) return true;
      return false;
    };
  for (const t of m.trees) nav.dyn[i(t.x, t.z)] = 1;
  nav.refresh();
  for (const b of m.bases) if (okoli(b, 2, (q) => !m.flat[q])) vady.push(`základna ${b.x},${b.z} nestojí na rovině`);
  for (const w of m.wells) if (okoli(w, 1, (q) => m.stat[q])) vady.push(`průduch ${w.x},${w.z} je u srázu`);
  for (const t of m.trees) if (m.stat[i(t.x, t.z)]) vady.push(`ložisko ${t.x},${t.z} je ve skále`);
  for (const p of def.props || []) if (m.rmp[i(p.x, p.z)]) vady.push(`překážka ${p.x},${p.z} stojí na nájezdu`);
  const s0 = m.starts[0];
  if (s0) {
    const od = nav.nearestFree(s0.x + 4, s0.z + 4),
      delka = (x, z) => nav.field('t', [od], 2).dist[nav.nearestFree(x, z)] / 10,
      ok = (x, z) => delka(x, z) < 1e4;
    for (const b of m.bases)
      if (!ok(b.x + 4, b.z + 4) && !ok(b.x - 4, b.z - 4)) vady.push(`na základnu ${b.x},${b.z} nevede cesta`);
    for (const q of m.mista) {
      if (m.stat[i(q.x, q.z)]) vady.push(`zahalené místo ${q.x},${q.z} je ve skále`);
      else if (!ok(q.x, q.z)) vady.push(`k zahalenému místu ${q.x},${q.z} nevede cesta`);
    }
    if (def.players) {
      if (m.starts.length !== def.players) vady.push(`začátků je ${m.starts.length}, hráčů ${def.players}`);
      // každý začátek má kolem sebe stejně rudy a průduchů
      const kolik = m.starts.map(
        (s) =>
          m.trees.filter((t) => hyp(t.x - s.x, t.z - s.z) < 14).length +
          '/' +
          m.wells.filter((t) => hyp(t.x - s.x, t.z - s.z) < 14).length
      );
      if (new Set(kolik).size > 1) vady.push(`nestejné začátky: ${kolik.join(', ')}`);
      // na zahalené místo nesmí dělníci narazit při těžbě: ve hnízdě spí stráže (na Relé Lambda jich to stálo tři až sedm)
      const dalsi = m.bases.filter((b) => !m.starts.some((s) => hyp(s.x - b.x, s.z - b.z) < 3)),
        doma = m.starts.flatMap((s) => [
          s,
          dalsi.reduce((a, b) => (hyp(b.x - s.x, b.z - s.z) < hyp(a.x - s.x, a.z - s.z) ? b : a)),
        ]);
      for (const q of m.mista)
        if (doma.some((b) => hyp(b.x - q.x, b.z - q.z) - 0.8 * q.r < 8))
          vady.push(`zahalené místo ${q.x},${q.z} otevřou dělníci při těžbě`);
    }
  }
  n++;
  if (vady.length) {
    chyb++;
    console.log(`CHYBA ${id}: ${vady.slice(0, 6).join('; ')}`);
  }
}
console.log(`mapy: ${n - chyb} v pořádku, ${chyb} s vadou`);
process.exit(chyb ? 1 : 0);
