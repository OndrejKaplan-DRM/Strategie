// Všechny modely hry: pohyb, hlavně, komíny a světla (poses/*). Tvary a povrchy leží vypečené v assets/mod (dílna blender/).
import { HUT_P } from '../poses/hut.js';
import { PRILIV_P } from '../poses/priliv.js';
import { CHOR_P } from '../poses/chor.js';
import { SVET_P } from '../poses/svet.js';

export const MODELS = { ...HUT_P, ...PRILIV_P, ...CHOR_P, ...SVET_P };
for (const k in PRILIV_P) {
  PRILIV_P[k].tk ??= 1.15; // barva hráče na živé tkáni jen prosvítá
  PRILIV_P[k].emiDen ??= 0.28; // světélkování tvorů je na slunci sotva vidět
}
