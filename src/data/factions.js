// Tři národy planety Morany. Vzhled, pravidla a texty, které patří celému národu.
export const FACTIONS = {
  hut: {
    id: 'hut', name: 'Huť', people: 'hutníci', motto: 'Kdo má oheň, nepotřebuje světlo.',
    hq: 'pec', worker: 'kovar', supply: 'kotelna', well: 'jimka', basic: 'kovarna', tech: 'valcovna', air: 'dok', lab: 'rysovna', tower: 'baterie',
    build: ['pec', 'kotelna', 'jimka', 'kovarna', 'valcovna', 'dok', 'rysovna', 'baterie'],
    start: 6,
    glow: '#ff7a1e',
    lead: 'Potomci horníků, kteří se provrtali k teplu v jádru planety. Železo, pára a kladivo.',
    traits: [
      ['Vlastní žár', 'Světlo ani tma je neovlivní. Vidí a bojují pořád stejně.'],
      ['Ruční práce', 'Stavbu musí postavit Kovář. Víc kovářů staví rychleji a umějí i opravovat.'],
      ['Šrot', 'Magnet sbírá vraky po bitvě a vrací z nich rudu.'],
    ],
  },
  priliv: {
    id: 'priliv', name: 'Příliv', people: 'mořský lid', motto: 'Tma je jen jiná hladina.',
    hq: 'utes', worker: 'poustevnik', supply: 'polyp', well: 'vak', basic: 'lihen', tech: 'hlubina', air: 'vir', lab: 'perlorodka', tower: 'sasanka',
    build: ['utes', 'polyp', 'vak', 'lihen', 'hlubina', 'vir', 'perlorodka', 'sasanka'],
    start: 6,
    glow: '#38f2cf',
    lead: 'Tvorové z oceánu pod ledem. S párou vystoupili nad hladinu a plavou vzduchem.',
    traits: [
      ['Noční lov', 'Ve tmě se hojí a pohybují rychleji. Na světle se nehojí.'],
      ['Živý útes', 'Stavby rostou samy, ale jen poblíž jiné hotové stavby útesu.'],
      ['Číhání', 'Ježovka, která ve tmě stojí, je po chvíli neviditelná.'],
    ],
  },
  chor: {
    id: 'chor', name: 'Chór', people: 'skelní', motto: 'Svět je píseň a my ji ladíme.',
    hq: 'klenba', worker: 'stripek', supply: 'majak', well: 'kalich', basic: 'zkusebna', tech: 'kur', air: 'rozeta', lab: 'ladirna', tower: 'cocka',
    build: ['klenba', 'majak', 'kalich', 'zkusebna', 'kur', 'rozeta', 'ladirna', 'cocka'],
    start: 6,
    glow: '#c3ccff',
    lead: 'Sklo, které vzniklo z blesků v písku a naučilo se zpívat. Každý z nich je jeden hlas.',
    traits: [
      ['Lesk', 'Ve světle se obalí ochranným leskem. Ve tmě se neobnovuje.'],
      ['Maják', 'Svítí i v noci: lesk se v jeho kruhu obnovuje kdykoli a Příliv v něm přijde o výhodu tmy.'],
      ['Zhmotnění', 'Stavba se po založení dozpívá sama, ve světle o polovinu rychleji.'],
    ],
  },
};
export const FACTION_IDS = ['hut', 'priliv', 'chor'];
/** Barvy hráčů. */
// hex = barva v rozhraní, lak = tmavší odstín barvy na plechu a krunýřích
export const COLORS = [
  { id: 'rumelka', name: 'Rumělka', hex: '#e8452c', lak: '#c2221b' },
  { id: 'azur', name: 'Azur', hex: '#2f8dff', lak: '#0073fe' },
  { id: 'safran', name: 'Šafrán', hex: '#f5b81f', lak: '#e6a501' },
  { id: 'jed', name: 'Zeleň', hex: '#6fd13c', lak: '#59bc26' },
  { id: 'fialka', name: 'Fialka', hex: '#a35cff', lak: '#8424ff' },
  { id: 'kost', name: 'Kost', hex: '#e9e2d0', lak: '#d5c59e' },
];
