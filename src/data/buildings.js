// Stavby a vylepšení. size: hrana v polích, sup: přidané zázemí, light: poloměr vlastního světla.
export const BUILDINGS = {
  // HUŤ
  pec: { f: 'hut', name: 'Vysoká pec', hp: 1500, armor: 2, size: 5, sight: 10, cost: [400, 0], time: 70, sup: 12, hq: true, train: ['kovar'], h: 5.2, desc: 'Srdce základny. Taví rudu a vyrábí Kováře.' },
  kotelna: { f: 'hut', name: 'Kotelna', hp: 480, armor: 1, size: 3, sight: 7, cost: [100, 0], time: 21, sup: 8, h: 2.6, mend: { range: 6.5, hps: 4 }, desc: '+8 zázemí. Tlakem páry sama opravuje stavby v okolí.' },
  jimka: { f: 'hut', name: 'Jímka', hp: 480, armor: 1, size: 3, sight: 7, cost: [75, 0], time: 20, well: true, h: 2.4, desc: 'Staví se na parní průduch. V chladu tmy sráží páru čtyřikrát rychleji než na světle.' },
  kovarna: { f: 'hut', name: 'Kovárna', hp: 950, armor: 1, size: 4, sight: 8, cost: [150, 0], time: 36, req: ['pec'], train: ['nytar', 'topic'], h: 3.4, desc: 'Vyrábí Nýtaře a Topiče.' },
  valcovna: { f: 'hut', name: 'Válcovna', hp: 1050, armor: 1, size: 4, sight: 8, cost: [200, 50], time: 44, req: ['kovarna'], train: ['beran', 'houfnice', 'magnet', 'vyhen'], h: 3.6, desc: 'Těžké stroje: Beran, Houfnice, Magnet a po výzkumu Výheň.' },
  dok: { f: 'hut', name: 'Dok', hp: 900, armor: 1, size: 4, sight: 9, cost: [150, 100], time: 42, req: ['valcovna'], train: ['vzducholod'], h: 4.4, desc: 'Staví Vzducholodě.' },
  rysovna: { f: 'hut', name: 'Rýsovna', hp: 620, armor: 1, size: 3, sight: 8, cost: [125, 50], time: 34, req: ['kovarna'], lab: ['utok1', 'pancir1', 'hlaven', 'pist', 'odpich'], h: 2.8, desc: 'Vylepšení zbraní a strojů.' },
  baterie: { f: 'hut', name: 'Baterie', hp: 330, armor: 2, size: 2, sight: 9, cost: [100, 0], time: 22, req: ['kovarna'], tower: true, detector: true, h: 2.2,
    w: { kind: 'proj', proj: 'nyt2', dmg: 17, range: 7.2, cd: 0.95, wind: 0.05, speed: 30, air: true }, desc: 'Obranná věž. Střílí na zem i do vzduchu a odhalí číhající.' },
  // příběhové stavby tažení
  brzda: { f: 'hut', name: 'Brzda', hp: 4200, armor: 3, size: 5, sight: 11, cost: [0, 0], time: 1, h: 6.4, story: true, desc: 'Rezův stroj. Drží zrcadla na místě a světlo nad jedinou šachtou.' },
  ladicka: { f: 'chor', name: 'Ladička', hp: 2000, armor: 9, size: 3, sight: 6, cost: [0, 0], time: 1, h: 5.4, story: true, desc: 'Stará jako zrcadla sama. Když ji Kantor rozezní, zrcadla odpoví.' },
  // PŘÍLIV
  utes: { f: 'priliv', name: 'Mateřský útes', hp: 1400, armor: 1, size: 5, sight: 10, cost: [400, 0], time: 70, sup: 12, hq: true, train: ['poustevnik'], reef: 11, h: 4.6, desc: 'Srdce kolonie. Přijímá rudu, líhnou se z něj Poustevníci a rostou z něj další stavby.' },
  polyp: { f: 'priliv', name: 'Polyp', hp: 380, armor: 0, size: 3, sight: 7, cost: [100, 0], time: 21, sup: 8, reef: 9, h: 2.4, desc: '+8 zázemí. Rozšiřuje území, na kterém útes může růst.' },
  vak: { f: 'priliv', name: 'Vodní vak', hp: 420, armor: 0, size: 3, sight: 7, cost: [75, 0], time: 20, well: true, reef: 6, h: 2.4, desc: 'Roste na parním průduchu. V chladu tmy sráží páru čtyřikrát rychleji než na světle.' },
  lihen: { f: 'priliv', name: 'Líheň', hp: 850, armor: 1, size: 4, sight: 8, cost: [150, 0], time: 36, req: ['utes'], train: ['hejno', 'jezovka'], reef: 7, h: 3, desc: 'Líhne Hejna a Ježovky.' },
  hlubina: { f: 'priliv', name: 'Hlubina', hp: 950, armor: 1, size: 4, sight: 8, cost: [200, 50], time: 44, req: ['lihen'], train: ['zelva', 'pistolnice', 'sirena'], reef: 7, h: 3.2, desc: 'Vychází z ní Želvy, Pistolnice a Sirény.' },
  vir: { f: 'priliv', name: 'Vír', hp: 880, armor: 1, size: 4, sight: 9, cost: [175, 125], time: 44, req: ['hlubina'], train: ['manta', 'leviatan'], reef: 7, h: 4, desc: 'Sloupec stoupající vody, kterým vyplouvají Manty a po výzkumu Leviatan.' },
  perlorodka: { f: 'priliv', name: 'Perlorodka', hp: 580, armor: 2, size: 3, sight: 8, cost: [125, 50], time: 34, req: ['lihen'], lab: ['utok1', 'pancir1', 'proud', 'solna', 'hlas'], reef: 5, h: 2.2, desc: 'V perle zrají vylepšení celého Přílivu.' },
  sasanka: { f: 'priliv', name: 'Sasanka', hp: 300, armor: 0, size: 2, sight: 9, cost: [100, 0], time: 22, req: ['lihen'], tower: true, detector: true, reef: 5, h: 2.4,
    w: { kind: 'multi', dmg: 9, targets: 2, range: 6.6, cd: 0.85, wind: 0.12, air: true, tentacle: true }, desc: 'Obranná věž. Žahá dva cíle naráz a odhalí číhající.' },
  // CHÓR
  klenba: { f: 'chor', name: 'Klenba', hp: 850, lesk: 550, armor: 1, size: 5, sight: 10, cost: [400, 0], time: 70, sup: 12, hq: true, train: ['stripek'], h: 5.6, desc: 'Srdce sboru. Přijímá rudu a odlévá Střípky.' },
  majak: { f: 'chor', name: 'Maják', hp: 200, lesk: 180, armor: 0, size: 2, sight: 9, cost: [100, 0], time: 20, sup: 8, light: 8.5, h: 4.2, desc: '+8 zázemí. Svítí i v noci. V jeho kruhu se obnovuje lesk, cizí Příliv se nehojí ani nezrychlí a kdo číhá, prozradí se.' },
  kalich: { f: 'chor', name: 'Kalich', hp: 260, lesk: 220, armor: 0, size: 3, sight: 7, cost: [75, 0], time: 21, well: true, h: 2.8, desc: 'Staví se na parní průduch. V chladu tmy sráží páru čtyřikrát rychleji než na světle.' },
  zkusebna: { f: 'chor', name: 'Zkušebna', hp: 500, lesk: 420, armor: 1, size: 4, sight: 8, cost: [150, 0], time: 38, req: ['klenba'], train: ['tenor', 'sopran', 'fuga'], h: 3.6, desc: 'Ladí Tenory, Soprány a Fugy.' },
  kur: { f: 'chor', name: 'Kůr', hp: 520, lesk: 460, armor: 1, size: 4, sight: 8, cost: [200, 75], time: 46, req: ['zkusebna'], train: ['kanon', 'kantor'], h: 4.4, desc: 'Odtud zní Kánon a řídí Kantor.' },
  rozeta: { f: 'chor', name: 'Rozeta', hp: 480, lesk: 460, armor: 1, size: 4, sight: 9, cost: [175, 125], time: 46, req: ['kur'], train: ['flazolet', 'requiem'], h: 4.8, desc: 'Okno do oblohy pro Flažolety a po výzkumu i pro Requiem.' },
  ladirna: { f: 'chor', name: 'Ladírna', hp: 340, lesk: 300, armor: 1, size: 3, sight: 8, cost: [125, 50], time: 36, req: ['zkusebna'], lab: ['utok1', 'lesk1', 'tah', 'kvinta', 'partitura'], h: 3.2, desc: 'Ladí hlasy a brousí hrany.' },
  cocka: { f: 'chor', name: 'Čočka', hp: 150, lesk: 170, armor: 1, size: 2, sight: 9, cost: [125, 0], time: 24, req: ['zkusebna'], tower: true, detector: true, h: 3,
    w: { kind: 'ramp', dmg: 5, max: 21, up: 3.2, range: 7.6, cd: 0.4, wind: 0, air: true }, desc: 'Obranná věž. Čím déle svítí na jeden cíl, tím víc pálí. Odhalí číhající.' },
};
for (const k in BUILDINGS) { BUILDINGS[k].id = k; BUILDINGS[k].kind = 'b'; BUILDINGS[k].tags = ['stavba']; BUILDINGS[k].r = BUILDINGS[k].size / 2; }

// Vylepšení. next = další stupeň téhož.
export const UPGRADES = {
  utok1: { name: { hut: 'Kalené nýty', priliv: 'Ostré zuby', chor: 'Ladění hlasů' }, cost: [100, 75], time: 55, next: 'utok2', desc: 'Všechny jednotky a věže dávají o 12 % větší poškození.' },
  utok2: { name: { hut: 'Kalené nýty II', priliv: 'Ostré zuby II', chor: 'Ladění hlasů II' }, cost: [175, 150], time: 80, prev: 'utok1', desc: 'Dalších 12 % poškození.' },
  pancir1: { name: { hut: 'Pláty', priliv: 'Perleť' }, cost: [100, 75], time: 55, next: 'pancir2', desc: 'Jednotky mají o 1 větší pancíř.' },
  pancir2: { name: { hut: 'Pláty II', priliv: 'Perleť II' }, cost: [175, 150], time: 80, prev: 'pancir1', desc: 'Další 1 pancíře.' },
  lesk1: { name: { chor: 'Broušení' }, cost: [100, 75], time: 55, next: 'lesk2', desc: 'Jednotky unesou o 25 % víc lesku.' },
  lesk2: { name: { chor: 'Broušení II' }, cost: [175, 150], time: 80, prev: 'lesk1', desc: 'Dalších 25 % lesku.' },
  hlaven: { name: { hut: 'Dlouhá hlaveň' }, cost: [100, 50], time: 45, desc: 'Nýtaři dostřelí o 1,5 pole dál.' },
  pist: { name: { hut: 'Dvojitý píst' }, cost: [125, 75], time: 50, desc: 'Beran se rozbíhá dvakrát častěji a chodí o 15 % rychleji.' },
  odpich: { name: { hut: 'Projekt Výheň' }, cost: [150, 150], time: 60, req: 'valcovna', desc: 'Válcovna může stavět Výheň.' },
  proud: { name: { priliv: 'Spodní proud' }, cost: [100, 75], time: 50, desc: 'Pozemní jednotky jsou o 15 % rychlejší.' },
  solna: { name: { priliv: 'Slaná krev' }, cost: [125, 75], time: 50, desc: 'Hojení ve tmě je dvakrát rychlejší a napůl funguje i na světle.' },
  hlas: { name: { priliv: 'Hlas z hlubin' }, cost: [150, 150], time: 60, req: 'vir', desc: 'Vír může přivolat Leviatana.' },
  tah: { name: { chor: 'Dlouhý tón' }, cost: [125, 75], time: 50, desc: 'Soprán dostřelí o 1,3 pole dál, Kánon o 1.' },
  kvinta: { name: { chor: 'Čistá kvinta' }, cost: [100, 75], time: 50, desc: 'Tenor a Fuga jsou o 15 % rychlejší a za každý sražený cíl získají 20 lesku.' },
  partitura: { name: { chor: 'Partitura' }, cost: [150, 150], time: 60, req: 'rozeta', desc: 'V Rozetě může zaznít Requiem.' },
};
for (const k in UPGRADES) UPGRADES[k].id = k;
