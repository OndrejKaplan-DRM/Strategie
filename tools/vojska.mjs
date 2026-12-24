// Dlouhé bitvy plných vojsk: stejný rozpočet, posily po vlnách, pohyb světla, výzkum. Pro každou dvojici národů spočítá
// tabulku složení × složení, z ní cenu hry (co získá strana, která si složení vybírá nejlíp, jak to jde; 0 = rovnováha)
// a ke každému vojsku nejlepší odpověď soupeře. Vojsko bez odpovědi by bylo univerzální.
// node tools/vojska.mjs [hut-priliv|…|vse] [--rychle] [--vic 3] [--json soubor] [--uprav '{"kanon.w.dmg":15}']
// --vic opakuje každou podmínku s jiným semínkem; jedna bitva má rozptyl kolem 0,4, políčko z devíti bitev tedy 0,13.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { UNITS } from '../src/data/units.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { command } from '../src/sim/commands.js';
import { buildMap } from '../src/sim/mapgen.js';
import { uprav } from './uprava.mjs';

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
// vlastní složení na zkoušku: --slozeni '{"hut":{"soupeř":{"nytar":0.6,"topic":0.4}}}' (platí i ve vláknech, dostanou stejné argumenty)
{
  const i = process.argv.indexOf('--slozeni');
  if (i > 0) for (const [f, S] of Object.entries(JSON.parse(process.argv[i + 1]))) Object.assign(SLOZENI[f], S);
}
export const TECH = {
  hut: [
    [],
    ['utok1', 'pancir1', 'hlaven', 'trist'],
    ['utok1', 'utok2', 'pancir1', 'pancir2', 'hlaven', 'pist', 'trist', 'dalkomer', 'dilna'],
  ],
  priliv: [
    [],
    ['utok1', 'pancir1', 'enzym', 'jed'],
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
/** Jedna bitva; vrátí −1…1: o kolik víc (podle ceny) zničila strana A. `vyzkum` = [výzkumy A, výzkumy B] místo stupně `tech`. */
export function bitva(
  fa,
  A,
  fb,
  B,
  { tech = 1, vyzkum = null, faze = 0, sem = 1, prvni = 1800, vlna = 500, vln = 5, kazdych = 22, zapis = null } = {}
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
    st = [fa, fb].map((f, o) => ({ f, mix: o ? B : A, dluh: {}, penize: 0, koupeno: {}, cil: o ? 10 : 74 })),
    ztr = [0, 0];
  W.players.forEach((p, i) => {
    p.bonus = 1;
    for (const id of vyzkum ? vyzkum[i] : TECH[st[i].f][tech]) W.finishResearch(p, id, { x: 0, z: 0 });
  });
  const posila = (o, kolik, x) => {
    const s = st[o],
      ids = [],
      l = [];
    s.penize += kolik;
    for (const t in s.mix) s.dluh[t] = (s.dluh[t] || 0) + kolik * s.mix[t];
    // kupuje se druh, kterému do podílu chybí nejvíc, dokud jsou peníze: pestrá vojska tak stojí na začátku stejně jako jednoduchá
    for (;;) {
      const t = Object.keys(s.dluh).reduce((a, b) => (s.dluh[b] > s.dluh[a] ? b : a)),
        c = cost(UNITS[t]);
      if (s.penize < c * 0.5) break;
      s.dluh[t] -= c;
      s.penize -= c;
      s.koupeno[t] = (s.koupeno[t] || 0) + c;
      l.push(t);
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
  if (zapis) zapis.push(st[0].koupeno, st[1].koupeno);
  return (ztr[1] - ztr[0]) / Math.max(1, ztr[0] + ztr[1]);
}
/** Cena maticové hry a nejlepší směsi obou stran (fiktivní hra). */
export function cenaHry(M, N = 40000) {
  const a = M.length,
    b = M[0].length,
    x = new Float64Array(a),
    y = new Float64Array(b),
    U = new Float64Array(a),
    V = new Float64Array(b);
  let i = 0;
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
const POD = (rychle) => {
  const l = [];
  for (const tech of rychle ? [0, 2] : [0, 1, 2])
    for (const faze of rychle ? [0.15] : [0, 0.33, 0.66]) l.push([tech, faze]);
  return l;
};
/** Odehraje úkoly ze společného seznamu; výsledky a čítač jsou ve sdílené paměti, takže se vlákna dělí rovnoměrně. */
function odehraj({ ukoly, vysl, citac }) {
  const V = new Float32Array(vysl),
    C = new Int32Array(citac);
  for (let k; (k = Atomics.add(C, 0, 1)) < ukoly.length;) {
    const [f, a, g, b, tech, faze, sem, obr] = ukoly[k],
      A = SLOZENI[f][a],
      B = SLOZENI[g][b];
    V[k] = obr ? -bitva(g, B, f, A, { tech, faze, sem }) : bitva(f, A, g, B, { tech, faze, sem });
  }
}
/** Porovná dvojice národů; vrátí pro každou tabulku, směrodatnou chybu políčka, cenu hry a odpovědi. */
export async function porovnej(
  dvojice,
  { rychle = false, vic = 1, jader = availableParallelism(), argv = [], jen = () => true } = {}
) {
  const ukoly = [],
    kam = [],
    P = POD(rychle);
  for (const d of dvojice) {
    const [f, g] = d.split('-');
    Object.keys(SLOZENI[f]).forEach((a, i) =>
      Object.keys(SLOZENI[g]).forEach((b, j) => {
        if (!jen(f, a, g, b)) return;
        for (let n = 0; n < P.length * vic; n++) {
          const [tech, faze] = P[n % P.length],
            kolo = Math.floor(n / P.length);
          ukoly.push([f, a, g, b, tech, faze, 3 + n + 31 * kolo, (n + kolo + (faze > 0.5)) % 2]);
          kam.push([d, i, j, tech]);
        }
      })
    );
  }
  const vysl = new SharedArrayBuffer(4 * ukoly.length),
    citac = new SharedArrayBuffer(4),
    data = { ukoly, vysl, citac };
  await Promise.all(
    Array.from(
      { length: jader },
      () =>
        new Promise((ok, chyba) => {
          const w = new Worker(new URL(import.meta.url), { workerData: { vojska: data }, argv });
          w.on('message', ok);
          w.on('error', chyba);
        })
    )
  );
  const V = new Float32Array(vysl),
    out = {};
  for (const d of dvojice) {
    const [f, g] = d.split('-'),
      a = Object.keys(SLOZENI[f]),
      b = Object.keys(SLOZENI[g]),
      S = a.map(() => b.map(() => [])),
      poT = [[], [], []];
    kam.forEach(([q, i, j, tech], k) => {
      if (q !== d) return;
      S[i][j].push(V[k]);
      poT[tech].push(V[k]);
    });
    const pr = (l) => l.reduce((x, y) => x + y, 0) / l.length,
      M = S.map((r) => r.map(pr));
    if (S.flat().some((l) => !l.length)) {
      out[d] = { M }; // jen část tabulky, cena hry z ní spočítat nejde
      continue;
    }
    const roz = pr(S.flat().map((l) => l.reduce((x, y) => x + (y - pr(l)) ** 2, 0) / Math.max(1, l.length - 1)));
    out[d] = {
      M,
      chyba: Math.sqrt(roz / S[0][0].length),
      ...cenaHry(M),
      prumer: pr(M.flat()),
      tech: poT.map((l) => (l.length ? pr(l) : null)),
      odpovedi: odpovedi(f, a, g, b, M),
    };
  }
  return out;
}
/** Ke každému vojsku nejlepší odpověď soupeře a kolik na ní soupeř získá (záporné číslo: i nejlepší odpověď prohrává). */
function odpovedi(f, a, g, b, M) {
  const o = [];
  a.forEach((k, i) => {
    const j = b.map((_, q) => q).sort((x, y) => M[i][x] - M[i][y])[0];
    o.push({
      kdo: f,
      slozeni: k,
      proti: g,
      odpoved: b[j],
      zisk: -M[i][j],
      prumer: M[i].reduce((x, y) => x + y, 0) / b.length,
    });
  });
  b.forEach((k, j) => {
    const i = a.map((_, q) => q).sort((x, y) => M[y][j] - M[x][j])[0];
    o.push({
      kdo: g,
      slozeni: k,
      proti: f,
      odpoved: a[i],
      zisk: M[i][j],
      prumer: -M.reduce((x, r) => x + r[j], 0) / a.length,
    });
  });
  return o;
}
if (!isMainThread && workerData?.vojska) {
  uprav();
  odehraj(workerData.vojska);
  parentPort.postMessage('hotovo');
} else if (isMainThread && process.argv[1]?.endsWith('vojska.mjs')) {
  const U = process.argv.indexOf('--uprav'),
    argv = U < 0 ? [] : process.argv.slice(U, U + 2),
    zmeny = uprav(),
    cislo = (jm, jinak) => {
      const i = process.argv.indexOf(jm);
      return i < 0 ? jinak : process.argv.splice(i, 2)[1];
    },
    json = cislo('--json', ''),
    vic = +cislo('--vic', 1),
    jader = +cislo('--jader', availableParallelism()),
    rychle = process.argv.includes('--rychle'),
    arg = process.argv.slice(2).find((q) => !q.startsWith('--')),
    dv = !arg || arg === 'vse' ? ['hut-priliv', 'priliv-chor', 'chor-hut'] : arg.split(','),
    t0 = performance.now();
  if (zmeny) console.log('zkušebně:', zmeny);
  const out = await porovnej(dv, { rychle, vic, jader, argv });
  for (const d of dv) {
    const [f, g] = d.split('-'),
      h = out[d],
      b = Object.keys(SLOZENI[g]);
    console.log(
      `\n${d}: cena hry ${h.v.toFixed(3)} (kladná = lepší ${f}), průměr ${h.prumer.toFixed(3)}, podle výzkumu ${h.tech.map((v) => (v === null ? '-' : v.toFixed(2))).join(' / ')}, chyba políčka ${h.chyba.toFixed(2)}`
    );
    console.log(''.padEnd(13) + b.map((k) => k.padStart(12)).join(''));
    Object.keys(SLOZENI[f]).forEach((k, i) =>
      console.log(
        k.padEnd(13) + h.M[i].map((v) => v.toFixed(2).padStart(12)).join('') + '  ' + (h.x[i] * 100).toFixed(0) + ' %'
      )
    );
    console.log(''.padEnd(13) + h.y.map((v) => ((v * 100).toFixed(0) + ' %').padStart(12)).join(''));
    for (const o of h.odpovedi)
      if (o.zisk < 0.2)
        console.log(
          `  bez jasné odpovědi: ${o.kdo} ${o.slozeni} (průměr ${o.prumer.toFixed(2)}), nejlíp ${o.proti} ${o.odpoved} ${o.zisk.toFixed(2)}`
        );
  }
  console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)} s`);
  if (json) writeFileSync(json, JSON.stringify(out));
}
