// Zvěř: volně žijící tvorové podle biomu. Povaha, čísla, texty a čím který národ dráždí jejich smysly. Chování je v sim/zver.js.
// Pravidla jsou stejná jako u jednotek (units.js), navíc: zver = povaha, dar = iridium ze žaludku pro toho, kdo zvíře skolí.
const zaklad = { f: 'priliv', neutral: true, cost: [0, 0], time: 1, sup: 0, armor: 0 };
export const ZVIRATA = {
  ligia: {
    ...zaklad,
    zver: 'placha',
    name: 'Ligia',
    kod: 'stejnonožec',
    role: 'Plaché zvíře',
    hp: 22,
    speed: 4.6,
    r: 0.3,
    sight: 5,
    h: 0.4,
    dar: 6,
    tags: ['lehky', 'tvor'],
    desc: 'Žije v houfu. Otřesy země cítí dřív, než je vidět, kdo jde, a celý houf uteče. Kdo má poblíž základnu, dozví se to.',
  },
  talitrus: {
    ...zaklad,
    zver: 'placha',
    name: 'Talitrus',
    kod: 'blešivec',
    role: 'Plaché zvíře',
    hp: 18,
    speed: 4.9,
    r: 0.28,
    sight: 5,
    h: 0.45,
    dar: 6,
    skace: true,
    tags: ['lehky', 'tvor'],
    desc: 'Drobný korýš, který se odráží ocasem. Když se zem zachvěje, houf odskáče pryč. Kdo má poblíž základnu, dozví se to.',
  },
  limulus: {
    ...zaklad,
    zver: 'krotka',
    name: 'Limulus',
    kod: 'ostrorep',
    role: 'Krotké zvíře',
    hp: 110,
    armor: 2,
    speed: 2.3,
    r: 0.55,
    sight: 4,
    h: 0.6,
    dar: 25,
    tags: ['tvor'],
    desc: 'Polyká krystaly iridia a drtí jimi v žaludku potravu. Pošli k němu kohokoli po zemi: přivykne a bude je nosit k hlavní stavbě.',
  },
  bathynomus: {
    ...zaklad,
    zver: 'krotka',
    name: 'Bathynomus',
    kod: 'obří stejnonožec',
    role: 'Krotké zvíře',
    hp: 120,
    armor: 2,
    speed: 2.1,
    r: 0.55,
    sight: 4,
    h: 0.6,
    dar: 25,
    tags: ['tvor'],
    desc: 'Polyká krystaly iridia a drtí jimi v žaludku potravu. Pošli k němu kohokoli po zemi: přivykne a bude je nosit k hlavní stavbě.',
  },
  mixopterus: {
    ...zaklad,
    zver: 'drava',
    name: 'Mixopterus',
    kod: 'mořský štír',
    role: 'Dravec',
    hp: 200,
    armor: 1,
    speed: 3.6,
    r: 0.62,
    sight: 8,
    h: 0.8,
    dar: 45,
    tags: ['tezky', 'tvor'],
    w: { kind: 'melee', dmg: 21, range: 0.55, cd: 1.15, wind: 0.3 },
    desc: 'Obchází vzdálená ložiska a napadne každého, kdo přijde blízko. Kořist chvíli honí, pak se vrátí.',
  },
  macrocheira: {
    ...zaklad,
    zver: 'drava',
    name: 'Macrocheira',
    kod: 'velekrab',
    role: 'Dravec',
    hp: 250,
    armor: 1,
    speed: 3.1,
    r: 0.72,
    sight: 8,
    h: 1.4,
    dar: 50,
    tags: ['tezky', 'tvor'],
    w: { kind: 'melee', dmg: 26, range: 1.1, cd: 1.4, wind: 0.35 },
    desc: 'Stojí u ložisek na dlouhých nohách a čeká. Klepety dosáhne dál, než se zdá. Kořist chvíli honí, pak se vrátí.',
  },
  eunice: {
    ...zaklad,
    zver: 'drava',
    name: 'Eunice',
    kod: 'číhavý červ',
    role: 'Dravec',
    hp: 170,
    speed: 0,
    r: 0.55,
    sight: 6,
    h: 0.9,
    dar: 40,
    setup: 0.3,
    tags: ['tvor'],
    w: { kind: 'melee', dmg: 48, range: 1.9, cd: 2, wind: 0.22 },
    desc: 'Číhá v noře, ven jí trčí jen tykadla. Kdo projde na dva kroky od díry, toho chytí čelistmi. Z místa se nehne.',
  },
};
/** Kdo žije v kterém biomu. */
export const ZVER = {
  plane: { placha: 'ligia', krotka: 'limulus', drava: 'mixopterus' },
  sul: { placha: 'talitrus', krotka: 'bathynomus', drava: 'macrocheira' },
  kost: { placha: 'ligia', krotka: 'bathynomus', drava: 'eunice' },
  popel: { placha: 'talitrus', krotka: 'limulus', drava: 'mixopterus' },
};
/**
 * Čím národ dráždí smysly zvířat; čísla jsou vzdálenosti v polích, na které si ho zvíře všimne.
 * Molot dupe: otřesy cítí plachá zvířata zdaleka. Benthos voní povědomě: krotká jdou sama a dravci ho nechají být, dokud nezaútočí.
 * Pluton je tichý a svítí: houfy neplaší, zato dravce láká.
 */
export const SMYSLY = {
  hut: { plach: 9, krot: 2.4, drav: 6.5 },
  priliv: { plach: 6, krot: 6, drav: 0 },
  chor: { plach: 3, krot: 2.4, drav: 9 },
};
/** Barva hřbetů podle krajiny (lineárně): rez, sůl, kost, popel. */
const SRST = {
  plane: [0.27, 0.125, 0.065],
  sul: [0.4, 0.37, 0.31],
  kost: [0.34, 0.21, 0.13],
  popel: [0.13, 0.1, 0.075],
};
/** Krajiny, ve kterých zvíře žije. */
export const zijeV = (id) => Object.keys(ZVER).filter((b) => Object.values(ZVER[b]).includes(id));
/** Pigment zvířete v krajině; bez udání v té, kde je doma. */
export const pigment = (id, biom) => SRST[biom] || SRST[zijeV(id)[0]] || SRST.plane;
