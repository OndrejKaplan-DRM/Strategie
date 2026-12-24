// ── Epizoda 1, mise 1: Ticho ──
// Žádný úvod a žádný nadpis: tma, šest strojů a vysílačka, na kterou nikdo neodpovídá. Závod se musí rozjet a vydržet, než přijde světlo.
// Název mise se ukáže až na konci. Děj a repliky: docs/EPIZODA_1.md.
import { P, wave, K } from './skript.js';
import { polozNalez, stepNalezy } from './nalezy.js';

const TMA = 360, // s, jak dlouho se drží závod, než přijde světlo
  VLNY = [
    // od začátku dlouhé tmy, počet štírů podle obtížnosti
    [18, 2, 3, 4],
    [105, 3, 4, 6],
    [195, 4, 6, 8],
    [285, 6, 9, 13],
  ],
  ODKUD = [
    [64, 24],
    [66, 40],
    [58, 58],
  ],
  LED = [22.5, 12.5]; // kde vyčnívá z ledu šroub: za druhým ložiskem, stranou od cesty dělníků

const stiri = (M, n, odkud) => wave(M, 1, [['mixopterus', n]], odkud, [15, 50]);

export const E1A = {
  id: 'ticho',
  epizoda: 1,
  f: 'hut',
  name: 'Ticho',
  sub: 'Závod Delta',
  tise: true, // bez nadpisu a bez hudby, název až na konci
  needBase: true,
  cam: [17, 53],
  brief: [],
  marks: [[13.5, 52.5, '#fff', 'ty']],
  goals: ['Oprav Konvertor', 'Zjisti, co chodí kolem závodu', 'Vydrž, než přijde světlo'],
  light: { period: 520, share: 0.42, wave: 1.7, dir: 0.5, phase: 0.36, lock: 0 },
  cap: 80,
  map: {
    id: 'ticho',
    name: 'Závod Delta',
    w: 80,
    h: 68,
    sym: 1,
    seed: 91,
    biome: 'plane',
    ground: 1,
    light: {},
    flora: 300,
    shapes: [
      { k: 'blob', x: 13, z: 52, rx: 20, rz: 17, lv: 2, p: 3.4 },
      {
        k: 'line',
        pts: [
          [34, -4],
          [36, 13],
          [31, 25],
        ],
        w: 4.4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 47, z: 56, rx: 10, rz: 5.5, lv: 0, rot: 0.25, n: 1.8 },
      {
        k: 'line',
        pts: [
          [84, 30],
          [68, 30],
          [58, 25],
        ],
        w: 3,
        lv: 2,
        n: 1.2,
      },
    ],
    ramps: [{ x0: 31, z0: 45.5, x1: 38, z1: 42, w: 8.5, l0: 2, l1: 1 }],
    bases: [
      { x: 13.5, z: 52.5, ang: P * 0.86, start: true, w: 1 },
      { x: 15.5, z: 17.5, ang: -P * 0.7, n: 7, w: 1 },
    ],
    wells: [],
    props: [
      { t: 'skala', x: 45, z: 34, r: 1.5 },
      { t: 'skala', x: 60, z: 14, r: 1.7 },
      { t: 'fulgurit', x: 55, z: 41, r: 1.1 },
    ],
  },
  players: () => [
    { faction: 'hut', color: 0, human: true, name: 'Závod Delta', J: 100, R: 0 },
    { faction: 'priliv', color: 5, name: 'Zvěř', noAI: true },
  ],
  setup(M, W) {
    W.players[0].ban = new Set(['valcovna', 'dok', 'rysovna', 'kasemata']);
    const h = M.bld('pec', 0, 13.5, 52.5);
    h.hp = h.hpMax * 0.3;
    M.hq = h.id;
    M.unit('kovar', 0, 19, 50, 6);
    M.hodiny = { text: 'Bez světla', od: 9 * 60 + 12, k: 85 / 60 }; // minuty; hra běží asi 85krát rychleji než skutečnost
    M.say('-3', 'e1a01', '-5', 'e1a02', 'e1a03', 'e1a04', 'e1a05');
    M.goal('opr', 'Oprav Konvertor', 'Tažením vyber stroje Karbid, pravým tlačítkem klikni na Konvertor.');
  },
  deje: {
    svitani(M) {
      M.say('e1a08', 'e1a09', 'e1a10', 'e1a11', 'e1a12', 'e1a13');
    },
    stopy(M) {
      M.say('e1a14', 'e1a15', 'e1a16');
      M.ping(40, 41);
      M.goal('kov', 'Postav Arzenál', 'Vyber Karbid, B a pak R.');
      M.goal('voj', 'Vyrob 6 Korditů', 'Vyber Arzenál, Q objedná Kordit.');
    },
    dvaStiri(M) {
      M.zvedove = stiri(M, 2, [52, 40]);
    },
    dlouhaTma(M, W) {
      M.say('e1a25', 'e1a26', 'e1a27', 'e1a28');
      M.goal('vydrz', 'Vydrž, než přijde světlo', 'Konvertor musí stát. Jak dlouho ještě, to neví nikdo.');
      M.tma = W.t;
      VLNY.forEach(([s], i) => M.after(s, 'vlna' + i));
      M.after(TMA, 'svetlo');
    },
    vlna0: (M) => stiri(M, K(M.diff, ...VLNY[0].slice(1)), ODKUD[0]),
    vlna1: (M) => stiri(M, K(M.diff, ...VLNY[1].slice(1)), ODKUD[1]),
    vlna2(M) {
      const n = K(M.diff, ...VLNY[2].slice(1));
      stiri(M, Math.ceil(n / 2), ODKUD[0]);
      stiri(M, Math.floor(n / 2), ODKUD[2]);
    },
    vlna3(M) {
      const n = K(M.diff, ...VLNY[3].slice(1));
      for (const o of ODKUD) stiri(M, Math.ceil(n / 3), o);
    },
    /** Hrana světla vyjede ze západního kraje a za necelou minutu přejede celou mapu. */
    svetlo(M, W) {
      const L = W.light;
      Object.assign(L, { lock: null, period: 120, share: 0.97, wave: 2.2 * W.map.w, dx: 1, dz: 0.06 });
      L.phase = ((0 - L.cx) * L.dx) / L.wave - L.t / L.period;
      M.say('e1a29');
      M.look(20, 48, 46);
      M.after(9, 'utek');
      M.after(26, 'konec');
    },
    utek(M, W) {
      const ids = W.units.filter((u) => !u.dead && u.owner === 1).map((u) => u.id);
      M.order(1, ids, { t: 'move', x: W.map.w - 3, z: 36 });
      M.done('vydrz');
      M.hodiny = null;
      M.say('e1a30', 'e1a31');
    },
    konec(M) {
      M.say('-3', 'e1a32', '-4', 'e1a33', 'e1a34');
      M.win();
    },
  },
  tick(M, W) {
    const p = W.players[0],
      h = W.get(M.hq),
      f = M.flags;
    if (!h) return M.lose('Konvertor zamrzl.');
    if (h.hp > h.hpMax * 0.93 && M.done('opr')) {
      M.j0 = p.stat.J;
      M.say('e1a06', 'e1a07');
      M.goal('rud', 'Vytěž 400 iridia', 'Klávesa H vybere Konvertor, Q objedná další Karbid.');
      M.goal('kot', 'Postav Energoblok', 'Vyber Karbid, B a pak W. Klikni na volné místo.');
    }
    if (M.j0 !== undefined && !f.rud) {
      const v = Math.min(400, Math.floor(p.stat.J - M.j0));
      M.text('rud', `Vytěž 400 iridia (${v}/400)`);
      if (v >= 400) {
        f.rud = true;
        M.done('rud');
      }
    }
    if (M.has(0, 'kotelna')) M.done('kot');
    if (f.rud && M.has(0, 'kotelna') && M.once('zavod')) {
      M.after(5, 'svitani');
      M.after(38, 'stopy');
    }
    if (M.has(0, 'kovarna')) M.done('kov');
    if (M.goals.some((g) => g.id === 'voj' && !g.done)) {
      const n = p.count.nytar || 0;
      M.text('voj', `Vyrob 6 Korditů (${Math.min(6, n)}/6)`);
      if (n >= 6) M.done('voj');
      if (n >= 4 && M.once('zvedove')) M.after(12, 'dvaStiri');
    }
    if (M.zvedove && !M.alive(M.zvedove).length && M.once('poStirech')) {
      M.say('e1a17', 'e1a18', 'e1a19', 'e1a20');
      M.after(K(M.diff, 75, 60, 45), 'dlouhaTma');
    }
    // nález v ledu za druhým ložiskem: nepovinný a nikdo na něj předem neupozorní
    if (!M.nalezy) polozNalez(M, 'sroub', ...LED);
    if (M.nalezy[0].stav === 'lezi' && M.near(...LED, 9, (u) => u.owner === 0).length && M.once('led')) {
      M.say('e1a21');
      M.ping(...LED);
      M.goal('nal', 'Nepovinné: dones věc z ledu do závodu', 'Pošli k ní kterýkoli stroj, sám ji zvedne.');
    }
    for (const u of stepNalezy(M, W))
      if (u.co === 'doma') {
        M.done('nal');
        M.ui('nalez', u.n.druh);
        M.say('e1a22', 'e1a23', 'e1a24');
      }
  },
};
