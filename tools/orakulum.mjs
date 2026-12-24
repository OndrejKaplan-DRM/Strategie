// Hledá vojsko, na které není odpověď. Obě strany začnou s pár vojsky, odehrají je každé s každým a pak každá hledá nové, které porazí
// to, co soupeř právě hraje. Co najde, přidá do tabulky, a tak pořád dokola. Všechno skutečné bitvy, žádný odhad z modelu: model
// (tools/smesi.mjs) neviděl, že Diadema + Alpheus + jeden Archelon poráží všechno, co Pluton postaví.
//   node tools/orakulum.mjs priliv-chor,hut-priliv --faze stredni [--kol 5] [--uprav '{"pistolnice.w.dmg":21}'] [--json soubor] [--zapis bitvy.jsonl]
//   node tools/orakulum.mjs --znovu vojska.json --uprav '{…}' [--n 24] [--json soubor]   jen přehraje dřív nalezená vojska s jinými čísly (dvě minuty)
//   node tools/orakulum.mjs --znovu vojska.json --citlivost rozsahy.json --n 1500   kolik která změna čísla posune rovnováhu
// Jedno kolo trvá na dvou jádrech asi minutu a půl. Vychází rovnováha (0 = vyrovnané) a ke každému vojsku nejlepší odpověď.
import { appendFileSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { UNITS } from '../src/data/units.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { DRUHY, nahoda, nejmensi, obmena } from './smesi.mjs';
import { bitva, cenaHry } from './vojska.mjs';
import { nastav, uprav } from './uprava.mjs';

const POZDNI = new Set(['vzducholod', 'vyhen', 'manta', 'leviatan', 'flazolet', 'requiem']),
  /** Střední fáze: bez letectva a kolosů, výzkum žádný nebo půlka. Pozdní: všechno, půlka nebo celý. Helium podle toho, kolik ho v partii je. */
  FAZE = {
    stredni: { druhy: (f) => DRUHY[f].filter((t) => !POZDNI.has(t)), tech: [0, 1], helium: 0.22, cislo: 1 },
    pozdni: { druhy: (f) => DRUHY[f], tech: [1, 2], helium: 0.24, cislo: 2 },
  },
  /** Od čeho se začíná: vojska, která někdy dřív vyšla jako silná. */
  ZACATEK = {
    hut: {
      stredni: [
        { nytar: 0.55, beran: 0.45 },
        { nytar: 0.7, beran: 0.15, houfnice: 0.15 },
        { nytar: 0.6, topic: 0.4 },
      ],
      pozdni: [
        { nytar: 0.55, vyhen: 0.45 },
        { nytar: 0.4, beran: 0.3, vyhen: 0.3 },
        { nytar: 0.6, vzducholod: 0.2, beran: 0.2 },
      ],
    },
    priliv: {
      stredni: [
        { jezovka: 0.4, zelva: 0.2, pistolnice: 0.4 },
        { jezovka: 0.5, pistolnice: 0.5 },
        { hejno: 0.3, jezovka: 0.3, pistolnice: 0.3, zelva: 0.1 },
      ],
      pozdni: [
        { jezovka: 0.4, zelva: 0.3, pistolnice: 0.3 },
        { jezovka: 0.4, zelva: 0.25, leviatan: 0.35 },
        { jezovka: 0.5, pistolnice: 0.3, manta: 0.2 },
      ],
    },
    chor: {
      stredni: [
        { tenor: 0.6, sopran: 0.2, kanon: 0.2 },
        { tenor: 0.5, kanon: 0.5 },
        { tenor: 0.35, sopran: 0.45, fuga: 0.2 },
      ],
      pozdni: [
        { tenor: 0.6, requiem: 0.4 },
        { tenor: 0.5, kanon: 0.5 },
        { tenor: 0.4, sopran: 0.3, requiem: 0.3 },
      ],
    },
  },
  N_POLE = 36, // bitev na políčko tabulky; jedna bitva má rozptyl asi 0,4
  N_SITO = 12, // bitev, podle kterých se vybírají kandidáti do druhého kola síta
  N_DRUHE = 36,
  helium = (t) => (UNITS[t].cost[1] * 1.15) / (UNITS[t].cost[0] + UNITS[t].cost[1] * 1.15),
  prumer = (l) => l.reduce((a, b) => a + b, 0) / l.length;

export const heliaV = (m) => Object.entries(m).reduce((s, [t, q]) => s + q * helium(t), 0);
export const popis = (m) =>
  Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .map(([t, q]) => `${UNITS[t].name} ${Math.round(q * 100)}`)
    .join(', ');
/** Podíly na pětiny desítek, ať se dají přečíst i postavit. */
function zaokrouhli(m) {
  const o = {};
  let s = 0;
  for (const t in m) {
    const v = Math.round(m[t] * 20) / 20;
    if (v > 0) s += o[t] = v;
  }
  for (const t in o) o[t] /= s;
  return o;
}
const rozdil = (a, b) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].reduce((s, t) => s + Math.abs((a[t] || 0) - (b[t] || 0)), 0);
const los = (R, l) => l[Math.floor(R() * l.length)];

/** Nová vojska na zkoušku: posuny mezi druhy v tom, co se hraje, obměny soupeřových vojsk a namátkou dvojice a trojice druhů. */
function kandidati(f, g, F, moje, vahy, R, kolik) {
  const D = F.druhy(f),
    hraje = moje.filter((_, i) => vahy[i] > 0.04),
    l = [];
  for (let pokus = 0; l.length < kolik && pokus < 4000; pokus++) {
    let m;
    const q = R();
    if (q < 0.55) {
      m = { ...los(R, hraje) };
      const z = los(R, Object.keys(m)),
        do_ = los(R, D),
        d = Math.min(m[z], los(R, [0.1, 0.2, 0.3]));
      m[z] -= d;
      m[do_] = (m[do_] || 0) + d;
    } else if (q < 0.75) m = obmena(f, g, F.cislo, R, 1);
    else {
      m = {};
      for (let i = 0; i < 2 + (R() < 0.6); i++) m[los(R, D)] = 0.2 + R();
      const s = Object.values(m).reduce((a, b) => a + b, 0);
      for (const t in m) m[t] /= s;
    }
    m = zaokrouhli(m);
    if (heliaV(m) > F.helium || [...moje, ...l].some((o) => rozdil(o, m) < 0.15)) continue;
    l.push(m);
  }
  return l;
}
/** Odehraje seznam bitev na všech jádrech. Úkol: [f, A, g, B, stupeň výzkumu, denní doba, semínko, prohozené strany, změny čísel]. */
async function odehraj(ukoly, uprava) {
  const vysl = new SharedArrayBuffer(4 * ukoly.length),
    citac = new SharedArrayBuffer(4);
  await Promise.all(
    Array.from(
      { length: availableParallelism() },
      () =>
        new Promise((ok, chyba) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { orakulum: { ukoly, vysl, citac } },
            argv: uprava,
          });
          w.on('message', ok);
          w.on('error', chyba);
        })
    )
  );
  return [...new Float32Array(vysl)];
}
/** Podmínky k-té bitvy: pro všechna srovnávaná vojska stejné, aby rozdíl dělalo vojsko, ne náhoda. */
const podminky = (F, k, kolo) => [
  F.tech[k % 2],
  ((k >> 1) % 6) / 6 + 0.04,
  1000 * kolo + 17 * k + 3,
  (k >> 2) % 2 === 1,
];

export async function hledej(d, jm, { kol = 5, sem = 1, uprava = [], pis = () => {}, bitvy = null, od = null } = {}) {
  const [f, g] = d.split('-'),
    F = FAZE[jm],
    R = nahoda(sem * 7919 + 11),
    [A, B] = od ? dulezita(od, 6) : [ZACATEK[f][jm].map(zaokrouhli), ZACATEK[g][jm].map(zaokrouhli)],
    M = [];
  let hra;
  const zapis = (l, v) => {
    if (bitvy)
      appendFileSync(
        bitvy,
        l
          .map(
            ([, a, , b, tech], i) => JSON.stringify({ d, tech, p: F.cislo - 1, v: +v[i].toFixed(3), A: a, B: b }) + '\n'
          )
          .join('')
      );
  };
  const dopln = async (kolo) => {
    const l = [],
      kam = [];
    A.forEach((a, i) =>
      B.forEach((b, j) => {
        if (M[i]?.[j] !== undefined) return;
        for (let k = 0; k < N_POLE; k++) {
          l.push([f, a, g, b, ...podminky(F, k, 50 + kolo)]);
          kam.push([i, j]);
        }
      })
    );
    const v = await odehraj(l, uprava);
    zapis(l, v);
    for (let q = 0; q < l.length; q += N_POLE) {
      const [i, j] = kam[q];
      (M[i] ||= [])[j] = prumer(v.slice(q, q + N_POLE));
    }
    hra = cenaHry(M);
  };
  /** Hledá vojsko strany `ja`, které porazí to, co právě hraje druhá strana. */
  const odpoved = async (ja, kolo) => {
    const [moje, vahy, cizi, vc, fa, fb, zn] = ja ? [B, hra.y, A, hra.x, g, f, -1] : [A, hra.x, B, hra.y, f, g, 1],
      K = kandidati(fa, fb, F, moje, vahy, R, 22),
      // protivníci podle toho, jak často je druhá strana hraje; pro všechny kandidáty stejné pořadí
      proti = (k, n) => {
        let u = (k + 0.5) / n;
        for (let j = 0; j < cizi.length; j++) if ((u -= vc[j]) < 0) return cizi[j];
        return cizi.at(-1);
      },
      zkus = async (kdo, n, sit) => {
        const l = kdo.flatMap((m) =>
            Array.from({ length: n }, (_, k) => {
              const o = proti((k * 5) % n, n),
                p = podminky(F, k, 100 * sit + kolo + 7 * ja);
              return ja ? [f, o, g, m, ...p] : [f, m, g, o, ...p];
            })
          ),
          v = await odehraj(l, uprava);
        zapis(l, v);
        return kdo.map((m, i) => ({ m, v: zn * prumer(v.slice(i * n, i * n + n)) })).sort((x, y) => y.v - x.v);
      };
    const sito = (await zkus(K, N_SITO, 1)).slice(0, 5),
      [nej] = await zkus(
        sito.map((q) => q.m),
        N_DRUHE,
        2
      );
    return { ...nej, zisk: nej.v - zn * hra.v };
  };
  await dopln(0);
  for (let kolo = 1; kolo <= kol; kolo++) {
    const a = await odpoved(0, kolo),
      b = await odpoved(1, kolo);
    pis(
      `  kolo ${kolo}: rovnováha ${hra.v.toFixed(2)} | ${f} zkusil ${popis(a.m)} (${a.zisk >= 0 ? '+' : ''}${a.zisk.toFixed(2)}), ${g} ${popis(b.m)} (${b.zisk >= 0 ? '+' : ''}${b.zisk.toFixed(2)})`
    );
    if (a.zisk < 0.03 && b.zisk < 0.03) break;
    if (a.zisk >= 0.03) A.push(a.m);
    if (b.zisk >= 0.03) B.push(b.m);
    await dopln(kolo);
  }
  return { d, faze: jm, v: hra.v, A, B, x: hra.x, y: hra.y, M };
}
/** Vojska, o která v tabulce jde: co se hraje a co je na to nejlepší odpověď. */
const dulezita = ({ A, B, M, x, y }, kolik) => {
  const a = A.map((_, i) => x[i] + 0.3 * prumer(M[i].map((v, j) => v * y[j]))),
    b = B.map((_, j) => y[j] - 0.3 * prumer(M.map((r, i) => r[j] * x[i])));
  for (const [i, r] of M.entries()) b[r.indexOf(Math.min(...r))] += 0.6 * x[i] + 0.01;
  B.forEach((_, j) => {
    const s = M.map((r) => r[j]);
    a[s.indexOf(Math.max(...s))] += 0.6 * y[j] + 0.01;
  });
  const vyber = (l, v) =>
    l
      .map((m, i) => [m, v[i]])
      .sort((p, q) => q[1] - p[1])
      .slice(0, kolik)
      .map((q) => q[0]);
  return [vyber(A, a), vyber(B, b)];
};
/** Dřív nalezená vojska s jinými čísly: jen tabulka a rovnováha, nic se nehledá. */
export async function znovu(stare, { uprava = [], n = 24, kolik = 5 } = {}) {
  const [f, g] = stare.d.split('-'),
    F = FAZE[stare.faze],
    [A, B] = dulezita(stare, kolik),
    l = A.flatMap((a) => B.flatMap((b) => Array.from({ length: n }, (_, k) => [f, a, g, b, ...podminky(F, k, 77)]))),
    v = await odehraj(l, uprava),
    M = A.map((_, i) => B.map((_, j) => prumer(v.slice((i * B.length + j) * n, (i * B.length + j + 1) * n))));
  return { ...stare, ...cenaHry(M), A, B, M };
}
/** Kterého národa se číslo týká. */
const ci = (k) => {
  const co = k.split('.')[0]; // jednotka, národ nebo výzkum
  return UNITS[co]?.f || (co in DRUHY ? co : Object.keys(UPGRADES[co].name)[0]);
};
/**
 * Co udělá každé číslo s rovnováhou: bitvy vojsk, která se opravdu hrají, a v každé jsou všechna zkoumaná čísla náhodně posunutá.
 * Malá změna pravidel posune cenu hry přesně o průměrný posun těchhle bitev, takže stačí jedno měření na všechna čísla najednou.
 */
async function citlivost(stare, rozsahy, n, R) {
  const [f, g] = stare.d.split('-'),
    F = FAZE[stare.faze],
    K = Object.keys(rozsahy).filter((k) => [f, g].includes(ci(k))),
    vyber = (v) => {
      let u = R();
      for (let i = 0; i < v.length; i++) if ((u -= v[i]) < 0) return i;
      return v.length - 1;
    },
    Z = [],
    l = Array.from({ length: n }, (_, k) => {
      const z = K.map(() => R());
      Z.push([1, ...z]);
      return [
        ...[f, stare.A[vyber(stare.x)], g, stare.B[vyber(stare.y)], ...podminky(F, k, 88)],
        Object.fromEntries(K.map((q, i) => [q, rozsahy[q][0] + z[i] * (rozsahy[q][1] - rozsahy[q][0])])),
      ];
    }),
    w = nejmensi(Z, await odehraj(l, []), 0.5);
  return Object.fromEntries(K.map((q, i) => [q, w[1 + i]]));
}
/** Ke každému vojsku nejlepší odpověď druhé strany; kladný zisk = odpověď vyhrává. */
export const odpovedi = ({ A, B, M }) => [
  A.map((m, i) => {
    const j = B.map((_, q) => q).sort((p, q) => M[i][p] - M[i][q])[0];
    return { m, odpoved: B[j], zisk: -M[i][j] };
  }),
  B.map((m, j) => {
    const i = A.map((_, q) => q).sort((p, q) => M[q][j] - M[p][j])[0];
    return { m, odpoved: A[i], zisk: M[i][j] };
  }),
];
if (!isMainThread && workerData?.orakulum) {
  uprav();
  const { ukoly, vysl, citac } = workerData.orakulum,
    V = new Float32Array(vysl),
    C = new Int32Array(citac);
  for (let k; (k = Atomics.add(C, 0, 1)) < ukoly.length;) {
    const [f, a, g, b, tech, faze, sem, obr, zmena] = ukoly[k],
      zpet = zmena && nastav(zmena);
    V[k] = obr ? -bitva(g, b, f, a, { tech, faze, sem }) : bitva(f, a, g, b, { tech, faze, sem });
    if (zpet) nastav(zpet);
  }
  parentPort.postMessage('hotovo');
} else if (isMainThread && process.argv[1]?.endsWith('orakulum.mjs')) {
  const iU = process.argv.indexOf('--uprav'),
    uprava = iU < 0 ? [] : process.argv.slice(iU, iU + 2),
    zmeny = uprav(),
    cislo = (jm, jinak) => {
      const i = process.argv.indexOf(jm);
      return i < 0 ? jinak : process.argv.splice(i, 2)[1];
    },
    faze = cislo('--faze', 'stredni,pozdni').split(','),
    kol = +cislo('--kol', 5),
    sem = +cislo('--sem', 1),
    json = cislo('--json', ''),
    bitvy = cislo('--zapis', ''),
    stara = cislo('--znovu', ''),
    nBitev = +cislo('--n', 24),
    rozsahy = cislo('--citlivost', ''),
    arg = process.argv.slice(2).find((q) => !q.startsWith('--')),
    dv = !arg || arg === 'vse' ? ['hut-priliv', 'priliv-chor', 'chor-hut'] : arg.split(',');
  if (zmeny) console.log('zkušebně:', zmeny);
  if (stara && rozsahy) {
    const ROZ = JSON.parse(rozsahy.startsWith('{') ? rozsahy : readFileSync(rozsahy, 'utf8')),
      C = {},
      R = nahoda(sem * 31 + 5);
    for (const [k, q] of Object.entries(JSON.parse(readFileSync(stara, 'utf8'))))
      C[k] = await citlivost(q, ROZ, nBitev, R);
    console.log(
      'posun rovnováhy z dolního konce rozsahu na horní'.padEnd(44) +
        Object.keys(C)
          .map((k) => k.padStart(20))
          .join('')
    );
    for (const k in ROZ)
      console.log(
        `${k.padEnd(24)} ${JSON.stringify(ROZ[k]).padEnd(18)} ` +
          Object.values(C)
            .map((c) => (k in c ? c[k].toFixed(3) : '').padStart(20))
            .join('')
      );
    process.exit(0);
  }
  if (stara) {
    const h = [],
      nove = {};
    for (const [k, q] of Object.entries(JSON.parse(readFileSync(stara, 'utf8')))) {
      const o = (nove[k] = await znovu(q, { uprava, n: nBitev }));
      h.push(`${k} ${o.v >= 0 ? '+' : ''}${o.v.toFixed(2)}`);
    }
    console.log(h.join(' | '));
    if (json) writeFileSync(json, JSON.stringify(nove) + '\n');
    process.exit(0);
  }
  // když soubor existuje, začne se z vojsk, která v něm už jsou
  const vse = json && existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')) : {};
  for (const jm of faze)
    for (const d of dv) {
      const t0 = performance.now(),
        [f, g] = d.split('-');
      console.log(`\n${d}, ${jm === 'stredni' ? 'střední' : 'pozdní'} fáze`);
      const r = await hledej(d, jm, { kol, sem, uprava, pis: console.log, bitvy, od: vse[`${d} ${jm}`] });
      vse[`${d} ${jm}`] = r;
      console.log(
        `  → rovnováha ${r.v.toFixed(2)} (kladná = lepší ${f}), ${Math.round((performance.now() - t0) / 1000)} s`
      );
      const [oa, ob] = odpovedi(r);
      for (const [kdo, l, v] of [
        [f, oa, r.x],
        [g, ob, r.y],
      ])
        l.forEach((o, i) =>
          console.log(
            `    ${kdo.padEnd(6)} ${(Math.round(v[i] * 100) + ' %').padStart(5)}  ${popis(o.m)}  ← odpověď: ${popis(o.odpoved)} (${o.zisk >= 0 ? '+' : ''}${o.zisk.toFixed(2)})`
          )
        );
      if (json) writeFileSync(json, JSON.stringify(vse) + '\n');
    }
}
