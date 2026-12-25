// Vylepšení. next = další stupeň téhož, pro = komu pomáhá (seznam druhů, nebo skupina, viz prospiva).
export const UPGRADES = {
  // Molot
  trist: {
    name: { hut: 'Tříštivá munice' },
    pro: ['nytar', 'baterie', 'houfnice'],
    cost: [125, 100],
    time: 55,
    desc: 'Střepiny z ran Bastionu zraní i nejbližší okolí cíle, z ran Korditu o něco méně. Granáty Megatonu mají o pětinu větší dosah výbuchu.',
  },
  dalkomer: {
    name: { hut: 'Dálkoměr' },
    pro: 'rozptyl',
    cost: [100, 100],
    time: 50,
    desc: 'Rozptyl všech zbraní klesne na polovinu. Megaton, Tokamak a Bastion dostřelí o pole dál.',
  },
  dilna: {
    name: { hut: 'Polní dílna' },
    pro: 'stroj',
    cost: [100, 75],
    time: 45,
    desc: 'Stroje, do kterých tři vteřiny nikdo nestřílí, se samy opravují.',
  },
  serie: {
    name: { hut: 'Sériová výroba' },
    pro: 'stroj',
    cost: [150, 75],
    time: 55,
    desc: 'Všechny stroje se vyrábějí o pětinu rychleji.',
  },
  // Benthos
  jed: {
    name: { priliv: 'Conotoxin' },
    pro: ['jezovka', 'hejno'],
    cost: [125, 75],
    time: 50,
    desc: 'Jed homolice blokuje nervové kanály. Koho zasáhne Diadema nebo Ocypode, ten na 2,5 s hůř chodí i střílí. Strojům leptá vedení.',
  },
  enzym: {
    name: { priliv: 'Hydrolasis' },
    pro: 'tvor',
    cost: [100, 75],
    time: 45,
    desc: 'Enzymy rozloží padlého nepřítele na živiny a pět nejbližších těl se trochu zahojí.',
  },
  cara: {
    name: { priliv: 'Linea Lateralis' },
    pro: 'tvor',
    cost: [75, 75],
    time: 40,
    desc: 'Postranní čára cítí pohyb. Kdo jde po zemi do dvanácti polí od vašich těl, je vidět i v mlze.',
  },
  anaer: {
    name: { priliv: 'Anaerobiosis' },
    pro: 'zem',
    cost: [200, 200],
    time: 90,
    req: 'hlubina',
    vydrz: 0.45, // o kolik vteřin přežijí smrtelný zásah; celá vteřina byla nejsilnější výzkum ve hře (docs/VYVAZENI.md)
    desc: 'Tělo vydrží bez kyslíku: pozemní tvorové bojují po smrtelném zásahu ještě půl vteřiny.',
  },
  // Pluton
  vrt: {
    name: { chor: 'Mantle Bore' },
    pro: ['klenba'],
    cost: [200, 100],
    time: 70,
    desc: 'Každý Deepcore, nejvýš tři, čerpá iridium přímo z pláště, i když jsou ložiska prázdná.',
  },
  ringwood: {
    name: { chor: 'Ringwoodite' },
    pro: ['kalich'],
    cost: [100, 50],
    time: 45,
    desc: 'Cryowell získá o čtvrtinu víc helia: vrt ho uvolní i z minerálů pláště.',
  },
  seismo: {
    name: { chor: 'Seismic Array' },
    pro: ['klenba', 'majak', 'cocka'],
    cost: [75, 75],
    time: 40,
    desc: 'Deepcore, Daystar a Focal Array cítí pohyb po zemi na sedmnáct polí i přes mlhu.',
  },
  imploze: {
    name: { chor: 'Implosion Core' },
    pro: ['kanon'],
    cost: [150, 125],
    time: 60,
    req: 'kur',
    desc: 'Třetí pulz stroje Pulsar se zhroutí do sebe, stáhne lehčí jednotky k sobě a zraní je.',
  },
  utok1: {
    name: { hut: 'Wolframové jádro', priliv: 'Radula', chor: 'Phase Alignment' },
    pro: 'zbran',
    cost: [100, 75],
    time: 55,
    next: 'utok2',
    desc: {
      hut: 'Střely s wolframovým jádrem: jednotky i věže dávají o 12 % větší poškození a proniknou jedním bodem pancíře.',
      priliv: 'Zoubky z magnetitu, jaké má chroustnatka: všichni tvorové dávají o 12 % větší poškození.',
      chor: 'Všechny emitory září ve stejné fázi: o čtvrtinu větší poškození.',
    },
  },
  utok2: {
    name: { hut: 'Wolframové jádro II', priliv: 'Radula II', chor: 'Phase Alignment II' },
    pro: 'zbran',
    cost: [175, 150],
    time: 80,
    prev: 'utok1',
    desc: {
      hut: 'Dalších 12 % poškození a další bod proniknutého pancíře.',
      priliv: 'Dalších 12 % poškození.',
      chor: 'Další čtvrtina poškození.',
    },
  },
  pancir1: {
    name: { hut: 'Kompozitní pancíř', priliv: 'Carapax' },
    pro: 'vse',
    cost: [100, 75],
    time: 55,
    next: 'pancir2',
    desc: 'Jednotky mají o 1 větší pancíř.',
  },
  pancir2: {
    name: { hut: 'Reaktivní pancíř', priliv: 'Carapax II' },
    pro: 'vse',
    cost: [175, 150],
    time: 80,
    prev: 'pancir1',
    desc: 'Další 1 pancíře.',
  },
  lesk1: {
    name: { chor: 'Perovskite Shell' },
    pro: 'vse',
    cost: [100, 75],
    time: 55,
    next: 'lesk2',
    desc: 'Štíty všech jednotek jsou o 30 % silnější.',
  },
  lesk2: {
    name: { chor: 'Perovskite Shell II' },
    pro: 'vse',
    cost: [175, 150],
    time: 80,
    prev: 'lesk1',
    desc: 'Dalších 30 % štítu.',
  },
  hlaven: {
    name: { hut: 'Hlaveň L/60' },
    pro: ['nytar'],
    cost: [100, 50],
    time: 45,
    desc: 'Kordit dostřelí o 1,5 pole dál.',
  },
  pist: {
    name: { hut: 'Hydraulický akumulátor' },
    pro: ['beran'],
    cost: [125, 75],
    time: 50,
    desc: 'Impaktor se rozbíhá dvakrát častěji a jezdí o 15 % rychleji.',
  },
  odpich: {
    name: { hut: 'Projekt Tokamak' },
    pro: ['vyhen'],
    cost: [150, 150],
    time: 60,
    req: 'valcovna',
    desc: 'Kombinát může stavět Tokamak.',
  },
  proud: {
    name: { priliv: 'Rheotaxis' },
    pro: 'zem',
    cost: [100, 75],
    time: 50,
    desc: 'Pozemní jednotky jsou o 15 % rychlejší.',
  },
  solna: {
    name: { priliv: 'Haemocyanin' },
    pro: 'tvor',
    cost: [125, 75],
    time: 50,
    desc: 'Hojení ve tmě je dvakrát rychlejší, začne dřív po boji a napůl funguje i na světle.',
  },
  hlas: {
    name: { priliv: 'Vox Ceti' },
    pro: ['leviatan'],
    cost: [150, 150],
    time: 60,
    req: 'vir',
    desc: 'Turritella může přivolat Ceta.',
  },
  tah: {
    name: { chor: 'Diamond Optics' },
    pro: ['sopran', 'kanon'],
    cost: [125, 75],
    time: 50,
    desc: 'Refractor dostřelí o 1,5 pole dál, Pulsar o 2.',
  },
  kvinta: {
    name: { chor: 'Superconductor' },
    pro: ['tenor', 'fuga'],
    cost: [100, 75],
    time: 50,
    desc: 'Paragon a Slipstream jsou o 15 % rychlejší a za každý sražený cíl získají 30 štítu.',
  },
  partitura: {
    name: { chor: 'Project Eclipse' },
    pro: ['requiem'],
    cost: [150, 150],
    time: 60,
    req: 'rozeta',
    desc: 'Aperture může otevřít cestu pro Eclipse.',
  },
};
for (const k in UPGRADES) UPGRADES[k].id = k;

const SKUPINY = {
  vse: () => true,
  zbran: (d) => !!d.w,
  zem: (d) => !d.air,
  stroj: (d) => !!d.tags?.includes('stroj'),
  tvor: (d) => !!d.tags?.includes('tvor'),
  rozptyl: (d) => !!(d.w?.mine || d.w?.rozptyl),
};
/** Vysvětlení výzkumu; některé mají národy každý po svém. */
export const popisVyzkumu = (id, f) => {
  const d = UPGRADES[id].desc;
  return typeof d === 'string' ? d : d[f];
};

/** Mění vylepšení něco na téhle jednotce nebo stavbě? */
export function prospiva(id, d) {
  const { pro } = UPGRADES[id];
  if (Array.isArray(pro)) return pro.includes(d.id);
  // stavbám pomáhá jen útok, pancíř a štíty patří jednotkám
  return (d.tags || pro === 'zbran' || pro === 'rozptyl') && SKUPINY[pro](d);
}
