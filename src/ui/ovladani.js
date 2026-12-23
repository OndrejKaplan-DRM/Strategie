// Registr ovládání: jediné místo, kde je napsané, která klávesa co dělá. Čte ho vstup hry, nápověda i zkouška test/klavesy.mjs.

/** Políčka příkazové karty podle polohy na klávesnici, zleva doprava a shora dolů. */
export const SLOT = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
/** Písmeno na klávese: česká klávesnice má prohozené Y a Z. */
export const keyLabel = (code, lay) => {
  const k = code.replace('Key', '');
  return lay === 'qwertz' && (k === 'Z' || k === 'Y') ? (k === 'Z' ? 'Y' : 'Z') : k;
};

/**
 * Klávesy hry. akce = metoda v input_klavesy.js, kody = event.code, jmeno a popis jdou do nápovědy.
 * jinde = obsluhuje ji někdo jiný než bojiště (ukazatel výkonu, obal pro Windows).
 */
export const KLAVESY = [
  { akce: 'stavby', kody: ['KeyB'], jmeno: 'B', popis: 'nabídka staveb' },
  { akce: 'dalsiTyp', kody: ['Tab'], jmeno: 'Tab', popis: 'další druh ve výběru' },
  { akce: 'nextHq', kody: ['KeyH'], jmeno: 'H', popis: 'další hlavní stavba' },
  { akce: 'nextIdle', kody: ['F1'], jmeno: 'F1', popis: 'nečinný dělník' },
  { akce: 'selectArmy', kody: ['F2'], jmeno: 'F2', popis: 'celé vojsko' },
  {
    akce: 'technika',
    kody: ['AltLeft'],
    jmeno: 'Levý Alt',
    popis: 'technický pohled: síť polí, siluety, dosahy (ťuknutí 3 s, podržení stále)',
  },
  {
    akce: 'misto',
    kody: ['F3', 'F4', 'F6', 'F7'],
    jmeno: 'F3 F4 F6 F7',
    popis: 'skok na uložené místo mapy; se Shiftem místo uloží',
  },
  { akce: 'rychleUloz', kody: ['F5'], jmeno: 'F5', popis: 'rychlé uložení' },
  { akce: 'rychleZpet', kody: ['F9'], jmeno: 'F9', popis: 'zpět na rychlé uložení' },
  { akce: 'ukazatel', kody: ['F8'], jmeno: 'F8', popis: 'ukazatel výkonu', jinde: true },
  { akce: 'okno', kody: ['F11'], jmeno: 'F11', popis: 'okno nebo celá obrazovka', jinde: true },
  { akce: 'udalost', kody: ['Space'], jmeno: 'Mezerník', popis: 'poslední událost' },
  { akce: 'zastavCas', kody: ['KeyP'], jmeno: 'P', popis: 'zastavit čas, rozkazy platí dál' },
  {
    akce: 'ukazateleZdravi',
    kody: ['KeyG'],
    jmeno: 'G',
    popis: 'ukazatele zdraví: u zraněných, u všech, jen u vybraných',
  },
  { akce: 'preskoc', kody: ['Enter', 'NumpadEnter'], jmeno: 'Enter', popis: 'přeskočit rozhovor v misi' },
  { akce: 'zpet', kody: ['Escape'], jmeno: 'Esc', popis: 'zrušit nebo nabídka' },
  { akce: 'priblizit', kody: ['NumpadAdd'], jmeno: 'Num +', popis: 'přiblížit' },
  { akce: 'oddalit', kody: ['NumpadSubtract'], jmeno: 'Num −', popis: 'oddálit' },
];
const PODLE = new Map(KLAVESY.flatMap((q) => q.kody.map((k) => [k, q])));
/** Akce, která na klávese leží, nebo undefined. */
export const akceKlavesy = (code) => PODLE.get(code)?.akce;

/** Celá nápověda k ovládání: myš, příkazy na políčkách, skupiny a klávesy z registru. */
export const NAPOVEDA = [
  ['Levé tlačítko', 'výběr, tažením celá skupina'],
  ['Dvojklik', 'všechny stejné jednotky na obrazovce'],
  ['Pravé tlačítko', 'jít, útočit, těžit, opravit'],
  ['Shift', 'přidat do výběru, řadit rozkazy'],
  ['Q až V', 'políčka příkazové karty'],
  ['A', 'útok s postupem'],
  ['S', 'zastavit'],
  ['D', 'držet pozici'],
  ['F', 'hlídka'],
  ['Q W', 'schopnosti jednotky'],
  ['Ctrl + číslo', 'uložit skupinu (funguje i Alt)'],
  ['Číslo', 'vybrat skupinu, dvakrát = ukázat'],
  ...KLAVESY.map((q) => [q.jmeno, q.popis]),
  ['Kolečko', 'přiblížení'],
  ['Šipky, okraj', 'posun, taky prostřední tlačítko'],
];
