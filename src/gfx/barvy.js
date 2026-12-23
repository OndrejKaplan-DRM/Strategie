// Barvy hráčů pro modely (lineárně).
import * as T from 'three';
import { COLORS } from '../data/factions.js';

export const TEAM_RGB = COLORS.map((c) => new T.Color(c.lak).toArray());
/** Jasná podoba barvy hráče: světlo, které kolem sebe jednotka v noci vrhá, a kroužek pod ní. */
export const TEAM_SVIT = COLORS.map((c) => {
  const q = new T.Color(c.hex).toArray(),
    m = Math.max(...q);
  return q.map((v) => v / m);
});
