// Příběh planety a tří národů: společný původ, čím si prošli a z čeho vyplývají jejich schopnosti (Kronika).
export const PLANETA = [
  'V katalogu hvězd stojí Inferno d. Posádka z toho ještě za letu udělala Dinferno a jméno planetě zůstalo. Ukazuje své hvězdě pořád stejnou tvář: denní strana je spálená na škvár, na noční leží led. A pod tenkou kůrou je žhavý plášť blíž než kdekoli jinde.',
  'Před šesti sty lety přistála na noční straně jediná loď se třemi oddíly. Biologové šli pod led, vrtná posádka do hloubky a stavební divize zůstala na povrchu. Společně rozvěsili kolem planety zrcadla, která na noční stranu přivedla pás světla.',
  'Pak spojení utichlo. Každý oddíl přežil po svém a za šest set let jsou z jedné posádky tři národy, které v sobě navzájem lidi nepoznávají.',
];
export const PRIBEHY = {
  hut: {
    jmeno: 'Rusky kladivo. Slovo stálo na buchru, který přistál s lodí a kove dodnes.',
    puvod:
      'Stavební divize měla postavit přístav a čekat na druhou loď. Žádná nepřiletěla. Lidé zůstali na povrchu, v mrazu, s jeřáby, vysokou pecí a jednou dílnou.',
    vyvoj:
      'Elektronika odešla během dvou generací, neměl ji kdo vyrobit. Zůstalo to, co jde opravit kladivem: litina, pára, písty a velké ráže. Co chybí na přesnosti, dohání Molot průměrem hlavně. Z divize se stal stát, kde má každý hodnost i normu a kde se nevyhazuje nic, ani vrak nepřítele.',
    vetve: [
      [
        'Ráže',
        'Obrovský výkon, horší přesnost: asi pětina ran jde vedle, zato zásah je znát.',
        ['utok1', 'hlaven', 'trist', 'dalkomer'],
      ],
      ['Pancíř a opravy', 'Nejvíc vydrží a opravuje se přímo v poli.', ['pancir1', 'dilna', 'pist']],
      ['Průmysl', 'Sériová výroba, z vraků je nový materiál.', ['serie', 'odpich']],
    ],
    slabina: 'Těžkopádnost. Stroje jsou pomalé a rychlý nájezd na těžaře je zastihne na druhé straně mapy.',
  },
  priliv: {
    jmeno: 'Bentos je v biologii život na mořském dně.',
    puvod:
      'Výzkumná stanice ležela na dně oceánu pod třemi kilometry ledu. Když shora přestaly chodit náhradní díly, došel nejdřív kyslík. Biologové věděli o tvorech z bezkyslíkatých pánví, kterým nechybí, a začali s úpravami u sebe.',
    vyvoj:
      'Od hlavonožců převzali přepisování RNA za běhu. Tělo se tak nepřizpůsobuje za tisíce let, ale za týdny. Od homolic mají jed, od ryb postranní čáru, od plžů z horkých vývěrů krunýř se sulfidy železa. Po dvaceti generacích se těla spojila do kolonie se společným nervovým systémem. Mluví latinou, kterou si biologové popisovali vzorky. Víc jim z lidí nezbylo.',
    vetve: [
      ['Jedy a enzymy', 'Proteiny místo střelného prachu: ochromit, rozložit, strávit.', ['utok1', 'jed', 'enzym']],
      ['Smysly', 'Postranní čára, oko straška a vábnička. Chironex umí cizí smysly i ošálit.', ['cara']],
      [
        'Tělo',
        'Bioadaptace: krunýř, krev i dýchání podle toho, co je zrovna potřeba.',
        ['pancir1', 'proud', 'solna', 'anaer', 'hlas'],
      ],
    ],
    slabina: 'Světlo. Ve dne se rány nehojí a jednotlivé tělo vydrží málo.',
  },
  chor: {
    jmeno: 'Bůh podsvětí a bohatství, které z něj pochází. V geologii těleso hornin ztuhlých v hloubce.',
    puvod:
      'Vrt měl dosáhnout pláště a zásobovat kolonii teplem. Dosáhl ho v den, kdy nahoře utichlo spojení. Šachta se zavřela a čtyřicet lidí zůstalo pod kůrou s energií, která nikdy nedojde, a bez cesty ven.',
    vyvoj:
      'Těla v tlaku a horku nevydržela, krystaly ano. Posádka je začala pěstovat z hmoty pláště a ukládat do nich mysl. Z perovskitu, kterého je v plášti nejvíc, vyrostly štíty, které se nabíjejí světlem. Z ringwooditu tekla voda. Trvalo čtyři sta let, než se provrtali zpátky. Na povrch vyšly mysli ve skle a mluví řečí palubních protokolů.',
    vetve: [
      ['Hlubinná těžba', 'Suroviny z pláště planety, nezávislé na ložiscích.', ['vrt', 'ringwood', 'seismo']],
      ['Krystaly a světlo', 'Diamantová optika a perovskitové štíty.', ['utok1', 'lesk1', 'tah']],
      ['Tlak a pole', 'Supravodiče, implozní jádra a nulové pole.', ['kvinta', 'imploze', 'partitura']],
    ],
    slabina: 'Cena a tma. Každý stroj se pěstuje dlouho a bez světla zůstane štít prázdný.',
  },
};
/** Záznamy z terénu: co hráč potkal, to se v Kronice odemkne. */
export const ZAZNAMY = {
  sklad: ['Opuštěný sklad', 'Výprava D-07 ho zamkla a už se nevrátila. Maják nad ním bliká dál.', 'ruda'],
  kolos: ['Spící stroj', 'Cizí stroj, kterému v mlze došla síla. Kdo ho najde a probudí, tomu slouží.', 'serie'],
  hnizdo: [
    'Hnízdo',
    'Vejce jsou teplá. Hlídá je Prastarý, jeden z těch, jejichž kosti leží v písku Ossaria.',
    'vojsko',
  ],
  vysilac: ['Starý vysílač', 'Volá druhou loď, která nikdy nepřiletěla. Zato slyší všechno kolem.', 'seismo'],
  zrcadlo: [
    'Úlomek zrcadla',
    'Kus jednoho ze zrcadel spadl z oběžné dráhy. Pořád svádí světlo na jedno místo.',
    'slunce',
  ],
  past: ['Miny', 'Někdo tu nechal dárek pro zvědavé.', 'cil'],
  meteor: [
    'Meteorit',
    'Dinferno rozdrtilo svůj měsíc a jeho kusy ještě padají. Jsou plné iridia, ale nejdřív zabíjejí.',
    'trist',
  ],
  vypadek: [
    'Výpadek zrcadel',
    'Zrcadla jsou stará a občas se stočí jinam. Na půl minuty je všude tma, nebo všude den.',
    'tma',
  ],
  boure: ['Písečná bouře', 'Vítr z denní strany přinese písek. Je vidět jen na pár kroků.', 'proud'],
};
