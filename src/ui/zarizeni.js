// Na čem se hraje: počítač, tablet, nebo telefon na výšku či na šířku. Určuje rozložení desky a pomocné ovládání prstem.

/** set = nastavení aplikace. Vrací { dotyk, mob } a zapíše totéž do tříd stránky, aby se podle nich řídily styly. */
export function zarizeni(set, dotekl = false) {
  const v = set.get('rozlozeni'),
    hruby = matchMedia('(pointer: coarse)').matches,
    maly = Math.min(innerWidth, innerHeight) < 560,
    dotyk = v === 'telefon' || (v === 'auto' && (hruby || dotekl)),
    mob = v === 'telefon' || (dotyk && maly) ? (innerWidth < innerHeight ? 'stojato' : 'lezato') : '',
    B = document.body.classList;
  B.toggle('dotyk', dotyk);
  B.toggle('mob', !!mob);
  B.toggle('stojato', mob === 'stojato');
  B.toggle('lezato', mob === 'lezato');
  return { dotyk, mob };
}

/** Rady jsou psané pro myš a klávesnici. Na dotyku se přeloží: žádné klávesy v závorkách, pravé tlačítko je prosté ťuknutí. */
const PRSTEM = [
  [/ \((?:[A-Z]|F\d{1,2})\)/g, ''],
  [/Tažením vyber stroje Karbid, pravým tlačítkem klikni na/, 'Vyber stroje Karbid tlačítkem Rámeček a ťukni na'],
  [/Vyber Karbid, B a pak W\./, 'Vyber Karbid, ťukni na kladivo a na Energoblok.'],
  [/Vyber Karbid, B a pak R\./, 'Vyber Karbid, ťukni na kladivo a na Arzenál.'],
  [/Vyber Arzenál, Q objedná Kordit\./, 'Vyber Arzenál a ťukni na Kordit.'],
  [/Klávesa H vybere Konvertor, Q objedná (další )?Karbid\./, 'Ťukni na Konvertor a pak na Karbid.'],
  [/F2 vybere vojsko, A a klik na cíl je útok s postupem\./, 'Tlačítko Vojsko vybere všechny, pak ťukni na cíl.'],
  [/B a pak E, potom klikni/, 'Kladivo, Kondenzátor a potom ťukni'],
  [/Vyber Arzenál, Q a W\. Pravým tlačítkem jim urči/, 'Vyber Arzenál a ťukni na stroje. Praporkem jim urči'],
  [/Pošli sem dělníka pravým tlačítkem/, 'Vyber dělníka a ťukni sem'],
  [/Další pošli pravým tlačítkem/, 'Další vyber a ťukni sem'],
  [/Pošli do něj vojsko pravým tlačítkem/, 'Vyber vojsko a ťukni na něj'],
  [/klikni na (ni|něj) pravým tlačítkem/, 'ťukni na $1'],
  [/ Stačí i pravé tlačítko myši\./, ''],
  [/Mezerník pokračuje|P pokračuje/, 'Pokračuješ tlačítkem ▶'],
  [/Kliknutí/g, 'Ťuknutí'],
  [/kliknutí/g, 'ťuknutí'],
  [/Klikni/g, 'Ťukni'],
  [/klikni/g, 'ťukni'],
];
export const proPrst = (t) =>
  t && document.body.classList.contains('dotyk') ? PRSTEM.reduce((s, [a, b]) => s.replace(a, b), t) : t;
