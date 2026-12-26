// ── Úroveň 2: Druhé ložisko ──
// Přibývá helium-3, těžké stroje a první stupně výzkumu. Pluton má stejná omezení, jen je o kousek napřed: stojí mu už druhá základna.
import { P, K } from './skript.js';
import {
  bezneKonce,
  odnes,
  odTedka,
  omez,
  povaha,
  predej,
  rozebirej,
  styl,
  tempo,
  vrak,
  vyhra,
  zbyva,
} from './urovne.js';
import { hyp } from '../../core/math.js';

const TEZBA = [0.65, 0.68, 0.74]; // kolik Pluton vytěží proti běžné partii
/** Kolik Daystarů smí Pluton zrovna mít: přibývají s časem až po strop, na těžší obtížnosti rychleji a víc. */
const daystaru = (d, t) => Math.min(2 + t / K(d, 95, 90, 80), K(d, 8, 8, 9));
const DRUHE = [12.5, 37.5]; // ložisko, které má hráč obsadit; vedle leží vrak stroje Plutonu
const TRANSPORTER = [56.5, 75.5]; // vrak ve slepém koutě na jihovýchodě: cívky na Tokamak, kdo pro ně nedojde, ve třetí úrovni ho nemá

const CIVKY = 'Nepovinné: rozeber vrak transportéru';

export const U2 = {
  id: 'stredni',
  vrstva: 2,
  f: 'hut',
  name: 'Druhé ložisko',
  sub: 'Střední: Pluton je o kousek napřed',
  delka: '15 až 25 minut',
  odkud: 'Kondenzátor je podle jímky, která zůstala po Benthosu. Helium-3 pohání Kombinát i Blok VX.',
  /** Co se dá z úrovně odnést do další. */
  lezi: { civky: 'cívky na Tokamak' },
  needBase: true,
  cam: [16, 65],
  camV: [11, 67],
  marks: [
    [13.5, 66.5, '#fff', 'ty'],
    [...DRUHE, '#ffd060', '2'],
    [66.5, 13.5, '#ff7a5c', '!'],
  ],
  brief: [
    'Udrž základnu, než se setmí. Štíty Plutonu se nabíjejí světlem, ve tmě mu dojdou.',
    'Potom obsaď druhé ložisko a znič ho. Pluton má totéž co ty, jen začal dřív.',
  ],
  goals: [
    'Udrž základnu, než se setmí',
    'Postav Konvertor u druhého ložiska',
    'Znič Pluton',
    'Nepovinné: rozeber vrak transportéru',
  ],
  // nad oběma základnami zhasne naráz, asi v šesté minutě
  light: { period: 620, share: 0.62, wave: 2.4, dir: 0.785, phase: 0.04 },
  cap: 120,
  map: {
    id: 'stredni',
    name: 'Solná pánev',
    w: 80,
    h: 80,
    sym: 2,
    seed: 31,
    biome: 'sul',
    ground: 1,
    light: {},
    flora: 1900,
    shapes: [
      { k: 'blob', x: 13, z: 67, rx: 17.5, rz: 16.5, lv: 2, p: 3.8, n: 1.4 },
      { k: 'blob', x: 40, z: 40, rx: 11, rz: 6.5, lv: 0, rot: 0.785, n: 1.8, p: 2.2, once: 1 },
      { k: 'blob', x: 5, z: 8, rx: 14, rz: 13, lv: 3, p: 2.6, n: 1.8 },
      {
        k: 'line',
        pts: [
          [-4, 20],
          [10, 20],
          [17, 23],
        ],
        w: 4,
        lv: 3,
        n: 1.2,
      },
      { k: 'blob', x: 47, z: 68, rx: 7.5, rz: 5.5, lv: 2, n: 1 },
    ],
    ramps: [
      { x0: 21, z0: 54, x1: 24.5, z1: 46.5, w: 8.5, l0: 2, l1: 1 },
      { x0: 49, z0: 64.5, x1: 52, z1: 58, w: 7, l0: 2, l1: 1 },
    ],
    bases: [
      { x: 13.5, z: 66.5, ang: P * 0.75, start: true, w: 2 },
      { x: DRUHE[0], z: DRUHE[1], ang: P, n: 7, w: 1 },
    ],
    wells: [{ x: 46.5, z: 69.5 }],
    props: [
      { t: 'skala', x: 36, z: 57, r: 1.3 },
      { t: 'fulgurit', x: 28, z: 34, r: 1 },
      { t: 'kost', x: 60, z: 70, r: 1.3, rot: 0.6 },
      { t: 'vrak', x: 21, z: 32.5, r: 1.3, rot: 0.5, once: 1 },
      { t: 'vrak', x: TRANSPORTER[0], z: TRANSPORTER[1], r: 1.7, rot: 2.1, once: 1 },
    ],
  },
  players: (d) => [
    { faction: 'hut', color: 0, human: true, name: 'Závod Delta', J: 150, R: 0 },
    {
      faction: 'chor',
      color: 1,
      name: 'Pluton',
      diff: 2,
      bonus: TEZBA[d],
      J: K(d, 60, 120, 200),
      R: K(d, 0, 50, 100),
    },
  ],
  setup(M, W) {
    const d = M.diff,
      [me, nepr] = W.players;
    for (const p of W.players) W.spawnStart(p);
    styl(nepr.ai);
    omez(W, U2.vrstva);
    bezneKonce(W);
    // hráč pokračuje se závodem z první úrovně
    M.bld('kotelna', 0, 24.5, 72.5);
    M.bld('kotelna', 0, 23.5, 67.5);
    M.bld('kovarna', 0, 21, 61.5);
    M.bld('baterie', 0, 25, 57.5);
    M.unit('kovar', 0, 12, 62.5, 4);
    M.unit('nytar', 0, 20, 57, 6);
    // Pluton je napřed: druhá centrála s dělníky a dva hotové výzkumy
    const [x, z] = [80 - DRUHE[0], 80 - DRUHE[1]];
    M.bld('klenba', 1, x, z);
    M.bld('majak', 1, 56, 13);
    M.bld('majak', 1, 63, 46.5);
    M.bld('cocka', 1, 61, 37);
    M.bld('zkusebna', 1, 60, 17);
    M.bld('kur', 1, 65, 21);
    // Pulsary na stráži: paprsek projde celou řadou Korditů, Impaktor ho ustojí a Megaton má delší dostřel
    M.unit('kanon', 1, 62, 40, K(d, 1, 2, 2), { t: 'hold' });
    M.unit('kanon', 1, 59, 25, 1, { t: 'hold' });
    predej(W, M.unit('stripek', 1, x - 3.5, z, K(d, 2, 4, 6)));
    M.unit('tenor', 1, 57.5, 70.5, K(d, 3, 4, 4), { t: 'hold' }); // hlídka u vraku transportéru
    for (const id of ['utok1', 'lesk1']) W.finishResearch(nepr, id, W.builds[1]);
    nepr.ban.add('vrt'); // jinak by po vytěžení ložisek těžil dál z hloubky a hráč ne
    tempo(W, 1, daystaru(d, 0));
    povaha(W, 1, {
      workers: K(d, 22, 24, 26),
      first: K(d, 300, 270, 240),
      wave: K(d, 10, 14, 15),
      gap: K(d, 110, 95, 95),
    });
    W.recount();
    odTedka(M, W);
    for (const u of W.units)
      if (u.owner === 0 && u.def.worker) {
        const t = W.treesNear(me.x ?? 13.5, me.z ?? 66.5, 12)[u.id % 8];
        if (t) M.order(0, [u.id], { t: 'gather', id: t.id });
      }
    M.goal('drz', 'Udrž základnu, než se setmí', 'Bastion a Kasemata u nájezdu zdrží útok, než dorazí zbytek.');
    M.goal('dve', 'Postav Konvertor u druhého ložiska', 'Leží na sever od nájezdu. Pošli tam Karbid a kousek vojska.');
    M.goal('kol', 'Znič Pluton', 'Impaktory napřed, za nimi Thermity: oheň ruší štíty.');
  },
  deje: {},
  tick(M, W) {
    if (W.over && W.over.team !== W.players[0].team) return M.lose('Základna padla.');
    tempo(W, 1, daystaru(M.diff, W.t));
    // po desáté minutě mu ložiska řídnou, aby se vyrovnaná partie nevlekla donekonečna
    const nepr = W.players[1];
    nepr.ai.waveN = Math.min(nepr.ai.waveN, K(M.diff, 2, 2, 3)); // vlny přestanou růst, jinak by čekal na vojsko, jaké už nepostaví
    nepr.bonus = TEZBA[M.diff] * Math.max(W.t > 1200 ? 0.1 : 0.3, 1 - Math.max(0, W.t - 600) / 480);
    const b = W.builds.find((q) => q.owner === 0 && q.def.hq && !q.dead);
    if (b && W.t > 60 && W.light.at(b.x, b.z) < 0.3 && M.done('drz')) {
      M.zprava('Setmělo se. Štíty Plutonu se teď nenabíjejí.');
      vrak(
        M,
        'civ',
        CIVKY,
        'Leží na jihovýchodě a hlídá ho pár Paragonů. Dojdi tam s vojskem a Karbidem.',
        TRANSPORTER
      );
    }
    if (rozebirej(M, W, 'civ', CIVKY) && M.once('civky'))
      M.zprava('Cívky z vraku udrží plazmu. Ve třetí úrovni z nich bude Tokamak.');
    const druha = W.builds.find(
      (q) => q.owner === 0 && q.def.hq && q.ready && !q.dead && hyp(q.x - DRUHE[0], q.z - DRUHE[1]) < 9
    );
    if (druha && M.done('dve') && !W.players[0].tech.has('dalkomer')) {
      W.finishResearch(W.players[0], 'dalkomer', druha);
      M.zprava('Vrak u ložiska je stroj Plutonu. Z jeho optiky máš Dálkoměr.');
    }
    zbyva(M, W, 'kol', 'Znič Pluton');
    if (W.over && M.goals.every((g) => g.done || g.id === 'drz' || g.id === 'civ')) {
      const ma = !!M.flags.civky;
      odnes(M, W, ma ? ['civky'] : []);
      vyhra(
        M,
        ma
          ? 'Cívky z vraku máš. V příští úrovni z nich postavíš Tokamak.'
          : 'Cívky zůstaly ve vraku transportéru. Příští úroveň začneš bez Tokamaku.'
      );
    }
  },
};
