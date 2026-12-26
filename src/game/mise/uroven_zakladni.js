// ── Úroveň 1: První závod ──
// Zkouška, jestli hráč rozumí hře: těžit, postavit pár staveb, vycvičit vojsko a dojít s ním k nepříteli. Nic víc tu není.
import { P, K } from './skript.js';
import {
  bezneKonce,
  odnes,
  odTedka,
  omez,
  pocitej,
  postaveno,
  povaha,
  rozebirej,
  vrak,
  vycviceno,
  vyhra,
  zbyva,
} from './urovne.js';

const BLOKU = 4,
  ARZENALU = 1,
  KORDITU = 20,
  JIMKA = [50.5, 18.5]; // průduch za kolonií; z trosek jímky je Kondenzátor pro další úroveň

export const U1 = {
  id: 'zakladni',
  vrstva: 1,
  f: 'hut',
  name: 'První závod',
  sub: 'Základní: malá mapa, slabý soupeř',
  delka: '8 až 12 minut',
  needBase: true,
  cam: [14, 40],
  camV: [9, 41],
  marks: [
    [11.5, 39.5, '#fff', 'ty'],
    [43.5, 11.5, '#ff7a5c', '!'],
  ],
  brief: [
    'Postav základnu, vycvič vojsko a znič kolonii Benthosu na druhé straně údolí.',
    'Umíš zatím jen to nejnutnější. Soupeř na tom není líp.',
  ],
  goals: [
    'Postav čtyři Energobloky a Arzenál',
    'Vycvič dvacet Korditů',
    'Znič kolonii Benthosu',
    'Rozeber trosky jejich jímky',
  ],
  // setmí se chvíli před prvním útokem (4:35) a na odvetu je u kolonie světlo (5:20 až 10:30)
  light: { period: 520, share: 0.6, wave: 2.4, dir: 2.54, phase: 0.23 },
  cap: 60,
  map: {
    id: 'zakladni',
    name: 'Údolí Delta',
    w: 56,
    h: 52,
    sym: 1,
    seed: 14,
    biome: 'plane',
    ground: 1,
    light: {},
    flora: 1100,
    shapes: [
      { k: 'blob', x: 12, z: 39, rx: 16, rz: 13.5, lv: 2, p: 3.6 },
      {
        k: 'line',
        pts: [
          [-4, 20],
          [14, 19],
          [25, 13],
          [27, -4],
        ],
        w: 5,
        lv: 3,
        n: 1.6,
      },
      {
        k: 'line',
        pts: [
          [60, 27],
          [48, 26],
          [39, 28],
        ],
        w: 3.2,
        lv: 2,
        n: 1.3,
      },
      { k: 'blob', x: 46, z: 43, rx: 7, rz: 4.5, lv: 0, rot: -0.2, n: 1.4 },
    ],
    ramps: [{ x0: 26, z0: 38, x1: 33, z1: 36.5, w: 8, l0: 2, l1: 1 }],
    bases: [
      { x: 11.5, z: 39.5, ang: P * 0.82, start: true, w: 0 },
      { x: 43.5, z: 11.5, ang: -P * 0.28, start: true, w: 0 },
    ],
    wells: [{ x: 50.5, z: 18.5 }],
    props: [
      { t: 'skala', x: 38, z: 38, r: 1.3 },
      { t: 'fulgurit', x: 32, z: 21, r: 1 },
      { t: 'kost', x: 47, z: 36, r: 1.2, rot: 0.8 },
    ],
  },
  players: (d) => [
    { faction: 'hut', color: 0, human: true, name: 'Závod Delta', J: 100, R: 0 },
    { faction: 'priliv', color: 1, name: 'Benthos', diff: 0, bonus: K(d, 0.6, 0.8, 1), J: 60, R: 0 },
  ],
  setup(M, W) {
    const d = M.diff,
      [, nepr] = W.players;
    for (const p of W.players) W.spawnStart(p);
    omez(W, U1.vrstva);
    bezneKonce(W);
    // Kolonie se nerozrůstá: má pevný počet staveb, a tím i nejvíc krabů, kolik uživí. Rekrut by jich jinak měl v páté minutě devatenáct.
    M.bld('vak', 1, ...JIMKA);
    M.bld('lihen', 1, 36, 13);
    if (d) M.bld('polyp', 1, 43.5, 20.5);
    if (d > 1) M.bld('lihen', 1, 36, 7);
    // předsunuté hnízdo hned pod nájezdem: první malá bitva, než dojde na kolonii
    M.bld('polyp', 1, 43.5, 34.5);
    M.unit('hejno', 1, 40.5, 35.5, K(d, 2, 3, 5), { t: 'hold' });
    nepr.ai.plan = [];
    nepr.ban.add('polyp');
    povaha(W, 1, {
      workers: K(d, 13, 14, 14),
      first: K(d, 330, 285, 255),
      wave: K(d, 2, 3, 4),
      gap: K(d, 130, 115, 100),
      prod: K(d, 0.25, 0.4, 0.4),
    });
    W.recount();
    odTedka(M, W);
    M.goal('ene', `Postav Energobloky (0/${BLOKU})`, 'Vyber Karbid, B a pak W. Klikni na volné místo.');
    M.goal('arz', `Postav Arzenál (0/${ARZENALU})`, 'Vyber Karbid, B a pak R.');
    M.goal('voj', `Vycvič Kordity (0/${KORDITU})`, 'Vyber Arzenál, Q objedná Kordit.');
    M.goal('kol', 'Znič kolonii Benthosu', 'F2 vybere vojsko, A a klik na cíl je útok s postupem.');
  },
  deje: {},
  tick(M, W) {
    if (W.over && W.over.team !== W.players[0].team) return M.lose('Základna padla.');
    const hotovo = [
      pocitej(M, 'ene', 'Postav Energobloky', postaveno(M, W, 'kotelna'), BLOKU),
      pocitej(M, 'arz', 'Postav Arzenál', postaveno(M, W, 'kovarna'), ARZENALU),
      pocitej(M, 'voj', 'Vycvič Kordity', vycviceno(M, W).nytar || 0, KORDITU),
    ];
    zbyva(M, W, 'kol', 'Znič kolonii Benthosu');
    if (hotovo[2] && M.once('cesta')) M.ping(43.5, 13);
    if (!W.builds.some((b) => !b.dead && b.type === 'vak') && M.once('trosky'))
      vrak(M, 'jim', 'Rozeber trosky jímky', 'Vyber Karbid a pravým tlačítkem ho pošli k troskám za kolonií.', JIMKA);
    const jimka = rozebirej(M, W, 'jim', 'Rozeber trosky jímky');
    if (W.over && jimka && hotovo.every(Boolean)) {
      odnes(M, W, ['jimka']);
      vyhra(M, 'Víš, jak zachytit helium-3. Od příští úrovně umíš postavit Kondenzátor.');
    }
  },
};
