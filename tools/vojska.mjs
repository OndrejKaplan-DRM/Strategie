// Dlouhé bitvy plných vojsk: stejný rozpočet, posily po vlnách, pohyb světla, výzkum. Pro každou dvojici národů spočítá
// tabulku složení × složení a z ní cenu hry (co získá strana, která si složení vybírá nejlíp, jak to jde; 0 = rovnováha).
// node tools/vojska.mjs [hut-priliv|…|vse] [--rychle] [--json soubor]
import { writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { command } from '../src/sim/commands.js';
import { buildMap } from '../src/sim/mapgen.js';

export const SLOZENI = {
  hut: {
    pěchota: { nytar: 0.7, topic: 0.3 },
    obrněnci: { beran: 0.55, nytar: 0.45 },
    dělostřelba: { houfnice: 0.45, nytar: 0.3, beran: 0.25 },
    obři: { vyhen: 0.5, nytar: 0.25, beran: 0.15, magnet: 0.1 },
    vzduch: { vzducholod: 0.5, nytar: 0.5 },
    protiletadlo: { magnet: 0.35, nytar: 0.35, topic: 0.3 },
    směs: { nytar: 0.3, topic: 0.12, beran: 0.2, houfnice: 0.18, magnet: 0.08, vyhen: 0.12 },
  },
  priliv: {
    roj: { hejno: 0.6, jezovka: 0.4 },
    krunýře: { zelva: 0.45, jezovka: 0.55 },
    výstřely: { pistolnice: 0.4, hejno: 0.3, zelva: 0.3 },
    obři: { leviatan: 0.5, jezovka: 0.35, zelva: 0.15 },
    vzduch: { manta: 0.55, jezovka: 0.45 },
    směs: { hejno: 0.2, jezovka: 0.28, zelva: 0.2, pistolnice: 0.14, sirena: 0.08, leviatan: 0.1 },
  },
  chor: {
    úder: { tenor: 0.55, sopran: 0.45 },
    paprsky: { sopran: 0.65, tenor: 0.2, kantor: 0.15 },
    pulsary: { kanon: 0.4, tenor: 0.35, sopran: 0.25 },
    obři: { requiem: 0.5, tenor: 0.3, sopran: 0.2 },
    vzduch: { flazolet: 0.55, sopran: 0.2, fuga: 0.25 },
    směs: { tenor: 0.28, sopran: 0.24, fuga: 0.1, kanon: 0.16, kantor: 0.08, requiem: 0.14 },
  },
};
export const TECH = {
  hut: [
    [],
    ['utok1', 'pancir1', 'hlaven', 'trist'],
    ['utok1', 'utok2', 'pancir1', 'pancir2', 'hlaven', 'pist', 'trist', 'dalkomer', 'dilna'],
  ],
  priliv: [
    [],
    ['utok1', 'pancir1', 'proud', 'jed'],
    ['utok1', 'utok2', 'pancir1', 'pancir2', 'proud', 'solna', 'jed', 'enzym', 'anaer', 'cara'],
  ],
  chor: [[], ['utok1', 'lesk1', 'tah', 'kvinta'], ['utok1', 'utok2', 'lesk1', 'lesk2', 'tah', 'kvinta', 'imploze']],
};
const map = buildMap({
    id: 'v',
    w: 84,
    h: 52,
    sym: 1,
    seed: 3,
    biome: 'plane',
    ground: 1,
    shapes: [],
    ramps: [],
    bases: [],
    flora: 0,
    light: {},
  }),
  cost = (u) => u.cost[0] + u.cost[1] * 1.15,
  Z = 26;
/** Jedna bitva; vrátí −1…1: o kolik víc (podle ceny) zničila strana A. */
export function bitva(
  fa,
  A,
  fb,
  B,
  { tech = 1, faze = 0, sem = 1, prvni = 1800, vlna = 500, vln = 5, kazdych = 22 } = {}
) {
  const W = new World(
      map,
      [
        { faction: fa, team: 0 },
        { faction: fb, team: 1 },
      ],
      { seed: sem, light: { phase: faze, period: 170 }, empty: true, noEnd: true }
    ),
    ai = W.players.map((p) => new AI(W, p, 2)),
    st = [fa, fb].map((f, o) => ({ f, mix: o ? B : A, dluh: {}, dal: 0, x: o ? 74 : 10, cil: o ? 10 : 74 })),
    ztr = [0, 0];
  W.players.forEach((p, i) => {
    p.bonus = 1;
    for (const id of TECH[st[i].f][tech]) W.finishResearch(p, id, { x: 0, z: 0 });
  });
  const posila = (o, kolik, x) => {
    const s = st[o],
      ids = [];
    for (const t in s.mix) s.dluh[t] = (s.dluh[t] || 0) + kolik * s.mix[t];
    const l = [];
    for (const t in s.dluh) {
      const c = cost(UNITS[t]);
      while (s.dluh[t] >= c * 0.5) {
        s.dluh[t] -= c;
        l.push(t);
      }
    }
    // pěchota a krátké zbraně dopředu, děla dozadu
    l.sort((a, b) => (UNITS[a].w?.range || 5) - (UNITS[b].w?.range || 5));
    let rad = 0,
      sir = 0;
    for (const t of l) {
      const r = UNITS[t].r * 2.3;
      if (sir + r > 17) {
        sir = 0;
        rad += 1.9;
      }
      const u = W.addUnit(t, o, x + (o ? rad : -rad), Z - 8.5 + sir + r / 2);
      sir += r;
      u.lesk = u.leskMax;
      ids.push(u.id);
    }
    command(W, o, ids, { t: 'amove', x: s.cil, z: Z });
  };
  posila(0, prvni, 30);
  posila(1, prvni, 54);
  let n = 0;
  const konec = (vln * kazdych + 75) * 20;
  while (n++ < konec) {
    W.step();
    for (const e of W.events) if (e.e === 'death' && e.kind === 'u') ztr[e.owner] += cost(e.ent.def);
    W.events.length = 0;
    if (n % (kazdych * 20) === 0 && n / 20 / kazdych <= vln) {
      posila(0, vlna, 10);
      posila(1, vlna, 74);
    }
    for (const a of ai) {
      const k = W.tick + a.off;
      if (k % 20 === 0) a.look();
      if (k % 7 === 3) a.micro();
    }
    if (n % 20 === 0) {
      const z = [0, 0];
      for (const u of W.units) {
        if (u.dead) continue;
        z[u.owner]++;
        if (u.order.t === 'idle' && !u.tgt) command(W, u.owner, [u.id], { t: 'amove', x: st[u.owner].cil, z: Z });
      }
      if (n > vln * kazdych * 20 && (!z[0] || !z[1])) break;
    }
  }
  return (ztr[1] - ztr[0]) / Math.max(1, ztr[0] + ztr[1]);
}
/** Cena maticové hry a nejlepší směsi obou stran (fiktivní hra). */
export function cenaHry(M) {
  const a = M.length,
    b = M[0].length,
    x = new Float64Array(a),
    y = new Float64Array(b),
    U = new Float64Array(a),
    V = new Float64Array(b);
  let i = 0;
  const N = 40000;
  for (let k = 0; k < N; k++) {
    x[i]++;
    for (let j = 0; j < b; j++) V[j] += M[i][j];
    let j = 0;
    for (let q = 1; q < b; q++) if (V[q] < V[j]) j = q;
    y[j]++;
    for (let q = 0; q < a; q++) U[q] += M[q][j];
    i = 0;
    for (let q = 1; q < a; q++) if (U[q] > U[i]) i = q;
  }
  return { v: (Math.max(...U) + Math.min(...V)) / 2 / N, x: [...x].map((q) => q / N), y: [...y].map((q) => q / N) };
}
if (process.argv[1]?.endsWith('vojska.mjs')) {
  const arg = process.argv.slice(2).filter((q) => !q.startsWith('--')),
    R = process.argv.includes('--rychle'),
    J = process.argv.indexOf('--json'),
    dv = !arg[0] || arg[0] === 'vse' ? ['hut-priliv', 'priliv-chor', 'chor-hut'] : arg[0].split(','),
    out = {};
  for (const d of dv) {
    const [f, g] = d.split('-'),
      A = Object.entries(SLOZENI[f]),
      B = Object.entries(SLOZENI[g]),
      t0 = performance.now(),
      poT = [0, 0, 0],
      nT = [0, 0, 0];
    const M = A.map(([, a]) =>
      B.map(([, b]) => {
        let s = 0,
          n = 0;
        for (const tech of R ? [0, 2] : [0, 1, 2])
          for (const faze of R ? [0.15] : [0, 0.33, 0.66]) {
            const obr = (n + (faze > 0.5)) % 2,
              v = obr ? -bitva(g, b, f, a, { tech, faze, sem: 3 + n }) : bitva(f, a, g, b, { tech, faze, sem: 3 + n });
            s += v;
            poT[tech] += v;
            nT[tech]++;
            n++;
          }
        return s / n;
      })
    );
    const h = cenaHry(M),
      pr = M.flat().reduce((a, b) => a + b, 0) / M.length / M[0].length;
    out[d] = { M, ...h, prumer: pr, tech: poT.map((v, i) => (nT[i] ? v / nT[i] : null)) };
    console.log(
      `\n${d}: cena hry ${h.v.toFixed(3)} (kladná = lepší ${f}), průměr ${pr.toFixed(3)}, podle výzkumu ${out[d].tech.map((v) => (v === null ? '-' : v.toFixed(2))).join(' / ')}, ${((performance.now() - t0) / 1000).toFixed(0)} s`
    );
    console.log(''.padEnd(13) + B.map(([k]) => k.padStart(12)).join(''));
    M.forEach((r, i) =>
      console.log(
        A[i][0].padEnd(13) + r.map((v) => v.toFixed(2).padStart(12)).join('') + '  ' + (h.x[i] * 100).toFixed(0) + ' %'
      )
    );
    console.log(''.padEnd(13) + h.y.map((v) => ((v * 100).toFixed(0) + ' %').padStart(12)).join(''));
  }
  if (J > 0) writeFileSync(process.argv[J + 1], JSON.stringify(out));
}
