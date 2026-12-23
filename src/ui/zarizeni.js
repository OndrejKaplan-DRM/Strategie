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
