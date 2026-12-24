// Tři národy planety Dinferno. Vzhled, pravidla a texty, které patří celému národu.
export const FACTIONS = {
  hut: {
    id: 'hut',
    name: 'Molot',
    people: 'osádky Molotu',
    motto: 'Co nejde opravit, to nestavíme.',
    hodnosti: ['Zkušená osádka', 'Veteráni', 'Legenda'],
    hq: 'pec',
    worker: 'kovar',
    supply: 'kotelna',
    well: 'jimka',
    basic: 'kovarna',
    tech: 'valcovna',
    air: 'dok',
    nosic: 'dural',
    lab: 'rysovna',
    tower: 'baterie',
    bunkr: 'kasemata',
    build: ['pec', 'kotelna', 'jimka', 'kovarna', 'valcovna', 'dok', 'rysovna', 'baterie', 'kasemata'],
    start: 6,
    utok: 0.12, // o kolik zvedne poškození jeden stupeň výzkumu útoku
    prurazne: 1, // a kolik bodů pancíře k tomu střely proniknou
    vytez: 1.18, // staví dělníci sami a do bitvy by jinak chodilo o desetinu slabší vojsko (docs/VYVAZENI.md)
    glow: '#ff7a1e',
    lead: 'Stavební divize, která zůstala na povrchu bez dodávek. Litina, pára a velké ráže: méně přesné, zato k neudolání.',
    traits: [
      ['Vlastní teplo', 'Světlo ani tma je neovlivní. Vidí a bojují pořád stejně.'],
      ['Těžká montáž', 'Stavbu musí postavit Karbid. Víc strojů staví rychleji a umějí i opravovat.'],
      [
        'Hutní mistři',
        'Konvertor vytaví z každého nákladu iridia o 18 % víc. Solenoid sbírá po bitvě vraky a vrací je do výroby.',
      ],
      ['Hrubá síla', 'Asi pětina ran jde vedle. Kde dopadnou, tam zasáhnou všechno kolem.'],
    ],
  },
  priliv: {
    id: 'priliv',
    name: 'Benthos',
    people: 'tvorové Benthosu',
    motto: 'Neměníme svět. Měníme sebe.',
    hodnosti: ['Venator', 'Praedator', 'Rex Abyssi'],
    hq: 'utes',
    worker: 'poustevnik',
    supply: 'polyp',
    well: 'vak',
    basic: 'lihen',
    tech: 'hlubina',
    air: 'vir',
    nosic: 'nautilus',
    lab: 'perlorodka',
    tower: 'sasanka',
    build: ['utes', 'polyp', 'vak', 'lihen', 'hlubina', 'vir', 'perlorodka', 'sasanka'],
    start: 6,
    utok: 0.12,
    prurazne: 0,
    vytez: 0.96, // stavby rostou samy a dělníci při nich těží dál
    glow: '#38f2cf',
    lead: 'Biologové z laboratoře pod ledem, kteří místo prostředí změnili sebe. Živá technologie: jedy, enzymy a smysly mořských tvorů.',
    traits: [
      ['Noční lov', 'Ve tmě se hojí a pohybují rychleji. Na světle se nehojí.'],
      [
        'Živá kolonie',
        'Stavby rostou samy, ale jen poblíž jiné hotové stavby kolonie. Živí se iridiem: z každého nákladu ubude 4 %.',
      ],
      ['Číhání', 'Diadema, která ve tmě stojí, je po chvíli neviditelná.'],
      [
        'Hlubinná těla',
        'Archelon a Cetus jsou stavění na tlak: výbuchy je zraní o čtvrtinu míň. Nulové pole tvory ochromí jen na polovinu doby a v bouři vidí skoro normálně.',
      ],
    ],
  },
  chor: {
    id: 'chor',
    name: 'Pluton',
    people: 'mysli Plutonu',
    motto: 'Tlak dělá diamanty.',
    hodnosti: ['Proven', 'Prime', 'Apex'],
    hq: 'klenba',
    worker: 'stripek',
    supply: 'majak',
    well: 'kalich',
    basic: 'zkusebna',
    tech: 'kur',
    air: 'rozeta',
    nosic: 'tesseract',
    lab: 'ladirna',
    tower: 'cocka',
    build: ['klenba', 'majak', 'kalich', 'zkusebna', 'kur', 'rozeta', 'ladirna', 'cocka'],
    start: 6,
    utok: 0.18,
    prurazne: 0,
    ohen: 1.5, // kolikrát rychleji oheň vyřadí štít
    glow: '#c3ccff',
    lead: 'Vrtná posádka uvězněná pod kůrou, která přenesla mysl do krystalu. Fyzika a chemie vysokých tlaků, suroviny z pláště planety.',
    traits: [
      [
        'Perovskitový štít',
        'Nabíjí se světlem, ve tmě se neobnovuje. Drží ho supravodivé cívky, takže oheň ho vyřadí o polovinu rychleji.',
      ],
      ['Daystar', 'Svítí i v noci: štíty se v jeho kruhu nabíjejí kdykoli a Benthos v něm přijde o výhodu tmy.'],
      ['Materializace', 'Stavba se po založení složí sama, ve světle o polovinu rychleji.'],
      ['Těžba z pláště', 'Po výzkumu čerpá iridium přímo z hloubky. Když ložiska dojdou, Pluton těží dál.'],
    ],
  },
};
export const FACTION_IDS = ['hut', 'priliv', 'chor'];
/** Barvy hráčů. */
// hex = barva v rozhraní, lak = tmavší odstín barvy na plechu a krunýřích
export const COLORS = [
  { id: 'rumelka', name: 'Rumělka', hex: '#e8452c', lak: '#c2221b' },
  { id: 'azur', name: 'Azur', hex: '#2f8dff', lak: '#1b62c0' },
  { id: 'safran', name: 'Šafrán', hex: '#f5b81f', lak: '#cc920c' },
  { id: 'jed', name: 'Zeleň', hex: '#6fd13c', lak: '#4c9527' },
  { id: 'fialka', name: 'Fialka', hex: '#a35cff', lak: '#6b38bd' },
  { id: 'kost', name: 'Kost', hex: '#e9e2d0', lak: '#bcad89' },
];
