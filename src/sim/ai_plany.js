// Soupeř: úrovně obtížnosti, stavební plány a pořadí výzkumu pro každý národ. Jen data; složení vojska je v src/data/souhra.js.
export const DIFFS = [
  {
    id: 0,
    name: 'Rekrut',
    text: 'Klidný soupeř na seznámení. Staví pomalu a posílá malé vlny.',
    every: 60,
    workers: 15,
    bases: 1,
    micro: 0,
    first: 330,
    wave: 8,
    gap: 140,
    lab: 0,
    bonus: 1,
    prod: 0.55,
  },
  {
    id: 1,
    name: 'Důstojník',
    text: 'Rozumný soupeř. Rozšiřuje se, vylepšuje a útočí ve vlnách.',
    every: 24,
    workers: 28, // od 2.4 nakupuje chytřeji; menší hospodářství drží stejně velké vlny jako dřív (Ondřej: náročnost nechat)
    bases: 2,
    micro: 1,
    first: 270,
    wave: 16,
    lab: 5,
    bonus: 1,
    prod: 0.75,
  },
  {
    id: 2,
    name: 'Velitel',
    text: 'Plné hospodářství, přepady a načasování podle světla.',
    every: 10,
    workers: 46,
    bases: 4,
    micro: 2,
    first: 200,
    wave: 22,
    lab: 14,
    vycka: 1,
    technika: 12,
    bonus: 1,
    prod: 1,
  },
  {
    id: 3,
    name: 'Stratég',
    text: 'Jako Velitel, ale zkoumá ve dvou laboratořích naráz a těží o 15 % víc. Těžba navíc je přiznaná nefér výhoda.',
    every: 6,
    workers: 50,
    bases: 5,
    micro: 2,
    first: 180,
    wave: 24,
    lab: 14,
    vycka: 1,
    technika: 12,
    druhaLab: 46, // od jakého zázemí staví druhou laboratoř
    bonus: 1.15, // dřív 1,3: teď umí suroviny využít a s třiceti procenty porazil Velitele 21 : 0, obvykle v desáté minutě
    prod: 1,
  },
];
// Stavební plány: [druh stavby, kolik jich má být, od jakého využitého zázemí]. Pro všechny národy stejné: rozdíl mezi nimi má dělat
// národ, ne to, že jeden plán zakládá třetí základnu o minutu dřív (to kdysi rozhodovalo celé partie). „vyrobna“ = tolik výroben celkem;
// která přibude, to vyplyne z vojska, které chce stavět (ai_vyroba.js, chybiVyrobna).
const PLAN = {
  vyrovnany: [
    ['supply', 1, 9],
    ['basic', 1, 11],
    ['well', 1, 13],
    ['hq', 2, 19],
    ['basic', 2, 21],
    ['well', 2, 26],
    ['lab', 1, 27],
    ['tech', 1, 28],
    ['well', 3, 34],
    ['vyrobna', 4, 44],
    ['vyrobna', 5, 48],
    ['hq', 3, 54],
    ['air', 1, 62],
    ['well', 5, 66],
    ['vyrobna', 7, 74],
    ['vyrobna', 8, 82],
    ['hq', 4, 88],
  ],
  spech: [
    ['supply', 1, 9],
    ['basic', 1, 10],
    ['basic', 2, 12],
    ['well', 1, 16],
    ['basic', 3, 20],
    ['tech', 1, 26],
    ['well', 2, 28],
    ['hq', 2, 30],
    ['lab', 1, 34],
    ['well', 3, 42],
    ['vyrobna', 5, 44],
    ['hq', 3, 56],
    ['air', 1, 66],
    ['vyrobna', 7, 76],
    ['vyrobna', 8, 84],
  ],
  hospodar: [
    ['supply', 1, 9],
    ['hq', 2, 15],
    ['basic', 1, 16],
    ['well', 1, 19],
    ['basic', 2, 24],
    ['well', 2, 27],
    ['tech', 1, 30],
    ['lab', 1, 32],
    ['well', 3, 36],
    ['hq', 3, 42],
    ['vyrobna', 4, 44],
    ['vyrobna', 6, 54],
    ['air', 1, 62],
    ['well', 5, 64],
    ['vyrobna', 8, 74],
    ['hq', 4, 80],
    ['vyrobna', 9, 84],
  ],
};
/** S kolika výzkumy vyráží Velitel a Stratég poprvé (kromě rychlého útoku). Molot nečeká: Kordity jsou nejsilnější hned na začátku. */
export const VYCKA = { hut: 0, priliv: 2, chor: 2 };
// technika: o kolik zázemí později staví halu pro těžké stroje. Laboratoř, hala a první dva výzkumy stojí dohromady 825 surovin a kdo je
// platí naráz, má v šesté minutě o třetinu menší vojsko než ten, kdo staví jen základní stroje (měřeno 25. 12. 2026: 44 : 28 proti dřívějšku).
/** Plán národa: druhy staveb přeložené na jeho vlastní, na nejvyšší obtížnosti s druhou laboratoří. */
export const plan = (F, styl, D = {}) =>
  [...PLAN[styl], ...(D.druhaLab ? [['lab', 2, D.druhaLab]] : [])]
    .map(([co, n, od]) => [co, n, co === 'tech' && styl !== 'spech' ? od + (D.technika || 0) : od])
    .sort((a, b) => a[2] - b[2])
    .map(([co, n, od]) => [F[co] || co, n, od]);
export const LAB = {
  hut: ['utok1', 'trist', 'hlaven', 'utok2', 'odpich', 'dalkomer', 'pancir1', 'pancir2', 'serie', 'dilna', 'pist'],
  priliv: ['utok1', 'enzym', 'pancir1', 'jed', 'utok2', 'anaer', 'hlas', 'pancir2', 'solna', 'proud', 'cara'],
  chor: ['utok1', 'lesk1', 'kvinta', 'vrt', 'utok2', 'ringwood', 'partitura', 'lesk2', 'tah', 'imploze', 'seismo'],
};
