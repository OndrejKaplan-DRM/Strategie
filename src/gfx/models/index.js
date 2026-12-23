// Všechny modely hry: pohyb, hlavně, komíny a světla (poses/*). Tvary a povrchy leží vypečené v assets/mod (dílna blender/).
import { HUT_P } from '../poses/hut.js';
import { PRILIV_P } from '../poses/priliv.js';
import { CHOR_P } from '../poses/chor.js';
import { SVET_P } from '../poses/svet.js';
import { ZVER_P } from '../poses/zver.js';

export const MODELS = { ...HUT_P, ...PRILIV_P, ...CHOR_P, ...SVET_P, ...ZVER_P };
/** Molot má dva vzhledy: barevný (assets/mod) a původní jednobarevný, schovaný v assets/mod_puvodni. Přepíná je nastavení „molot“. */
export const PUVODNI =
  'pec kotelna jimka kovarna valcovna dok rysovna baterie kovar nytar topic beran houfnice magnet vzducholod vyhen'.split(
    ' '
  );
// Barevné stroje mají vlastní odstíny už v textuře, shader je nemá přebarvovat do ocelova (viz VYSTUP v batch.js).
for (const k of PUVODNI) HUT_P[k].ton ??= [0.08, 0];
// Kolik vlastního světla zbude ve dne: okna a výhně jsou za slunce skoro nevidět, naplno svítí až v noci.
for (const k in HUT_P) HUT_P[k].emiDen ??= 0.5;
for (const k in CHOR_P) CHOR_P[k].emiDen ??= 0.3;
// Zvěř nesvítí a místo barvy hráče nese pigment podle krajiny.
for (const k in ZVER_P) Object.assign(ZVER_P[k], { tk: 1.5, nater: 1 });
for (const k in PRILIV_P) {
  PRILIV_P[k].tk ??= 1.15; // barva hráče na živé tkáni jen prosvítá
  PRILIV_P[k].nater ??= 0.45; // a nesmí ji celou překrýt: stranu prozradí obrys
  PRILIV_P[k].emiDen ??= 0.28; // světélkování tvorů je na slunci sotva vidět
}
