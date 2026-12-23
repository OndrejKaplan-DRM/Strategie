// Zkušební úpravy čísel bez zásahu do dat: --uprav '{"kanon.w.bonus.tezky":8,"chor.ohen":1.5}'. Klíč začíná jednotkou nebo národem.
import { UNITS } from '../src/data/units.js';
import { FACTIONS } from '../src/data/factions.js';

export function uprav(argv = process.argv) {
  const i = argv.indexOf('--uprav');
  if (i < 0) return '';
  const Z = JSON.parse(argv[i + 1]);
  for (const k in Z) {
    const [kdo, ...cesta] = k.split('.'),
      posl = cesta.pop();
    let o = UNITS[kdo] || FACTIONS[kdo];
    if (!o) throw new Error('neznám ' + kdo);
    for (const q of cesta) o = o[q] ||= {};
    o[posl] = Z[k];
  }
  argv.splice(i, 2);
  return Object.entries(Z)
    .map(([k, v]) => `${k} = ${v}`)
    .join(', ');
}
