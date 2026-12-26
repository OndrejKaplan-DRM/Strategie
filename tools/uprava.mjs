// Zkušební úpravy čísel bez zásahu do dat: --uprav '{"kanon.w.bonus.tezky":8,"chor.ohen":1.5,"velitel.vycka":0}'. Klíč začíná jednotkou, národem,
// výzkumem nebo obtížností (rekrut, dustojnik, velitel, strateg).
import { UNITS } from '../src/data/units.js';
import { FACTIONS } from '../src/data/factions.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { DIFFS } from '../src/sim/ai_plany.js';

const OBTIZNOST = { rekrut: DIFFS[0], dustojnik: DIFFS[1], velitel: DIFFS[2], strateg: DIFFS[3] };

/** Nastaví čísla a vrátí, jaká tam byla předtím. */
export function nastav(Z) {
  const bylo = {};
  for (const k in Z) {
    const [kdo, ...cesta] = k.split('.'),
      posl = cesta.pop();
    let o = UNITS[kdo] || FACTIONS[kdo] || UPGRADES[kdo] || OBTIZNOST[kdo];
    if (!o) throw new Error('neznám ' + kdo);
    for (const q of cesta) o = o[q] ||= {};
    bylo[k] = o[posl];
    o[posl] = Z[k];
  }
  return bylo;
}
export function uprav(argv = process.argv) {
  const i = argv.indexOf('--uprav');
  if (i < 0) return '';
  const Z = JSON.parse(argv[i + 1]);
  nastav(Z);
  argv.splice(i, 2);
  return Object.entries(Z)
    .map(([k, v]) => `${k} = ${v}`)
    .join(', ');
}
