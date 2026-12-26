// ── Úroveň 3: Plné nasazení ──
// Běžná partie bez zákazů na největší mapě: pět ložisek na hráče, zvěř, zahalená místa i výkyvy světla. Národ soupeře si hráč vybírá.
import { P, K } from './skript.js';
import { bezneKonce, odTedka, omez, porad, povaha, prines, styl, tempo, vyhra, zbyva } from './urovne.js';
import { FACTIONS } from '../../data/factions.js';

const SOUPERI = ['priliv', 'chor', 'hut'];
/**
 * Soupeř roste řízeným tempem, aby partii nerozhodl první střet v osmé minutě: kolik staveb zázemí smí mít, od kdy a jak velké vlny posílá.
 * Na těžkou hraje Stratég, ten je silnější sám od sebe, a proto smí růst pomaleji než Velitel na střední.
 */
const TEMPO = [
  { za: 95, nejvys: 7, vlna: 2, D: { first: 330, wave: 14, gap: 120 } },
  { za: 74, nejvys: 9, vlna: 3, D: { first: 300, wave: 18, gap: 100 } },
  { za: 82, nejvys: 8, vlna: 3, D: { first: 280, wave: 20, gap: 95 } },
];
/** Rada pod úkolem podle toho, kolik má hráč hotových základen. */
const RADY = [
  'Druhé ložisko leží pod nájezdem na východ. Obsaď ho dřív, než nepřítel zaútočí.',
  'Postav Blok VX a zkoumej. Základní stroje bez výzkumu pozdější vlny nezastaví.',
  'Odraz vlnu doma a hned po ní vyraz. Věže u nepřítelova nájezdu rozbije Megaton z dálky.',
];
const zazemi = (T, t) => Math.min(2 + t / T.za, T.nejvys);
/** Věže u nájezdu na nepřítelovo druhé ložisko a na těžkou i u hlavního. Bez nich rozhodl partii první střet kolem osmé minuty. */
const VEZE = [
  [79.5, 16.5],
  [71.5, 19.5],
  [86.5, 19.5],
  [102.5, 17.5],
];

export const U3 = {
  id: 'plna',
  vrstva: 3,
  f: 'hut',
  name: 'Plné nasazení',
  sub: 'Plná: velká mapa, všechno povoleno',
  delka: '25 až 45 minut',
  odkud: 'Cívky z vraku transportéru udrží plazmu: z nich je Tokamak. Aerodok staví Aerostaty a Duraly.',
  souperi: [...SOUPERI, 'nahoda'],
  /** Z druhé úrovně: hotové výzkumy a Tokamak, když hráč rozebral vrak s cívkami. */
  prenos: (zisk) => prines(zisk.stredni, { vyhen: 'civky' }),
  proc: { vyhen: 'cívky zůstaly ve vraku na jihovýchodě druhé úrovně. Můžeš se pro ně vrátit.' },
  needBase: true,
  zver: true,
  udalosti: true,
  cam: [18, 109],
  camV: [13, 111],
  marks: [
    [15.5, 111.5, '#fff', 'ty'],
    [112.5, 16.5, '#ff7a5c', '!'],
  ],
  brief: [
    'Povolené je všechno, tobě i soupeři. Na mapě je deset ložisek, pět na každé půlce.',
    'Kdo zůstane na jedné základně, tomu dojde iridium. Rozšiřuj se a zkoumej.',
  ],
  goals: ['Znič nepřítele'],
  light: { dir: 0.55, period: 240, phase: 0.02 },
  cap: 120,
  map: {
    id: 'plna',
    name: 'Propadlina Theta',
    w: 128,
    h: 128,
    sym: 2,
    seed: 47,
    biome: 'kost',
    ground: 1,
    light: {},
    flora: 3400,
    shapes: [
      { k: 'blob', x: 14, z: 114, rx: 21, rz: 19.5, lv: 3, p: 3.6 },
      { k: 'blob', x: 48, z: 116, rx: 18.5, rz: 13.5, lv: 2, p: 3.4 },
      { k: 'blob', x: 64, z: 64, rx: 14, rz: 7.5, lv: 0, rot: 0.785, n: 2.2, p: 2.2, once: 1 },
      {
        k: 'line',
        pts: [
          [-4, 52],
          [12, 51],
          [24, 46],
        ],
        w: 4.6,
        lv: 2,
      },
      {
        k: 'line',
        pts: [
          [67, 132],
          [67, 119],
          [65, 110],
        ],
        w: 4.4,
        lv: 2,
      },
      { k: 'blob', x: 35, z: 34, rx: 9, rz: 6.5, lv: 2, rot: 0.5 },
      { k: 'blob', x: 40, z: 82, rx: 6, rz: 4, lv: 2, rot: -0.5, n: 1.2 },
    ],
    ramps: [
      { x0: 29, z0: 115, x1: 36, z1: 115.5, w: 8.5, l0: 3, l1: 2 },
      { x0: 49, z0: 105.5, x1: 50, z1: 97.5, w: 9, l0: 2, l1: 1 },
      { x0: 41.5, z0: 36, x1: 48.5, z1: 38, w: 7.5, l0: 2, l1: 1 },
      { x0: 32, z0: 39, x1: 29.5, z1: 46, w: 7.5, l0: 2, l1: 1 },
    ],
    bases: [
      { x: 15.5, z: 111.5, ang: P * 0.75, start: true },
      { x: 47.5, z: 117.5, ang: P * 0.5, n: 7, w: 1 },
      { x: 13.5, z: 74.5, ang: P, n: 7, w: 1 },
      { x: 88.5, z: 115.5, ang: P * 0.5, n: 7, w: 1 },
      { x: 42.5, z: 63.5, ang: P * 0.9, n: 6, w: 1 },
    ],
    mista: [
      { x: 118, z: 118, r: 5.4 },
      { x: 24, z: 60, r: 4.6 },
      { x: 66, z: 90, r: 4.6 },
    ],
    wells: [{ x: 34.5, z: 33.5 }],
    props: [
      { t: 'kost', x: 58, z: 96, r: 1.7, rot: 0.4 },
      { t: 'zebro', x: 30, z: 72, r: 1.5, rot: 1.1 },
      { t: 'fulgurit', x: 54, z: 82, r: 1.2 },
      { t: 'skala', x: 78, z: 100, r: 1.5 },
      { t: 'zebro', x: 104, z: 104, r: 1.6, rot: 2.2 },
      { t: 'skala', x: 48, z: 50, r: 1.4 },
    ],
  },
  players: (d, souper) => {
    const f = SOUPERI.includes(souper) ? souper : 'priliv';
    return [
      { faction: 'hut', color: 0, human: true, name: 'Závod Delta', J: 50, R: 0 },
      { faction: f, color: 1, name: FACTIONS[f].name, diff: K(d, 1, 2, 3), J: 50, R: 0 },
    ];
  },
  setup(M, W) {
    for (const p of W.players) W.spawnStart(p);
    styl(W.players[1].ai, 'hospodar'); // žádný rychlý útok: na téhle mapě se má stihnout postavit všechno
    omez(W, U3.vrstva);
    const { vyzkum = [], chybi = [] } = M.S.cfg?.prenos || {},
      [me] = W.players,
      dum = W.builds.find((b) => b.owner === 0);
    for (const id of vyzkum) W.finishResearch(me, id, dum);
    for (const id of chybi) me.ban.add(id);
    const vez = FACTIONS[W.players[1].faction].tower;
    for (const [x, z] of VEZE.slice(0, K(M.diff, 1, 3, 4))) M.bld(vez, 1, x, z);
    povaha(W, 1, TEMPO[M.diff].D);
    tempo(W, 1, zazemi(TEMPO[M.diff], 0));
    bezneKonce(W);
    W.recount();
    odTedka(M, W);
    M.goal('kol', 'Znič nepřítele', RADY[0]);
  },
  deje: {},
  tick(M, W) {
    if (W.over && W.over.team !== W.players[0].team) return M.lose('Základna padla.');
    const T = TEMPO[M.diff],
      ai = W.players[1].ai;
    tempo(W, 1, zazemi(T, W.t));
    ai.waveN = Math.min(ai.waveN, T.vlna);
    zbyva(M, W, 'kol', 'Znič nepřítele');
    let central = 0;
    for (const b of W.builds) if (b.owner === 0 && b.def.hq && b.ready && !b.dead) central++;
    porad(M, 'kol', RADY[central < 2 ? 0 : central < 3 ? 1 : 2]);
    if (W.over) vyhra(M, 'Nepřítel je zničený. Tahle úroveň je poslední zkušební.');
  },
};
