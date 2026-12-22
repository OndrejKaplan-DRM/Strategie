// ── 3. Rezonance ──
import { hyp } from '../../core/math.js';
import { wave, K } from './skript.js';

export const M3 = {
  id: 'ladicky',
  marks: [
    [13, 30, '#fff', 'ty'],
    [44.5, 27.5, '#ffc2e2', '1'],
    [82.5, 24.5, '#ffc2e2', '2'],
    [121.5, 31.5, '#ffc2e2', '3'],
  ],
  f: 'chor',
  name: 'Rezonance',
  sub: 'Pluton, pochod bez základny',
  noBase: true,
  cam: [14, 33],
  brief: [
    'Seven, sedmá mysl vrtné posádky, zná tři rezonanční klíče a má před sebou celé Solné zrcadlo. Stojí na něm tři monolity, staré jako zrcadla na oběžné dráze.',
    'Pás světla se sune na východ a s ním jediné místo, kde štíty vydrží. Žádná základna, žádné posily na zavolání. Jen pochod.',
  ],
  goals: ['Doveď Seven ke třem monolitům', 'Seven nesmí padnout', 'Drž se v pásu světla'],
  light: { period: 780, share: 0.2, wave: 1.25, dir: 0, phase: 0.795 },
  map: {
    id: 'ladicky',
    name: 'Rezonance',
    w: 136,
    h: 58,
    sym: 1,
    seed: 63,
    biome: 'sul',
    ground: 1,
    light: {},
    flora: 2600,
    shapes: [
      {
        k: 'line',
        pts: [
          [-4, 8],
          [30, 9],
          [44, 14],
        ],
        w: 6,
        lv: 2,
        n: 2,
      },
      {
        k: 'line',
        pts: [
          [-4, 53],
          [24, 51],
          [40, 54],
        ],
        w: 5,
        lv: 2,
        n: 2,
      },
      { k: 'blob', x: 56, z: 45, rx: 11, rz: 6, lv: 0, rot: 0.2, n: 2 },
      {
        k: 'line',
        pts: [
          [62, -4],
          [64, 12],
          [70, 19],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 88, z: 40, rx: 7, rz: 5, lv: 2, rot: 0.5, n: 1.6 },
      {
        k: 'line',
        pts: [
          [96, -4],
          [98, 10],
          [106, 14],
        ],
        w: 5,
        lv: 2,
        n: 1.6,
      },
      {
        k: 'line',
        pts: [
          [108, 62],
          [112, 48],
          [122, 44],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
    ],
    ramps: [],
    bases: [],
    wells: [],
    mista: [{ x: 83, z: 12, k: 'zrcadlo' }],
    props: [
      { t: 'fulgurit', x: 24, z: 22, r: 1.1 },
      { t: 'skala', x: 42, z: 38, r: 1.5 },
      { t: 'fulgurit', x: 74, z: 32, r: 1.2 },
      { t: 'kost', x: 100, z: 28, r: 1.4, rot: 1 },
      { t: 'fulgurit', x: 116, z: 24, r: 1.2 },
    ],
  },
  players: (d) => [
    { faction: 'chor', color: 4, human: true, name: 'Skupina Seven' },
    { faction: 'priliv', color: 3, name: 'Legio Vagans', noAI: true },
    { faction: 'hut', color: 5, name: 'Vossova garda', noAI: true },
  ],
  setup(M, W) {
    const d = M.diff;
    for (const p of W.players) p.cap = 999;
    const u = W.get(M.unit('kantor', 0, 13, 30)[0]);
    M.ut = u.id;
    u.hero = true;
    u.title = 'Seven';
    u.hpMax = u.hp = K(d, 260, 200, 150);
    u.leskMax = u.lesk = K(d, 240, 190, 150);
    u.en = u.enMax = 200;
    M.unit('tenor', 0, 17, 29, K(d, 6, 5, 4));
    M.unit('sopran', 0, 12, 27, K(d, 5, 4, 4));
    M.unit('fuga', 0, 13, 34, 2);
    M.unit('kanon', 0, 9, 30, K(d, 2, 1, 1));
    W.players[0].tech.add('tah');
    M.K = [
      [44.5, 27.5],
      [82.5, 24.5],
      [121.5, 31.5],
    ];
    M.F = M.K.map(([x, z]) => {
      const b = M.bld('ladicka', 0, x, z);
      b.inv = true;
      return b.id;
    });
    M.n = 0;
    M.tune = 0;
    const g = (l, x, z, o = 1) =>
      l.map(([t, n]) => M.unit(t, o, x, z, Math.max(1, Math.round(n * K(d, 0.7, 1, 1.35))), { t: 'hold' }));
    g([['hejno', 4]], 31, 32);
    g(
      [
        ['hejno', 4],
        ['jezovka', 3],
      ],
      45,
      32
    );
    g(
      [
        ['zelva', 1],
        ['jezovka', 4],
      ],
      62,
      28
    );
    g(
      [
        ['pistolnice', 2],
        ['hejno', 5],
      ],
      70,
      26
    );
    M.bld('baterie', 2, 84, 31);
    M.bld('baterie', 2, 87, 20);
    g(
      [
        ['nytar', 6],
        ['topic', 2],
      ],
      85,
      26,
      2
    );
    g(
      [
        ['nytar', 5],
        ['beran', 1],
      ],
      99,
      30,
      2
    );
    g(
      [
        ['houfnice', 2],
        ['nytar', 5],
      ],
      108,
      26,
      2
    );
    M.bld('baterie', 2, 116, 34);
    M.bld('baterie', 2, 118, 27);
    g(
      [
        ['nytar', 7],
        ['topic', 3],
        ['beran', 2],
        ['houfnice', 1],
      ],
      119,
      32,
      2
    );
    M.say('m3a', 'm3b');
    M.goal('lad', 'Aktivuj tři monolity (0/3)');
    M.goal('ut', 'Seven musí přežít');
    M.goal('sv', 'Zůstaň v pásu světla');
    M.ping(44, 27);
    let n = 0;
    M.every(
      K(d, 34, 26, 20),
      () => {
        n++;
        const l = W.units.filter((q) => q.owner === 0 && !q.dead);
        if (!l.length) return;
        const L = l.filter((q) => W.light.at(q.x, q.z) < 0.35);
        const t = L.length > 1 ? L[0] : null;
        if (!t && n % 3) return;
        const c = t || W.get(M.ut) || l[0],
          x = Math.max(4, c.x - (t ? 13 : 17)),
          z = Math.max(16, Math.min(44, c.z + W.rand() * 16 - 8));
        wave(
          M,
          1,
          [
            ['hejno', Math.min(8, 2 + Math.round(n * 0.3))],
            ['jezovka', t ? 2 : 0],
            ['manta', n > 12 && t ? 2 : 0],
          ],
          [x, z],
          [c.x, c.z]
        );
      },
      60
    );
  },
  tick(M, W) {
    const u = W.get(M.ut);
    if (!u) return M.lose('Spojení se Seven se přerušilo a monolity utichly.');
    const [x, z] = M.K[Math.min(2, M.n)],
      dt = 0.25;
    M.spots = M.n < 3 ? [{ x, z, r: 4.2 }] : [];
    if (M.n < 3 && hyp(u.x - x, u.z - z) < 4.4) {
      if (M.n === 0 && M.once('p')) M.say('m3c');
      const foe = M.near(x, z, 6.5, (q) => q.owner !== 0).length;
      if (!foe) M.tune += dt;
      M.text(
        'lad',
        foe
          ? `Vyčisti okolí monolitu (${M.n}/3)`
          : `Monolit se ladí: ${Math.min(15, Math.floor(M.tune))}/15 s (${M.n}/3)`
      );
      W.get(M.F[M.n]).work = W.t;
      if (M.tune >= 15) {
        M.n++;
        M.tune = 0;
        M.text('lad', `Aktivuj tři monolity (${M.n}/3)`);
        W.emit({ e: 'cast', a: 'souzvuk', x, z, ux: x, uz: z, id: u.id });
        for (const q of W.units)
          if (q.owner === 0 && !q.dead && hyp(q.x - x, q.z - z) < 14) {
            q.lesk = q.leskMax;
            q.hp = Math.min(q.hpMax, q.hp + 40);
          }
        if (M.n === 1) {
          M.say('m3d', 'm3e', 'm3f');
          M.unit('sopran', 0, x - 5, z, 2);
          M.unit('tenor', 0, x - 5, z + 2, 2);
          M.unit('fuga', 0, x - 6, z - 2, 1);
          M.ping(...M.K[1]);
        }
        if (M.n === 2) {
          M.say('m3g', 'm3h');
          M.unit('tenor', 0, x - 5, z, 3);
          M.unit('kanon', 0, x - 6, z + 2, 1);
          M.unit('flazolet', 0, x - 5, z - 3, 3);
          M.unit('sopran', 0, x - 6, z - 1, 2);
          M.ping(...M.K[2]);
        }
        if (M.n === 3) {
          M.done('lad');
          M.done('ut');
          M.done('sv');
          M.say('m3i');
          M.win();
        }
      }
    } else if (M.tune > 0) {
      M.tune = Math.max(0, M.tune - dt * 0.5);
      M.text('lad', `Vrať se k monolitu (${M.n}/3)`);
    } else M.text('lad', `Aktivuj tři monolity (${M.n}/3)`);
  },
};
