// Druhy vlastní hry: kdo a kdy vyhrává. Pustí partie počítačů a ověří výsledek podle pravidel každého druhu.
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { poradi } from '../src/sim/druhy.js';

let chyb = 0,
  n = 0;
const ok = (v, t) => {
  n++;
  if (!v) {
    chyb++;
    console.log('CHYBA', t);
  }
};
function svet(map, hraci, opt) {
  const W = new World(
    buildMap(structuredClone(MAPS[map])),
    hraci.map(([faction, team], start) => ({ faction, team, start, J: opt.J, R: opt.R })),
    { seed: 6, ...opt }
  );
  W.ai = W.players.map((p) => new AI(W, p, 2));
  return W;
}
const hraj = (W, do_) => {
  while (!W.over && W.t < do_) {
    W.step();
    W.events.length = 0;
  }
  return W;
};

// závod o rudu: konec přesně ve chvíli, kdy první tým dosáhne cíle, a vyhrává on
{
  const W = svet(
    'hraz',
    [
      ['hut', 1],
      ['chor', 2],
    ],
    { druh: 'ruda', cil: 1500 }
  );
  let pred = 0;
  while (!W.over && W.t < 600) {
    pred = poradi(W)[0].skore;
    W.step();
    W.events.length = 0;
  }
  const l = poradi(W);
  ok(
    W.over && l[0].skore >= 1500 && W.over.team === l[0].team,
    `závod o rudu: vítěz ${W.over?.team}, skóre ${l.map((q) => q.skore)}`
  );
  ok(pred < 1700, 'závod o rudu končí hned po dosažení cíle');
}
// soupeř se druhu hry přizpůsobí: v závodě o rudu hospodaří, v jatkách s vojskem neotálí a prohrávající vyrazí dřív
{
  const kdo = [
      ['hut', 1],
      ['priliv', 2],
      ['chor', 3],
      ['hut', 4],
    ],
    R = svet('kotel', kdo, { druh: 'ruda', cil: 8000 }),
    J = svet('kotel', kdo, { druh: 'jatka', cil: 20 });
  ok(
    R.ai.every((a) => a.style === 'hospodar'),
    'v závodě o rudu všichni hospodaří'
  );
  ok(!J.ai.some((a) => a.style === 'hospodar'), 'v jatkách nikdo nehospodaří');
  J.players[0].stat.killVal = 3000;
  ok(J.ai[0].naskok() === 1 && J.ai[1].naskok() === -1, 'soupeř ví, kdo vede');
  ok(svet('kotel', kdo, {}).ai[0].naskok() === 0, 'v běžné bitvě skóre nerozhoduje');
}
// jatka: konec po uplynutí času, vyhrává vyšší cena zničeného; bez ztrát se hraje dál
{
  const W = svet(
    'zebra',
    [
      ['priliv', 1],
      ['hut', 2],
    ],
    { druh: 'jatka', cil: 6, J: 600, R: 200 }
  );
  hraj(W, 359);
  ok(!W.over, 'jatka před koncem času neskončí');
  hraj(W, 900);
  const l = poradi(W);
  ok(
    W.over && l[0].skore > l[1].skore && W.over.team === l[0].team,
    `jatka: vítěz ${W.over?.team}, skóre ${l.map((q) => q.skore)}`
  );
}
// náhlá smrt: pád poslední hlavní stavby vyřadí hráče i s vojskem, spojenec hraje dál
{
  const W = svet(
    'kotel',
    [
      ['hut', 1],
      ['priliv', 1],
      ['chor', 2],
      ['hut', 2],
    ],
    { druh: 'srdce' }
  );
  hraj(W, 60);
  const padni = (i) => {
    for (const b of W.builds) if (b.owner === i && b.def.hq) W.kill(b, null);
  };
  padni(2);
  hraj(W, W.t + 2);
  ok(!W.players[2].alive && !W.over, 'náhlá smrt vyřadí hráče, tým hraje dál');
  ok(!W.units.some((u) => u.owner === 2 && !u.dead), 'vyřazenému nezůstane vojsko');
  padni(3);
  hraj(W, W.t + 2);
  ok(W.over?.team === 1, 'po pádu druhého vyhrává tým 1');
}
// týmy: počítače si nepomáhají ničit spojence a partie dva na dva má vítězný tým
{
  const W = svet(
    'kotel',
    [
      ['hut', 1],
      ['priliv', 2],
      ['chor', 1],
      ['priliv', 2],
    ],
    { J: 2500, R: 1000, cap: 60 }
  );
  let bratr = 0;
  while (!W.over && W.t < 420) {
    W.step();
    for (const e of W.events)
      if (e.e === 'atk') {
        const a = W.get(e.id),
          t = W.get(e.tid);
        if (a && t && W.ally(a.owner, t.owner)) bratr++;
      }
    W.events.length = 0;
  }
  ok(!bratr, `spojenci po sobě nestřílejí (${bratr})`);
  ok(W.players.reduce((s, p) => s + p.stat.killed, 0) > 5, 'týmy spolu bojují');
  ok(
    W.players.every((p) => p.supUsed <= 60),
    'strop vojska platí'
  );
}
// ložiska a známý terén
{
  const A = svet(
      'hraz',
      [
        ['hut', 1],
        ['chor', 2],
      ],
      {}
    ),
    B = svet(
      'hraz',
      [
        ['hut', 1],
        ['chor', 2],
      ],
      { loziska: 3, mlha: 'teren' }
    ),
    ruda = (W) => W.trees.reduce((s, t) => s + t.amt, 0);
  ok(Math.abs(ruda(B) / ruda(A) - 3) < 0.01, 'trojnásobná ložiska');
  ok(B.fog.exp[1].every((v) => v === 1) && !A.fog.exp[1].every((v) => v === 1), 'známý terén');
}
console.log(`druhy hry: ${n - chyb} v pořádku, ${chyb} chyb`);
process.exit(chyb ? 1 : 0);
