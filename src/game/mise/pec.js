// ── 1. Studený start ──
import { P, wave, K } from './skript.js';

export const M1 = {
  id: 'pec',
  marks: [
    [13.5, 52.5, '#fff', 'ty'],
    [66.5, 13.5, '#ff7a5c', '!'],
  ],
  f: 'hut',
  name: 'Studený start',
  sub: 'Molot, výuka ovládání a stavění',
  needBase: true,
  cam: [17, 55],
  brief: [
    'Pás světla se opozdil. Závodu Delta kvůli tomu chladne Konvertor a senzory na východě hlásí u země pohyb, který tam nemá co dělat.',
    'Velitelka Halden tě provede základy: těžbou, stavěním, obranou i prvním útokem.',
  ],
  goals: ['Oprav Konvertor a rozjeď základnu', 'Ubraň se nočním nájezdům', 'Znič kolonii na severovýchodě'],
  light: { period: 520, share: 0.42, wave: 1.7, dir: 0.5, phase: 0.36 },
  cap: 80,
  map: {
    id: 'pec',
    name: 'Studený start',
    w: 80,
    h: 68,
    sym: 1,
    seed: 91,
    biome: 'plane',
    ground: 1,
    light: {},
    flora: 1900,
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
      { x: 66.5, z: 13.5, ang: -P * 0.28, n: 7, w: 1 },
      { x: 15.5, z: 17.5, ang: -P * 0.7, n: 7, w: 1 },
    ],
    wells: [],
    mista: [{ x: 17, z: 30, k: 'sklad' }],
    props: [
      { t: 'skala', x: 45, z: 34, r: 1.5 },
      { t: 'kost', x: 24, z: 29, r: 1.3, rot: 1 },
      { t: 'fulgurit', x: 55, z: 41, r: 1.1 },
    ],
  },
  players: (d) => [
    { faction: 'hut', color: 0, human: true, name: 'Závod Delta', J: 150, R: 0 },
    { faction: 'priliv', color: 1, name: 'Legio Vagans', noAI: true },
  ],
  setup(M, W) {
    const p = W.players[0];
    p.ban = new Set(['valcovna', 'dok', 'rysovna']);
    const h = M.bld('pec', 0, 13.5, 52.5);
    h.hp = h.hpMax * 0.34;
    M.hq = h.id;
    M.unit('kovar', 0, 19, 50, 4);
    M.unit('nytar', 0, 22, 47, 4);
    const E = [
      M.bld('utes', 1, 66.5, 13.5),
      M.bld('polyp', 1, 61.5, 19.5),
      M.bld('lihen', 1, 58, 11),
      M.bld('sasanka', 1, 57, 18),
    ];
    M.E = E.map((b) => b.id);
    M.unit('hejno', 1, 60, 16, K(M.diff, 3, 5, 7));
    M.unit('jezovka', 1, 63, 18, K(M.diff, 1, 2, 4));
    M.say('m1a');
    M.goal('opr', 'Oprav Konvertor', 'Tažením vyber stroje Karbid, pravým tlačítkem klikni na Konvertor.');
  },
  deje: {
    prvniNajezd(M, W) {
      M.say('m1d');
      M.ping(37, 43);
      wave(M, 1, [['hejno', K(M.diff, 3, 4, 4)]], [52, 30], [18, 49]);
      M.goal('obr', 'Ubraň základnu');
      M.t1 = W.t;
    },
    nocniNajezd(M, W, n) {
      if (W.light.at(18, 48) > 0.5) return;
      wave(
        M,
        1,
        [
          ['hejno', Math.min(9, 2 + Math.round(n * K(M.diff, 0.6, 1, 1.35)))],
          ['jezovka', n > 1 ? Math.min(5, Math.round(n * K(M.diff, 0.4, 0.7, 1))) : 0],
        ],
        [52, 28],
        [18, 49]
      );
    },
  },
  tick(M, W) {
    const p = W.players[0],
      h = W.get(M.hq);
    if (!h) return M.lose('Konvertor je zničený.');
    const f = M.flags;
    if (h.hp > h.hpMax * 0.93 && M.done('opr')) {
      M.say('m1b');
      M.goal('lid', 'Měj 8 Karbidů', 'Klávesa H vybere Konvertor, Q objedná Karbid.');
    }
    const k = p.count.kovar || 0;
    if (f.lid === undefined && M.goals.some((g) => g.id === 'lid' && !g.done)) {
      M.text('lid', `Měj 8 Karbidů (${Math.min(8, k)}/8)`);
      if (k >= 8 && M.done('lid')) {
        M.say('m1c');
        M.goal('kot', 'Postav Energoblok', 'Vyber Karbid, B a pak W. Klikni na volné místo.');
        M.goal('kov', 'Postav Arzenál', 'Vyber Karbid, B a pak R.');
      }
    }
    if (M.has(0, 'kotelna')) M.done('kot');
    if (M.has(0, 'kovarna')) M.done('kov');
    if (M.goals.some((g) => g.id === 'kov') && !f.prvni) {
      const c = W.builds.some((b) => b.owner === 0 && b.type === 'kovarna');
      if ((c || W.t > 260) && M.once('prvni')) M.after(16, 'prvniNajezd');
    }
    if (M.t1 && W.t > M.t1 + 12 && !f.obr && !M.near(20, 48, 22, (u) => u.owner === 1).length && M.once('obr')) {
      M.done('obr');
      M.say('m1e', 'm1f');
      M.goal(
        'jim',
        'Postav Kondenzátor na heliovém průduchu',
        'B a pak E, potom klikni na fialově svítící průduch u krystalů.'
      );
      M.goal(
        'voj',
        'Shromáždi 10 Korditů a 2 Thermity',
        'Vyber Arzenál, Q a W. Pravým tlačítkem jim urči místo srazu.'
      );
      M.every(K(M.diff, 105, 85, 72), 'nocniNajezd');
    }
    if (M.has(0, 'jimka')) M.done('jim');
    if (M.goals.some((g) => g.id === 'voj' && !g.done)) {
      const a = p.count.nytar || 0,
        b = p.count.topic || 0;
      M.text('voj', `Shromáždi 10 Korditů a 2 Thermity (${Math.min(10, a)}/10, ${Math.min(2, b)}/2)`);
      if (a >= 10 && b >= 2) M.done('voj');
    }
    if (
      ((f.obr && M.goals.find((g) => g.id === 'voj')?.done && W.light.at(20, 46) > 0.4) || (W.t > 640 && f.obr)) &&
      M.once('den')
    ) {
      M.done('voj');
      M.say('m1h');
      M.ping(62, 15);
      M.goal('utes', 'Znič kolonii na severovýchodě', 'F2 vybere vojsko, A a klik na cíl je útok s postupem.');
    }
    if (f.obr && M.goals.find((g) => g.id === 'voj')?.done && !f.den && M.once('cek')) M.say('m1g');
    const l = M.alive(M.E);
    if (f.den) M.text('utes', `Znič kolonii na severovýchodě (zbývá ${l.length})`);
    if (!l.length && M.once('konec')) {
      M.goal('utes', 'Znič kolonii na severovýchodě');
      M.done('utes');
      M.say('m1i');
      M.win();
    }
  },
};
