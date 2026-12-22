// ── 2. Čtyři světla ──
import { P, wave, K } from './skript.js';

export const M2 = {
  id: 'svetla',
  marks: [
    [12.5, 69.5, '#fff', 'ty'],
    [44.5, 68.5, '#ffd27a', '1'],
    [48, 46.5, '#ffd27a', '2'],
    [22, 27, '#ffd27a', '3'],
    [72, 47, '#ffd27a', '4'],
  ],
  f: 'priliv',
  name: 'Čtyři světla',
  sub: 'Benthos, útok ve tmě proti času',
  needBase: true,
  cam: [17, 71],
  brief: [
    'Zrcadla se zastavila a nad Ossariem je noc bez konce. Pro Benthos dobrá zpráva, kdyby Pluton v údolí nerozsvítil čtyři Daystary.',
    'Až se světlo pohne, přijde den a kolonie se další noci nedočká. Daystary musí zhasnout dřív.',
  ],
  goals: ['Zhasni čtyři Daystary dřív, než se rozední', 'Neztrať Acroporu'],
  light: { period: 700, share: 0.5, wave: 2.6, dir: -0.5, phase: 0, lock: 0 },
  cap: 100,
  map: {
    id: 'svetla',
    name: 'Čtyři světla',
    w: 92,
    h: 84,
    sym: 1,
    seed: 44,
    biome: 'kost',
    ground: 1,
    light: {},
    flora: 2300,
    shapes: [
      { k: 'blob', x: 13, z: 68, rx: 18, rz: 16, lv: 2, p: 3.2 },
      {
        k: 'line',
        pts: [
          [-4, 40],
          [14, 42],
          [24, 36],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 48, z: 47, rx: 8, rz: 6, lv: 2, rot: 0.4, n: 1.4 },
      {
        k: 'line',
        pts: [
          [58, 88],
          [60, 70],
          [70, 62],
        ],
        w: 4.4,
        lv: 2,
        n: 1.6,
      },
      {
        k: 'line',
        pts: [
          [40, -4],
          [42, 14],
          [36, 22],
        ],
        w: 4,
        lv: 2,
        n: 1.4,
      },
      { k: 'blob', x: 76, z: 16, rx: 18, rz: 14, lv: 2, p: 3.2 },
      { k: 'blob', x: 32, z: 60, rx: 5, rz: 3.4, lv: 0, rot: 0.6 },
    ],
    ramps: [
      { x0: 29.5, z0: 66, x1: 36.5, z1: 67.5, w: 8.5, l0: 2, l1: 1 },
      { x0: 62, z0: 24.5, x1: 56, z1: 28, w: 8.5, l0: 2, l1: 1 },
      { x0: 46, z0: 52, x1: 44, z1: 57.5, w: 7, l0: 2, l1: 1 },
    ],
    bases: [
      { x: 12.5, z: 69.5, ang: P * 0.75, start: true },
      { x: 78.5, z: 13.5, ang: -P * 0.25, n: 8, w: 1 },
      { x: 12.5, z: 26.5, ang: P, n: 7, w: 1 },
      { x: 76.5, z: 74.5, ang: P * 0.25, n: 7, w: 1 },
    ],
    wells: [],
    mista: [
      { x: 23, z: 16, k: 'hnizdo' },
      { x: 67, z: 19, k: 'sklad' },
    ],
    props: [
      { t: 'zebro', x: 30, z: 46, r: 0.9, s: 1.5 },
      { t: 'zebro', x: 35, z: 43, r: 0.9, s: 1.3, rot: 0.3 },
      { t: 'zebro', x: 66, z: 46, r: 0.9, s: 1.5, rot: 0.6 },
      { t: 'kost', x: 54, z: 60, r: 1.4, rot: 2 },
    ],
  },
  players: (d) => [
    { faction: 'priliv', color: 1, human: true, name: 'Benthos', J: 260, R: 60 },
    { faction: 'chor', color: 4, name: 'Pluton', noAI: true },
  ],
  setup(M, W) {
    M.hq = M.bld('utes', 0, 12.5, 69.5).id;
    M.bld('polyp', 0, 19.5, 64.5);
    M.bld('lihen', 0, 21, 72);
    M.unit('poustevnik', 0, 16, 66, 8);
    M.unit('hejno', 0, 25, 66, 6);
    M.unit('jezovka', 0, 23, 63, 3);
    for (const u of W.units)
      if (u.def.worker) {
        const t = W.treesNear(12.5, 69.5, 12);
        u.order = { t: 'gather', res: t[u.id % t.length].id };
      }
    const at = [
        [44.5, 68.5],
        [48, 46.5],
        [22, 27],
        [72, 47],
      ],
      g = [
        [
          ['tenor', 2],
          ['sopran', 1],
        ],
        [
          ['tenor', 2],
          ['sopran', 3],
        ],
        [
          ['tenor', 4],
          ['sopran', 3],
          ['fuga', 2],
        ],
        [
          ['tenor', 5],
          ['sopran', 4],
          ['kanon', 2],
        ],
      ];
    M.L = at.map(([x, z], i) => {
      const b = M.bld('majak', 1, x, z);
      if (i > 0) M.bld('cocka', 1, x + (i === 2 ? 4 : -4), z + 2);
      const k = K(M.diff, 0.7, 1, 1.25);
      g[i].forEach(([t, n]) => M.unit(t, 1, x + 2, z + 2.6, Math.max(1, Math.round(n * k)), { t: 'hold' }));
      return b.id;
    });
    M.at = at;
    M.bld('klenba', 1, 78.5, 13.5);
    M.bld('majak', 1, 71, 18);
    M.bld('zkusebna', 1, 70, 11);
    M.bld('cocka', 1, 66, 20);
    M.unit('stripek', 1, 80, 15, 5);
    M.day = K(M.diff, 960, 840, 720);
    M.clock = { name: 'Do rozednění', end: M.day };
    M.say('m2a', 'm2b');
    M.goal('maj', 'Zhasni 4 Daystary (0/4)');
    M.goal('uts', 'Ochraň Acroporu');
    M.after(34, 'ukaz');
    M.after(75, 'rada');
    M.every(K(M.diff, 130, 100, 78), 'vlna', 150);
  },
  deje: {
    ukaz(M) {
      M.say('m2c');
      M.ping(...M.at[0]);
    },
    rada: (M) => M.say('m2d'),
    vlna(M, W, n) {
      const t = [
        ['tenor', 1 + Math.floor(n * K(M.diff, 0.4, 0.6, 0.75))],
        ['sopran', Math.floor(n * K(M.diff, 0.4, 0.6, 0.7))],
        ['fuga', n > 3 ? Math.floor(n / 3) : 0],
        ['kanon', n > 5 ? 1 : 0],
      ].map(([a, b]) => [a, Math.min(6, b)]);
      wave(M, 1, t, [62, 25], [16, 66]);
    },
  },
  tick(M, W) {
    if (!W.get(M.hq)) return M.lose('Acropora se rozpadla.');
    const l = M.alive(M.L),
      z = 4 - l.length;
    M.text('maj', `Zhasni 4 Daystary (${z}/4)`);
    if (z >= 1 && M.once('a')) M.say('m2e', 'm2f');
    if (z >= 2 && M.once('b')) M.say('m2g');
    if (z >= 3 && M.once('c')) {
      M.say('m2h', 'm2i');
    }
    if (z === 4 && M.once('k')) {
      M.done('maj');
      M.done('uts');
      M.clock = null;
      M.say('m2j');
      M.win();
    }
    if (W.t > M.day - 60 && l.length && M.once('sv')) {
      W.light.lock = null;
      W.light.phase = 0.96 - W.light.t / W.light.period;
    }
    if (W.t > M.day && l.length) M.lose('Rozednilo se dřív, než Daystary zhasly.');
  },
};
